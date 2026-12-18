import "server-only";

import { database } from "@/lib/db";
import { ageInYears, estimateAdultHealth, measuredChange } from "./calculations";

export async function profileEstimates(userId: string) {
  const profile = await database().user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      profile: {
        select: {
          dateOfBirth: true,
          heightCm: true,
          targetWeightKg: true,
          physiologicalSex: true,
          activityLevel: true,
          pregnancyStatus: true,
          clinicianNotes: true,
          medicalNotes: true,
        },
      },
      preferences: { select: { timeZone: true, dietPattern: true } },
      conditions: { select: { id: true }, take: 1 },
      medications: { where: { isSupplement: false }, select: { id: true }, take: 1 },
      goals: { where: { active: true }, select: { kind: true } },
      weightLogs: {
        orderBy: [{ measuredAt: "desc" }, { id: "desc" }],
        take: 12,
        select: { id: true, measuredAt: true, weightKg: true },
      },
      measurements: {
        orderBy: [{ measuredAt: "desc" }, { id: "desc" }],
        take: 12,
        select: {
          waistCm: true,
          hipCm: true,
          chestCm: true,
          neckCm: true,
          armCm: true,
          thighCm: true,
          bodyFatPercent: true,
          muscleMassKg: true,
        },
      },
    },
  });
  const bio = profile.profile;
  const last = profile.measurements[0];
  const previous = profile.measurements[1];
  const labels = {
    waistCm: "Waist", hipCm: "Hip", chestCm: "Chest", neckCm: "Neck", armCm: "Arm", thighCm: "Thigh",
    bodyFatPercent: "Recorded body fat", muscleMassKg: "Recorded muscle mass",
  } as const;
  const changes = (Object.keys(labels) as (keyof typeof labels)[]).flatMap((key) => {
    const latest = last?.[key];
    const earlier = previous?.[key];
    if (!latest || !earlier) return [];
    const unit = key === "bodyFatPercent" ? "percentage points" : key === "muscleMassKg" ? "kg" : "cm";
    return [{ label: labels[key], change: latest.minus(earlier).toNumber(), unit }];
  });
  const history = profile.weightLogs.toReversed().map(({ id, measuredAt, weightKg }) => (
    { id, measuredAt, weightKg: weightKg.toNumber() }
  ));
  const inputs = {
    age: bio?.dateOfBirth ? ageInYears(bio.dateOfBirth, new Date()) : null,
    heightCm: bio?.heightCm?.toNumber() ?? null,
    weightKg: history.at(-1)?.weightKg ?? null,
    waistCm: last?.waistCm?.toNumber() ?? null,
    sex: bio?.physiologicalSex ?? null,
    activity: bio?.activityLevel ?? null,
    pregnancyStatus: bio?.pregnancyStatus ?? null,
    restrictionsRecorded: Boolean(profile.conditions.length || profile.medications.length || bio?.clinicianNotes || bio?.medicalNotes),
    goals: profile.goals.map(({ kind }) => kind),
  };
  return {
    inputs,
    preferences: profile.preferences,
    estimates: estimateAdultHealth(inputs),
    targetWeight: bio?.targetWeightKg?.toNumber() ?? null,
    history,
    weightChange: measuredChange(history.map(({ weightKg }) => weightKg)),
    measurementChanges: changes,
  };
}
