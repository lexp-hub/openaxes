/**
 * @fileoverview Unified Vexillological Flag Renderer (`30 × 20` coordinate space)
 *
 * Single source of truth for all 39 modern/historical state flags plus key
 * movement banners across:
 *   - React UI (`MiniFlag` in `IdentityEmblemBadge.tsx`)
 *   - PNG Poster Canvas (`ShareResultCard.tsx`)
 *   - Vector SVG PDF Export (`exportPdfReport.ts`)
 */

export type FlagPrimitive =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill: string }
  | { kind: 'polygon'; points: [number, number][]; fill: string }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; strokeWidth: number };

const W = 30;
const H = 20;

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function bg(fill: string): FlagPrimitive {
  return { kind: 'rect', x: 0, y: 0, w: W, h: H, fill };
}

function horizontalBands(colors: string[], weights?: number[]): FlagPrimitive[] {
  const wArr = weights && weights.length === colors.length ? weights : colors.map(() => 1);
  const total = wArr.reduce((s, v) => s + v, 0);
  let y = 0;
  return colors.map((fill, i) => {
    const h = (wArr[i]! / total) * H;
    const p: FlagPrimitive = { kind: 'rect', x: 0, y: r2(y), w: W, h: r2(h + 0.15), fill };
    y += h;
    return p;
  });
}

function verticalBands(colors: string[], weights?: number[]): FlagPrimitive[] {
  const wArr = weights && weights.length === colors.length ? weights : colors.map(() => 1);
  const total = wArr.reduce((s, v) => s + v, 0);
  let x = 0;
  return colors.map((fill, i) => {
    const w = (wArr[i]! / total) * W;
    const p: FlagPrimitive = { kind: 'rect', x: r2(x), y: 0, w: r2(w + 0.15), h: H, fill };
    x += w;
    return p;
  });
}

function diagonalSplit(topLeft: string, bottomRight: string): FlagPrimitive[] {
  return [
    { kind: 'polygon', points: [[0, 0], [W, 0], [0, H]], fill: topLeft },
    { kind: 'polygon', points: [[W, 0], [W, H], [0, H]], fill: bottomRight },
  ];
}

function nordicCross(
  field: string,
  cross: string,
  fimbriation?: string,
  crossX = 9.2,
  thickness = 3.2
): FlagPrimitive[] {
  const out: FlagPrimitive[] = [bg(field)];
  if (fimbriation) {
    const f = thickness + 2.0;
    out.push(
      { kind: 'rect', x: 0, y: r2((H - f) / 2), w: W, h: r2(f), fill: fimbriation },
      { kind: 'rect', x: r2(crossX - 1.0), y: 0, w: r2(f), h: H, fill: fimbriation }
    );
  }
  out.push(
    { kind: 'rect', x: 0, y: r2((H - thickness) / 2), w: W, h: r2(thickness), fill: cross },
    { kind: 'rect', x: r2(crossX), y: 0, w: r2(thickness), h: H, fill: cross }
  );
  return out;
}

function starPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  spikes = 5,
  startAngleDeg = -90
): [number, number][] {
  const pts: [number, number][] = [];
  const step = Math.PI / spikes;
  let angle = (startAngleDeg * Math.PI) / 180;
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    pts.push([r2(cx + Math.cos(angle) * rad), r2(cy + Math.sin(angle) * rad)]);
    angle += step;
  }
  return pts;
}

function star(cx: number, cy: number, outerR: number, fill: string, innerRatio = 0.4): FlagPrimitive {
  return { kind: 'polygon', points: starPoints(cx, cy, outerR, outerR * innerRatio), fill };
}

function unionJackCanton(w: number, h: number): FlagPrimitive[] {
  return [
    { kind: 'rect', x: 0, y: 0, w, h, fill: '#012169' },
    { kind: 'line', x1: 0, y1: 0, x2: w, y2: h, stroke: '#FFFFFF', strokeWidth: 2.0 },
    { kind: 'line', x1: w, y1: 0, x2: 0, y2: h, stroke: '#FFFFFF', strokeWidth: 2.0 },
    { kind: 'line', x1: 0, y1: 0, x2: w, y2: h, stroke: '#C8102E', strokeWidth: 0.9 },
    { kind: 'line', x1: w, y1: 0, x2: 0, y2: h, stroke: '#C8102E', strokeWidth: 0.9 },
    { kind: 'rect', x: 0, y: r2(h / 2 - 1.55), w, h: 3.1, fill: '#FFFFFF' },
    { kind: 'rect', x: r2(w / 2 - 1.55), y: 0, w: 3.1, h, fill: '#FFFFFF' },
    { kind: 'rect', x: 0, y: r2(h / 2 - 0.9), w, h: 1.8, fill: '#C8102E' },
    { kind: 'rect', x: r2(w / 2 - 0.9), y: 0, w: 1.8, h, fill: '#C8102E' },
  ];
}

