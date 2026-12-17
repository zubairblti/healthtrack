import Link from "next/link";
import { MeasurementTrend } from "@/components/measurement-trend";
import { requireUser } from "@/lib/auth/session";
import { healthAnalytics } from "@/lib/analytics";
import type { AnalyticsPeriod } from "@/lib/analytics-range";

export const instant = false;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const period: AnalyticsPeriod = params.period === "day" || params.period === "month" ? params.period : "week";
  const points = await healthAnalytics(user.id, period);
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const water = average(points.map(({ waterMl }) => waterMl));
  const sleep = average(points.flatMap(({ sleepHours }) => sleepHours === null ? [] : [sleepHours]));
  const workouts = points.reduce((sum, point) => sum + point.workouts, 0);
  return <main className="page-shell"><Link href="/dashboard" className="text-sm underline">Dashboard</Link><h1>Health analytics</h1><p>Daily nutrition, body, activity, hydration, sleep and verified laboratory trends.</p>
    <nav className="flex gap-3 text-sm"><Link href="/analytics?period=day" className="underline">Day</Link><Link href="/analytics?period=week" className="underline">Week</Link><Link href="/analytics?period=month" className="underline">Month</Link></nav>
    <section className="grid gap-4 sm:grid-cols-3"><div className="card"><h2>Average water</h2><p>{water === null ? "No data" : `${Math.round(water)} mL/day`}</p></div><div className="card"><h2>Average sleep</h2><p>{sleep === null ? "No data" : `${sleep.toFixed(1)} hours`}</p></div><div className="card"><h2>Workouts</h2><p>{workouts}</p></div></section>
    <div className="grid gap-4 xl:grid-cols-2">
      {([
        ["Logged energy", "kcal", points.map((point) => point.nutrients.energy)],
        ["Logged protein", "g", points.map((point) => point.nutrients.protein)],
        ["Logged weight", "kg", points.map((point) => point.weightKg)],
        ["Logged sleep", "hours", points.map((point) => point.sleepHours)],
      ] as const).map(([title, unit, values]) => {
        const series = points.flatMap(({ date }, index) => {
          const value = values[index];
          return value == null ? [] : [{ date, value }];
        });
        return <section key={title} className="card"><h2>{title}</h2>
          {series.length ? <MeasurementTrend points={series} unit={unit} /> : <p className="text-sm text-muted-foreground">No entries in this period.</p>}
        </section>;
      })}
    </div>
    <section className="card"><h2>Daily trend</h2><div className="overflow-x-auto"><table><thead><tr><th>Date</th><th>Calories</th><th>Protein</th><th>Weight</th><th>Water</th><th>Sleep</th><th>Workouts</th><th>Verified labs</th></tr></thead><tbody>{points.map((point) => <tr key={point.date}><td>{point.date}</td><td>{point.nutrients.energy?.toFixed(0) ?? "—"}</td><td>{point.nutrients.protein?.toFixed(1) ?? "—"}</td><td>{point.weightKg?.toFixed(1) ?? "—"}</td><td>{point.waterMl}</td><td>{point.sleepHours?.toFixed(1) ?? "—"}</td><td>{point.workouts}</td><td>{point.verifiedLabs}</td></tr>)}</tbody></table></div></section>
  </main>;
}
