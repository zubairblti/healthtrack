"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import Link from "next/link";
import { Activity } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

type Point = { date: string; value: number | null; target?: number | null };

function Trend({ title, unit, points, color = "#159b80", target }: { title: string; unit: string; points: Point[]; color?: string; target?: number | null }) {
  const values = points.filter(({ value }) => value != null);
  return <section aria-label={`${title} chart`} className="min-w-0 rounded-lg border bg-background p-3">
    <div className="flex items-baseline justify-between gap-2"><h3 className="text-sm font-semibold">{title}</h3><span className="text-xs text-muted-foreground">{unit}</span></div>
    {values.length < 1 ? <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Activity className="size-4 shrink-0" aria-hidden /><span>No recorded data yet.</span>{title === "Weight" && <Link className="ml-auto underline" href="/profile">Add measurements</Link>}{title === "Calories" && <Link className="ml-auto underline" href="/food-diary">Log food</Link>}</div> : <ChartContainer config={{ value: { label: unit, color } }} className="mt-2 h-36 w-full"><LineChart accessibilityLayer data={points} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}><CartesianGrid vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={24} /><YAxis width={42} domain={["auto", "auto"]} tickLine={false} axisLine={false} /><ChartTooltip content={<ChartTooltipContent />} /><Line dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2} dot={false} isAnimationActive={false} />{target != null && <Line dataKey="target" stroke="#e6a04a" strokeDasharray="4 4" dot={false} isAnimationActive={false} />}</LineChart></ChartContainer>}
  </section>;
}

export function DashboardCharts({ points }: { points: { date: string; nutrients: Record<string, number>; weightKg: number | null; waterMl: number; sleepHours: number | null; workouts: number }[] }) {
  const series = (value: (point: typeof points[number]) => number | null | undefined, target?: number | null) => points.map((point) => ({ date: point.date.slice(5), value: value(point) ?? null, target }));
  return <section className="card"><div><h2>Recent progress</h2><p className="text-sm text-muted-foreground">Recorded values from the last seven days. Missing entries remain blank.</p></div><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><Trend title="Weight" unit="kg" points={series(({ weightKg }) => weightKg)} color="#123d35" /><Trend title="Calories" unit="kcal" points={series(({ nutrients }) => nutrients.energy, null)} /><Trend title="Water" unit="mL" points={series(({ waterMl }) => waterMl || null)} color="#3b82f6" /><Trend title="Sleep" unit="hours" points={series(({ sleepHours }) => sleepHours)} color="#8b5cf6" /><Trend title="Workout activity" unit="sessions" points={series(({ workouts }) => workouts || null)} color="#e6a04a" /></div></section>;
}

export function NutritionProgress({ consumption }: { consumption: { code: string; known: number | null; target: number | null }[] }) {
  const labels: Record<string, string> = { energy: "Calories", protein: "Protein", carbohydrate: "Carbohydrates", fat: "Fat", fiber: "Fiber" };
  return <section className="card"><div><h2>Nutrition progress</h2><p className="text-sm text-muted-foreground">Today’s recorded intake compared with saved targets.</p></div><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{consumption.map(({ code, known, target }) => { const percent = known != null && target && target > 0 ? Math.min(100, known / target * 100) : null; return <div key={code} className="min-w-0"><div className="flex justify-between gap-2 text-sm"><span>{labels[code]}</span><span className="tabular-nums">{known == null ? "No data" : `${known.toFixed(1)}${target ? ` / ${target.toFixed(1)}` : ""}`}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${labels[code]} progress`} aria-valuenow={percent ?? undefined} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${percent ?? 0}%` }} /></div></div>; })}</div></section>;
}