function buildUsaStars(): FlagPrimitive[] {
  const stars: FlagPrimitive[] = [];
  for (let row = 0; row < 5; row++) {
    const count = row % 2 === 0 ? 5 : 4;
    const xStart = row % 2 === 0 ? 1.5 : 2.7;
    const y = 1.6 + row * 1.9;
    for (let col = 0; col < count; col++) {
      stars.push({ kind: 'circle', cx: r2(xStart + col * 2.45), cy: r2(y), r: 0.45, fill: '#FFFFFF' });
    }
  }
  return stars;
}

function buildKoreaTaegeuk(): FlagPrimitive[] {
  return [
    bg('#FFFFFF'),
    // Central Taegeuk (red upper / blue lower)
    { kind: 'circle', cx: 15, cy: 10, r: 4.5, fill: '#0047A0' },
    {
      kind: 'polygon',
      points: [
        [10.5, 10], [10.8, 8.2], [11.8, 6.8], [13.3, 5.8], [15, 5.5],
        [16.7, 5.8], [18.2, 6.8], [19.2, 8.2], [19.5, 10], [10.5, 10],
      ],
      fill: '#CD2E3A',
    },
    { kind: 'circle', cx: 12.75, cy: 10, r: 2.25, fill: '#CD2E3A' },
    { kind: 'circle', cx: 17.25, cy: 10, r: 2.25, fill: '#0047A0' },
    // Four corner trigrams
    { kind: 'line', x1: 5.2, y1: 5.4, x2: 7.8, y2: 2.8, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 6.1, y1: 6.3, x2: 8.7, y2: 3.7, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 7.0, y1: 7.2, x2: 9.6, y2: 4.6, stroke: '#111827', strokeWidth: 0.7 },

    { kind: 'line', x1: 22.2, y1: 2.8, x2: 24.8, y2: 5.4, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 21.3, y1: 3.7, x2: 23.9, y2: 6.3, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 20.4, y1: 4.6, x2: 23.0, y2: 7.2, stroke: '#111827', strokeWidth: 0.7 },

    { kind: 'line', x1: 5.2, y1: 14.6, x2: 7.8, y2: 17.2, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 6.1, y1: 13.7, x2: 8.7, y2: 16.3, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 7.0, y1: 12.8, x2: 9.6, y2: 15.4, stroke: '#111827', strokeWidth: 0.7 },

    { kind: 'line', x1: 22.2, y1: 17.2, x2: 24.8, y2: 14.6, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 21.3, y1: 16.3, x2: 23.9, y2: 13.7, stroke: '#111827', strokeWidth: 0.7 },
    { kind: 'line', x1: 20.4, y1: 15.4, x2: 23.0, y2: 12.8, stroke: '#111827', strokeWidth: 0.7 },
  ];
}

function buildEuStars(cx = 15, cy = 10, ringR = 6.2): FlagPrimitive[] {
  const out: FlagPrimitive[] = [bg('#003399')];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
    out.push(star(cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR, 0.95, '#FFCC00'));
  }
  return out;
}

