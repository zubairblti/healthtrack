import Link from "next/link";
import { MeasurementTrend } from "@/components/measurement-trend";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { bodyMassIndex } from "@/lib/health/calculations";
import { healthAnalytics } from "@/lib/analytics";
import type { AnalyticsPeriod } from "@/lib/analytics-range";

export const instant = false;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const period: AnalyticsPeriod = params.period === "day" || params.period === "month" ? params.period : "week";
  const customStart = typeof params.start === "string" ? new Date(`${params.start}T00:00:00.000Z`) : null;
  const customEnd = typeof params.end === "string" ? new Date(`${params.end}T00:00:00.000Z`) : null;
  const customRange = customStart && customEnd && Number.isFinite(customStart.getTime()) && Number.isFinite(customEnd.getTime()) && customStart.getTime() <= customEnd.getTime() ? { start: customStart, end: customEnd } : undefined;
  const [points, profile, targets] = await Promise.all([
    healthAnalytics(user.id, period, new Date(), customRange),
    database().userProfile.findUnique({ where: { userId: user.id }, select: { heightCm: true } }),
    database().nutritionTarget.findFirst({
      where: { userId: user.id, effectiveDate: { lte: new Date() } },
      orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      select: { effectiveDate: true, amounts: { select: { target: true, nutrient: { select: { code: true, name: true, unit: true } } } } },
    }),
  ]);
  const heightCm = profile?.heightCm?.toNumber();
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const water = average(points.map(({ waterMl }) => waterMl));
  const sleep = average(points.flatMap(({ sleepHours }) => sleepHours === null ? [] : [sleepHours]));
  const workouts = points.reduce((sum, point) => sum + point.workouts, 0);
  return <main className="page-shell"><Link href="/dashboard" className="text-sm underline">Dashboard</Link><h1>Health analytics</h1><p>Daily nutrition, body, activity, hydration, sleep and verified laboratory trends.</p>
    <nav className="flex flex-wrap items-end gap-3 text-sm"><span className="font-medium">Range:</span><Link href="/analytics?period=day" className="underline">Today</Link><Link href="/analytics?period=week" className="underline">Last 7 days</Link><Link href="/analytics?period=month" className="underline">Last 30 days</Link><form className="flex flex-wrap items-end gap-2" method="get"><label>From<input className="ml-1 rounded-md border bg-background px-2 py-1" type="date" name="start" defaultValue={customStart?.toISOString().slice(0, 10)} /></label><label>To<input className="ml-1 rounded-md border bg-background px-2 py-1" type="date" name="end" defaultValue={customEnd?.toISOString().slice(0, 10)} /></label><button className="auth-button min-h-8 px-3 py-1" type="submit">Apply</button></form></nav>
    <section className="card space-y-2"><h2>Download reports</h2>
      <p className="text-sm text-muted-foreground">Each PDF covers the last 30 days.</p>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link prefetch={false} download className="underline" href="/api/account/reports/progress">Health progress PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/nutrition">Nutrition summary PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/laboratory">Laboratory results PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/lifestyle">Fitness and lifestyle PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/daily">Daily nutrition PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/weekly">Weekly nutrition PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/monthly">Monthly nutrition PDF</Link>
        <Link prefetch={false} download className="underline" href="/api/account/reports/planned">Planned vs consumed PDF</Link>
      </div>
    </section>
    <section className="grid gap-4 sm:grid-cols-3"><div className="card"><h2>Average water</h2><p>{water === null ? "No data" : `${Math.round(water)} mL/day`}</p></div><div className="card"><h2>Average sleep</h2><p>{sleep === null ? "No data" : `${sleep.toFixed(1)} hours`}</p></div><div className="card"><h2>Workouts</h2><p>{workouts}</p></div></section>
    {targets && <p className="text-sm text-muted-foreground">Chart target lines use your latest saved daily targets ({targets.effectiveDate.toISOString().slice(0, 10)}).</p>}
    <div className="grid gap-4 xl:grid-cols-2">
      {([
        ["Logged energy", "kcal", points.map((point) => point.nutrients.energy), "energy"],
        ["Logged protein", "g", points.map((point) => point.nutrients.protein), "protein"],
        ["Logged carbohydrates", "g", points.map((point) => point.nutrients.carbohydrate), "carbohydrate"],
        ["Logged fat", "g", points.map((point) => point.nutrients.fat), "fat"],
        ["Logged weight", "kg", points.map((point) => point.weightKg)],
        ["BMI using current profile height", "kg/m²", points.map(({ weightKg }) => weightKg !== null && heightCm ? bodyMassIndex(weightKg, heightCm) : null)],
        ["Waist measurements", "cm", points.map((point) => point.measurements.waistCm)],
        ["Recorded water intake", "mL", points.map((point) => point.waterMl || null)],
        ["Logged sleep", "hours", points.map((point) => point.sleepHours)],
        ["Recorded workouts", "sessions", points.map((point) => point.workouts || null)],
        ["Verified lab results", "results", points.map((point) => point.verifiedLabs || null)],
      ] as const).map(([title, unit, values, code]) => {
        const target = targets?.amounts.find(({ nutrient }) => nutrient.code === code)?.target?.toNumber();
        const series = points.flatMap(({ date }, index) => {
          const value = values[index];
          return value == null ? [] : [{ date, value }];
        });
        return <section key={title} className="card"><h2>{title}</h2>
          {series.length ? <MeasurementTrend points={series} unit={unit} target={target} /> : <p className="text-sm text-muted-foreground">No entries in this period.</p>}
        </section>;
      })}
    </div>
    <section className="card space-y-2">
      <h2>Nutrient targets and gaps</h2>
      <p className="text-sm text-muted-foreground">Averages include only days with a recorded amount for that nutrient. Gap days use the saved daily summaries.</p>
      {!targets?.amounts.length ? <Link className="underline" href="/nutrition-targets">Save nutrition targets to compare intake</Link> : <div className="overflow-x-auto">
        <table><thead><tr><th>Nutrient</th><th>Average recorded</th><th>Latest daily target</th><th>Days recorded</th><th>Gap days</th></tr></thead>
          <tbody>{targets.amounts.map(({ nutrient, target }) => {
            const amounts = points.flatMap(({ nutrients }) => nutrients[nutrient.code] === undefined ? [] : [nutrients[nutrient.code]]);
            const mean = average(amounts);
            return <tr key={nutrient.code}>
              <th scope="row">{nutrient.name}</th>
              <td>{mean === null ? "—" : `${mean.toFixed(1)} ${nutrient.unit}`}</td>
              <td>{target ? `${target.toString()} ${nutrient.unit}` : "—"}</td>
              <td>{amounts.length}</td>
              <td>{points.filter(({ missingNutrients }) => missingNutrients.includes(nutrient.code)).length}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </section>
    <details className="card"><summary className="cursor-pointer font-semibold">Daily trend table</summary><div className="overflow-x-auto"><table><thead><tr><th>Date</th><th>Calories</th><th>Protein</th><th>Weight</th><th>Water</th><th>Sleep</th><th>Workouts</th><th>Verified labs</th></tr></thead><tbody>{points.map((point) => <tr key={point.date}><td>{point.date}</td><td>{point.nutrients.energy?.toFixed(0) ?? "—"}</td><td>{point.nutrients.protein?.toFixed(1) ?? "—"}</td><td>{point.weightKg?.toFixed(1) ?? "—"}</td><td>{point.waterMl}</td><td>{point.sleepHours?.toFixed(1) ?? "—"}</td><td>{point.workouts}</td><td>{point.verifiedLabs}</td></tr>)}</tbody></table></div></details>
    {targets?.amounts.length ? <details className="card"><summary className="cursor-pointer font-semibold">Target progress visualization</summary><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{targets.amounts.map(({ nutrient, target }) => { const amounts = points.flatMap(({ nutrients }) => nutrients[nutrient.code] === undefined ? [] : [nutrients[nutrient.code]]); const mean = average(amounts); const targetValue = target?.toNumber() ?? null; const percent = mean !== null && targetValue && targetValue > 0 ? Math.min(100, mean / targetValue * 100) : null; return <div key={nutrient.code}><div className="flex justify-between gap-2 text-sm"><span>{nutrient.name}</span><span>{percent === null ? "No data" : `${Math.round(percent)}%`}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${nutrient.name} target progress`} aria-valuenow={percent ?? undefined} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-primary" style={{ width: `${percent ?? 0}%` }} /></div></div>; })}</div></details> : null}
  </main>;
}
