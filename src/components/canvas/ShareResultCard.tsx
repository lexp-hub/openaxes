import { useEffect, useRef, useState } from 'react';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import {
  AnchorMatch,
  AxisDefinition,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { computeVectorMatchPct, projectToCompass } from '@/engine/math/projection';
import {
  CoreValueDef,
  FormOfGovernment,
  MovementVectorRef,
  PolicyIssueDef,
  SubAxisDef,
  SystemVectorRef,
  buildIdealCabinet,
  computeCoreValues,
  computeDimensionalLeaders,
  computeDimensionalMovements,
  computeDimensionalStates,
  computeFarthestOpposites,
  computePolicyIssues,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface ShareResultCardProps {
  modeLabel: string;
  positions: Float64Array;
  doubt: Float64Array;
  rankedAnchors: AnchorMatch[];
  graftCount: number;
  responses?: readonly ResponseRecord[];
  recalibrationEvents?: readonly RecalibrationEvent[];
  previewOnly?: boolean;
  defaultFormat?: 'compact' | 'poster';
}

const AXES_DEF = new Map<string, AxisDefinition>(
  (coreAxes as AxisDefinition[]).map((a) => [a.name, a])
);
const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const MOVEMENTS = movementsData as MovementVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const SOFT_SANS =
  '"Montserrat", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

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
  colors: string[] | undefined,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const palette = colors && colors.length > 0 ? colors : ['#334155', '#E2E8F0'];
  const sh = h / palette.length;
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 3);
  ctx.clip();
  palette.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y + i * sh, w, sh + 0.5);
  });
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 0.8;
  drawRoundedRect(ctx, x, y, w, h, 3);
  ctx.stroke();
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
  ctx.fillText(`—  ${label}`, x, y);
}

