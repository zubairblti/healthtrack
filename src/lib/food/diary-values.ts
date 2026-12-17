import Decimal from "decimal.js";

export function dateKey(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function scaleSnapshot(input: unknown, factor: Decimal.Value) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return {};
  return Object.fromEntries(Object.entries(input).flatMap(([code, value]) => (
    typeof value === "number" && Number.isFinite(value) && value >= 0
      ? [[code, new Decimal(value).times(factor).toDecimalPlaces(6).toNumber()]]
      : []
  )));
}

export function summarizeSnapshots(snapshots: unknown[]) {
  const totals = new Map<string, { amount: Decimal; loggedItems: number }>();
  for (const snapshot of snapshots) {
    for (const [code, amount] of Object.entries(scaleSnapshot(snapshot, 1))) {
      const current = totals.get(code) ?? { amount: new Decimal(0), loggedItems: 0 };
      current.amount = current.amount.plus(amount);
      current.loggedItems++;
      totals.set(code, current);
    }
  }
  return totals;
}
