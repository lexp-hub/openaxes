/**
 * @fileoverview Screenshot-style vector-SVG A4 PDF Report generator for OpenAxes.
 *
 * Renders the `/results` page faithfully as a standalone print-optimized HTML5
 * document with pure inline vector SVGs on the signature sage canvas (`#D3D8D1`)
 * and crisp white rounded cards (`#FFFFFF`, `border-radius: 16px`,
 * `1px solid #DCDFD9`). Intentionally omits the interactive Reasoning Tree and
 * verbose premise log so the exported PDF mirrors a clean visual snapshot of
 * the final diagnostic dossier.
 *
 * Printing uses a clean hidden iframe with `@page { size: A4; margin: 7mm; }`
 * and `print-color-adjust: exact` (zero external dependencies, 100% offline).
 */
import theoreticalAnchors from '@/data/anchors/theoretical_anchors.json';
import coreAxes from '@/data/axes/core_axes.json';
import systemsData from '@/data/countries/systems.json';
import governmentsData from '@/data/governments/forms_of_government.json';
import movementsData from '@/data/movements/movements.json';
import conflictsData from '@/data/values/conflicts.json';
import coreValuesData from '@/data/values/core_values.json';
import policyIssuesData from '@/data/values/policy_issues.json';
import subAxesData from '@/data/values/sub_axes.json';
import type { ArchivedTestResult } from '@/engine/catalog/history';
import { renderFlagSvgString } from '@/engine/flags/flagRenderer';
import {
  AnchorMatch,
  AxisDefinition,
  AxisName,
  CORE_AXES_ORDER,
  CompassPoint,
  RecalibrationEvent,
  ResponseRecord,
  TestMode,
  TheoreticalAnchor,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { StructuralTrait, projectToCompass } from '@/engine/math/projection';
import { AXIS_INDEX_MAP, createPositionVector } from '@/engine/math/vector';
import {
  ConflictCategory,
  ConflictDef,
  ConflictSide,
  CoreValueDef,
  EmblemIcon,
  FormOfGovernment,
  IdeologyEmblem,
  MovementVectorRef,
  PolicyIssueDef,
  SubAxisDef,
  SubAxisDomain,
  SystemVectorRef,
  buildIdealCabinet,
  computeConflictStances,
  computeCoreValues,
  computeDimensionalLeaders,
  computeDimensionalMovements,
  computeDimensionalStates,
  computeFarthestOpposites,
  computeIdentityEmblems,
  computePolicyIssues,
  computeSubAxes,
  rankFormsOfGovernment,
} from '@/engine/math/projectionsExtended';
import { AXIS_IT, RECAL_IT } from '@/i18n/translations';
import type { Locale } from '@/i18n/useLocale';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const AXES = coreAxes as AxisDefinition[];
const SYSTEMS = systemsData as SystemVectorRef[];
const MOVEMENTS = movementsData as MovementVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const CONFLICTS = conflictsData as ConflictDef[];

const AXIS_COLORS: Record<AxisName, string> = {
  Sovereignty: '#2563EB',
  Economy: '#DC2626',
  Culture: '#059669',
  Progress: '#7C3AED',
  Ecology: '#16A34A',
  Justice: '#D97706',
};

const TILE_COLORS = [
  '#B91C1C', '#374151', '#B45309', '#1D4ED8', '#047857', '#7E22CE',
  '#BE185D', '#0F766E', '#4338CA', '#334155', '#DB2777', '#0D9488',
  '#D97706', '#DC2626', '#6D28D9', '#0284C7', '#15803D', '#9A3412',
  '#1E40AF', '#7C2D12', '#4D7C0F', '#9F1239', '#0E7490', '#475569',
  '#6B21A8', '#A16207', '#1D4B3B', '#B91C1C', '#0369A1', '#3F6212',
];

const DOMAIN_META: Record<SubAxisDomain, { en: string; it: string }> = {
  governance: { en: 'Governance & Power', it: 'Governance e Potere' },
  economy: { en: 'Economy & Property', it: 'Economia e Proprietà' },
  society: { en: 'Society & Justice', it: 'Società e Giustizia' },
  future_planet: { en: 'Future & Planet', it: 'Futuro e Pianeta' },
};

const MODE_LABELS: Record<TestMode, string> = {
  bodhi: 'Bodhi',
  irminsul: 'Irminsul',
  yggdrasil: 'Yggdrasil',
};

export interface PdfReportInput {
  locale: Locale;
  mode: TestMode;
  positions: Float64Array;
  doubt: Float64Array;
  coherence: number;
  compass: CompassPoint;
  rankedAnchors: AnchorMatch[];
  traits: StructuralTrait[];
  responses: readonly ResponseRecord[];
  recalibrationEvents: readonly RecalibrationEvent[];
  conflictOverrides?: Record<string, ConflictSide>;
  archiveResults?: readonly ArchivedTestResult[];
  portraitDataUrl?: string | null;
  portraitMap?: Record<string, string>;
}

function esc(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function portraitAvatar(
  anchor: TheoreticalAnchor,
  size: number,
  radius: string,
  portraitMap: Record<string, string>,
  fallbackDataUrl?: string | null,
  borderStyle = '1px solid #E5E7EB'
): string {
  const src = portraitMap[anchor.anchor_id] ?? fallbackDataUrl ?? null;
  if (src) {
    return `<img src="${src}" alt="${esc(anchor.thinker_name)}" width="${size}" height="${size}" style="width:${size}px;height:${size}px;border-radius:${radius};object-fit:cover;object-position:top center;flex-shrink:0;display:block;border:${borderStyle}"/>`;
  }
  const fontSize = Math.max(9, Math.round(size * 0.34));
  return `<div style="width:${size}px;height:${size}px;border-radius:${radius};background:#1D4B3B;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${fontSize}px;flex-shrink:0;border:${borderStyle}">${esc(initials(anchor.thinker_name))}</div>`;
}

function miniFlagSvg(id: string | undefined, colors?: string[], w = 26, h = 17): string {
  return renderFlagSvgString(id, colors, w, h);
}

function emblemIconPaths(icon: EmblemIcon, color: string): string {
  switch (icon) {
    case 'scales':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v17M5 7h14M5 7l-2.5 6h5L5 7ZM19 7l-2.5 6h5L19 7ZM8 20h8"/></g>`;
    case 'sprout':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V11M12 13C12 8.5 8 6 4 6c0 4 2.5 7 8 7ZM12 11c0-4.5 4-7 8-7 0 4-2.5 7-8 7ZM7 21h10"/></g>`;
    case 'crown':
      return `<path d="M3 17l2-10 5 4 2-6 2 6 5-4 2 10H3ZM3 20h18" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'cog':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></g>`;
    case 'globe':
      return `<g fill="none" stroke="${color}" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></g>`;
    case 'flag':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4M6 4h12l-2.5 4.5L18 13H6"/></g>`;
    case 'shield':
      return `<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'handshake':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l4-4 4 4 4-4 4 4M8 14l4 4 4-4"/></g>`;
    case 'landmark':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 21 8 3 8 12 3"/><path d="M6 11v6M10 11v6M14 11v6M18 11v6M3 20h18"/></g>`;
    case 'zap':
      return `<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'compass':
      return `<g fill="none" stroke="${color}" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="16 8 10 10 8 16 14 14 16 8"/></g>`;
    case 'users':
      return `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.2"/><path d="M17 19a4 4 0 0 0-1-3"/></g>`;
    case 'hexagon':
      return `<polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'sparkles':
      return `<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'yin':
      return '';
  }
}

function emblemSvg(em: IdeologyEmblem, size = 48): string {
  if (em.icon === 'yin') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" style="display:block;border-radius:999px;border:1.5px solid rgba(17,24,39,0.2)">
      <path d="M24 0a24 24 0 0 1 0 48 12 12 0 0 1 0-24 12 12 0 0 0 0-24Z" fill="#FFFFFF"/>
      <path d="M24 0a24 24 0 0 0 0 48 12 12 0 0 0 0-24 12 12 0 0 1 0-24Z" fill="#111827"/>
      <circle cx="24" cy="12" r="3.4" fill="#FFFFFF"/>
      <circle cx="24" cy="36" r="3.4" fill="#111827"/>
    </svg>`;
  }
  const splitBg = em.secondaryBg
    ? `<polygon points="0,48 48,0 48,48" fill="${esc(em.secondaryBg)}"/>`
    : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" style="display:block;border-radius:999px;border:1.5px solid rgba(17,24,39,0.18)">
    <defs><clipPath id="pdf-em-${esc(em.id)}"><circle cx="24" cy="24" r="24"/></clipPath></defs>
    <g clip-path="url(#pdf-em-${esc(em.id)})">
      <rect x="0" y="0" width="48" height="48" fill="${esc(em.bg)}"/>
      ${splitBg}
    </g>
    <g transform="translate(12,12)">${emblemIconPaths(em.icon, em.accent)}</g>
  </svg>`;
}

/**
 * 2D Orthogonal Political Compass SVG matching `CompassProjection.tsx` 1:1:
 * - 18×18 bilinear 4-corner gradient (Authority TOP / Liberty BOTTOM)
 * - Subtle ±50 gridlines & center cross axes
 * - Top-5 anchors projected with `projectToCompass` + rounded white pill labels
 * - Doubt halo driven by `computeAggregateMeanDoubt`
 */
function buildCompassSvg(
  positions: Float64Array,
  doubt: Float64Array,
  rankedAnchors: AnchorMatch[],
  isIt: boolean
): string {
  const S = 400;
  const pad = 34;
  const inner = S - pad * 2;
  const toX = (val: number) => pad + ((val + 100) / 200) * inner;
  const toY = (val: number) => pad + ((val + 100) / 200) * inner;

  const steps = 18;
  const cw = inner / steps;
  const tl: [number, number, number] = [235, 92, 118]; // Auth-Left
  const tr: [number, number, number] = [88, 152, 235]; // Auth-Right
  const bl: [number, number, number] = [104, 206, 134]; // Lib-Left
  const br: [number, number, number] = [245, 208, 92]; // Lib-Right

  const gradRects: string[] = [];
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
      gradRects.push(
        `<rect x="${(pad + ix * cw).toFixed(1)}" y="${(pad + iy * cw).toFixed(1)}" width="${(cw + 0.9).toFixed(1)}" height="${(cw + 0.9).toFixed(1)}" fill="rgb(${r},${g},${b})"/>`
      );
    }
  }

  const compass = projectToCompass(positions);
  const meanDoubt = computeAggregateMeanDoubt(doubt);
  const userX = toX(compass.x);
  const userY = toY(compass.y);
  const haloR = Math.max(10, (meanDoubt / 100) * 44);

  const anchorDots = rankedAnchors
    .slice(0, 5)
    .map((m) => {
      const anchorVec = createPositionVector();
      for (const [axis, val] of Object.entries(m.anchor.target_vector)) {
        const idx = AXIS_INDEX_MAP[axis as keyof typeof AXIS_INDEX_MAP];
        if (idx !== undefined && typeof val === 'number') {
          anchorVec[idx] = val;
        }
      }
      const ap = projectToCompass(anchorVec);
      const ax = toX(ap.x);
      const ay = toY(ap.y);
      const shortLbl = m.anchor.thinker_name.split(' ').slice(-1)[0] ?? m.anchor.label.slice(0, 12);
      const estW = Math.max(24, shortLbl.length * 6.0);
      const lx = ax + estW + 16 > pad + inner ? ax - estW - 12 : ax + 7;
      return `<g>
        <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="4" fill="#FFFFFF" stroke="rgba(17,24,39,0.55)" stroke-width="1.2"/>
        <rect x="${(lx - 3).toFixed(1)}" y="${(ay - 7.2).toFixed(1)}" width="${(estW + 6).toFixed(1)}" height="14.4" rx="4" fill="rgba(255,255,255,0.86)"/>
        <text x="${lx.toFixed(1)}" y="${(ay + 3.2).toFixed(1)}" font-size="9.5" font-weight="600" fill="#111827">${esc(shortLbl)}</text>
      </g>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${S} ${S}" width="100%" style="max-width:248px;display:block;flex:1 1 auto;min-width:0" role="img" aria-label="Political Compass">
    <defs><clipPath id="pdf-compass-clip"><rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="10"/></clipPath></defs>
    <g clip-path="url(#pdf-compass-clip)">${gradRects.join('')}</g>
    <line x1="${toX(-50).toFixed(1)}" y1="${pad}" x2="${toX(-50).toFixed(1)}" y2="${pad + inner}" stroke="rgba(255,255,255,0.36)" stroke-width="1"/>
    <line x1="${toX(50).toFixed(1)}" y1="${pad}" x2="${toX(50).toFixed(1)}" y2="${pad + inner}" stroke="rgba(255,255,255,0.36)" stroke-width="1"/>
    <line x1="${pad}" y1="${toY(-50).toFixed(1)}" x2="${pad + inner}" y2="${toY(-50).toFixed(1)}" stroke="rgba(255,255,255,0.36)" stroke-width="1"/>
    <line x1="${pad}" y1="${toY(50).toFixed(1)}" x2="${pad + inner}" y2="${toY(50).toFixed(1)}" stroke="rgba(255,255,255,0.36)" stroke-width="1"/>
    <line x1="${toX(0).toFixed(1)}" y1="${pad}" x2="${toX(0).toFixed(1)}" y2="${pad + inner}" stroke="rgba(17,24,39,0.42)" stroke-width="1.4"/>
    <line x1="${pad}" y1="${toY(0).toFixed(1)}" x2="${pad + inner}" y2="${toY(0).toFixed(1)}" stroke="rgba(17,24,39,0.42)" stroke-width="1.4"/>
    <rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" rx="10" fill="none" stroke="rgba(17,24,39,0.25)" stroke-width="1.25"/>
    ${anchorDots}
    <circle cx="${userX.toFixed(1)}" cy="${userY.toFixed(1)}" r="${haloR.toFixed(1)}" fill="rgba(255,255,255,0.36)" stroke="rgba(17,24,39,0.55)" stroke-width="1.3"/>
    <circle cx="${userX.toFixed(1)}" cy="${userY.toFixed(1)}" r="7.5" fill="#111827" stroke="#FFFFFF" stroke-width="2.4"/>
    <text x="${S / 2}" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#374151">${isIt ? 'CENTRALIZZATO / AUTORITÀ' : 'AUTHORITY / CENTRALIZED'}</text>
    <text x="${S / 2}" y="${S - 11}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#374151">${isIt ? 'DISTRIBUITO / LIBERTÀ' : 'LIBERTY / DISTRIBUTED'}</text>
    <text x="15" y="${S / 2}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#374151" transform="rotate(-90 15 ${S / 2})">${isIt ? 'COMUNI (-X)' : 'COMMONS (-X)'}</text>
    <text x="${S - 12}" y="${S / 2}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#374151" transform="rotate(-90 ${S - 12} ${S / 2})">${isIt ? 'MERCATI (+X)' : 'MARKETS (+X)'}</text>
  </svg>`;
}

/** 6-Axis Polar Radar SVG with epistemic uncertainty envelope. */
function buildRadarSvg(positions: Float64Array, doubt: Float64Array, isIt: boolean): string {
  const S = 270;
  const cx = S / 2;
  const cy = S / 2;
  const R = 84;
  const n = CORE_AXES_ORDER.length;

  const pt = (idx: number, radius: number) => {
    const a = (Math.PI * 2 * idx) / n - Math.PI / 2;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius] as const;
  };
  const ring = (frac: number) =>
    CORE_AXES_ORDER.map((_, i) => pt(i, R * frac).map((v) => v.toFixed(1)).join(',')).join(' ');

  const posPts = CORE_AXES_ORDER.map((_, i) => {
    const norm = ((positions[i] ?? 0) + 100) / 200;
    return pt(i, R * Math.max(0.05, norm)).map((v) => v.toFixed(1)).join(',');
  }).join(' ');

  const outerPts = CORE_AXES_ORDER.map((_, i) => {
    const hi = Math.min(100, (positions[i] ?? 0) + 0.35 * (doubt[i] ?? 0));
    return pt(i, R * ((hi + 100) / 200)).map((v) => v.toFixed(1)).join(',');
  }).join(' ');

  const innerPts = CORE_AXES_ORDER.map((_, i) => {
    const lo = Math.max(-100, (positions[i] ?? 0) - 0.35 * (doubt[i] ?? 0));
    return pt(i, R * ((lo + 100) / 200)).map((v) => v.toFixed(1)).join(',');
  }).join(' ');

  const spokes = CORE_AXES_ORDER.map((axis, i) => {
    const [ex, ey] = pt(i, R);
    const [lx, ly] = pt(i, R + 24);
    const [vx, vy] = pt(i, R * Math.max(0.05, ((positions[i] ?? 0) + 100) / 200));
    const lbl = isIt ? AXIS_IT[axis].name : axis;
    const val = positions[i] ?? 0;
    return `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#CBD5E1" stroke-width="1"/>
      <circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="3.6" fill="${AXIS_COLORS[axis]}" stroke="#FFFFFF" stroke-width="1.3"/>
      <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#111827">${esc(lbl)}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 9).toFixed(1)}" text-anchor="middle" font-size="8" fill="#4B5563">${val >= 0 ? '+' : ''}${val.toFixed(0)}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${S} ${S}" width="100%" style="max-width:255px;display:block;margin:0 auto" role="img" aria-label="6-Axis Polar Radar">
    <polygon points="${ring(1)}" fill="#F6F7F5" stroke="#CBD5E1" stroke-width="1"/>
    <polygon points="${ring(0.75)}" fill="none" stroke="#E2E8F0" stroke-width="0.9"/>
    <polygon points="${ring(0.5)}" fill="none" stroke="#64748B" stroke-width="1" stroke-dasharray="3 2.5"/>
    <polygon points="${ring(0.25)}" fill="none" stroke="#E2E8F0" stroke-width="0.9"/>
    <polygon points="${outerPts}" fill="rgba(29,75,59,0.08)" stroke="#64748B" stroke-width="1" stroke-dasharray="3 2"/>
    <polygon points="${innerPts}" fill="none" stroke="#64748B" stroke-width="0.8" stroke-dasharray="2 2"/>
    <polygon points="${posPts}" fill="rgba(29,75,59,0.22)" stroke="#1D4B3B" stroke-width="2"/>
    ${spokes}
  </svg>`;
}

/** 6 Dual-State Axis Bars rendered as crisp vector SVGs. */
function buildDualStateBarsHtml(positions: Float64Array, doubt: Float64Array, isIt: boolean): string {
  const byName = new Map(AXES.map((a) => [a.name, a]));
  return CORE_AXES_ORDER.map((axisName, idx) => {
    const def = byName.get(axisName);
    const it = isIt ? AXIS_IT[axisName] : null;
    const pos = positions[idx] ?? 0;
    const d = doubt[idx] ?? 100;
    const color = AXIS_COLORS[axisName];
    const posPct = ((pos + 100) / 200) * 100;
    const domPct = Math.round(((Math.abs(pos) + 100) / 200) * 100);
    const domPole =
      pos >= 0
        ? (it?.positive_pole ?? def?.positive_pole ?? '')
        : (it?.negative_pole ?? def?.negative_pole ?? '');
    const halfBand = (d / 200) * 45;
    const bandLeft = Math.max(0, posPct - halfBand);
    const bandW = Math.min(100 - bandLeft, halfBand * 2);
    const fillX = pos >= 0 ? 50 : posPct;
    const fillW = Math.abs(posPct - 50);

    return `<div style="padding:7px 9px;border:1px solid #E5E7EB;border-radius:10px;background:#F6F7F5">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px;font-size:9.3px;gap:6px">
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          <strong style="color:#111827">${esc(it ? it.name : axisName)}</strong>
          <span style="color:${color};font-weight:600;margin-left:4px;font-size:8.2px">${esc(domPole)}</span>
        </span>
        <span style="font-variant-numeric:tabular-nums;white-space:nowrap">
          <strong style="color:#111827">${domPct}%</strong>
          <span style="color:#6B7280;font-size:7.6px"> P${pos >= 0 ? '+' : ''}${pos.toFixed(0)} · D${d.toFixed(0)}%</span>
        </span>
      </div>
      <svg viewBox="0 0 100 6" width="100%" height="7" preserveAspectRatio="none" style="display:block;border-radius:4px;overflow:hidden">
        <rect x="0" y="0" width="100" height="6" fill="#E5E7EB"/>
        <rect x="${bandLeft.toFixed(2)}" y="0" width="${bandW.toFixed(2)}" height="6" fill="${color}" fill-opacity="0.28"/>
        <rect x="${fillX.toFixed(2)}" y="0" width="${fillW.toFixed(2)}" height="6" fill="${color}"/>
        <rect x="49.7" y="0" width="0.6" height="6" fill="#111827"/>
        <circle cx="${posPct.toFixed(2)}" cy="3" r="2.1" fill="#111827" stroke="#FFFFFF" stroke-width="0.6"/>
      </svg>
      <div style="display:flex;justify-content:space-between;font-size:7.2px;color:#6B7280;margin-top:2px">
        <span>${esc(it ? it.negative_pole : (def?.negative_pole ?? ''))}</span>
        <span>${esc(it ? it.positive_pole : (def?.positive_pole ?? ''))}</span>
      </div>
    </div>`;
  }).join('');
}

/**
 * Generates the complete screenshot-style `/results` HTML5 + inline vector SVG
 * A4 PDF report WITHOUT the Reasoning Tree or premise log.
 */
export function buildPrintablePdfReportHtml(input: PdfReportInput): string {
  const {
    locale,
    mode,
    positions,
    doubt,
    coherence,
    compass,
    rankedAnchors,
    traits,
    responses,
    recalibrationEvents,
    conflictOverrides = {},
    archiveResults = [],
    portraitDataUrl,
    portraitMap = {},
  } = input;

  const isIt = locale === 'it';
  const dateStr = new Date().toISOString().slice(0, 10);
  const topAnchor = rankedAnchors[0];

  const rankedGovs = rankFormsOfGovernment(positions, doubt, GOVERNMENTS);
  const topGov = rankedGovs[0];
  const coreValues = computeCoreValues(positions, doubt, CORE_VALUES);
  const subAxes = computeSubAxes(positions, doubt, responses, SUB_AXES);
  const issues = computePolicyIssues(positions, doubt, POLICY_ISSUES);
  const conflicts = computeConflictStances(positions, doubt, CONFLICTS, conflictOverrides);
  const leaders = computeDimensionalLeaders(positions, doubt, ANCHORS);
  const dimStates = computeDimensionalStates(positions, doubt, SYSTEMS);
  const dimMovs = computeDimensionalMovements(positions, doubt, MOVEMENTS);
  const emblems = computeIdentityEmblems(positions);
  const cabinet = buildIdealCabinet(positions, doubt, ANCHORS);
  const opposites = computeFarthestOpposites(positions, doubt, ANCHORS, SYSTEMS);

  const compassSvg = buildCompassSvg(positions, doubt, rankedAnchors, isIt);
  const radarSvg = buildRadarSvg(positions, doubt, isIt);
  const dualBarsHtml = buildDualStateBarsHtml(positions, doubt, isIt);

  const compassVBars = [
    { val: positions[2] ?? 0, topLbl: 'TRAD', botLbl: 'PROG', topC: '#3B82F6', botC: '#10B981' },
    { val: positions[1] ?? 0, topLbl: 'COLL', botLbl: 'MKT', topC: '#EF4444', botC: '#0EA5E9' },
    { val: positions[4] ?? 0, topLbl: 'IND', botLbl: 'ECO', topC: '#6B7280', botC: '#22C55E' },
  ];
  const compassVBarsHtml = compassVBars
    .map((vb) => {
      const pct = ((vb.val + 100) / 200) * 100;
      const tickY = Math.max(2, Math.min(132, (pct / 100) * 134));
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px">
        <span style="font-size:6.6px;font-weight:700;color:#4B5563">${vb.topLbl}</span>
        <svg width="16" height="134" viewBox="0 0 16 134" style="display:block">
          <defs><linearGradient id="pdf-vb-${vb.topLbl}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${vb.topC}"/><stop offset="100%" stop-color="${vb.botC}"/></linearGradient></defs>
          <rect x="3" y="0" width="10" height="134" rx="5" fill="url(#pdf-vb-${vb.topLbl})"/>
          <rect x="0.8" y="${(tickY - 2).toFixed(1)}" width="14.4" height="4" rx="1.5" fill="#111827" stroke="#FFFFFF" stroke-width="1"/>
        </svg>
        <span style="font-size:6.6px;font-weight:700;color:#4B5563">${vb.botLbl}</span>
      </div>`;
    })
    .join('');

  const econVal = positions[1] ?? 0;
  const cultVal = positions[2] ?? 0;
  const compassFamily =
    compass.x < 0 && compass.y >= 0
      ? isIt ? 'Comuni Distribuiti' : 'Distributed Commons'
      : compass.x < 0 && compass.y < 0
      ? isIt ? 'Sinistra Central.' : 'Centralized Left'
      : compass.x >= 0 && compass.y >= 0
      ? isIt ? 'Mercato Libero' : 'Distributed Markets'
      : isIt ? 'Ordine Mercato' : 'Centralized Markets';
  const compassEconPill =
    econVal < -25 ? (isIt ? 'Collettivo' : 'Collective') : econVal > 25 ? (isIt ? 'Mercato' : 'Market') : isIt ? 'Misto' : 'Mixed';
  const compassSocPill =
    cultVal > 20 ? (isIt ? 'Pluralista' : 'Pluralist') : cultVal < -20 ? (isIt ? 'Tradizione' : 'Traditional') : isIt ? 'Equilibrato' : 'Balanced';

  const leafMarkSvg = `<svg width="22" height="22" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;display:block">
    <defs><mask id="pdf-leaf-mask"><rect width="32" height="32" fill="#FFFFFF"/><path d="M7.5 24.5L21 11" stroke="#000000" stroke-width="2.2" stroke-linecap="round"/><path d="M13.8 18.2L13.5 13.5M13.8 18.2L18.5 18.5" stroke="#000000" stroke-width="1.6" stroke-linecap="round"/></mask></defs>
    <path d="M5.5 26.5C5.5 13.2 13.8 4.8 27 4C26.2 17.2 17.8 26.5 5.5 26.5Z" fill="#1D4B3B" mask="url(#pdf-leaf-mask)"/>
    <path d="M4.2 27.8L7.2 24.8" stroke="#1D4B3B" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

  const traitsHtml = traits
    .map(
      (tr) =>
        `<span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.68);border:1px solid rgba(47,50,47,0.16);color:#2F322F;font-size:8.4px;font-weight:600">◆ ${esc(isIt ? tr.label_it : tr.label_en)}</span>`
    )
    .join('');

  const emblemsHtml = emblems
    .map(
      (em) => `<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px">
        ${emblemSvg(em, 48)}
        <div style="font-size:8.8px;font-weight:700;line-height:1.15;color:#111827">${esc(isIt ? em.label_it : em.label_en)}</div>
        <div style="font-size:7.2px;color:#6B7280">${esc(isIt ? em.slot_it : em.slot_en)}</div>
      </div>`
    )
    .join('');

  const valuesHtml = coreValues
    .map((cv, idx) => {
      const pos = cv.score >= 0;
      const domPct = pos ? cv.pct : 100 - cv.pct;
      const chosen = pos
        ? isIt
          ? cv.def.pos_label_it
          : cv.def.pos_label_en
        : isIt
        ? cv.def.neg_label_it
        : cv.def.neg_label_en;
      const cat = (isIt ? cv.def.name_it : cv.def.name_en).split(' vs.')[0] ?? '';
      return `<div style="background:${TILE_COLORS[idx % TILE_COLORS.length]};color:#FFFFFF;border-radius:10px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:6px">
        <div style="min-width:0">
          <div style="font-size:6.4px;text-transform:uppercase;opacity:0.86;letter-spacing:0.05em;font-weight:700">${esc(cat)}</div>
          <div style="font-size:8.8px;font-weight:700;line-height:1.18">${esc(chosen)}</div>
        </div>
        <span style="font-size:8.8px;font-weight:700;font-variant-numeric:tabular-nums;opacity:0.95">${domPct}%</span>
      </div>`;
    })
    .join('');

  const issuesHtml = issues
    .map((item) => {
      const stance = item.dominantPositive
        ? isIt
          ? item.def.pos_stance_it
          : item.def.pos_stance_en
        : isIt
        ? item.def.neg_stance_it
        : item.def.neg_stance_en;
      return `<div style="padding:8px 10px;border-radius:10px;background:#F6F7F5;border:1px solid #E5E7EB">
        <div style="font-size:6.8px;color:#6B7280;text-transform:uppercase;letter-spacing:0.04em">${esc(isIt ? item.def.topic_it : item.def.topic_en)}</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin:2px 0 4px;gap:6px">
          <strong style="font-size:9px;color:#111827">${esc(stance)}</strong>
          <span style="font-size:8.4px;font-weight:700;color:#111827;font-variant-numeric:tabular-nums">${item.dominantPct}%</span>
        </div>
        <svg viewBox="0 0 100 4" width="100%" height="5" preserveAspectRatio="none" style="display:block;border-radius:99px">
          <rect x="0" y="0" width="100" height="4" fill="#E5E7EB"/>
          <rect x="0" y="0" width="${item.dominantPct}" height="4" fill="${esc(item.def.color)}"/>
        </svg>
      </div>`;
    })
    .join('');

  const subAxesHtml = (['governance', 'economy', 'society', 'future_planet'] as SubAxisDomain[])
    .map((dom) => {
      const items = subAxes.filter((s) => s.def.domain === dom);
      const rows = items
        .map((sa) => {
          const domPos = sa.score >= 0;
          const pole = domPos
            ? isIt
              ? sa.def.pos_pole_it
              : sa.def.pos_pole_en
            : isIt
            ? sa.def.neg_pole_it
            : sa.def.neg_pole_en;
          return `<div>
            <div style="display:flex;justify-content:space-between;font-size:8.3px;margin-bottom:2px;gap:6px">
              <strong style="color:#111827">${esc(isIt ? sa.def.name_it : sa.def.name_en)}</strong>
              <span style="color:${sa.def.color};font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap">${sa.score >= 0 ? '+' : ''}${sa.score.toFixed(0)} · ${esc(pole)}</span>
            </div>
            <svg viewBox="0 0 100 4" width="100%" height="5" preserveAspectRatio="none" style="display:block;border-radius:99px">
              <rect x="0" y="0" width="100" height="4" fill="#E5E7EB"/>
              <rect x="${domPos ? 50 : sa.pct}" y="0" width="${Math.abs(sa.pct - 50)}" height="4" fill="${esc(sa.def.color)}"/>
              <rect x="49.6" y="0" width="0.8" height="4" fill="#111827"/>
            </svg>
            <div style="display:flex;justify-content:space-between;font-size:6.8px;color:#6B7280;margin-top:1.5px">
              <span>${esc(isIt ? sa.def.neg_pole_it : sa.def.neg_pole_en)}</span>
              <span>${esc(isIt ? sa.def.pos_pole_it : sa.def.pos_pole_en)}</span>
            </div>
          </div>`;
        })
        .join('');
      return `<div style="border:1px solid #E5E7EB;border-radius:12px;padding:10px 12px;background:#F6F7F5;display:flex;flex-direction:column;gap:8px">
        <div style="font-size:7.2px;font-weight:700;text-transform:uppercase;color:#374151;letter-spacing:0.06em">${esc(isIt ? DOMAIN_META[dom].it : DOMAIN_META[dom].en)}</div>
        ${rows}
      </div>`;
    })
    .join('');

  const cabinetHtml = cabinet
    .map(
      (seat) => `<div style="padding:9px;border-radius:12px;background:#F6F7F5;border:1px solid #E5E7EB;display:flex;flex-direction:column;gap:6px">
        <div style="font-size:6.4px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#6B7280">${esc(isIt ? seat.title_it : seat.title_en)}</div>
        <div style="display:flex;align-items:center;gap:7px">
          ${portraitAvatar(seat.anchor, 36, '8px', portraitMap, null)}
          <div style="min-width:0">
            <div style="font-weight:700;font-size:8.4px;line-height:1.15;color:#111827">${esc(seat.anchor.thinker_name)}</div>
            <div style="font-size:7.4px;color:#6B7280;font-variant-numeric:tabular-nums">${Math.round(seat.confidenceScore)}%</div>
          </div>
        </div>
        <div style="font-size:7.2px;color:#6B7280;line-height:1.25">${esc(seat.anchor.label)}</div>
      </div>`
    )
    .join('');

  const conflictCategories: [ConflictCategory, string][] = [
    ['personal', isIt ? 'Personali' : 'Personal'],
    ['modern', isIt ? 'Moderni' : 'Modern'],
    ['historical', isIt ? 'Storici' : 'Historical'],
  ];

  const conflictsHtml = conflictCategories
    .map(([cat, label]) => {
      const items = conflicts.filter((c) => c.def.category === cat);
      const cards = items
        .map((cr) => {
          const sideColor =
            cr.side === 'neutral'
              ? '#6B7280'
              : cr.side === 'A'
              ? cr.def.side_a_color
              : cr.def.side_b_color;
          const sideLabel =
            cr.side === 'neutral'
              ? isIt
                ? 'Neutrale'
                : 'Neutral'
              : cr.side === 'A'
              ? isIt
                ? cr.def.side_a_it
                : cr.def.side_a_en
              : isIt
              ? cr.def.side_b_it
              : cr.def.side_b_en;
          const barLeft = cr.side === 'neutral' ? 40 : 0;
          const barWidth = cr.side === 'neutral' ? 20 : cr.pct;
          return `<div style="padding:7px 9px;border-radius:10px;background:#F6F7F5;border:1px solid #E5E7EB">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:4px">
              <strong style="font-size:8.2px;color:#111827">${esc(isIt ? cr.def.title_it : cr.def.title_en)}</strong>
              <span style="font-size:7.4px;font-weight:700;color:${sideColor};white-space:nowrap;font-variant-numeric:tabular-nums">${esc(sideLabel)} · ${cr.pct}%${cr.isUserOverride ? ' ★' : ''}</span>
            </div>
            <svg viewBox="0 0 100 4" width="100%" height="5" preserveAspectRatio="none" style="display:block;border-radius:99px">
              <rect x="0" y="0" width="100" height="4" fill="#E5E7EB"/>
              <rect x="${barLeft}" y="0" width="${barWidth}" height="4" fill="${sideColor}"/>
            </svg>
          </div>`;
        })
        .join('');
      return `<div style="margin-bottom:8px">
        <div style="font-size:7px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#6B7280;margin-bottom:5px">— ${esc(label)}</div>
        <div class="grid-2" style="gap:6px">${cards}</div>
      </div>`;
    })
    .join('');

  const graftsHtml =
    recalibrationEvents.length === 0
      ? `<p style="margin:0;font-size:8.6px;color:#6B7280">${isIt ? 'Nessuna contraddizione assiomatica ha attivato un innesto di revisione in questa sessione.' : 'No axiomatic contradictions triggered a revision graft in this session.'}</p>`
      : recalibrationEvents
          .map(
            (ev) => `<div style="padding:8px 10px;border-radius:10px;background:#F6F7F5;border-left:3px solid #B85D3B;margin-bottom:6px">
              <div style="font-size:7.8px;font-weight:700;color:#9A3412">
                ${esc(ev.rule_id)} · ${isIt ? 'Attivato da' : 'Triggered by'} “${esc(ev.triggered_by_choice)}”
              </div>
              <div style="font-size:8.2px;color:#1F2937;margin:2px 0">${esc(isIt ? (RECAL_IT[ev.rule_id] ?? ev.description) : ev.description)}</div>
              <div style="font-size:7.2px;color:#6B7280;font-variant-numeric:tabular-nums">${ev.applied_updates
                .map(
                  (u) =>
                    `${esc(isIt ? AXIS_IT[u.axis].name : u.axis)}: ${(u.recalibration_factor * 100).toFixed(0)}, +${u.uncertainty_penalty.toFixed(0)}% ${isIt ? 'dubbio' : 'doubt'}`
                )
                .join(' | ')}</div>
            </div>`
          )
          .join('');

  const archiveSectionHtml =
    archiveResults.length > 0
      ? `<section class="oa-card">
          <div class="kicker">— ${isIt ? 'TEST DELL’ARCHIVIO COMPLETATI' : 'COMPLETED ARCHIVE TESTS'}</div>
          <h2 class="sec-h2">${isIt ? `Altri Test Completati (${archiveResults.length})` : `Completed Archive Tests (${archiveResults.length})`}</h2>
          <div style="display:flex;flex-direction:column;gap:9px">
            ${archiveResults
              .map((tr) => {
                const bars = tr.axes
                  .map((ax) => {
                    const dp = ax.score >= 0;
                    const dPct = dp ? ax.pct : 100 - ax.pct;
                    const lbl = dp ? (isIt ? ax.pos_it : ax.pos_en) : isIt ? ax.neg_it : ax.neg_en;
                    return `<div>
                      <div style="display:flex;justify-content:space-between;font-size:8px;margin-bottom:1.5px;gap:4px">
                        <strong style="color:#111827">${esc(isIt ? ax.name_it : ax.name_en)}</strong>
                        <span style="color:${ax.color};font-weight:700;font-variant-numeric:tabular-nums">${dPct}% ${esc(lbl)}</span>
                      </div>
                      <svg viewBox="0 0 100 4" width="100%" height="4.5" preserveAspectRatio="none" style="display:block;border-radius:99px">
                        <rect x="0" y="0" width="100" height="4" fill="#E5E7EB"/>
                        <rect x="${dp ? 50 : ax.pct}" y="0" width="${Math.abs(ax.pct - 50)}" height="4" fill="${esc(ax.color)}"/>
                        <rect x="49.6" y="0" width="0.8" height="4" fill="#111827"/>
                      </svg>
                    </div>`;
                  })
                  .join('');
                return `<div style="border:1px solid #DCDFD9;border-radius:12px;overflow:hidden;break-inside:avoid">
                  <div style="background:${esc(tr.accent)};color:#FFFFFF;padding:8px 12px;display:flex;justify-content:space-between;align-items:center">
                    <div>
                      <div style="font-size:7px;opacity:0.86;text-transform:uppercase;letter-spacing:0.06em">${esc(tr.mode)} · ${tr.questionCount} Q · ${esc(tr.completedAt.slice(0, 10))}</div>
                      <div style="font-size:11.5px;font-weight:700">${esc(isIt ? tr.title_it : tr.title_en)}</div>
                    </div>
                    <div style="text-align:right">
                      <div style="font-size:7.2px;opacity:0.88">${esc(isIt ? tr.topArchetype.title_it : tr.topArchetype.title_en)}</div>
                      <div style="font-size:14px;font-weight:700;font-variant-numeric:tabular-nums">${tr.topArchetype.fitPct}%</div>
                    </div>
                  </div>
                  <div style="padding:8px 12px;background:#FFFFFF">
                    <p style="margin:0 0 6px;font-size:8.2px;color:#374151">${esc(isIt ? tr.topArchetype.summary_it : tr.topArchetype.summary_en)}</p>
                    <div class="grid-2" style="gap:5px 12px">${bars}</div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </section>`
      : '';

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
<meta charset="utf-8"/>
<title>OpenAxes — ${isIt ? 'Risultato' : 'Result'} (${dateStr})</title>
<style>
  @page { size: A4; margin: 7mm; background: #D3D8D1; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #D3D8D1;
    color: #2F322F;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif;
    font-size: 9.5px;
    line-height: 1.4;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page-wrap { padding: 4px; }
  .oa-card {
    background: #FFFFFF;
    border: 1px solid #DCDFD9;
    border-radius: 16px;
    padding: 13px 15px;
    margin-bottom: 10px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .oa-hero {
    background: #1D4B3B;
    color: #FFFFFF;
    border-radius: 16px;
    padding: 14px 16px;
    margin-bottom: 10px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .kicker {
    font-size: 6.9px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #6B7280;
    margin-bottom: 2px;
  }
  .sec-h2 {
    margin: 0 0 9px;
    font-size: 16.5px;
    font-weight: 700;
    letter-spacing: -0.025em;
    color: #111827;
  }
  .sec-h2 em, h1 em {
    font-style: italic;
    color: #1D4B3B;
  }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
  .footer-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 4px 2px;
    border-top: 1px solid rgba(47, 50, 47, 0.14);
    font-size: 7.6px;
    color: #6E726D;
  }
</style>
</head>
<body>
<div class="page-wrap">
  <!-- TOP BRAND & RESULTS HEADER -->
  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid rgba(47,50,47,0.14)">
    <div style="display:flex;align-items:center;gap:7px">
      ${leafMarkSvg}
      <strong style="font-size:15px;letter-spacing:-0.025em;color:#2F322F">OpenAxes</strong>
    </div>
    <span style="font-size:8px;font-weight:600;color:#6E726D;font-variant-numeric:tabular-nums">
      ${MODE_LABELS[mode]} · ${responses.length} ${isIt ? 'nodi' : 'nodes'} · ${dateStr}
    </span>
  </div>

  <div style="margin-bottom:10px">
    <h1 style="margin:0 0 2px;font-size:26px;font-weight:700;letter-spacing:-0.03em;color:#2F322F;line-height:1.1">
      ${isIt ? 'Il tuo <em>Risultato</em>.' : 'Your Epistemic <em>Result</em>.'}
    </h1>
    <div style="font-size:8.6px;color:#6E726D;font-variant-numeric:tabular-nums;margin-bottom:${traits.length ? '7px' : '0'}">
      ${MODE_LABELS[mode]} · ${responses.length} ${isIt ? 'Nodi' : 'Nodes'} · ${isIt ? 'Coerenza' : 'Coherence'}: ${Math.round(coherence)}% · ${isIt ? 'Innesti di revisione' : 'Revision Grafts'}: ${recalibrationEvents.length}
    </div>
    ${traits.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:5px">${traitsHtml}</div>` : ''}
  </div>

  <!-- HERO SUMMARY CARD -->
  <section class="oa-hero">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:14px">
      <div style="min-width:0;flex:1">
        <div style="font-size:7.6px;letter-spacing:0.08em;text-transform:uppercase;color:#A7F3D0;font-weight:700;margin-bottom:2px">
          ${esc(topAnchor?.anchor.school_of_thought ?? 'OpenAxes Profile')}
        </div>
        <div style="font-size:21px;font-weight:700;letter-spacing:-0.025em;line-height:1.12;margin-bottom:5px">
          ${esc(topAnchor?.anchor.label ?? '—')}
        </div>
        <div style="font-size:9px;opacity:0.94">
          ${isIt ? 'Pensatore più affine' : 'Closest thinker'}: <strong>${esc(topAnchor?.anchor.thinker_name ?? '—')}</strong> (${Math.round(topAnchor?.confidenceScore ?? 0)}%) ·
          ${isIt ? 'Coerenza' : 'Coherence'}: <strong>${Math.round(coherence)}%</strong> ·
          ${isIt ? 'Compasso' : 'Compass'}: <strong>(${compass.x >= 0 ? '+' : ''}${compass.x.toFixed(0)}, ${compass.y >= 0 ? '+' : ''}${compass.y.toFixed(0)})</strong>
        </div>
      </div>
      ${topAnchor ? portraitAvatar(topAnchor.anchor, 64, '12px', portraitMap, portraitDataUrl, '2px solid rgba(255,255,255,0.4)') : ''}
    </div>
  </section>

  <!-- 1. COMPASS + DUAL-STATE COORDINATES -->
  <div class="grid-2" style="margin-bottom:10px;align-items:stretch">
    <section class="oa-card" style="margin-bottom:0;display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <div>
          <div class="kicker">— ${isIt ? 'PROIEZIONE 2D' : '2D PROJECTION'}</div>
          <h2 class="sec-h2" style="font-size:13.8px;margin-bottom:0">${isIt ? 'Compasso Ortogonale 2D' : '2D Orthogonal Compass'}</h2>
        </div>
        <span style="font-size:7.6px;font-weight:700;padding:3px 8px;border-radius:999px;background:#F3F4F6;color:#111827;font-variant-numeric:tabular-nums;white-space:nowrap">
          (${compass.x.toFixed(0)}, ${compass.y.toFixed(0)})
        </span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;justify-content:center">
        ${compassSvg}
        <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">${compassVBarsHtml}</div>
      </div>
      <div class="grid-3" style="gap:5px">
        <div style="padding:5px 7px;border-radius:8px;background:#F3F4F6">
          <div style="font-size:6.2px;color:#6B7280;font-weight:700">${isIt ? 'POLITICA' : 'POLITICALLY'}</div>
          <div style="font-size:8px;font-weight:700;color:#111827">${esc(compassFamily)}</div>
        </div>
        <div style="padding:5px 7px;border-radius:8px;background:#FEE2E2">
          <div style="font-size:6.2px;color:#991B1B;font-weight:700">${isIt ? 'ECONOMIA' : 'ECONOMICALLY'}</div>
          <div style="font-size:8px;font-weight:700;color:#111827">${esc(compassEconPill)}</div>
        </div>
        <div style="padding:5px 7px;border-radius:8px;background:#E0F2FE">
          <div style="font-size:6.2px;color:#0369A1;font-weight:700">${isIt ? 'SOCIETÀ' : 'SOCIALLY'}</div>
          <div style="font-size:8px;font-weight:700;color:#111827">${esc(compassSocPill)}</div>
        </div>
      </div>
      <div style="font-size:7.1px;color:#6B7280">
        ${isIt ? 'Il raggio dell’alone scala con il dubbio epistemico medio' : 'Halo radius scales with aggregate epistemic doubt'}
      </div>
    </section>

    <section class="oa-card" style="margin-bottom:0;display:flex;flex-direction:column;gap:5.5px">
      <div class="kicker">— ${isIt ? 'COORDINATE DUAL-STATE' : 'DUAL-STATE COORDINATES'}</div>
      <h2 class="sec-h2" style="font-size:14.5px;margin-bottom:2px">${isIt ? 'Posizione Pᵢ & Dubbio Dᵢ' : 'Position Pᵢ & Doubt Dᵢ'}</h2>
      ${dualBarsHtml}
    </section>
  </div>

  <!-- 2. IDENTITY EMBLEMS -->
  <section class="oa-card">
    <div class="kicker">— ${isIt ? 'EMBLEMI IDENTITARI' : 'IDENTITY EMBLEMS'}</div>
    <h2 class="sec-h2">${isIt ? `I Tuoi ${emblems.length} Emblemi` : `Your ${emblems.length} Identity Emblems`}</h2>
    <div class="grid-4">${emblemsHtml}</div>
  </section>

  <!-- 3. STATES + LEADERS & MOVEMENTS -->
  <div class="grid-2" style="margin-bottom:10px;align-items:start">
    <section class="oa-card" style="margin-bottom:0;display:flex;flex-direction:column;gap:10px">
      <div>
        <div class="kicker">— ${isIt ? 'CONFRONTO STORICO & ATTUALE' : 'MODERN & HISTORICAL STATES'}</div>
        <h2 class="sec-h2" style="font-size:14.5px;margin-bottom:0">${isIt ? 'Stati Più Affini per Dimensione' : 'Closest States by Dimension'}</h2>
      </div>
      <div>
        <div class="kicker" style="margin-bottom:4px">— ${isIt ? 'STATI MODERNI' : 'MODERN STATES'}</div>
        <div style="display:flex;flex-direction:column;gap:5px">
          ${dimStates.modern
            .map(
              (dm) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:9px;background:#F6F7F5">
                ${miniFlagSvg(dm.item.id, dm.item.flag_colors)}
                <div style="flex:1;min-width:0">
                  <div style="font-size:6.2px;color:#6B7280;text-transform:uppercase">${esc(dm.role)}</div>
                  <strong style="font-size:8.6px;color:#111827">${esc(isIt ? dm.item.name_it : dm.item.name_en)}</strong>
                </div>
                <strong style="font-size:8.4px;font-variant-numeric:tabular-nums;color:#111827">${Math.round(dm.fitPct)}%</strong>
              </div>`
            )
            .join('')}
        </div>
      </div>
      <div>
        <div class="kicker" style="margin-bottom:4px">— ${isIt ? 'STATI STORICI' : 'HISTORICAL STATES'}</div>
        <div style="display:flex;flex-direction:column;gap:5px">
          ${dimStates.historical
            .map(
              (dm) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:9px;background:#F6F7F5">
                ${miniFlagSvg(dm.item.id, dm.item.flag_colors)}
                <div style="flex:1;min-width:0">
                  <div style="font-size:6.2px;color:#6B7280;text-transform:uppercase">${esc(dm.role)}</div>
                  <strong style="font-size:8.6px;color:#111827">${esc(isIt ? dm.item.name_it : dm.item.name_en)}</strong>
                </div>
                <strong style="font-size:8.4px;font-variant-numeric:tabular-nums;color:#111827">${Math.round(dm.fitPct)}%</strong>
              </div>`
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="oa-card" style="margin-bottom:0;display:flex;flex-direction:column;gap:6px">
      <div>
        <div class="kicker">— ${isIt ? 'LEADER & MOVIMENTI' : 'LEADERS & MOVEMENTS'}</div>
        <h2 class="sec-h2" style="font-size:14.5px;margin-bottom:4px">${isIt ? '5 Pensatori per Ruolo' : '5 Thinkers by Role'}</h2>
      </div>
      ${leaders
        .map(
          (ld) => `<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;background:#F6F7F5">
            ${portraitAvatar(ld.anchor, 28, '999px', portraitMap, null)}
            <div style="flex:1;min-width:0">
              <div style="font-size:6.1px;color:#6B7280;text-transform:uppercase">${esc(ld.role)}</div>
              <strong style="font-size:8.4px;color:#111827">${esc(ld.anchor.thinker_name)}</strong>
            </div>
            <strong style="font-size:8.2px;font-variant-numeric:tabular-nums;color:#111827">${Math.round(ld.confidenceScore)}%</strong>
          </div>`
        )
        .join('')}
      <div class="kicker" style="margin-top:4px">— ${isIt ? 'MOVIMENTI AFFINI' : 'CLOSEST MOVEMENTS'}</div>
      ${dimMovs
        .map(
          (dm) => `<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;background:#F6F7F5">
            ${miniFlagSvg(dm.item.id, dm.item.flag_colors, 24, 15)}
            <div style="flex:1;min-width:0">
              <div style="font-size:6.1px;color:#6B7280;text-transform:uppercase">${esc(dm.role)}</div>
              <strong style="font-size:8.2px;color:#111827">${esc(isIt ? dm.item.name_it : dm.item.name_en)}</strong>
            </div>
            <strong style="font-size:8.2px;font-variant-numeric:tabular-nums;color:#111827">${Math.round(dm.fitPct)}%</strong>
          </div>`
        )
        .join('')}
    </section>
  </div>

  <!-- 4. ALL 30 CORE VALUES -->
  <section class="oa-card">
    <div class="kicker">— ${isIt ? 'PROIEZIONE VALORICA' : 'VALUE PROJECTION'}</div>
    <h2 class="sec-h2">${isIt ? `I Tuoi ${coreValues.length} Valori Fondamentali` : `Your ${coreValues.length} Core Values`}</h2>
    <div class="grid-3">${valuesHtml}</div>
  </section>

  <!-- 5. 8 POLICY ISSUES -->
  <section class="oa-card">
    <div class="kicker">— ${isIt ? 'POSIZIONI CONCRETE' : 'CONCRETE STANCES'}</div>
    <h2 class="sec-h2">${isIt ? '8 Temi di Policy' : '8 Policy Issues'}</h2>
    <div class="grid-2" style="gap:7px">${issuesHtml}</div>
  </section>

  <!-- 6. IDEAL FORM OF GOVERNMENT -->
  ${topGov ? `
  <section class="oa-card">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
      <div>
        <div class="kicker">— ${isIt ? 'ARCHITETTURA ISTITUZIONALE' : 'INSTITUTIONAL ARCHITECTURE'}</div>
        <h2 class="sec-h2" style="margin-bottom:0">${isIt ? 'Forma di Governo Ideale' : 'Ideal Form of Government'}</h2>
      </div>
      <span style="padding:3px 10px;border-radius:999px;background:#F3F4F6;font-size:8px;font-weight:700;color:#111827;white-space:nowrap">
        ${esc(isIt ? topGov.government.category_it : topGov.government.category_en)} · ${Math.round(topGov.fitPct)}%
      </span>
    </div>
    <div style="padding:10px 12px;border-radius:12px;background:#F6F7F5;border:1.5px solid #1D4B3B;margin-bottom:8px">
      <strong style="font-size:12px;color:#111827">${esc(isIt ? topGov.government.name_it : topGov.government.name_en)}</strong>
      <p style="margin:4px 0 8px;font-size:8.6px;color:#374151">${esc(isIt ? topGov.government.summary_it : topGov.government.summary_en)}</p>
      <div class="grid-3" style="font-size:7.8px;color:#374151">
        <div><div class="kicker">${isIt ? 'ISTITUZIONI' : 'INSTITUTIONS'}</div>${esc(isIt ? topGov.government.institutions_it : topGov.government.institutions_en)}</div>
        <div><div class="kicker">${isIt ? 'CONTRAPPESI' : 'CHECKS & LIMITS'}</div>${esc(isIt ? topGov.government.checks_it : topGov.government.checks_en)}</div>
        <div><div class="kicker">${isIt ? 'RIFERIMENTI' : 'EXAMPLES'}</div>${esc(isIt ? topGov.government.examples_it : topGov.government.examples_en)}</div>
      </div>
    </div>
    <div class="grid-2" style="gap:7px">
      ${rankedGovs
        .slice(1, 3)
        .map(
          (item, idx) => `<div style="padding:7px 10px;border-radius:10px;background:#F6F7F5;border:1px solid #E5E7EB">
            <div style="display:flex;justify-content:space-between;gap:6px">
              <strong style="font-size:8.6px;color:#111827">${idx + 2}. ${esc(isIt ? item.government.name_it : item.government.name_en)}</strong>
              <span style="font-size:8.2px;font-weight:700;font-variant-numeric:tabular-nums">${Math.round(item.fitPct)}%</span>
            </div>
            <div style="font-size:7.4px;color:#6B7280">${esc(isIt ? item.government.category_it : item.government.category_en)}</div>
          </div>`
        )
        .join('')}
    </div>
  </section>` : ''}

  <!-- 7. 12 DOMAIN SUB-AXES -->
  <section class="oa-card">
    <div class="kicker">— ${isIt ? 'SOTTOCATEGORIE ANALITICHE' : 'ANALYTICAL SUBCATEGORIES'}</div>
    <h2 class="sec-h2">${isIt ? '12 Sottocategorie per Dominio' : '12 Domain Sub-Axes'}</h2>
    <div class="grid-2" style="gap:9px">${subAxesHtml}</div>
  </section>

  <!-- 8. 5-SEAT IDEAL CABINET & OPPOSITES -->
  <section class="oa-card">
    <div class="kicker">— ${isIt ? 'GOVERNO IDEALE' : 'IDEAL CABINET'}</div>
    <h2 class="sec-h2">${isIt ? 'I 5 Ministeri del Tuo Gabinetto' : 'Your 5-Seat Ideal Cabinet'}</h2>
    <div class="grid-5" style="margin-bottom:10px">${cabinetHtml}</div>
    ${opposites.anchor && opposites.system ? `
    <div class="grid-2" style="gap:8px">
      <div style="padding:8px 10px;border-radius:10px;background:#FEF2F2;border-left:3px solid #B91C1C">
        <div class="kicker" style="color:#991B1B">${isIt ? 'IDEOLOGIA PIÙ LONTANA' : 'FARTHEST IDEOLOGY'}</div>
        <div style="display:flex;justify-content:space-between;gap:6px">
          <strong style="font-size:8.8px;color:#111827">${esc(opposites.anchor.anchor.label)} (${esc(opposites.anchor.anchor.thinker_name)})</strong>
          <strong style="font-size:8.4px;color:#B91C1C;font-variant-numeric:tabular-nums">${opposites.anchorDivergencePct}%</strong>
        </div>
        <div style="font-size:7.4px;color:#6B7280;margin-top:2px">${opposites.anchorTopAxes
          .map((ax) => `${esc(isIt ? AXIS_IT[ax.axis].name : ax.axis)} (Δ${Math.round(ax.gap)})`)
          .join(' · ')}</div>
      </div>
      <div style="padding:8px 10px;border-radius:10px;background:#FEF2F2;border-left:3px solid #B91C1C">
        <div class="kicker" style="color:#991B1B">${isIt ? 'SISTEMA PIÙ LONTANO' : 'FARTHEST SYSTEM'}</div>
        <div style="display:flex;justify-content:space-between;gap:6px">
          <strong style="font-size:8.8px;color:#111827">${esc(isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en)}</strong>
          <strong style="font-size:8.4px;color:#B91C1C;font-variant-numeric:tabular-nums">${opposites.systemDivergencePct}%</strong>
        </div>
        <div style="font-size:7.4px;color:#6B7280;margin-top:2px">${opposites.systemTopAxes
          .map((ax) => `${esc(isIt ? AXIS_IT[ax.axis].name : ax.axis)} (Δ${Math.round(ax.gap)})`)
          .join(' · ')}</div>
      </div>
    </div>` : ''}
  </section>

  <!-- 9. 18 CONFLICTS & PERSONAL STANCES -->
  <section class="oa-card">
    <div class="kicker">— ${isIt ? 'CONFLITTI & DILEMMI' : 'CONFLICTS & DILEMMAS'}</div>
    <h2 class="sec-h2" style="margin-bottom:6px">${isIt ? 'Conflitti e Posizioni Personali' : 'Conflicts & Personal Stances'}</h2>
    ${conflictsHtml}
  </section>

  <!-- 10. POLAR PROFILE + REVISION GRAFTS -->
  <div class="grid-2" style="margin-bottom:10px;align-items:start">
    <section class="oa-card" style="margin-bottom:0">
      <div class="kicker">— ${isIt ? 'COERENZA & INCERTEZZA' : 'COHERENCE & UNCERTAINTY'}</div>
      <h2 class="sec-h2" style="font-size:14.5px;margin-bottom:4px">${isIt ? 'Profilo Polare a 6 Assi' : '6-Axis Polar Profile'}</h2>
      ${radarSvg}
      <div style="font-size:7.2px;color:#6B7280;text-align:center;margin-top:4px">
        ${isIt ? 'L’anello tratteggiato indica lo zero (0); le fasce esterne mostrano ±0.35·Dᵢ.' : 'Dashed ring marks neutral (0); envelopes show ±0.35·Dᵢ uncertainty.'}
      </div>
    </section>

    <section class="oa-card" style="margin-bottom:0">
      <div class="kicker">— ${isIt ? 'CORREZIONI RETROATTIVE' : 'RETROACTIVE REVISIONS'}</div>
      <h2 class="sec-h2" style="font-size:14.5px;margin-bottom:6px">${isIt ? 'Innesti di revisione' : 'Revision Grafts'}</h2>
      ${graftsHtml}
    </section>
  </div>

  <!-- 11. COMPLETED ARCHIVE TESTS -->
  ${archiveSectionHtml}

  <footer class="footer-bar">
    <span>OpenAxes · ${isIt ? '6 assi · open source' : '6 axes · open source'}</span>
    <span>lexp-hub.github.io/openaxes · ${dateStr}</span>
  </footer>
</div>
</body>
</html>`;
}

async function fetchAsDataUrl(url: string): Promise<string | null> {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Preloads portraits for the hero thinker, 5 dimensional leaders, and 5
 * cabinet seats in parallel, then opens the browser's native Print-to-PDF
 * dialog via a hidden iframe (with a Blob new-tab fallback if blocked).
 */
export async function openAndPrintPdfReport(
  input: Omit<PdfReportInput, 'portraitDataUrl' | 'portraitMap'>,
  basePath = ''
): Promise<void> {
  const leaders = computeDimensionalLeaders(input.positions, input.doubt, ANCHORS);
  const cabinet = buildIdealCabinet(input.positions, input.doubt, ANCHORS);
  const uniqueIds = new Set<string>();
  const topAnchorId = input.rankedAnchors[0]?.anchor.anchor_id;
  if (topAnchorId) uniqueIds.add(topAnchorId);
  for (const ld of leaders) uniqueIds.add(ld.anchor.anchor_id);
  for (const seat of cabinet) uniqueIds.add(seat.anchor.anchor_id);

  const portraitMap: Record<string, string> = {};
  await Promise.all(
    Array.from(uniqueIds).map(async (id) => {
      const dataUrl = await fetchAsDataUrl(`${basePath}/portraits/${id}.jpg`);
      if (dataUrl) portraitMap[id] = dataUrl;
    })
  );

  const portraitDataUrl = topAnchorId ? (portraitMap[topAnchorId] ?? null) : null;
  const html = buildPrintablePdfReportHtml({ ...input, portraitDataUrl, portraitMap });

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  await new Promise<void>((resolve) => {
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        resolve();
      }, 1500);
    }, 350);
  });
}
