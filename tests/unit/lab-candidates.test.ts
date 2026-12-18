import { expect, it } from "vitest";
import { findLabCandidates } from "../../src/lib/reports/candidates";
import { verifiedNumericSeries } from "../../src/lib/reports/lab-series";

it("returns an editable candidate from a recognized synthetic line", () => {
  expect(findLabCandidates("Hb: 13.2 g/dL 12.0–16.0\nUnknown 4 g/dL", [
    { id: "hb", name: "Hemoglobin", aliases: ["Hb"] },
  ])).toEqual([{
    definitionId: "hb", name: "Hemoglobin", numericValue: "13.2", unit: "g/dL",
    lowerLimit: "12.0", upperLimit: "16.0",
  }]);
});

it("skips duplicate and numeric lines without units", () => {
  expect(findLabCandidates("Hb 8\nHb 8 g/dL\nHb 9 g/dL", [
    { id: "hb", name: "Hemoglobin", aliases: ["Hb"] },
  ])).toHaveLength(1);
});

it("groups verified numeric results by test and unit", () => {
  const points = verifiedNumericSeries([
    { definitionId: "hb", name: "Hemoglobin", status: "VERIFIED", numericValue: 13, unit: "g/dL", reportDate: new Date("2025-01-02") },
    { definitionId: "hb", name: "Hemoglobin", status: "UNVERIFIED", numericValue: 12, unit: "g/dL", reportDate: new Date("2025-01-01") },
  ], "hb", "g/dL");
  expect(points).toEqual([{ date: "2025-01-02", value: 13, unit: "g/dL" }]);
});