const FLAG_SPECS: Record<string, FlagPrimitive[]> = {
  // === 23 MODERN STATES ===
  switzerland: [
    bg('#D52B1E'),
    { kind: 'rect', x: 9, y: 8, w: 12, h: 4, fill: '#FFFFFF' },
    { kind: 'rect', x: 13, y: 4, w: 4, h: 12, fill: '#FFFFFF' },
  ],
  sweden: nordicCross('#006AA7', '#FECC00'),
  denmark: nordicCross('#C60C30', '#FFFFFF', undefined, 9.0, 2.9),
  norway: nordicCross('#BA0C2F', '#00205B', '#FFFFFF', 9.0, 2.8),
  finland: nordicCross('#FFFFFF', '#003580', undefined, 9.2, 3.6),
  iceland: nordicCross('#02529C', '#DC1E35', '#FFFFFF', 9.0, 2.8),
  estonia: horizontalBands(['#0072CE', '#000000', '#FFFFFF']),
  netherlands: horizontalBands(['#AE1C28', '#FFFFFF', '#21468B']),
  germany: horizontalBands(['#000000', '#DD0000', '#FFCE00']),
  france: verticalBands(['#0055A4', '#FFFFFF', '#EF4135']),
  italy: verticalBands(['#009246', '#FFFFFF', '#CE2B37']),
  singapore: [
    ...horizontalBands(['#EF3340', '#FFFFFF']),
    { kind: 'circle', cx: 6.2, cy: 5.0, r: 3.1, fill: '#FFFFFF' },
    { kind: 'circle', cx: 7.35, cy: 5.0, r: 2.65, fill: '#EF3340' },
    star(8.6, 3.1, 0.72, '#FFFFFF'),
    star(10.3, 4.4, 0.72, '#FFFFFF'),
    star(9.65, 6.4, 0.72, '#FFFFFF'),
    star(7.55, 6.4, 0.72, '#FFFFFF'),
    star(6.9, 4.4, 0.72, '#FFFFFF'),
  ],
  japan: [
    bg('#FFFFFF'),
    { kind: 'circle', cx: 15, cy: 10, r: 5.6, fill: '#BC002D' },
  ],
  south_korea: buildKoreaTaegeuk(),
  usa: [
    ...horizontalBands(
      Array.from({ length: 13 }, (_, i) => (i % 2 === 0 ? '#B22234' : '#FFFFFF'))
    ),
    { kind: 'rect', x: 0, y: 0, w: 13, h: 10.8, fill: '#3C3B6E' },
    ...buildUsaStars(),
  ],
  canada: [
    ...verticalBands(['#FF0000', '#FFFFFF', '#FF0000'], [1, 2, 1]),
    // Stylized maple leaf silhouette
    {
      kind: 'polygon',
      points: [
        [15, 4.8], [16.0, 6.8], [17.4, 6.3], [16.9, 8.9],
        [18.8, 8.2], [18.5, 9.2], [19.8, 10.0], [17.5, 11.4],
        [17.8, 12.6], [15.4, 12.3], [15.35, 15.1], [14.65, 15.1],
        [14.6, 12.3], [12.2, 12.6], [12.5, 11.4], [10.2, 10.0],
        [11.5, 9.2], [11.2, 8.2], [13.1, 8.9], [12.6, 6.3], [14.0, 6.8],
      ],
      fill: '#FF0000',
    },
  ],
  new_zealand: [
    bg('#00247D'),
    ...unionJackCanton(15, 10),
    // Southern Cross (4 red stars with crisp white halos)
    star(22.5, 4.3, 1.35, '#FFFFFF'), star(22.5, 4.3, 0.9, '#CC142B'),
    star(26.2, 8.1, 1.25, '#FFFFFF'), star(26.2, 8.1, 0.82, '#CC142B'),
    star(19.3, 8.8, 1.25, '#FFFFFF'), star(19.3, 8.8, 0.82, '#CC142B'),
    star(22.5, 15.2, 1.5, '#FFFFFF'), star(22.5, 15.2, 1.0, '#CC142B'),
  ],
  uruguay: [
    ...horizontalBands(
      Array.from({ length: 9 }, (_, i) => (i % 2 === 0 ? '#FFFFFF' : '#0038A8'))
    ),
    { kind: 'rect', x: 0, y: 0, w: 11.2, h: 11.1, fill: '#FFFFFF' },
    { kind: 'polygon', points: starPoints(5.6, 5.55, 3.3, 1.5, 8, -90), fill: '#FCD116' },
    { kind: 'circle', cx: 5.6, cy: 5.55, r: 1.55, fill: '#FCD116' },
  ],
  costa_rica: horizontalBands(['#002B7F', '#FFFFFF', '#CE1126', '#FFFFFF', '#002B7F'], [1, 1, 2, 1, 1]),
  cuba: [
    ...horizontalBands(['#002A8F', '#FFFFFF', '#002A8F', '#FFFFFF', '#002A8F']),
    { kind: 'polygon', points: [[0, 0], [11.5, 10], [0, 20]], fill: '#CF142B' },
    star(4.1, 10, 2.35, '#FFFFFF'),
  ],
  china: [
    bg('#DE2910'),
    star(5.4, 5.5, 2.6, '#FFDE00'),
    star(10.0, 2.7, 0.85, '#FFDE00'),
    star(11.7, 4.6, 0.85, '#FFDE00'),
    star(11.7, 7.1, 0.85, '#FFDE00'),
    star(9.9, 9.0, 0.85, '#FFDE00'),
  ],
  bhutan: [
    ...diagonalSplit('#FFD520', '#FF4E12'),
    // Stylized white Druk dragon silhouette along the diagonal
    {
      kind: 'polygon',
      points: [
        [9.5, 13.8], [11.2, 11.4], [12.5, 12.0], [14.8, 9.0],
        [16.2, 9.6], [18.7, 6.2], [20.6, 5.5], [19.8, 7.4],
        [18.2, 8.6], [16.9, 11.2], [14.9, 11.3], [13.2, 13.6], [10.8, 14.9],
      ],
      fill: '#FFFFFF',
    },
  ],
  rojava: horizontalBands(['#FCD116', '#CE1126', '#007A3D']),

  // === 16 HISTORICAL STATES ===
  athens: [
    bg('#0D5EAF'),
    { kind: 'rect', x: 0, y: 8.2, w: W, h: 3.6, fill: '#FFFFFF' },
    { kind: 'rect', x: 13.2, y: 0, w: 3.6, h: H, fill: '#FFFFFF' },
  ],
  roman_republic: [
    bg('#8B0000'),
    { kind: 'rect', x: 2.0, y: 2.0, w: 26.0, h: 0.9, fill: '#FFD700' },
    { kind: 'rect', x: 2.0, y: 17.1, w: 26.0, h: 0.9, fill: '#FFD700' },
    { kind: 'rect', x: 2.0, y: 2.0, w: 0.9, h: 16.0, fill: '#FFD700' },
    { kind: 'rect', x: 27.1, y: 2.0, w: 0.9, h: 16.0, fill: '#FFD700' },
    { kind: 'polygon', points: [[15, 5.5], [20.5, 10], [15, 14.5], [9.5, 10]], fill: '#FFD700' },
    { kind: 'circle', cx: 15, cy: 10, r: 2.2, fill: '#8B0000' },
  ],
  venetian_republic: [
    bg('#9E1B32'),
    { kind: 'rect', x: 1.5, y: 1.5, w: 20.5, h: 17.0, fill: '#E5B80B' },
    { kind: 'rect', x: 2.7, y: 2.7, w: 18.1, h: 14.6, fill: '#9E1B32' },
    // Stylized golden Lion of St. Mark emblem
    { kind: 'polygon', points: [[6.5, 12.6], [8.5, 7.6], [13.2, 6.4], [17.0, 9.5], [16.8, 12.8], [13.5, 13.8], [8.2, 13.8]], fill: '#E5B80B' },
    // Right-edge Venetian tails
    ...Array.from({ length: 6 }, (_, i) => ({
      kind: 'rect' as const,
      x: 23.2,
      y: r2(0.8 + i * 3.15),
      w: 6.8,
      h: 2.0,
      fill: '#E5B80B',
    })),
  ],
  san_marino: [
    ...horizontalBands(['#FFFFFF', '#5EB6E4']),
    { kind: 'polygon', points: [[12.6, 6.5], [17.4, 6.5], [17.2, 11.4], [15, 13.6], [12.8, 11.4]], fill: '#EAB308' },
    { kind: 'polygon', points: [[13.3, 7.2], [16.7, 7.2], [16.5, 10.9], [15, 12.6], [13.5, 10.9]], fill: '#15803D' },
  ],
  icelandic_commonwealth: nordicCross('#003897', '#FFFFFF'),
  paris_commune: [
    bg('#B91C1C'),
    { kind: 'rect', x: 0, y: 0, w: 2.2, h: H, fill: '#991B1B' },
  ],
  catalonia_1936: diagonalSplit('#DA121A', '#111827'),
  kronstadt: [
    bg('#111827'),
    star(15, 10, 4.8, '#B91C1C'),
  ],
  red_vienna: horizontalBands(['#E30613', '#FFFFFF']),
  zapatistas: [
    bg('#111827'),
    star(15, 10, 5.0, '#D90429'),
  ],
  weimar: horizontalBands(['#000000', '#DD0000', '#FFCE00']),
  burkina_sankara: [
    ...horizontalBands(['#EF2B2D', '#009E49']),
    star(15, 10, 3.6, '#FCD116'),
  ],
  dutch_republic: horizontalBands(['#FF7F00', '#FFFFFF', '#21468B']),
  hanseatic: horizontalBands(['#FFFFFF', '#CC0000']),
  polish_lithuanian: horizontalBands(['#DC143C', '#FFFFFF', '#DC143C']),
  // Authentic Basque Ikurriña for Mondragon Federation
  mondragon: [
    bg('#D52B1E'),
    { kind: 'line', x1: 0, y1: 0, x2: W, y2: H, stroke: '#009B48', strokeWidth: 3.4 },
    { kind: 'line', x1: W, y1: 0, x2: 0, y2: H, stroke: '#009B48', strokeWidth: 3.4 },
    { kind: 'rect', x: 0, y: 8.2, w: W, h: 3.6, fill: '#FFFFFF' },
    { kind: 'rect', x: 13.2, y: 0, w: 3.6, h: H, fill: '#FFFFFF' },
  ],

  // === DISTINCTIVE MOVEMENTS ===
  eu_ventotene: buildEuStars(),
  hist_mutualism: diagonalSplit('#111827', '#EA580C'),
  hist_iww: diagonalSplit('#DC2626', '#111827'),
  global_zapatismo: [
    bg('#111827'),
    star(15, 10, 4.8, '#DC2626'),
  ],
  global_austrian: diagonalSplit('#FACC15', '#111827'),
  hist_solidarnosc: horizontalBands(['#FFFFFF', '#DC2626']),
};

