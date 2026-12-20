import { useEffect, useRef, useState } from 'react';
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import coreValuesData from '@/data/values/core_values.json';
import subAxesData from '@/data/values/sub_axes.json';
import {
  AnchorMatch,
  AxisDefinition,
  AxisName,
  CORE_AXES_ORDER,
  RecalibrationEvent,
  ResponseRecord,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import {
  computeStructuralTraits,
  computeVectorMatchPct,
  projectToCompass,
} from '@/engine/math/projection';
import {
  CoreValueDef,
  FormOfGovernment,
  SubAxisDef,
  SubAxisDomain,
  SystemVectorRef,
  buildIdealCabinet,
  computeCoreValues,
  computeFarthestOpposites,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT, UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

interface MovementEntry {
  id: string;
  name_en: string;
  name_it: string;
  vector: Partial<Record<AxisName, number>>;
}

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
const MOVEMENTS = movementsData as MovementEntry[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const SOFT_SANS =
  '"Montserrat", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

const DOMAIN_META: Record<SubAxisDomain, { en: string; it: string }> = {
  governance: { en: 'GOVERNANCE & POWER', it: 'GOVERNANCE & POTERE' },
  economy: { en: 'ECONOMY & PROPERTY', it: 'ECONOMIA & PROPRIETÀ' },
  society: { en: 'SOCIETY & JUSTICE', it: 'SOCIETÀ & GIUSTIZIA' },
  future_planet: { en: 'FUTURE & PLANET', it: 'FUTURO & PIANETA' },
};

const DOMAINS: SubAxisDomain[] = ['governance', 'economy', 'society', 'future_planet'];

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

/**
 * Draws a crisp 14x14 vector glyph next to each of the 6 axes on the exportable PNG card.
 */
function drawAxisVectorIcon(
  ctx: CanvasRenderingContext2D,
  axis: AxisName,
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (axis) {
    case 'Sovereignty':
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 4);
      ctx.lineTo(cx - 5, cy - 2);
      ctx.lineTo(cx, cy + 1);
      ctx.lineTo(cx + 5, cy - 2);
      ctx.lineTo(cx + 5, cy + 4);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'Economy':
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx, cy + 3);
      ctx.stroke();
      break;
    case 'Culture':
      ctx.beginPath();
      ctx.arc(cx - 2.2, cy, 4, 0, Math.PI * 2);
      ctx.arc(cx + 2.2, cy, 4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'Progress':
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx + 4, cy);
      ctx.lineTo(cx + 1, cy);
      ctx.lineTo(cx + 1, cy + 6);
      ctx.lineTo(cx - 1, cy + 6);
      ctx.lineTo(cx - 1, cy);
      ctx.lineTo(cx - 4, cy);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'Ecology':
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 4);
      ctx.quadraticCurveTo(cx - 4, cy - 5, cx + 5, cy - 5);
      ctx.quadraticCurveTo(cx + 5, cy + 4, cx - 4, cy + 4);
      ctx.stroke();
      break;
    case 'Justice':
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy - 2);
      ctx.lineTo(cx + 5.5, cy - 2);
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 5);
      ctx.moveTo(cx - 3, cy + 5);
      ctx.lineTo(cx + 3, cy + 5);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawCompassBlock(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  gs: number,
  compass: { x: number; y: number },
  meanDoubt: number,
  isIt: boolean
) {
  const half = gs / 2;
  ctx.fillStyle = 'rgba(167, 139, 250, 0.2)';
  ctx.fillRect(gx, gy, half, half);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
  ctx.fillRect(gx + half, gy, half, half);
  ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
  ctx.fillRect(gx, gy + half, half, half);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
  ctx.fillRect(gx + half, gy + half, half, half);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(gx, gy, gs, gs);
  ctx.beginPath();
  ctx.moveTo(gx + half, gy);
  ctx.lineTo(gx + half, gy + gs);
  ctx.moveTo(gx, gy + half);
  ctx.lineTo(gx + gs, gy + half);
  ctx.stroke();

  ctx.fillStyle = '#B5BCB2';
  ctx.font = '10.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isIt ? 'CENTRALIZZATO' : 'CENTRALIZED', gx + half, gy - 10);
  ctx.fillText(isIt ? 'DISTRIBUITO' : 'DISTRIBUTED', gx + half, gy + gs + 18);
  ctx.textAlign = 'right';
  ctx.fillText(isIt ? 'COMUNI' : 'COMMONS', gx - 10, gy + half + 3);
  ctx.textAlign = 'left';
  ctx.fillText(isIt ? 'MERCATI' : 'MARKETS', gx + gs + 10, gy + half + 3);

  // Standard orientation: Centralized (-Y) at TOP, Distributed (+Y) at BOTTOM
  const ux = gx + ((compass.x + 100) / 200) * gs;
  const uy = gy + ((compass.y + 100) / 200) * gs;
  const haloR = Math.max(10, (meanDoubt / 100) * 32);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(ux, uy, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.fillStyle = '#181A18';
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
      sy = (img.naturalHeight - sh) * 0.14;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  ctx.restore();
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
  const [format, setFormat] = useState<'compact' | 'poster'>(
    previewOnly ? 'compact' : defaultFormat
  );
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

    const activeFormat = previewOnly ? 'compact' : format;
    const isIt = locale === 'it';
    let cancelled = false;

    const cardBg =
      compass.x < 0 && compass.y >= 0
        ? '#1E3A2F'
        : compass.x >= 0 && compass.y >= 0
        ? '#1E2D40'
        : compass.x < 0 && compass.y < 0
        ? '#34234A'
        : '#3D2E1A';

    const renderCompact = (portrait: HTMLImageElement | null) => {
      if (cancelled) return;
      const W = 840;
      const H = 1140;
      canvas.width = W;
      canvas.height = H;

      ctx.fillStyle = cardBg;
      drawRoundedRect(ctx, 0, 0, W, H, 28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(211, 216, 209, 0.16)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 1, 1, W - 2, H - 2, 27);
      ctx.stroke();

      ctx.fillStyle = '#D3D8D1';
      ctx.font = `700 20px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 48, 56);
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${isIt ? 'RISULTATO' : 'MY RESULT'} · ${modeLabel.toUpperCase()}`,
        W - 48,
        54
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(top.anchor.school_of_thought.toUpperCase(), 48, 102);
      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 38px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.label, 34), 48, 148);

      const lx = 48;
      const ly = 180;
      const pw = 310;
      const ph = 330;
      drawPortraitCover(ctx, portrait, lx, ly, pw, ph, 18);

      const pGrad = ctx.createLinearGradient(lx, ly + ph - 165, lx, ly + ph);
      pGrad.addColorStop(0, 'rgba(20, 22, 20, 0)');
      pGrad.addColorStop(1, 'rgba(20, 22, 20, 0.94)');
      ctx.fillStyle = pGrad;
      drawRoundedRect(ctx, lx, ly + ph - 165, pw, 165, 18);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 32px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, lx + 20, ly + ph - 76);
      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(
        isIt ? 'PENSATORE PIÙ COMPATIBILE' : 'MOST COMPATIBLE THINKER',
        lx + 20,
        ly + ph - 56
      );
      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.fillText(top.anchor.thinker_name, lx + 20, ly + ph - 30);
      ctx.fillStyle = '#B5BCB2';
      ctx.font = `13px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_role, 34), lx + 20, ly + ph - 11);

      const t3y = ly + ph + 18;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, lx, t3y, pw, 186, 16);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(isIt ? 'PENSATORI PIÙ VICINI' : 'CLOSEST THINKERS', lx + 18, t3y + 26);

      rankedAnchors.slice(0, 3).forEach((m, idx) => {
        const rowY = t3y + 58 + idx * 44;
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 14.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${m.anchor.thinker_name}`, lx + 18, rowY);
        ctx.fillStyle = '#9FA59D';
        ctx.font = `11.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(m.anchor.label, 28), lx + 18, rowY + 16);
        ctx.fillStyle = '#D3D8D1';
        ctx.font = '700 14px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(m.confidenceScore)}%`, lx + pw - 18, rowY + 4);
        ctx.textAlign = 'left';
      });

      const cby = t3y + 202;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, lx, cby, pw, 194, 16);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(
        isIt ? 'SISTEMA & MOVIMENTO AFFINI' : 'CLOSEST SYSTEM & MOVEMENT',
        lx + 18,
        cby + 28
      );
      if (topSystem) {
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 14px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topSystem.name_it : topSystem.name_en, 24), lx + 18, cby + 58);
        ctx.textAlign = 'right';
        ctx.font = '700 13.5px ui-monospace, monospace';
        ctx.fillText(`${Math.round(topSystem.fitPct)}%`, lx + pw - 18, cby + 58);
        ctx.textAlign = 'left';
      }
      if (topMovement) {
        ctx.fillStyle = '#B5BCB2';
        ctx.font = `13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topMovement.name_it : topMovement.name_en, 26), lx + 18, cby + 84);
        ctx.textAlign = 'right';
        ctx.font = '700 13px ui-monospace, monospace';
        ctx.fillText(`${Math.round(topMovement.fitPct)}%`, lx + pw - 18, cby + 84);
        ctx.textAlign = 'left';
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.moveTo(lx + 18, cby + 106);
      ctx.lineTo(lx + pw - 18, cby + 106);
      ctx.stroke();
      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 22px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(coherence)}% ${isIt ? 'Coerenza' : 'Coherence'}`, lx + 18, cby + 142);
      ctx.fillStyle = '#B5BCB2';
      ctx.font = `13px ${SOFT_SANS}`;
      ctx.fillText(
        isIt
          ? `${graftCount} ${graftCount === 1 ? 'innesto' : 'innesti'} di revisione`
          : `${graftCount} revision ${graftCount === 1 ? 'graft' : 'grafts'} recorded`,
        lx + 18,
        cby + 168
      );

      const rx = 396;
      const rw = 396;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, rx, ly, rw, 376, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'I TUOI 6 ASSI' : 'YOUR 6 AXES', rx + 22, ly + 32);

      const barColors = ['#34D399', '#FB7185', '#38BDF8', '#A78BFA', '#4ADE80', '#FBBF24'];
      CORE_AXES_ORDER.forEach((axisName, idx) => {
        const val = positions[idx] ?? 0;
        const def = AXES_DEF.get(axisName);
        const itDef = isIt ? AXIS_IT[axisName] : null;
        const displayAxis = itDef ? itDef.name : axisName;
        const pole =
          val >= 0
            ? itDef?.positive_pole ?? def?.positive_pole
            : itDef?.negative_pole ?? def?.negative_pole;
        const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
        const rowY = ly + 72 + idx * 49;
        const color = barColors[idx % barColors.length]!;

        drawAxisVectorIcon(ctx, axisName, rx + 30, rowY - 5, color);
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 13px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc(`${displayAxis} · ${pole ?? ''}`, 30), rx + 46, rowY);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13.5px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${pct}%`, rx + rw - 22, rowY);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        drawRoundedRect(ctx, rx + 22, rowY + 9, rw - 44, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = color;
        drawRoundedRect(ctx, rx + 22, rowY + 9, Math.max(10, ((rw - 44) * pct) / 100), 7, 3.5);
        ctx.fill();
      });

      const compY = ly + 394;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      drawRoundedRect(ctx, rx, compY, rw, 336, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'COMPASSO POLITICO' : 'POLITICAL COMPASS', rx + 22, compY + 30);
      drawCompassBlock(ctx, rx + (rw - 220) / 2, compY + 62, 220, compass, meanDoubt, isIt);

      ctx.strokeStyle = 'rgba(211, 216, 209, 0.14)';
      ctx.beginPath();
      ctx.moveTo(48, H - 72);
      ctx.lineTo(W - 48, H - 72);
      ctx.stroke();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('OPENAXES · OPEN SOURCE DIAGNOSTIC', 48, H - 38);
      ctx.textAlign = 'right';
      ctx.fillText('LEXP-HUB.GITHUB.IO/OPENAXES', W - 48, H - 38);

      setReady(true);
    };

    const renderPoster = (portraitMap: Map<string, HTMLImageElement>) => {
      if (cancelled) return;
      const W = 1600;
      const H = 2150;
      canvas.width = W;
      canvas.height = H;

      const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
      const topGov = rankedGovs[0];
      const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
      const subAxes = computeSubAxes(positions, doubt, responses, SUB_AXES);
      const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
      const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);
      const deepCount = responses.filter((r) => r.tier >= 2).length;
      const traits = computeStructuralTraits(doubt, responses.length, deepCount, graftCount);

      ctx.fillStyle = cardBg;
      drawRoundedRect(ctx, 0, 0, W, H, 32);
      ctx.fill();
      ctx.strokeStyle = 'rgba(211, 216, 209, 0.18)';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 2, 2, W - 4, H - 4, 30);
      ctx.stroke();

      // Top Header Banner
      ctx.fillStyle = '#D3D8D1';
      ctx.font = `700 26px ${SOFT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillText('OpenAxes', 64, 68);
      ctx.fillStyle = '#9FA59D';
      ctx.font = '15px ui-monospace, monospace';
      ctx.fillText(
        isIt ? '· DOSSIER EPISTEMICO COMPLETO' : '· FULL EPISTEMIC DOSSIER',
        214,
        67
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = '#D3D8D1';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillText(
        `${modeLabel.toUpperCase()} · ${Math.round(coherence)}% ${isIt ? 'COERENZA' : 'COHERENCE'} · ${graftCount} ${isIt ? 'INNESTI' : 'GRAFTS'}`,
        W - 64,
        67
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = '#9FA59D';
      ctx.font = '14px ui-monospace, monospace';
      ctx.fillText(top.anchor.school_of_thought.toUpperCase(), 64, 122);
      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 54px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.label, 42), 64, 178);

      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(64, 204);
      ctx.lineTo(W - 64, 204);
      ctx.stroke();

      // ROW 1: 3 Columns (y=232..950)
      const r1y = 232;
      const colGap = 28;
      const colW = (W - 128 - colGap * 2) / 3; // ~472px each
      const c1x = 64;
      const c2x = c1x + colW + colGap;
      const c3x = c2x + colW + colGap;

      // Col 1: Portrait + Top 3 + Farthest Opposite
      const ph = 356;
      drawPortraitCover(ctx, portraitMap.get(top.anchor.anchor_id) ?? null, c1x, r1y, colW, ph, 20);
      const grad = ctx.createLinearGradient(c1x, r1y + ph - 170, c1x, r1y + ph);
      grad.addColorStop(0, 'rgba(15,18,16,0)');
      grad.addColorStop(1, 'rgba(15,18,16,0.95)');
      ctx.fillStyle = grad;
      drawRoundedRect(ctx, c1x, r1y + ph - 170, colW, 170, 20);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 38px ${SOFT_SANS}`;
      ctx.fillText(`${Math.round(top.confidenceScore)}%`, c1x + 24, r1y + ph - 82);
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'PENSATORE PIÙ COMPATIBILE' : 'MOST COMPATIBLE THINKER', c1x + 24, r1y + ph - 60);
      ctx.fillStyle = '#F3F5F1';
      ctx.font = `700 28px ${SOFT_SANS}`;
      ctx.fillText(top.anchor.thinker_name, c1x + 24, r1y + ph - 30);
      ctx.fillStyle = '#B5BCB2';
      ctx.font = `14px ${SOFT_SANS}`;
      ctx.fillText(trunc(top.anchor.thinker_role, 46), c1x + 24, r1y + ph - 11);

      // Top 3 Thinkers
      const b2y = r1y + ph + 20;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      drawRoundedRect(ctx, c1x, b2y, colW, 198, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'PENSATORI PIÙ VICINI' : 'TOP 3 THINKERS', c1x + 22, b2y + 30);
      rankedAnchors.slice(0, 3).forEach((m, idx) => {
        const ry = b2y + 66 + idx * 46;
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 17px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${m.anchor.thinker_name}`, c1x + 22, ry);
        ctx.fillStyle = '#9FA59D';
        ctx.font = `13px ${SOFT_SANS}`;
        ctx.fillText(trunc(m.anchor.label, 36), c1x + 22, ry + 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 16px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(m.confidenceScore)}%`, c1x + colW - 22, ry + 4);
        ctx.textAlign = 'left';
      });

      // Farthest Opposite
      const oppY = b2y + 216;
      ctx.fillStyle = 'rgba(184, 93, 59, 0.16)';
      drawRoundedRect(ctx, c1x, oppY, colW, 126, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, c1x, oppY, colW, 126, 18);
      ctx.stroke();
      ctx.fillStyle = '#FCA5A5';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'POLO OPPOSTO' : 'FARTHEST OPPOSITE', c1x + 22, oppY + 28);
      if (opposites.anchor) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 20px ${SOFT_SANS}`;
        ctx.fillText(trunc(opposites.anchor.anchor.label, 30), c1x + 22, oppY + 60);
        ctx.fillStyle = '#FECACA';
        ctx.font = `14px ${SOFT_SANS}`;
        ctx.fillText(opposites.anchor.anchor.thinker_name, c1x + 22, oppY + 84);
        ctx.textAlign = 'right';
        ctx.font = '700 18px ui-monospace, monospace';
        ctx.fillStyle = '#FCA5A5';
        ctx.fillText(
          `${opposites.anchorDivergencePct}% ${isIt ? 'DISTANZA' : 'APART'}`,
          c1x + colW - 22,
          oppY + 60
        );
        ctx.textAlign = 'left';
      }
      if (opposites.system) {
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `12.5px ${SOFT_SANS}`;
        ctx.fillText(
          `${isIt ? 'Sistema opposto:' : 'Farthest system:'} ${trunc(isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en, 28)} (${opposites.systemDivergencePct}%)`,
          c1x + 22,
          oppY + 108
        );
      }

      // Col 2: 6 Core Axes + Ideal Form of Government
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      drawRoundedRect(ctx, c2x, r1y, colW, 412, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'I TUOI 6 ASSI PRINCIPALI' : 'YOUR 6 CORE AXES', c2x + 24, r1y + 32);

      const barColors = ['#34D399', '#FB7185', '#38BDF8', '#A78BFA', '#4ADE80', '#FBBF24'];
      CORE_AXES_ORDER.forEach((axisName, idx) => {
        const val = positions[idx] ?? 0;
        const dVal = doubt[idx] ?? 100;
        const def = AXES_DEF.get(axisName);
        const itDef = isIt ? AXIS_IT[axisName] : null;
        const displayAxis = itDef ? itDef.name : axisName;
        const pole =
          val >= 0
            ? itDef?.positive_pole ?? def?.positive_pole
            : itDef?.negative_pole ?? def?.negative_pole;
        const pct = Math.round(((Math.abs(val) + 100) / 200) * 100);
        const rowY = r1y + 76 + idx * 54;
        const color = barColors[idx % barColors.length]!;

        drawAxisVectorIcon(ctx, axisName, c2x + 32, rowY - 5, color);
        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 14.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(trunc(`${displayAxis} · ${pole ?? ''}`, 31), c2x + 48, rowY);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 14px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${pct}%`, c2x + colW - 24, rowY);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        drawRoundedRect(ctx, c2x + 24, rowY + 10, colW - 48, 8, 4);
        ctx.fill();
        ctx.fillStyle = color;
        drawRoundedRect(ctx, c2x + 24, rowY + 10, Math.max(12, ((colW - 48) * pct) / 100), 8, 4);
        ctx.fill();

        ctx.fillStyle = '#9FA59D';
        ctx.font = '10.5px ui-monospace, monospace';
        ctx.fillText(`P=${val >= 0 ? '+' : ''}${val.toFixed(0)} · D=${dVal.toFixed(0)}%`, c2x + 24, rowY + 30);
      });

      // Ideal Form of Government card
      const govY = r1y + 432;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      drawRoundedRect(ctx, c2x, govY, colW, 286, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'FORMA DI GOVERNO IDEALE' : 'IDEAL FORM OF GOVERNMENT', c2x + 24, govY + 30);
      if (topGov) {
        ctx.fillStyle = '#34D399';
        ctx.font = '700 12px ui-monospace, monospace';
        ctx.fillText(
          `${(isIt ? topGov.government.category_it : topGov.government.category_en).toUpperCase()} · ${Math.round(topGov.fitPct)}% FIT`,
          c2x + 24,
          govY + 58
        );
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 22px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topGov.government.name_it : topGov.government.name_en, 30), c2x + 24, govY + 90);
        ctx.fillStyle = '#D3D8D1';
        ctx.font = `13.5px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topGov.government.institutions_it : topGov.government.institutions_en, 54), c2x + 24, govY + 126);
        ctx.fillStyle = '#9FA59D';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(isIt ? 'CONTRAPPESI COSTITUZIONALI' : 'CHECKS & LIMITS', c2x + 24, govY + 162);
        ctx.fillStyle = '#D3D8D1';
        ctx.font = `13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topGov.government.checks_it : topGov.government.checks_en, 56), c2x + 24, govY + 186);
        ctx.fillStyle = '#9FA59D';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(isIt ? 'RIFERIMENTI' : 'EXAMPLES', c2x + 24, govY + 220);
        ctx.fillStyle = '#B5BCB2';
        ctx.font = `13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topGov.government.examples_it : topGov.government.examples_en, 56), c2x + 24, govY + 244);
      }

      // Col 3: 2D Compass + Closest System/Movement + Traits
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      drawRoundedRect(ctx, c3x, r1y, colW, 392, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'COMPASSO POLITICO 2D' : '2D POLITICAL COMPASS', c3x + 24, r1y + 32);
      drawCompassBlock(ctx, c3x + (colW - 250) / 2, r1y + 82, 250, compass, meanDoubt, isIt);

      const sysY = r1y + 412;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      drawRoundedRect(ctx, c3x, sysY, colW, 306, 18);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(isIt ? 'PAESE / SISTEMA & MOVIMENTO' : 'CLOSEST SYSTEM & MOVEMENT', c3x + 24, sysY + 32);

      if (topSystem) {
        ctx.fillStyle = '#9FA59D';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(isIt ? 'SISTEMA PIÙ VICINO' : 'CLOSEST COUNTRY / SYSTEM', c3x + 24, sysY + 64);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 20px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topSystem.name_it : topSystem.name_en, 28), c3x + 24, sysY + 92);
        ctx.textAlign = 'right';
        ctx.font = '700 18px ui-monospace, monospace';
        ctx.fillText(`${Math.round(topSystem.fitPct)}%`, c3x + colW - 24, sysY + 92);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#B5BCB2';
        ctx.font = `13px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topSystem.system_it : topSystem.system_en, 54), c3x + 24, sysY + 114);
      }

      if (topMovement) {
        ctx.fillStyle = '#9FA59D';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(isIt ? 'MOVIMENTO PIÙ VICINO' : 'CLOSEST MOVEMENT', c3x + 24, sysY + 152);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 18px ${SOFT_SANS}`;
        ctx.fillText(trunc(isIt ? topMovement.name_it : topMovement.name_en, 30), c3x + 24, sysY + 178);
        ctx.textAlign = 'right';
        ctx.font = '700 17px ui-monospace, monospace';
        ctx.fillText(`${Math.round(topMovement.fitPct)}%`, c3x + colW - 24, sysY + 178);
        ctx.textAlign = 'left';
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(c3x + 24, sysY + 206);
      ctx.lineTo(c3x + colW - 24, sysY + 206);
      ctx.stroke();

      ctx.fillStyle = '#9FA59D';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(isIt ? 'TRATTI STRUTTURALI' : 'STRUCTURAL TRAITS', c3x + 24, sysY + 232);
      const traitLine = traits.map((tr) => (isIt ? tr.label_it : tr.label_en)).join('  ◆  ');
      ctx.fillStyle = '#E6EAE4';
      ctx.font = `600 13.5px ${SOFT_SANS}`;
      ctx.fillText(trunc(traitLine || (isIt ? 'Profilo equilibrato' : 'Balanced profile'), 56), c3x + 24, sysY + 260);
      ctx.fillStyle = '#9FA59D';
      ctx.font = '11.5px ui-monospace, monospace';
      ctx.fillText(`X=${compass.x.toFixed(1)}  ·  Y=${compass.y.toFixed(1)}  ·  D̄=${meanDoubt.toFixed(0)}%`, c3x + 24, sysY + 286);

      // ROW 2: 10 Core Values (y=986..1350)
      const r2y = 986;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      drawRoundedRect(ctx, 64, r2y, W - 128, 366, 20);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(isIt ? '10 VALORI FONDAMENTALI' : '10 CORE VALUES', 92, r2y + 34);

      const vColW = (W - 128 - 84) / 2;
      coreValues.forEach((cv, idx) => {
        const col = idx < 5 ? 0 : 1;
        const row = idx % 5;
        const vx = 92 + col * (vColW + 28);
        const vy = r2y + 74 + row * 56;
        const domPos = cv.score >= 0;
        const domPct = domPos ? cv.pct : 100 - cv.pct;
        const domLbl = domPos
          ? isIt ? cv.def.pos_label_it : cv.def.pos_label_en
          : isIt ? cv.def.neg_label_it : cv.def.neg_label_en;

        ctx.fillStyle = '#E6EAE4';
        ctx.font = `600 14.5px ${SOFT_SANS}`;
        ctx.textAlign = 'left';
        ctx.fillText(isIt ? cv.def.name_it : cv.def.name_en, vx, vy);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${domPct}% ${domLbl}`, vx + vColW, vy);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        drawRoundedRect(ctx, vx, vy + 9, vColW, 9, 4.5);
        ctx.fill();

        const barStart = domPos ? vx + vColW / 2 : vx + (vColW * cv.pct) / 100;
        const barW = Math.max(4, (vColW * Math.abs(cv.pct - 50)) / 100);
        ctx.fillStyle = cv.def.color;
        drawRoundedRect(ctx, barStart, vy + 9, barW, 9, 4.5);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(vx + vColW / 2 - 1, vy + 7, 2, 13);

        ctx.fillStyle = '#9FA59D';
        ctx.font = '10.5px ui-monospace, monospace';
        ctx.fillText(isIt ? cv.def.neg_label_it : cv.def.neg_label_en, vx, vy + 31);
        ctx.textAlign = 'right';
        ctx.fillText(isIt ? cv.def.pos_label_it : cv.def.pos_label_en, vx + vColW, vy + 31);
        ctx.textAlign = 'left';
      });

      // ROW 3: 12 Sub-Axes in 2x2 grid (y=1380..1760)
      const r3y = 1380;
      const domW = (W - 128 - 24) / 2;
      const domH = 180;
      DOMAINS.forEach((domain, dIdx) => {
        const col = dIdx % 2;
        const row = Math.floor(dIdx / 2);
        const dx = 64 + col * (domW + 24);
        const dy = r3y + row * (domH + 20);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        drawRoundedRect(ctx, dx, dy, domW, domH, 18);
        ctx.fill();

        ctx.fillStyle = '#9FA59D';
        ctx.font = '11.5px ui-monospace, monospace';
        ctx.fillText(isIt ? DOMAIN_META[domain].it : DOMAIN_META[domain].en, dx + 22, dy + 28);

        const items = subAxes.filter((s) => s.def.domain === domain);
        items.forEach((sa, sIdx) => {
          const sy = dy + 58 + sIdx * 42;
          const innerW = domW - 44;
          ctx.fillStyle = '#E6EAE4';
          ctx.font = `600 13.5px ${SOFT_SANS}`;
          ctx.textAlign = 'left';
          ctx.fillText(isIt ? sa.def.name_it : sa.def.name_en, dx + 22, sy);
          ctx.fillStyle = '#D3D8D1';
          ctx.font = '700 12px ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`${sa.score >= 0 ? '+' : ''}${sa.score.toFixed(0)}`, dx + domW - 22, sy);
          ctx.textAlign = 'left';

          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          drawRoundedRect(ctx, dx + 22, sy + 7, innerW, 7, 3.5);
          ctx.fill();
          const bStart = sa.score >= 0 ? dx + 22 + innerW / 2 : dx + 22 + (innerW * sa.pct) / 100;
          const bW = Math.max(4, (innerW * Math.abs(sa.pct - 50)) / 100);
          ctx.fillStyle = sa.def.color;
          drawRoundedRect(ctx, bStart, sy + 7, bW, 7, 3.5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.fillRect(dx + 22 + innerW / 2 - 1, sy + 5, 2, 11);
        });
      });

      // ROW 4: Ideal Cabinet — 5 columns (y=1792..2038)
      const r4y = 1792;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      drawRoundedRect(ctx, 64, r4y, W - 128, 246, 20);
      ctx.fill();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(
        isIt ? 'GOVERNO IDEALE · 5 MINISTERI' : 'IDEAL CABINET · 5 PORTFOLIOS',
        92,
        r4y + 34
      );

      const cabGap = 18;
      const cabW = (W - 128 - 56 - cabGap * 4) / 5;
      cabinet.forEach((seat, idx) => {
        const sx = 92 + idx * (cabW + cabGap);
        const sy = r4y + 56;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        drawRoundedRect(ctx, sx, sy, cabW, 166, 14);
        ctx.fill();

        drawPortraitCover(ctx, portraitMap.get(seat.anchor.anchor_id) ?? null, sx + 14, sy + 14, 62, 62, 10);

        ctx.fillStyle = '#34D399';
        ctx.font = '700 17px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(seat.confidenceScore)}%`, sx + cabW - 14, sy + 42);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#9FA59D';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(trunc((isIt ? seat.title_it : seat.title_en).toUpperCase(), 24), sx + 14, sy + 100);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 16px ${SOFT_SANS}`;
        ctx.fillText(trunc(seat.anchor.thinker_name, 20), sx + 14, sy + 124);
        ctx.fillStyle = '#B5BCB2';
        ctx.font = `12px ${SOFT_SANS}`;
        ctx.fillText(trunc(seat.anchor.label, 24), sx + 14, sy + 146);
      });

      // Footer
      ctx.strokeStyle = 'rgba(211,216,209,0.16)';
      ctx.beginPath();
      ctx.moveTo(64, H - 76);
      ctx.lineTo(W - 64, H - 76);
      ctx.stroke();
      ctx.fillStyle = '#9FA59D';
      ctx.font = '13px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('OPENAXES · OPEN SOURCE UNIVERSAL DIAGNOSTIC', 64, H - 40);
      ctx.textAlign = 'right';
      ctx.fillText('LEXP-HUB.GITHUB.IO/OPENAXES', W - 64, H - 40);

      setReady(true);
    };

    if (activeFormat === 'compact') {
      const img = new Image();
      img.onload = () => renderCompact(img);
      img.onerror = () => renderCompact(null);
      img.src = `${BASE_PATH}/portraits/${top.anchor.anchor_id}.jpg`;
    } else {
      const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
      const ids = Array.from(new Set([top.anchor.anchor_id, ...cabinet.map((c) => c.anchor.anchor_id)]));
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
    previewOnly,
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
          maxWidth: '410px',
          height: 'auto',
          borderRadius: '22px',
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
            {locale === 'it' ? 'Poster Completo (Dossier)' : 'Full Dossier Poster'}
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
            borderRadius: '18px',
            boxShadow: '0 20px 44px rgba(47, 50, 47, 0.18)',
          }}
        />
      </div>
    </div>
  );
}
