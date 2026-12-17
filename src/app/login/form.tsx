"use client";

import { useState, useTransition, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage("");
    startTransition(async () => {
      try {
        const result = await signIn("credentials", {
          email: form.get("email"),
          password: form.get("password"),
          redirect: false,
          callbackUrl: "/dashboard",
        });
        if (result?.ok && !result.error) {
          router.replace("/dashboard");
          return;
        }
        setMessage("Unable to sign in. Check your details or try again later.");
      } catch {
        setMessage("Sign-in is temporarily unavailable. Try again shortly.");
      }
    });
  }

  return (
    <form aria-label="Sign in" onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="email" maxLength={254} required className="auth-input" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Password
        <input name="password" type="password" autoComplete="current-password" maxLength={72} required className="auth-input" />
      </label>
      {message && <p role="alert" className="text-sm text-red-800">{message}</p>}
      <button type="submit" className="auth-button" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
