"use client";

import { useActionState } from "react";
import { logWorkout } from "@/app/(workspace)/workout-history/actions";
import { saveWorkoutPlan } from "@/app/(workspace)/workout-planner/actions";
import { exerciseCategories } from "@/lib/fitness/input";

export function WorkoutForm({ exercises, mode, plan }: {
  exercises: { id: string; name: string }[];
  mode: "plan" | "log";
  plan?: { id: string; name: string };
}) {
  const [state, action, pending] = useActionState(
    mode === "log" ? logWorkout : saveWorkoutPlan.bind(null, plan?.id ?? null),
    { message: "" },
  );
  const fields = [
    ["sets", "Sets", 20], ["repetitions", "Repetitions per set", 1000],
    ["duration", "Duration (minutes)", 1440], ["rest", "Rest (seconds)", 1800],
  ] as const;

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {mode === "plan" && (plan
        ? <input name="title" type="hidden" value={plan.name} />
        : <label className="grid gap-1 text-sm sm:col-span-2">Plan title<input name="title" className="auth-input" maxLength={180} required /></label>)}
      <label className="grid gap-1 text-sm">Exercise
        <input name="exercise" list={`exercises-${plan?.id ?? mode}`} className="auth-input" maxLength={180} required />
      </label>
      <datalist id={`exercises-${plan?.id ?? mode}`}>
        {exercises.map(({ id, name }) => <option key={id} value={name} />)}
      </datalist>
      <label className="grid gap-1 text-sm">Category
        <select name="category" defaultValue="Full body" className="auth-input">
          {exerciseCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      {fields.map(([name, label, max]) => (
        <label key={name} className="grid gap-1 text-sm">{label}<input name={name} className="auth-input" type="number" min="0" max={max} /></label>
      ))}
      {mode === "log"
        ? <label className="grid gap-1 text-sm">Weight lifted (kg)<input name="weight" className="auth-input" type="number" min="0" max="999" step="0.01" /></label>
        : <input name="weight" type="hidden" value="" />}
      {plan ? <input name="notes" type="hidden" value="" /> : (
        <label className="grid gap-1 text-sm sm:col-span-2">Notes<textarea name="notes" maxLength={1500} className="auth-input" /></label>
      )}
      {state.message && <p role="alert" className="text-sm text-red-800 sm:col-span-2">{state.message}</p>}
      <div><button type="submit" disabled={pending} className="auth-button">
        {mode === "log" ? "Log workout" : plan ? "Add exercise" : "Save workout plan"}
      </button></div>
    </form>
  );
}
