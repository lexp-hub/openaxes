import { useEffect, useRef, useState } from 'react';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import conflictsData from '@/data/values/conflicts.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import type { ArchivedTestResult } from '@/engine/catalog/history';
import {
  AnchorMatch,
  AxisDefinition,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import { drawEmblemCanvas } from '@/engine/export/emblemCanvas';
import {
  DEFAULT_EXPORT_OPTIONS,
  EXPORT_OPTION_LIST,
  ExportOptions,
} from '@/engine/export/types';
import { drawFlagOnCanvas } from '@/engine/flags/flagRenderer';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { computeVectorMatchPct, projectToCompass } from '@/engine/math/projection';
import { encodeQrVersion3L } from '@/engine/qr/encodeQr';
import {
  ConflictDef,
  ConflictSide,
  CoreValueDef,
  EverydayAxisIcon,
  FormOfGovernment,
  MovementVectorRef,
  PolicyIssueDef,
  SystemVectorRef,
  buildIdealCabinet,
  computeConflictStances,
  computeCoreValues,
  computeDimensionalLeaders,
  computeDimensionalMovements,
  computeDimensionalStates,
  computeEveryday12Axes,
  computeFarthestOpposites,
  computeIdentityEmblems,
  computePolicyIssues,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import {
  CABINET_SEAT_PL,
  CORE_VALUE_PL,
  EMBLEM_PL,
  EVERYDAY12_PL,
  POLICY_ISSUE_PL,
  pickText,
} from '@/i18n/pl_labels';
import { AXIS_IT, AXIS_PL, L, UI_COPY } from '@/i18n/translations';
import { Locale, useLocaleStore } from '@/i18n/useLocale';

interface ShareResultCardProps {
  modeLabel: string;
  positions: Float64Array;
  doubt: Float64Array;
  rankedAnchors: AnchorMatch[];
  graftCount: number;
  responses?: readonly ResponseRecord[];
  recalibrationEvents?: readonly RecalibrationEvent[];
  conflictOverrides?: Record<string, ConflictSide>;
  archiveResults?: readonly ArchivedTestResult[];
  exportOptions?: ExportOptions;
  onToggleOption?: (key: keyof ExportOptions) => void;
  onDownloadCarouselZip?: () => void;
  zipBusy?: boolean;
  previewOnly?: boolean;
  defaultFormat?: 'horizontal' | 'vertical' | 'compact';
  headlineOverride?: string;
}

const AXES_DEF = new Map<string, AxisDefinition>(
  (coreAxes as AxisDefinition[]).map((a) => [a.name, a])
);
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const MOVEMENTS = movementsData as MovementVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const CONFLICTS = conflictsData as ConflictDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const SOFT_SANS =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, sans-serif';

const TILE_COLORS = [
  '#234739', '#345B7A', '#8C3B38', '#2B625D', '#5C4872', '#3E6642',
  '#967330', '#3B474D', '#9A5638', '#2E4A6F', '#783B4A', '#4C6B38',
  '#2A6966', '#424B73', '#7C3F2C', '#28343E',
];

function trunc(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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
}

function drawWhiteCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 12
) {
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#DCDFD9';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function drawMiniFlagCanvas(
  ctx: CanvasRenderingContext2D,
  id: string | undefined,
  colors: string[] | undefined,
  x: number,
  y: number,
  w: number,
  h: number
) {
  drawFlagOnCanvas(ctx, id, colors, x, y, w, h);
}

function drawPortraitCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(x, y, w, h);
  if (img && img.naturalWidth > 0) {
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const boxAspect = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgAspect > boxAspect) {
      sw = img.naturalHeight * boxAspect;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / boxAspect;
      sy = (img.naturalHeight - sh) * 0.12;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  ctx.restore();
}

function drawSectionHeader(ctx: CanvasRenderingContext2D, label: string, x: number, y: number) {
  ctx.fillStyle = '#6B7280';
  ctx.font = `700 10px ${SOFT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
}

/** Draws smooth 4-corner gradient political compass (Authority TOP / Liberty BOTTOM). */
function drawGradientCompass(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  gs: number,
  compass: { x: number; y: number },
  meanDoubt: number,
  locale: Locale
) {
  const steps = 16;
  const cw = gs / steps;
  const tl: [number, number, number] = [235, 92, 118];
  const tr: [number, number, number] = [88, 152, 235];
  const bl: [number, number, number] = [104, 206, 134];
  const br: [number, number, number] = [245, 208, 92];

  ctx.save();
  drawRoundedRect(ctx, gx, gy, gs, gs, 6);
  ctx.clip();
  for (let iy = 0; iy < steps; iy++) {
    const ty = iy / (steps - 1);
    for (let ix = 0; ix < steps; ix++) {
      const tx = ix / (steps - 1);
      const r = Math.round(
        (1 - tx) * (1 - ty) * tl[0] + tx * (1 - ty) * tr[0] + (1 - tx) * ty * bl[0] + tx * ty * br[0]
      );
      const g = Math.round(
        (1 - tx) * (1 - ty) * tl[1] + tx * (1 - ty) * tr[1] + (1 - tx) * ty * bl[1] + tx * ty * br[1]
      );
      const b = Math.round(
        (1 - tx) * (1 - ty) * tl[2] + tx * (1 - ty) * tr[2] + (1 - tx) * ty * bl[2] + tx * ty * br[2]
      );
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(gx + ix * cw, gy + iy * cw, cw + 0.8, cw + 0.8);
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(20, 24, 20, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gs, gs);
  ctx.beginPath();
  ctx.moveTo(gx + gs / 2, gy);
  ctx.lineTo(gx + gs / 2, gy + gs);
  ctx.moveTo(gx, gy + gs / 2);
  ctx.lineTo(gx + gs, gy + gs / 2);
  ctx.stroke();

  ctx.fillStyle = '#4B5563';
  ctx.font = `600 9.5px ${SOFT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(L(locale, 'Authority', 'Centralizzato', 'Autorytet'), gx + gs / 2, gy - 6);
  ctx.fillText(L(locale, 'Liberty', 'Distribuito', 'Wolność'), gx + gs / 2, gy + gs + 13);
  ctx.save();
  ctx.translate(gx - 7, gy + gs / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(L(locale, 'Left', 'Comuni', 'Wspólne'), 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(gx + gs + 11, gy + gs / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(L(locale, 'Right', 'Mercati', 'Rynki'), 0, 0);
  ctx.restore();

  const ux = gx + ((compass.x + 100) / 200) * gs;
  const uy = gy + ((compass.y + 100) / 200) * gs;
  const haloR = Math.max(8, (meanDoubt / 100) * 24);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeStyle = 'rgba(20,24,20,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(ux, uy, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
  ctx.stroke();
}

function drawVerticalBarsAndPills(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cardW: number,
  barH: number,
  positions: Float64Array,
  familyLabel: string,
  locale: Locale
) {
  const vBars = [
    { val: positions[2] ?? 0, topLbl: 'TRAD', botLbl: 'PROG', topC: '#3B82F6', botC: '#10B981' },
    { val: positions[1] ?? 0, topLbl: 'COLL', botLbl: 'MKT', topC: '#EF4444', botC: '#0EA5E9' },
    { val: positions[4] ?? 0, topLbl: 'IND', botLbl: 'ECO', topC: '#6B7280', botC: '#22C55E' },
  ];
  vBars.forEach((vb, idx) => {
    const bx = x + idx * 44;
    const bw = 18;
    const grad = ctx.createLinearGradient(0, y, 0, y + barH);
    grad.addColorStop(0, vb.topC);
    grad.addColorStop(1, vb.botC);
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, bx, y, bw, barH, 4);
    ctx.fill();
    const markerY = y + ((vb.val + 100) / 200) * barH;
    ctx.fillStyle = '#111827';
    ctx.fillRect(bx - 3, markerY - 2, bw + 6, 4);
    ctx.fillStyle = '#4B5563';
    ctx.font = `700 8px ${SOFT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(vb.topLbl, bx + bw / 2, y - 6);
    ctx.fillText(vb.botLbl, bx + bw / 2, y + barH + 12);
    ctx.textAlign = 'left';
  });

  const pillY = y + barH + 24;
  const pW = (cardW - 44) / 3;
  const econVal = positions[1] ?? 0;
  const cultVal = positions[2] ?? 0;
  const pxStart = x - 316;
  const pillData = [
    { k: L(locale, 'POLITICALLY', 'POLITICA', 'POLITYKA'), v: trunc(familyLabel, 17), bg: '#F3F4F6' },
    {
      k: L(locale, 'ECONOMICALLY', 'ECONOMIA', 'EKONOMIA'),
      v: econVal < -25 ? L(locale, 'Collective', 'Collettivo', 'Wspólna') : econVal > 25 ? L(locale, 'Market', 'Mercato', 'Rynek') : L(locale, 'Mixed', 'Misto', 'Mieszana'),
      bg: '#FEE2E2',
    },
    {
      k: L(locale, 'SOCIALLY', 'SOCIETÀ', 'SPOŁECZEŃSTWO'),
      v: cultVal > 20 ? L(locale, 'Pluralist', 'Pluralista', 'Pluralizm') : cultVal < -20 ? L(locale, 'Traditional', 'Tradizione', 'Tradycja') : L(locale, 'Balanced', 'Equilibrato', 'Równowaga'),
      bg: '#E0F2FE',
    },
  ];
  pillData.forEach((pd, idx) => {
    const px = pxStart + idx * (pW + 6);
    ctx.fillStyle = pd.bg;
    drawRoundedRect(ctx, px, pillY, pW, 34, 7);
    ctx.fill();
    ctx.fillStyle = '#6B7280';
    ctx.font = `700 7.5px ${SOFT_SANS}`;
    ctx.fillText(pd.k, px + 8, pillY + 12);
    ctx.fillStyle = '#111827';
    ctx.font = `700 10.5px ${SOFT_SANS}`;
    ctx.fillText(pd.v, px + 8, pillY + 26);
  });
}

/**
 * Full-information shareable dossier poster renderer supporting both:
 *   - Horizontal Wide-Sheet (`1600 × 1280`)
 *   - Vertical Portrait Sheet (`1080 × 1980`)
 */
export function ShareResultCard({
  modeLabel,
  positions,
  doubt,
  rankedAnchors,
  graftCount,
  responses = [],
  recalibrationEvents = [],
  conflictOverrides = {},
  archiveResults = [],
  exportOptions = DEFAULT_EXPORT_OPTIONS,
  onToggleOption,
  onDownloadCarouselZip,
  zipBusy = false,
  previewOnly = false,
  defaultFormat = 'horizontal',
  headlineOverride,
}: ShareResultCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [format, setFormat] = useState<'horizontal' | 'vertical' | 'compact'>(defaultFormat);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;

  const top = rankedAnchors[0];
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !top) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const tr = (en: string, it: string, pl: string) => L(locale, en, it, pl);
    const axisName = (axis: keyof typeof AXIS_IT) => L(locale, axis, AXIS_IT[axis].name, AXIS_PL[axis].name);
    const eaDomLabel = (ea: { id: string; dominant_en: string; dominant_it: string; pct: number; score: number }) => {
      if (locale === 'it') return ea.dominant_it;
      if (locale === 'pl') {
        const pl = EVERYDAY12_PL[ea.id];
        if (pl) return ea.score >= 0 ? pl.pos : pl.neg;
      }
      return ea.dominant_en;
    };
    const emLabel = (em: { label_en: string; label_it: string }) =>
      locale === 'pl' ? (EMBLEM_PL[em.label_en]?.label ?? em.label_en) : locale === 'it' ? em.label_it : em.label_en;
    const emSlot = (em: { label_en: string; slot_en: string; slot_it: string }) =>
      locale === 'pl' ? (EMBLEM_PL[em.label_en]?.slot ?? em.slot_en) : locale === 'it' ? em.slot_it : em.slot_en;

    const bannerHex =
      compass.x < 0 && compass.y >= 0
        ? '#1D4B3B'
        : compass.x < 0 && compass.y < 0
        ? '#7B1E24'
        : compass.x >= 0 && compass.y >= 0
        ? '#1E3A5F'
        : '#6B421A';

    const familyLabel =
      compass.x < 0 && compass.y >= 0
        ? tr('Distributed Commons', 'Beni Comuni Distribuiti', 'Zdecentralizowane dobra wspólne')
        : compass.x < 0 && compass.y < 0
        ? tr('Centralized Left', 'Sinistra Centralizzata', 'Scentralizowana lewica')
        : compass.x >= 0 && compass.y >= 0
        ? tr('Distributed Markets', 'Autonomia di Mercato', 'Rozproszone rynki')
        : tr('Centralized Markets', 'Ordine di Mercato', 'Porządek rynkowy');

    const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
    const topGov = rankedGovs[0];
    const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
    const everyday12 = computeEveryday12Axes(positions, doubt, responses);
    const identityEmblems = computeIdentityEmblems(positions);
    const issues = computePolicyIssues(positions, doubt, POLICY_ISSUES);
    const conflictResults = computeConflictStances(positions, doubt, CONFLICTS, conflictOverrides);
    const leaders = computeDimensionalLeaders(positions, doubt, ANCHORS);
    const dimStates = computeDimensionalStates(positions, doubt, SYSTEMS);
    const dimMovs = computeDimensionalMovements(positions, doubt, MOVEMENTS);
    const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
    const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);
    const rankedModernOverall = SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern')
      .map((item) => ({ item, ...computeVectorMatchPct(positions, doubt, item.vector) }))
      .sort((a, b) => a.distance - b.distance);
    const top3ModernCountries = rankedModernOverall.slice(0, 3);
    const topModernOverall = rankedModernOverall[0];
    const topHistOverall = SYSTEMS.filter((s) => s.era === 'historical')
      .map((item) => ({ item, ...computeVectorMatchPct(positions, doubt, item.vector) }))
      .sort((a, b) => a.distance - b.distance)[0];
    const topMovOverall = MOVEMENTS
      .map((item) => ({ item, ...computeVectorMatchPct(positions, doubt, item.vector) }))
      .sort((a, b) => a.distance - b.distance)[0];
    const roleTag = (role: string) => {
      if (role === 'politically') return tr('POLITICAL FIT', 'SOLO POLITICA', 'TYLKO POLITYKA');
      if (role === 'economically') return tr('ECONOMIC FIT', 'SOLO ECONOMIA', 'TYLKO EKONOMIA');
      if (role === 'socially') return tr('SOCIAL FIT', 'SOLO SOCIETÀ', 'TYLKO SPOŁECZEŃSTWO');
      return tr('OVERALL · 6 AXES', 'GLOBALE · 6 ASSI', 'OGÓLNIE · 6 OSI');
    };
    const scaleNote = tr(
      '% = 6-axis average proximity (100% identical · 0% opposite)',
      '% = vicinanza media sui 6 assi (100% identico · 0% opposto)',
      '% = średnia bliskość na 6 osiach (100% identyczne · 0% przeciwne)'
    );

    const axisPalette = ['#2563EB', '#DC2626', '#059669', '#7C3AED', '#D97706', '#0D9488'];
    const combinedAxes = [
      ...everyday12.map((ea) => ({
        label: eaDomLabel(ea),
        pct: ea.pct,
        color: ea.color,
      })),
      ...CORE_AXES_ORDER.map((axisName, idx) => {
        const val = positions[idx] ?? 0;
        const def = AXES_DEF.get(axisName);
        const locDef = locale === 'it' ? AXIS_IT[axisName] : locale === 'pl' ? AXIS_PL[axisName] : null;
        const domPos = val >= 0;
        const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
        return {
          label: domPos
            ? locDef?.positive_pole ?? def?.positive_pole ?? axisName
            : locDef?.negative_pole ?? def?.negative_pole ?? axisName,
          pct,
          color: axisPalette[idx % axisPalette.length]!,
        };
      }),
    ].slice(0, 18);

    const drawHeaderBanner = (W: number, bannerH: number) => {
      ctx.save();
      drawRoundedRect(ctx, 0, 0, W, bannerH, 18);
      ctx.clip();
      ctx.fillStyle = '#17251F';
      ctx.fillRect(0, 0, W, bannerH);
      ctx.fillStyle = '#8EB3A0';
      ctx.fillRect(0, 0, W, 4);
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 36, 44);
      ctx.fillStyle = '#9CBAA9';
      ctx.font = `600 12px ${SOFT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(
        `${modeLabel} · ${Math.round(coherence)}% ${tr('coherence', 'coerenza', 'spójności')}`,
        W - 36,
        42
      );
      ctx.textAlign = 'left';

      ctx.fillStyle = '#8EB3A0';
      ctx.font = `700 11.5px ${SOFT_SANS}`;
      ctx.fillText(familyLabel.toUpperCase(), 36, 76);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${W > 1200 ? 46 : 40}px ${SOFT_SANS}`;
      ctx.fillText(trunc(headlineOverride || top.anchor.label, W > 1200 ? 38 : 30), 36, 128);
    };

    const drawAxesGrid = (x: number, y: number, w: number, h: number) => {
      drawWhiteCard(ctx, x, y, w, h);
      drawSectionHeader(ctx, tr('YOUR 12 EVERYDAY + 6 CORE AXES', 'I TUOI 12 ASSI + 6 PRINCIPALI', 'TWOJE 12 CODZIENNYCH + 6 GŁÓWNYCH OSI'), x + 16, y + 22);
      const axColW = (w - 44) / 2;
      combinedAxes.forEach((ax, i) => {
        const col = i < 9 ? 0 : 1;
        const row = i % 9;
        const axX = x + 16 + col * (axColW + 12);
        const axY = y + 46 + row * 33;
        ctx.fillStyle = ax.color;
        ctx.beginPath();
        ctx.arc(axX + 6, axY - 3, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc(ax.label, 20), axX + 16, axY);
        ctx.textAlign = 'right';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.fillText(`${ax.pct}%`, axX + axColW, axY);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, axX + 16, axY + 5, axColW - 16, 4.5, 2.25);
        ctx.fill();
        ctx.fillStyle = ax.color;
        drawRoundedRect(ctx, axX + 16, axY + 5, Math.max(4, ((axColW - 16) * ax.pct) / 100), 4.5, 2.25);
        ctx.fill();
        ctx.fillStyle = 'rgba(17,24,39,0.35)';
        ctx.fillRect(axX + 16 + (axColW - 16) / 2, axY + 3.5, 1, 7.5);
      });
    };

    const drawValueTiles = (x: number, y: number, w: number, h: number, cols: number, count: number) => {
      drawWhiteCard(ctx, x, y, w, h);
      drawSectionHeader(
        ctx,
        tr(`YOUR ${count} CORE VALUES`, `I TUOI ${count} VALORI`, `TWOJE ${count} WARTOŚCI`),
        x + 16,
        y + 22
      );
      const rows = Math.ceil(count / cols);
      const gapX = 8;
      const gapY = 6;
      const tileW = (w - 32 - gapX * (cols - 1)) / cols;
      const tileH = Math.min(40, (h - 46 - gapY * (rows - 1)) / rows);
      coreValues.slice(0, count).forEach((cv, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const tx = x + 16 + col * (tileW + gapX);
        const ty = y + 36 + row * (tileH + gapY);
        const domPos = cv.score >= 0;
        const domPct = domPos ? cv.pct : 100 - cv.pct;
        const plCv = CORE_VALUE_PL[cv.def.id];
        const chosen = domPos
          ? pickText(locale, cv.def.pos_label_en, cv.def.pos_label_it, plCv?.pos)
          : pickText(locale, cv.def.neg_label_en, cv.def.neg_label_it, plCv?.neg);
        const cat = pickText(locale, cv.def.name_en, cv.def.name_it, plCv?.name).split(' vs.')[0];
        ctx.fillStyle = '#F4F6F2';
        drawRoundedRect(ctx, tx, ty, tileW, tileH, 8);
        ctx.fill();
        ctx.strokeStyle = '#E2E6DF';
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, tx, ty, tileW, tileH, 8);
        ctx.stroke();
        ctx.fillStyle = TILE_COLORS[i % TILE_COLORS.length]!;
        drawRoundedRect(ctx, tx, ty, 3.5, tileH, 2);
        ctx.fill();
        ctx.fillStyle = '#5A625C';
        ctx.font = `700 7.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc((cat ?? '').toUpperCase(), cols >= 5 ? 24 : 26), tx + 11, ty + tileH * 0.36);
        ctx.fillStyle = '#17221D';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(chosen, cols >= 5 ? 22 : 24), tx + 11, ty + tileH * 0.78);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#234739';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.fillText(`${domPct}%`, tx + tileW - 9, ty + tileH * 0.6);
        ctx.textAlign = 'left';
      });
    };

    const drawConflictRows = (x: number, y: number, w: number, h: number, maxRows: number) => {
      drawWhiteCard(ctx, x, y, w, h);
      drawSectionHeader(ctx, tr('CONFLICTS & PERSONAL STANCES', 'CONFLITTI & POSIZIONI PERSONALI', 'KONFLIKTY I STANOWISKA'), x + 16, y + 22);
      const personalAndMod = [
        ...conflictResults.filter((c) => c.def.category === 'personal').slice(0, Math.ceil(maxRows / 2)),
        ...conflictResults.filter((c) => c.def.category === 'modern').slice(0, Math.floor(maxRows / 2)),
      ].slice(0, maxRows);

      const step = Math.min(34, (h - 42) / personalAndMod.length);
      personalAndMod.forEach((cr, i) => {
        const ry = y + 40 + i * step;
        const sideLabel =
          cr.side === 'neutral'
            ? tr('Neutral', 'Neutrale', 'Neutralne')
            : cr.side === 'A'
            ? pickText(locale, cr.def.side_a_en, cr.def.side_a_it)
            : pickText(locale, cr.def.side_b_en, cr.def.side_b_it);
        const sideColor =
          cr.side === 'neutral' ? '#6B7280' : cr.side === 'A' ? cr.def.side_a_color : cr.def.side_b_color;

        ctx.fillStyle = '#6B7280';
        ctx.font = `600 9px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc(pickText(locale, cr.def.title_en, cr.def.title_it), 28), x + 16, ry);
        ctx.fillStyle = sideColor;
        ctx.font = `700 10px ${SOFT_SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${trunc(sideLabel, 18)} · ${cr.pct}%`, x + w - 16, ry);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, x + 16, ry + 5, w - 32, 4.5, 2.25);
        ctx.fill();
        ctx.fillStyle = sideColor;
        const fillW = cr.side === 'neutral' ? 14 : Math.max(8, ((w - 32) * cr.pct) / 100);
        const fillX = cr.side === 'neutral' ? x + 16 + (w - 32) / 2 - 7 : x + 16;
        drawRoundedRect(ctx, fillX, ry + 5, fillW, 4.5, 2.25);
        ctx.fill();
      });
    };

    const renderHorizontal = (portraitMap: Map<string, HTMLImageElement>) => {
      if (cancelled) return;
      const W = 1600;
      const H = 1580;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = '#ECEEEB';
      drawRoundedRect(ctx, 0, 0, W, H, 18);
      ctx.fill();

      drawHeaderBanner(W, 152);

      const m = 32;
      const gap = 18;
      const colW = (W - m * 2 - gap * 2) / 3;
      const c1 = m;
      const c2 = m + colW + gap;
      const c3 = m + (colW + gap) * 2;
      const topY = 172;

      // COL 1
      drawWhiteCard(ctx, c1, topY, colW, 170);
      ctx.fillStyle = '#111827';
      ctx.font = `800 34px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, c1 + 18, topY + 46);
      ctx.fillStyle = '#6B7280';
      ctx.font = `700 9px ${SOFT_SANS}`;
      ctx.fillText(tr('MOST COMPATIBLE THINKER', 'PENSATORE PIÙ COMPATIBILE', 'NAJBLIŻSZY MYŚLICIEL'), c1 + 18, topY + 66);
      ctx.fillStyle = '#111827';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_name, 20), c1 + 18, topY + 96);
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 11.5px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_role, 32), c1 + 18, topY + 118);
      ctx.fillText(trunc(top.anchor.school_of_thought, 32), c1 + 18, topY + 136);
      drawPortraitCover(ctx, portraitMap.get(top.anchor.anchor_id) ?? null, c1 + colW - 186, topY + 8, 178, 154, 10);

      // 2×2 Quick Match
      const qy = topY + 182;
      const qw = (colW - 10) / 2;
      const qh = 58;
      const quickItems = [
        { id: topModernOverall?.item.id, lbl: tr('MODERN STATE (6 AXES)', 'STATO MODERNO (6 ASSI)', 'PAŃSTWO WSPÓŁCZ. (6 OSI)'), name: topModernOverall ? pickText(locale, topModernOverall.item.name_en, topModernOverall.item.name_it) : '—', pct: topModernOverall?.fitPct ?? 0, colors: topModernOverall?.item.flag_colors },
        { id: topHistOverall?.item.id, lbl: tr('HISTORICAL STATE (6 AXES)', 'STATO STORICO (6 ASSI)', 'PAŃSTWO HIST. (6 OSI)'), name: topHistOverall ? pickText(locale, topHistOverall.item.name_en, topHistOverall.item.name_it) : '—', pct: topHistOverall?.fitPct ?? 0, colors: topHistOverall?.item.flag_colors },
        { id: undefined, lbl: tr('GOVERNMENT', 'FORMA DI GOVERNO', 'FORMA RZĄDU'), name: topGov ? pickText(locale, topGov.government.name_en, topGov.government.name_it) : '—', pct: topGov?.fitPct ?? 0, colors: [bannerHex, '#F3F4F6'] },
        { id: topMovOverall?.item.id, lbl: tr('MOVEMENT (6 AXES)', 'MOVIMENTO (6 ASSI)', 'RUCH (6 OSI)'), name: topMovOverall ? pickText(locale, topMovOverall.item.name_en, topMovOverall.item.name_it) : '—', pct: topMovOverall?.fitPct ?? 0, colors: topMovOverall?.item.flag_colors },
      ];
      quickItems.forEach((qi, i) => {
        const qx = c1 + (i % 2) * (qw + 10);
        const qyy = qy + Math.floor(i / 2) * (qh + 10);
        drawWhiteCard(ctx, qx, qyy, qw, qh, 10);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(qi.lbl, qx + 12, qyy + 18);
        ctx.fillStyle = '#111827';
        ctx.font = `700 11px ${SOFT_SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(qi.pct)}%`, qx + qw - 12, qyy + 18);
        ctx.textAlign = 'left';
        drawMiniFlagCanvas(ctx, qi.id, qi.colors, qx + 12, qyy + 28, 28, 18);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(qi.name, 22), qx + 48, qyy + 42);
      });

      // Closest Thinkers (#2–#6, same 6-axis scale as Hero #1 — strictly descending!)
      const ldy = qy + 138;
      drawWhiteCard(ctx, c1, ldy, colW, 284);
      drawSectionHeader(ctx, tr('CLOSEST THINKERS (ALL 6 AXES)', 'ALTRI PENSATORI PIÙ AFFINI (6 ASSI)', 'NAJBLIŻSI MYŚLICIELE (6 OSI)'), c1 + 16, ldy + 22);
      rankedAnchors.slice(1, 6).forEach((m, i) => {
        const ry = ldy + 38 + i * 48;
        drawPortraitCover(ctx, portraitMap.get(m.anchor.anchor_id) ?? null, c1 + 16, ry, 36, 36, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(`#${i + 2} · ${m.anchor.school_of_thought.toUpperCase()}`, 34), c1 + 62, ry + 13);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(m.anchor.thinker_name, 28), c1 + 62, ry + 30);
        ctx.textAlign = 'right';
        ctx.font = `700 14px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(m.confidenceScore)}%`, c1 + colW - 18, ry + 24);
        ctx.textAlign = 'left';
        if (i < 4) {
          ctx.fillStyle = '#ECEEEB';
          ctx.fillRect(c1 + 16, ry + 42, colW - 32, 1);
        }
      });

      // Movements
      const movY = ldy + 296;
      drawWhiteCard(ctx, c1, movY, colW, 190);
      drawSectionHeader(ctx, tr('MOVEMENTS BY AREA', 'MOVIMENTI PER AREA', 'RUCHY WG OBSZARU'), c1 + 16, movY + 22);
      dimMovs.slice(0, 3).forEach((dm, i) => {
        const ry = movY + 40 + i * 48;
        drawMiniFlagCanvas(ctx, dm.item.id, dm.item.flag_colors, c1 + 16, ry + 4, 30, 20);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(roleTag(dm.role), c1 + 56, ry + 11);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 36), c1 + 56, ry + 28);
        ctx.textAlign = 'right';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(dm.fitPct)}%`, c1 + colW - 18, ry + 22);
        ctx.textAlign = 'left';
      });

      // Opposites
      const oppY = movY + 202;
      drawWhiteCard(ctx, c1, oppY, colW, 234);
      drawSectionHeader(ctx, tr('OPPOSITES', 'POLI OPPOSTI', 'PRZECIWIEŃSTWA'), c1 + 16, oppY + 22);
      if (opposites.anchor) {
        const oy = oppY + 44;
        drawPortraitCover(ctx, portraitMap.get(opposites.anchor.anchor.anchor_id) ?? null, c1 + 16, oy, 42, 42, 21);
        ctx.fillStyle = '#B91C1C';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(tr('FARTHEST IDEOLOGY', 'IDEOLOGIA PIÙ LONTANA', 'NAJDALSZA IDEOLOGIA'), c1 + 68, oy + 12);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(`${opposites.anchor.anchor.thinker_name} · ${opposites.anchor.anchor.label}`, 34), c1 + 68, oy + 30);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#B91C1C';
        ctx.font = `800 14px ${SOFT_SANS}`;
        ctx.fillText(`${opposites.anchorDivergencePct}%`, c1 + colW - 18, oy + 26);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#F3F4F6';
        drawRoundedRect(ctx, c1 + 16, oy + 52, colW - 32, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#DC2626';
        drawRoundedRect(ctx, c1 + 16, oy + 52, ((colW - 32) * opposites.anchorDivergencePct) / 100, 6, 3);
        ctx.fill();
      }
      if (opposites.system) {
        const sy = oppY + 132;
        drawMiniFlagCanvas(ctx, opposites.system.entry.id, opposites.system.entry.flag_colors, c1 + 16, sy + 6, 34, 22);
        ctx.fillStyle = '#B91C1C';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(tr('FARTHEST STATE', 'STATO PIÙ LONTANO', 'NAJDALSZE PAŃSTWO'), c1 + 60, sy + 12);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, opposites.system.entry.name_en, opposites.system.entry.name_it), 34), c1 + 60, sy + 30);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#B91C1C';
        ctx.font = `800 14px ${SOFT_SANS}`;
        ctx.fillText(`${opposites.systemDivergencePct}%`, c1 + colW - 18, sy + 24);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#F3F4F6';
        drawRoundedRect(ctx, c1 + 16, sy + 42, colW - 32, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#991B1B';
        drawRoundedRect(ctx, c1 + 16, sy + 42, ((colW - 32) * opposites.systemDivergencePct) / 100, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#6B7280';
        ctx.font = `500 10.5px ${SOFT_SANS}`;
        ctx.fillText(
          `${tr('Top divergence:', 'Maggior attrito:', 'Największa różnica:')} ${opposites.systemTopAxes.map((a) => `${axisName(a.axis)} Δ${Math.round(a.gap)}`).join(' · ')}`,
          c1 + 16,
          sy + 70
        );
      }

      // COL 2
      drawAxesGrid(c2, topY, colW, 356);

      // 8 Identity Emblems card (flush with Col 1 & Col 3)
      const hEmbY = topY + 368;
      drawWhiteCard(ctx, c2, hEmbY, colW, 248);
      drawSectionHeader(ctx, tr('8 IDENTITY EMBLEMS', '8 EMBLEMI IDENTITARI', '8 EMBLEMATÓW TOŻSAMOŚCI'), c2 + 16, hEmbY + 22);
      const hEmbSlotW = (colW - 32) / 4;
      identityEmblems.slice(0, 8).forEach((em, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const cx = c2 + 16 + col * hEmbSlotW + hEmbSlotW / 2;
        const cy = hEmbY + 78 + row * 98;
        drawEmblemCanvas(ctx, em, cx, cy, 24);
        ctx.fillStyle = '#111827';
        ctx.font = `700 9.5px ${SOFT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(trunc(emLabel(em), 16), cx, cy + 37);
        ctx.fillStyle = '#6B7280';
        ctx.font = `500 8px ${SOFT_SANS}`;
        ctx.fillText(trunc(emSlot(em), 16), cx, cy + 49);
        ctx.textAlign = 'left';
      });

      // Forms of Government Top 3
      const govY = hEmbY + 260;
      drawWhiteCard(ctx, c2, govY, colW, 152);
      drawSectionHeader(ctx, tr('FORMS OF GOVERNMENT', 'FORME DI GOVERNO', 'FORMY RZĄDU'), c2 + 16, govY + 20);
      rankedGovs.slice(0, 3).forEach((gm, i) => {
        const ry = govY + 35 + i * 37;
        ctx.fillStyle = i === 0 ? bannerHex : '#E5E7EB';
        drawRoundedRect(ctx, c2 + 16, ry, 22, 22, 6);
        ctx.fill();
        ctx.fillStyle = i === 0 ? '#FFFFFF' : '#374151';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}`, c2 + 27, ry + 15);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, gm.government.name_en, gm.government.name_it), 34), c2 + 46, ry + 12);
        ctx.fillStyle = '#6B7280';
        ctx.font = `500 9.5px ${SOFT_SANS}`;
        ctx.fillText(pickText(locale, gm.government.category_en, gm.government.category_it), c2 + 46, ry + 24);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(gm.fitPct)}%`, c2 + colW - 18, ry + 16);
        ctx.textAlign = 'left';
      });

      // Cabinet
      const cabY = govY + 164;
      drawWhiteCard(ctx, c2, cabY, colW, 260);
      drawSectionHeader(ctx, tr('IDEAL CABINET · 5 PORTFOLIOS', 'GOVERNO IDEALE · 5 MINISTERI', 'GABINET IDEALNY · 5 TEK'), c2 + 16, cabY + 22);
      cabinet.slice(0, 5).forEach((seat, i) => {
        const ry = cabY + 42 + i * 42;
        drawPortraitCover(ctx, portraitMap.get(seat.anchor.anchor_id) ?? null, c2 + 16, ry, 28, 28, 14);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, seat.title_en, seat.title_it, CABINET_SEAT_PL[seat.seat_id]).toUpperCase(), 24), c2 + 52, ry + 18);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(seat.anchor.thinker_name, 22), c2 + 232, ry + 18);
        ctx.textAlign = 'right';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(seat.confidenceScore)}%`, c2 + colW - 18, ry + 18);
        ctx.textAlign = 'left';
      });

      // COL 3
      drawWhiteCard(ctx, c3, topY, colW, 158);
      drawSectionHeader(ctx, tr('MODERN STATES BY AREA', 'STATI MODERNI PER AREA', 'PAŃSTWA WSPÓŁCZESNE WG OBSZARU'), c3 + 16, topY + 22);
      dimStates.modern.slice(0, 3).forEach((dm, i) => {
        const ry = topY + 36 + i * 39;
        drawMiniFlagCanvas(ctx, dm.item.id, dm.item.flag_colors, c3 + 16, ry + 4, 28, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(roleTag(dm.role), c3 + 54, ry + 10);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 28), c3 + 54, ry + 26);
        ctx.textAlign = 'right';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(dm.fitPct)}%`, c3 + colW - 18, ry + 19);
        ctx.textAlign = 'left';
      });

      const histY = topY + 170;
      drawWhiteCard(ctx, c3, histY, colW, 158);
      drawSectionHeader(ctx, tr('HISTORICAL STATES BY AREA', 'STATI STORICI PER AREA', 'PAŃSTWA HISTORYCZNE WG OBSZARU'), c3 + 16, histY + 22);
      dimStates.historical.slice(0, 3).forEach((dm, i) => {
        const ry = histY + 36 + i * 39;
        drawMiniFlagCanvas(ctx, dm.item.id, dm.item.flag_colors, c3 + 16, ry + 4, 28, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(roleTag(dm.role), c3 + 54, ry + 10);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 28), c3 + 54, ry + 26);
        ctx.textAlign = 'right';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(dm.fitPct)}%`, c3 + colW - 18, ry + 19);
        ctx.textAlign = 'left';
      });

      const compY = histY + 170;
      drawWhiteCard(ctx, c3, compY, colW, 340);
      drawSectionHeader(ctx, tr('POLITICAL COMPASS', 'COMPASSO POLITICO', 'KOMPAS POLITYCZNY'), c3 + 16, compY + 22);
      drawGradientCompass(ctx, c3 + 42, compY + 50, 220, compass, meanDoubt, locale);
      drawVerticalBarsAndPills(ctx, c3 + 332, compY + 50, colW, 220, positions, familyLabel, locale);

      // Conflicts preview on horizontal right bottom
      drawConflictRows(c3, compY + 352, colW, 180, 4);

      // Compact Policy Issues strip inside Col 3 bottom
      const issY = compY + 544;
      drawWhiteCard(ctx, c3, issY, colW, 168);
      drawSectionHeader(ctx, tr('8 POLICY ISSUES', '8 TEMI DI POLICY', '8 ZAGADNIEŃ POLITYCZNYCH'), c3 + 16, issY + 20);
      const iw = (colW - 44) / 2;
      issues.slice(0, 8).forEach((is, i) => {
        const col = i < 4 ? 0 : 1;
        const row = i % 4;
        const ix = c3 + 16 + col * (iw + 12);
        const iy = issY + 38 + row * 31;
        ctx.fillStyle = is.def.color;
        ctx.beginPath();
        ctx.arc(ix + 7, iy + 2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.font = `700 10px ${SOFT_SANS}`;
        const plIs = POLICY_ISSUE_PL[is.def.id];
        const stance = is.dominantPositive
          ? pickText(locale, is.def.pos_stance_en, is.def.pos_stance_it, plIs?.pos)
          : pickText(locale, is.def.neg_stance_en, is.def.neg_stance_it, plIs?.neg);
        ctx.fillText(trunc(stance, 18), ix + 18, iy + 5);
        ctx.textAlign = 'right';
        ctx.font = `700 10px ${SOFT_SANS}`;
        ctx.fillText(`${is.dominantPct}%`, ix + iw, iy + 5);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, ix + 18, iy + 10, iw - 18, 4, 2);
        ctx.fill();
        ctx.fillStyle = is.def.color;
        drawRoundedRect(ctx, ix + 18, iy + 10, Math.max(4, ((iw - 18) * is.dominantPct) / 100), 4, 2);
        ctx.fill();
      });

      // Full-width bottom band with all 30 Core Values (5 × 6 grid)
      drawValueTiles(m, 1236, W - m * 2, 298, 5, CORE_VALUES.length);

      ctx.fillStyle = '#4B5563';
      ctx.font = `700 13px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('lexp-hub.github.io/openaxes ↗', 36, H - 18);
      ctx.textAlign = 'center';
      ctx.font = `600 11px ${SOFT_SANS}`;
      ctx.fillText(scaleNote, W / 2, H - 18);
      ctx.textAlign = 'right';
      ctx.font = `600 11px ${SOFT_SANS}`;
      ctx.fillText('OpenAxes', W - 36, H - 18);

      setReady(true);
    };


    const renderVertical = (portraitMap: Map<string, HTMLImageElement>) => {
      if (cancelled) return;
      const W = 1080;
      const H = 2200;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = '#ECEEEB';
      drawRoundedRect(ctx, 0, 0, W, H, 20);
      ctx.fill();

      drawHeaderBanner(W, 156);

      const m = 32;
      const gap = 16;
      const fullW = W - m * 2; // 1016
      const lw = 516;
      const rw = fullW - lw - gap; // 484
      const rx = m + lw + gap;

      // ROW 1: Hero Thinker + 2×2 Quick Match (y=176..356)
      const r1y = 176;
      drawWhiteCard(ctx, m, r1y, lw, 176);
      ctx.fillStyle = '#111827';
      ctx.font = `800 36px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, m + 20, r1y + 48);
      ctx.fillStyle = '#6B7280';
      ctx.font = `700 9px ${SOFT_SANS}`;
      ctx.fillText(tr('MOST COMPATIBLE THINKER', 'PENSATORE PIÙ COMPATIBILE', 'NAJBLIŻSZY MYŚLICIEL'), m + 20, r1y + 68);
      ctx.fillStyle = '#111827';
      ctx.font = `700 24px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_name, 19), m + 20, r1y + 100);
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 12px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_role, 30), m + 20, r1y + 124);
      ctx.fillText(trunc(top.anchor.school_of_thought, 30), m + 20, r1y + 144);
      drawPortraitCover(ctx, portraitMap.get(top.anchor.anchor_id) ?? null, m + lw - 188, r1y + 10, 178, 156, 10);

      const qw = (rw - 10) / 2;
      const qh = 83;
      const quickItems = [
        { id: topModernOverall?.item.id, lbl: tr('MODERN STATE (6 AXES)', 'STATO MODERNO (6 ASSI)', 'PAŃSTWO WSPÓŁCZ. (6 OSI)'), name: topModernOverall ? pickText(locale, topModernOverall.item.name_en, topModernOverall.item.name_it) : '—', pct: topModernOverall?.fitPct ?? 0, colors: topModernOverall?.item.flag_colors },
        { id: topHistOverall?.item.id, lbl: tr('HISTORICAL STATE (6 AXES)', 'STATO STORICO (6 ASSI)', 'PAŃSTWO HIST. (6 OSI)'), name: topHistOverall ? pickText(locale, topHistOverall.item.name_en, topHistOverall.item.name_it) : '—', pct: topHistOverall?.fitPct ?? 0, colors: topHistOverall?.item.flag_colors },
        { id: undefined, lbl: tr('GOVERNMENT', 'GOVERNO IDEALE', 'FORMA RZĄDU'), name: topGov ? pickText(locale, topGov.government.name_en, topGov.government.name_it) : '—', pct: topGov?.fitPct ?? 0, colors: [bannerHex, '#E5E7EB'] },
        { id: topMovOverall?.item.id, lbl: tr('MOVEMENT (6 AXES)', 'MOVIMENTO (6 ASSI)', 'RUCH (6 OSI)'), name: topMovOverall ? pickText(locale, topMovOverall.item.name_en, topMovOverall.item.name_it) : '—', pct: topMovOverall?.fitPct ?? 0, colors: topMovOverall?.item.flag_colors },
      ];
      quickItems.forEach((qi, i) => {
        const qx = rx + (i % 2) * (qw + 10);
        const qy = r1y + Math.floor(i / 2) * (qh + 10);
        drawWhiteCard(ctx, qx, qy, qw, qh, 10);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(qi.lbl, qx + 12, qy + 20);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(qi.pct)}%`, qx + qw - 12, qy + 20);
        ctx.textAlign = 'left';
        drawMiniFlagCanvas(ctx, qi.id, qi.colors, qx + 12, qy + 38, 30, 20);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(qi.name, 20), qx + 50, qy + 52);
      });

      // ROW 2: 18 OpenAxes + Political Compass (y=368..728)
      const r2y = 368;
      drawAxesGrid(m, r2y, lw, 356);
      drawWhiteCard(ctx, rx, r2y, rw, 356);
      drawSectionHeader(ctx, tr('POLITICAL COMPASS', 'COMPASSO POLITICO', 'KOMPAS POLITYCZNY'), rx + 16, r2y + 22);
      drawGradientCompass(ctx, rx + 36, r2y + 52, 224, compass, meanDoubt, locale);
      drawVerticalBarsAndPills(ctx, rx + 324, r2y + 52, rw, 224, positions, familyLabel, locale);

      // ROW 3: All 30 Core Values full-width 3×10 grid (y=740..1196)
      drawValueTiles(m, 740, fullW, 456, 3, CORE_VALUES.length);

      // ROW 4: Closest Thinkers #2–#6 (left) + Modern & Historical States (right) (y=1212..1522)
      const r4y = 1212;
      drawWhiteCard(ctx, m, r4y, lw, 310);
      drawSectionHeader(ctx, tr('CLOSEST THINKERS (ALL 6 AXES)', 'ALTRI PENSATORI PIÙ AFFINI (6 ASSI)', 'NAJBLIŻSI MYŚLICIELE (6 OSI)'), m + 16, r4y + 22);
      rankedAnchors.slice(1, 6).forEach((an, i) => {
        const ry = r4y + 42 + i * 52;
        drawPortraitCover(ctx, portraitMap.get(an.anchor.anchor_id) ?? null, m + 16, ry, 40, 40, 20);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 9px ${SOFT_SANS}`;
        ctx.fillText(trunc(`#${i + 2} · ${an.anchor.school_of_thought.toUpperCase()}`, 38), m + 66, ry + 14);
        ctx.fillStyle = '#111827';
        ctx.font = `700 14.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(an.anchor.thinker_name, 30), m + 66, ry + 32);
        ctx.textAlign = 'right';
        ctx.font = `700 15px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(an.confidenceScore)}%`, m + lw - 18, ry + 26);
        ctx.textAlign = 'left';
      });

      drawWhiteCard(ctx, rx, r4y, rw, 150);
      drawSectionHeader(ctx, tr('MODERN STATES BY AREA', 'STATI MODERNI PER AREA', 'PAŃSTWA WSPÓŁCZESNE WG OBSZARU'), rx + 16, r4y + 20);
      dimStates.modern.slice(0, 3).forEach((dm, i) => {
        const ry = r4y + 34 + i * 37;
        drawMiniFlagCanvas(ctx, dm.item.id, dm.item.flag_colors, rx + 16, ry + 3, 28, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(roleTag(dm.role), rx + 54, ry + 9);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 28), rx + 54, ry + 24);
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(dm.fitPct)}%`, rx + rw - 16, ry + 18);
        ctx.textAlign = 'left';
      });

      drawWhiteCard(ctx, rx, r4y + 160, rw, 150);
      drawSectionHeader(ctx, tr('HISTORICAL STATES BY AREA', 'STATI STORICI PER AREA', 'PAŃSTWA HISTORYCZNE WG OBSZARU'), rx + 16, r4y + 180);
      dimStates.historical.slice(0, 3).forEach((dm, i) => {
        const ry = r4y + 194 + i * 37;
        drawMiniFlagCanvas(ctx, dm.item.id, dm.item.flag_colors, rx + 16, ry + 3, 28, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(roleTag(dm.role), rx + 54, ry + 9);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 28), rx + 54, ry + 24);
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(dm.fitPct)}%`, rx + rw - 16, ry + 18);
        ctx.textAlign = 'left';
      });

      // ROW 5: Forms of Gov + Cabinet (left) | Movements + Opposites (right) (y=1538..1826)
      const r5y = 1538;
      drawWhiteCard(ctx, m, r5y, lw, 288);
      drawSectionHeader(ctx, tr('GOVERNMENT & IDEAL CABINET', 'GOVERNO & GABINETTO IDEALE', 'RZĄD I GABINET IDEALNY'), m + 16, r5y + 22);
      if (topGov) {
        ctx.fillStyle = bannerHex;
        drawRoundedRect(ctx, m + 16, r5y + 36, lw - 32, 54, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 15px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, topGov.government.name_en, topGov.government.name_it), 34), m + 30, r5y + 62);
        ctx.font = `500 11px ${SOFT_SANS}`;
        ctx.fillText(pickText(locale, topGov.government.category_en, topGov.government.category_it), m + 30, r5y + 80);
        ctx.textAlign = 'right';
        ctx.font = `800 18px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(topGov.fitPct)}%`, m + lw - 30, r5y + 68);
        ctx.textAlign = 'left';
      }
      cabinet.slice(0, 5).forEach((seat, i) => {
        const ry = r5y + 104 + i * 35;
        drawPortraitCover(ctx, portraitMap.get(seat.anchor.anchor_id) ?? null, m + 16, ry, 26, 26, 13);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, seat.title_en, seat.title_it, CABINET_SEAT_PL[seat.seat_id]).toUpperCase(), 24), m + 50, ry + 16);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(seat.anchor.thinker_name, 22), m + 236, ry + 16);
        ctx.textAlign = 'right';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(seat.confidenceScore)}%`, m + lw - 18, ry + 16);
        ctx.textAlign = 'left';
      });

      drawWhiteCard(ctx, rx, r5y, rw, 150);
      drawSectionHeader(ctx, tr('MOVEMENTS BY AREA', 'MOVIMENTI PER AREA', 'RUCHY WG OBSZARU'), rx + 16, r5y + 20);
      dimMovs.slice(0, 3).forEach((dm, i) => {
        const ry = r5y + 34 + i * 37;
        drawMiniFlagCanvas(ctx, dm.item.id, dm.item.flag_colors, rx + 16, ry + 3, 28, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(roleTag(dm.role), rx + 54, ry + 9);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, dm.item.name_en, dm.item.name_it), 34), rx + 54, ry + 24);
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(dm.fitPct)}%`, rx + rw - 16, ry + 18);
        ctx.textAlign = 'left';
      });

      drawWhiteCard(ctx, rx, r5y + 160, rw, 128);
      drawSectionHeader(ctx, tr('OPPOSITES', 'POLI OPPOSTI', 'PRZECIWIEŃSTWA'), rx + 16, r5y + 180);
      if (opposites.anchor) {
        drawPortraitCover(ctx, portraitMap.get(opposites.anchor.anchor.anchor_id) ?? null, rx + 16, r5y + 194, 34, 34, 17);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(opposites.anchor.anchor.thinker_name, 26), rx + 58, r5y + 216);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#B91C1C';
        ctx.font = `800 13px ${SOFT_SANS}`;
        ctx.fillText(`${opposites.anchorDivergencePct}%`, rx + rw - 16, r5y + 216);
        ctx.textAlign = 'left';
      }
      if (opposites.system) {
        drawMiniFlagCanvas(ctx, opposites.system.entry.id, opposites.system.entry.flag_colors, rx + 16, r5y + 242, 28, 18);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(pickText(locale, opposites.system.entry.name_en, opposites.system.entry.name_it), 28), rx + 54, r5y + 256);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#B91C1C';
        ctx.font = `800 13px ${SOFT_SANS}`;
        ctx.fillText(`${opposites.systemDivergencePct}%`, rx + rw - 16, r5y + 256);
        ctx.textAlign = 'left';
      }

      // ROW 6: 8 Policy Issues (left) + 7 Conflicts (right) (y=1842..2142)
      const r6y = 1842;
      drawWhiteCard(ctx, m, r6y, lw, 300);
      drawSectionHeader(ctx, tr('8 POLICY ISSUES', '8 TEMI DI POLICY', '8 ZAGADNIEŃ POLITYCZNYCH'), m + 16, r6y + 22);
      const iw = (lw - 44) / 2;
      issues.slice(0, 8).forEach((is, i) => {
        const col = i < 4 ? 0 : 1;
        const row = i % 4;
        const ix = m + 16 + col * (iw + 12);
        const iy = r6y + 46 + row * 62;
        ctx.fillStyle = is.def.color;
        ctx.beginPath();
        ctx.arc(ix + 10, iy + 8, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 9px ${SOFT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}`, ix + 10, iy + 11.5);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6B7280';
        ctx.font = `600 8.5px ${SOFT_SANS}`;
        const plIs = POLICY_ISSUE_PL[is.def.id];
        ctx.fillText(trunc(pickText(locale, is.def.topic_en, is.def.topic_it, plIs?.topic), 23), ix + 24, iy + 3);
        ctx.fillStyle = '#111827';
        ctx.font = `700 11px ${SOFT_SANS}`;
        const stance = is.dominantPositive
          ? pickText(locale, is.def.pos_stance_en, is.def.pos_stance_it, plIs?.pos)
          : pickText(locale, is.def.neg_stance_en, is.def.neg_stance_it, plIs?.neg);
        ctx.fillText(trunc(stance, 18), ix + 24, iy + 17);
        ctx.textAlign = 'right';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.fillText(`${is.dominantPct}%`, ix + iw, iy + 17);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, ix + 24, iy + 25, iw - 24, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = is.def.color;
        drawRoundedRect(ctx, ix + 24, iy + 25, Math.max(4, ((iw - 24) * is.dominantPct) / 100), 5, 2.5);
        ctx.fill();
      });

      drawConflictRows(rx, r6y, rw, 300, 7);

      // Footer
      ctx.fillStyle = '#4B5563';
      ctx.font = `700 13px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('lexp-hub.github.io/openaxes ↗', 36, H - 20);
      ctx.textAlign = 'center';
      ctx.font = `600 10.5px ${SOFT_SANS}`;
      ctx.fillText(scaleNote, W / 2, H - 20);
      ctx.textAlign = 'right';
      ctx.font = `600 11px ${SOFT_SANS}`;
      ctx.fillText('OpenAxes', W - 36, H - 20);

      setReady(true);
    };

    const drawCompactLeafMark = (x: number, y: number, size: number) => {
      ctx.save();
      ctx.translate(x, y);
      const s = size / 32;
      ctx.scale(s, s);
      // Leaf silhouette
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(5.5, 26.5);
      ctx.bezierCurveTo(5.5, 13.2, 13.8, 4.8, 27, 4);
      ctx.bezierCurveTo(26.2, 17.2, 17.8, 26.5, 5.5, 26.5);
      ctx.closePath();
      ctx.fill();
      // Cutout central vein in dark header color
      ctx.strokeStyle = '#3D444D';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7.5, 24.5);
      ctx.lineTo(21, 11);
      ctx.moveTo(13.8, 18.2);
      ctx.lineTo(13.5, 13.5);
      ctx.moveTo(13.8, 18.2);
      ctx.lineTo(18.5, 18.5);
      ctx.stroke();
      // White stem
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4.2, 27.8);
      ctx.lineTo(7.2, 24.8);
      ctx.stroke();
      ctx.restore();
    };

    const drawMicroAxisGlyph = (cx: number, cy: number, icon: EverydayAxisIcon) => {
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      switch (icon) {
        case 'federal': // Pillars / Federal
          ctx.moveTo(cx - 5, cy - 2);
          ctx.lineTo(cx, cy - 5.5);
          ctx.lineTo(cx + 5, cy - 2);
          ctx.moveTo(cx - 3, cy - 1);
          ctx.lineTo(cx - 3, cy + 4);
          ctx.moveTo(cx + 3, cy - 1);
          ctx.lineTo(cx + 3, cy + 4);
          ctx.moveTo(cx - 5.5, cy + 5);
          ctx.lineTo(cx + 5.5, cy + 5);
          ctx.stroke();
          break;
        case 'democracy': // Ballot check
          ctx.rect(cx - 4.5, cy - 3.5, 9, 8);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - 2.2, cy + 0.5);
          ctx.lineTo(cx - 0.3, cy + 2.5);
          ctx.lineTo(cx + 2.8, cy - 1.2);
          ctx.stroke();
          break;
        case 'liberty': // Torch / Liberty flame
          ctx.moveTo(cx, cy - 5);
          ctx.lineTo(cx + 3, cy + 0.5);
          ctx.lineTo(cx, cy + 2);
          ctx.lineTo(cx - 3, cy + 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx, cy + 2);
          ctx.lineTo(cx, cy + 5.5);
          ctx.stroke();
          break;
        case 'culture': // Two people
          ctx.arc(cx - 2, cy - 2.2, 2, 0, Math.PI * 2);
          ctx.arc(cx + 2.4, cy - 1.8, 1.7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx - 2, cy + 5, 3.8, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          break;
        case 'peace': // Peace circle
          ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
          ctx.moveTo(cx, cy - 4.8);
          ctx.lineTo(cx, cy + 4.8);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - 3.4, cy + 3.4);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + 3.4, cy + 3.4);
          ctx.stroke();
          break;
        case 'private': // Coin
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, cy - 2.6);
          ctx.lineTo(cx, cy + 2.6);
          ctx.stroke();
          break;
        case 'market': // Rising chart
          ctx.moveTo(cx - 5, cy + 4);
          ctx.lineTo(cx - 1.5, cy + 0.5);
          ctx.lineTo(cx + 1.2, cy + 2.2);
          ctx.lineTo(cx + 5, cy - 3.5);
          ctx.stroke();
          break;
        case 'global': // Globe
          ctx.arc(cx, cy, 4.6, 0, Math.PI * 2);
          ctx.moveTo(cx - 4.6, cy);
          ctx.lineTo(cx + 4.6, cy);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cx, cy, 2.2, 4.6, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case 'secular': // Sun / rays
          ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx, cy - 5.2); ctx.lineTo(cx, cy - 3.6);
          ctx.moveTo(cx, cy + 3.6); ctx.lineTo(cx, cy + 5.2);
          ctx.moveTo(cx - 5.2, cy); ctx.lineTo(cx - 3.6, cy);
          ctx.moveTo(cx + 3.6, cy); ctx.lineTo(cx + 5.2, cy);
          ctx.stroke();
          break;
        case 'progress': // Bolt / forward arrow
          ctx.moveTo(cx + 1, cy - 5.5);
          ctx.lineTo(cx - 3.5, cy + 0.5);
          ctx.lineTo(cx + 0.5, cy + 0.5);
          ctx.lineTo(cx - 1, cy + 5.5);
          ctx.lineTo(cx + 3.5, cy - 0.5);
          ctx.lineTo(cx - 0.5, cy - 0.5);
          ctx.closePath();
          ctx.fill();
          break;
        case 'ecology': // Leaf
          ctx.moveTo(cx - 4.5, cy + 4.5);
          ctx.quadraticCurveTo(cx - 4.5, cy - 4.5, cx + 4.5, cy - 4.5);
          ctx.quadraticCurveTo(cx + 4.5, cy + 4.5, cx - 4.5, cy + 4.5);
          ctx.stroke();
          break;
        case 'tech': // Chip
          ctx.rect(cx - 3, cy - 3, 6, 6);
          ctx.moveTo(cx - 5, cy - 1.2); ctx.lineTo(cx - 3, cy - 1.2);
          ctx.moveTo(cx - 5, cy + 1.2); ctx.lineTo(cx - 3, cy + 1.2);
          ctx.moveTo(cx + 3, cy - 1.2); ctx.lineTo(cx + 5, cy - 1.2);
          ctx.moveTo(cx + 3, cy + 1.2); ctx.lineTo(cx + 5, cy + 1.2);
          ctx.stroke();
          break;
      }
      ctx.restore();
    };

    const drawCompactPanel = (x: number, y: number, w: number, h: number, r = 14) => {
      ctx.fillStyle = '#171F1C';
      drawRoundedRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,234,229,0.09)';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, x, y, w, h, r);
      ctx.stroke();
    };

    const renderCompact = (portraitMap: Map<string, HTMLImageElement>) => {
      if (cancelled) return;
      const W = 900;
      const hasAxes = exportOptions.showAxes;
      const hasEmblems = exportOptions.showEmblems;
      const hasValues = exportOptions.showValues;
      const hasThinkers = exportOptions.showThinkersStates;
      const hasCompass = exportOptions.showCompass;
      const hasLower = hasThinkers || hasCompass;
      const activeArchive = exportOptions.showArchiveTests ? archiveResults.slice(0, 4) : [];
      const hasArchive = activeArchive.length > 0;
      const hasQr = exportOptions.showQr;

      // Dynamic tight height so zero dead gaps appear when toggling sections
      const midY = 178;
      const midH = hasAxes ? 512 : 340;
      const embGap = 16;
      const embH = 148;
      const lowerGap = 16;
      const lowerH = hasThinkers && hasCompass ? 356 : hasCompass ? 344 : 228;
      const valGap = 16;
      const valH = 384;
      const archGap = 16;
      const archRows = Math.ceil(activeArchive.length / 2);
      const archH = hasArchive ? 48 + archRows * 68 : 0;
      const footerH = hasQr ? 114 : 74;

      let cursor = midY + midH;
      const embY = hasEmblems ? cursor + embGap : cursor;
      if (hasEmblems) cursor = embY + embH;
      const lowY = hasLower ? cursor + lowerGap : cursor;
      if (hasLower) cursor = lowY + lowerH;
      const valY = hasValues ? cursor + valGap : cursor;
      if (hasValues) cursor = valY + valH;
      const archY = hasArchive ? cursor + archGap : cursor;
      if (hasArchive) cursor = archY + archH;
      const footerY = cursor + 14;
      const H = footerY + footerH;

      canvas.width = W;
      canvas.height = H;

      // Calm botanical dark outer card
      ctx.fillStyle = '#101513';
      drawRoundedRect(ctx, 0, 0, W, H, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,234,229,0.12)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 1, 1, W - 2, H - 2, 20);
      ctx.stroke();

      // Compact Header
      drawCompactLeafMark(44, 28, 25);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 21px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 78, 48);

      ctx.fillStyle = '#8EB3A0';
      ctx.font = `700 12px ${SOFT_SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(tr('MY RESULT', 'IL MIO RISULTATO', 'MÓJ WYNIK'), W - 44, 46);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(232,236,230,0.12)';
      ctx.fillRect(44, 66, W - 88, 1);

      ctx.fillStyle = '#8EB3A0';
      ctx.font = `700 12.5px ${SOFT_SANS}`;
      ctx.fillText(familyLabel.toUpperCase(), 44, 96);

      const titleStr = trunc(headlineOverride || top.anchor.label, 34);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${titleStr.length > 26 ? 33 : 38}px ${SOFT_SANS}`;
      ctx.fillText(titleStr, 44, 140);

      // Middle Section: Hero Card + Optional 12 Everyday Axes (tight balanced rhythm)
      const leftW = hasAxes ? 314 : W - 88;
      drawCompactPanel(44, midY, leftW, midH, 20);
      if (hasAxes) {
        const portH = 312;
        ctx.save();
        drawRoundedRect(ctx, 44, midY, leftW, portH, 20);
        ctx.clip();
        const heroImg = portraitMap.get(top.anchor.anchor_id) ?? null;
        drawPortraitCover(ctx, heroImg, 44, midY, leftW, portH, 0);
        const fadeGrad = ctx.createLinearGradient(0, midY + portH - 110, 0, midY + portH);
        fadeGrad.addColorStop(0, 'rgba(36,53,45,0)');
        fadeGrad.addColorStop(1, 'rgba(36,53,45,1)');
        ctx.fillStyle = fadeGrad;
        ctx.fillRect(44, midY + portH - 110, leftW, 110);
        ctx.restore();

        ctx.fillStyle = '#8EB3A0';
        ctx.font = `800 46px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(top.confidenceScore)}%`, 64, midY + portH + 38);

        ctx.fillStyle = '#98A89E';
        ctx.font = `700 11px ${SOFT_SANS}`;
        ctx.fillText(tr('MOST COMPATIBLE', 'PIÙ COMPATIBILE', 'NAJBLIŻSZY'), 64, midY + portH + 60);

        const nameParts = top.anchor.thinker_name.split(' ');
        let line1 = '';
        let line2 = '';
        for (const word of nameParts) {
          if ((line1 + ' ' + word).trim().length <= 16) line1 = (line1 + ' ' + word).trim();
          else line2 = (line2 + ' ' + word).trim();
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 24px ${SOFT_SANS}`;
        ctx.fillText(line1, 64, midY + portH + 92);
        if (line2) ctx.fillText(trunc(line2, 18), 64, midY + portH + 118);

        ctx.fillStyle = '#98A89E';
        ctx.font = `500 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(top.anchor.thinker_role, 34), 64, midY + portH + (line2 ? 144 : 118));
        ctx.fillText(
          `${Math.round(coherence)}% ${tr('coherence', 'coerenza', 'spójności')} · ${modeLabel}`,
          64,
          midY + portH + (line2 ? 164 : 138)
        );

        // Right Card: 12 Everyday Axes — tight, balanced spacing
        const rightX = 44 + leftW + 16;
        const rightW = W - rightX - 44;
        drawCompactPanel(rightX, midY, rightW, midH, 20);
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 11.5px ${SOFT_SANS}`;
        ctx.fillText(tr('YOUR 12 AXES', 'I TUOI 12 ASSI', 'TWOJE 12 OSI'), rightX + 20, midY + 29);

        const compact12 = everyday12.map((ea) => ({
          label: eaDomLabel(ea),
          pct: ea.pct,
          color: ea.color,
          icon: ea.icon,
        }));

        compact12.forEach((ax, i) => {
          const ry = midY + 46 + i * 38;
          const bx = rightX + 20;
          ctx.fillStyle = ax.color;
          drawRoundedRect(ctx, bx, ry, 24, 24, 6);
          ctx.fill();
          drawMicroAxisGlyph(bx + 12, ry + 12, ax.icon);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 13.5px ${SOFT_SANS}`;
          ctx.textAlign = 'left';
          ctx.fillText(trunc(ax.label, 19), bx + 34, ry + 17);

          const barX = rightX + 228;
          const barW = 192;
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          drawRoundedRect(ctx, barX, ry + 7.5, barW, 9, 4.5);
          ctx.fill();
          ctx.fillStyle = ax.color;
          drawRoundedRect(ctx, barX, ry + 7.5, Math.max(10, (barW * ax.pct) / 100), 9, 4.5);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 13.5px ${SOFT_SANS}`;
          ctx.textAlign = 'right';
          ctx.fillText(`${ax.pct}%`, rightX + rightW - 20, ry + 17);
          ctx.textAlign = 'left';
        });
      } else {
        // Expanded horizontal hero card when 12 Axes is toggled OFF
        const heroImg = portraitMap.get(top.anchor.anchor_id) ?? null;
        drawPortraitCover(ctx, heroImg, 64, midY + 24, 250, midH - 48, 18);
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `800 68px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(top.confidenceScore)}%`, 346, midY + 112);
        ctx.fillStyle = '#98A89E';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(tr('MOST COMPATIBLE THINKER', 'PENSATORE PIÙ COMPATIBILE', 'NAJBLIŻSZY MYŚLICIEL'), 346, midY + 144);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 36px ${SOFT_SANS}`;
        ctx.fillText(trunc(top.anchor.thinker_name, 22), 346, midY + 194);
        ctx.fillStyle = '#CFD7D1';
        ctx.font = `500 16px ${SOFT_SANS}`;
        ctx.fillText(trunc(top.anchor.thinker_role, 42), 346, midY + 226);
        ctx.fillText(`${Math.round(coherence)}% ${tr('coherence', 'coerenza', 'spójności')} · ${modeLabel}`, 346, midY + 258);
      }

      // 8 Identity Emblems Strip (includes exact 2-color Yin-Yang Taijitu!)
      if (hasEmblems) {
        drawCompactPanel(44, embY, W - 88, embH, 20);
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 11.5px ${SOFT_SANS}`;
        ctx.fillText(tr('YOUR 8 IDENTITY EMBLEMS', 'I TUOI 8 EMBLEMI IDENTITARI', 'TWOJE 8 EMBLEMATÓW TOŻSAMOŚCI'), 64, embY + 28);

        const slotW = (W - 88 - 32) / 8;
        identityEmblems.slice(0, 8).forEach((em, i) => {
          const cx = 60 + i * slotW + slotW / 2;
          const cy = embY + 72;
          drawEmblemCanvas(ctx, em, cx, cy, 27);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 10.5px ${SOFT_SANS}`;
          ctx.textAlign = 'center';
          ctx.fillText(trunc(emLabel(em), 13), cx, embY + 116);
          ctx.fillStyle = '#98A89E';
          ctx.font = `500 9px ${SOFT_SANS}`;
          ctx.fillText(trunc(emSlot(em), 13), cx, embY + 131);
          ctx.textAlign = 'left';
        });
      }

      // Lower Section: Thinkers/Countries + Compass (adapts cleanly to toggles!)
      if (hasLower) {
        const lowLeftW = hasCompass ? 422 : W - 88;
        if (hasThinkers && hasCompass) {
          // Left Top: Thinkers
          drawCompactPanel(44, lowY, lowLeftW, 170, 20);
          ctx.fillStyle = '#8EB3A0';
          ctx.font = `700 11.5px ${SOFT_SANS}`;
          ctx.fillText(tr('THINKERS', 'PERSONALITÀ', 'MYŚLICIELE'), 64, lowY + 29);

          rankedAnchors.slice(1, 4).forEach((m, i) => {
            const ry = lowY + 46 + i * 39;
            drawPortraitCover(ctx, portraitMap.get(m.anchor.anchor_id) ?? null, 64, ry, 32, 32, 16);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 14px ${SOFT_SANS}`;
            ctx.fillText(trunc(m.anchor.thinker_name, 26), 108, ry + 21);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#8EB3A0';
            ctx.fillText(`${Math.round(m.confidenceScore)}%`, 44 + lowLeftW - 20, ry + 21);
            ctx.textAlign = 'left';
          });

          // Left Bottom: Countries
          const countriesY = lowY + 184;
          drawCompactPanel(44, countriesY, lowLeftW, 172, 20);
          ctx.fillStyle = '#8EB3A0';
          ctx.font = `700 11.5px ${SOFT_SANS}`;
          ctx.fillText(tr('CLOSEST COUNTRIES', 'PAESI PIÙ AFFINI', 'NAJBLIŻSZE KRAJE'), 64, countriesY + 29);

          top3ModernCountries.forEach((entry, i) => {
            const ry = countriesY + 49 + i * 39;
            drawMiniFlagCanvas(ctx, entry.item.id, entry.item.flag_colors, 64, ry + 2, 34, 22);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 14px ${SOFT_SANS}`;
            ctx.fillText(trunc(pickText(locale, entry.item.name_en, entry.item.name_it), 24), 110, ry + 18);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#8EB3A0';
            ctx.fillText(`${Math.round(entry.fitPct)}%`, 44 + lowLeftW - 20, ry + 18);
            ctx.textAlign = 'left';
          });
        } else if (hasThinkers) {
          drawCompactPanel(44, lowY, W - 88, lowerH, 20);
          ctx.fillStyle = '#8EB3A0';
          ctx.font = `700 12px ${SOFT_SANS}`;
          ctx.fillText(tr('CLOSEST THINKERS & COUNTRIES', 'PENSATORI E PAESI PIÙ AFFINI', 'NAJBLIŻSI MYŚLICIELE I KRAJE'), 64, lowY + 32);
          rankedAnchors.slice(1, 4).forEach((m, i) => {
            const ry = lowY + 58 + i * 52;
            drawPortraitCover(ctx, portraitMap.get(m.anchor.anchor_id) ?? null, 64, ry, 40, 40, 20);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 15.5px ${SOFT_SANS}`;
            ctx.fillText(trunc(m.anchor.thinker_name, 26), 118, ry + 26);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#8EB3A0';
            ctx.fillText(`${Math.round(m.confidenceScore)}%`, 430, ry + 26);
            ctx.textAlign = 'left';
          });
          top3ModernCountries.forEach((entry, i) => {
            const ry = lowY + 66 + i * 52;
            drawMiniFlagCanvas(ctx, entry.item.id, entry.item.flag_colors, 470, ry, 38, 25);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 15.5px ${SOFT_SANS}`;
            ctx.fillText(trunc(pickText(locale, entry.item.name_en, entry.item.name_it), 22), 522, ry + 18);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#8EB3A0';
            ctx.fillText(`${Math.round(entry.fitPct)}%`, W - 64, ry + 18);
            ctx.textAlign = 'left';
          });
        }

        if (hasCompass) {
          const lowRightX = hasThinkers ? 44 + lowLeftW + 16 : 44;
          const lowRightW = W - lowRightX - 44;
          drawCompactPanel(lowRightX, lowY, lowRightW, lowerH, 20);
          ctx.fillStyle = '#8EB3A0';
          ctx.font = `700 11.5px ${SOFT_SANS}`;
          ctx.fillText(tr('POLITICAL COMPASS', 'BUSSOLA POLITICA', 'KOMPAS POLITYCZNY'), lowRightX + 22, lowY + 29);

          const cs = hasThinkers ? 242 : 232;
          const cx0 = lowRightX + Math.round((lowRightW - cs) / 2);
          const cy0 = lowY + 66;
          const steps = 16;
          const cw = cs / steps;
          const tl: [number, number, number] = [235, 92, 118];
          const trRgb: [number, number, number] = [88, 152, 235];
          const bl: [number, number, number] = [104, 206, 134];
          const br: [number, number, number] = [245, 208, 92];

          ctx.save();
          drawRoundedRect(ctx, cx0, cy0, cs, cs, 10);
          ctx.clip();
          for (let iy = 0; iy < steps; iy++) {
            const ty = iy / (steps - 1);
            for (let ix = 0; ix < steps; ix++) {
              const tx = ix / (steps - 1);
              const rr = Math.round((1 - tx) * (1 - ty) * tl[0] + tx * (1 - ty) * trRgb[0] + (1 - tx) * ty * bl[0] + tx * ty * br[0]);
              const gg = Math.round((1 - tx) * (1 - ty) * tl[1] + tx * (1 - ty) * trRgb[1] + (1 - tx) * ty * bl[1] + tx * ty * br[1]);
              const bb = Math.round((1 - tx) * (1 - ty) * tl[2] + tx * (1 - ty) * trRgb[2] + (1 - tx) * ty * bl[2] + tx * ty * br[2]);
              ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
              ctx.fillRect(cx0 + ix * cw, cy0 + iy * cw, cw + 0.8, cw + 0.8);
            }
          }
          ctx.strokeStyle = 'rgba(17,24,39,0.14)';
          ctx.lineWidth = 0.8;
          for (let i = 1; i < 10; i++) {
            const p = (cs * i) / 10;
            ctx.beginPath();
            ctx.moveTo(cx0 + p, cy0);
            ctx.lineTo(cx0 + p, cy0 + cs);
            ctx.moveTo(cx0, cy0 + p);
            ctx.lineTo(cx0 + cs, cy0 + p);
            ctx.stroke();
          }
          ctx.restore();

          ctx.strokeStyle = 'rgba(17,24,39,0.58)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx0 + cs / 2, cy0);
          ctx.lineTo(cx0 + cs / 2, cy0 + cs);
          ctx.moveTo(cx0, cy0 + cs / 2);
          ctx.lineTo(cx0 + cs, cy0 + cs / 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1.2;
          drawRoundedRect(ctx, cx0, cy0, cs, cs, 10);
          ctx.stroke();

          ctx.fillStyle = '#E5EBE7';
          ctx.font = `700 10.5px ${SOFT_SANS}`;
          ctx.textAlign = 'center';
          ctx.fillText(tr('AUTHORITY', 'AUTORITÀ', 'AUTORYTET'), cx0 + cs / 2, cy0 - 10);
          ctx.fillText(tr('LIBERTY', 'LIBERTÀ', 'WOLNOŚĆ'), cx0 + cs / 2, cy0 + cs + 18);
          ctx.save();
          ctx.translate(cx0 - 12, cy0 + cs / 2);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(tr('LEFT', 'SINISTRA', 'LEWICA'), 0, 0);
          ctx.restore();
          ctx.save();
          ctx.translate(cx0 + cs + 14, cy0 + cs / 2);
          ctx.rotate(Math.PI / 2);
          ctx.fillText(tr('RIGHT', 'DESTRA', 'PRAWICA'), 0, 0);
          ctx.restore();
          ctx.textAlign = 'left';

          const mx = cx0 + ((compass.x + 100) / 200) * cs;
          const my = cy0 + ((compass.y + 100) / 200) * cs;
          ctx.fillStyle = '#111827';
          drawRoundedRect(ctx, mx - 11, my - 11, 22, 22, 5);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, mx - 11, my - 11, 22, 22, 5);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(mx - 4.5, my - 4.5);
          ctx.lineTo(mx + 4.5, my + 4.5);
          ctx.moveTo(mx + 4.5, my - 4.5);
          ctx.lineTo(mx - 4.5, my + 4.5);
          ctx.stroke();
        }
      }

      // Optional All 30 Core Values panel (3 × 10 compact dark pills)
      if (hasValues) {
        drawCompactPanel(44, valY, W - 88, valH, 20);
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 11.5px ${SOFT_SANS}`;
        ctx.fillText(
          tr(`YOUR ${CORE_VALUES.length} CORE VALUES`, `I TUOI ${CORE_VALUES.length} VALORI`, `TWOJE ${CORE_VALUES.length} WARTOŚCI`),
          64,
          valY + 27
        );
        const cols = 3;
        const gapX = 10;
        const gapY = 5;
        const tw = (W - 88 - 40 - gapX * (cols - 1)) / cols;
        const th = 28;
        coreValues.slice(0, CORE_VALUES.length).forEach((cv, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const tx = 64 + col * (tw + gapX);
          const ty = valY + 42 + row * (th + gapY);
          const domPos = cv.score >= 0;
          const domPct = domPos ? cv.pct : 100 - cv.pct;
          const plCv = CORE_VALUE_PL[cv.def.id];
          const chosen = domPos
            ? pickText(locale, cv.def.pos_label_en, cv.def.pos_label_it, plCv?.pos)
            : pickText(locale, cv.def.neg_label_en, cv.def.neg_label_it, plCv?.neg);
          ctx.fillStyle = '#1D2723';
          drawRoundedRect(ctx, tx, ty, tw, th, 7);
          ctx.fill();
          ctx.fillStyle = TILE_COLORS[i % TILE_COLORS.length]!;
          drawRoundedRect(ctx, tx, ty, 3.5, th, 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 10.5px ${SOFT_SANS}`;
          ctx.textAlign = 'left';
          ctx.fillText(trunc(chosen, 23), tx + 11, ty + 18);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#8EB3A0';
          ctx.font = `700 10.5px ${SOFT_SANS}`;
          ctx.fillText(`${domPct}%`, tx + tw - 8, ty + 18);
          ctx.textAlign = 'left';
        });
      }

      // Optional Completed Archive Tests Strip
      if (hasArchive) {
        drawCompactPanel(44, archY, W - 88, archH, 20);
        ctx.fillStyle = '#8EB3A0';
        ctx.font = `700 11.5px ${SOFT_SANS}`;
        ctx.fillText(
          tr(`COMPLETED ARCHIVE TESTS (${activeArchive.length})`, `ALTRI TEST COMPLETATI (${activeArchive.length})`, `UKOŃCZONE TESTY (${activeArchive.length})`),
          64,
          archY + 28
        );
        const tw = (W - 88 - 40 - 12) / 2;
        activeArchive.forEach((trItem, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const tx = 64 + col * (tw + 12);
          const ty = archY + 42 + row * 66;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          drawRoundedRect(ctx, tx, ty, tw, 56, 12);
          ctx.fill();
          ctx.fillStyle = trItem.accent || '#34D399';
          drawRoundedRect(ctx, tx, ty, 6, 56, 3);
          ctx.fill();
          ctx.fillStyle = '#98A89E';
          ctx.font = `700 10px ${SOFT_SANS}`;
          ctx.fillText(trunc(pickText(locale, trItem.title_en, trItem.title_it), 34), tx + 16, ty + 20);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 13.5px ${SOFT_SANS}`;
          ctx.fillText(trunc(pickText(locale, trItem.topArchetype.title_en, trItem.topArchetype.title_it), 28), tx + 16, ty + 42);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#8EB3A0';
          ctx.font = `800 14px ${SOFT_SANS}`;
          ctx.fillText(`${Math.round(trItem.topArchetype.fitPct)}%`, tx + tw - 14, ty + 42);
          ctx.textAlign = 'left';
        });
      }

      // Clean Footer with optional scannable QR code
      ctx.fillStyle = '#98A89E';
      ctx.font = `600 12px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(tr('DISCOVER YOUR PROFILE', 'SCOPRI IL TUO PROFILO', 'ODKRYJ SWÓJ PROFIL'), 44, footerY + 30);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 16px ${SOFT_SANS}`;
      ctx.fillText('LEXP-HUB.GITHUB.IO/OPENAXES ↗', 44, footerY + 56);
      ctx.fillStyle = '#98A89E';
      ctx.font = `500 11px ${SOFT_SANS}`;
      ctx.fillText(scaleNote, 44, footerY + 78);

      if (hasQr) {
        const qrBoxSize = 84;
        const qrX = W - 44 - qrBoxSize;
        const qrY = footerY + 8;
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 10);
        ctx.fill();

        const qrMatrix = encodeQrVersion3L('https://lexp-hub.github.io/openaxes');
        const qrPad = 6;
        const qrCell = (qrBoxSize - qrPad * 2) / qrMatrix.length;
        ctx.fillStyle = '#111827';
        qrMatrix.forEach((row, r) => {
          row.forEach((dark, c) => {
            if (dark) {
              ctx.fillRect(
                qrX + qrPad + c * qrCell,
                qrY + qrPad + r * qrCell,
                qrCell + 0.15,
                qrCell + 0.15
              );
            }
          });
        });
      }

      setReady(true);
    };

    const ids = Array.from(
      new Set([
        top.anchor.anchor_id,
        ...rankedAnchors.slice(1, 6).map((m) => m.anchor.anchor_id),
        ...leaders.map((l) => l.anchor.anchor_id),
        ...cabinet.map((c) => c.anchor.anchor_id),
        ...(opposites.anchor ? [opposites.anchor.anchor.anchor_id] : []),
      ])
    );
    const loaded = new Map<string, HTMLImageElement>();
    let remaining = ids.length;
    const finish = () => {
      if (format === 'horizontal') renderHorizontal(loaded);
      else if (format === 'vertical') renderVertical(loaded);
      else renderCompact(loaded);
    };

    if (remaining === 0) {
      finish();
    } else {
      ids.forEach((id) => {
        const im = new Image();
        im.onload = () => {
          loaded.set(id, im);
          remaining -= 1;
          if (remaining === 0) finish();
        };
        im.onerror = () => {
          remaining -= 1;
          if (remaining === 0) finish();
        };
        im.src = `${BASE_PATH}/portraits/${id}.jpg`;
      });
    }

    return () => {
      cancelled = true;
    };
  }, [
    top,
    modeLabel,
    positions,
    doubt,
    rankedAnchors,
    graftCount,
    responses,
    recalibrationEvents,
    conflictOverrides,
    archiveResults,
    exportOptions,
    coherence,
    compass.x,
    compass.y,
    meanDoubt,
    locale,
    format,
    headlineOverride,
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `openaxes-${format}-${top?.anchor.anchor_id.toLowerCase() ?? 'result'}.png`;
    a.click();
  };

  if (previewOnly) {
    return (
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          maxWidth: format === 'compact' ? '480px' : format === 'vertical' ? '520px' : '100%',
          aspectRatio: format === 'compact' ? undefined : format === 'vertical' ? '1080 / 2200' : '1600 / 1580',
          background: '#1C2229',
          height: 'auto',
          borderRadius: '16px',
          boxShadow: '0 24px 60px rgba(47, 50, 47, 0.18)',
          display: 'block',
        }}
      />
    );
  }

  const isWidePoster = format === 'horizontal';

  const controlsBlock = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
      <h2 className="oa-serif" style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 30px)', color: 'var(--ink-strong)', lineHeight: 1.1 }}>
        {t.shareTitle}
      </h2>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <div
          role="tablist"
          aria-label={L(locale, 'Poster format', 'Formato poster', 'Format plakatu')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            padding: '4px',
            borderRadius: '999px',
            background: 'var(--card-soft)',
            border: '1px solid var(--card-border)',
          }}
        >
          {(
            [
              ['horizontal', L(locale, 'Horizontal', 'Orizzontale', 'Poziomy')],
              ['vertical', L(locale, 'Vertical', 'Verticale', 'Pionowy')],
              ['compact', L(locale, 'Compact', 'Compatto', 'Kompaktowy')],
            ] as const
          ).map(([key, label]) => {
            const active = format === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFormat(key)}
                style={{
                  border: 'none',
                  borderRadius: '999px',
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  fontWeight: active ? 700 : 500,
                  background: active ? 'var(--card-bg)' : 'transparent',
                  color: active ? 'var(--ink-strong)' : 'var(--quiet)',
                  boxShadow: active ? '0 1px 3px rgba(0, 0, 0, 0.12)' : 'none',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="oa-btn oa-btn-primary"
          disabled={!ready}
          onClick={handleDownloadPng}
          style={{ padding: '8px 18px', fontSize: '13px', fontWeight: 600 }}
        >
          {t.exportPng}
        </button>

        {onDownloadCarouselZip && (
          <button
            type="button"
            className="oa-btn oa-btn-secondary"
            disabled={zipBusy}
            onClick={onDownloadCarouselZip}
            style={{
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {zipBusy
              ? L(locale, 'Building ZIP…', 'Creazione ZIP…', 'Tworzenie ZIP…')
              : L(locale, 'Carousel ZIP ↓', 'Carosello ZIP ↓', 'Karuzela ZIP ↓')}
          </button>
        )}
      </div>

      {/* Inline toggle pills — open and scannable, collapsible on demand */}
      {onToggleOption && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '12px', borderTop: '1px solid var(--hair)' }}>
          <button
            type="button"
            onClick={() => setCustomizeOpen((prev) => !prev)}
            aria-expanded={customizeOpen}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              border: '1px solid var(--card-border)',
              borderRadius: '999px',
              padding: '6px 13px',
              fontSize: '12.5px',
              fontWeight: 600,
              background: customizeOpen ? 'var(--brand-soft)' : 'transparent',
              color: customizeOpen ? 'var(--accent-em)' : 'var(--ink-strong)',
              cursor: 'pointer',
            }}
          >
            <span>{L(locale, 'Customize sections', 'Personalizza contenuti', 'Dostosuj sekcje')}</span>
            <span aria-hidden="true" style={{ fontSize: '10px' }}>{customizeOpen ? '▴' : '▾'}</span>
          </button>

          {customizeOpen && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
              {EXPORT_OPTION_LIST.map((opt) => {
                const on = exportOptions[opt.key];
                const optLabel = L(locale, opt.label_en, opt.label_it, opt.label_pl);
                const label =
                  opt.key === 'showArchiveTests'
                    ? `${optLabel} (${archiveResults.length})`
                    : optLabel;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onToggleOption(opt.key)}
                    style={{
                      border: on ? '1px solid var(--accent-em)' : '1px solid var(--card-border)',
                      borderRadius: '999px',
                      padding: '4px 11px',
                      fontSize: '12px',
                      fontWeight: on ? 600 : 500,
                      background: on ? 'var(--brand-soft)' : 'var(--card-soft)',
                      color: on ? 'var(--accent-em)' : 'var(--quiet)',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
                    }}
                  >
                    {on ? '✓ ' : '+ '}
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const canvasElement = (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        maxWidth: format === 'compact' ? '420px' : format === 'vertical' ? '460px' : '100%',
        aspectRatio: format === 'compact' ? undefined : format === 'vertical' ? '1080 / 2200' : '1600 / 1580',
        background: '#1C2229',
        height: 'auto',
        borderRadius: '14px',
        boxShadow: '0 16px 40px rgba(15, 25, 20, 0.16)',
        display: 'block',
      }}
    />
  );

  if (isWidePoster) {
    return (
      <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: 'clamp(20px, 2.8vw, 28px)' }}>
        {controlsBlock}
        <div style={{ display: 'flex', justifyContent: 'center' }}>{canvasElement}</div>
      </div>
    );
  }

  return (
    <div className="oa-card oa-open-split-center" style={{ padding: 'clamp(20px, 2.8vw, 28px)' }}>
      {controlsBlock}
      <div style={{ display: 'flex', justifyContent: 'center' }}>{canvasElement}</div>
    </div>
  );
}
