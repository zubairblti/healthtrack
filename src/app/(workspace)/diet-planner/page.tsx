import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { database } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { GeneratePlanForm } from "./generate-form";

async function DietPlanner() {
  const user = await requireUser();
  const plans = await database().dietPlan.findMany({
    where: { userId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, title: true, status: true, startsOn: true },
  });

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Diet planner</h1>
        <section className="grid gap-4 rounded-xl border border-[#dbe8e2] bg-white p-5">
          <p className="text-sm">Generate a general food plan from your current profile, eligible catalog foods, and nutrition targets.</p>
          <GeneratePlanForm />
        </section>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="font-semibold">Saved plans</h2>
          {plans.length > 0 ? (
            <ul className="mt-3 divide-y divide-[#dbe8e2]">
              {plans.map((plan) => (
                <li key={plan.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <Link href={`/diet-planner/${plan.id}`} className="font-medium underline underline-offset-4">{plan.title}</Link>
                  <span>{plan.startsOn.toISOString().slice(0, 10)} · {plan.status === "ACTIVE" ? "Active" : "Archived"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm">No saved plans.</p>}
        </section>
      </div>
    </main>
  );
}

export default function DietPlannerPage() {
  return <Suspense fallback={<PageLoading message="Loading plans…" />}><DietPlanner /></Suspense>;
}
