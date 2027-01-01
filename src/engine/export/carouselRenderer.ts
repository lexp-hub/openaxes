/**
 * @fileoverview Social Carousel & Binary PDF Canvas Slide Renderer (`1080×1350`).
 *
 * Generates clean, high-readability 4:5 portrait slides respecting the user's
 * `ExportOptions` toggles — zero buzzwords, exact 2-color Yin-Yang emblem,
 * real vexillological flags, real QR code, and completed Archive tests.
 *
 * Outputs:
 *   - `exportCarouselZip(input)` → `openaxes-carousel.zip` (all PNG slides)
 *   - `exportBinaryPdf(input)`   → `openaxes-report.pdf` (guaranteed non-zero
 *     binary PDF 1.4 wrapping JPEG slides, 100% reliable on Android Chrome).
 */
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import coreValuesData from '@/data/values/core_values.json';
import type { ArchivedTestResult } from '@/engine/catalog/history';
import {
  AnchorMatch,
  RecalibrationEvent,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import { drawFlagOnCanvas } from '@/engine/flags/flagRenderer';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { projectToCompass } from '@/engine/math/projection';
import {
  CoreValueDef,
  EverydayAxisIcon,
  FormOfGovernment,
  SystemVectorRef,
  buildIdealCabinet,
  computeCoreValues,
  computeDimensionalStates,
  computeEveryday12Axes,
  computeIdentityEmblems,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { encodeQrVersion3L } from '@/engine/qr/encodeQr';
import {
  CABINET_SEAT_PL,
  CORE_VALUE_PL,
  EMBLEM_PL,
  EVERYDAY12_PL,
  pickText,
} from '@/i18n/pl_labels';
import { L } from '@/i18n/translations';
import type { Locale } from '@/i18n/useLocale';
import { drawEmblemCanvas } from './emblemCanvas';
import {
  PdfJpegPage,
  buildPdfFromJpegs,
  canvasToBytes,
  triggerBlobDownload,
} from './pdfBuilder';
import { DEFAULT_EXPORT_OPTIONS, ExportOptions } from './types';
import { ZipEntry, buildZip } from './zipBuilder';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];

const SANS =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif';

const VALUE_TILE_COLORS = [
  '#234739', '#345B7A', '#8C3B38', '#2B625D', '#5C4872', '#3E6642',
  '#967330', '#3B474D', '#9A5638', '#2E4A6F', '#783B4A', '#4C6B38',
  '#2A6966', '#424B73', '#7C3F2C', '#28343E',
];

export interface CarouselRenderInput {
  locale: Locale;
  modeLabel: string;
  positions: Float64Array;
  doubt: Float64Array;
  rankedAnchors: AnchorMatch[];
  responses?: readonly ResponseRecord[];
  recalibrationEvents?: readonly RecalibrationEvent[];
  archiveResults?: readonly ArchivedTestResult[];
  options?: ExportOptions;
  basePath?: string;
}

interface SlideSpec {
  filename: string;
  canvas: HTMLCanvasElement;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function trunc(str: string, max: number): string {
  if (!str) return '';
  return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  veinColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 32;
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(5.5, 26.5);
  ctx.bezierCurveTo(5.5, 13.2, 13.8, 4.8, 27, 4);
  ctx.bezierCurveTo(26.2, 17.2, 17.8, 26.5, 5.5, 26.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(7.5, 24.5);
  ctx.lineTo(21, 11);
  ctx.moveTo(13.8, 18.2);
  ctx.lineTo(13.5, 13.5);
  ctx.moveTo(13.8, 18.2);
  ctx.lineTo(18.5, 18.5);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(4.2, 27.8);
  ctx.lineTo(7.2, 24.8);
  ctx.stroke();
  ctx.restore();
}

function drawPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  fallbackName: string,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * 0.14, dw, dh);
  } else {
    ctx.fillStyle = '#234739';
    ctx.fillRect(x, y, w, h);
    const initials = fallbackName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0] ?? '')
      .join('')
      .toUpperCase();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(Math.min(w, h) * 0.34)}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials || '?', x + w / 2, y + h / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}

function drawMicroIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  icon: EverydayAxisIcon
): void {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (icon) {
    case 'federal':
      ctx.moveTo(cx - 7, cy - 2);
      ctx.lineTo(cx, cy - 7);
      ctx.lineTo(cx + 7, cy - 2);
      ctx.closePath();
      ctx.moveTo(cx - 4, cy - 1); ctx.lineTo(cx - 4, cy + 5);
      ctx.moveTo(cx, cy - 1); ctx.lineTo(cx, cy + 5);
      ctx.moveTo(cx + 4, cy - 1); ctx.lineTo(cx + 4, cy + 5);
      ctx.moveTo(cx - 7, cy + 6); ctx.lineTo(cx + 7, cy + 6);
      break;
    case 'democracy':
      ctx.rect(cx - 6, cy - 6, 12, 12);
      ctx.moveTo(cx - 3.5, cy);
      ctx.lineTo(cx - 1, cy + 2.5);
      ctx.lineTo(cx + 3.5, cy - 2.5);
      break;
    case 'liberty':
      ctx.moveTo(cx, cy - 7);
      ctx.quadraticCurveTo(cx + 6, cy, cx + 4, cy + 5);
      ctx.arc(cx, cy + 3, 4, 0.3, Math.PI - 0.3);
      ctx.quadraticCurveTo(cx - 6, cy, cx, cy - 7);
      break;
    case 'culture':
      ctx.arc(cx - 2.5, cy - 2.5, 2.8, 0, Math.PI * 2);
      ctx.moveTo(cx - 7, cy + 6);
      ctx.quadraticCurveTo(cx - 2.5, cy + 1, cx + 2, cy + 6);
      ctx.moveTo(cx + 4, cy - 4);
      ctx.arc(cx + 4, cy - 2, 2, 0, Math.PI * 2);
      break;
    case 'peace':
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx + 6, cy - 4);
      ctx.lineTo(cx + 6, cy + 1);
      ctx.quadraticCurveTo(cx + 6, cy + 5, cx, cy + 7.5);
      ctx.quadraticCurveTo(cx - 6, cy + 5, cx - 6, cy + 1);
      ctx.lineTo(cx - 6, cy - 4);
      ctx.closePath();
      break;
    case 'private':
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.moveTo(cx, cy - 4);
      ctx.lineTo(cx, cy + 4);
      break;
    case 'market':
      ctx.moveTo(cx - 6.5, cy + 4);
      ctx.lineTo(cx - 1.5, cy - 1);
      ctx.lineTo(cx + 2, cy + 2);
      ctx.lineTo(cx + 6.5, cy - 4);
      break;
    case 'global':
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.moveTo(cx - 6.5, cy);
      ctx.lineTo(cx + 6.5, cy);
      ctx.moveTo(cx, cy - 6.5);
      ctx.quadraticCurveTo(cx + 3.5, cy, cx, cy + 6.5);
      break;
    case 'secular':
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy - 5);
      ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + 7);
      ctx.moveTo(cx - 7, cy); ctx.lineTo(cx - 5, cy);
      ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 7, cy);
      break;
    case 'progress':
      ctx.moveTo(cx + 1, cy - 7);
      ctx.lineTo(cx - 5, cy + 1);
      ctx.lineTo(cx, cy + 1);
      ctx.lineTo(cx - 1, cy + 7);
      ctx.lineTo(cx + 5, cy - 1);
      ctx.lineTo(cx, cy - 1);
      ctx.closePath();
      break;
    case 'ecology':
      ctx.moveTo(cx - 5, cy + 5);
      ctx.quadraticCurveTo(cx - 5, cy - 5, cx + 6, cy - 6);
      ctx.quadraticCurveTo(cx + 5, cy + 5, cx - 5, cy + 5);
      break;
    case 'tech':
      ctx.rect(cx - 4, cy - 4, 8, 8);
      ctx.moveTo(cx - 7, cy - 1.5); ctx.lineTo(cx - 4, cy - 1.5);
      ctx.moveTo(cx - 7, cy + 1.5); ctx.lineTo(cx - 4, cy + 1.5);
      ctx.moveTo(cx + 4, cy - 1.5); ctx.lineTo(cx + 7, cy - 1.5);
      ctx.moveTo(cx + 4, cy + 1.5); ctx.lineTo(cx + 7, cy + 1.5);
      break;
  }
  ctx.stroke();
  ctx.restore();
}

function drawCompassBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  cxVal: number,
  cyVal: number,
  locale: Locale,
  darkBg: boolean
): void {
  const steps = 16;
  const cw = size / steps;
  const tl: [number, number, number] = [235, 92, 118];
  const tr: [number, number, number] = [88, 152, 235];
  const bl: [number, number, number] = [104, 206, 134];
  const br: [number, number, number] = [245, 208, 92];

  ctx.save();
  roundRect(ctx, x, y, size, size, 12);
  ctx.clip();
  for (let iy = 0; iy < steps; iy++) {
    const ty = iy / (steps - 1);
    for (let ix = 0; ix < steps; ix++) {
      const tx = ix / (steps - 1);
      const r = Math.round((1 - tx) * (1 - ty) * tl[0] + tx * (1 - ty) * tr[0] + (1 - tx) * ty * bl[0] + tx * ty * br[0]);
      const g = Math.round((1 - tx) * (1 - ty) * tl[1] + tx * (1 - ty) * tr[1] + (1 - tx) * ty * bl[1] + tx * ty * br[1]);
      const b = Math.round((1 - tx) * (1 - ty) * tl[2] + tx * (1 - ty) * tr[2] + (1 - tx) * ty * bl[2] + tx * ty * br[2]);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + ix * cw, y + iy * cw, cw + 0.8, cw + 0.8);
    }
  }
  ctx.strokeStyle = 'rgba(17,24,39,0.14)';
  ctx.lineWidth = 0.9;
  for (let i = 1; i < 8; i++) {
    const p = (size * i) / 8;
    ctx.beginPath();
    ctx.moveTo(x + p, y);
    ctx.lineTo(x + p, y + size);
    ctx.moveTo(x, y + p);
    ctx.lineTo(x + size, y + p);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(17,24,39,0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x + size / 2, y);
  ctx.lineTo(x + size / 2, y + size);
  ctx.moveTo(x, y + size / 2);
  ctx.lineTo(x + size, y + size / 2);
  ctx.stroke();

  ctx.fillStyle = darkBg ? '#D7DFDA' : '#374151';
  ctx.font = `700 13px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(L(locale, 'AUTHORITY', 'AUTORITÀ', 'AUTORYTET'), x + size / 2, y - 12);
  ctx.fillText(L(locale, 'LIBERTY', 'LIBERTÀ', 'WOLNOŚĆ'), x + size / 2, y + size + 22);
  ctx.save();
  ctx.translate(x - 14, y + size / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(L(locale, 'LEFT', 'SINISTRA', 'LEWICA'), 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(x + size + 16, y + size / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText(L(locale, 'RIGHT', 'DESTRA', 'PRAWICA'), 0, 0);
  ctx.restore();
  ctx.textAlign = 'left';

  const mx = x + ((cxVal + 100) / 200) * size;
  const my = y + ((cyVal + 100) / 200) * size;
  ctx.fillStyle = '#111827';
  roundRect(ctx, mx - 13, my - 13, 26, 26, 6);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  roundRect(ctx, mx - 13, my - 13, 26, 26, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx - 5, my - 5);
  ctx.lineTo(mx + 5, my + 5);
  ctx.moveTo(mx + 5, my - 5);
  ctx.lineTo(mx - 5, my + 5);
  ctx.stroke();
}

function drawQrBox(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x, y, size, size, 10);
  ctx.fill();
  const matrix = encodeQrVersion3L('https://lexp-hub.github.io/openaxes');
  const pad = 7;
  const cell = (size - pad * 2) / matrix.length;
  ctx.fillStyle = '#111827';
  matrix.forEach((row, r) => {
    row.forEach((dark, c) => {
      if (dark) {
        ctx.fillRect(x + pad + c * cell, y + pad + r * cell, cell + 0.2, cell + 0.2);
      }
    });
  });
}

function drawSlideFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pageIdx: number,
  totalPages: number,
  dark: boolean
): void {
  ctx.fillStyle = dark ? 'rgba(232,236,230,0.12)' : 'rgba(23,34,29,0.12)';
  ctx.fillRect(60, H - 78, W - 120, 1.5);
  ctx.fillStyle = dark ? '#98A89E' : '#5A625C';
  ctx.font = `600 17px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('OpenAxes · lexp-hub.github.io/openaxes', 60, H - 40);
  ctx.textAlign = 'right';
  ctx.fillText(`${pageIdx} / ${totalPages}`, W - 60, H - 40);
  ctx.textAlign = 'left';
}

async function preloadPortraits(ids: string[], basePath: string): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  const uniq = Array.from(new Set(ids.filter(Boolean)));
  await Promise.all(
    uniq.map(
      (id) =>
        new Promise<void>((resolve) => {
          const im = new Image();
          im.onload = () => {
            map.set(id, im);
            resolve();
          };
          im.onerror = () => resolve();
          im.src = `${basePath}/portraits/${id}.jpg`;
        })
    )
  );
  return map;
}

/**
 * Generates clean 1080×1350 social carousel slide canvases honoring `ExportOptions`.
 */
