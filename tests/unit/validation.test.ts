import { expect, it } from "vitest";
import { calendarDate, optionalText } from "../../src/lib/validation";

it("validates real calendar dates and stores them at UTC midnight", () => {
  expect(calendarDate.parse("2024-02-29").toISOString()).toBe("2024-02-29T00:00:00.000Z");
  expect(calendarDate.safeParse("2025-02-29").success).toBe(false);
});

it("trims optional text before enforcing the field length", () => {
  expect(optionalText(3).parse("   ")).toBeNull();
  expect(optionalText(3).parse(" abc ")).toBe("abc");
  expect(optionalText(3).safeParse("abcd").success).toBe(false);
});
