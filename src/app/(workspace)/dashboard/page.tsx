import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { MeasurementTrend } from "@/components/measurement-trend";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { dashboardData } from "@/lib/dashboard";
import { BmiMeter } from "@/components/bmi-meter";

async function Dashboard() {
  const user = await requireUser();
  const data = await dashboardData(user.id);
  const labels: Record<string, string> = { energy: "Calories", protein: "Protein", carbohydrate: "Carbohydrate", fat: "Fat", fiber: "Fiber" };

  return (
    <main className="page-shell">
      <div className="grid gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1>Welcome, {user.name}</h1>
          <Link href="/analytics" className="auth-button">View analytics</Link>
        </header>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Health overview">
          {[
            ["Current weight", data.health.inputs.weightKg, "kg", "/nutrition-targets"],
            ["Target weight", data.health.targetWeight, "kg", "/profile"],
            ["Calories today", data.consumption.find(({ code }) => code === "energy")?.known, "kcal", "/food-diary"],
            ["Protein today", data.consumption.find(({ code }) => code === "protein")?.known, "g", "/food-diary"],
            ["Water today", data.waterMl, "mL", "/water-tracker"],
            ["Latest sleep", data.sleepHours, "h", "/sleep-tracker"],
            ["Workouts today", data.todayWorkouts, "sessions", "/workout-history"],
            ["Maintenance estimate", data.health.estimates.maintenanceKcal, "kcal/day", "/nutrition-targets"],
          ].map(([label, value, unit, href]) => <Link key={String(label)} href={String(href)} className="card hover:border-primary">
            <span className="text-sm text-muted-foreground">{label}</span>
            <strong className="block text-xl tabular-nums">{typeof value === "number" ? value.toLocaleString(undefined, { maximumFractionDigits: 1 }) + " " + unit : "No data"}</strong>
          </Link>)}
        </section>
        <section className="card min-w-0">
          <h2>Weight progress</h2>
          {data.health.history.length > 1 ? <MeasurementTrend unit="kg" points={data.health.history.map(({ measuredAt, weightKg }) => ({ date: measuredAt.toISOString().slice(0, 10), value: weightKg }))} /> :
            <p className="text-sm">Record at least two weigh-ins to see your progress. <Link href="/profile" className="underline">Update measurements</Link></p>}
        </section>
        <div className="grid gap-5 lg:grid-cols-2">
          <BmiMeter bmi={data.health.estimates.bmi} category={data.health.estimates.bmiCategory} />
          <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
            <h2 className="text-lg font-semibold">Your measurements</h2>
            <dl className="mt-3 grid gap-2 text-sm">
              <div><dt className="inline font-medium">Current weight: </dt><dd className="inline">{data.health.inputs.weightKg === null ? "Unavailable" : `${data.health.inputs.weightKg} kg`}</dd></div>
              <div><dt className="inline font-medium">Target weight: </dt><dd className="inline">{data.health.targetWeight === null ? "Unavailable" : `${data.health.targetWeight} kg`}</dd></div>
              <div><dt className="inline font-medium">Resting energy estimate: </dt><dd className="inline">{data.health.estimates.restingKcal === null ? "Unavailable" : `${Math.round(data.health.estimates.restingKcal)} kcal/day`}</dd></div>
              <div><dt className="inline font-medium">Maintenance estimate: </dt><dd className="inline">{data.health.estimates.maintenanceKcal === null ? "Unavailable" : `${Math.round(data.health.estimates.maintenanceKcal)} kcal/day`}</dd></div>
            </dl>
          </section>
          <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
            <h2 className="text-lg font-semibold">Food diary today</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              {data.consumption.map(({ code, known, partial, target }) => (
                <div key={code}>
                  <dt className="font-medium">{labels[code]}</dt>
                  <dd>{known === null ? "Unavailable" : `${partial ? "Known " : ""}${known.toFixed(1)} ${code === "energy" ? "kcal" : "g"}`}</dd>
                  {target !== null && <dd className="text-xs">Saved target {target.toFixed(1)} {code === "energy" ? "kcal" : "g"}</dd>}
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
            <h2 className="text-lg font-semibold">Lifestyle</h2>
            <dl className="mt-3 grid gap-2 text-sm">
              <div><dt className="inline font-medium">Water today: </dt><dd className="inline">{data.waterMl === null ? "No entries" : `${data.waterMl} mL`}</dd></div>
              <div><dt className="inline font-medium">Workouts today: </dt><dd className="inline">{data.todayWorkouts}</dd></div>
              <div><dt className="inline font-medium">Latest sleep: </dt><dd className="inline">{data.sleepHours === null ? "No entries" : `${data.sleepHours.toFixed(1)} hours`}</dd></div>
            </dl>
          </section>
          <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
            <h2 className="text-lg font-semibold">Meals planned today</h2>
            {data.plan
              ? <p className="mt-3 text-sm"><Link href={`/diet-planner/${data.plan.planId}`} className="underline underline-offset-4">{data.plan.meals.map(({ name }) => name).join(", ")}</Link>
                </p>
              : <p className="mt-3 text-sm">No active plan for today.</p>}
          </section>
          {data.adherence && <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6"><h2 className="text-lg font-semibold">Plan adherence</h2><dl className="mt-3 grid grid-cols-2 gap-2 text-sm">{data.adherence.nutrients.filter(({ code }) => ["energy", "protein", "carbohydrate", "fat", "fiber"].includes(code)).map(({ code, adherence }) => <div key={code}><dt className="font-medium">{labels[code] ?? code}</dt><dd>{adherence === null ? "Unavailable" : `${Math.round(adherence * 100)}% consumed`}</dd></div>)}</dl></section>}
          <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
            <h2 className="text-lg font-semibold">Medical reports</h2>
            {data.hemoglobin ? <p className="mt-3 text-sm">Latest verified hemoglobin{" "}
              <Link className="underline underline-offset-4" href={`/medical-reports/${data.hemoglobin.reportId}`}>
                {data.hemoglobin.numericValue?.toString()} {data.hemoglobin.unit ?? ""} · {data.hemoglobin.reportDate.toISOString().slice(0, 10)}
              </Link>
            </p> : <p className="mt-3 text-sm">No verified hemoglobin result recorded.</p>}
            {data.reports.length > 0 && <ul className="mt-3 grid gap-1 text-sm">
              {data.reports.map(({ id, title, reportDate }) => (
                <li key={id}><Link href={`/medical-reports/${id}`} className="underline underline-offset-4">{title}</Link> · {reportDate.toISOString().slice(0, 10)}</li>
              ))}
            </ul>}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return <Suspense fallback={<PageLoading message="Loading your account…" />}><Dashboard /></Suspense>;
}
