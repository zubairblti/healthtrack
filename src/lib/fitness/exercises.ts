import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { database } from "@/lib/db";

const visibleExercises = (userId: string): Prisma.ExerciseWhereInput => ({
  OR: [{ ownerId: userId }, { ownerId: null }],
});

export function listExercises(userId: string) {
  return database().exercise.findMany({
    where: visibleExercises(userId), orderBy: { name: "asc" }, select: { id: true, name: true },
  });
}

export async function findOrCreateExercise(tx: Prisma.TransactionClient, userId: string, name: string, category: string) {
  return await tx.exercise.findFirst({
    where: { ...visibleExercises(userId), name, category }, select: { id: true },
  }) ?? await tx.exercise.create({
    data: { ownerId: userId, name, category }, select: { id: true },
  });
}
