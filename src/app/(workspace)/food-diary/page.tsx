import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { dateKey, summarizeSnapshots } from "@/lib/food/diary-values";
import { visibleFoods } from "@/lib/food/visibility";
import { ConsumptionControls, ConsumptionForm } from "./form";

const dayMs = 86_400_000;

async function Diary({ searchParams }: Pick<PageProps<"/food-diary">, "searchParams">) {
  const user = await requireUser();
  const prisma = database();
  const options = await searchParams;
  const preferences = await prisma.userPreferences.findUnique({ where: { userId: user.id }, select: { timeZone: true } });
  const parsedDay = z.iso.date().safeParse(options.date);
  const selected = parsedDay.success ? parsedDay.data : dateKey(preferences?.timeZone ?? "Asia/Karachi");
  const view = options.view === "week" || options.view === "month" ? options.view : "day";
  const day = new Date(selected);
  const start = view === "week" ? new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * dayMs)
    : view === "month" ? new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1)) : day;
  const end = view === "month" ? new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1))
    : new Date(start.getTime() + (view === "week" ? 7 : 1) * dayMs);

  const [logs, definitions, target, foods, recipes] = await Promise.all([
    prisma.foodLog.findMany({
      where: { userId: user.id, date: { gte: start, lt: end } },
      orderBy: { date: "desc" },
      include: { items: { orderBy: { createdAt: "desc" } } },
    }),
    prisma.nutrient.findMany({ select: { code: true, name: true, unit: true } }),
    view === "day" ? prisma.nutritionTarget.findFirst({
      where: { userId: user.id, effectiveDate: { lte: day } },
      orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }],
      include: { amounts: { include: { nutrient: { select: { code: true } } } } },
    }) : null,
    view === "day" ? prisma.foodItem.findMany({
      where: visibleFoods(user.id), orderBy: { name: "asc" },
      select: { id: true, name: true, servings: { select: { id: true, label: true } } },
    }) : [],
    view === "day" ? prisma.recipe.findMany({
      where: { OR: [{ ownerId: user.id }, { ownerId: null }] }, orderBy: { name: "asc" }, select: { id: true, name: true },
    }) : [],
  ]);
  const all = logs.flatMap((log) => log.items);
  const totals = summarizeSnapshots(all.map(({ nutrientSnapshot }) => nutrientSnapshot));
  const expected = new Map(target?.amounts.map(({ target, nutrient }) => [nutrient.code, target]));

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Food diary</h1>
        <form action="/food-diary" className="flex flex-wrap items-end gap-3 rounded-xl border border-[#dbe8e2] bg-white p-5">
          <label className="grid gap-1 text-sm">Date<input name="date" type="date" defaultValue={selected} className="auth-input" /></label>
          <label className="grid gap-1 text-sm">Period
            <select name="view" defaultValue={view} className="auth-input"><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option></select>
          </label>
          <button type="submit" className="auth-button">View consumption</button>
        </form>
        {view === "day" && (
          <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
            <summary className="cursor-pointer font-semibold">Log a food or recipe</summary>
            <div className="mt-4"><ConsumptionForm date={selected} foods={foods} recipes={recipes} /></div>
          </details>
        )}
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="text-lg font-semibold">Recorded nutrition</h2>
          {!all.length ? <p className="mt-2 text-sm">No consumption recorded in this period.</p> : (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {definitions.filter(({ code }) => totals.has(code) || expected.has(code)).map(({ code, name, unit }) => {
                const total = totals.get(code);
                const goal = expected.get(code)?.toNumber();
                const complete = total?.loggedItems === all.length;
                const fraction = complete && goal && total ? total.amount.toNumber() / goal : null;
                return (
                  <div key={code} className="rounded-lg border border-[#dbe8e2] p-3 text-sm">
                    <dt className="font-semibold">{name}</dt>
                    <dd>{total ? `${complete ? "" : "Known subtotal "}${total.amount.toDecimalPlaces(2).toString()} ${unit}` : "Unavailable"}</dd>
                    {goal !== undefined && <dd>Target {Number(goal.toFixed(2))} {unit}</dd>}
                    {fraction !== null && (
                      <>
                        <dd><progress aria-label={`${name} against daily target`} max={1} value={Math.min(1, fraction)} className="w-full accent-[#159b80]" /></dd>
                        <dd>{Math.round(fraction * 100)}% of target{total && (fraction > 1
                          ? ` · ${total.amount.minus(goal ?? 0).toDecimalPlaces(2)} ${unit} above target`
                          : ` · ${total.amount.minus(goal ?? 0).abs().toDecimalPlaces(2)} ${unit} remaining`)}</dd>
                      </>
                    )}
                    {!complete && <dd>{all.length - (total?.loggedItems ?? 0)} entries without data</dd>}
                  </div>
                );
              })}
            </dl>
          )}
        </section>
        {logs.filter((log) => log.items.length).map((log) => (
          <section key={log.id} className="rounded-xl border border-[#dbe8e2] bg-white p-5">
            <h2 className="text-lg font-semibold">{log.date.toISOString().slice(0, 10)}</h2>
            <ul className="mt-3 divide-y divide-[#dbe8e2]">
              {log.items.map((item) => (
                <li key={item.id} className="py-3">
                  <p className="text-sm"><strong>{item.itemName}</strong> · {item.quantity.toString()} {item.unit}{item.meal && ` · ${item.meal}`}</p>
                  {view === "day" && <ConsumptionControls id={item.id} quantity={item.quantity.toString()} date={selected} />}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

export default function FoodDiaryPage(props: PageProps<"/food-diary">) {
  return <Suspense fallback={<PageLoading message="Loading diary…" />}><Diary searchParams={props.searchParams} /></Suspense>;
}
