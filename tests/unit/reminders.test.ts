import { describe, expect, it } from "vitest";
import { nextReminderTime } from "../../src/lib/reminders";

describe("reminder scheduling", () => {
  const current = new Date("2026-12-17T10:00:00Z");
  it("advances recurring reminders and ends one-shot reminders", () => {
    expect(nextReminderTime(current, { frequency: "daily" })).toEqual(new Date("2026-12-18T10:00:00Z"));
    expect(nextReminderTime(current, { frequency: "weekly" })).toEqual(new Date("2026-12-24T10:00:00Z"));
    expect(nextReminderTime(current, { frequency: "once" })).toBeNull();
  });
});
