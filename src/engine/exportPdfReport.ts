/**
 * @fileoverview True vector-SVG multi-page A4 PDF Report generator for OpenAxes.
 *
 * Builds a complete, standalone, print-optimized HTML5 document containing pure
 * inline vector SVG graphics (never rasterized screenshots) so every chart,
 * diagram, emblem, flag, and the **100% expanded reasoning tree** stays razor
 * sharp at infinite zoom inside the exported PDF.
 *
 * Printing uses a clean hidden iframe with `@page { size: A4; margin: 13mm; }`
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
import {
  StructuralTrait,
  projectToCompass,
} from '@/engine/math/projection';
import {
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
import nodesItRaw from '@/i18n/nodes_it.json';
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
const NODES_IT = nodesItRaw as Record<string, { choices?: Record<string, { label?: string }> }>;

const AXIS_COLORS: Record<AxisName, string> = {
  Sovereignty: '#2563EB',
  Economy: '#DC2626',
  Culture: '#059669',
  Progress: '#7C3AED',
  Ecology: '#16A34A',
  Justice: '#D97706',
};

const VALUE_TILE_COLORS = [
  '#B91C1C', '#374151', '#B45309', '#1D4ED8', '#047857', '#7E22CE',
  '#BE185D', '#0F766E', '#4338CA', '#334155', '#DB2777', '#0D9488',
  '#D97706', '#DC2626', '#6D28D9', '#0284C7', '#15803D', '#9A3412',
  '#1E40AF', '#7C2D12', '#4D7C0F', '#9F1239', '#0E7490', '#475569',
  '#6B21A8', '#A16207', '#1D4B3B', '#B91C1C', '#0369A1', '#3F6212',
  '#1E3A8A',
];

const SUBDOMAIN_LABELS: Record<string, { en: string; it: string }> = {
  SOV_ROOT_001: { en: 'Source of Rule', it: 'Fonte del Potere' },
  ECO_ROOT_002: { en: 'Economic Order', it: 'Ordine Economico' },
  CUL_ROOT_003: { en: 'Civic Identity', it: 'Identità Civica' },
  PRG_ROOT_004: { en: 'Tech Pace', it: 'Ritmo Tecnico' },
  ECL_ROOT_005: { en: 'Nature & Growth', it: 'Natura e Crescita' },
  JUS_ROOT_006: { en: 'Purpose of Law', it: 'Senso della Pena' },
  SOV_EXEC_013: { en: 'Executive Power', it: 'Potere Esecutivo' },
  ECO_PROP_014: { en: 'Property Model', it: 'Modello Proprietà' },
  ECO_PLAN_015: { en: 'Plan vs. Market', it: 'Piano vs. Mercato' },
  CUL_SYN_016: { en: 'Cultural Norms', it: 'Norme Culturali' },
  PRG_SYN_017: { en: 'AI Governance', it: 'Governance IA' },
  JUS_SYN_018: { en: 'Harm & Repair', it: 'Danno e Riparo' },
  SOV_FED_019: { en: 'Federalism', it: 'Federalismo' },
  ECO_LAND_020: { en: 'Land & Rent', it: 'Terra e Rendita' },
  CUL_SPEECH_021: { en: 'Free Expression', it: 'Libertà Espressione' },
  PRG_GEO_022: { en: 'Geoengineering', it: 'Geoingegneria' },
  ECL_REW_023: { en: 'Rewilding', it: 'Rinaturazione' },
  JUS_ABOL_024: { en: 'Carceral System', it: 'Sistema Carcerario' },
  SOV_SORT_025: { en: 'Direct Democracy', it: 'Democrazia Diretta' },
  ECO_PAT_026: { en: 'Commons & Patents', it: 'Brevetti e Comuni' },
  CUL_ASSIM_028: { en: 'Integration', it: 'Integrazione' },
  PRG_BIO_029: { en: 'Biotech Ethics', it: 'Bioetica' },
  ECL_WORK_030: { en: 'Work & Degrowth', it: 'Lavoro e Decrescita' },
  JUS_MED_031: { en: 'Mediation', it: 'Mediazione' },
  SOV_CONF_032: { en: 'Confederalism', it: 'Confederalismo' },
  ECO_CYB_033: { en: 'Cybernetic Plan', it: 'Piano Cibernetico' },
  CUL_KIN_034: { en: 'Kinship & Family', it: 'Famiglia e Legami' },
  PRG_SLOW_035: { en: 'Reform vs. Rupture', it: 'Riforma vs. Rottura' },
  ECL_SEA_036: { en: 'Ocean Commons', it: 'Comuni Marini' },
  JUS_PREV_038: { en: 'Root Prevention', it: 'Prevenzione' },
};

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
}

function esc(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function trunc(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

function axisGlyphPaths(axis: AxisName): string {
  switch (axis) {
    case 'Sovereignty':
      return `<polygon points="12 3 21 8 3 8 12 3"/><line x1="6" y1="11" x2="6" y2="17"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/><line x1="18" y1="11" x2="18" y2="17"/><line x1="3" y1="20" x2="21" y2="20"/>`;
    case 'Economy':
      return `<circle cx="9" cy="9" r="5.5"/><path d="M18.2 10.6a5.5 5.5 0 1 1-7.6 7.6"/><path d="M9 6.5v5"/><path d="M7.3 8.2h2.6a1.1 1.1 0 0 1 0 2.2H7.6"/>`;
    case 'Culture':
      return `<circle cx="9" cy="8" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 19a4.5 4.5 0 0 0-1.5-3.4c.5-.4 1.2-.6 2-.6a4.5 4.5 0 0 1 4 4"/>`;
    case 'Progress':
      return `<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/>`;
    case 'Ecology':
      return `<path d="M12 21V11"/><path d="M12 13C12 8.5 8 6 4 6c0 4 2.5 7 8 7Z"/><path d="M12 11c0-4.5 4-7 8-7 0 4-2.5 7-8 7Z"/><path d="M7 21h10"/>`;
    case 'Justice':
      return `<path d="M12 3v17"/><path d="M5 7h14"/><path d="M5 7l-2.5 6h5L5 7Z"/><path d="M19 7l-2.5 6h5L19 7Z"/><path d="M8 20h8"/>`;
  }
}

function miniFlagSvg(colors?: string[], w = 22, h = 14): string {
  const pal = colors && colors.length > 0 ? colors : ['#334155', '#E2E8F0'];
  const sh = h / pal.length;
  const rects = pal
    .map((c, i) => `<rect x="0" y="${(i * sh).toFixed(2)}" width="${w}" height="${(sh + 0.3).toFixed(2)}" fill="${esc(c)}"/>`)
    .join('');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="border-radius:2px;border:0.5px solid rgba(0,0,0,0.2);flex-shrink:0;display:inline-block;vertical-align:middle">${rects}</svg>`;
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

function emblemSvg(em: IdeologyEmblem, size = 46): string {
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

/** 2D Orthogonal Political Compass SVG (Authority TOP / Liberty BOTTOM). */
function buildCompassSvg(
  positions: Float64Array,
  doubt: Float64Array,
  rankedAnchors: AnchorMatch[],
  isIt: boolean
): string {
  const S = 290;
  const pad = 28;
  const inner = S - pad * 2;
  const cx = S / 2;
  const cy = S / 2;
  const compass = projectToCompass(positions);
  const toX = (econ: number) => pad + ((econ + 100) / 200) * inner;
  const toY = (sov: number) => pad + ((sov + 100) / 200) * inner;

  const userX = toX(compass.x);
  const userY = toY(compass.y);
  const avgDoubt = ((doubt[0] ?? 40) + (doubt[1] ?? 40)) / 2;
  const haloR = Math.max(10, (avgDoubt / 100) * 38);

  const q = inner / 2;
  const anchorDots = rankedAnchors
    .slice(0, 5)
    .map((m) => {
      const ae = m.anchor.target_vector.Economy ?? 0;
      const as = m.anchor.target_vector.Sovereignty ?? 0;
      const ax = toX(ae);
      const ay = toY(as);
      const lastName = m.anchor.thinker_name.split(' ').slice(-1)[0] ?? '';
      return `<g>
        <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="3.6" fill="#FFFFFF" stroke="#111827" stroke-width="1.3"/>
        <text x="${(ax + 5).toFixed(1)}" y="${(ay + 3).toFixed(1)}" font-size="8" font-weight="600" fill="#1F2937">${esc(lastName)}</text>
      </g>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${S} ${S}" width="100%" style="max-width:290px;display:block;margin:0 auto" role="img" aria-label="Political Compass">
    <rect x="${pad}" y="${pad}" width="${q}" height="${q}" fill="#E6B8BE"/>
    <rect x="${pad + q}" y="${pad}" width="${q}" height="${q}" fill="#BDD2EB"/>
    <rect x="${pad}" y="${pad + q}" width="${q}" height="${q}" fill="#C7E3CE"/>
    <rect x="${pad + q}" y="${pad + q}" width="${q}" height="${q}" fill="#E8E1F0"/>
    <line x1="${cx}" y1="${pad}" x2="${cx}" y2="${pad + inner}" stroke="#334155" stroke-width="1"/>
    <line x1="${pad}" y1="${cy}" x2="${pad + inner}" y2="${cy}" stroke="#334155" stroke-width="1"/>
    <rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" fill="none" stroke="#334155" stroke-width="1.2"/>
    <text x="${cx}" y="17" text-anchor="middle" font-size="9.5" font-weight="700" fill="#111827">${isIt ? 'AUTORITÀ · CENTRALISMO' : 'AUTHORITY · CENTRALIZED'}</text>
    <text x="${cx}" y="${S - 9}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#111827">${isIt ? 'LIBERTÀ · AUTONOMIA' : 'LIBERTY · DISTRIBUTED'}</text>
    <text x="11" y="${cy}" text-anchor="middle" font-size="9" font-weight="700" fill="#111827" transform="rotate(-90 11 ${cy})">${isIt ? 'BENI COMUNI' : 'COMMONS'}</text>
    <text x="${S - 11}" y="${cy}" text-anchor="middle" font-size="9" font-weight="700" fill="#111827" transform="rotate(90 ${S - 11} ${cy})">${isIt ? 'MERCATI' : 'MARKETS'}</text>
    ${anchorDots}
    <circle cx="${userX.toFixed(1)}" cy="${userY.toFixed(1)}" r="${haloR.toFixed(1)}" fill="rgba(29,75,59,0.16)" stroke="#1D4B3B" stroke-width="1.2" stroke-dasharray="3 2.5"/>
    <circle cx="${userX.toFixed(1)}" cy="${userY.toFixed(1)}" r="6" fill="#1D4B3B" stroke="#FFFFFF" stroke-width="2"/>
  </svg>`;
}

/** 6-Axis Polar Radar SVG with epistemic uncertainty envelope. */
function buildRadarSvg(positions: Float64Array, doubt: Float64Array, isIt: boolean): string {
  const S = 290;
  const cx = S / 2;
  const cy = S / 2;
  const R = 92;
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
      <circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="3.8" fill="${AXIS_COLORS[axis]}" stroke="#FFFFFF" stroke-width="1.4"/>
      <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#111827">${esc(lbl)}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 9).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="#4B5563">${val >= 0 ? '+' : ''}${val.toFixed(0)}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${S} ${S}" width="100%" style="max-width:290px;display:block;margin:0 auto" role="img" aria-label="6-Axis Polar Radar">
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
    const domPole = pos >= 0
      ? it?.positive_pole ?? def?.positive_pole ?? ''
      : it?.negative_pole ?? def?.negative_pole ?? '';
    const halfBand = (d / 200) * 45;
    const bandLeft = Math.max(0, posPct - halfBand);
    const bandW = Math.min(100 - bandLeft, halfBand * 2);
    const fillX = pos >= 0 ? 50 : posPct;
    const fillW = Math.abs(posPct - 50);

    return `<div style="padding:7px 10px;border:1px solid #E2E7DF;border-radius:8px;background:#F8F9F7;break-inside:avoid">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;font-size:10.5px">
        <span><strong style="color:#111827">${esc(it ? it.name : axisName)}</strong> <span style="color:${color};font-weight:600;margin-left:4px">${esc(domPole)}</span></span>
        <span style="font-variant-numeric:tabular-nums"><strong style="color:#111827">${domPct}%</strong> <span style="color:#6B7280;font-size:9px">P${pos >= 0 ? '+' : ''}${pos.toFixed(0)} · D${d.toFixed(0)}%</span></span>
      </div>
      <svg viewBox="0 0 100 6" width="100%" height="9" preserveAspectRatio="none" style="display:block;border-radius:4px;overflow:hidden">
        <rect x="0" y="0" width="100" height="6" fill="#E5E7EB"/>
        <rect x="${bandLeft.toFixed(2)}" y="0" width="${bandW.toFixed(2)}" height="6" fill="${color}" fill-opacity="0.28"/>
        <rect x="${fillX.toFixed(2)}" y="0" width="${fillW.toFixed(2)}" height="6" fill="${color}"/>
        <rect x="49.7" y="0" width="0.6" height="6" fill="#111827"/>
        <circle cx="${posPct.toFixed(2)}" cy="3" r="2.2" fill="#111827" stroke="#FFFFFF" stroke-width="0.6"/>
      </svg>
      <div style="display:flex;justify-content:space-between;font-size:8.3px;color:#6B7280;margin-top:2px">
        <span>${esc(it ? it.negative_pole : def?.negative_pole ?? '')}</span>
        <span>${esc(it ? it.positive_pole : def?.positive_pole ?? '')}</span>
      </div>
    </div>`;
  }).join('');
}

