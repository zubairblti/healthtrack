import { expect, it } from "vitest";
import { findLabCandidates } from "../../src/lib/reports/candidates";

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
