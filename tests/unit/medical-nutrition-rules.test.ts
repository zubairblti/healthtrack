import { describe, expect, it } from "vitest";
import { medicalNutritionGuidance } from "../../src/lib/medical/nutrition-rules";

describe("medical nutrition safety rules", () => {
  it("only guides verified numeric markers with supported units", () => {
    const guidance = medicalNutritionGuidance([
      { code: "hemoglobin", value: 10, unit: "g/dL", reportDate: "2026-01-01" },
      { code: "hemoglobin", value: 10, unit: "unknown", reportDate: "2026-01-01" },
      { code: "ferritin", value: null, unit: "ng/mL", reportDate: "2026-01-01" },
    ]);
    expect(guidance).toHaveLength(1);
    expect(guidance[0].limitation).toContain("not a diagnosis");
  });
});
