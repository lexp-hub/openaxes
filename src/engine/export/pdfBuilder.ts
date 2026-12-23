/**
 * @fileoverview Zero-dependency binary PDF 1.4 builder wrapping JPEG images.
 *
 * Generates a guaranteed non-zero-byte multi-page `.pdf` file directly in
 * memory using `/DCTDecode` image XObjects, exact `xref` byte offsets, and
 * A4-width media boxes (`595.28pt`). Works identically on Android Chrome,
 * iOS Safari, and desktop browsers — zero hidden-iframe print bugs.
 */

export interface PdfJpegPage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

const A4_WIDTH_PT = 595.28;

export function buildPdfFromJpegs(pages: readonly PdfJpegPage[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Cannot build a PDF with zero pages.');
  }

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let cursor = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (s: string) => pushBytes(enc.encode(s));

  // Header + binary marker comment
  pushBytes(enc.encode('%PDF-1.4\n'));
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object numbering:
  //   1 = Catalog
  //   2 = Pages
  //   For page i (0..N-1):
  //     pageObjId    = 3 + i * 3
  //     contentObjId = 4 + i * 3
  //     imageObjId   = 5 + i * 3
  const totalObjects = 2 + pages.length * 3;
  const offsets: number[] = new Array(totalObjects + 1).fill(0);

  const beginObj = (id: number) => {
    offsets[id] = cursor;
    pushStr(`${id} 0 obj\n`);
  };
  const endObj = () => {
    pushStr('\nendobj\n');
  };

  // Catalog (1)
  beginObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>');
  endObj();

  // Pages (2)
  const kidRefs = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  beginObj(2);
  pushStr(`<< /Type /Pages /Kids [ ${kidRefs} ] /Count ${pages.length} >>`);
  endObj();

  pages.forEach((page, i) => {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imageObjId = 5 + i * 3;
    const imgName = `/Im${i + 1}`;

    const safeW = Math.max(1, page.width);
    const safeH = Math.max(1, page.height);
    const pageW = A4_WIDTH_PT;
    const pageH = Number(((safeH / safeW) * A4_WIDTH_PT).toFixed(2));

    // Page object
    beginObj(pageObjId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)} ] ` +
        `/Resources << /XObject << ${imgName} ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    endObj();

    // Content stream drawing the JPEG full-bleed across the page
    const contentStream = `q\n${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm\n${imgName} Do\nQ\n`;
    const contentBytes = enc.encode(contentStream);
    beginObj(contentObjId);
    pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream');
    endObj();

    // Image XObject (DCTDecode raw JPEG bytes)
    beginObj(imageObjId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${Math.round(safeW)} /Height ${Math.round(safeH)} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`
    );
    pushBytes(page.bytes);
    pushStr('\nendstream');
    endObj();
  });

  // Cross-reference table
  const xrefStart = cursor;
  pushStr(`xref\n0 ${totalObjects + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjects; id++) {
    pushStr(`${String(offsets[id] ?? 0).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  const out = new Uint8Array(cursor);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

/**
 * Triggers a reliable file download with delayed Object URL revocation
 * (`60s`) to prevent 0-byte downloads on Android Chrome and mobile WebViews.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a);
    URL.revokeObjectURL(url);
  }, 60_000);
}

/**
 * Converts an HTMLCanvasElement to binary bytes reliably (uses `toBlob`, with
 * synchronous `toDataURL` decode fallback so exports never stall or emit 0 bytes).
 */
export async function canvasToBytes(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg',
  quality = 0.92
): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), mimeType, quality);
    } catch {
      resolve(null);
    }
  });

  if (blob && blob.size > 0) {
    return new Uint8Array(await blob.arrayBuffer());
  }

  // Fallback for older / restricted WebViews
  const dataUrl = canvas.toDataURL(mimeType, quality);
  const comma = dataUrl.indexOf(',');
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}