/** Returns true if `id` has a dedicated handcrafted vexillological flag spec. */
export function hasExplicitFlagSpec(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(FLAG_SPECS, id);
}

/**
 * Returns normalized `30 × 20` flag primitives for `id`, falling back to equal
 * horizontal stripes using `fallbackColors` for generic movement banners.
 */
export function getFlagPrimitives(
  id?: string,
  fallbackColors?: string[]
): FlagPrimitive[] {
  if (id && FLAG_SPECS[id]) {
    return FLAG_SPECS[id]!;
  }
  const palette =
    fallbackColors && fallbackColors.length > 0
      ? fallbackColors
      : ['#334155', '#E2E8F0'];
  return horizontalBands(palette);
}

/**
 * Renders a crisp inline `<svg viewBox="0 0 30 20">` markup string (used by the
 * standalone HTML/PDF exporter).
 */
export function renderFlagSvgString(
  id?: string,
  fallbackColors?: string[],
  width = 26,
  height = 17
): string {
  const prims = getFlagPrimitives(id, fallbackColors);
  const body = prims
    .map((p) => {
      if (p.kind === 'rect') {
        return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.fill}"/>`;
      }
      if (p.kind === 'circle') {
        return `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="${p.fill}"/>`;
      }
      if (p.kind === 'line') {
        return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}"/>`;
      }
      const pts = p.points.map(([px, py]) => `${px},${py}`).join(' ');
      return `<polygon points="${pts}" fill="${p.fill}"/>`;
    })
    .join('');

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" style="border-radius:3px;border:0.6px solid rgba(0,0,0,0.2);flex-shrink:0;display:block">${body}</svg>`;
}

