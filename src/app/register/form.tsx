"use client";

import { useActionState } from "react";
import { register } from "./actions";

export function RegistrationForm() {
  const [state, action, pending] = useActionState(register, { message: "" });

  return (
    <form aria-label="Create account" action={action} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        Full name
        <input name="name" autoComplete="name" minLength={2} maxLength={120} required className="auth-input" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="email" maxLength={254} required className="auth-input" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Password
        <input name="password" type="password" autoComplete="new-password" aria-describedby="password-help" minLength={12} maxLength={72} required className="auth-input" />
        <span id="password-help" className="text-xs font-normal text-[#415d54]">Use at least 12 characters.</span>
      </label>
      {state.message && <p role="alert" className="text-sm text-red-800">{state.message}</p>}
      <button type="submit" className="auth-button" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}
