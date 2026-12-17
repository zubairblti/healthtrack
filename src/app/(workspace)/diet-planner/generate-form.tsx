"use client";

import { FormError } from "@/components/form-error";

import { useActionState } from "react";
import { generatePlan } from "./actions";

export function GeneratePlanForm() {
  const [state, action, pending] = useActionState(generatePlan, { message: "" });
  return (
    <form action={action} className="grid gap-3">
      <label className="grid w-fit gap-1 text-sm">Plan length
        <select name="days" className="auth-input" defaultValue="7">
          <option value="7">Seven days</option><option value="1">One day</option>
        </select>
      </label>
      <FormError message={state.message} />
      <button type="submit" className="auth-button w-fit" disabled={pending}>{pending ? "Generating…" : "Generate and save plan"}</button>
    </form>
  );
}
