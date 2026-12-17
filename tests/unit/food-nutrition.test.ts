import { expect, it } from "vitest";
import { ingredientTotals, servingGrams } from "../../src/lib/food/nutrition";

it("requires food-specific records for household quantities", () => {
  expect(servingGrams("2", "cup")).toBeNull();
  expect(servingGrams("2", "cup", { quantity: 1, grams: 120 })?.toString()).toBe("240");
  expect(servingGrams("0.25", "kg")?.toString()).toBe("250");
});

it("keeps unknown ingredient values separate from recorded zeros", () => {
  const totals = ingredientTotals([
    { grams: 50, nutrients: [{ code: "protein", per100g: 12 }, { code: "fiber", per100g: 0 }] },
    { grams: 100, nutrients: [{ code: "fiber", per100g: 5 }] },
  ]);
  expect(totals.get("protein")?.known.toString()).toBe("6");
  expect(totals.get("protein")?.measuredItems).toBe(1);
  expect(totals.get("fiber")?.known.toString()).toBe("5");
  expect(totals.get("fiber")?.measuredItems).toBe(2);
});
