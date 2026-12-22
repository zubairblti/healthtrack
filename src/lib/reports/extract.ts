import "server-only";

import { access } from "node:fs/promises";
import path from "node:path";
import type { Worker } from "tesseract.js";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { maximumReportPixels, reportImagePixels } from "./image-dimensions";

const maxPages = 12;
const maxText = 60_000;
const pdfOptions = {
  standardFontDataUrl: `${path.join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts")}/`,
  useSystemFonts: false, enableXfa: false, useWasm: false,
  stopAtErrors: true, maxImageSize: maximumReportPixels, canvasMaxAreaInBytes: maximumReportPixels * 4,
};

async function renderPage(pdf: PDFDocumentProxy, page: PDFPageProxy, maxScale: number) {
  const { AnnotationMode } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const original = page.getViewport({ scale: 1 });
  const scale = Math.min(maxScale, Math.sqrt((maximumReportPixels / 2) / (original.width * original.height)));
  if (!Number.isFinite(scale) || scale <= 0) throw new Error("Invalid PDF page size");
  const viewport = page.getViewport({ scale });
  const factory = pdf.canvasFactory as {
    create(width: number, height: number): { canvas: HTMLCanvasElement & { toBuffer(format: string): Buffer } };
    destroy(value: { canvas: HTMLCanvasElement }): void;
  };
  const canvas = factory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
  try {
    await page.render({ canvas: canvas.canvas, viewport, annotationMode: AnnotationMode.DISABLE }).promise;
    return canvas.canvas.toBuffer("image/png");
  } finally {
    factory.destroy(canvas);
  }
}

export async function previewPdf(content: Uint8Array<ArrayBuffer>) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({ ...pdfOptions, data: content });
  try {
    const pdf = await task.promise;
    return await renderPage(pdf, await pdf.getPage(1), 1.25);
  } finally {
    await task.destroy();
  }
}

async function createLocalWorker() {
  const configured = process.env.HEALTHTRACK_OCR_DATA_DIR;
  const langPath = configured || path.join(process.cwd(), "private", "ocr");
  if (!path.isAbsolute(langPath)) throw new Error("OCR model directory must be a local absolute path");
  await access(path.join(langPath, "eng.traineddata.gz"));
  const { createWorker } = await import("tesseract.js");
  return createWorker("eng", 1, { langPath, cacheMethod: "none" });
}

export async function extractReportText(content: Uint8Array<ArrayBuffer>, mime: string) {
  let worker: Worker | undefined;
  let confidence: number | null = null;
  const recognized: number[] = [];
  const recognize = async (image: Buffer) => {
    worker ??= await createLocalWorker();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const { data } = await Promise.race([
        worker.recognize(image),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error("OCR time limit exceeded")), 20_000);
        }),
      ]);
      recognized.push(data.confidence);
      return data.text;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  };

  try {
    let text: string;
    if (mime === "application/pdf") {
      const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const task = getDocument({ ...pdfOptions, data: content });
      try {
        const pdf = await task.promise;
        if (pdf.numPages > maxPages) throw new Error("Report exceeds the extraction page limit");
        const lines: string[] = [];
        for (let index = 1; index <= pdf.numPages; index++) {
          const page = await pdf.getPage(index);
          const { items } = await page.getTextContent();
          const embedded = items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
          if (embedded.length >= 10) {
            lines.push(embedded);
            continue;
          }
          lines.push(await recognize(await renderPage(pdf, page, 2)));
        }
        text = lines.join("\n\n");
      } finally {
        await task.destroy();
      }
    } else {
      const count = reportImagePixels(content, mime);
      if (count < 1 || count > maximumReportPixels) throw new Error("Image dimensions exceed extraction limits");
      text = await recognize(Buffer.from(content));
    }
    if (recognized.length) confidence = recognized.reduce((sum, value) => sum + value, 0) / recognized.length;
    return { text: text.trim().slice(0, maxText), confidence };
  } finally {
    await worker?.terminate();
  }
}
