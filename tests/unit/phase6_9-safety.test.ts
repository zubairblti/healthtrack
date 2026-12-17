import { describe, expect, it } from "vitest";
import { servingGrams, normalizeServingUnit } from "../../src/lib/food/nutrition";
import { adultMicronutrients } from "../../src/lib/nutrition/adult-rules";

describe("Phase 6–9 safety and data rules", () => {
  it("converts food-specific household portions without assuming universal weights", () => {
    expect(normalizeServingUnit("tablespoons")).toBe("tbsp");
    expect(normalizeServingUnit("chapati")).toBe("roti");
    expect(servingGrams(2, "roti", { quantity: 1, grams: 45 })?.toNumber()).toBe(90);
    expect(servingGrams(1, "cup", { quantity: 1, grams: 240 })?.toNumber()).toBe(240);
    expect(servingGrams(1, "tbsp", { quantity: 1, grams: 15 })?.toNumber()).toBe(15);
    expect(servingGrams(100, "g")?.toNumber()).toBe(100);
  });

  it("uses age and sex-specific reference targets with explicit upper limits", () => {
    const female = adultMicronutrients(30, "female", null);
    const older = adultMicronutrients(72, "female", null);
    expect(female.find((item) => item.code === "iron")?.target).toBe(18);
    expect(older.find((item) => item.code === "calcium")?.target).toBe(1200);
    expect(female.find((item) => item.code === "iron")?.limit).toBe(45);
  });

});
