import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { database } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { archivePlan, adjustPlanPortion, duplicatePlan, toggleMealLock, regenerateMeal, regenerateDay } from "../actions";
import { markPlannedConsumed } from "../../food-diary/actions";

const details = z.object({
  targets: z.array(z.object({ code: z.string(), target: z.number() })),
  dailyGaps: z.array(z.array(z.object({ code: z.string(), target: z.number(), known: z.number().nullable() }))),
  verifiedLabContext: z.array(z.object({ code: z.string(), name: z.string(), value: z.number().nullable(), unit: z.string().nullable(), reportDate: z.string() })).default([]),
  medicalGuidance: z.array(z.object({ ruleId: z.string(), marker: z.string(), explanation: z.string(), reference: z.string(), limitation: z.string() })).default([]),
});

async function DietPlan({ params }: Pick<PageProps<"/diet-planner/[planId]">, "params">) {
  const user = await requireUser();
  const { planId } = await params;
  const prisma = database();
  const plan = await prisma.dietPlan.findUnique({
    where: { id: planId, userId: user.id },
    include: { days: { orderBy: { day: "asc" }, include: { meals: { orderBy: { position: "asc" }, include: { items: { orderBy: { position: "asc" } } } } } } },
  });
  if (!plan) notFound();
  const parsed = details.safeParse(plan.constraints);
  const targets = parsed.success ? parsed.data.targets : [];
  const nutrients = new Map((await prisma.nutrient.findMany({
    where: { code: { in: targets.map(({ code }) => code) } }, select: { code: true, name: true, unit: true },
  })).map((nutrient) => [nutrient.code, nutrient]));

  return (
    <main className="workspace-page">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/diet-planner" className="w-fit text-sm underline underline-offset-4">Diet planner</Link>
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">{plan.title}</h1>
          <p className="mt-2 text-sm">{plan.status === "ACTIVE" ? "Active" : "Archived"} · Rules {plan.ruleVersion}</p>
          <p className="mt-2 text-sm">
          </p>
        </header>
        {parsed.success && parsed.data.verifiedLabContext.length > 0 && <section className="card"><h2>Verified laboratory context</h2><p className="text-sm">These verified results are retained with the plan for clinical context and do not replace clinician guidance.</p><ul className="text-sm">{parsed.data.verifiedLabContext.map((result) => <li key={`${result.code}-${result.reportDate}`}>{result.name}: {result.value ?? "Unavailable"} {result.unit ?? ""} · {result.reportDate}</li>)}</ul></section>}
        {plan.days.map((day, index) => {
          const gaps = parsed.success ? parsed.data.dailyGaps[index] ?? [] : [];
          return (
            <section key={day.id} className="grid gap-4 rounded-xl border border-[#dbe8e2] bg-white p-5">
              <h2 className="text-lg font-semibold">{day.day.toISOString().slice(0, 10)}</h2>
              {plan.status === "ACTIVE" && <form action={regenerateDay.bind(null, day.id, plan.id)}><button type="submit" className="text-sm underline underline-offset-4">Regenerate unlocked meals for this day</button></form>}
              {day.meals.map((meal) => (
                <div key={meal.id} className="grid gap-2">
                  <h3 className="font-medium">{meal.name}</h3>
                  {plan.status === "ACTIVE" && <form action={toggleMealLock.bind(null, meal.id, plan.id, !meal.locked)}><button type="submit" className="text-sm underline underline-offset-4">{meal.locked ? "Unlock meal" : "Lock meal"}</button></form>}
                  {plan.status === "ACTIVE" && !meal.locked && <form action={regenerateMeal.bind(null, meal.id, plan.id)}><button type="submit" className="text-sm underline underline-offset-4">Regenerate meal</button></form>}
                  <ul className="grid gap-1 text-sm">
                    {meal.items.map((item) => (
                      <li key={item.id} className="flex flex-wrap justify-between gap-2">
                        <span>{item.itemName}</span><span>{item.quantity.toString()} {item.unit}</span>
                        {plan.status === "ACTIVE" && <form action={adjustPlanPortion.bind(null, item.id)}><input type="hidden" name="planId" value={plan.id} /><input name="quantity" type="number" min="1" max="10000" step="0.1" defaultValue={item.quantity.toString()} aria-label={`Adjust ${item.itemName} portion`} /><button type="submit" className="underline underline-offset-4">Adjust portion</button></form>}
                        {plan.status === "ACTIVE" && (
                          <form action={markPlannedConsumed.bind(null, item.id)}>
                            <button type="submit" className="underline underline-offset-4">Mark consumed</button>
                          </form>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {gaps.length > 0 && <details className="text-sm">
                <summary className="cursor-pointer font-medium">Nutrients below 90% of target in known data</summary>
                <ul className="mt-2 grid gap-1">
                  {gaps.map(({ code, known, target }) => (
                    <li key={code}>{nutrients.get(code)?.name ?? code} · {known?.toFixed(1) ?? "Unavailable"} / {target.toFixed(1)} {nutrients.get(code)?.unit}</li>
                  ))}
                </ul>
              </details>}
            </section>
          );
        })}
        <p className="text-sm">Allergens and dietary restrictions require reliable product information. Follow any clinician-provided restrictions before using a plan.</p>
        {plan.status === "ACTIVE" && <><form action={archivePlan.bind(null, plan.id)}><button className="auth-button" type="submit">Archive plan</button></form><form action={duplicatePlan.bind(null, plan.id)}><button className="auth-button" type="submit">Duplicate plan</button></form></>}
      </div>
    </main>
  );
}

export default function DietPlanPage(props: PageProps<"/diet-planner/[planId]">) {
  return <Suspense fallback={<PageLoading message="Loading plan…" />}><DietPlan params={props.params} /></Suspense>;
}
