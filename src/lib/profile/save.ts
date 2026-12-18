import "server-only";

import type { z } from "zod";
import { database } from "@/lib/db";
import type { profileInput } from "./input";
import { heightToCm, measurementToCm, weightToKg } from "./units";

export async function saveProfile(userId: string, input: z.output<typeof profileInput>) {
  const height = heightToCm(input.height, input.heightInches, input.heightUnit);
  const profile = {
    dateOfBirth: input.dateOfBirth, physiologicalSex: input.physiologicalSex || null,
    gender: input.gender, country: input.country, city: input.city, heightCm: height,
    targetWeightKg: weightToKg(input.targetWeight, input.weightUnit), activityLevel: input.activityLevel || null,
    gymUser: input.gymUser, workoutsPerWeek: input.workoutsPerWeek, workoutMinutes: input.workoutMinutes,
    workoutTime: input.workoutTime || null, occupationActivity: input.occupationActivity,
    walkingMinutes: input.walkingMinutes, sleepMinutes: input.sleepHours === null ? null : Math.round(input.sleepHours * 60),
    waterMl: input.waterMl, pregnancyStatus: input.pregnancyStatus || null,
    clinicianNotes: input.clinicianNotes, medicalNotes: input.medicalNotes, onboardingComplete: true,
  };
  const preferences = {
    locale: input.locale, timeZone: input.timeZone, weightUnit: input.weightUnit,
    heightUnit: input.heightUnit, measurementUnit: input.measurementUnit, dietPattern: input.dietPattern || null,
    halal: input.halal, preferredFoods: input.preferredFoods, dislikedFoods: input.dislikedFoods,
    localAvailability: input.localAvailability, mealsPerDay: input.mealsPerDay, canCook: input.canCook,
    cookingMinutes: input.cookingMinutes,
  };
  const measurements = {
    waistCm: measurementToCm(input.waist, input.measurementUnit), hipCm: measurementToCm(input.hip, input.measurementUnit),
    chestCm: measurementToCm(input.chest, input.measurementUnit), neckCm: measurementToCm(input.neck, input.measurementUnit),
    armCm: measurementToCm(input.arm, input.measurementUnit), thighCm: measurementToCm(input.thigh, input.measurementUnit),
    bodyFatPercent: input.bodyFat === null ? null : input.bodyFat.toFixed(2), muscleMassKg: weightToKg(input.muscleMass, input.weightUnit),
  };

  await database().$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { name: input.name } });
    await tx.userProfile.upsert({ where: { userId }, create: { userId, ...profile }, update: profile });
    await tx.userPreferences.upsert({ where: { userId }, create: { userId, ...preferences }, update: preferences });

    const measuredAt = new Date();
    const weight = weightToKg(input.currentWeight, input.weightUnit);
    const latest = await tx.weightLog.findFirst({ where: { userId }, orderBy: { measuredAt: "desc" } });
    if (weight !== null && !latest?.weightKg.equals(weight)) {
      await tx.weightLog.create({ data: { userId, measuredAt, weightKg: weight } });
    }
    if (Object.values(measurements).some((value) => value !== null)) {
      const previous = await tx.bodyMeasurement.findFirst({ where: { userId }, orderBy: { measuredAt: "desc" } });
      type Measurement = keyof typeof measurements;
      const changed = (Object.keys(measurements) as Measurement[]).some((key) => {
        const value = measurements[key];
        const prior = previous?.[key];
        return value === null ? Boolean(prior) : !prior?.equals(value);
      });
      if (changed) await tx.bodyMeasurement.create({ data: { userId, measuredAt, ...measurements } });
    }

    const allergens = [
      ...input.allergies.map((name) => ({ name, intolerance: false })),
      ...input.intolerances.map((name) => ({ name, intolerance: true })),
    ];
    await tx.allergy.deleteMany({ where: { userId, name: { notIn: allergens.map(({ name }) => name) } } });
    for (const { name, intolerance } of allergens) {
      await tx.allergy.upsert({ where: { userId_name: { userId, name } }, create: { userId, name, intolerance }, update: { intolerance } });
    }
    await tx.healthCondition.deleteMany({ where: { userId, name: { notIn: input.conditions } } });
    await tx.healthCondition.createMany({ data: input.conditions.map((name) => ({ userId, name })), skipDuplicates: true });

    for (const [isSupplement, names] of [[false, input.medications], [true, input.supplements]] as const) {
      await tx.medication.deleteMany({ where: { userId, isSupplement, name: { notIn: names } } });
      const existing = await tx.medication.findMany({ where: { userId, isSupplement }, select: { name: true } });
      const previous = new Set(existing.map(({ name }) => name.toLowerCase()));
      const added = names.filter((name) => !previous.has(name.toLowerCase()));
      await tx.medication.createMany({ data: added.map((name) => ({ userId, name, isSupplement })) });
    }

    const goals = [...new Set(input.goals)];
    await tx.healthGoal.updateMany({ where: { userId, active: true, kind: { notIn: goals } }, data: { active: false } });
    for (const [priority, kind] of goals.entries()) {
      const description = kind === "custom" ? input.customGoal : null;
      const previous = await tx.healthGoal.findFirst({ where: { userId, kind, active: true }, select: { id: true } });
      if (previous) await tx.healthGoal.update({ where: { id: previous.id }, data: { priority, description } });
      else await tx.healthGoal.create({ data: { userId, kind, priority, description } });
    }
  }, { timeout: 15_000 });
}