/**
 * Full 100% EXPANDED Reasoning Tree SVG — every single Tier 1, Tier 2, and
 * Tier 3 node is expanded simultaneously with zero overlap and a dedicated left
 * tier-label gutter. Tier 2 and Tier 3 automatically wrap into balanced bands
 * (max 7 cards per row) so even a full 135-node Yggdrasil evaluation stays
 * razor sharp and readable on A4 PDF pages.
 */
function buildExpandedTreeSvg(
  responses: readonly ResponseRecord[],
  recalibrationEvents: readonly RecalibrationEvent[],
  coherence: number,
  isIt: boolean
): string {
  const graftByNode = new Map<string, RecalibrationEvent>();
  for (const ev of recalibrationEvents) graftByNode.set(ev.triggered_by_node, ev);

  const t1ByAxis = new Map<AxisName, ResponseRecord>();
  for (const r of responses) {
    if (r.tier === 1 && !t1ByAxis.has(r.category)) t1ByAxis.set(r.category, r);
  }
  const tier1 = CORE_AXES_ORDER.map((ax) => t1ByAxis.get(ax)).filter(
    (r): r is ResponseRecord => Boolean(r)
  );
  const tier2 = responses.filter((r) => r.tier === 2);
  const tier3 = responses.filter((r) => r.tier === 3);

  const LEFT_GUTTER = 104;
  const MAX_COLS = 7;
  const T1_W = 158, T1_H = 56, T1_GAP = 168;
  const T2_W = 152, T2_H = 52, T2_GAP = 162, T2_ROW_GAP = 72;
  const T3_W = 148, T3_H = 48, T3_GAP = 158, T3_ROW_GAP = 66;

  const t1StartX = LEFT_GUTTER + 16 + T1_W / 2;
  const t1Nodes = tier1.map((r, i) => ({ r, x: t1StartX + i * T1_GAP, y: 158 }));
  const t1Pos = new Map(t1Nodes.map((n) => [n.r.category, n]));

  const chunkRows = <T,>(items: T[], cols: number): T[][] => {
    const rows: T[][] = [];
    for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
    return rows;
  };

  // Order Tier 2 & Tier 3 by axis order so related branches stay adjacent within each wrapped band.
  const axisRank = (ax: AxisName) => CORE_AXES_ORDER.indexOf(ax);
  const t2Ordered = [...tier2].sort((a, b) => axisRank(a.category) - axisRank(b.category));
  const t3Ordered = [...tier3].sort((a, b) => axisRank(a.category) - axisRank(b.category));

  const t2Rows = chunkRows(t2Ordered, MAX_COLS);
  const t3Rows = chunkRows(t3Ordered, MAX_COLS);

  const contentCols = Math.max(
    tier1.length,
    t2Rows.length ? Math.max(...t2Rows.map((r) => r.length)) : 0,
    t3Rows.length ? Math.max(...t3Rows.map((r) => r.length)) : 0,
    6
  );
  const contentWidth = contentCols * T1_GAP;
  const W = LEFT_GUTTER + 24 + contentWidth;

  const layoutBand = (
    rows: ResponseRecord[][],
    startY: number,
    rowGap: number,
    cardW: number,
    cardGap: number
  ) => {
    const nodes: { r: ResponseRecord; x: number; y: number; rowIdx: number }[] = [];
    rows.forEach((row, rowIdx) => {
      const y = startY + rowIdx * rowGap;
      const rowWidth = (row.length - 1) * cardGap;
      const startX = LEFT_GUTTER + 16 + Math.max(cardW / 2, (contentWidth - rowWidth) / 2);
      row.forEach((r, colIdx) => {
        nodes.push({ r, x: startX + colIdx * cardGap, y, rowIdx });
      });
    });
    return nodes;
  };

  const t2StartY = 266;
  const t2Nodes = layoutBand(t2Rows, t2StartY, T2_ROW_GAP, T2_W, T2_GAP);
  const t2Pos = new Map<AxisName, { x: number; y: number }>();
  for (const n of t2Nodes) {
    if (!t2Pos.has(n.r.category)) t2Pos.set(n.r.category, { x: n.x, y: n.y });
  }

  const hasT2 = t2Nodes.length > 0;
  const t2BottomY = hasT2
    ? t2StartY + (t2Rows.length - 1) * T2_ROW_GAP + T2_H / 2
    : 158 + T1_H / 2;

  const t3StartY = t2BottomY + 62;
  const t3Nodes = layoutBand(t3Rows, t3StartY, T3_ROW_GAP, T3_W, T3_GAP);
  const hasT3 = t3Nodes.length > 0;
  const t3BottomY = hasT3
    ? t3StartY + (t3Rows.length - 1) * T3_ROW_GAP + T3_H / 2
    : t2BottomY;

  const H = t3BottomY + 28;
  const rootX = t1Nodes.length
    ? (t1Nodes[0]!.x + t1Nodes[t1Nodes.length - 1]!.x) / 2
    : W / 2;

  const curve = (x1: number, y1: number, x2: number, y2: number) => {
    const my = y1 + (y2 - y1) * 0.5;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${my.toFixed(1)}, ${x2.toFixed(1)} ${my.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  const getSub = (r: ResponseRecord) => {
    const exact = SUBDOMAIN_LABELS[r.node_id];
    if (exact) return isIt ? exact.it : exact.en;
    return isIt ? AXIS_IT[r.category].name : r.category;
  };
  const getChoice = (r: ResponseRecord) =>
    isIt ? NODES_IT[r.node_id]?.choices?.[r.choice_id]?.label ?? r.choice_label : r.choice_label;

  const edges1 = t1Nodes
    .map((n) => `<path d="${curve(rootX, 74, n.x, n.y - T1_H / 2)}" fill="none" stroke="${graftByNode.has(n.r.node_id) ? '#B85D3B' : '#4C6B5C'}" stroke-width="2.4" ${graftByNode.has(n.r.node_id) ? 'stroke-dasharray="5 3"' : ''}/>`)
    .join('');

  // Connect first row of Tier 2 directly to Tier 1 parent nodes; connect subsequent rows with subtle spine lines to avoid spiderweb clutter.
  const edges2 = t2Nodes
    .map((n) => {
      const g = graftByNode.has(n.r.node_id);
      if (n.rowIdx === 0) {
        const px = t1Pos.get(n.r.category)?.x ?? rootX;
        const py = (t1Pos.get(n.r.category)?.y ?? 158) + T1_H / 2;
        return `<path d="${curve(px, py, n.x, n.y - T2_H / 2)}" fill="none" stroke="${g ? '#B85D3B' : '#648574'}" stroke-width="1.8" ${g ? 'stroke-dasharray="4 3"' : ''}/>`;
      }
      const prevRowY = n.y - T2_ROW_GAP + T2_H / 2;
      return `<line x1="${n.x.toFixed(1)}" y1="${prevRowY.toFixed(1)}" x2="${n.x.toFixed(1)}" y2="${(n.y - T2_H / 2).toFixed(1)}" stroke="${g ? '#B85D3B' : '#94ADA0'}" stroke-width="1.3" ${g ? 'stroke-dasharray="3 3"' : ''}/>`;
    })
    .join('');

  const edges3 = t3Nodes
    .map((n) => {
      const g = graftByNode.has(n.r.node_id);
      if (n.rowIdx === 0) {
        const p2 = t2Pos.get(n.r.category);
        const p1 = t1Pos.get(n.r.category);
        const px = p2?.x ?? p1?.x ?? rootX;
        const py = hasT2 ? t2BottomY : (p1?.y ?? 158) + T1_H / 2;
        return `<path d="${curve(px, py, n.x, n.y - T3_H / 2)}" fill="none" stroke="${g ? '#B85D3B' : '#7E9C8B'}" stroke-width="1.4" stroke-opacity="0.7" ${g ? 'stroke-dasharray="4 3"' : ''}/>`;
      }
      const prevRowY = n.y - T3_ROW_GAP + T3_H / 2;
      return `<line x1="${n.x.toFixed(1)}" y1="${prevRowY.toFixed(1)}" x2="${n.x.toFixed(1)}" y2="${(n.y - T3_H / 2).toFixed(1)}" stroke="${g ? '#B85D3B' : '#B4C7BD'}" stroke-width="1.1" ${g ? 'stroke-dasharray="3 3"' : ''}/>`;
    })
    .join('');

  const renderNode = (
    r: ResponseRecord,
    x: number,
    y: number,
    w: number,
    h: number,
    tierTag: string
  ) => {
    const g = graftByNode.has(r.node_id);
    const accent = g ? '#B85D3B' : AXIS_COLORS[r.category];
    const fill = g ? '#FCEAE3' : '#FFFFFF';
    return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="${accent}" stroke-width="1.6"/>
      <rect x="${-w / 2 + 8}" y="${-h / 2 + 8}" width="18" height="18" rx="5" fill="${accent}"/>
      <g transform="translate(${-w / 2 + 10.5},${-h / 2 + 10.5}) scale(0.54)" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${axisGlyphPaths(r.category)}</g>
      <text x="${-w / 2 + 31}" y="${-h / 2 + 17}" font-size="9" font-weight="700" fill="${g ? '#9A3412' : '#111827'}">${esc(trunc(getSub(r), 19))}</text>
      <text x="${-w / 2 + 31}" y="${-h / 2 + 26.5}" font-size="7.2" fill="#6B7280">${esc(isIt ? AXIS_IT[r.category].name : r.category)} · ${tierTag}</text>
      <text x="${-w / 2 + 8}" y="${h / 2 - 9}" font-size="7.8" fill="#374151">${esc(trunc(getChoice(r), 22))}</text>
    </g>`;
  };

  const nodes1 = t1Nodes.map((n) => renderNode(n.r, n.x, n.y, T1_W, T1_H, 'T1')).join('');
  const nodes2 = t2Nodes.map((n) => renderNode(n.r, n.x, n.y, T2_W, T2_H, 'T2')).join('');
  const nodes3 = t3Nodes.map((n) => renderNode(n.r, n.x, n.y, T3_W, T3_H, 'T3')).join('');

  const t2BandMidY = hasT2 ? (t2StartY + t2StartY + (t2Rows.length - 1) * T2_ROW_GAP) / 2 : 0;
  const t3BandMidY = hasT3 ? (t3StartY + t3StartY + (t3Rows.length - 1) * T3_ROW_GAP) / 2 : 0;

  return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="100%" style="display:block;border:1px solid #D4DAD1;border-radius:10px;background:#ECEFE9" role="img" aria-label="Full Expanded Reasoning Tree">
    <rect x="0" y="0" width="${LEFT_GUTTER - 6}" height="${H.toFixed(0)}" fill="#E1E6DD"/>
    <line x1="${LEFT_GUTTER - 6}" y1="0" x2="${LEFT_GUTTER - 6}" y2="${H.toFixed(0)}" stroke="#CBD3C7" stroke-width="1.2"/>
    <text x="12" y="54" font-size="9" font-weight="700" fill="#4B5563">${isIt ? 'ORIGINE' : 'ORIGIN'}</text>
    <text x="12" y="161" font-size="9" font-weight="700" fill="#1D4B3B">${isIt ? 'RADICI · T1' : 'ROOTS · T1'}</text>
    ${hasT2 ? `<text x="12" y="${(t2BandMidY - 2).toFixed(1)}" font-size="9" font-weight="700" fill="#4B5563">${isIt ? 'RAMI · T2' : 'BRANCHES · T2'}</text><text x="12" y="${(t2BandMidY + 10).toFixed(1)}" font-size="7.5" fill="#6B7280">${t2Nodes.length} ${isIt ? 'nodi' : 'nodes'}</text>` : ''}
    ${hasT3 ? `<text x="12" y="${(t3BandMidY - 2).toFixed(1)}" font-size="9" font-weight="700" fill="#4B5563">${isIt ? 'CHIOMA · T3' : 'CANOPY · T3'}</text><text x="12" y="${(t3BandMidY + 10).toFixed(1)}" font-size="7.5" fill="#6B7280">${t3Nodes.length} ${isIt ? 'nodi' : 'nodes'}</text>` : ''}
    ${edges1}${edges2}${edges3}
    <g transform="translate(${rootX.toFixed(1)}, 50)">
      <rect x="-126" y="-24" width="252" height="48" rx="12" fill="#1D4B3B"/>
      <text y="-3" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">${isIt ? 'Radice Epistemica' : 'Epistemic Root'}</text>
      <text y="12" text-anchor="middle" font-size="9.5" fill="#D1FAE5">${Math.round(coherence)}% ${isIt ? 'Coerenza' : 'Coherence'} · ${responses.length} ${isIt ? 'nodi' : 'nodes'}</text>
    </g>
    ${nodes1}${nodes2}${nodes3}
  </svg>`;
}

/**
 * Generates the complete standalone HTML5 + inline vector SVG A4 PDF report.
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
  const treeSvg = buildExpandedTreeSvg(responses, recalibrationEvents, coherence, isIt);

  const graftByNode = new Map<string, RecalibrationEvent>();
  for (const ev of recalibrationEvents) graftByNode.set(ev.triggered_by_node, ev);

  const auditRowsHtml = responses
    .map((r, i) => {
      const choiceTxt = isIt
        ? NODES_IT[r.node_id]?.choices?.[r.choice_id]?.label ?? r.choice_label
        : r.choice_label;
      const graft = graftByNode.get(r.node_id);
      const axLbl = isIt ? AXIS_IT[r.category].name : r.category;
      const note = graft
        ? `<span style="color:#9A3412;font-weight:600">${esc(isIt ? RECAL_IT[graft.rule_id] ?? graft.description : graft.description)}</span>`
        : '—';
      return `<tr>
        <td style="font-variant-numeric:tabular-nums;color:#6B7280">${i + 1}</td>
        <td><strong>T${r.tier}</strong></td>
        <td><span style="display:inline-block;width:7px;height:7px;border-radius:99px;background:${AXIS_COLORS[r.category]};margin-right:5px"></span>${esc(axLbl)}</td>
        <td>${esc(choiceTxt)}</td>
        <td style="font-size:8.6px">${note}</td>
      </tr>`;
    })
    .join('');

  const emblemsHtml = emblems
    .map(
      (em) => `<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px">
        ${emblemSvg(em, 44)}
        <div style="font-size:9px;font-weight:700;line-height:1.15;color:#111827">${esc(isIt ? em.label_it : em.label_en)}</div>
        <div style="font-size:7.6px;color:#6B7280">${esc(isIt ? em.slot_it : em.slot_en)}</div>
      </div>`
    )
    .join('');

  const valuesHtml = coreValues
    .map((cv, idx) => {
      const pos = cv.score >= 0;
      const domPct = pos ? cv.pct : 100 - cv.pct;
      const chosen = pos
        ? isIt ? cv.def.pos_label_it : cv.def.pos_label_en
        : isIt ? cv.def.neg_label_it : cv.def.neg_label_en;
      const cat = (isIt ? cv.def.name_it : cv.def.name_en).split(' vs.')[0] ?? '';
      return `<div style="background:${VALUE_TILE_COLORS[idx % VALUE_TILE_COLORS.length]};color:#FFFFFF;border-radius:7px;padding:6px 8px;display:flex;justify-content:space-between;align-items:center;gap:6px;break-inside:avoid">
        <div style="min-width:0">
          <div style="font-size:6.8px;text-transform:uppercase;opacity:0.86;letter-spacing:0.04em;font-weight:600">${esc(cat)}</div>
          <div style="font-size:8.8px;font-weight:700;line-height:1.15">${esc(chosen)}</div>
        </div>
        <span style="font-size:9px;font-weight:700;font-variant-numeric:tabular-nums">${domPct}%</span>
      </div>`;
    })
    .join('');

  const subAxesHtml = (['governance', 'economy', 'society', 'future_planet'] as SubAxisDomain[])
    .map((dom) => {
      const items = subAxes.filter((s) => s.def.domain === dom);
      const rows = items
        .map((sa) => {
          const domPos = sa.score >= 0;
          const domPct = domPos ? sa.pct : 100 - sa.pct;
          const pole = domPos
            ? isIt ? sa.def.pos_pole_it : sa.def.pos_pole_en
            : isIt ? sa.def.neg_pole_it : sa.def.neg_pole_en;
          return `<div style="margin-bottom:5px">
            <div style="display:flex;justify-content:space-between;font-size:8.5px;margin-bottom:2px">
              <strong>${esc(isIt ? sa.def.name_it : sa.def.name_en)}</strong>
              <span style="color:${sa.def.color};font-weight:700">${domPct}% ${esc(pole)}</span>
            </div>
            <svg viewBox="0 0 100 4" width="100%" height="5" preserveAspectRatio="none" style="display:block;border-radius:3px">
              <rect x="0" y="0" width="100" height="4" fill="#E5E7EB"/>
              <rect x="${domPos ? 50 : sa.pct}" y="0" width="${Math.abs(sa.pct - 50)}" height="4" fill="${sa.def.color}"/>
              <rect x="49.6" y="0" width="0.8" height="4" fill="#111827"/>
            </svg>
          </div>`;
        })
        .join('');
      return `<div style="border:1px solid #E2E7DF;border-radius:8px;padding:8px 10px;background:#F8F9F7;break-inside:avoid">
        <div style="font-size:8.2px;font-weight:700;text-transform:uppercase;color:#1D4B3B;letter-spacing:0.05em;margin-bottom:5px">${esc(isIt ? DOMAIN_META[dom].it : DOMAIN_META[dom].en)}</div>
        ${rows}
      </div>`;
    })
    .join('');

  const conflictsHtml = conflicts
    .map((c) => {
      const sideLabel = c.side === 'neutral'
        ? isIt ? 'Neutrale' : 'Neutral'
        : c.side === 'A'
        ? isIt ? c.def.side_a_it : c.def.side_a_en
        : isIt ? c.def.side_b_it : c.def.side_b_en;
      const sideColor = c.side === 'neutral' ? '#64748B' : c.side === 'A' ? c.def.side_a_color : c.def.side_b_color;
      return `<tr>
        <td style="font-size:8px;color:#6B7280;text-transform:uppercase">${esc(c.def.category)}</td>
        <td style="font-weight:600">${esc(isIt ? c.def.title_it : c.def.title_en)}</td>
        <td><span style="color:${sideColor};font-weight:700">${esc(sideLabel)}</span></td>
        <td style="text-align:right;font-variant-numeric:tabular-nums"><strong>${c.pct}%</strong>${c.isUserOverride ? ' ★' : ''}</td>
      </tr>`;
    })
    .join('');

  const issuesHtml = issues
    .map((it) => {
      const stance = it.dominantPositive
        ? isIt ? it.def.pos_stance_it : it.def.pos_stance_en
        : isIt ? it.def.neg_stance_it : it.def.neg_stance_en;
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-radius:6px;background:#F8F9F7;border:1px solid #E2E7DF;font-size:8.7px;break-inside:avoid">
        <span><strong style="color:#111827">${esc(isIt ? it.def.topic_it : it.def.topic_en)}</strong>: <span style="color:${it.def.color};font-weight:600">${esc(stance)}</span></span>
        <strong style="font-variant-numeric:tabular-nums">${it.dominantPct}%</strong>
      </div>`;
    })
    .join('');

  const archiveSectionHtml =
    archiveResults.length > 0
      ? `<section class="section page-break-before">
          <div class="sec-kicker">${isIt ? 'TEST DELL’ARCHIVIO COMPLETATI' : 'COMPLETED ARCHIVE TESTS'}</div>
          <h2 class="sec-title">${isIt ? `Altri Test Completati (${archiveResults.length})` : `Completed Archive Tests (${archiveResults.length})`}</h2>
          <div style="display:grid;grid-template-columns:1fr;gap:10px">
            ${archiveResults
              .map((tr) => {
                const bars = tr.axes
                  .map((ax) => {
                    const dp = ax.score >= 0;
                    const dPct = dp ? ax.pct : 100 - ax.pct;
                    const lbl = dp ? (isIt ? ax.pos_it : ax.pos_en) : (isIt ? ax.neg_it : ax.neg_en);
                    return `<div style="margin-bottom:4px">
                      <div style="display:flex;justify-content:space-between;font-size:8.5px;margin-bottom:1.5px">
                        <strong>${esc(isIt ? ax.name_it : ax.name_en)}</strong>
                        <span style="color:${ax.color};font-weight:700">${dPct}% ${esc(lbl)}</span>
                      </div>
                      <svg viewBox="0 0 100 4" width="100%" height="5" preserveAspectRatio="none" style="display:block;border-radius:3px">
                        <rect x="0" y="0" width="100" height="4" fill="#E5E7EB"/>
                        <rect x="${dp ? 50 : ax.pct}" y="0" width="${Math.abs(ax.pct - 50)}" height="4" fill="${ax.color}"/>
                        <rect x="49.6" y="0" width="0.8" height="4" fill="#111827"/>
                      </svg>
                    </div>`;
                  })
                  .join('');
                return `<div style="border:1.2px solid #D4DAD1;border-radius:10px;overflow:hidden;break-inside:avoid">
                  <div style="background:${esc(tr.accent)};color:#FFFFFF;padding:8px 12px;display:flex;justify-content:space-between;align-items:center">
                    <div>
                      <div style="font-size:7.6px;opacity:0.86;text-transform:uppercase;letter-spacing:0.06em">${esc(tr.mode)} · ${tr.questionCount} Q · ${esc(tr.completedAt.slice(0, 10))}</div>
                      <div style="font-size:12.5px;font-weight:700">${esc(isIt ? tr.title_it : tr.title_en)}</div>
                    </div>
                    <div style="text-align:right">
                      <div style="font-size:7.5px;opacity:0.86">${esc(isIt ? tr.topArchetype.title_it : tr.topArchetype.title_en)}</div>
                      <div style="font-size:15px;font-weight:700;font-variant-numeric:tabular-nums">${tr.topArchetype.fitPct}%</div>
                    </div>
                  </div>
                  <div style="padding:9px 12px;background:#FFFFFF">
                    <p style="margin:0 0 7px;font-size:8.6px;color:#374151">${esc(isIt ? tr.topArchetype.summary_it : tr.topArchetype.summary_en)}</p>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 14px">${bars}</div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </section>`
      : '';

  const leafMarkSvg = `<svg width="24" height="24" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">
    <defs><mask id="pdf-leaf-mask"><rect width="32" height="32" fill="#FFFFFF"/><path d="M7.5 24.5L21 11" stroke="#000000" stroke-width="2.2" stroke-linecap="round"/><path d="M13.8 18.2L13.5 13.5M13.8 18.2L18.5 18.5" stroke="#000000" stroke-width="1.6" stroke-linecap="round"/></mask></defs>
    <path d="M5.5 26.5C5.5 13.2 13.8 4.8 27 4C26.2 17.2 17.8 26.5 5.5 26.5Z" fill="#FFFFFF" mask="url(#pdf-leaf-mask)"/>
    <path d="M4.2 27.8L7.2 24.8" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;

  const portraitHtml = portraitDataUrl
    ? `<img src="${portraitDataUrl}" alt="${esc(topAnchor?.anchor.thinker_name ?? '')}" style="width:74px;height:74px;border-radius:10px;object-fit:cover;object-position:top center;border:2px solid rgba(255,255,255,0.4);flex-shrink:0"/>`
    : '';

  const traitsHtml = traits
    .map(
      (tr) => `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,0.16);color:#FFFFFF;font-size:8.2px;font-weight:600;margin-right:5px">◆ ${esc(isIt ? tr.label_it : tr.label_en)}</span>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
<meta charset="utf-8"/>
<title>OpenAxes — ${isIt ? 'Resoconto Diagnostico PDF' : 'Diagnostic PDF Report'} (${dateStr})</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "SF Pro Text", "Segoe UI", Roboto, sans-serif;
    color: #111827;
    background: #FFFFFF;
    font-size: 9.8px;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .section { margin-bottom: 14px; }
  .page-break-before { page-break-before: always; break-before: page; }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .sec-kicker {
    font-size: 7.4px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #1D4B3B;
    margin-bottom: 2px;
  }
  .sec-title {
    margin: 0 0 8px;
    font-size: 14.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #111827;
    border-bottom: 1px solid #D4DAD1;
    padding-bottom: 4px;
  }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .card {
    border: 1px solid #D4DAD1;
    border-radius: 10px;
    padding: 10px;
    background: #FFFFFF;
    break-inside: avoid;
  }
  table { width: 100%; border-collapse: collapse; font-size: 8.6px; }
  th {
    text-align: left;
    font-size: 7.4px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #4B5563;
    border-bottom: 1.2px solid #CBD3C7;
    padding: 4px 6px;
    background: #F4F6F3;
  }
  td { border-bottom: 0.8px solid #E5E7EB; padding: 4px 6px; vertical-align: top; }
  .footer-note {
    margin-top: 16px;
    padding-top: 8px;
    border-top: 1px solid #D4DAD1;
    display: flex;
    justify-content: space-between;
    font-size: 7.8px;
    color: #6B7280;
  }
</style>
</head>
<body>
  <!-- 1. EXECUTIVE COVER HEADER -->
  <header style="background:#1D4B3B;color:#FFFFFF;border-radius:12px;padding:16px 18px;margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:8px">
        ${leafMarkSvg}
        <strong style="font-size:15px;letter-spacing:-0.02em">OpenAxes</strong>
        <span style="font-size:9px;opacity:0.8">· ${isIt ? 'Resoconto Completo' : 'Full Diagnostic Report'}</span>
      </div>
      <div style="font-size:8.4px;opacity:0.88;font-variant-numeric:tabular-nums">
        ${MODE_LABELS[mode]} · ${responses.length} ${isIt ? 'nodi' : 'nodes'} · ${dateStr}
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:14px">
      <div style="min-width:0;flex:1">
        <div style="font-size:8px;letter-spacing:0.08em;text-transform:uppercase;color:#A7F3D0;font-weight:700;margin-bottom:2px">
          ${esc(topAnchor?.anchor.school_of_thought ?? 'OpenAxes Profile')}
        </div>
        <h1 style="margin:0 0 4px;font-size:24px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">
          ${esc(topAnchor?.anchor.label ?? '—')}
        </h1>
        <div style="font-size:10px;opacity:0.92;margin-bottom:8px">
          ${isIt ? 'Pensatore più affine' : 'Closest thinker'}: <strong>${esc(topAnchor?.anchor.thinker_name ?? '—')}</strong> (${Math.round(topAnchor?.confidenceScore ?? 0)}%) ·
          ${isIt ? 'Coerenza' : 'Coherence'}: <strong>${Math.round(coherence)}%</strong> ·
          ${isIt ? 'Innesti' : 'Grafts'}: <strong>${recalibrationEvents.length}</strong> ·
          ${isIt ? 'Compasso' : 'Compass'}: <strong>(${compass.x >= 0 ? '+' : ''}${compass.x.toFixed(0)}, ${compass.y >= 0 ? '+' : ''}${compass.y.toFixed(0)})</strong>
        </div>
        <div>${traitsHtml}</div>
      </div>
      ${portraitHtml}
    </div>
  </header>

  <!-- 2. CORE VISUAL CHARTS (COMPASS + RADAR + DUAL-STATE BARS) -->
  <section class="section avoid-break">
    <div class="sec-kicker">${isIt ? 'GRAFICI VETTORIALI PRINCIPALI' : 'CORE VECTOR CHARTS'}</div>
    <h2 class="sec-title">${isIt ? 'Compasso Politico e Profilo Polare' : 'Political Compass & Polar Profile'}</h2>
    <div class="grid-2" style="margin-bottom:10px">
      <div class="card">
        <div style="font-size:8.6px;font-weight:700;margin-bottom:4px;text-align:center">${isIt ? 'Compasso Ortogonale 2D' : '2D Orthogonal Compass'}</div>
        ${compassSvg}
      </div>
      <div class="card">
        <div style="font-size:8.6px;font-weight:700;margin-bottom:4px;text-align:center">${isIt ? 'Profilo Polare a 6 Assi' : '6-Axis Polar Profile'}</div>
        ${radarSvg}
      </div>
    </div>
    <div class="grid-2" style="gap:7px">${dualBarsHtml}</div>
  </section>

  <!-- 3. 100% EXPANDED REASONING TREE SVG -->
  <section class="section page-break-before">
    <div class="sec-kicker">${isIt ? 'PROCESSO COMPLETO (ESPANSO)' : 'FULL PROCESS (EXPANDED)'}</div>
    <h2 class="sec-title">${isIt ? 'Albero del Ragionamento Completo' : 'Full Expanded Reasoning Tree'}</h2>
    <p style="margin:0 0 8px;font-size:8.8px;color:#4B5563">
      ${isIt
        ? 'Tutti i nodi di primo, secondo e terzo livello sono espansi contemporaneamente in formato vettoriale SVG.'
        : 'All Tier 1, Tier 2, and Tier 3 nodes are expanded simultaneously in crisp vector SVG format.'}
    </p>
    ${treeSvg}

    ${recalibrationEvents.length > 0 ? `
      <div style="margin-top:10px">
        <div class="sec-kicker">${isIt ? 'INNESTI DI REVISIONE' : 'REVISION GRAFTS'}</div>
        <div style="display:flex;flex-direction:column;gap:5px">
          ${recalibrationEvents
            .map(
              (ev) => `<div style="border-left:3px solid #B85D3B;background:#FCEAE3;padding:6px 10px;border-radius:6px;font-size:8.7px;break-inside:avoid">
                <strong style="color:#9A3412">${esc(ev.rule_id)}</strong> — ${esc(isIt ? RECAL_IT[ev.rule_id] ?? ev.description : ev.description)}
              </div>`
            )
            .join('')}
        </div>
      </div>` : ''}

    <div style="margin-top:12px">
      <div class="sec-kicker">${isIt ? 'REGISTRO DELLE PREMESSE' : 'PREMISE LOG'}</div>
      <table>
        <thead>
          <tr>
            <th style="width:24px">#</th>
            <th style="width:34px">Tier</th>
            <th style="width:94px">${isIt ? 'Asse' : 'Axis'}</th>
            <th>${isIt ? 'Premessa Scelta' : 'Chosen Premise'}</th>
            <th style="width:170px">${isIt ? 'Note / Innesto' : 'Notes / Graft'}</th>
          </tr>
        </thead>
        <tbody>${auditRowsHtml}</tbody>
      </table>
    </div>
  </section>

  <!-- 4. IDENTITY EMBLEMS, THINKERS & CABINET -->
  <section class="section page-break-before">
    <div class="sec-kicker">${isIt ? 'IDENTITÀ E AFFINITÀ TEORICHE' : 'IDENTITY & THEORETICAL ALIGNMENT'}</div>
    <h2 class="sec-title">${isIt ? `I Tuoi ${emblems.length} Emblemi Identitari` : `Your ${emblems.length} Identity Emblems`}</h2>
    <div class="grid-4" style="margin-bottom:12px;background:#F8F9F7;border:1px solid #D4DAD1;border-radius:10px;padding:10px">
      ${emblemsHtml}
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="sec-kicker">${isIt ? 'PENSATORI PER RUOLO' : 'THINKERS BY ROLE'}</div>
        <table>
          <tbody>
            ${leaders
              .map(
                (ld) => `<tr>
                  <td style="font-size:7.6px;color:#6B7280;text-transform:uppercase">${esc(ld.role)}</td>
                  <td><strong>${esc(ld.anchor.thinker_name)}</strong><br/><span style="font-size:7.6px;color:#4B5563">${esc(ld.anchor.label)}</span></td>
                  <td style="text-align:right;font-weight:700;font-variant-numeric:tabular-nums">${Math.round(ld.confidenceScore)}%</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="card">
        <div class="sec-kicker">${isIt ? 'GABINETTO IDEALE (5 DICASTERI)' : 'IDEAL CABINET (5 SEATS)'}</div>
        <table>
          <tbody>
            ${cabinet
              .map(
                (seat) => `<tr>
                  <td style="font-size:7.6px;color:#6B7280">${esc(isIt ? seat.title_it : seat.title_en)}</td>
                  <td><strong>${esc(seat.anchor.thinker_name)}</strong></td>
                  <td style="text-align:right;font-weight:700;font-variant-numeric:tabular-nums">${Math.round(seat.confidenceScore)}%</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    ${topGov ? `
    <div class="card" style="margin-top:10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px">
        <div>
          <div class="sec-kicker">${isIt ? 'FORMA DI GOVERNO PIÙ AFFINE' : 'IDEAL FORM OF GOVERNMENT'}</div>
          <h3 style="margin:0;font-size:13px">${esc(isIt ? topGov.government.name_it : topGov.government.name_en)}</h3>
        </div>
        <strong style="font-size:13px;color:#1D4B3B;font-variant-numeric:tabular-nums">${Math.round(topGov.fitPct)}%</strong>
      </div>
      <p style="margin:0 0 6px;font-size:8.8px;color:#374151">${esc(isIt ? topGov.government.summary_it : topGov.government.summary_en)}</p>
      <div class="grid-3" style="font-size:8.2px;color:#374151">
        <div><strong>${isIt ? 'Istituzioni' : 'Institutions'}:</strong> ${esc(isIt ? topGov.government.institutions_it : topGov.government.institutions_en)}</div>
        <div><strong>${isIt ? 'Contrappesi' : 'Checks'}:</strong> ${esc(isIt ? topGov.government.checks_it : topGov.government.checks_en)}</div>
        <div><strong>${isIt ? 'Esempi' : 'Examples'}:</strong> ${esc(isIt ? topGov.government.examples_it : topGov.government.examples_en)}</div>
      </div>
    </div>` : ''}

    <div class="grid-3" style="margin-top:10px">
      <div class="card">
        <div class="sec-kicker">${isIt ? 'STATI MODERNI' : 'MODERN STATES'}</div>
        ${dimStates.modern
          .map(
            (dm) => `<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;font-size:8.6px">
              ${miniFlagSvg(dm.item.flag_colors)}
              <span style="flex:1"><strong>${esc(isIt ? dm.item.name_it : dm.item.name_en)}</strong><br/><span style="font-size:7.3px;color:#6B7280">${esc(dm.role)}</span></span>
              <strong>${Math.round(dm.fitPct)}%</strong>
            </div>`
          )
          .join('')}
      </div>
      <div class="card">
        <div class="sec-kicker">${isIt ? 'STATI STORICI' : 'HISTORICAL STATES'}</div>
        ${dimStates.historical
          .map(
            (dm) => `<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;font-size:8.6px">
              ${miniFlagSvg(dm.item.flag_colors)}
              <span style="flex:1"><strong>${esc(isIt ? dm.item.name_it : dm.item.name_en)}</strong><br/><span style="font-size:7.3px;color:#6B7280">${esc(dm.role)}</span></span>
              <strong>${Math.round(dm.fitPct)}%</strong>
            </div>`
          )
          .join('')}
      </div>
      <div class="card">
        <div class="sec-kicker">${isIt ? 'MOVIMENTI AFFINI' : 'CLOSEST MOVEMENTS'}</div>
        ${dimMovs
          .map(
            (dm) => `<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;font-size:8.6px">
              ${miniFlagSvg(dm.item.flag_colors)}
              <span style="flex:1"><strong>${esc(isIt ? dm.item.name_it : dm.item.name_en)}</strong><br/><span style="font-size:7.3px;color:#6B7280">${esc(dm.role)}</span></span>
              <strong>${Math.round(dm.fitPct)}%</strong>
            </div>`
          )
          .join('')}
      </div>
    </div>

    ${opposites.anchor && opposites.system ? `
    <div class="grid-2" style="margin-top:10px">
      <div class="card" style="background:#FEF2F2;border-color:#FECACA">
        <div class="sec-kicker" style="color:#991B1B">${isIt ? 'PENSATORE PIÙ DISTANTE' : 'FARTHEST THINKER'}</div>
        <strong>${esc(opposites.anchor.anchor.thinker_name)}</strong> (${opposites.anchorDivergencePct}% ${isIt ? 'divergenza' : 'divergence'})<br/>
        <span style="font-size:8.1px;color:#4B5563">${esc(opposites.anchor.anchor.label)}</span>
      </div>
      <div class="card" style="background:#FEF2F2;border-color:#FECACA">
        <div class="sec-kicker" style="color:#991B1B">${isIt ? 'SISTEMA PIÙ DISTANTE' : 'FARTHEST SYSTEM'}</div>
        <strong>${esc(isIt ? opposites.system.entry.name_it : opposites.system.entry.name_en)}</strong> (${opposites.systemDivergencePct}% ${isIt ? 'divergenza' : 'divergence'})<br/>
        <span style="font-size:8.1px;color:#4B5563">${esc(isIt ? opposites.system.entry.system_it : opposites.system.entry.system_en)}</span>
      </div>
    </div>` : ''}
  </section>

  <!-- 5. ALL 31 CORE VALUES, 12 SUB-AXES, 8 POLICY ISSUES & 18 CONFLICTS -->
  <section class="section page-break-before">
    <div class="sec-kicker">${isIt ? 'VALORI, SOTTO-ASSI E CONFLITTI' : 'VALUES, SUB-AXES & CONFLICTS'}</div>
    <h2 class="sec-title">${isIt ? `I Tuoi ${coreValues.length} Valori Fondamentali` : `Your ${coreValues.length} Core Values`}</h2>
    <div class="grid-3" style="gap:6px;margin-bottom:12px">${valuesHtml}</div>

    <div class="sec-kicker">${isIt ? '12 SOTTO-ASSI ANALITICI' : '12 ANALYTICAL SUB-AXES'}</div>
    <div class="grid-2" style="gap:8px;margin-bottom:12px">${subAxesHtml}</div>

    <div class="sec-kicker">${isIt ? '8 TEMI DI POLICY' : '8 POLICY ISSUES'}</div>
    <div class="grid-2" style="gap:6px;margin-bottom:12px">${issuesHtml}</div>

    <div class="sec-kicker">${isIt ? '18 CONFLITTI E POSIZIONI PERSONALI (★ = scelta manuale)' : '18 CONFLICTS & PERSONAL STANCES (★ = manual override)'}</div>
    <table>
      <thead>
        <tr>
          <th style="width:74px">${isIt ? 'Tipo' : 'Category'}</th>
          <th>${isIt ? 'Tema / Conflitto' : 'Dilemma / Conflict'}</th>
          <th>${isIt ? 'Posizione' : 'Stance'}</th>
          <th style="width:58px;text-align:right">%</th>
        </tr>
      </thead>
      <tbody>${conflictsHtml}</tbody>
    </table>
  </section>

  ${archiveSectionHtml}

  <footer class="footer-note">
    <span>OpenAxes — ${isIt ? 'Report Diagnostico Vettoriale SVG/PDF (100% locale e open source)' : 'Vector SVG/PDF Diagnostic Report (100% local & open source)'}</span>
    <span>lexp-hub.github.io/openaxes · ${dateStr}</span>
  </footer>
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
 * Generates the vector SVG report and opens the browser's native Print-to-PDF
 * dialog via a hidden iframe (with a Blob new-tab fallback if blocked).
 */
export async function openAndPrintPdfReport(
  input: Omit<PdfReportInput, 'portraitDataUrl'>,
  basePath = ''
): Promise<void> {
  const topAnchorId = input.rankedAnchors[0]?.anchor.anchor_id;
  const portraitDataUrl = topAnchorId
    ? await fetchAsDataUrl(`${basePath}/portraits/${topAnchorId}.jpg`)
    : null;

  const html = buildPrintablePdfReportHtml({ ...input, portraitDataUrl });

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
