import "server-only";

import { database } from "@/lib/db";
import { dateKey, summarizeSnapshots } from "@/lib/food/diary-values";
import { profileEstimates } from "@/lib/health/profile-estimates";
import { plannedVsConsumed } from "@/lib/nutrition/planned-comparison";
import { healthAnalytics } from "@/lib/analytics";

export async function dashboardData(userId: string) {
  const prisma = database();
  const health = await profileEstimates(userId);
  const zone = health.preferences?.timeZone ?? "Asia/Karachi";
  const today = dateKey(zone);
  const day = new Date(today);
  const nearby = new Date(day.getTime() - 86_400_000);
  const [food, target, water, sleep, workouts, reports, hemoglobin, plan, trends] = await Promise.all([
    prisma.foodLog.findUnique({
      where: { userId_date: { userId, date: day } },
      select: { items: { select: { nutrientSnapshot: true } } },
    }),
    prisma.nutritionTarget.findFirst({
      where: { userId, effectiveDate: { lte: day } },
      orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }],
      include: { amounts: { select: { target: true, nutrient: { select: { code: true } } } } },
    }),
    prisma.waterLog.findMany({ where: { userId, consumedAt: { gte: nearby } }, select: { consumedAt: true, volumeMl: true } }),
    prisma.sleepLog.findFirst({ where: { userId }, orderBy: { wakeTime: "desc" }, select: { bedtime: true, wakeTime: true } }),
    prisma.workoutLog.findMany({ where: { userId, startedAt: { gte: nearby } }, select: { startedAt: true } }),
    prisma.medicalReport.findMany({
      where: { userId }, orderBy: [{ reportDate: "desc" }, { createdAt: "desc" }], take: 3,
      select: { id: true, title: true, reportDate: true },
    }),
    prisma.labTestResult.findFirst({
      where: { status: "VERIFIED", numericValue: { not: null }, definition: { code: "hemoglobin" }, report: { userId } },
      orderBy: [{ reportDate: "desc" }, { createdAt: "desc" }],
      select: { numericValue: true, unit: true, reportDate: true, reportId: true },
    }),
    prisma.dietPlanDay.findFirst({
      where: { day, plan: { userId, status: "ACTIVE" } }, orderBy: { plan: { createdAt: "desc" } },
      select: { planId: true, meals: { select: { name: true }, orderBy: { position: "asc" } } },
    }),
    healthAnalytics(userId, "week"),
  ]);

  const intake = food?.items ?? [];
  const totals = summarizeSnapshots(intake.map(({ nutrientSnapshot }) => nutrientSnapshot));
  const targets = new Map(target?.amounts.map(({ target, nutrient }) => [nutrient.code, target?.toNumber()]));
  const todayWater = water.filter(({ consumedAt }) => dateKey(zone, consumedAt) === today);
  const adherence = plan?.planId ? await plannedVsConsumed(userId, plan.planId) : null;
  return {
    health, reports, hemoglobin, plan, adherence,
    waterMl: todayWater.length ? todayWater.reduce((sum, { volumeMl }) => sum + volumeMl, 0) : null,
    sleepHours: sleep ? (sleep.wakeTime.getTime() - sleep.bedtime.getTime()) / 3_600_000 : null,
    todayWorkouts: workouts.filter(({ startedAt }) => dateKey(zone, startedAt) === today).length,
    trends,
    consumption: ["energy", "protein", "carbohydrate", "fat", "fiber"].map((code) => {
      const total = totals.get(code);
      return {
        code, known: total?.amount.toNumber() ?? null,
        partial: total !== undefined && total.loggedItems < intake.length,
        target: targets.get(code) ?? null,
      };
    }),
  };
}
