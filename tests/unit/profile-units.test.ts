import { describe, expect, it } from "vitest";
import { heightToCm, measurementToCm, weightToKg } from "../../src/lib/profile/units";

describe("profile unit conversions", () => {
  it("converts display units to stored metric values", () => {
    expect(weightToKg(154.3236, "lb")).toBe("70.00");
    expect(measurementToCm(10, "in")).toBe("25.40");
    expect(heightToCm(5, 8, "ft-in")).toBe("172.72");
  });
});
