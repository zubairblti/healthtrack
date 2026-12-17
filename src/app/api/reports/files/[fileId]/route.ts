import { currentUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { previewPdf } from "@/lib/reports/extract";
import { privateHeaders } from "@/lib/private-response";

const medicalFileHeaders = {
  ...privateHeaders,
  "Content-Security-Policy": "sandbox; default-src 'none'",
};

export async function GET(request: Request, { params }: RouteContext<"/api/reports/files/[fileId]">) {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401, headers: medicalFileHeaders });
  const { fileId } = await params;
  const file = await database().medicalReportFile.findFirst({
    where: { id: fileId, report: { userId: user.id } },
    select: { originalName: true, contentType: true, content: true },
  });
  if (!file?.content) return new Response(null, { status: 404, headers: medicalFileHeaders });

  const preview = new URL(request.url).searchParams.has("preview");
  if (preview && file.contentType === "application/pdf") {
    try {
      const raster = await previewPdf(new Uint8Array(file.content));
      return new Response(new Uint8Array(raster), {
        headers: { ...medicalFileHeaders, "Content-Type": "image/png", "Content-Disposition": "inline" },
      });
    } catch {
      return new Response(null, { status: 422, headers: medicalFileHeaders });
    }
  }
  return new Response(new Uint8Array(file.content), {
    headers: {
      ...medicalFileHeaders,
      "Content-Type": file.contentType,
      "Content-Disposition": `${preview && file.contentType.startsWith("image/") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.originalName).replace(/['()*]/g, "_")}`,
    },
  });
}
