import "server-only";

import { database } from "@/lib/db";
import { analyticsRange, type AnalyticsPeriod } from "@/lib/analytics-range";

export type AnalyticsPoint = {
  date: string;
  nutrients: Record<string, number>;
  missingNutrients: string[];
  weightKg: number | null;
  measurements: Record<string, number | null>;
  waterMl: number;
  sleepHours: number | null;
  workouts: number;
  verifiedLabs: number;
};

const key = (date: Date) => date.toISOString().slice(0, 10);

export async function healthAnalytics(userId: string, period: AnalyticsPeriod, ending = new Date(), customRange?: { start: Date; end: Date }): Promise<AnalyticsPoint[]> {
  const range = customRange ?? analyticsRange(period, ending);
  const start = range.start;
  const end = range.end;
  const days = Math.min(366, Math.max(1, Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1));
  const prisma = database();
  const calendarRange = { gte: start, lte: end };
  const timestampRange = { gte: start, lt: new Date(end.getTime() + 86_400_000) };
  const [summaries, weights, measurements, water, sleep, workouts, labs] = await Promise.all([
    prisma.dailyNutritionSummary.findMany({ where: { userId, date: calendarRange }, select: { date: true, nutrientTotals: true, missingNutrients: true } }),
    prisma.weightLog.findMany({ where: { userId, measuredAt: timestampRange }, orderBy: { measuredAt: "asc" }, select: { measuredAt: true, weightKg: true } }),
    prisma.bodyMeasurement.findMany({
      where: { userId, measuredAt: timestampRange }, orderBy: { measuredAt: "asc" },
      select: { measuredAt: true, waistCm: true, hipCm: true, chestCm: true, neckCm: true, armCm: true, thighCm: true, bodyFatPercent: true, muscleMassKg: true },
    }),
    prisma.waterLog.findMany({ where: { userId, consumedAt: timestampRange }, select: { consumedAt: true, volumeMl: true } }),
    prisma.sleepLog.findMany({ where: { userId, bedtime: timestampRange }, select: { bedtime: true, wakeTime: true } }),
    prisma.workoutLog.findMany({ where: { userId, startedAt: timestampRange }, select: { startedAt: true } }),
    prisma.labTestResult.findMany({ where: { report: { userId }, status: "VERIFIED", reportDate: calendarRange }, select: { reportDate: true } }),
  ]);
  const byDate = new Map<string, AnalyticsPoint>();
  for (let offset = 0; offset < days; offset++) {
    const date = new Date(start.getTime() + offset * 86_400_000);
    byDate.set(key(date), { date: key(date), nutrients: {}, missingNutrients: [], weightKg: null, measurements: {}, waterMl: 0, sleepHours: null, workouts: 0, verifiedLabs: 0 });
  }
  for (const row of summaries) { const point = byDate.get(key(row.date)); if (point) { point.nutrients = row.nutrientTotals as Record<string, number>; point.missingNutrients = (row.missingNutrients as { code: string }[]).map(({ code }) => code); } }
  for (const row of weights) { const point = byDate.get(key(row.measuredAt)); if (point) point.weightKg = row.weightKg.toNumber(); }
  for (const { measuredAt, ...values } of measurements) {
    const point = byDate.get(key(measuredAt));
    if (point) point.measurements = Object.fromEntries(
      Object.entries(values).map(([name, value]) => [name, value?.toNumber() ?? null]),
    );
  }
  for (const row of water) { const point = byDate.get(key(row.consumedAt)); if (point) point.waterMl += row.volumeMl; }
  for (const row of sleep) { const point = byDate.get(key(row.bedtime)); if (point) point.sleepHours = (row.wakeTime.getTime() - row.bedtime.getTime()) / 3_600_000; }
  for (const row of workouts) { const point = byDate.get(key(row.startedAt)); if (point) point.workouts++; }
  for (const row of labs) { const point = byDate.get(key(row.reportDate)); if (point) point.verifiedLabs++; }
  return [...byDate.values()];
}
