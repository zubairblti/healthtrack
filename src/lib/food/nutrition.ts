import Decimal from "decimal.js";

type Measure = { grams: Decimal.Value; quantity: Decimal.Value };
type Ingredient = {
  grams: Decimal.Value;
  nutrients: { code: string; per100g: Decimal.Value }[];
};

export function normalizeServingUnit(value: string) {
  const unit = value.trim().toLowerCase();
  const aliases: Record<string, string> = { gram: "g", grams: "g", kilogram: "kg", kilograms: "kg", roti: "roti", chapati: "roti", naan: "naan", cups: "cup", bowl: "bowl", bowls: "bowl", teaspoon: "tsp", teaspoons: "tsp", tablespoon: "tbsp", tablespoons: "tbsp", pieces: "piece" };
  return aliases[unit] ?? unit;
}

export function servingGrams(quantity: Decimal.Value, unit: string, measure?: Measure) {
  const value = new Decimal(quantity);
  unit = normalizeServingUnit(unit);
  if (unit === "g") return value;
  if (unit === "kg") return value.times(1000);
  if (!measure) return null;

  const reference = new Decimal(measure.quantity);
  if (reference.lte(0)) return null;
  return value.times(measure.grams).div(reference);
}

export function ingredientTotals(items: Ingredient[]) {
  const totals = new Map<string, { known: Decimal; measuredItems: number }>();
  for (const item of items) {
    const factor = new Decimal(item.grams).div(100);
    for (const { code, per100g } of item.nutrients) {
      const total = totals.get(code) ?? { known: new Decimal(0), measuredItems: 0 };
      total.known = total.known.plus(factor.times(per100g));
      total.measuredItems++;
      totals.set(code, total);
    }
  }
  return totals;
}
