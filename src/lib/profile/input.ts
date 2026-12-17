import { z } from "zod";

export const goalOptions = {
  weight_loss: "Lose weight",
  fat_loss: "Lose body fat",
  muscle_gain: "Gain muscle",
  weight_gain: "Gain weight",
  maintenance: "Maintain weight",
  nutrition: "Improve nutritional intake",
  iron: "Improve iron intake",
  hemoglobin_nutrition: "Improve hemoglobin-related nutrition",
  vitamins: "Improve vitamin intake",
  protein: "Improve protein intake",
  fitness: "Improve fitness",
  hydration: "Improve hydration",
  sleep: "Improve sleep",
  custom: "Custom goal",
} as const;

const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const decimal = (max: number, min = 0) =>
  z.string().trim().refine((value) => !value || /^\d+(?:\.\d{1,2})?$/.test(value))
    .transform((value) => value ? Number(value) : null)
    .refine((value) => value === null || (value >= min && value <= max));
const integer = (max: number) =>
  decimal(max).refine((value) => value === null || Number.isInteger(value));
const list = z.string().max(1800).transform((value) =>
  [...new Set(value.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean))],
).refine((items) => items.length <= 25 && items.every((item) => item.length <= 120));
const option = <T extends readonly [string, ...string[]]>(values: T) => z.enum(values);
const flag = option(["", "yes", "no"]).transform((value) => value === "" ? null : value === "yes");
const birthday = z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((value) => value.getUTCFullYear() >= 1900 && value < new Date());
const timeZone = z.string().trim().max(64).refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return Boolean(value);
  } catch {
    return false;
  }
});

export const profileInput = z.object({
  name: z.string().trim().min(2).max(120),
  dateOfBirth: birthday,
  physiologicalSex: option(["", "female", "male", "other"]),
  gender: optionalText(100),
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  city: optionalText(120),
  locale: z.string().trim().min(2).max(35).refine((value) => {
    try { new Intl.Locale(value); return true; } catch { return false; }
  }),
  timeZone,
  heightUnit: option(["cm", "ft-in"]),
  height: decimal(300),
  heightInches: decimal(11.99),
  weightUnit: option(["kg", "lb"]),
  currentWeight: decimal(1500, 1),
  targetWeight: decimal(1500, 1),
  measurementUnit: option(["cm", "in"]),
  waist: decimal(400, 1), hip: decimal(400, 1), chest: decimal(400, 1),
  neck: decimal(180, 1), arm: decimal(180, 1), thigh: decimal(250, 1),
  bodyFat: decimal(100, 1),
  muscleMass: decimal(400, 1),
  activityLevel: option(["", "sedentary", "light", "moderate", "very", "extreme"]),
  gymUser: flag,
  workoutsPerWeek: integer(21),
  workoutMinutes: integer(600),
  workoutTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/),
  occupationActivity: optionalText(80),
  walkingMinutes: integer(1440),
  sleepHours: decimal(24),
  waterMl: integer(20000),
  dietPattern: option(["", "vegetarian", "vegan", "non-vegetarian"]),
  halal: flag,
  canCook: flag,
  mealsPerDay: integer(15),
  cookingMinutes: integer(1440),
  preferredFoods: list, dislikedFoods: list, localAvailability: list,
  allergies: list, intolerances: list, conditions: list, medications: list, supplements: list,
  pregnancyStatus: option(["", "not-applicable", "pregnant", "breastfeeding"]),
  clinicianNotes: optionalText(4000),
  medicalNotes: optionalText(4000),
  goals: z.array(z.enum(Object.keys(goalOptions) as (keyof typeof goalOptions)[])).max(Object.keys(goalOptions).length),
  customGoal: optionalText(255),
}).superRefine((values, context) => {
  if (values.heightUnit === "ft-in" && values.height !== null && values.height > 9) {
    context.addIssue({ code: "custom", path: ["height"], message: "Enter height in feet and inches." });
  }
  if (values.heightUnit === "ft-in" && values.height === null && values.heightInches !== null) {
    context.addIssue({ code: "custom", path: ["height"], message: "Enter the feet portion of your height (use zero if needed)." });
  }
  if (values.height === 0 && !values.heightInches) {
    context.addIssue({ code: "custom", path: ["height"], message: "Enter a height greater than zero." });
  }
  const direction = ["weight_loss", "weight_gain", "maintenance"] as const;
  if (direction.filter((goal) => values.goals.includes(goal)).length > 1) {
    context.addIssue({ code: "custom", path: ["goals"], message: "Choose one primary weight direction: loss, gain, or maintenance." });
  }
  if (values.goals.includes("custom") && !values.customGoal) {
    context.addIssue({ code: "custom", path: ["customGoal"], message: "Describe your custom goal." });
  }
  const allergens = new Set(values.allergies.map((name) => name.toLowerCase()));
  if (values.intolerances.some((name) => allergens.has(name.toLowerCase()))) {
    context.addIssue({ code: "custom", path: ["intolerances"], message: "List each food as an allergy or intolerance once." });
  }
});