export async function renderCarouselSlides(
  input: CarouselRenderInput
): Promise<SlideSpec[]> {
  const {
    locale,
    modeLabel,
    positions,
    doubt,
    rankedAnchors,
    archiveResults = [],
    options = DEFAULT_EXPORT_OPTIONS,
    basePath = process.env.NEXT_PUBLIC_BASE_PATH || '',
  } = input;

  const tr = (en: string, it: string, pl: string) => L(locale, en, it, pl);
  const W = 1080;
  const H = 1350;

  const top = rankedAnchors[0];
  const compass = projectToCompass(positions);
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const everyday12 = computeEveryday12Axes(positions, doubt, input.responses);
  const emblems = computeIdentityEmblems(positions);
  const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
  const dimStates = computeDimensionalStates(positions, doubt, SYSTEMS);
  const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
  const topGov = rankedGovs[0];
  const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);

  const portraitIds = [
    ...(top ? [top.anchor.anchor_id] : []),
    ...rankedAnchors.slice(1, 4).map((m) => m.anchor.anchor_id),
    ...cabinet.map((c) => c.anchor.anchor_id),
  ];
  const portraits = await preloadPortraits(portraitIds, basePath);

  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  };

  // Decide which slides are active
  const slidePlan: string[] = ['cover'];
  if (options.showAxes) slidePlan.push('axes');
  if (options.showEmblems) slidePlan.push('emblems');
  if (options.showValues) {
    slidePlan.push('values_1');
    slidePlan.push('values_2');
  }
  if (options.showThinkersStates || options.showGovCabinet) slidePlan.push('states_gov');
  if (options.showArchiveTests && archiveResults.length > 0) slidePlan.push('archive');

  const totalPages = slidePlan.length;
  const slides: SlideSpec[] = [];

  slidePlan.forEach((kind, idx) => {
    const pageNum = idx + 1;
    const canvas = makeCanvas();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (kind === 'cover') {
      // Calm botanical dark cover slide
      ctx.fillStyle = '#101513';
      ctx.fillRect(0, 0, W, H);

      drawLeaf(ctx, 60, 52, 38, '#8EB3A0', '#101513');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 30px ${SANS}`;
      ctx.fillText('OpenAxes', 110, 81);
      ctx.fillStyle = '#8EB3A0';
      ctx.font = `700 18px ${SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(modeLabel.toUpperCase(), W - 60, 78);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(226,234,229,0.12)';
      ctx.fillRect(60, 112, W - 120, 1.5);

      ctx.fillStyle = '#8EB3A0';
      ctx.font = `700 18px ${SANS}`;
      ctx.fillText(
        (top?.anchor.school_of_thought ?? tr('Political Profile', 'Profilo Politico', 'Profil polityczny')).toUpperCase(),
        60,
        158
      );
      ctx.fillStyle = '#FFFFFF';
      const titleTxt = trunc(top?.anchor.label ?? 'OpenAxes', 30);
      ctx.font = `800 ${titleTxt.length > 22 ? 50 : 60}px ${SANS}`;
      ctx.fillText(titleTxt, 60, 226);

      // Hero portrait + % block
      const heroY = 272;
      const heroH = 440;
      ctx.fillStyle = '#171F1C';
      roundRect(ctx, 60, heroY, W - 120, heroH, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,234,229,0.1)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 60, heroY, W - 120, heroH, 20);
      ctx.stroke();

      drawPortrait(
        ctx,
        top ? portraits.get(top.anchor.anchor_id) : null,
        top?.anchor.thinker_name ?? 'OA',
        86,
        heroY + 26,
        340,
        heroH - 52,
        16
      );

      ctx.fillStyle = '#8EB3A0';
      ctx.font = `800 92px ${SANS}`;
      ctx.fillText(`${Math.round(top?.confidenceScore ?? 0)}%`, 464, heroY + 132);
      ctx.fillStyle = '#98A89E';
      ctx.font = `700 17px ${SANS}`;
      ctx.fillText(tr('CLOSEST THINKER', 'PENSATORE PIÙ AFFINE', 'NAJBLIŻSZY MYŚLICIEL'), 464, heroY + 172);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 40px ${SANS}`;
      ctx.fillText(trunc(top?.anchor.thinker_name ?? '—', 22), 464, heroY + 228);
      ctx.fillStyle = '#CFD7D1';
      ctx.font = `500 22px ${SANS}`;
      ctx.fillText(trunc(top?.anchor.thinker_role ?? '', 34), 464, heroY + 268);
      ctx.fillStyle = '#98A89E';
      ctx.font = `600 19px ${SANS}`;
      ctx.fillText(
        `${Math.round(coherence)}% ${tr('coherence', 'coerenza', 'spójności')} · (${compass.x >= 0 ? '+' : ''}${compass.x.toFixed(0)}, ${compass.y >= 0 ? '+' : ''}${compass.y.toFixed(0)})`,
        464,
        heroY + 332
      );

      // Lower section: Compass (optional) + Thinkers/Countries (optional)
      const lowerY = 754;
      const lowerH = 442;
      if (options.showThinkersStates && options.showCompass) {
        // Left: Top 3 Thinkers + Top 3 Modern States
        ctx.fillStyle = '#171F1C';
        roundRect(ctx, 60, lowerY, 470, lowerH, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226,234,229,0.1)';
        ctx.lineWidth = 1.2;
        roundRect(ctx, 60, lowerY, 470, lowerH, 24);
        ctx.stroke();
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 16px ${SANS}`;
        ctx.fillText(tr('CLOSEST THINKERS', 'ALTRI PENSATORI', 'NAJBLIŻSI MYŚLICIELE'), 88, lowerY + 42);
        rankedAnchors.slice(1, 4).forEach((m, i) => {
          const ry = lowerY + 68 + i * 54;
          drawPortrait(ctx, portraits.get(m.anchor.anchor_id), m.anchor.thinker_name, 88, ry, 42, 42, 21);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 20px ${SANS}`;
          ctx.fillText(trunc(m.anchor.thinker_name, 22), 144, ry + 28);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#8EB3A0';
          ctx.fillText(`${Math.round(m.confidenceScore)}%`, 502, ry + 28);
          ctx.textAlign = 'left';
        });

        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 16px ${SANS}`;
        ctx.fillText(tr('CLOSEST COUNTRIES', 'PAESI PIÙ AFFINI', 'NAJBLIŻSZE KRAJE'), 88, lowerY + 260);
        dimStates.modern.slice(0, 3).forEach((dm, i) => {
          const ry = lowerY + 284 + i * 48;
          drawFlagOnCanvas(ctx, dm.item.id, dm.item.flag_colors, 88, ry + 4, 42, 28);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 20px ${SANS}`;
          ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 20), 144, ry + 26);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#8EB3A0';
          ctx.fillText(`${Math.round(dm.fitPct)}%`, 502, ry + 26);
          ctx.textAlign = 'left';
        });

        // Right: Compass
        ctx.fillStyle = '#171F1C';
        roundRect(ctx, 558, lowerY, 462, lowerH, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226,234,229,0.1)';
        ctx.lineWidth = 1.2;
        roundRect(ctx, 558, lowerY, 462, lowerH, 24);
        ctx.stroke();
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 16px ${SANS}`;
        ctx.fillText(tr('POLITICAL COMPASS', 'BUSSOLA POLITICA', 'KOMPAS POLITYCZNY'), 586, lowerY + 42);
        drawCompassBlock(ctx, 646, lowerY + 90, 286, compass.x, compass.y, locale, true);
      } else if (options.showCompass) {
        ctx.fillStyle = '#171F1C';
        roundRect(ctx, 60, lowerY, W - 120, lowerH, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226,234,229,0.1)';
        ctx.lineWidth = 1.2;
        roundRect(ctx, 60, lowerY, W - 120, lowerH, 24);
        ctx.stroke();
        drawCompassBlock(ctx, W / 2 - 150, lowerY + 72, 300, compass.x, compass.y, locale, true);
      } else if (options.showThinkersStates) {
        ctx.fillStyle = '#171F1C';
        roundRect(ctx, 60, lowerY, W - 120, lowerH, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226,234,229,0.1)';
        ctx.lineWidth = 1.2;
        roundRect(ctx, 60, lowerY, W - 120, lowerH, 24);
        ctx.stroke();
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 18px ${SANS}`;
        ctx.fillText(tr('CLOSEST THINKERS & COUNTRIES', 'PENSATORI E PAESI PIÙ AFFINI', 'NAJBLIŻSI MYŚLICIELE I KRAJE'), 96, lowerY + 48);
        rankedAnchors.slice(1, 4).forEach((m, i) => {
          const ry = lowerY + 86 + i * 76;
          drawPortrait(ctx, portraits.get(m.anchor.anchor_id), m.anchor.thinker_name, 96, ry, 54, 54, 27);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 24px ${SANS}`;
          ctx.fillText(trunc(m.anchor.thinker_name, 26), 168, ry + 34);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#8EB3A0';
          ctx.fillText(`${Math.round(m.confidenceScore)}%`, 510, ry + 34);
          ctx.textAlign = 'left';
        });
        dimStates.modern.slice(0, 3).forEach((dm, i) => {
          const ry = lowerY + 94 + i * 76;
          drawFlagOnCanvas(ctx, dm.item.id, dm.item.flag_colors, 570, ry, 52, 34);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 24px ${SANS}`;
          ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 18), 640, ry + 26);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#8EB3A0';
          ctx.fillText(`${Math.round(dm.fitPct)}%`, W - 96, ry + 26);
          ctx.textAlign = 'left';
        });
      }

      if (options.showQr) {
        drawQrBox(ctx, W - 60 - 116, H - 210, 116);
      }
      drawSlideFooter(ctx, W, H, pageNum, totalPages, true);
      slides.push({ filename: `${String(pageNum).padStart(2, '0')}-profile-cover.png`, canvas });
    } else if (kind === 'axes') {
      // Crisp sage-canvas + white card slide: 12 Everyday Axes
      ctx.fillStyle = '#ECEFE9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#234739';
      ctx.font = `700 20px ${SANS}`;
      ctx.fillText('OpenAxes', 60, 74);
      ctx.fillStyle = '#17221D';
      ctx.font = `800 48px ${SANS}`;
      ctx.fillText(tr('Your 12 Axes', 'I tuoi 12 Assi', 'Twoje 12 osi'), 60, 134);

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 60, 174, W - 120, 1054, 20);
      ctx.fill();
      ctx.strokeStyle = '#DCDFD9';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 60, 174, W - 120, 1054, 20);
      ctx.stroke();

      everyday12.forEach((ax, i) => {
        const ry = 222 + i * 82;
        ctx.fillStyle = ax.color;
        roundRect(ctx, 98, ry, 46, 46, 12);
        ctx.fill();
        drawMicroIcon(ctx, 121, ry + 23, ax.icon);

        ctx.fillStyle = '#17221D';
        ctx.font = `700 25px ${SANS}`;
        const plEa = EVERYDAY12_PL[ax.id];
        const domLbl =
          locale === 'pl' && plEa
            ? (ax.score >= 0 ? plEa.pos : plEa.neg)
            : pickText(locale, ax.dominant_en, ax.dominant_it);
        ctx.fillText(trunc(domLbl, 24), 164, ry + 32);

        const barX = 528;
        const barW = 356;
        ctx.fillStyle = '#E6EAE4';
        roundRect(ctx, barX, ry + 14, barW, 18, 9);
        ctx.fill();
        ctx.fillStyle = ax.color;
        roundRect(ctx, barX, ry + 14, Math.max(18, (barW * ax.pct) / 100), 18, 9);
        ctx.fill();

        ctx.fillStyle = '#17221D';
        ctx.font = `800 26px ${SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${ax.pct}%`, W - 98, ry + 32);
        ctx.textAlign = 'left';

        if (i < everyday12.length - 1) {
          ctx.fillStyle = '#EDF0EC';
          ctx.fillRect(98, ry + 64, W - 196, 1.5);
        }
      });

      drawSlideFooter(ctx, W, H, pageNum, totalPages, false);
      slides.push({ filename: `${String(pageNum).padStart(2, '0')}-12-axes.png`, canvas });
    } else if (kind === 'emblems') {
      ctx.fillStyle = '#ECEFE9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#234739';
      ctx.font = `700 20px ${SANS}`;
      ctx.fillText('OpenAxes', 60, 74);

      ctx.fillStyle = '#17221D';
      ctx.font = `800 48px ${SANS}`;
      ctx.fillText(tr('Your 8 Identity Emblems', 'I tuoi 8 Emblemi', 'Twoje 8 emblematów'), 60, 134);

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 60, 174, W - 120, 980, 20);
      ctx.fill();
      ctx.strokeStyle = '#DCDFD9';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 60, 174, W - 120, 980, 20);
      ctx.stroke();

      ctx.fillStyle = '#234739';
      ctx.font = `700 18px ${SANS}`;
      ctx.fillText(tr('8 IDENTITY EMBLEMS', '8 EMBLEMI IDENTITARI', '8 EMBLEMATÓW TOŻSAMOŚCI'), 96, 224);

      const cols = 4;
      const cellW = (W - 120 - 72) / cols;
      const rowH = 340;
      const radius = 68;
      emblems.forEach((em, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = 96 + col * cellW + cellW / 2;
        const cy = 410 + row * rowH;
        drawEmblemCanvas(ctx, em, cx, cy, radius);
        const plEm = EMBLEM_PL[em.label_en];
        ctx.fillStyle = '#17221D';
        ctx.font = `700 21px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(trunc(pickText(locale, em.label_en, em.label_it, plEm?.label), 18), cx, cy + radius + 34);
        ctx.fillStyle = '#5A625C';
        ctx.font = `500 16px ${SANS}`;
        ctx.fillText(trunc(pickText(locale, em.slot_en, em.slot_it, plEm?.slot), 20), cx, cy + radius + 58);
        ctx.textAlign = 'left';
      });

      drawSlideFooter(ctx, W, H, pageNum, totalPages, false);
      slides.push({ filename: `${String(pageNum).padStart(2, '0')}-identity-emblems.png`, canvas });
    } else if (kind === 'values_1' || kind === 'values_2') {
      const partIdx = kind === 'values_1' ? 0 : 1;
      const start = partIdx * 15;
      const slice = coreValues.slice(start, start + 15);
      const rangeLabel = `${start + 1}–${start + slice.length}`;

      ctx.fillStyle = '#ECEFE9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#234739';
      ctx.font = `700 20px ${SANS}`;
      ctx.fillText('OpenAxes', 60, 74);

      ctx.fillStyle = '#17221D';
      ctx.font = `800 48px ${SANS}`;
      ctx.fillText(
        tr(`30 Core Values (${rangeLabel})`, `30 Valori (${rangeLabel})`, `30 wartości (${rangeLabel})`),
        60,
        134
      );

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 60, 174, W - 120, 1054, 20);
      ctx.fill();
      ctx.strokeStyle = '#DCDFD9';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 60, 174, W - 120, 1054, 20);
      ctx.stroke();

      ctx.fillStyle = '#234739';
      ctx.font = `700 18px ${SANS}`;
      ctx.fillText(
        tr(
          `VALUES ${rangeLabel} OF ${CORE_VALUES.length}`,
          `VALORI ${rangeLabel} DI ${CORE_VALUES.length}`,
          `WARTOŚCI ${rangeLabel} Z ${CORE_VALUES.length}`
        ),
        96,
        220
      );

      const cols = 3;
      const gapX = 16;
      const gapY = 18;
      const tw = (W - 120 - 72 - gapX * (cols - 1)) / cols;
      const th = 172;
      slice.forEach((cv, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const tx = 96 + col * (tw + gapX);
        const ty = 248 + row * (th + gapY);
        ctx.fillStyle = '#F4F6F2';
        roundRect(ctx, tx, ty, tw, th, 14);
        ctx.fill();
        ctx.strokeStyle = '#E2E6DF';
        ctx.lineWidth = 1.5;
        roundRect(ctx, tx, ty, tw, th, 14);
        ctx.stroke();
        ctx.fillStyle = VALUE_TILE_COLORS[(start + i) % VALUE_TILE_COLORS.length]!;
        roundRect(ctx, tx, ty, 6, th, 3);
        ctx.fill();

        const pos = cv.score >= 0;
        const domPct = pos ? cv.pct : 100 - cv.pct;
        const plCv = CORE_VALUE_PL[cv.def.id];
        const label = pos
          ? pickText(locale, cv.def.pos_label_en, cv.def.pos_label_it, plCv?.pos)
          : pickText(locale, cv.def.neg_label_en, cv.def.neg_label_it, plCv?.neg);
        const cat = pickText(locale, cv.def.name_en, cv.def.name_it, plCv?.name).split(' vs.')[0] ?? '';

        ctx.fillStyle = '#5A625C';
        ctx.font = `700 12.5px ${SANS}`;
        ctx.fillText(trunc(cat.toUpperCase(), 24), tx + 24, ty + 38);
        ctx.fillStyle = '#17221D';
        ctx.font = `800 22px ${SANS}`;
        ctx.fillText(trunc(label, 18), tx + 24, ty + 88);
        ctx.fillStyle = '#234739';
        ctx.font = `800 32px ${SANS}`;
        ctx.fillText(`${domPct}%`, tx + 24, ty + 140);
      });

      drawSlideFooter(ctx, W, H, pageNum, totalPages, false);
      slides.push({
        filename: `${String(pageNum).padStart(2, '0')}-core-values-${partIdx + 1}.png`,
        canvas,
      });
    } else if (kind === 'states_gov') {
      ctx.fillStyle = '#ECEFE9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#234739';
      ctx.font = `700 20px ${SANS}`;
      ctx.fillText('OpenAxes', 60, 74);
      ctx.fillStyle = '#17221D';
      ctx.font = `800 48px ${SANS}`;
      ctx.fillText(
        tr('States, Government & Cabinet', 'Stati, Governo e Gabinetto', 'Państwa, rząd i gabinet'),
        60,
        134
      );

      let cursorY = 174;
      if (options.showThinkersStates) {
        const boxH = options.showGovCabinet ? 380 : 940;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, 60, cursorY, W - 120, boxH, 28);
        ctx.fill();
        ctx.fillStyle = '#234739';
        ctx.font = `700 18px ${SANS}`;
        ctx.fillText(tr('MODERN & HISTORICAL STATES', 'STATI MODERNI E STORICI', 'PAŃSTWA WSPÓŁCZESNE I HISTORYCZNE'), 96, cursorY + 44);

        const colW = (W - 120 - 72 - 24) / 2;
        dimStates.modern.slice(0, 4).forEach((dm, i) => {
          const ry = cursorY + 72 + i * 70;
          ctx.fillStyle = '#F6F8F5';
          roundRect(ctx, 96, ry, colW, 56, 12);
          ctx.fill();
          drawFlagOnCanvas(ctx, dm.item.id, dm.item.flag_colors, 112, ry + 13, 44, 30);
          ctx.fillStyle = '#17221D';
          ctx.font = `700 20px ${SANS}`;
          ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 18), 170, ry + 35);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#234739';
          ctx.fillText(`${Math.round(dm.fitPct)}%`, 96 + colW - 16, ry + 35);
          ctx.textAlign = 'left';
        });
        dimStates.historical.slice(0, 4).forEach((dm, i) => {
          const ry = cursorY + 72 + i * 70;
          const rx = 96 + colW + 24;
          ctx.fillStyle = '#F6F8F5';
          roundRect(ctx, rx, ry, colW, 56, 12);
          ctx.fill();
          drawFlagOnCanvas(ctx, dm.item.id, dm.item.flag_colors, rx + 16, ry + 13, 44, 30);
          ctx.fillStyle = '#17221D';
          ctx.font = `700 20px ${SANS}`;
          ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 18), rx + 74, ry + 35);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#234739';
          ctx.fillText(`${Math.round(dm.fitPct)}%`, rx + colW - 16, ry + 35);
          ctx.textAlign = 'left';
        });

        cursorY += boxH + 26;
      }

      if (options.showGovCabinet && topGov) {
        const boxH = H - 108 - cursorY;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, 60, cursorY, W - 120, boxH, 28);
        ctx.fill();
        ctx.fillStyle = '#234739';
        ctx.font = `700 18px ${SANS}`;
        ctx.fillText(tr('IDEAL FORM OF GOVERNMENT', 'FORMA DI GOVERNO IDEALE', 'IDEALNA FORMA RZĄDU'), 96, cursorY + 46);
        ctx.fillStyle = '#17221D';
        ctx.font = `800 34px ${SANS}`;
        ctx.fillText(trunc(pickText(locale, topGov.government.name_en, topGov.government.name_it), 34), 96, cursorY + 96);
        ctx.fillStyle = '#234739';
        ctx.font = `800 28px ${SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(topGov.fitPct)}%`, W - 96, cursorY + 96);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#4A524C';
        ctx.font = `500 20px ${SANS}`;
        const summary = pickText(locale, topGov.government.summary_en, topGov.government.summary_it);
        const words = summary.split(' ');
        let line = '';
        let ly = cursorY + 136;
        for (const w of words) {
          if ((line + ' ' + w).trim().length > 68) {
            ctx.fillText(line, 96, ly);
            line = w;
            ly += 28;
            if (ly > cursorY + 210) break;
          } else {
            line = (line + ' ' + w).trim();
          }
        }
        if (line && ly <= cursorY + 210) ctx.fillText(line, 96, ly);

        ctx.fillStyle = '#234739';
        ctx.font = `700 18px ${SANS}`;
        ctx.fillText(tr('5-SEAT IDEAL CABINET', 'GABINETTO DI 5 MINISTERI', 'GABINET 5 TEK'), 96, cursorY + 266);

        const cabCols = cabinet.slice(0, 5);
        cabCols.forEach((seat, i) => {
          const ry = cursorY + 294 + i * 68;
          ctx.fillStyle = '#F6F8F5';
          roundRect(ctx, 96, ry, W - 192, 56, 12);
          ctx.fill();
          drawPortrait(ctx, portraits.get(seat.anchor.anchor_id), seat.anchor.thinker_name, 108, ry + 6, 44, 44, 22);
          ctx.fillStyle = '#5A625C';
          ctx.font = `600 14px ${SANS}`;
          ctx.fillText(trunc(pickText(locale, seat.title_en, seat.title_it, CABINET_SEAT_PL[seat.seat_id]).toUpperCase(), 28), 168, ry + 23);
          ctx.fillStyle = '#17221D';
          ctx.font = `700 20px ${SANS}`;
          ctx.fillText(trunc(seat.anchor.thinker_name, 30), 168, ry + 46);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#234739';
          ctx.font = `800 22px ${SANS}`;
          ctx.fillText(`${Math.round(seat.confidenceScore)}%`, W - 116, ry + 36);
          ctx.textAlign = 'left';
        });
      }

      drawSlideFooter(ctx, W, H, pageNum, totalPages, false);
      slides.push({ filename: `${String(pageNum).padStart(2, '0')}-states-and-government.png`, canvas });
    } else if (kind === 'archive') {
      ctx.fillStyle = '#ECEFE9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#234739';
      ctx.font = `700 20px ${SANS}`;
      ctx.fillText('OpenAxes', 60, 74);
      ctx.fillStyle = '#17221D';
      ctx.font = `800 48px ${SANS}`;
      ctx.fillText(tr('Completed Archive Tests', 'Test Completati', 'Ukończone testy'), 60, 134);

      const shown = archiveResults.slice(0, 6);
      const cardH = Math.min(180, Math.floor((1040 - (shown.length - 1) * 18) / Math.max(1, shown.length)));
      shown.forEach((entry, i) => {
        const cy = 178 + i * (cardH + 18);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, 60, cy, W - 120, cardH, 20);
        ctx.fill();
        ctx.strokeStyle = '#DCDFD9';
        ctx.lineWidth = 1.5;
        roundRect(ctx, 60, cy, W - 120, cardH, 20);
        ctx.stroke();

        ctx.fillStyle = entry.accent || '#234739';
        roundRect(ctx, 60, cy, 8, cardH, 4);
        ctx.fill();

        ctx.fillStyle = '#5A625C';
        ctx.font = `700 15px ${SANS}`;
        ctx.fillText(
          `${pickText(locale, entry.title_en, entry.title_it).toUpperCase()} · ${entry.mode.toUpperCase()}`,
          98,
          cy + 40
        );
        ctx.fillStyle = '#17221D';
        ctx.font = `800 28px ${SANS}`;
        ctx.fillText(
          trunc(pickText(locale, entry.topArchetype.title_en, entry.topArchetype.title_it), 34),
          98,
          cy + 80
        );
        ctx.fillStyle = '#234739';
        ctx.font = `800 32px ${SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(entry.topArchetype.fitPct)}%`, W - 96, cy + 78);
        ctx.textAlign = 'left';

        const axList = entry.axes.slice(0, 2);
        axList.forEach((ax, j) => {
          const axX = 98 + j * 430;
          const axY = cy + cardH - 42;
          ctx.fillStyle = '#4A524C';
          ctx.font = `600 15px ${SANS}`;
          ctx.fillText(trunc(`${pickText(locale, ax.name_en, ax.name_it)}: ${ax.pct}%`, 30), axX, axY);
          ctx.fillStyle = '#E6EAE4';
          roundRect(ctx, axX, axY + 8, 360, 10, 5);
          ctx.fill();
          ctx.fillStyle = ax.color || '#234739';
          roundRect(ctx, axX, axY + 8, Math.max(10, (360 * ax.pct) / 100), 10, 5);
          ctx.fill();
        });
      });

      drawSlideFooter(ctx, W, H, pageNum, totalPages, false);
      slides.push({ filename: `${String(pageNum).padStart(2, '0')}-archive-tests.png`, canvas });
    }
  });

  return slides;
}

