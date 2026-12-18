import { expect, it } from "vitest";
import { nutrientGapScore, planMeals, type PlanningFood } from "../../src/lib/nutrition/meal-planning";

const foods: PlanningFood[] = [
  { id: "starch", name: "Synthetic starch", group: "starch", nutrientsPer100g: { energy: 180, iron: 1 } },
  { id: "protein", name: "Synthetic protein", group: "protein", nutrientsPer100g: { energy: 200, iron: 2 } },
  { id: "side", name: "Synthetic side", group: "side", nutrientsPer100g: { energy: 160, iron: 1 } },
];
const targets = [{ code: "energy", target: 2000, limit: null }, { code: "iron", target: 12, limit: 45 }];

it("generates a deterministic week of bounded daily energy", () => {
  const result = planMeals(foods, targets, 7, 3);
  expect(result.days).toHaveLength(7);
  for (const day of result.days ?? []) {
    expect(day.meals).toHaveLength(3);
    expect(day.totals.energy).toBeGreaterThanOrEqual(1700);
    expect(day.totals.iron).toBeLessThanOrEqual(45);
  }
  expect(planMeals(foods, targets, 7, 3)).toEqual(result);
});

it("rejects plans when required nutrient data is missing", () => {
  const missing = foods.map((food) => ({ ...food, nutrientsPer100g: { energy: 200 } }));
  expect(planMeals(missing, targets, 1, 3).error).toMatch(/too few eligible/);
});

it("distinguishes known nutrient deficits from unavailable data", () => {
  expect(nutrientGapScore({ iron: 6 }, [
    { code: "iron", target: 12, limit: 45 },
    { code: "b12", target: 2.4, limit: null },
  ])).toEqual([
    { code: "iron", target: 12, known: 6, coverage: 0.5, deficit: 6 },
    { code: "b12", target: 2.4, known: null, coverage: null, deficit: null },
  ]);
});
