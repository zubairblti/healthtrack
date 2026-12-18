import { describe, expect, it } from "vitest";
import { parseImportText, validateImportDocument } from "../../src/lib/food/importer";

describe("verified food importer", () => {
  it("parses CSV JSON columns and rejects missing energy", async () => {
    const document = parseImportText('sourceName,sourceUrl,sourceKey,name,category,nutrients\nUSDA,https://example.test,egg,Egg,eggs,"[{""code"":""protein"",""unit"":""g"",""per100g"":12}]"', "foods.csv") as { foods: unknown[] };
    const prisma = { nutrient: { findMany: async () => [{ id: "p", code: "protein", unit: "g" }, { id: "e", code: "energy", unit: "kcal" }] }, foodCategory: { findMany: async () => [{ id: "c", slug: "eggs" }] } };
    await expect(validateImportDocument(prisma, document)).rejects.toThrow("Energy is required");
  });

  it("validates a source-backed food with serving measurements", async () => {
    const prisma = { nutrient: { findMany: async () => [{ id: "e", code: "energy", unit: "kcal" }] }, foodCategory: { findMany: async () => [{ id: "c", slug: "eggs" }] } };
    const result = await validateImportDocument(prisma, { source: { name: "USDA", url: "https://example.test" }, foods: [{ sourceKey: "egg", name: "Egg", category: "eggs", nutrients: [{ code: "energy", unit: "kcal", per100g: 143 }], servings: [{ label: "one egg", unit: "piece", quantity: 1, grams: 50 }] }] });
    expect(result.foods).toHaveLength(1);
  });
});