/** Downloads all carousel slides as a single standard `.zip` archive (`STORE` method). */
export async function exportCarouselZip(input: CarouselRenderInput): Promise<number> {
  const slides = await renderCarouselSlides(input);
  const entries: ZipEntry[] = await Promise.all(
    slides.map(async (slide) => ({
      name: slide.filename,
      data: await canvasToBytes(slide.canvas, 'image/png'),
    }))
  );
  const zipBytes = buildZip(entries);
  const slug = input.rankedAnchors[0]?.anchor.anchor_id.toLowerCase() ?? 'result';
  triggerBlobDownload(
    new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' }),
    `openaxes-carousel-${slug}.zip`
  );
  return slides.length;
}

/** Downloads a guaranteed non-zero multi-page binary PDF 1.4 (`openaxes-report.pdf`). */
export async function exportBinaryPdf(input: CarouselRenderInput): Promise<number> {
  const slides = await renderCarouselSlides(input);
  const pages: PdfJpegPage[] = await Promise.all(
    slides.map(async (slide) => ({
      bytes: await canvasToBytes(slide.canvas, 'image/jpeg', 0.92),
      width: slide.canvas.width,
      height: slide.canvas.height,
    }))
  );
  const pdfBytes = buildPdfFromJpegs(pages);
  const slug = input.rankedAnchors[0]?.anchor.anchor_id.toLowerCase() ?? 'result';
  triggerBlobDownload(
    new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
    `openaxes-report-${slug}.pdf`
  );
  return slides.length;
}
