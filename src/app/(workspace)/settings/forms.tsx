"use client";

import { FormError } from "@/components/form-error";

import { useActionState } from "react";
import { changePassword, deleteAccount } from "./actions";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, { message: "" });

  return (
    <form aria-label="Change password" action={action} className="grid gap-4">
      <label className="grid gap-1 text-sm">Current password<input name="currentPassword" type="password" autoComplete="current-password" required className="auth-input" /></label>
      <label className="grid gap-1 text-sm">New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} required className="auth-input" /></label>
      <label className="grid gap-1 text-sm">Confirm new password<input name="confirmation" type="password" autoComplete="new-password" minLength={12} required className="auth-input" /></label>
      <FormError message={state.message} />
      <button type="submit" disabled={pending} className="auth-button">Change password</button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, { message: "" });

  return (
    <form aria-label="Delete account" action={action} className="grid gap-4">
      <p className="text-sm">This permanently deletes your account and its records.</p>
      <label className="grid gap-1 text-sm">Current password<input name="currentPassword" type="password" autoComplete="current-password" required className="auth-input" /></label>
      <label className="grid gap-1 text-sm">Type DELETE to confirm<input name="confirm" autoComplete="off" required className="auth-input" /></label>
      <FormError message={state.message} />
      <button type="submit" disabled={pending} className="auth-button">Delete account permanently</button>
    </form>
  );
}
