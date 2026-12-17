"use client";

import { useState, useTransition, type FormEvent } from "react";
import { logSleep } from "./actions";

export function SleepForm() {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = event.currentTarget;
    const values = new FormData(target);
    for (const name of ["bedtime", "wakeTime"]) {
      const value = new Date(String(values.get(name)));
      if (!Number.isFinite(value.getTime())) { setMessage("Enter two valid dates and times."); return; }
      values.set(name, value.toISOString());
    }
    startTransition(async () => {
      try {
        const result = await logSleep(values);
        setMessage(result.message);
        if (result.ok) target.reset();
      } catch {
        setMessage("The sleep session could not be saved.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <p className="text-sm sm:col-span-2">Enter dates and times in your device’s time zone. For overnight sleep, choose the following date for wake time.</p>
      <label className="grid gap-1 text-sm">Bedtime<input name="bedtime" type="datetime-local" className="auth-input" required /></label>
      <label className="grid gap-1 text-sm">Wake time<input name="wakeTime" type="datetime-local" className="auth-input" required /></label>
      <label className="grid gap-1 text-sm">Quality
        <select name="quality" className="auth-input"><option value="">Not recorded</option><option value="1">1 · Very poor</option><option value="2">2 · Poor</option><option value="3">3 · Fair</option><option value="4">4 · Good</option><option value="5">5 · Very good</option></select>
      </label>
      <label className="grid gap-1 text-sm">Notes<textarea name="notes" maxLength={1500} className="auth-input" /></label>
      {message && <p role="status" className="text-sm sm:col-span-2">{message}</p>}
      <div><button type="submit" disabled={pending} className="auth-button">Log sleep</button></div>
    </form>
  );
}
