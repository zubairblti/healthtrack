import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { findLabCandidates } from "@/lib/reports/candidates";
import { ExtractReportButton, LabResultForm, ReportSettings } from "../forms";

async function Report({ params }: Pick<PageProps<"/medical-reports/[reportId]">, "params">) {
  const user = await requireUser();
  const { reportId } = await params;
  const prisma = database();
  const report = await prisma.medicalReport.findUnique({
    where: { id: reportId, userId: user.id },
    include: {
      files: { select: { id: true, originalName: true, contentType: true } },
      results: { orderBy: [{ reportDate: "desc" }, { createdAt: "desc" }] },
    },
  });
  if (!report) notFound();

  const definitions = await prisma.labTestDefinition.findMany({
    select: { id: true, name: true, aliases: true }, orderBy: { name: "asc" },
  });
  const candidates = report.status === "EXTRACTED" && report.extractedText
    ? findLabCandidates(report.extractedText, definitions) : [];
  const options = definitions.map(({ id, name }) => ({ id, name }));
  const reportDate = report.reportDate.toISOString().slice(0, 10);
  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/medical-reports" className="text-sm underline underline-offset-4">Medical reports</Link>
        <header>
          <h1 className="break-words text-3xl font-semibold tracking-tight">{report.title}</h1>
          <p className="mt-2 text-sm text-[#415d54]">{reportDate} · {report.category}{report.laboratory && ` · ${report.laboratory}`}</p>
        </header>
        {report.notes && <p className="whitespace-pre-wrap break-words rounded-xl border border-[#dbe8e2] bg-white p-5 text-sm">{report.notes}</p>}
        {report.files.map((file) => (
          <section key={file.id} className="rounded-xl border border-[#dbe8e2] bg-white p-5">
            <h2 className="break-words font-semibold">{file.originalName}</h2>
            {file.contentType.startsWith("image/") && (
              <Image
                unoptimized src={`/api/reports/files/${file.id}?preview=1`} alt="Original uploaded medical report"
                width={800} height={600} className="mt-3 max-h-96 w-auto max-w-full object-contain"
              />
            )}
            {file.contentType === "application/pdf" && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm">Preview first page</summary>
                <Image
                  unoptimized src={`/api/reports/files/${file.id}?preview=1`} alt="First page of the uploaded medical report"
                  width={800} height={600} className="mt-3 max-h-96 w-auto max-w-full object-contain"
                />
              </details>
            )}
            <a href={`/api/reports/files/${file.id}`} download className="mt-3 inline-block text-sm underline underline-offset-4">Download original</a>
          </section>
        ))}
        {report.files.length > 0 && (
          <section className="grid gap-3 rounded-xl border border-[#dbe8e2] bg-white p-5">
            <h2 className="text-lg font-semibold">Local extraction</h2>
            {report.status === "FAILED" && <p className="text-sm">Extraction failed. Enter results manually or try again.</p>}
            {report.status === "PENDING" && <p className="text-sm">Extraction is running. Refresh this page to see its progress.</p>}
            {report.extractedText && (
              <details>
                <summary className="cursor-pointer font-medium">Read extracted text{report.confidence && ` · OCR confidence ${report.confidence.toFixed(0)}%`}</summary>
                <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#f5f7fa] p-3 text-sm">{report.extractedText}</pre>
              </details>
            )}
            {candidates.length > 0 && <p className="text-sm">Review suggested results against the original file before saving.</p>}
            {candidates.map((candidate) => (
              <details key={candidate.definitionId} className="rounded-lg border border-[#dbe8e2] p-4">
                <summary className="cursor-pointer font-medium">{candidate.name} · {candidate.numericValue} {candidate.unit}</summary>
                <div className="mt-4"><LabResultForm reportId={report.id} definitions={options} initial={candidate} extracted /></div>
              </details>
            ))}
            <div><ExtractReportButton reportId={report.id} retry={report.status !== "MANUAL"} /></div>
          </section>
        )}
        <section className="grid gap-4 rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="text-lg font-semibold">Laboratory results</h2>
          {report.results.length === 0 && <p className="text-sm text-[#415d54]">No results recorded.</p>}
          {report.results.map((result) => {
            const measured = result.numericValue;
            const range = result.status === "UNVERIFIED" ? "Unverified"
              : !measured || !result.unit || (!result.lowerLimit && !result.upperLimit) ? "Verified"
              : result.lowerLimit && measured.lessThan(result.lowerLimit) ? "Below report range"
              : result.upperLimit && measured.greaterThan(result.upperLimit) ? "Above report range"
              : result.lowerLimit && result.upperLimit ? "Within report range"
              : "Verified · partial range";
            return (
              <details key={result.id} className="rounded-lg border border-[#dbe8e2] p-4">
                <summary className="cursor-pointer break-words text-sm">
                  <span className="font-semibold">{result.name}</span>
                  {" · "}{result.numericValue?.toString() ?? result.qualitativeValue}{result.unit && ` ${result.unit}`}{` · ${range}`}
                </summary>
                {(result.lowerLimit || result.upperLimit || result.referenceText) && (
                  <p className="mt-2 text-sm">{result.referenceText ?? `Report limits ${result.lowerLimit?.toString() ?? "—"} to ${result.upperLimit?.toString() ?? "—"} ${result.unit ?? ""}`}</p>
                )}
                <div className="mt-4">
                  <LabResultForm reportId={report.id} resultId={result.id} definitions={options}
                    initial={{
                      definitionId: result.definitionId, name: result.name, numericValue: result.numericValue?.toString(),
                      qualitativeValue: result.qualitativeValue, unit: result.unit, lowerLimit: result.lowerLimit?.toString(),
                      upperLimit: result.upperLimit?.toString(), referenceText: result.referenceText, notes: result.notes,
                      verified: result.status === "VERIFIED",
                    }} />
                </div>
              </details>
            );
          })}
          <p className="text-sm text-[#415d54]">Range labels compare a verified number with the limits you recorded from the lab. Discuss unexpected results with a qualified healthcare professional.</p>
          <details className="rounded-lg border border-[#dbe8e2] p-4">
            <summary className="cursor-pointer font-semibold">Add a laboratory result</summary>
            <div className="mt-4"><LabResultForm reportId={report.id} definitions={options} /></div>
          </details>
        </section>
        <ReportSettings reportId={report.id} initial={{
          title: report.title, laboratory: report.laboratory, category: report.category,
          reportDate, doctorName: report.doctorName, notes: report.notes,
        }} />
      </div>
    </main>
  );
}

export default function MedicalReportPage(props: PageProps<"/medical-reports/[reportId]">) {
  return <Suspense fallback={<PageLoading message="Loading report…" />}><Report params={props.params} /></Suspense>;
}
