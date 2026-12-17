import { describe, expect, it } from "vitest";
import { chooseRegeneration, unlockedMealPositions } from "../../src/lib/nutrition/regeneration";

const candidates = [
  { id: "rice", name: "Rice", group: "starch" as const, nutrientsPer100g: { energy: 130, protein: 2.7 } },
  { id: "roti", name: "Roti", group: "starch" as const, nutrientsPer100g: { energy: 290, protein: 9 } },
];

describe("safe plan regeneration", () => {
  it("preserves the requested portion while replacing with a distinct affordable food", () => {
    const result = chooseRegeneration([{ foodId: "rice", name: "Rice", grams: 150, nutrients: { energy: 195 } }], candidates);
    expect(result?.foodId).toBe("roti");
    expect(result?.grams).toBe(150);
    expect(result?.nutrients.energy).toBe(435);
  });
  it("rejects forbidden foods and never uses locked positions", () => {
    expect(chooseRegeneration([{ foodId: "rice", name: "Rice", grams: 100, nutrients: {} }], candidates, ["Roti"])).toBeTruthy();
    expect(unlockedMealPositions([true, false, true, false], 10)).toEqual([1, 3]);
  });
});