/** Draws smooth 4-corner NeoAxes political compass with Authority TOP / Liberty BOTTOM. */
function drawGradientCompass(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  gs: number,
  compass: { x: number; y: number },
  meanDoubt: number,
  isIt: boolean
) {
  // Interpolated 4-corner color grid
  const steps = 16;
  const cw = gs / steps;
  const tl: [number, number, number] = [235, 92, 118]; // Auth-Left (rose-red)
  const tr: [number, number, number] = [88, 152, 235]; // Auth-Right (blue)
  const bl: [number, number, number] = [104, 206, 134]; // Lib-Left (emerald)
  const br: [number, number, number] = [245, 208, 92]; // Lib-Right (gold)

  ctx.save();
  drawRoundedRect(ctx, gx, gy, gs, gs, 6);
  ctx.clip();
  for (let iy = 0; iy < steps; iy++) {
    const ty = iy / (steps - 1);
    for (let ix = 0; ix < steps; ix++) {
      const tx = ix / (steps - 1);
      const r = Math.round(
        (1 - tx) * (1 - ty) * tl[0] +
          tx * (1 - ty) * tr[0] +
          (1 - tx) * ty * bl[0] +
          tx * ty * br[0]
      );
      const g = Math.round(
        (1 - tx) * (1 - ty) * tl[1] +
          tx * (1 - ty) * tr[1] +
          (1 - tx) * ty * bl[1] +
          tx * ty * br[1]
      );
      const b = Math.round(
        (1 - tx) * (1 - ty) * tl[2] +
          tx * (1 - ty) * tr[2] +
          (1 - tx) * ty * bl[2] +
          tx * ty * br[2]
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
  ctx.fillText(isIt ? 'Centralizzato' : 'Authority', gx + gs / 2, gy - 6);
  ctx.fillText(isIt ? 'Distribuito' : 'Liberty', gx + gs / 2, gy + gs + 13);
  ctx.save();
  ctx.translate(gx - 7, gy + gs / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(isIt ? 'Comuni' : 'Left', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(gx + gs + 11, gy + gs / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(isIt ? 'Mercati' : 'Right', 0, 0);
  ctx.restore();

  // Standard compass orientation: y = -100 at TOP, y = +100 at BOTTOM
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

export function ShareResultCard({
  modeLabel,
  positions,
  doubt,
  rankedAnchors,
  graftCount,
  responses = [],
  recalibrationEvents = [],
  previewOnly = false,
  defaultFormat = 'poster',
}: ShareResultCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [format, setFormat] = useState<'compact' | 'poster'>(defaultFormat);
  const locale = useLocaleStore((s) => s.locale);
  const t = UI_COPY[locale].results;

  const top = rankedAnchors[0];
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, 100 - meanDoubt);
  const compass = projectToCompass(positions);

  const topSystem = SYSTEMS.map((s) => ({
    ...s,
    ...computeVectorMatchPct(positions, doubt, s.vector),
  })).sort((a, b) => a.distance - b.distance)[0];

  const topMovement = MOVEMENTS.map((m) => ({
    ...m,
    ...computeVectorMatchPct(positions, doubt, m.vector),
  })).sort((a, b) => a.distance - b.distance)[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !top) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const activeFormat = format;
    const isIt = locale === 'it';
    let cancelled = false;

    const bannerHex =
      compass.x < 0 && compass.y >= 0
        ? '#1D4B3B' // Distributed Commons (Forest)
        : compass.x < 0 && compass.y < 0
        ? '#7B1E24' // Centralized Commons (Crimson, NeoAxes signature)
        : compass.x >= 0 && compass.y >= 0
        ? '#1E3A5F' // Distributed Markets (Slate Navy)
        : '#6B421A'; // Centralized Markets (Bronze)

    const familyLabel =
      compass.x < 0 && compass.y >= 0
        ? isIt ? 'Beni Comuni Distribuiti' : 'Distributed Commons'
        : compass.x < 0 && compass.y < 0
        ? isIt ? 'Sinistra Centralizzata' : 'Centralized Left'
        : compass.x >= 0 && compass.y >= 0
        ? isIt ? 'Autonomia di Mercato' : 'Distributed Markets'
        : isIt ? 'Ordine di Mercato' : 'Centralized Markets';

    const renderCompact = (portrait: HTMLImageElement | null) => {
      if (cancelled) return;
      const W = 840;
      const H = 1140;
      canvas.width = W;
      canvas.height = H;

      // Soft light-gray sheet canvas (NeoAxes aesthetic)
      ctx.fillStyle = '#ECEEEB';
      drawRoundedRect(ctx, 0, 0, W, H, 22);
      ctx.fill();

      // Colored top header banner with ruler ticks
      ctx.save();
      drawRoundedRect(ctx, 0, 0, W, 166, 22);
      ctx.clip();
      ctx.fillStyle = bannerHex;
      ctx.fillRect(0, 0, W, 166);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (let tx = 16; tx < W; tx += 20) {
        const th = tx % 100 === 0 ? 18 : 9;
        ctx.fillRect(tx, 166 - th, 2, th);
      }
      ctx.restore();

      // Header row
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 36, 46);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = `500 12px ${SOFT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        `v2 · ${modeLabel} · ${Math.round(coherence)}% ${isIt ? 'coerenza' : 'coherence'}`,
        W / 2,
        44
      );
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, W - 126, 24, 90, 26, 6);
      ctx.fill();
      ctx.fillStyle = bannerHex;
      ctx.font = `700 11.5px ${SOFT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(isIt ? 'Risultato' : 'My result', W - 81, 41);

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      drawRoundedRect(ctx, 36, 66, 178, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 11px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(familyLabel, 46, 81);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 38px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.label, 34), 36, 138);

      // Left Column
      const lx = 32;
      const lw = 356;

      // Hero Thinker Card
      drawWhiteCard(ctx, lx, 190, lw, 300, 14);
      drawPortraitCover(ctx, portrait, lx + 14, 204, lw - 28, 196, 10);
      ctx.fillStyle = '#111827';
      ctx.font = `800 30px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, lx + 16, 434);
      ctx.fillStyle = '#6B7280';
      ctx.font = `700 8.5px ${SOFT_SANS}`;
      ctx.fillText(
        isIt ? 'PENSATORE PIÙ COMPATIBILE' : 'MOST COMPATIBLE THINKER',
        lx + 102,
        420
      );
      ctx.fillStyle = '#111827';
      ctx.font = `700 18px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_name, 22), lx + 102, 440);
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 11.5px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_role, 38), lx + 16, 468);

      // Closest Thinkers Card
      drawWhiteCard(ctx, lx, 506, lw, 202, 14);
      drawSectionHeader(ctx, isIt ? 'PENSATORI PIÙ VICINI' : 'CLOSEST THINKERS', lx + 16, 530);
      rankedAnchors.slice(0, 3).forEach((m, idx) => {
        const ry = 558 + idx * 48;
        ctx.fillStyle = '#111827';
        ctx.font = `700 14px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${trunc(m.anchor.thinker_name, 24)}`, lx + 16, ry);
        ctx.textAlign = 'right';
        ctx.font = `700 13.5px ui-monospace, monospace`;
        ctx.fillText(`${Math.round(m.confidenceScore)}%`, lx + lw - 16, ry);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6B7280';
        ctx.font = `500 11.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(m.anchor.label, 34), lx + 16, ry + 17);
        if (idx < 2) {
          ctx.fillStyle = '#ECEEEB';
          ctx.fillRect(lx + 16, ry + 26, lw - 32, 1);
        }
      });

      // Closest System & Movement Card
      drawWhiteCard(ctx, lx, 724, lw, 198, 14);
      drawSectionHeader(
        ctx,
        isIt ? 'STATO & MOVIMENTO AFFINI' : 'CLOSEST STATE & MOVEMENT',
        lx + 16,
        748
      );
      if (topSystem) {
        drawMiniFlagCanvas(ctx, topSystem.flag_colors, lx + 16, 766, 30, 20);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topSystem.name_it : topSystem.name_en, 24), lx + 56, 781);
        ctx.textAlign = 'right';
        ctx.font = `700 13px ui-monospace, monospace`;
        ctx.fillText(`${Math.round(topSystem.fitPct)}%`, lx + lw - 16, 781);
        ctx.textAlign = 'left';
      }
      if (topMovement) {
        drawMiniFlagCanvas(ctx, topMovement.flag_colors, lx + 16, 804, 30, 20);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topMovement.name_it : topMovement.name_en, 25), lx + 56, 819);
        ctx.textAlign = 'right';
        ctx.font = `700 13px ui-monospace, monospace`;
        ctx.fillText(`${Math.round(topMovement.fitPct)}%`, lx + lw - 16, 819);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = '#ECEEEB';
      ctx.fillRect(lx + 16, 844, lw - 32, 1);
      ctx.fillStyle = '#111827';
      ctx.font = `800 20px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(coherence)}% ${isIt ? 'Coerenza' : 'Coherence'}`, lx + 16, 878);
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 12px ${SOFT_SANS}`;
      ctx.fillText(
        `${graftCount} ${isIt ? 'innesti di revisione' : 'revision grafts'}`,
        lx + 16,
        900
      );

      // Right Column
      const rx = 406;
      const rw = 402;

      // 6 Core Axes Card
      drawWhiteCard(ctx, rx, 190, rw, 366, 14);
      drawSectionHeader(ctx, isIt ? 'I TUOI 6 ASSI' : 'YOUR 6 AXES', rx + 18, 216);
      const colors = ['#2563EB', '#DC2626', '#059669', '#7C3AED', '#D97706', '#0D9488'];
      CORE_AXES_ORDER.forEach((axisName, idx) => {
        const val = positions[idx] ?? 0;
        const def = AXES_DEF.get(axisName);
        const itDef = isIt ? AXIS_IT[axisName] : null;
        const pole =
          val >= 0
            ? itDef?.positive_pole ?? def?.positive_pole
            : itDef?.negative_pole ?? def?.negative_pole;
        const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
        const rowY = 250 + idx * 50;
        const color = colors[idx % colors.length]!;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(rx + 25, rowY - 4, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc(`${itDef ? itDef.name : axisName} · ${pole ?? ''}`, 30), rx + 38, rowY);
        ctx.textAlign = 'right';
        ctx.font = `700 12.5px ui-monospace, monospace`;
        ctx.fillText(`${pct}%`, rx + rw - 18, rowY);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, rx + 38, rowY + 9, rw - 56, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = color;
        drawRoundedRect(ctx, rx + 38, rowY + 9, Math.max(10, ((rw - 56) * pct) / 100), 7, 3.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(17,24,39,0.3)';
        ctx.fillRect(rx + 38 + (rw - 56) / 2, rowY + 7, 1, 11);
      });

      // Political Compass Card (4-corner gradient, Authority TOP / Liberty BOTTOM)
      drawWhiteCard(ctx, rx, 572, rw, 350, 14);
      drawSectionHeader(ctx, isIt ? 'COMPASSO POLITICO' : 'POLITICAL COMPASS', rx + 18, 598);
      drawGradientCompass(ctx, rx + (rw - 240) / 2, 636, 240, compass, meanDoubt, isIt);

      // Summary Values Strip
      drawWhiteCard(ctx, lx, 940, W - 64, 146, 14);
      drawSectionHeader(ctx, isIt ? 'VALORI PRINCIPALI' : 'TOP CORE VALUES', lx + 18, 964);
      const compactVals = computeCoreValues(positions, doubt, CORE_VALUES).slice(0, 4);
      const cValColors = ['#B91C1C', '#047857', '#1D4ED8', '#7E22CE'];
      const cvW = (W - 64 - 36 - 30) / 4;
      compactVals.forEach((cv, i) => {
        const vx = lx + 18 + i * (cvW + 10);
        const vy = 982;
        const domPos = cv.score >= 0;
        const chosen = domPos
          ? (isIt ? cv.def.pos_label_it : cv.def.pos_label_en)
          : (isIt ? cv.def.neg_label_it : cv.def.neg_label_en);
        const domPct = domPos ? cv.pct : 100 - cv.pct;
        ctx.fillStyle = cValColors[i % cValColors.length]!;
        drawRoundedRect(ctx, vx, vy, cvW, 82, 10);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = `700 9px ${SOFT_SANS}`;
        ctx.fillText(trunc((isIt ? cv.def.name_it : cv.def.name_en).split(' vs.')[0]!.toUpperCase(), 20), vx + 14, vy + 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 14px ${SOFT_SANS}`;
        ctx.fillText(trunc(chosen, 19), vx + 14, vy + 46);
        ctx.font = `700 13px ui-monospace, monospace`;
        ctx.fillText(`${domPct}%`, vx + 14, vy + 68);
      });

      // Footer
      ctx.fillStyle = '#4B5563';
      ctx.font = `700 12px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('lexp-hub.github.io/openaxes ↗', 36, H - 24);
      ctx.textAlign = 'right';
      ctx.font = `600 11px ui-monospace, monospace`;
      ctx.fillText('OPENAXES · OPEN SOURCE UNIVERSAL DIAGNOSTIC', W - 36, H - 24);
      setReady(true);
    };

    /** NeoAxes v2.1-inspired 1600×1260 wide-sheet landscape dossier poster. */
    const renderPoster = (portraitMap: Map<string, HTMLImageElement>) => {
      if (cancelled) return;
      const W = 1600;
      const H = 1260;
      canvas.width = W;
      canvas.height = H;

      const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
      const topGov = rankedGovs[0];
      const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
      const subAxes = computeSubAxes(positions, doubt, responses, SUB_AXES);
      const issues = computePolicyIssues(positions, doubt, POLICY_ISSUES);
      const leaders = computeDimensionalLeaders(positions, doubt, ANCHORS);
      const dimStates = computeDimensionalStates(positions, doubt, SYSTEMS);
      const dimMovs = computeDimensionalMovements(positions, doubt, MOVEMENTS);
      const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
      const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);

      // Soft light-gray sheet canvas
      ctx.fillStyle = '#ECEEEB';
      drawRoundedRect(ctx, 0, 0, W, H, 18);
      ctx.fill();

      // Colored Top Header Banner with ruler ticks
      ctx.save();
      drawRoundedRect(ctx, 0, 0, W, 152, 18);
      ctx.clip();
      ctx.fillStyle = bannerHex;
      ctx.fillRect(0, 0, W, 152);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (let tx = 16; tx < W; tx += 20) {
        const th = tx % 100 === 0 ? 18 : 9;
        ctx.fillRect(tx, 152 - th, 2, th);
      }
      ctx.restore();

      // Top metadata row
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 36, 42);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = `500 12px ${SOFT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        `v2 · ${modeLabel} · ${ANCHORS.length} ${isIt ? 'pensatori' : 'thinkers'} · ${SYSTEMS.length} ${isIt ? 'stati' : 'states'} · ${Math.round(coherence)}% ${isIt ? 'coerenza' : 'coherence'}`,
        W / 2,
        40
      );
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, W - 126, 22, 90, 26, 6);
      ctx.fill();
      ctx.fillStyle = bannerHex;
      ctx.font = `700 11.5px ${SOFT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(isIt ? 'Risultato' : 'My result', W - 81, 39);

      // Family pill + Giant Ideology Title
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      drawRoundedRect(ctx, 36, 60, 178, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 11px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText(familyLabel, 46, 75);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 46px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.label, 38), 36, 130);

      // 3-Column Sheet Geometry
      const m = 32;
      const gap = 18;
      const colW = (W - m * 2 - gap * 2) / 3; // ~500px
      const c1 = m;
      const c2 = m + colW + gap;
      const c3 = m + (colW + gap) * 2;
      const topY = 172;

      // ==================== COLUMN 1 ====================
      // 1A. Hero Thinker Card (h=170)
      drawWhiteCard(ctx, c1, topY, colW, 170);
      ctx.fillStyle = '#111827';
      ctx.font = `800 34px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, c1 + 18, topY + 46);
      ctx.fillStyle = '#6B7280';
      ctx.font = `700 9px ${SOFT_SANS}`;
      ctx.fillText(isIt ? 'PENSATORE PIÙ COMPATIBILE' : 'MOST COMPATIBLE THINKER', c1 + 18, topY + 66);
      ctx.fillStyle = '#111827';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_name, 20), c1 + 18, topY + 96);
      ctx.fillStyle = '#6B7280';
      ctx.font = `500 11.5px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_role, 32), c1 + 18, topY + 118);
      ctx.fillText(trunc(top.anchor.school_of_thought, 32), c1 + 18, topY + 136);
      drawPortraitCover(ctx, portraitMap.get(top.anchor.anchor_id) ?? null, c1 + colW - 186, topY + 8, 178, 154, 10);

      // 1B. 2×2 Quick Match Mini-Cards (h=126)
      const qy = topY + 182;
      const qw = (colW - 10) / 2;
      const qh = 58;
      const modernFirst = dimStates.modern[0];
      const histFirst = dimStates.historical[0];
      const movFirst = dimMovs[0];
      const quickItems = [
        { lbl: isIt ? 'STATO MODERNO' : 'MODERN STATE', name: modernFirst ? (isIt ? modernFirst.item.name_it : modernFirst.item.name_en) : '—', pct: modernFirst?.fitPct ?? 0, colors: modernFirst?.item.flag_colors },
        { lbl: isIt ? 'STATO STORICO' : 'HISTORICAL STATE', name: histFirst ? (isIt ? histFirst.item.name_it : histFirst.item.name_en) : '—', pct: histFirst?.fitPct ?? 0, colors: histFirst?.item.flag_colors },
        { lbl: isIt ? 'FORMA DI GOVERNO' : 'GOVERNMENT', name: topGov ? (isIt ? topGov.government.name_it : topGov.government.name_en) : '—', pct: topGov?.fitPct ?? 0, colors: [bannerHex, '#F3F4F6'] },
        { lbl: isIt ? 'MOVIMENTO' : 'MOVEMENT', name: movFirst ? (isIt ? movFirst.item.name_it : movFirst.item.name_en) : '—', pct: movFirst?.fitPct ?? 0, colors: movFirst?.item.flag_colors },
      ];
      quickItems.forEach((qi, i) => {
        const qx = c1 + (i % 2) * (qw + 10);
        const qyy = qy + Math.floor(i / 2) * (qh + 10);
        drawWhiteCard(ctx, qx, qyy, qw, qh, 10);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(qi.lbl, qx + 12, qyy + 18);
        ctx.fillStyle = '#111827';
        ctx.font = `700 11px ${SOFT_SANS}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(qi.pct)}%`, qx + qw - 12, qyy + 18);
        ctx.textAlign = 'left';
        drawMiniFlagCanvas(ctx, qi.colors, qx + 12, qyy + 28, 28, 18);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(qi.name, 22), qx + 48, qyy + 42);
      });

      // 1C. Thinkers & Leaders Card (5 rows, h=284)
      const ldy = qy + 138;
      drawWhiteCard(ctx, c1, ldy, colW, 284);
      drawSectionHeader(ctx, isIt ? 'PENSATORI & LEADER' : 'LEADERS & THINKERS', c1 + 16, ldy + 22);
      leaders.slice(0, 5).forEach((ld, i) => {
        const ry = ldy + 38 + i * 48;
        drawPortraitCover(ctx, portraitMap.get(ld.anchor.anchor_id) ?? null, c1 + 16, ry, 36, 36, 18);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(ld.role.toUpperCase(), c1 + 62, ry + 13);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(ld.anchor.thinker_name, 28), c1 + 62, ry + 30);
        ctx.textAlign = 'right';
        ctx.font = `700 14px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(ld.confidenceScore)}%`, c1 + colW - 18, ry + 24);
        ctx.textAlign = 'left';
        if (i < 4) {
          ctx.fillStyle = '#ECEEEB';
          ctx.fillRect(c1 + 16, ry + 42, colW - 32, 1);
        }
      });

      // 1D. Movements Card (3 rows, h=190)
      const movY = ldy + 296;
      drawWhiteCard(ctx, c1, movY, colW, 190);
      drawSectionHeader(ctx, isIt ? 'MOVIMENTI' : 'MOVEMENTS', c1 + 16, movY + 22);
      dimMovs.slice(0, 3).forEach((dm, i) => {
        const ry = movY + 40 + i * 48;
        drawMiniFlagCanvas(ctx, dm.item.flag_colors, c1 + 16, ry + 4, 30, 20);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(dm.role.toUpperCase(), c1 + 56, ry + 11);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? dm.item.name_it : dm.item.name_en, 38), c1 + 56, ry + 28);
        ctx.textAlign = 'right';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(dm.fitPct)}%`, c1 + colW - 18, ry + 22);
        ctx.textAlign = 'left';
      });

      // 1E. Ideological Opposites (h=214)
      const oppY = movY + 202;
      drawWhiteCard(ctx, c1, oppY, colW, 214);
      drawSectionHeader(ctx, isIt ? 'POLI OPPOSTI' : 'OPPOSITES', c1 + 16, oppY + 22);
      if (opposites.anchor) {
        const oy = oppY + 42;
        drawPortraitCover(ctx, portraitMap.get(opposites.anchor.anchor.anchor_id) ?? null, c1 + 16, oy, 42, 42, 21);
        ctx.fillStyle = '#B91C1C';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(isIt ? 'IDEOLOGIA PIÙ LONTANA' : 'FARTHEST IDEOLOGY', c1 + 68, oy + 12);
        ctx.fillStyle = '#111827';
        ctx.font = `700 14px ${SOFT_SANS}`;
        ctx.fillText(trunc(`${opposites.anchor.anchor.thinker_name} · ${opposites.anchor.anchor.label}`, 34), c1 + 68, oy + 31);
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
        const sy = oppY + 126;
        drawMiniFlagCanvas(ctx, opposites.system.entry.flag_colors, c1 + 16, sy + 6, 34, 22);
        ctx.fillStyle = '#B91C1C';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(isIt ? 'STATO PIÙ LONTANO' : 'FARTHEST STATE', c1 + 60, sy + 12);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en, 34), c1 + 60, sy + 30);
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
          `${isIt ? 'Maggior attrito:' : 'Top divergence:'} ${opposites.systemTopAxes.map((a) => `${isIt ? AXIS_IT[a.axis].name : a.axis} Δ${Math.round(a.gap)}`).join(' · ')}`,
          c1 + 16,
          sy + 70
        );
      }

      // ==================== COLUMN 2 ====================
      // 2A. 18 Axes Card (6 Core + 12 Sub-Axes, h=356)
      drawWhiteCard(ctx, c2, topY, colW, 356);
      drawSectionHeader(ctx, isIt ? 'I TUOI 18 ASSI OPENAXES' : 'YOUR 18 OPENAXES', c2 + 16, topY + 22);
      const axisPalette = ['#2563EB', '#DC2626', '#059669', '#7C3AED', '#D97706', '#0D9488'];
      const combinedAxes = [
        ...CORE_AXES_ORDER.map((axisName, idx) => {
          const val = positions[idx] ?? 0;
          const def = AXES_DEF.get(axisName);
          const itDef = isIt ? AXIS_IT[axisName] : null;
          const domPos = val >= 0;
          const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
          return {
            label: domPos ? itDef?.positive_pole ?? def?.positive_pole ?? axisName : itDef?.negative_pole ?? def?.negative_pole ?? axisName,
            pct,
            score: val,
            color: axisPalette[idx % axisPalette.length]!,
          };
        }),
        ...subAxes.map((sa) => ({
          label: sa.score >= 0 ? (isIt ? sa.def.pos_pole_it : sa.def.pos_pole_en) : (isIt ? sa.def.neg_pole_it : sa.def.neg_pole_en),
          pct: sa.score >= 0 ? sa.pct : 100 - sa.pct,
          score: sa.score,
          color: sa.def.color,
        })),
      ].slice(0, 18);

      const axColW = (colW - 44) / 2;
      combinedAxes.forEach((ax, i) => {
        const col = i < 9 ? 0 : 1;
        const row = i % 9;
        const axX = c2 + 16 + col * (axColW + 12);
        const axY = topY + 46 + row * 33;

        ctx.fillStyle = ax.color;
        ctx.beginPath();
        ctx.arc(axX + 6, axY - 3, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc(ax.label, 21), axX + 16, axY);
        ctx.textAlign = 'right';
        ctx.font = `700 10.5px ui-monospace, monospace`;
        ctx.fillText(`${ax.pct}%`, axX + axColW, axY);
        ctx.textAlign = 'left';

        // Bidirectional thin track
        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, axX + 16, axY + 5, axColW - 16, 4.5, 2.25);
        ctx.fill();
        const barLen = ((axColW - 16) * ax.pct) / 100;
        ctx.fillStyle = ax.color;
        drawRoundedRect(ctx, axX + 16, axY + 5, Math.max(4, barLen), 4.5, 2.25);
        ctx.fill();
        ctx.fillStyle = 'rgba(17,24,39,0.35)';
        ctx.fillRect(axX + 16 + (axColW - 16) / 2, axY + 3.5, 1, 7.5);
      });

      // 2B. Your Values (10 solid colorful rounded tiles, h=272)
      const valY = topY + 368;
      drawWhiteCard(ctx, c2, valY, colW, 272);
      drawSectionHeader(ctx, isIt ? 'I TUOI 10 VALORI' : 'YOUR 10 VALUES', c2 + 16, valY + 22);
      const tileW = (colW - 42) / 2;
      const tileH = 40;
      const tileColors = ['#B91C1C', '#374151', '#B45309', '#1D4ED8', '#047857', '#7E22CE', '#BE185D', '#0F766E', '#4338CA', '#334155'];
      coreValues.slice(0, 10).forEach((cv, i) => {
        const col = i < 5 ? 0 : 1;
        const row = i % 5;
        const tx = c2 + 16 + col * (tileW + 10);
        const ty = valY + 36 + row * (tileH + 6);
        const domPos = cv.score >= 0;
        const chosen = domPos
          ? (isIt ? cv.def.pos_label_it : cv.def.pos_label_en)
          : (isIt ? cv.def.neg_label_it : cv.def.neg_label_en);
        const cat = isIt ? cv.def.name_it.split(' vs.')[0] : cv.def.name_en.split(' vs.')[0];
        ctx.fillStyle = tileColors[i % tileColors.length]!;
        drawRoundedRect(ctx, tx, ty, tileW, tileH, 8);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(tx + 18, ty + 20, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(trunc((cat ?? '').toUpperCase(), 22), tx + 34, ty + 15);
        ctx.font = `700 11.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(chosen, 22), tx + 34, ty + 30);
      });

      // 2C. Forms of Government Top 3 (h=168)
      const govY = valY + 284;
      drawWhiteCard(ctx, c2, govY, colW, 168);
      drawSectionHeader(ctx, isIt ? 'FORME DI GOVERNO' : 'FORMS OF GOVERNMENT', c2 + 16, govY + 22);
      rankedGovs.slice(0, 3).forEach((gm, i) => {
        const ry = govY + 42 + i * 40;
        ctx.fillStyle = i === 0 ? bannerHex : '#E5E7EB';
        drawRoundedRect(ctx, c2 + 16, ry, 24, 24, 6);
        ctx.fill();
        ctx.fillStyle = i === 0 ? '#FFFFFF' : '#374151';
        ctx.font = `700 11px ${SOFT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}`, c2 + 28, ry + 16);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#111827';
        ctx.font = `700 12.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? gm.government.name_it : gm.government.name_en, 34), c2 + 48, ry + 12);
        ctx.fillStyle = '#6B7280';
        ctx.font = `500 10px ${SOFT_SANS}`;
        ctx.fillText(isIt ? gm.government.category_it : gm.government.category_en, c2 + 48, ry + 26);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#111827';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(gm.fitPct)}%`, c2 + colW - 18, ry + 17);
        ctx.textAlign = 'left';
      });

      // 2D. Ideal Cabinet (5 compact rows, h=214)
      const cabY = govY + 180;
      drawWhiteCard(ctx, c2, cabY, colW, 214);
      drawSectionHeader(ctx, isIt ? 'GOVERNO IDEALE · 5 MINISTERI' : 'IDEAL CABINET · 5 PORTFOLIOS', c2 + 16, cabY + 22);
      cabinet.slice(0, 5).forEach((seat, i) => {
        const ry = cabY + 38 + i * 34;
        drawPortraitCover(ctx, portraitMap.get(seat.anchor.anchor_id) ?? null, c2 + 16, ry, 26, 26, 13);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 9px ${SOFT_SANS}`;
        ctx.fillText(trunc((isIt ? seat.title_it : seat.title_en).toUpperCase(), 24), c2 + 50, ry + 16);
        ctx.fillStyle = '#111827';
        ctx.font = `700 12px ${SOFT_SANS}`;
        ctx.fillText(trunc(seat.anchor.thinker_name, 22), c2 + 232, ry + 16);
        ctx.textAlign = 'right';
        ctx.font = `700 12px ui-monospace, monospace`;
        ctx.fillText(`${Math.round(seat.confidenceScore)}%`, c2 + colW - 18, ry + 16);
        ctx.textAlign = 'left';
      });

      // ==================== COLUMN 3 ====================
      // 3A. Modern States (h=168)
      drawWhiteCard(ctx, c3, topY, colW, 168);
      drawSectionHeader(ctx, isIt ? 'STATI MODERNI' : 'MODERN STATES', c3 + 16, topY + 22);
      dimStates.modern.slice(0, 3).forEach((dm, i) => {
        const ry = topY + 38 + i * 42;
        drawMiniFlagCanvas(ctx, dm.item.flag_colors, c3 + 16, ry + 4, 30, 20);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(dm.role.toUpperCase(), c3 + 56, ry + 11);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? dm.item.name_it : dm.item.name_en, 28), c3 + 56, ry + 27);
        ctx.textAlign = 'right';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(dm.fitPct)}%`, c3 + colW - 18, ry + 20);
        ctx.textAlign = 'left';
      });

      // 3B. Historical States (h=168)
      const histY = topY + 180;
      drawWhiteCard(ctx, c3, histY, colW, 168);
      drawSectionHeader(ctx, isIt ? 'STATI STORICI' : 'HISTORICAL STATES', c3 + 16, histY + 22);
      dimStates.historical.slice(0, 3).forEach((dm, i) => {
        const ry = histY + 38 + i * 42;
        drawMiniFlagCanvas(ctx, dm.item.flag_colors, c3 + 16, ry + 4, 30, 20);
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8.5px ${SOFT_SANS}`;
        ctx.fillText(dm.role.toUpperCase(), c3 + 56, ry + 11);
        ctx.fillStyle = '#111827';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? dm.item.name_it : dm.item.name_en, 28), c3 + 56, ry + 27);
        ctx.textAlign = 'right';
        ctx.font = `700 13px ${SOFT_SANS}`;
        ctx.fillText(`${Math.round(dm.fitPct)}%`, c3 + colW - 18, ry + 20);
        ctx.textAlign = 'left';
      });

      // 3C. Political Compass Card (h=368) with 4-corner gradient + 3 vertical bars + 3 summary pills
      const compY = histY + 180;
      drawWhiteCard(ctx, c3, compY, colW, 368);
      drawSectionHeader(ctx, isIt ? 'COMPASSO POLITICO' : 'POLITICAL COMPASS', c3 + 16, compY + 22);
      drawGradientCompass(ctx, c3 + 42, compY + 54, 240, compass, meanDoubt, isIt);

      // 3 Vertical spectrum bars to the right of the compass
      const vBars = [
        { val: positions[2] ?? 0, topLbl: 'TRAD', botLbl: 'PROG', topC: '#3B82F6', botC: '#10B981' },
        { val: positions[1] ?? 0, topLbl: 'COLL', botLbl: 'MKT', topC: '#EF4444', botC: '#0EA5E9' },
        { val: positions[4] ?? 0, topLbl: 'IND', botLbl: 'ECO', topC: '#6B7280', botC: '#22C55E' },
      ];
      vBars.forEach((vb, idx) => {
        const bx = c3 + 332 + idx * 46;
        const by = compY + 54;
        const bh = 240;
        const bw = 20;
        const grad = ctx.createLinearGradient(0, by, 0, by + bh);
        grad.addColorStop(0, vb.topC);
        grad.addColorStop(1, vb.botC);
        ctx.fillStyle = grad;
        drawRoundedRect(ctx, bx, by, bw, bh, 4);
        ctx.fill();
        const markerY = by + ((vb.val + 100) / 200) * bh;
        ctx.fillStyle = '#111827';
        ctx.fillRect(bx - 3, markerY - 2, bw + 6, 4);
        ctx.fillStyle = '#4B5563';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(vb.topLbl, bx + bw / 2, by - 6);
        ctx.fillText(vb.botLbl, bx + bw / 2, by + bh + 12);
        ctx.textAlign = 'left';
      });

      // 3 bottom summary pills
      const pillY = compY + 318;
      const pW = (colW - 44) / 3;
      const econVal = positions[1] ?? 0;
      const cultVal = positions[2] ?? 0;
      const pillData = [
        { k: isIt ? 'POLITICA' : 'POLITICALLY', v: trunc(familyLabel, 18), bg: '#F3F4F6' },
        { k: isIt ? 'ECONOMIA' : 'ECONOMICALLY', v: econVal < -25 ? (isIt ? 'Collettivo' : 'Collective') : econVal > 25 ? (isIt ? 'Mercato' : 'Market') : (isIt ? 'Misto' : 'Mixed'), bg: '#FEE2E2' },
        { k: isIt ? 'SOCIETÀ' : 'SOCIALLY', v: cultVal > 20 ? (isIt ? 'Pluralista' : 'Pluralist') : cultVal < -20 ? (isIt ? 'Tradizione' : 'Traditional') : (isIt ? 'Equilibrato' : 'Balanced'), bg: '#E0F2FE' },
      ];
      pillData.forEach((pd, idx) => {
        const px = c3 + 16 + idx * (pW + 6);
        ctx.fillStyle = pd.bg;
        drawRoundedRect(ctx, px, pillY, pW, 36, 7);
        ctx.fill();
        ctx.fillStyle = '#6B7280';
        ctx.font = `700 8px ${SOFT_SANS}`;
        ctx.fillText(pd.k, px + 8, pillY + 13);
        ctx.fillStyle = '#111827';
        ctx.font = `700 10.5px ${SOFT_SANS}`;
        ctx.fillText(pd.v, px + 8, pillY + 27);
      });

      // 3D. 8 Policy Issues Card (h=292)
      const issY = compY + 380;
      drawWhiteCard(ctx, c3, issY, colW, 292);
      drawSectionHeader(ctx, isIt ? 'TEMI DI POLICY' : 'POLICY ISSUES', c3 + 16, issY + 22);
      const iw = (colW - 44) / 2;
      issues.slice(0, 8).forEach((is, i) => {
        const col = i < 4 ? 0 : 1;
        const row = i % 4;
        const ix = c3 + 16 + col * (iw + 12);
        const iy = issY + 46 + row * 60;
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
        ctx.fillText(trunc(isIt ? is.def.topic_it : is.def.topic_en, 24), ix + 24, iy + 3);
        ctx.fillStyle = '#111827';
        ctx.font = `700 11px ${SOFT_SANS}`;
        const stance = is.dominantPositive
          ? (isIt ? is.def.pos_stance_it : is.def.pos_stance_en)
          : (isIt ? is.def.neg_stance_it : is.def.neg_stance_en);
        ctx.fillText(trunc(stance, 18), ix + 24, iy + 17);
        ctx.textAlign = 'right';
        ctx.font = `700 10.5px ui-monospace, monospace`;
        ctx.fillText(`${is.dominantPct}%`, ix + iw, iy + 17);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#E5E7EB';
        drawRoundedRect(ctx, ix + 24, iy + 24, iw - 24, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = is.def.color;
        drawRoundedRect(ctx, ix + 24, iy + 24, Math.max(4, ((iw - 24) * is.dominantPct) / 100), 5, 2.5);
        ctx.fill();
      });

      // Footer
      ctx.fillStyle = '#4B5563';
      ctx.font = `700 13px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('lexp-hub.github.io/openaxes ↗', 36, H - 18);
      ctx.textAlign = 'right';
      ctx.font = `600 11px ui-monospace, monospace`;
      ctx.fillText('OPENAXES · OPEN SOURCE UNIVERSAL DIAGNOSTIC', W - 36, H - 18);

      setReady(true);
    };

    if (activeFormat === 'compact') {
      const img = new Image();
      img.onload = () => renderCompact(img);
      img.onerror = () => renderCompact(null);
      img.src = `${BASE_PATH}/portraits/${top.anchor.anchor_id}.jpg`;
    } else {
      const leaders = computeDimensionalLeaders(positions, doubt, ANCHORS);
      const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
      const opp = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);
      const ids = Array.from(
        new Set([
          top.anchor.anchor_id,
          ...leaders.map((l) => l.anchor.anchor_id),
          ...cabinet.map((c) => c.anchor.anchor_id),
          ...(opp.anchor ? [opp.anchor.anchor.anchor_id] : []),
        ])
      );
      const loaded = new Map<string, HTMLImageElement>();
      let remaining = ids.length;
      if (remaining === 0) {
        renderPoster(loaded);
      } else {
        ids.forEach((id) => {
          const im = new Image();
          im.onload = () => {
            loaded.set(id, im);
            remaining -= 1;
            if (remaining === 0) renderPoster(loaded);
          };
          im.onerror = () => {
            remaining -= 1;
            if (remaining === 0) renderPoster(loaded);
          };
          im.src = `${BASE_PATH}/portraits/${id}.jpg`;
        });
      }
    }

    return () => {
      cancelled = true;
    };
  }, [
    top,
    topSystem,
    topMovement,
    modeLabel,
    positions,
    doubt,
    rankedAnchors,
    graftCount,
    responses,
    recalibrationEvents,
    coherence,
    compass.x,
    compass.y,
    meanDoubt,
    locale,
    format,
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
          maxWidth: format === 'poster' ? '100%' : '410px',
          height: 'auto',
          borderRadius: format === 'poster' ? '16px' : '22px',
          boxShadow: '0 24px 60px rgba(47, 50, 47, 0.18)',
          display: 'block',
        }}
      />
    );
  }

  return (
    <div className="oa-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <h3 className="oa-serif" style={{ margin: 0, fontSize: '26px' }}>
            {t.shareTitle}
          </h3>
          <span className="oa-muted" style={{ fontSize: '14px' }}>
            {t.shareDesc}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            className="oa-btn"
            onClick={() => setFormat('compact')}
            style={{
              padding: '7px 14px',
              fontSize: '12.5px',
              background: format === 'compact' ? 'var(--ink)' : 'transparent',
              color: format === 'compact' ? 'var(--site)' : 'var(--ink)',
              borderColor: format === 'compact' ? 'var(--ink)' : 'var(--hair-strong)',
            }}
          >
            {locale === 'it' ? 'Card Compatta' : 'Compact Card'}
          </button>
          <button
            type="button"
            className="oa-btn"
            onClick={() => setFormat('poster')}
            style={{
              padding: '7px 14px',
              fontSize: '12.5px',
              background: format === 'poster' ? 'var(--ink)' : 'transparent',
              color: format === 'poster' ? 'var(--site)' : 'var(--ink)',
              borderColor: format === 'poster' ? 'var(--ink)' : 'var(--hair-strong)',
            }}
          >
            {locale === 'it' ? 'Poster Dossier (NeoAxes)' : 'Full Dossier Poster'}
          </button>
          <button
            type="button"
            className="oa-btn oa-btn-primary"
            disabled={!ready}
            onClick={handleDownloadPng}
          >
            {t.exportPng}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            maxWidth: format === 'poster' ? '100%' : '460px',
            height: 'auto',
            borderRadius: '14px',
            boxShadow: '0 20px 44px rgba(47, 50, 47, 0.16)',
          }}
        />
      </div>
    </div>
  );
}
