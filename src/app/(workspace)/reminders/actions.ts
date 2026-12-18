"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { nextReminderTime } from "@/lib/reminders";

const reminderInput = z.object({ title: z.string().trim().min(1).max(180), kind: z.enum(["water", "meal", "workout", "medication", "custom"]), due: z.string().datetime().optional() });

export async function createReminder(form: FormData) {
  const user = await requireUser();
  const parsed = reminderInput.safeParse({ title: form.get("title"), kind: form.get("kind"), due: form.get("due") || undefined });
  if (!parsed.success) return;
  await database().reminder.create({ data: { userId: user.id, title: parsed.data.title, kind: parsed.data.kind, timeZone: "Asia/Karachi", nextDueAt: parsed.data.due ? new Date(parsed.data.due) : null, recurrence: { frequency: "once" } } });
  redirect("/reminders");
}

export async function toggleReminder(id: string, enabled: boolean) {
  const user = await requireUser();
  await database().reminder.updateMany({ where: { id, userId: user.id }, data: { enabled } });
  redirect("/reminders");
}

export async function deleteReminder(id: string) {
  const user = await requireUser();
  await database().reminder.deleteMany({ where: { id, userId: user.id } });
  redirect("/reminders");
}

export async function deliverDueNotifications() {
  const user = await requireUser();
  const now = new Date();
  const reminders = await database().reminder.findMany({ where: { userId: user.id, enabled: true, nextDueAt: { lte: now, not: null } } });
  for (const reminder of reminders) await database().$transaction(async (tx) => {
    const scheduledAt = reminder.nextDueAt;
    if (!scheduledAt) return;
    const next = nextReminderTime(scheduledAt, reminder.recurrence);
    const claimed = await tx.reminder.updateMany({
      where: { id: reminder.id, userId: user.id, enabled: true, nextDueAt: scheduledAt },
      data: { nextDueAt: next, enabled: next !== null },
    });
    if (claimed.count) await tx.notification.create({ data: { userId: user.id, reminderId: reminder.id, title: reminder.title, scheduledAt } });
  });
  redirect("/reminders");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  await database().notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  redirect("/reminders");
}
