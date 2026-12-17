"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

export async function addWater(_previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const input = z.object({
    amount: z.string().regex(/^\d{1,5}(?:\.\d{1,3})?$/).transform(Number),
    unit: z.enum(["ml", "l"]),
  }).safeParse(Object.fromEntries(form));
  const amount = input.success ? Math.round(input.data.amount * (input.data.unit === "l" ? 1000 : 1)) : 0;
  if (amount < 1 || amount > 10000) return { message: "Enter a valid amount between 1 and 10,000 mL." };

  await database().waterLog.create({ data: { userId: user.id, consumedAt: new Date(), volumeMl: amount } });
  revalidatePath("/water-tracker");
  return { message: "Water logged." };
}

export async function removeWater(id: string) {
  const user = await requireUser();
  await database().waterLog.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/water-tracker");
}
