import { currentUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { previewPdf } from "@/lib/reports/extract";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Content-Security-Policy": "sandbox; default-src 'none'",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: Request, { params }: RouteContext<"/api/reports/files/[fileId]">) {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401, headers: privateHeaders });
  const { fileId } = await params;
  const file = await database().medicalReportFile.findFirst({
    where: { id: fileId, report: { userId: user.id } },
    select: { originalName: true, contentType: true, content: true },
  });
  if (!file?.content) return new Response(null, { status: 404, headers: privateHeaders });

  const preview = new URL(request.url).searchParams.has("preview");
  if (preview && file.contentType === "application/pdf") {
    try {
      const raster = await previewPdf(new Uint8Array(file.content));
      return new Response(new Uint8Array(raster), {
        headers: { ...privateHeaders, "Content-Type": "image/png", "Content-Disposition": "inline" },
      });
    } catch {
      return new Response(null, { status: 422, headers: privateHeaders });
    }
  }
  return new Response(new Uint8Array(file.content), {
    headers: {
      ...privateHeaders,
      "Content-Type": file.contentType,
      "Content-Disposition": `${preview && file.contentType.startsWith("image/") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.originalName).replace(/['()*]/g, "_")}`,
    },
  });
}
