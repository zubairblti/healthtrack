import "server-only";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { database } from "@/lib/db";
import { authOptions } from "./options";

export const currentUser = cache(async function currentUser() {
  await connection();
  const session = await getServerSession(authOptions());
  if (!session?.identity) return null;

  const user = await database().user.findUnique({
    where: { id: session.identity.id, sessionVersion: session.identity.version },
    select: { id: true, name: true, email: true, role: true },
  });
  return user;
});

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}