/**
 * Draws the exact same `30 × 20` flag primitives onto an HTML5 Canvas 2D
 * context (used by PNG poster generation in `ShareResultCard.tsx`).
 */
export function drawFlagOnCanvas(
  ctx: CanvasRenderingContext2D,
  id: string | undefined,
  fallbackColors: string[] | undefined,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const prims = getFlagPrimitives(id, fallbackColors);
  const r = 3;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.clip();

  const sx = w / W;
  const sy = h / H;
  const sl = (sx + sy) / 2;

  for (const p of prims) {
    if (p.kind === 'rect') {
      ctx.fillStyle = p.fill;
      ctx.fillRect(x + p.x * sx, y + p.y * sy, p.w * sx, p.h * sy);
    } else if (p.kind === 'circle') {
      ctx.fillStyle = p.fill;
      ctx.beginPath();
      ctx.ellipse(x + p.cx * sx, y + p.cy * sy, p.r * sx, p.r * sy, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'line') {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = Math.max(0.6, p.strokeWidth * sl);
      ctx.beginPath();
      ctx.moveTo(x + p.x1 * sx, y + p.y1 * sy);
      ctx.lineTo(x + p.x2 * sx, y + p.y2 * sy);
      ctx.stroke();
    } else if (p.points.length > 0) {
      ctx.fillStyle = p.fill;
      ctx.beginPath();
      ctx.moveTo(x + p.points[0]![0] * sx, y + p.points[0]![1] * sy);
      for (let i = 1; i < p.points.length; i++) {
        ctx.lineTo(x + p.points[i]![0] * sx, y + p.points[i]![1] * sy);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.stroke();
}
