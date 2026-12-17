import "server-only";

import { database } from "@/lib/db";
import { summarizeSnapshots } from "@/lib/food/diary-values";

export async function plannedVsConsumed(userId: string, planId: string) {
  const plan = await database().dietPlan.findFirst({
    where: { id: planId, userId },
    include: { days: { include: { meals: { include: { items: { include: { consumption: { select: { nutrientSnapshot: true } } } } } } } } },
  });
  if (!plan) return null;
  const planned = summarizeSnapshots(plan.days.flatMap((day) => day.meals.flatMap((meal) => meal.items.map((item) => item.nutrientSnapshot))));
  const consumed = summarizeSnapshots(plan.days.flatMap((day) => day.meals.flatMap((meal) => meal.items.flatMap((item) => item.consumption.map((entry) => entry.nutrientSnapshot)))));
  const codes = new Set([...planned.keys(), ...consumed.keys()]);
  return { planId, days: plan.days.length, nutrients: [...codes].sort().map((code) => ({ code, planned: planned.get(code)?.amount.toNumber() ?? 0, consumed: consumed.get(code)?.amount.toNumber() ?? 0, adherence: (planned.get(code)?.amount.toNumber() ?? 0) === 0 ? null : (consumed.get(code)?.amount.toNumber() ?? 0) / (planned.get(code)?.amount.toNumber() ?? 1) })) };
}
