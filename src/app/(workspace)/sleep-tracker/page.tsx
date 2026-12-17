import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { database } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { dateKey } from "@/lib/food/diary-values";
import { SleepForm } from "./form";
import { removeSleep } from "./actions";

async function SleepTracker() {
  const user = await requireUser();
  const prisma = database();
  const [prefs, sessions] = await Promise.all([
    prisma.userPreferences.findUnique({ where: { userId: user.id }, select: { timeZone: true } }),
    prisma.sleepLog.findMany({ where: { userId: user.id }, orderBy: { wakeTime: "desc" }, take: 100 }),
  ]);
  const zone = prefs?.timeZone ?? "Asia/Karachi";
  const today = dateKey(zone);
  const startOfWeek = new Date(new Date(today).getTime() - 6 * 86_400_000).toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const hours = ({ bedtime, wakeTime }: typeof sessions[number]) => (wakeTime.getTime() - bedtime.getTime()) / 3_600_000;
  const average = (entries: typeof sessions) => entries.length
    ? `${(entries.reduce((sum, entry) => sum + hours(entry), 0) / entries.length).toFixed(1)} hours`
    : "Unavailable";
  const week = sessions.filter((item) => dateKey(zone, item.wakeTime) >= startOfWeek);
  const thisMonth = sessions.filter((item) => dateKey(zone, item.wakeTime).startsWith(month));
  const format = new Intl.DateTimeFormat("en-PK", { timeZone: zone, dateStyle: "medium", timeStyle: "short" });

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-3xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Sleep tracker</h1>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5"><SleepForm /></section>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="font-semibold">Sleep history</h2>
          <p className="mt-2 text-sm">Average per recorded session · last seven days: {average(week)} · this month: {average(thisMonth)}</p>
          <ul className="mt-3 divide-y divide-[#dbe8e2]">
            {sessions.map((session) => (
              <li key={session.id} className="grid gap-1 py-3 text-sm">
                <strong>{hours(session).toFixed(1)} hours{session.quality !== null && ` · Quality ${session.quality}/5`}</strong>
                <span>{format.format(session.bedtime)} to {format.format(session.wakeTime)}</span>
                {session.notes && <p className="break-words">{session.notes}</p>}
                <form action={removeSleep.bind(null, session.id)}><button type="submit" className="underline underline-offset-4">Remove session</button></form>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

export default function SleepTrackerPage() {
  return <Suspense fallback={<PageLoading message="Loading sleep tracker…" />}><SleepTracker /></Suspense>;
}
