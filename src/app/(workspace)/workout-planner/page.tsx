import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { database } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { WorkoutForm } from "@/components/workout-form";
import { logCompletedPlan } from "./actions";

async function WorkoutPlanner() {
  const user = await requireUser();
  const prisma = database();
  const [exercises, plans] = await Promise.all([
    prisma.exercise.findMany({ where: { OR: [{ ownerId: user.id }, { ownerId: null }] }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.workoutPlan.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { exercises: { orderBy: { position: "asc" } } } }),
  ]);

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/workout-history" className="w-fit text-sm underline underline-offset-4">Workout history</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Workout planner</h1>
        <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <summary className="cursor-pointer font-semibold">Create a workout plan</summary>
          <div className="mt-4"><WorkoutForm mode="plan" exercises={exercises} /></div>
        </details>
        {plans.length === 0 && <p className="text-sm">No workout plans saved.</p>}
        {plans.map((plan) => (
          <section key={plan.id} className="grid gap-3 rounded-xl border border-[#dbe8e2] bg-white p-5">
            <h2 className="font-semibold">{plan.name}</h2>
            {plan.notes && <p className="whitespace-pre-wrap break-words text-sm">{plan.notes}</p>}
            <ol className="grid gap-2 text-sm">
              {plan.exercises.map((exercise) => (
                <li key={exercise.id}>
                  {exercise.exerciseName}{exercise.sets !== null && ` · ${exercise.sets} sets`}{exercise.reps !== null && ` · ${exercise.reps} reps`}
                  {exercise.durationSeconds !== null && ` · ${exercise.durationSeconds / 60} min`}
                </li>
              ))}
            </ol>
            <details>
              <summary className="cursor-pointer text-sm underline underline-offset-4">Add an exercise</summary>
              <div className="mt-3"><WorkoutForm mode="plan" exercises={exercises} plan={{ id: plan.id, name: plan.name }} /></div>
            </details>
            <form action={logCompletedPlan.bind(null, plan.id)}>
              <button type="submit" className="auth-button">Log as completed</button>
            </form>
          </section>
        ))}
      </div>
    </main>
  );
}

export default function WorkoutPlannerPage() {
  return <Suspense fallback={<PageLoading message="Loading workout planner…" />}><WorkoutPlanner /></Suspense>;
}
