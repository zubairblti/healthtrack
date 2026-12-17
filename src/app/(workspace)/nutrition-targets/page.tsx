import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { BmiMeter } from "@/components/bmi-meter";
import { MeasurementTrend } from "@/components/measurement-trend";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { calculationVersion } from "@/lib/health/calculations";
import { profileEstimates } from "@/lib/health/profile-estimates";
import { eligibleNutritionTargets } from "@/lib/nutrition/targets";
import { SaveTargetsForm } from "./save-form";

function display(value: number | null, unit: string, digits = 0) {
  return value === null ? "Unavailable" : `${value.toFixed(digits)}${unit ? ` ${unit}` : ""}`;
}

async function NutritionTargets() {
  const user = await requireUser();
  const report = await profileEstimates(user.id);
  const eligibleTargets = eligibleNutritionTargets(report);
  const saved = await database().nutritionTarget.findFirst({
    where: { userId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { amounts: { include: { nutrient: true } } },
  });
  const { estimates, inputs } = report;
  const readings = [
    ["Resting energy (BMR estimate)", display(estimates.restingKcal, "kcal/day"), "Mifflin–St Jeor"],
    ["Estimated maintenance (TDEE)", display(estimates.maintenanceKcal, "kcal/day"), "Resting energy × activity factor"],
    ["Estimated energy target", display(estimates.targetKcal, "kcal/day"), "Maintenance plus any eligible goal adjustment"],
    ["Estimated deficit", display(estimates.calorieDeficit, "kcal/day"), "Maintenance − energy target when the target is lower"],
    ["Estimated surplus", display(estimates.calorieSurplus, "kcal/day"), "Energy target − maintenance when the target is higher"],
    ["Protein", display(estimates.macros?.proteinG ?? null, "g/day", 1), "20% of energy ÷ 4 kcal/g"],
    ["Carbohydrate", display(estimates.macros?.carbohydrateG ?? null, "g/day", 1), "50% of energy ÷ 4 kcal/g"],
    ["Fat", display(estimates.macros?.fatG ?? null, "g/day", 1), "30% of energy ÷ 9 kcal/g"],
    ["Fiber", display(estimates.macros?.fiberG ?? null, "g/day", 1), "14 g per 1,000 kcal"],
    ["Total water reference", display(estimates.totalWaterMl, "mL/day"), "Adult Adequate Intake includes water in food and beverages"],
    ["Waist-to-height ratio", display(estimates.waistHeightRatio, "", 2), "Waist circumference ÷ height"],
    ["Estimated body fat", display(estimates.bodyFatEstimate, "%", 1), "Relative Fat Mass, based on height, waist and sex input"],
  ];

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-5xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">Health estimates</h1>
          <p className="mt-2 text-sm text-[#415d54]">Estimates use your recorded profile and measurements. Follow any clinician-provided restrictions.</p>
        </header>
        <BmiMeter bmi={estimates.bmi} category={estimates.bmiCategory} />
        {estimates.notes.length > 0 && (
          <ul className="grid gap-2 rounded-xl border border-[#dbe8e2] bg-white p-5 text-sm">
            {estimates.notes.map((message) => <li key={message}>{message}</li>)}
          </ul>
        )}
        <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
          <h2 className="text-lg font-semibold">Calculation inputs</h2>
          <p className="mt-2 text-sm">Version {calculationVersion} · age {display(inputs.age, "years")} · height {display(inputs.heightCm, "cm", 1)} · weight {display(inputs.weightKg, "kg", 1)} · waist {display(inputs.waistCm, "cm", 1)}.</p>
          <p className="mt-2 text-sm">Equation sex input {inputs.sex || "unavailable"} · activity factor {display(estimates.activityFactor, "", 2)}. BMI uses kg ÷ m². Resting energy uses 10 × kg + 6.25 × cm − 5 × age, with the sex-specific constant.</p>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            {readings.map(([label, value, method]) => (
              <div key={label} className="rounded-xl border border-[#dbe8e2] p-4">
                <dt className="text-sm font-medium">{label}</dt>
                <dd className="mt-1 text-xl font-semibold">{value}</dd>
                <dd className="mt-1 text-xs text-[#415d54]">{method}</dd>
              </div>
            ))}
          </dl>
        </section>
        {(eligibleTargets || saved) && (
          <section className="grid gap-4 rounded-2xl border border-[#dbe8e2] bg-white p-6">
            <h2 className="text-lg font-semibold">Saved nutrition targets</h2>
            {eligibleTargets && <SaveTargetsForm />}
            {saved && (
              <>
                <p className="text-sm">Snapshot for {saved.effectiveDate.toISOString().slice(0, 10)} · rules {saved.ruleVersion}. Upper limits are ceilings.</p>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {saved.amounts.map(({ nutrient, target, upperLimit, reference }) => (
                    <div key={nutrient.id} className="rounded-lg border border-[#dbe8e2] p-3 text-sm">
                      <dt className="font-medium">{nutrient.name}</dt>
                      <dd>{target?.toString() ?? "Unavailable"} {nutrient.unit}/day</dd>
                      {upperLimit && <dd>Upper limit {upperLimit.toString()} {nutrient.unit}/day</dd>}
                      {reference && <dd><a href={reference} className="underline underline-offset-4">Reference</a></dd>}
                    </div>
                  ))}
                </dl>
              </>
            )}
          </section>
        )}
        <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
          <h2 className="text-lg font-semibold">Weight history</h2>
          <p className="mt-2 text-sm">Target {display(report.targetWeight, "kg", 1)} · change over displayed weights {display(report.weightChange, "kg", 2)}</p>
          {report.history.length > 1 && (
            <MeasurementTrend unit="kg" points={report.history.map(({ measuredAt, weightKg }) => ({
              date: measuredAt.toISOString().slice(0, 10), value: weightKg,
            }))} />
          )}
          {report.history.length > 0 ? (
            <ul className="mt-4 divide-y divide-[#dbe8e2] text-sm">
              {report.history.toReversed().map(({ id, measuredAt, weightKg }) => (
                <li key={id} className="flex justify-between gap-4 py-2">
                  <time dateTime={measuredAt.toISOString()}>{measuredAt.toISOString().slice(0, 10)}</time>
                  <span>{display(weightKg, "kg", 2)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm">No weight measurements recorded.</p>}
          {report.measurementChanges.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold">Change between the last two recorded entries</h3>
              <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                {report.measurementChanges.map(({ label, change, unit }) => (
                  <li key={label}>{label} · {display(change, unit, 2)}</li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/profile" className="mt-4 inline-block text-sm underline underline-offset-4">Update profile and measurements</Link>
        </section>
      </div>
    </main>
  );
}

export default function NutritionTargetsPage() {
  return <Suspense fallback={<PageLoading message="Loading health estimates…" />}><NutritionTargets /></Suspense>;
}
