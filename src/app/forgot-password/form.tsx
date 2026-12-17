"use client";

import { useActionState } from "react";
import { requestReset } from "./actions";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestReset, { message: "" });
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="email" maxLength={254} required className="auth-input" />
      </label>
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
      <button type="submit" className="auth-button" disabled={pending}>Request reset link</button>
    </form>
  );
}
