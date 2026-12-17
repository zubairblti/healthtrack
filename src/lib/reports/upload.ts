import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { maximumReportPixels, reportImagePixels } from "./image-dimensions";

export const maximumReportBytes = 5 * 1024 * 1024;

export class ReportUploadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function boundedReportForm(request: Request) {
  const limit = maximumReportBytes + 32 * 1024;
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("multipart/form-data;") || !request.body) {
    throw new ReportUploadError("Send report details as a multipart form.", 415);
  }
  if (Number(request.headers.get("content-length")) > limit) {
    throw new ReportUploadError("Use a file no larger than 5 MB.", 413);
  }

  const reader = request.body.getReader();
  const fragments: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => undefined);
        throw new ReportUploadError("Use a file no larger than 5 MB.", 413);
      }
      fragments.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const fragment of fragments) {
    body.set(fragment, offset);
    offset += fragment.byteLength;
  }
  try {
    return await new Response(body, { headers: { "Content-Type": type } }).formData();
  } catch {
    throw new ReportUploadError("The report form could not be read.", 400);
  }
}

export async function reportAttachment(file: File) {
  if (!file.size || file.size > maximumReportBytes) throw new ReportUploadError("Use a file no larger than 5 MB.", 413);
  const content = new Uint8Array(await file.arrayBuffer());
  const originalName = file.name.replaceAll("\\", "/").split("/").at(-1)?.replace(/[^\p{L}\p{N} ._()-]/gu, "_").slice(-180) || "medical-report";
  const extension = originalName.split(".").at(-1)?.toLowerCase();
  const starts = (prefix: number[]) => prefix.every((value, index) => content[index] === value);
  const contentType = extension === "pdf" && starts([0x25, 0x50, 0x44, 0x46, 0x2d]) ? "application/pdf"
    : extension === "png" && starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ? "image/png"
    : (extension === "jpg" || extension === "jpeg") && starts([0xff, 0xd8, 0xff]) ? "image/jpeg"
    : null;
  if (!contentType || (file.type && file.type !== "application/octet-stream" && file.type !== contentType)) {
    throw new ReportUploadError("Choose a valid PDF, JPEG, or PNG file.", 415);
  }
  if (contentType.startsWith("image/")) {
    const pixels = reportImagePixels(content, contentType);
    if (!pixels || pixels > maximumReportPixels) throw new ReportUploadError("Use an image of up to 8 megapixels.", 422);
  }

  return {
    storageKey: randomUUID(), originalName, contentType, sizeBytes: content.byteLength,
    sha256: createHash("sha256").update(content).digest("hex"), content,
  };
}
