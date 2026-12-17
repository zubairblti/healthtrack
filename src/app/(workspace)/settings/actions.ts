"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { newPassword, password } from "@/lib/auth/credentials";
import { allowAuthenticationAttempt } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

type Result = { message: string };

async function reauthenticate(input: FormDataEntryValue | null) {
  const user = await requireUser();
  const parsed = password.safeParse(input);
  if (!parsed.success || !(await allowAuthenticationAttempt("account-settings", user.email, 8))) return null;

  const record = await database().user.findUnique({
    where: { id: user.id },
    select: { id: true, passwordHash: true },
  });
  if (!record?.passwordHash || !(await compare(parsed.data, record.passwordHash))) return null;
  return { id: record.id, passwordHash: record.passwordHash };
}

export async function changePassword(_previous: Result, form: FormData): Promise<Result> {
  const replacement = newPassword.safeParse(form.get("newPassword"));
  if (!replacement.success || replacement.data !== form.get("confirmation")) {
    return { message: "Enter matching new passwords of at least 12 characters and at most 72 bytes." };
  }

  const verified = await reauthenticate(form.get("currentPassword"));
  if (!verified) return { message: "Could not verify the current password. Check it or try again later." };

  const passwordHash = await hash(replacement.data, 12);
  const updated = await database().$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: verified.id, passwordHash: verified.passwordHash },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    if (result.count !== 1) return false;
    await tx.passwordReset.deleteMany({ where: { userId: verified.id } });
    await tx.auditLog.create({ data: { actorId: verified.id, action: "account.password_changed" } });
    return true;
  });
  if (!updated) return { message: "The account changed. Sign in again and retry." };
  redirect("/login");
}

export async function deleteAccount(_previous: Result, form: FormData): Promise<Result> {
  if (form.get("confirm") !== "DELETE") return { message: "Type DELETE to confirm account deletion." };
  const verified = await reauthenticate(form.get("currentPassword"));
  if (!verified) return { message: "Could not verify the current password. Check it or try again later." };

  const deleted = await database().$transaction(async (tx) => {
    const result = await tx.user.deleteMany({
      where: { id: verified.id, passwordHash: verified.passwordHash },
    });
    if (result.count !== 1) return false;
    await tx.auditLog.create({ data: { action: "account.deleted" } });
    return true;
  });
  if (!deleted) return { message: "The account changed. Sign in again and retry." };
  redirect("/");
}
