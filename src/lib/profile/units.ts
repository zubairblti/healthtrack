import Decimal from "decimal.js";

export function weightToKg(value: number | null, unit: string) {
  return value === null ? null : new Decimal(value).times(unit === "lb" ? "0.45359237" : "1").toFixed(2);
}

export function measurementToCm(value: number | null, unit: string) {
  return value === null ? null : new Decimal(value).times(unit === "in" ? "2.54" : "1").toFixed(2);
}

export function heightToCm(feet: number | null, inches: number | null, unit: string) {
  if (feet === null) return null;
  return unit === "ft-in"
    ? new Decimal(feet).times(12).plus(inches ?? 0).times("2.54").toFixed(2)
    : new Decimal(feet).toFixed(2);
}

export function fromMetric(value: { toNumber(): number } | null | undefined, factor: number) {
  return value == null ? "" : String(Math.round(value.toNumber() / factor * 100) / 100);
}
