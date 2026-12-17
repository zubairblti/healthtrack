"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { resetPassword } from "./actions";

export function ResetPasswordForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    setMessage("");
    startTransition(async () => {
      try {
        const result = await resetPassword(fragment.get("token"), fields.get("password"), fields.get("confirmation"));
        if ("success" in result) router.replace("/login");
        else setMessage(result.message);
      } catch {
        setMessage("Unable to reset your password. Try again or request another link.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        New password
        <input name="password" type="password" autoComplete="new-password" minLength={12} required className="auth-input" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Confirm new password
        <input name="confirmation" type="password" autoComplete="new-password" minLength={12} required className="auth-input" />
      </label>
      {message && <p role="alert" className="text-sm text-red-800">{message}</p>}
      <button type="submit" className="auth-button" disabled={pending}>Reset password</button>
    </form>
  );
}
