import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { ProfileForm } from "./form";

function list(value: unknown) {
  return Array.isArray(value) ? value.filter((entry) => typeof entry === "string").join("\n") : "";
}

function flag(value: boolean | null | undefined) {
  return value == null ? "" : value ? "yes" : "no";
}

function amount(value: { toNumber(): number } | null | undefined, divisor = 1) {
  return value == null ? "" : String(Math.round(value.toNumber() / divisor * 100) / 100);
}

async function Profile() {
  const user = await requireUser();
  const record = await database().user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      profile: true, preferences: true,
      conditions: { select: { name: true } },
      allergies: { select: { name: true, intolerance: true } },
      medications: { select: { name: true, isSupplement: true } },
      goals: { where: { active: true }, orderBy: { priority: "asc" }, select: { kind: true, description: true } },
      measurements: { orderBy: { measuredAt: "desc" }, take: 1 },
      weightLogs: { orderBy: { measuredAt: "desc" }, take: 1 },
    },
  });
  const { profile, preferences, goals, conditions, allergies, medications } = record;
  const body = record.measurements[0];
  const weight = preferences?.weightUnit === "lb" ? 0.45359237 : 1;
  const length = preferences?.measurementUnit === "in" ? 2.54 : 1;
  const feet = preferences?.heightUnit === "ft-in" && profile?.heightCm
    ? Math.round(profile.heightCm.toNumber() / 2.54 * 100) / 100 : null;
  const birth = profile?.dateOfBirth;
  const today = new Date();
  const age = birth ? today.getUTCFullYear() - birth.getUTCFullYear() - Number(
    today.toISOString().slice(5, 10) < birth.toISOString().slice(5, 10),
  ) : null;
  const initial = {
    name: user.name, dateOfBirth: birth?.toISOString().slice(0, 10) ?? "",
    physiologicalSex: profile?.physiologicalSex ?? "", gender: profile?.gender ?? "",
    country: profile?.country ?? "PK", city: profile?.city ?? "", locale: preferences?.locale ?? "en-PK",
    timeZone: preferences?.timeZone ?? "Asia/Karachi",
    heightUnit: preferences?.heightUnit ?? "cm", height: feet === null ? amount(profile?.heightCm) : String(Math.floor(feet / 12)),
    heightInches: feet === null ? "" : String(Math.round((feet % 12) * 100) / 100),
    weightUnit: preferences?.weightUnit ?? "kg", currentWeight: amount(record.weightLogs[0]?.weightKg, weight),
    targetWeight: amount(profile?.targetWeightKg, weight), measurementUnit: preferences?.measurementUnit ?? "cm",
    waist: amount(body?.waistCm, length), hip: amount(body?.hipCm, length), chest: amount(body?.chestCm, length),
    neck: amount(body?.neckCm, length), arm: amount(body?.armCm, length), thigh: amount(body?.thighCm, length),
    bodyFat: amount(body?.bodyFatPercent), muscleMass: amount(body?.muscleMassKg, weight),
    activityLevel: profile?.activityLevel ?? "", gymUser: flag(profile?.gymUser),
    workoutsPerWeek: String(profile?.workoutsPerWeek ?? ""), workoutMinutes: String(profile?.workoutMinutes ?? ""),
    workoutTime: profile?.workoutTime ?? "", occupationActivity: profile?.occupationActivity ?? "",
    walkingMinutes: String(profile?.walkingMinutes ?? ""), sleepHours: profile?.sleepMinutes == null ? "" : (profile.sleepMinutes / 60).toFixed(2),
    waterMl: String(profile?.waterMl ?? ""), dietPattern: preferences?.dietPattern ?? "", halal: flag(preferences?.halal),
    preferredFoods: list(preferences?.preferredFoods), dislikedFoods: list(preferences?.dislikedFoods),
    localAvailability: list(preferences?.localAvailability), canCook: flag(preferences?.canCook),
    mealsPerDay: String(preferences?.mealsPerDay ?? ""), cookingMinutes: String(preferences?.cookingMinutes ?? ""),
    allergies: allergies.filter((item) => !item.intolerance).map(({ name }) => name).join("\n"),
    intolerances: allergies.filter((item) => item.intolerance).map(({ name }) => name).join("\n"),
    conditions: conditions.map(({ name }) => name).join("\n"),
    medications: medications.filter((item) => !item.isSupplement).map(({ name }) => name).join("\n"),
    supplements: medications.filter((item) => item.isSupplement).map(({ name }) => name).join("\n"),
    pregnancyStatus: profile?.pregnancyStatus ?? "", clinicianNotes: profile?.clinicianNotes ?? "",
    medicalNotes: profile?.medicalNotes ?? "", customGoal: goals.find((goal) => goal.kind === "custom")?.description ?? "",
  };

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/dashboard" className="text-sm underline underline-offset-4">Dashboard</Link>
        <header className="my-5">
          <h1 className="text-3xl font-semibold tracking-tight">Health profile</h1>
          {age !== null && <p className="mt-2 text-sm">Age {age}</p>}
        </header>
        <section className="rounded-2xl border border-[#dbe8e2] bg-white p-5 sm:p-8">
          <ProfileForm initial={initial} activeGoals={goals.map(({ kind }) => kind)} />
        </section>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return <Suspense fallback={<PageLoading message="Loading your profile…" />}><Profile /></Suspense>;
}
