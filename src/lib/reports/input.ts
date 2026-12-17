import { z } from "zod";

export const reportCategories = [
  "Complete blood count", "Iron studies", "Vitamins", "Minerals and electrolytes",
  "Blood sugar", "Lipid profile", "Liver function", "Kidney function", "Thyroid function", "Other",
] as const;

const optionalText = (length: number) => z.string().trim().max(length).transform((value) => value || null);
const decimal = z.string().trim().regex(/^(?:-?\d{1,10}(?:\.\d{1,6})?)?$/).transform((value) => value || null);

export const reportInput = z.object({
  title: z.string().trim().min(2).max(180),
  laboratory: optionalText(180),
  category: z.enum(reportCategories),
  reportDate: z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`)),
  doctorName: optionalText(120),
  notes: optionalText(5000),
});

export const labResultInput = z.object({
  definitionId: optionalText(32),
  name: z.string().trim().min(2).max(180),
  numericValue: decimal,
  qualitativeValue: optionalText(255),
  unit: optionalText(40),
  lowerLimit: decimal,
  upperLimit: decimal,
  referenceText: optionalText(255),
  notes: optionalText(3000),
}).refine(({ numericValue, qualitativeValue }) => Boolean(numericValue) !== Boolean(qualitativeValue), {
  message: "Enter one numerical or qualitative result.",
}).refine(({ lowerLimit, upperLimit }) =>
  lowerLimit === null || upperLimit === null || Number(lowerLimit) <= Number(upperLimit), {
  message: "The lower reference limit must be at or below the upper limit.",
});

export function reportValues(form: FormData) {
  return reportInput.safeParse(Object.fromEntries(
    Object.keys(reportInput.shape).map((key) => [key, form.get(key) ?? ""]),
  ));
}
