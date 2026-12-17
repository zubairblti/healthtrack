"use client";

import { useActionState } from "react";
import { saveTargets } from "./actions";

export function SaveTargetsForm() {
  const [state, action, pending] = useActionState(saveTargets, { message: "" });
  return (
    <form action={action} className="grid gap-2">
      <button className="auth-button w-fit" type="submit" disabled={pending}>{pending ? "Saving…" : "Save nutrition targets"}</button>
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
    </form>
  );
}
