/**
 * @fileoverview Zero-dependency standard ZIP archive builder (STORE method).
 *
 * Uses uncompressed STORE (`0x00`) with exact IEEE 802.3 CRC-32 checksums,
 * local file headers, central directory headers, and EOCD record. Ideal for
 * already-compressed PNG carousel images and 100% compatible with Android,
 * iOS, Windows, macOS, and Linux archive managers.
 */

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(view: DataView, offset: number, val: number): void {
  view.setUint16(offset, val & 0xffff, true);
}

function writeU32(view: DataView, offset: number, val: number): void {
  view.setUint32(offset, val >>> 0, true);
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function buildZip(entries: readonly ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  // Fixed DOS timestamp (2026-01-01 00:00:00) for deterministic archives
  const dosTime = 0x0000;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);

    // Local File Header (30 bytes + filename)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lfhView = new DataView(lfh.buffer);
    writeU32(lfhView, 0, 0x04034b50); // signature
    writeU16(lfhView, 4, 20);         // version needed
    writeU16(lfhView, 6, 0x0800);     // UTF-8 flag
    writeU16(lfhView, 8, 0);          // method: STORE
    writeU16(lfhView, 10, dosTime);
    writeU16(lfhView, 12, dosDate);
    writeU32(lfhView, 14, checksum);
    writeU32(lfhView, 18, data.length);
    writeU32(lfhView, 22, data.length);
    writeU16(lfhView, 26, nameBytes.length);
    writeU16(lfhView, 28, 0);         // extra length
    lfh.set(nameBytes, 30);

    localParts.push(lfh, data);

    // Central Directory Header (46 bytes + filename)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cdhView = new DataView(cdh.buffer);
    writeU32(cdhView, 0, 0x02014b50); // signature
    writeU16(cdhView, 4, 20);         // version made by
    writeU16(cdhView, 6, 20);         // version needed
    writeU16(cdhView, 8, 0x0800);     // UTF-8 flag
    writeU16(cdhView, 10, 0);         // method: STORE
    writeU16(cdhView, 12, dosTime);
    writeU16(cdhView, 14, dosDate);
    writeU32(cdhView, 16, checksum);
    writeU32(cdhView, 20, data.length);
    writeU32(cdhView, 24, data.length);
    writeU16(cdhView, 28, nameBytes.length);
    writeU16(cdhView, 30, 0);         // extra len
    writeU16(cdhView, 32, 0);         // comment len
    writeU16(cdhView, 34, 0);         // disk start
    writeU16(cdhView, 36, 0);         // internal attrs
    writeU32(cdhView, 38, 0);         // external attrs
    writeU32(cdhView, 42, offset);    // local header offset
    cdh.set(nameBytes, 46);

    centralParts.push(cdh);
    offset += lfh.length + data.length;
  }

  const centralBytes = concatBytes(centralParts);

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  writeU32(eocdView, 0, 0x06054b50);
  writeU16(eocdView, 4, 0);
  writeU16(eocdView, 6, 0);
  writeU16(eocdView, 8, entries.length);
  writeU16(eocdView, 10, entries.length);
  writeU32(eocdView, 12, centralBytes.length);
  writeU32(eocdView, 16, offset);
  writeU16(eocdView, 20, 0);

  return concatBytes([...localParts, centralBytes, eocd]);
}
