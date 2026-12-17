import { describe, expect, it } from "vitest";
import {
  adultBmiCategory, ageInYears, bodyMassIndex, dailyMacronutrients, estimateAdultHealth,
  estimatedMaintenance, measuredChange, relativeFatMass, restingEnergy, waistToHeight,
} from "../../src/lib/health/calculations";

const adult = {
  age: 35,
  weightKg: 85,
  heightCm: 170,
  waistCm: 85,
  sex: "female",
  activity: "moderate",
  pregnancyStatus: "not-applicable",
  restrictionsRecorded: false,
  goals: [] as string[],
};

describe("adult health calculations", () => {
  it("counts completed years and applies exact BMI reference boundaries", () => {
    expect(ageInYears(new Date("1990-05-20"), new Date("2026-05-19"))).toBe(35);
    expect(ageInYears(new Date("1990-05-20"), new Date("2026-05-20"))).toBe(36);
    expect(bodyMassIndex(72, 180)).toBeCloseTo(22.22, 2);
    expect([18.499, 18.5, 25, 30].map(adultBmiCategory)).toEqual([
      "Underweight", "Healthy weight", "Overweight", "Obesity range",
    ]);
  });

  it("calculates the resting, activity-adjusted, and macro estimates", () => {
    expect(restingEnergy(70, 175, 30, "male")).toBeCloseTo(1648.75);
    expect(restingEnergy(70, 175, 30, "female")).toBeCloseTo(1482.75);
    expect(estimatedMaintenance(1500, 1.7)).toBeCloseTo(2550);
    const macros = dailyMacronutrients(2000);
    expect(macros.proteinG * 4 + macros.carbohydrateG * 4 + macros.fatG * 9).toBeCloseTo(2000);
    expect(macros.fiberG).toBe(28);
  });

  it("withholds energy targets for excluded populations and recorded restrictions", () => {
    const excluded = [
      { age: 19 }, { age: 80 }, { pregnancyStatus: "pregnant" },
      { pregnancyStatus: "breastfeeding" }, { pregnancyStatus: null },
      { restrictionsRecorded: true }, { sex: "other" },
    ];
    for (const change of excluded) {
      const estimate = estimateAdultHealth({ ...adult, ...change });
      expect(estimate.targetKcal).toBeNull();
      expect(estimate.totalWaterMl).toBeNull();
    }
    expect(estimateAdultHealth({ ...adult, age: 16 }).bmi).toBeNull();
  });

  it("holds conflicting goals at maintenance and blocks deficits below the app threshold", () => {
    const conflict = estimateAdultHealth({ ...adult, goals: ["weight_loss", "weight_gain"] });
    expect(conflict.targetKcal).toBe(conflict.maintenanceKcal);
    const small = estimateAdultHealth({ ...adult, weightKg: 49, goals: ["weight_loss"] });
    expect(small.targetKcal).toBeNull();
    const adjusted = estimateAdultHealth({ ...adult, goals: ["weight_loss"] });
    expect(adjusted.calorieDeficit).toBeGreaterThan(0);
    expect(adjusted.calorieDeficit).toBeLessThanOrEqual(300);
    expect(adjusted.targetKcal).toBeGreaterThanOrEqual(1500);
  });

  it("uses recorded waist and height and requires two values for a trend", () => {
    expect(waistToHeight(85, 170)).toBe(0.5);
    expect(relativeFatMass(170, 85, "female")).toBe(36);
    expect(relativeFatMass(170, 20, "female")).toBeNull();
    expect(measuredChange([75])).toBeNull();
    expect(measuredChange([75, 73, 72])).toBe(-3);
  });
});
