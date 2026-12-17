"use server";

import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { email } from "@/lib/auth/credentials";
import { allowAuthenticationAttempt } from "@/lib/auth/rate-limit";
import { passwordMailConfig, sendPasswordLink } from "@/lib/auth/reset-mail";
import { database } from "@/lib/db";

export async function requestReset(_previous: { message: string }, form: FormData) {
  const recipient = email.safeParse(form.get("email"));
  if (!recipient.success) return { message: "Enter a valid email address." };
  const config = passwordMailConfig();
  if (!config) return { message: "Password recovery email is unavailable on this installation." };

  if (await allowAuthenticationAttempt("password-reset", recipient.data, 3)) {
    after(async () => {
      const prisma = database();
      const user = await prisma.user.findUnique({ where: { email: recipient.data }, select: { id: true } });
      if (!user) return;

      const token = randomBytes(32).toString("base64url");
      const reset = await prisma.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash: createHash("sha256").update(token).digest("hex"),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
        select: { id: true },
      });
      try {
        await sendPasswordLink(config, recipient.data, token);
      } catch {
        await prisma.passwordReset.deleteMany({ where: { id: reset.id } });
        console.error("HealthTrack password recovery email could not be sent.");
      }
    });
  }
  return { message: "If that address has an account, a reset link will be sent." };
}
