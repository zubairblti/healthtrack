"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { registerInput } from "@/lib/auth/credentials";
import { allowAuthenticationAttempt } from "@/lib/auth/rate-limit";
import { database } from "@/lib/db";

type FormState = { message: string };

export async function register(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = registerInput.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) {
    return { message: "Enter a valid name and email and a password of at least 12 characters and at most 72 bytes." };
  }

  const { name, email, password } = parsed.data;
  if (!(await allowAuthenticationAttempt("registration", email, 5))) {
    return { message: "Too many attempts. Try again in 15 minutes." };
  }

  const passwordHash = await hash(password, 12);
  try {
    await database().user.create({
      data: {
        name,
        email,
        passwordHash,
        preferences: { create: {} },
        auditLogs: { create: { action: "account.registered", resourceType: "User" } },
      },
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
  }

  redirect("/login");
}
