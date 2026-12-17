import { describe, expect, it } from "vitest";
import { analyticsRange } from "../../src/lib/analytics-range";

describe("health analytics ranges", () => {
  it("returns inclusive UTC day, week and month windows", () => {
    const ending = new Date("2026-12-17T18:30:00Z");
    expect(analyticsRange("day", ending)).toMatchObject({ days: 1, start: new Date("2026-12-17T00:00:00Z"), end: new Date("2026-12-17T00:00:00Z") });
    expect(analyticsRange("week", ending).start).toEqual(new Date("2026-12-11T00:00:00Z"));
    expect(analyticsRange("month", ending).start).toEqual(new Date("2026-11-18T00:00:00Z"));
  });
});
