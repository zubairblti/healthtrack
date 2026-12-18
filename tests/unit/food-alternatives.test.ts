import { describe, expect, it } from "vitest";
import { nutrientDifferences, rankAlternatives } from "../../src/lib/nutrition/food-alternatives";

describe("food alternatives", () => {
  it("compares nutrients and excludes forbidden allergens", () => {
    const current = { id: "a", name: "A", nutrients: { energy: 100, protein: 10 }, allergenTags: [], dietaryTags: [] };
    const result = rankAlternatives(current, [current, { id: "b", name: "B", nutrients: { energy: 105, protein: 9 }, allergenTags: [], dietaryTags: [] }, { id: "c", name: "C", nutrients: { energy: 101, protein: 10 }, allergenTags: ["milk"], dietaryTags: [] }], ["milk"]);
    expect(nutrientDifferences(current.nutrients, result[0].candidate.nutrients)).toEqual({ energy: 5, protein: -1 });
    expect(result.map(({ candidate }) => candidate.id)).toEqual(["b"]);
  });
});
