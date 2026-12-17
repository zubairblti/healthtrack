import "server-only";

import { createHmac } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { database } from "@/lib/db";

export function authenticationSecret() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("NEXTAUTH_SECRET must contain at least 32 bytes");
  }
  return secret;
}

export async function allowAuthenticationAttempt(
  purpose: "login" | "registration" | "password-reset" | "account-settings",
  email: string,
  limit: number,
) {
  const duration = 15 * 60 * 1000;
  const window = Math.floor(Date.now() / duration);
  const key = createHmac("sha256", authenticationSecret())
    .update(JSON.stringify([purpose, email, window]))
    .digest("hex");
  const counter = database().authRateLimit;
  const update = { attempts: { increment: 1 } };

  try {
    const row = await counter.upsert({
      where: { key },
      create: { key, attempts: 1, expiresAt: new Date((window + 1) * duration) },
      update,
      select: { attempts: true },
    });
    return row.attempts <= limit;
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const row = await counter.update({ where: { key }, data: update, select: { attempts: true } });
    return row.attempts <= limit;
  }
}
