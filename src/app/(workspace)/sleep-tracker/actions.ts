"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

const night = z.object({
  bedtime: z.iso.datetime().transform((value) => new Date(value)),
  wakeTime: z.iso.datetime().transform((value) => new Date(value)),
  quality: z.enum(["", "1", "2", "3", "4", "5"]).transform((value) => value ? Number(value) : null),
  notes: z.string().trim().max(1500).transform((value) => value || null),
});

export async function logSleep(form: FormData) {
  const user = await requireUser();
  const input = night.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter the bedtime and wake time." };
  const hours = (input.data.wakeTime.getTime() - input.data.bedtime.getTime()) / 3_600_000;
  if (hours <= 0 || hours > 30 || input.data.wakeTime.getTime() > Date.now()) {
    return { message: "Wake time must follow bedtime. Record a completed sleep session of up to 30 hours." };
  }
  await database().sleepLog.create({ data: { ...input.data, userId: user.id } });
  revalidatePath("/sleep-tracker");
  return { ok: true, message: "Sleep session logged." };
}

export async function removeSleep(id: string) {
  const user = await requireUser();
  await database().sleepLog.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/sleep-tracker");
}
