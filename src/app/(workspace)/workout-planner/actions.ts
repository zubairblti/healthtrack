"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { workoutExerciseInput } from "@/lib/fitness/input";

const schema = workoutExerciseInput.extend({ title: z.string().trim().min(2).max(180) });

export async function saveWorkoutPlan(planId: string | null, _previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Check the plan title, exercise name and quantities." };
  const values = input.data;
  const saved = await database().$transaction(async (tx) => {
    if (planId) {
      const found = await tx.workoutPlan.updateMany({
        where: { id: planId, userId: user.id }, data: { updatedAt: new Date() },
      });
      if (!found.count) return false;
    }
    const plan = planId ? { id: planId } : await tx.workoutPlan.create({
      data: { userId: user.id, name: values.title, notes: values.notes }, select: { id: true },
    });
    const exercise = await tx.exercise.findFirst({
      where: { name: values.exercise, category: values.category, OR: [{ ownerId: user.id }, { ownerId: null }] },
      select: { id: true },
    }) ?? await tx.exercise.create({
      data: { ownerId: user.id, name: values.exercise, category: values.category }, select: { id: true },
    });
    const last = await tx.workoutPlanExercise.findFirst({
      where: { workoutPlanId: plan.id }, orderBy: { position: "desc" }, select: { position: true },
    });
    await tx.workoutPlanExercise.create({
      data: {
        workoutPlanId: plan.id, exerciseId: exercise.id, exerciseName: values.exercise,
        sets: values.sets, reps: values.repetitions, restSeconds: values.rest,
        durationSeconds: values.duration === null ? null : values.duration * 60,
        position: (last?.position ?? -1) + 1,
      },
    });
    return true;
  });
  if (!saved) return { message: "Workout plan unavailable." };
  redirect("/workout-planner");
}

export async function logCompletedPlan(planId: string) {
  const user = await requireUser();
  await database().$transaction(async (tx) => {
    const plan = await tx.workoutPlan.findUnique({
      where: { id: planId, userId: user.id }, include: { exercises: { orderBy: { position: "asc" } } },
    });
    if (!plan) return;
    const exercises = plan.exercises.flatMap((exercise) =>
      Array.from({ length: Math.max(1, exercise.sets ?? 1) }, () => ({
        exerciseId: exercise.exerciseId, exerciseName: exercise.exerciseName, repetitions: exercise.reps,
        restSeconds: exercise.restSeconds, durationSeconds: exercise.durationSeconds,
      })),
    );
    await tx.workoutLog.create({
      data: {
        userId: user.id, workoutPlanId: plan.id, label: plan.name, startedAt: new Date(),
        sets: { createMany: { data: exercises.map((exercise, position) => ({ ...exercise, position })) } },
      },
    });
  });
  redirect("/workout-history");
}
