import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { database } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { WorkoutForm } from "@/components/workout-form";
import { removeWorkout } from "./actions";

async function WorkoutHistory() {
  const user = await requireUser();
  const prisma = database();
  const [exercises, sessions, preferences] = await Promise.all([
    prisma.exercise.findMany({ where: { OR: [{ ownerId: user.id }, { ownerId: null }] }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.workoutLog.findMany({ where: { userId: user.id }, orderBy: { startedAt: "desc" }, include: { sets: { orderBy: { position: "asc" } } } }),
    prisma.userPreferences.findUnique({ where: { userId: user.id }, select: { timeZone: true } }),
  ]);
  const time = new Intl.DateTimeFormat("en-PK", { timeZone: preferences?.timeZone ?? "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Workout history</h1>
          <Link href="/workout-planner" className="text-sm underline underline-offset-4">Workout planner</Link>
        </header>
        <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <summary className="cursor-pointer font-semibold">Log a workout</summary>
          <div className="mt-4"><WorkoutForm mode="log" exercises={exercises} /></div>
        </details>
        {sessions.length === 0 && <p className="text-sm">No workouts logged.</p>}
        {sessions.map((session) => (
          <section key={session.id} className="rounded-xl border border-[#dbe8e2] bg-white p-5">
            <h2 className="font-semibold">{session.label}</h2>
            <p className="mt-1 text-sm">{time.format(session.startedAt)}{session.durationSeconds !== null && ` · ${session.durationSeconds / 60} min`}</p>
            {session.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{session.notes}</p>}
            <ul className="mt-2 divide-y divide-[#dbe8e2] text-sm">
              {session.sets.map((set) => (
                <li className="py-2" key={set.id}>
                  {set.exerciseName}{set.repetitions !== null && ` · ${set.repetitions} repetitions`}{set.weightKg !== null && ` · ${set.weightKg.toString()} kg`}
                  {set.restSeconds !== null && ` · ${set.restSeconds} s rest`}
                </li>
              ))}
            </ul>
            <form className="mt-3" action={removeWorkout.bind(null, session.id)}><button type="submit" className="text-sm underline underline-offset-4">Remove workout</button></form>
          </section>
        ))}
      </div>
    </main>
  );
}

export default function WorkoutHistoryPage() {
  return <Suspense fallback={<PageLoading message="Loading workout history…" />}><WorkoutHistory /></Suspense>;
}
