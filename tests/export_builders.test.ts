import { describe, expect, it } from 'vitest';
import { buildPdfFromJpegs } from '@/engine/export/pdfBuilder';
import { buildZip, crc32 } from '@/engine/export/zipBuilder';
import { buildPrintablePdfReportHtml } from '@/engine/exportPdfReport';
import { projectToCompass } from '@/engine/math/projection';
import { computeIdentityEmblems } from '@/engine/math/projectionsExtended';

describe('Export Builders (ZIP & Binary PDF)', () => {
  it('computes accurate CRC-32 checksum', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it('builds a valid multi-file STORE ZIP archive', () => {
    const a = new Uint8Array([1, 2, 3, 4, 5]);
    const b = new TextEncoder().encode('OpenAxes Carousel Slide');
    const zip = buildZip([
      { name: '01-cover.png', data: a },
      { name: '02-axes.png', data: b },
    ]);

    expect(zip.length).toBeGreaterThan(100);
    // Local file header signature PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);
    // End of central directory signature PK\x05\x06 at tail
    const eocdOffset = zip.length - 22;
    expect(zip[eocdOffset]).toBe(0x50);
    expect(zip[eocdOffset + 1]).toBe(0x4b);
    expect(zip[eocdOffset + 2]).toBe(0x05);
    expect(zip[eocdOffset + 3]).toBe(0x06);
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);
  });

  it('builds a valid non-zero multi-page binary PDF 1.4', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0xff, 0xd9]);
    const pdf = buildPdfFromJpegs([
      { bytes: fakeJpeg, width: 1080, height: 1350 },
      { bytes: fakeJpeg, width: 1080, height: 1350 },
    ]);
    const text = new TextDecoder('latin1').decode(pdf);

    expect(pdf.length).toBeGreaterThan(400);
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text).toContain('/Count 2');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('xref\n0 9\n');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('strips buzzwords and decorative kickers from HTML PDF report', () => {
    const pos = new Float64Array([50, -40, 30, 20, 60, 45]);
    const doubt = new Float64Array([20, 20, 20, 20, 20, 20]);
    const html = buildPrintablePdfReportHtml({
      locale: 'en',
      mode: 'irminsul',
      positions: pos,
      doubt,
      coherence: 80,
      compass: projectToCompass(pos),
      rankedAnchors: [],
      traits: [{ id: 'skeptic', label_en: 'Methodical Skepticism', label_it: 'Scetticismo Metodico', desc_en: 'test', desc_it: 'test' }],
      responses: [],
      recalibrationEvents: [],
    });

    expect(html).not.toContain('Your Epistemic');
    expect(html).not.toContain('Methodical Skepticism');
    expect(html).not.toContain('Axiomatic Coherence');
    expect(html).not.toContain('DUAL-STATE COORDINATES');
    expect(html).not.toContain('EPISTEMIC');
    expect(html).not.toContain('◆');
    expect(html).not.toMatch(/— [A-Z]{3,}/);
    expect(html.toLowerCase()).not.toContain('100% local');
    expect(html.toLowerCase()).not.toContain('100% locale');
    expect(html.toLowerCase()).not.toContain('open source');
  });

  it('assigns 8 strictly unique icons across all 8 identity emblems', () => {
    const profiles = [
      [74, -68, 70, 18, 86, 72],    // Demo libertarian-left eco
      [44, 94, 28, 71, -51, 4],     // Classical liberal
      [-45, 62, -21, 27, 26, -88],  // Ordoliberal / realist
      [45, 2, -67, -87, 86, 1],     // Distributist / traditional
      [-96, -60, -80, 24, 12, -95], // Authoritarian state socialist
      [0, 0, 0, 0, 0, 0],           // Exact center / neutral
    ];
    for (const vec of profiles) {
      const emblems = computeIdentityEmblems(new Float64Array(vec));
      expect(emblems).toHaveLength(8);
      const uniqueIcons = new Set(emblems.map((e) => e.icon));
      expect(uniqueIcons.size).toBe(8);
    }
  });
});
