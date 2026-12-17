"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { labResultInput, reportValues } from "@/lib/reports/input";
import { extractReportText } from "@/lib/reports/extract";

type State = { message: string };

export async function editReport(reportId: string, _previous: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const input = reportValues(form);
  if (!input.success) return { message: "Check the title, date and category." };

  const updated = await database().$transaction(async (tx) => {
    const result = await tx.medicalReport.updateMany({ where: { id: reportId, userId: user.id }, data: input.data });
    if (result.count !== 1) return false;
    await tx.labTestResult.updateMany({
      where: { reportId, report: { userId: user.id } },
      data: { reportDate: input.data.reportDate },
    });
    return true;
  });
  if (!updated) return { message: "Report unavailable." };
  redirect(`/medical-reports/${reportId}`);
}

export async function deleteReport(reportId: string, _previous: State, form: FormData): Promise<State> {
  const user = await requireUser();
  if (form.get("confirm") !== "DELETE") return { message: "Type DELETE to confirm." };
  const result = await database().medicalReport.deleteMany({ where: { id: reportId, userId: user.id } });
  if (!result.count) return { message: "Report unavailable." };
  redirect("/medical-reports");
}

export async function saveLabResult(reportId: string, resultId: string | null, extracted: boolean, _previous: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const parsed = labResultInput.safeParse(Object.fromEntries(
    Object.keys(labResultInput.shape).map((key) => [key, form.get(key) ?? ""]),
  ));
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  const verified = form.get("verified") === "on";
  if (extracted && !verified) return { message: "Check the result against the original report before saving it." };

  const saved = await database().$transaction(async (tx) => {
    const report = await tx.medicalReport.findUnique({
      where: { id: reportId, userId: user.id },
      select: { id: true, reportDate: true, status: true },
    });
    if (!report || (extracted && report.status !== "EXTRACTED")) return false;
    const definitionId = parsed.data.definitionId;
    if (definitionId && !(await tx.labTestDefinition.findUnique({ where: { id: definitionId }, select: { id: true } }))) return false;

    const data = {
      ...parsed.data, reportDate: report.reportDate,
      status: verified ? "VERIFIED" as const : "UNVERIFIED" as const,
    };
    if (resultId) {
      const result = await tx.labTestResult.updateMany({ where: { id: resultId, reportId, report: { userId: user.id } }, data });
      return result.count === 1;
    }
    await tx.labTestResult.create({ data: { ...data, reportId: report.id, source: extracted ? "EXTRACTION_REVIEW" : "MANUAL" } });
    return true;
  });
  if (!saved) return { message: "The report or test definition is unavailable." };
  redirect(`/medical-reports/${reportId}`);
}

export async function extractReport(reportId: string) {
  const user = await requireUser();
  const prisma = database();
  const started = new Date();
  const lock = await prisma.medicalReport.updateMany({
    where: {
      id: reportId, userId: user.id, files: { some: {} },
      OR: [{ status: { not: "PENDING" } }, { updatedAt: { lt: new Date(started.getTime() - 300_000) } }],
    },
    data: { status: "PENDING", updatedAt: started },
  });
  if (!lock.count) redirect(`/medical-reports/${reportId}`);

  try {
    const file = await prisma.medicalReportFile.findFirst({
      where: { reportId, report: { userId: user.id } },
      select: { content: true, contentType: true },
    });
    if (!file?.content) throw new Error("Missing original");
    const result = await extractReportText(new Uint8Array(file.content), file.contentType);
    if (!result.text) throw new Error("No text extracted");
    await prisma.medicalReport.updateMany({
      where: { id: reportId, userId: user.id, status: "PENDING", updatedAt: started },
      data: { status: "EXTRACTED", extractedText: result.text, confidence: result.confidence },
    });
  } catch {
    await prisma.medicalReport.updateMany({
      where: { id: reportId, userId: user.id, status: "PENDING", updatedAt: started },
      data: { status: "FAILED", extractedText: null, confidence: null },
    });
  }
  redirect(`/medical-reports/${reportId}`);
}

export async function deleteLabResult(reportId: string, resultId: string) {
  const user = await requireUser();
  await database().labTestResult.deleteMany({ where: { id: resultId, reportId, report: { userId: user.id } } });
  redirect(`/medical-reports/${reportId}`);
}
