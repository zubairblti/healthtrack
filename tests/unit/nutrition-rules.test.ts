import { expect, it } from "vitest";
import { adultMicronutrients } from "../../src/lib/nutrition/adult-rules";

it("selects adult age and sex references and applies the plant-based iron factor", () => {
  const before = new Map(adultMicronutrients(50, "female", "vegan").map((row) => [row.code, row]));
  const after = new Map(adultMicronutrients(71, "female", null).map((row) => [row.code, row]));
  expect(before.get("iron")?.target).toBeCloseTo(32.4);
  expect(after.get("iron")?.target).toBe(8);
  expect(after.get("calcium")).toMatchObject({ target: 1200, limit: 2000 });
  expect(after.get("vitamin-d")).toMatchObject({ target: 20, limit: 100 });
  expect(after.get("magnesium")?.limit).toBeNull();
});
