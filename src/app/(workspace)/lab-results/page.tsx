import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { MeasurementTrend } from "@/components/measurement-trend";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

type LabPageProps = Pick<PageProps<"/lab-results">, "searchParams">;

async function LabResults({ searchParams }: LabPageProps) {
  const user = await requireUser();
  const { test, unit } = await searchParams;
  const results = await database().labTestResult.findMany({
    where: { report: { userId: user.id } },
    include: { definition: { select: { id: true, name: true } }, report: { select: { id: true, title: true } } },
    orderBy: [{ reportDate: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  function seriesId(result: typeof results[number]) {
    return result.definitionId ?? result.name.trim().toLowerCase();
  }
  const choices = new Map(results.map((result) => [seriesId(result), result.definition?.name ?? result.name]));
  const selected = typeof test === "string" && choices.has(test) ? test : choices.keys().next().value;
  const history = results.filter((result) => seriesId(result) === selected);
  const comparable = history.filter((result) => result.status === "VERIFIED" && result.numericValue !== null && result.unit);
  const units = [...new Set(comparable.map((result) => result.unit).filter((value): value is string => Boolean(value)))];
  const selectedUnit = units.find((value) => value === unit) ?? units[0];
  const points = comparable.toReversed().filter((result) => result.unit === selectedUnit).map((result) => ({
    date: result.reportDate.toISOString().slice(0, 10),
    value: Number(result.numericValue),
  }));

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/medical-reports" className="w-fit text-sm underline underline-offset-4">Medical reports</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Lab results</h1>
        {!selected ? <p className="text-sm">No laboratory results recorded.</p> : (
          <section className="grid gap-4 rounded-xl border border-[#dbe8e2] bg-white p-5">
            <form action="/lab-results" className="flex flex-wrap items-end gap-3">
              <label className="grid flex-1 gap-1 text-sm">Test
                <select className="auth-input" name="test" defaultValue={selected}>
                  {[...choices].map(([value, name]) => <option value={value} key={value}>{name}</option>)}
                </select>
              </label>
              {units.length > 0 && (
                <label className="grid gap-1 text-sm">Chart unit
                  <select className="auth-input" name="unit" defaultValue={selectedUnit}>
                    {units.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
              )}
              <button className="auth-button" type="submit">View results</button>
            </form>
            {points.length > 1 && selectedUnit ? <MeasurementTrend points={points} unit={selectedUnit} /> : (
              <p className="text-sm text-[#415d54]">A trend requires at least two verified numeric results in the same unit.</p>
            )}
            <p className="text-sm text-[#415d54]">Results are shown with the ranges and verification status saved for each report. Methods and reference ranges can vary by laboratory.</p>
            <ul className="divide-y divide-[#dbe8e2]">
              {history.map((result) => (
                <li key={result.id} className="grid gap-1 py-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>{result.numericValue?.toString() ?? result.qualitativeValue}{result.unit && ` ${result.unit}`}</strong>
                    <span>{result.status === "VERIFIED" ? "Verified" : "Unverified"}</span>
                  </div>
                  <p>{result.reportDate.toISOString().slice(0, 10)} · <Link href={`/medical-reports/${result.report.id}`} className="underline underline-offset-4">{result.report.title}</Link></p>
                  {(result.lowerLimit || result.upperLimit || result.referenceText) && (
                    <p className="text-[#415d54]">{result.referenceText ?? `Report range ${result.lowerLimit?.toString() ?? "—"} to ${result.upperLimit?.toString() ?? "—"}`}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

export default function LabResultsPage(props: PageProps<"/lab-results">) {
  return <Suspense fallback={<PageLoading message="Loading lab results…" />}><LabResults searchParams={props.searchParams} /></Suspense>;
}
