/**
 * @fileoverview Zero-dependency ISO/IEC 18004 QR Code encoder (Version 3-L, 29×29).
 *
 * Supports byte-mode UTF-8 strings up to 53 bytes (plenty for
 * `https://lexp-hub.github.io/openaxes`, 35 bytes) with genuine Reed-Solomon
 * error correction (15 EC codewords over 55 data codewords), optimal mask
 * selection (0–7), and BCH(15,5) format info.
 */

const SIZE = 29;
const DATA_CODEWORDS = 55;
const EC_CODEWORDS = 15;
const ALIGN_CENTER = 22;

// GF(256) exp/log tables with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!;
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMul(poly[j]!, root);
    }
    poly = next;
  }
  return poly;
}

function computeRsEc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i]! ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j]! ^= gfMul(gen[j + 1]!, factor);
      }
    }
  }
  return rem;
}

function encodeFormatInfo(mask: number): number {
  // Error correction level L = 01
  const data = (0b01 << 3) | (mask & 0b111);
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if (rem & (1 << i)) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function makeBitBuffer(text: string): number[] {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > 53) {
    throw new Error(`QR Version 3-L supports at most 53 UTF-8 bytes (got ${bytes.length})`);
  }

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit length + UTF-8 payload
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  // Terminator (up to 4 zero bits)
  const maxBits = DATA_CODEWORDS * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  // Pack into codewords and fill with alternating pad bytes 0xEC, 0x11
  const data = new Uint8Array(DATA_CODEWORDS);
  const byteLen = bits.length / 8;
  for (let i = 0; i < byteLen; i++) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i * 8 + j]!;
    data[i] = val;
  }
  const pads = [0xec, 0x11];
  for (let i = byteLen; i < DATA_CODEWORDS; i++) {
    data[i] = pads[(i - byteLen) % 2]!;
  }

  const ec = computeRsEc(data, EC_CODEWORDS);
  const allBits: number[] = [];
  const pushByte = (b: number) => {
    for (let i = 7; i >= 0; i--) allBits.push((b >>> i) & 1);
  };
  for (const b of data) pushByte(b);
  for (const b of ec) pushByte(b);
  // Version 3 remainder bits: 7 zero bits
  for (let i = 0; i < 7; i++) allBits.push(0);
  return allBits;
}

function createBaseMatrix(): { modules: boolean[][]; reserved: boolean[][] } {
  const modules = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const reserved = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));

  const setFixed = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return;
    modules[r]![c] = dark;
    reserved[r]![c] = true;
  };

  // 7×7 finder pattern + 1-module white separator
  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const rr = top + dr;
        const cc = left + dc;
        if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE) continue;
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isDark =
          inBox &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFixed(rr, cc, isDark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, SIZE - 7);
  placeFinder(SIZE - 7, 0);

  // 5×5 alignment pattern centered at (22, 22)
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      setFixed(ALIGN_CENTER + dr, ALIGN_CENTER + dc, dist !== 1);
    }
  }

  // Timing patterns on row 6 and col 6
  for (let i = 8; i <= SIZE - 9; i++) {
    const dark = i % 2 === 0;
    setFixed(6, i, dark);
    setFixed(i, 6, dark);
  }

  // Dark module at (col=8, row=4*3+9 = 21)
  setFixed(SIZE - 8, 8, true);

  // Reserve format info strips
  for (let i = 0; i <= 8; i++) {
    reserved[8]![i] = true;
    reserved[i]![8] = true;
  }
  for (let i = SIZE - 8; i < SIZE; i++) {
    reserved[8]![i] = true;
    reserved[i]![8] = true;
  }

  return { modules, reserved };
}

function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function applyFormatInfo(modules: boolean[][], mask: number): void {
  const fmt = encodeFormatInfo(mask);
  const bit = (i: number) => ((fmt >>> i) & 1) === 1;

  // Around top-left finder
  for (let i = 0; i <= 5; i++) modules[8]![i] = bit(14 - i);
  modules[8]![7] = bit(8);
  modules[8]![8] = bit(7);
  modules[7]![8] = bit(6);
  for (let i = 0; i <= 5; i++) modules[5 - i]![8] = bit(5 - i);

  // Bottom-left vertical strip & top-right horizontal strip
  for (let i = 0; i <= 6; i++) modules[SIZE - 1 - i]![8] = bit(14 - i);
  for (let i = 0; i <= 7; i++) modules[8]![SIZE - 8 + i] = bit(7 - i);
}

function scorePenalty(m: boolean[][]): number {
  let penalty = 0;

  // Rule 1: runs of >= 5 identical modules in rows/cols
  const checkLine = (get: (i: number) => boolean) => {
    let runColor = get(0);
    let runLen = 1;
    for (let i = 1; i < SIZE; i++) {
      const c = get(i);
      if (c === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = c;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  };
  for (let r = 0; r < SIZE; r++) checkLine((c) => m[r]![c]!);
  for (let c = 0; c < SIZE; c++) checkLine((r) => m[r]![c]!);

  // Rule 2: 2×2 solid blocks
  for (let r = 0; r < SIZE - 1; r++) {
    for (let c = 0; c < SIZE - 1; c++) {
      const v = m[r]![c]!;
      if (v === m[r]![c + 1] && v === m[r + 1]![c] && v === m[r + 1]![c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 4: dark module ratio balance
  let dark = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) if (m[r]![c]) dark += 1;
  }
  const pct = (dark * 100) / (SIZE * SIZE);
  penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;

  return penalty;
}

/**
 * Encodes `text` (<= 53 UTF-8 bytes) into a scannable `29 × 29` Version 3-L
 * QR code boolean matrix (`true` = dark module).
 */
export function encodeQrVersion3L(text: string): boolean[][] {
  const bits = makeBitBuffer(text);
  const { modules: base, reserved } = createBaseMatrix();

  // Place data & EC bits in standard upward/downward 2-column zigzag
  let bitIdx = 0;
  let upward = true;
  for (let col = SIZE - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1; // Skip vertical timing column
    for (let step = 0; step < SIZE; step++) {
      const r = upward ? SIZE - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r]![c]) {
          base[r]![c] = bitIdx < bits.length ? bits[bitIdx]! === 1 : false;
          bitIdx += 1;
        }
      }
    }
    upward = !upward;
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix = base;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (reserved[r]![c] ? val : maskBit(mask, r, c) ? !val : val))
    );
    applyFormatInfo(candidate, mask);
    const s = scorePenalty(candidate);
    if (s < bestScore) {
      bestScore = s;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }

  void bestMask;
  return bestMatrix;
}
