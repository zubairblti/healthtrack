import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { databaseOptions } from "../src/lib/database-options.mjs";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const prisma = new PrismaClient({ adapter: new PrismaMariaDb({ ...databaseOptions(process.env.DATABASE_URL), connectionLimit: 2, connectTimeout: 5000 }) });
const nextTime = (date, recurrence) => {
  const next = new Date(date);
  const frequency = recurrence && typeof recurrence === "object" && !Array.isArray(recurrence) ? recurrence.frequency : null;
  if (frequency === "daily") next.setUTCDate(next.getUTCDate() + 1);
  else if (frequency === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  else return null;
  return next;
};

try {
  const now = new Date();
  const due = await prisma.reminder.findMany({ where: { enabled: true, nextDueAt: { lte: now, not: null } }, select: { id: true, userId: true, title: true, recurrence: true, nextDueAt: true } });
  let delivered = 0;
  for (const reminder of due) {
    try { await prisma.$transaction(async (tx) => {
      if (!reminder.nextDueAt) return;
      const scheduledAt = reminder.nextDueAt;
      const claimed = await tx.reminder.updateMany({ where: { id: reminder.id, enabled: true, nextDueAt: scheduledAt }, data: { nextDueAt: nextTime(scheduledAt, reminder.recurrence), enabled: nextTime(scheduledAt, reminder.recurrence) !== null } });
      if (!claimed.count) return;
      await tx.notification.create({ data: { userId: reminder.userId, reminderId: reminder.id, title: reminder.title, scheduledAt } });
      delivered++;
    }); } catch (error) { console.error(JSON.stringify({ reminderId: reminder.id, error: error instanceof Error ? error.message : "delivery failed" })); }
  }
  console.log(JSON.stringify({ checked: due.length, delivered }));
} finally {
  await prisma.$disconnect();
}
