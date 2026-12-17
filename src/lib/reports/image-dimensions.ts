export const maximumReportPixels = 8_000_000;

export function reportImagePixels(content: Uint8Array, mime: string) {
  const view = new DataView(content.buffer, content.byteOffset, content.byteLength);
  if (mime === "image/png" && content.length >= 24) return view.getUint32(16) * view.getUint32(20);
  if (mime !== "image/jpeg") return 0;

  let offset = 2;
  while (offset + 9 < content.length && content[offset] === 0xff) {
    const marker = content[offset + 1];
    if (marker === 0xff) { offset++; continue; }
    if (marker === 0xda || marker === 0xd9) return 0;
    const length = view.getUint16(offset + 2);
    if (length < 2 || offset + 2 + length > content.length) return 0;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return length >= 8 ? view.getUint16(offset + 5) * view.getUint16(offset + 7) : 0;
    }
    offset += 2 + length;
  }
  return 0;
}
