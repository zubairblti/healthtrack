import type { PlanningFood } from "./meal-planning";

export type RegenerationItem = { foodId: string; name: string; grams: number; nutrients: Record<string, number> };

export function chooseRegeneration(items: RegenerationItem[], candidates: PlanningFood[], forbiddenNames: string[] = []) {
  const forbidden = new Set(forbiddenNames.map((value) => value.toLowerCase()));
  const eligible = candidates.filter((food) => !forbidden.has(food.name.toLowerCase()));
  if (!eligible.length) return null;
  const byGroup = new Map(items.map((item) => [item.foodId, item]));
  const replacement = eligible.find((food) => !byGroup.has(food.id)) ?? eligible[0];
  const previous = items[0];
  return { ...previous, foodId: replacement.id, name: replacement.name, nutrients: Object.fromEntries(Object.entries(replacement.nutrientsPer100g).map(([code, value]) => [code, value * previous.grams / 100])) };
}

export function unlockedMealPositions(locked: boolean[], requested: number) {
  return locked.map((isLocked, index) => isLocked ? null : index).filter((index): index is number => index !== null).slice(0, requested);
}
