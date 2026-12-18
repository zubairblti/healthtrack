"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { workoutExerciseInput } from "@/lib/fitness/input";
import { findOrCreateExercise } from "@/lib/fitness/exercises";

export async function logWorkout(_previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const result = workoutExerciseInput.safeParse(Object.fromEntries(form));
  if (!result.success) return { message: "Check the exercise name, category and quantities." };
  const input = result.data;
  await database().$transaction(async (tx) => {
    const exercise = await findOrCreateExercise(tx, user.id, input.exercise, input.category);
    await tx.workoutLog.create({
      data: {
        userId: user.id, label: input.exercise, startedAt: new Date(), notes: input.notes,
        durationSeconds: input.duration === null ? null : input.duration * 60,
        sets: {
          createMany: { data: Array.from({ length: Math.max(1, input.sets ?? 1) }, (_, position) => ({
            exerciseId: exercise.id, exerciseName: input.exercise, position, repetitions: input.repetitions,
            weightKg: input.weight, restSeconds: input.rest,
          })) },
        },
      },
    });
  });
  redirect("/workout-history");
}

export async function removeWorkout(id: string) {
  const user = await requireUser();
  await database().workoutLog.deleteMany({ where: { id, userId: user.id } });
  redirect("/workout-history");
}
