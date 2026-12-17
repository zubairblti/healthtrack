import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { database } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { dateKey } from "@/lib/food/diary-values";
import { removeWater } from "./actions";
import { WaterForm } from "./form";

async function WaterTracker() {
  const user = await requireUser();
  const prisma = database();
  const now = new Date();
  const [preferences, profile, logs] = await Promise.all([
    prisma.userPreferences.findUnique({ where: { userId: user.id }, select: { timeZone: true } }),
    prisma.userProfile.findUnique({ where: { userId: user.id }, select: { clinicianNotes: true } }),
    prisma.waterLog.findMany({
      where: { userId: user.id, consumedAt: { gte: new Date(now.getTime() - 8 * 86_400_000) } },
      orderBy: { consumedAt: "desc" },
    }),
  ]);
  const timeZone = preferences?.timeZone ?? "Asia/Karachi";
  const today = dateKey(timeZone, now);
  const firstDay = new Date(new Date(today).getTime() - 6 * 86_400_000).toISOString().slice(0, 10);
  const week = logs.filter((log) => dateKey(timeZone, log.consumedAt) >= firstDay);
  const todayLogs = week.filter((log) => dateKey(timeZone, log.consumedAt) === today);
  const format = new Intl.DateTimeFormat("en-PK", { timeZone, dateStyle: "medium", timeStyle: "short" });
  const weekAverage = week.length ? Math.round(week.reduce((total, log) => total + log.volumeMl, 0) / 7) : null;

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-3xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Water tracker</h1>
        <section className="grid gap-3 rounded-xl border border-[#dbe8e2] bg-white p-5">
          <p className="text-xl font-semibold">{todayLogs.reduce((total, log) => total + log.volumeMl, 0)} mL recorded today</p>
          <p className="text-sm">{weekAverage === null ? "No water recorded this week." : `Seven-day recorded average: ${weekAverage} mL/day. Missing days contribute no recorded intake.`}</p>
          {profile?.clinicianNotes && <p className="text-sm">Follow the fluid limits provided by your clinician.</p>}
          <WaterForm />
        </section>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="font-semibold">Last seven days</h2>
          {week.length ? <ul className="mt-2 divide-y divide-[#dbe8e2] text-sm">
            {week.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span>{format.format(log.consumedAt)} · {log.volumeMl} mL</span>
                <form action={removeWater.bind(null, log.id)}><button type="submit" className="underline underline-offset-4">Remove</button></form>
              </li>
            ))}
          </ul> : <p className="mt-2 text-sm">No water logs yet.</p>}
        </section>
      </div>
    </main>
  );
}

export default function WaterTrackerPage() {
  return <Suspense fallback={<PageLoading message="Loading water tracker…" />}><WaterTracker /></Suspense>;
}
