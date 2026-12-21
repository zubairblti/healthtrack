import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { calculationVersion } from "@/lib/health/calculations";
import { database } from "@/lib/db";
import { summarizeSnapshots } from "@/lib/food/diary-values";

const dayStart = (value: Date) => new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));

/** Rebuilds the persisted, non-clinical intake summary from immutable diary snapshots. */
export async function rebuildDailyNutritionSummary(userId: string, date: Date, client: Pick<Prisma.TransactionClient, "foodLog" | "nutritionTarget" | "dailyNutritionSummary"> = database()) {
  const day = dayStart(date);
  const prisma = client;
  const [log, target] = await Promise.all([
    prisma.foodLog.findUnique({ where: { userId_date: { userId, date: day } }, select: { items: { select: { nutrientSnapshot: true } } } }),
    prisma.nutritionTarget.findFirst({
      where: { userId, effectiveDate: { lte: day } }, orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }],
      include: { amounts: { select: { target: true, nutrient: { select: { code: true } } } } },
    }),
  ]);
  const totals = summarizeSnapshots((log?.items ?? []).map(({ nutrientSnapshot }) => nutrientSnapshot));
  const values = Object.fromEntries([...totals].map(([code, value]) => [code, value.amount.toNumber()]));
  const missing = (target?.amounts ?? []).flatMap(({ target: amount, nutrient }) => {
    if (amount === null) return [];
    const targetValue = amount.toNumber();
    const actual = values[nutrient.code] ?? 0;
    return actual < targetValue * 0.9 ? [{ code: nutrient.code, actual, target: targetValue }] : [];
  });
  return prisma.dailyNutritionSummary.upsert({
    where: { userId_date: { userId, date: day } },
    create: { userId, date: day, calculationVersion, nutrientTotals: values, missingNutrients: missing },
    update: { calculationVersion, nutrientTotals: values, missingNutrients: missing },
  });
}

export async function nutritionSummaryRange(userId: string, from: Date, to: Date) {
  const start = dayStart(from);
  const end = dayStart(to);
  if (end < start) throw new Error("Summary range is reversed");
  return database().dailyNutritionSummary.findMany({
    where: { userId, date: { gte: start, lte: end } }, orderBy: { date: "asc" },
    select: { date: true, nutrientTotals: true, missingNutrients: true },
  });
}
