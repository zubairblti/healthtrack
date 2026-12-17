"use server";

import { createHash } from "node:crypto";
import { hash } from "bcryptjs";
import { newPassword } from "@/lib/auth/credentials";
import { database } from "@/lib/db";

export async function resetPassword(token: unknown, newValue: unknown, confirmation: unknown) {
  const replacement = newPassword.safeParse(newValue);
  if (!replacement.success || replacement.data !== confirmation) {
    return { message: "Enter matching new passwords of at least 12 characters and at most 72 bytes." };
  }
  const invalid = { message: "This reset link is invalid or expired. Request a new link." };
  if (typeof token !== "string" || !/^[\w-]{43}$/.test(token)) return invalid;

  const prisma = database();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const reset = await prisma.passwordReset.findUnique({
    where: { tokenHash, expiresAt: { gt: new Date() }, consumedAt: null },
    select: { id: true, userId: true },
  });
  if (!reset) return invalid;

  const passwordHash = await hash(replacement.data, 12);
  const updated = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const consumed = await tx.passwordReset.updateMany({
      where: { id: reset.id, expiresAt: { gt: now }, consumedAt: null },
      data: { consumedAt: now },
    });
    if (consumed.count !== 1) return false;

    await tx.user.update({
      where: { id: reset.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    await tx.passwordReset.deleteMany({ where: { userId: reset.userId } });
    await tx.auditLog.create({ data: { actorId: reset.userId, action: "account.password_reset" } });
    return true;
  });
  return updated ? { success: true } : invalid;
}
