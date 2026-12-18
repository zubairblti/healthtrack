import { describe, expect, it } from "vitest";
import { rankAlternatives } from "../../src/lib/nutrition/food-alternatives";
import { nutrientGapScore, planMeals, type PlanningFood } from "../../src/lib/nutrition/meal-planning";

const foods: PlanningFood[] = [
  { id: "rice", name: "Rice", group: "starch", nutrientsPer100g: { energy: 400, protein: 8, carbohydrate: 28, fat: 0.3, fiber: 0.4, iron: 0.2 } },
  { id: "lentils", name: "Lentils", group: "protein", nutrientsPer100g: { energy: 350, protein: 18, carbohydrate: 20, fat: 0.4, fiber: 7.9, iron: 3.3 } },
  { id: "spinach", name: "Spinach", group: "side", nutrientsPer100g: { energy: 250, protein: 6, carbohydrate: 3.6, fat: 0.4, fiber: 2.2, iron: 2.7 } },
];

describe("Phase C deterministic nutrition acceptance", () => {
  it("generates a deterministic seven-day plan with practical portions and safety limits", () => {
    const targets = [{ code: "energy", target: 2500, limit: null }, { code: "protein", target: 60, limit: null }, { code: "iron", target: 12, limit: 45 }];
    const result = planMeals(foods, targets, 7, 3);
    expect(result.days).toHaveLength(7);
    expect(result).toEqual(planMeals(foods, targets, 7, 3));
    for (const day of result.days ?? []) {
      expect(day.totals.energy).toBeGreaterThanOrEqual(2125);
      expect(day.totals.energy).toBeLessThanOrEqual(2875);
      expect(day.totals.iron).toBeLessThanOrEqual(45);
      expect(day.meals.flatMap(({ items }) => items).every(({ grams }) => [75, 125, 175].includes(grams))).toBe(true);
    }
  });

  it("makes unavailable nutrients explicit and blocks unsafe alternatives", () => {
    expect(nutrientGapScore({ protein: 30 }, [{ code: "protein", target: 60, limit: null }, { code: "b12", target: 2.4, limit: null }])).toEqual([
      { code: "protein", target: 60, known: 30, coverage: 0.5, deficit: 30 },
      { code: "b12", target: 2.4, known: null, coverage: null, deficit: null },
    ]);
    const alternatives = rankAlternatives({ id: "milk", name: "Milk", nutrients: { energy: 60, protein: 3 }, allergenTags: ["milk"], dietaryTags: [] }, [
      { id: "soy", name: "Soy", nutrients: { energy: 55, protein: 4 }, allergenTags: [], dietaryTags: ["vegan"] },
      { id: "yogurt", name: "Yogurt", nutrients: { energy: 60, protein: 3 }, allergenTags: ["milk"], dietaryTags: [] },
    ], ["milk"]);
    expect(alternatives.map(({ candidate }) => candidate.id)).toEqual(["soy"]);
  });

  it("rejects infeasible constraints instead of relaxing safety", () => {
    expect(planMeals(foods, [{ code: "energy", target: 1800, limit: 1 }], 1, 3).error).toMatch(/too few eligible|No eligible|could not meet/);
  });
});
