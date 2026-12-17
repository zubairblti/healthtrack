"use client";

import { useActionState } from "react";
import { addWater } from "./actions";

export function WaterForm() {
  const [state, action, pending] = useActionState(addWater, { message: "" });
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {[150, 250, 500].map((value) => (
          <form action={action} key={value}>
            <input name="amount" type="hidden" value={value} /><input name="unit" type="hidden" value="ml" />
            <button type="submit" className="auth-button" disabled={pending}>Add {value} mL</button>
          </form>
        ))}
      </div>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">Amount<input className="auth-input w-32" name="amount" type="number" min="0.001" step="0.001" required /></label>
        <label className="grid gap-1 text-sm">Unit<select className="auth-input" name="unit"><option value="ml">mL</option><option value="l">L</option></select></label>
        <button type="submit" className="auth-button" disabled={pending}>Log amount</button>
      </form>
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
    </div>
  );
}
