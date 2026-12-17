import { z } from "zod";

export const exerciseCategories = [
  "Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Core", "Full body",
  "Cardio", "Walking", "Running", "Cycling", "Home workouts", "Stretching",
] as const;

const integer = (limit: number) => z.string().regex(/^\d{0,5}$/)
  .transform((value) => value ? Number(value) : null).refine((value) => value === null || value <= limit);

export const workoutExerciseInput = z.object({
  exercise: z.string().trim().min(2).max(180),
  category: z.enum(exerciseCategories),
  sets: integer(20),
  repetitions: integer(1000),
  weight: z.string().regex(/^(?:\d{1,3}(?:\.\d{1,2})?)?$/).transform((value) => value || null),
  duration: integer(1440),
  rest: integer(1800),
  notes: z.string().trim().max(1500).transform((value) => value || null),
});
