import { currentUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { privateHeaders } from "@/lib/private-response";
import { reportValues } from "@/lib/reports/input";
import { boundedReportForm, ReportUploadError, reportAttachment } from "@/lib/reports/upload";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to add a report." }, { status: 401, headers: privateHeaders });
  const trustedOrigin = new URL(process.env.NEXTAUTH_URL ?? request.url).origin;
  if (request.headers.get("origin") !== trustedOrigin) {
    return Response.json({ error: "Invalid request origin." }, { status: 403, headers: privateHeaders });
  }

  try {
    const form = await boundedReportForm(request);
    const report = reportValues(form);
    if (!report.success) return Response.json({ error: "Check the report title, date and category." }, { status: 400, headers: privateHeaders });
    const original = form.get("original");
    const file = original instanceof File && (original.size || original.name) ? await reportAttachment(original) : undefined;
    const result = await database().medicalReport.create({
      data: { ...report.data, userId: user.id, files: file ? { create: file } : undefined },
      select: { id: true },
    });
    return Response.json(result, { status: 201, headers: privateHeaders });
  } catch (error) {
    if (error instanceof ReportUploadError) return Response.json({ error: error.message }, { status: error.status, headers: privateHeaders });
    return Response.json({ error: "The report could not be saved. Try again." }, { status: 500, headers: privateHeaders });
  }
}
