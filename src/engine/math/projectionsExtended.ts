/**
 * @fileoverview Extended Downstream Projections for OpenAxes
 *
 * All functions in this module are pure downstream projections of OpenAxes'
 * dual-state vectors (positions P_i ∈ [-100, 100]^6, doubt D_i ∈ [0, 100]^6)
 * plus optional node response history. Zero extra questions are required:
 *   - `rankFormsOfGovernment`: Matches P_i, D_i to 22 institutional models.
 *   - `computeCoreValues`: Projects 6 axes onto 16 Core Values (including
 *     corporate activism, mutualism, distributism, syndicalism, and public credit).
 *   - `computeSubAxes`: Derives 12 domain-grouped subcategories (Governance,
 *     Economy, Society, Future & Planet), applying optional response nudges.
 *   - `computePolicyIssues`: Derives 8 concrete policy stances.
 *   - `computeConflictStances`: Derives 18 modern, historical, and personal
 *     dilemmas (Pro A / Neutral / Pro B) with percentage and user overrides.
 *   - `buildIdealCabinet`: Selects 5 distinct thinkers for 5 ministerial portfolios.
 *   - `computeDimensionalLeaders`: 5 distinct thinkers (2 Overall + Political / Economic / Social).
 *   - `computeDimensionalStates`: Modern & Historical states by Political / Economic / Social fit.
 *   - `computeDimensionalMovements`: 3 distinct movements by Political / Economic / Social fit.
 *   - `computeIdentityEmblems`: 8 crisp circular identity emblems.
 *   - `computeFarthestOpposites`: Identifies the most divergent ideology & system.
 */
import {
  AnchorMatch,
  AxisName,
  CORE_AXES_ORDER,
  ResponseRecord,
  TheoreticalAnchor,
} from '../dag/types';
import {
  computeAnchorDistance,
  computeSimilarityPct,
  computeVectorMatchPct,
} from './projection';
import { AXIS_INDEX_MAP, clamp } from './vector';

export interface FormOfGovernment {
  id: string;
  name_en: string;
  name_it: string;
  category_en: string;
  category_it: string;
  summary_en: string;
  summary_it: string;
  institutions_en: string;
  institutions_it: string;
  checks_en: string;
  checks_it: string;
  examples_en: string;
  examples_it: string;
  vector: Partial<Record<AxisName, number>>;
}

export interface GovernmentMatch {
  government: FormOfGovernment;
  distance: number;
  fitPct: number;
}

export interface CoreValueDef {
  id: string;
  name_en: string;
  name_it: string;
  neg_label_en: string;
  neg_label_it: string;
  pos_label_en: string;
  pos_label_it: string;
  desc_en: string;
  desc_it: string;
  color: string;
  weights: Partial<Record<AxisName, number>>;
}

export interface CoreValueScore {
  def: CoreValueDef;
  score: number;
  pct: number;
  doubtPct: number;
}

export type SubAxisDomain = 'governance' | 'economy' | 'society' | 'future_planet';

export interface SubAxisNudge {
  node_id: string;
  choice_id: string;
  delta: number;
}

export interface SubAxisDef {
  id: string;
  domain: SubAxisDomain;
  name_en: string;
  name_it: string;
  neg_pole_en: string;
  neg_pole_it: string;
  pos_pole_en: string;
  pos_pole_it: string;
  color: string;
  weights: Partial<Record<AxisName, number>>;
  node_nudges?: SubAxisNudge[];
}

export interface SubAxisScore {
  def: SubAxisDef;
  score: number;
  pct: number;
  doubtPct: number;
}

export interface PolicyIssueDef {
  id: string;
  topic_en: string;
  topic_it: string;
  neg_stance_en: string;
  neg_stance_it: string;
  pos_stance_en: string;
  pos_stance_it: string;
  color: string;
  weights: Partial<Record<AxisName, number>>;
}

export interface PolicyIssueScore {
  def: PolicyIssueDef;
  score: number;
  pct: number;
  dominantPct: number;
  dominantPositive: boolean;
}

export interface CabinetSeat {
  seat_id: string;
  title_en: string;
  title_it: string;
  anchor: TheoreticalAnchor;
  confidenceScore: number;
  distance: number;
}

export interface SystemVectorRef {
  id: string;
  era?: 'modern' | 'historical';
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  system_en: string;
  system_it: string;
  vector: Partial<Record<AxisName, number>>;
  alignment_en?: string;
  alignment_it?: string;
  friction_en?: string;
  friction_it?: string;
}

export interface MovementVectorRef {
  id: string;
  region: 'italia_eu' | 'global' | 'historical';
  flag_colors?: string[];
  name_en: string;
  name_it: string;
  summary_en: string;
  summary_it: string;
  vector: Partial<Record<AxisName, number>>;
}

export type DimensionRole = 'overall' | 'politically' | 'economically' | 'socially';

export interface DimensionalLeader {
  role: DimensionRole;
  anchor: TheoreticalAnchor;
  confidenceScore: number;
  distance: number;
}

export interface DimensionalMatch<T> {
  role: 'politically' | 'economically' | 'socially';
  item: T;
  fitPct: number;
  distance: number;
}

export interface DivergingAxis {
  axis: AxisName;
  gap: number;
  userVal: number;
  targetVal: number;
}

export interface OppositesSummary {
  anchor: AnchorMatch | null;
  anchorDivergencePct: number;
  anchorTopAxes: DivergingAxis[];
  system: { entry: SystemVectorRef; distance: number; fitPct: number } | null;
  systemDivergencePct: number;
  systemTopAxes: DivergingAxis[];
}

export type EmblemIcon =
  | 'scales'
  | 'sprout'
  | 'crown'
  | 'cog'
  | 'globe'
  | 'yin'
  | 'flag'
  | 'shield'
  | 'handshake'
  | 'landmark'
  | 'zap'
  | 'compass'
  | 'users'
  | 'hexagon'
  | 'sparkles'
  | 'coins'
  | 'trending'
  | 'flame';

export interface IdeologyEmblem {
  id: string;
  slot_en: string;
  slot_it: string;
  label_en: string;
  label_it: string;
  bg: string;
  accent: string;
  secondaryBg?: string;
  icon: EmblemIcon;
}

/** Axis weight tuples: [Sovereignty, Economy, Culture, Progress, Ecology, Justice] */
const POLITICAL_WEIGHTS = new Float64Array([0.65, 0.0, 0.0, 0.0, 0.0, 0.35]);
const ECONOMIC_WEIGHTS = new Float64Array([0.1, 0.85, 0.0, 0.0, 0.05, 0.0]);
const SOCIAL_WEIGHTS = new Float64Array([0.0, 0.0, 0.55, 0.2, 0.25, 0.0]);

function projectWeightedValue(
  positions: Float64Array,
  doubt: Float64Array,
  weights: Partial<Record<AxisName, number>>
): { score: number; doubtPct: number } {
  const entries = Object.entries(weights) as [AxisName, number][];
  let absSum = 0;
  for (const [, w] of entries) {
    absSum += Math.abs(w);
  }
  if (absSum === 0) return { score: 0, doubtPct: 100 };

  let score = 0;
  let doubtPct = 0;
  for (const [axis, w] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    const nw = w / absSum;
    score += nw * (positions[idx] ?? 0);
    doubtPct += Math.abs(nw) * (doubt[idx] ?? 100);
  }

  return {
    score: clamp(score, -100, 100),
    doubtPct: clamp(doubtPct, 0, 100),
  };
}

function computeWeightedVectorMatch(
  positions: Float64Array,
  doubt: Float64Array,
  targetVector: Partial<Record<AxisName, number>>,
  weights: Float64Array
): { distance: number; fitPct: number } {
  const entries = Object.entries(targetVector) as [AxisName, number][];
  if (entries.length === 0) return { distance: 999, fitPct: 0 };

  let weightSum = 0;
  for (const [axis] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    weightSum += Math.max(0, weights[idx] ?? 0);
  }
  if (weightSum === 0) {
    return computeVectorMatchPct(positions, doubt, targetVector);
  }

  let squaredSum = 0;
  let weightedDoubt = 0;
  for (const [axis, targetVal] of entries) {
    const idx = AXIS_INDEX_MAP[axis];
    if (idx === undefined) continue;
    const w = Math.max(0, weights[idx] ?? 0) / weightSum;
    const diff = (positions[idx] ?? 0) - targetVal;
    squaredSum += w * diff * diff;
    weightedDoubt += w * (doubt[idx] ?? 100);
  }

  const distance = Math.sqrt(squaredSum) * (1 + weightedDoubt / 200);
  const fitPct = computeSimilarityPct(positions, doubt, targetVector, weights);
  return { distance, fitPct };
}

/** Ranks all institutional forms of government by doubt-weighted Euclidean fit. */
export function rankFormsOfGovernment(
  positions: Float64Array,
  doubt: Float64Array,
  governments: readonly FormOfGovernment[]
): GovernmentMatch[] {
  return governments
    .map((government) => ({
      government,
      ...computeVectorMatchPct(positions, doubt, government.vector),
    }))
    .sort((a, b) => a.distance - b.distance);
}

/** Computes Core Values from the 6-axis dual-state vectors. */
export function computeCoreValues(
  positions: Float64Array,
  doubt: Float64Array,
  defs: readonly CoreValueDef[]
): CoreValueScore[] {
  return defs.map((def) => {
    const { score, doubtPct } = projectWeightedValue(positions, doubt, def.weights);
    return {
      def,
      score,
      pct: Math.round(((score + 100) / 200) * 100),
      doubtPct,
    };
  });
}

/** Computes the 12 domain-grouped analytical sub-axes, applying optional response nudges. */
export function computeSubAxes(
  positions: Float64Array,
  doubt: Float64Array,
  responses: readonly ResponseRecord[],
  defs: readonly SubAxisDef[]
): SubAxisScore[] {
  const responseLookup = new Map<string, string>();
  for (const r of responses) {
    responseLookup.set(r.node_id, r.choice_id);
  }

  return defs.map((def) => {
    const base = projectWeightedValue(positions, doubt, def.weights);
    let nudged = base.score;
    if (def.node_nudges) {
      for (const n of def.node_nudges) {
        if (responseLookup.get(n.node_id) === n.choice_id) {
          nudged += n.delta;
        }
      }
    }
    const clampedScore = clamp(nudged, -100, 100);
    return {
      def,
      score: clampedScore,
      pct: Math.round(((clampedScore + 100) / 200) * 100),
      doubtPct: base.doubtPct,
    };
  });
}

/** Computes 8 concrete policy issue stances from the 6-axis profile. */
export function computePolicyIssues(
  positions: Float64Array,
  doubt: Float64Array,
  defs: readonly PolicyIssueDef[]
): PolicyIssueScore[] {
  return defs.map((def) => {
    const { score } = projectWeightedValue(positions, doubt, def.weights);
    const pct = Math.round(((score + 100) / 200) * 100);
    const dominantPositive = score >= 0;
    const dominantPct = dominantPositive ? pct : 100 - pct;
    return {
      def,
      score,
      pct,
      dominantPct,
      dominantPositive,
    };
  });
}

const CABINET_PORTFOLIOS: {
  seat_id: string;
  title_en: string;
  title_it: string;
  weights: number[];
}[] = [
  {
    seat_id: 'constitutional',
    title_en: 'Constitutional Architecture',
    title_it: 'Architettura Costituzionale',
    weights: [0.7, 0.05, 0.1, 0.0, 0.0, 0.15],
  },
  {
    seat_id: 'economy',
    title_en: 'Economic Allocation',
    title_it: 'Economia e Risorse',
    weights: [0.1, 0.75, 0.0, 0.05, 0.1, 0.0],
  },
  {
    seat_id: 'culture',
    title_en: 'Culture & Civil Society',
    title_it: 'Cultura e Società Civile',
    weights: [0.1, 0.0, 0.75, 0.05, 0.0, 0.1],
  },
  {
    seat_id: 'technology',
    title_en: 'Science & Technology',
    title_it: 'Scienza e Tecnologia',
    weights: [0.05, 0.1, 0.05, 0.7, 0.1, 0.0],
  },
  {
    seat_id: 'ecology_justice',
    title_en: 'Ecology & Justice',
    title_it: 'Ecologia e Giustizia',
    weights: [0.1, 0.0, 0.05, 0.0, 0.45, 0.4],
  },
];

/** Builds a 5-seat Ideal Cabinet of distinct thinkers weighted per portfolio. */
export function buildIdealCabinet(
  positions: Float64Array,
  doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[]
): CabinetSeat[] {
  const usedIds = new Set<string>();
  const seats: CabinetSeat[] = [];

  for (const portfolio of CABINET_PORTFOLIOS) {
    const wVec = new Float64Array(portfolio.weights);
    const ranked = anchors
      .map((anchor) => {
        const distance = computeAnchorDistance(positions, doubt, anchor, wVec);
        const confidenceScore = computeSimilarityPct(
          positions,
          doubt,
          anchor.target_vector,
          wVec
        );
        return { anchor, distance, confidenceScore };
      })
      .sort((a, b) => a.distance - b.distance);

    const pick = ranked.find((r) => !usedIds.has(r.anchor.anchor_id)) ?? ranked[0];
    if (!pick) continue;
    usedIds.add(pick.anchor.anchor_id);

    seats.push({
      seat_id: portfolio.seat_id,
      title_en: portfolio.title_en,
      title_it: portfolio.title_it,
      anchor: pick.anchor,
      confidenceScore: pick.confidenceScore,
      distance: pick.distance,
    });
  }

  return seats;
}

export type ConflictCategory = 'modern' | 'historical' | 'personal';
export type ConflictSide = 'A' | 'neutral' | 'B';

export interface ConflictDef {
  id: string;
  category: ConflictCategory;
  title_en: string;
  title_it: string;
  side_a_en: string;
  side_a_it: string;
  side_a_color: string;
  side_b_en: string;
  side_b_it: string;
  side_b_color: string;
  weights: Partial<Record<AxisName, number>>;
}

export interface ConflictResult {
  def: ConflictDef;
  score: number;
  side: ConflictSide;
  pct: number;
  isUserOverride: boolean;
}

/**
 * Evaluates modern, historical, and personal dilemmas (Pro A / Neutral / Pro B).
 * Explicit user overrides take precedence over the projected vector stance.
 */
export function computeConflictStances(
  positions: Float64Array,
  doubt: Float64Array,
  defs: readonly ConflictDef[],
  overrides?: Record<string, ConflictSide>
): ConflictResult[] {
  return defs.map((def) => {
    const { score } = projectWeightedValue(positions, doubt, def.weights);
    const override = overrides?.[def.id];
    if (override) {
      return {
        def,
        score,
        side: override,
        pct: override === 'neutral' ? 50 : 100,
        isUserOverride: true,
      };
    }

    if (score < -15) {
      return {
        def,
        score,
        side: 'A',
        pct: Math.round(((Math.abs(score) + 100) / 200) * 100),
        isUserOverride: false,
      };
    }
    if (score > 15) {
      return {
        def,
        score,
        side: 'B',
        pct: Math.round(((Math.abs(score) + 100) / 200) * 100),
        isUserOverride: false,
      };
    }
    return { def, score, side: 'neutral', pct: 50, isUserOverride: false };
  });
}

/**
 * Computes 5 distinct thinkers by role:
 *   #1 Overall, #2 Overall, Politically, Economically, Socially.
 */
export function computeDimensionalLeaders(
  positions: Float64Array,
  doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[]
): DimensionalLeader[] {
  const used = new Set<string>();
  const result: DimensionalLeader[] = [];

  const overallRanked = anchors
    .map((anchor) => {
      const distance = computeAnchorDistance(positions, doubt, anchor);
      return {
        anchor,
        distance,
        confidenceScore: computeSimilarityPct(positions, doubt, anchor.target_vector),
      };
    })
    .sort((a, b) => a.distance - b.distance);

  for (const pick of overallRanked.slice(0, 2)) {
    used.add(pick.anchor.anchor_id);
    result.push({ role: 'overall', ...pick });
  }

  const dims: { role: 'politically' | 'economically' | 'socially'; weights: Float64Array }[] = [
    { role: 'politically', weights: POLITICAL_WEIGHTS },
    { role: 'economically', weights: ECONOMIC_WEIGHTS },
    { role: 'socially', weights: SOCIAL_WEIGHTS },
  ];

  for (const dim of dims) {
    const ranked = anchors
      .map((anchor) => {
        const { distance, fitPct } = computeWeightedVectorMatch(
          positions,
          doubt,
          anchor.target_vector,
          dim.weights
        );
        return { anchor, distance, confidenceScore: fitPct };
      })
      .sort((a, b) => a.distance - b.distance);

    const pick = ranked.find((r) => !used.has(r.anchor.anchor_id)) ?? ranked[0];
    if (!pick) continue;
    used.add(pick.anchor.anchor_id);
    result.push({ role: dim.role, ...pick });
  }

  return result;
}

function pickByDimensions<T extends { id: string; vector: Partial<Record<AxisName, number>> }>(
  positions: Float64Array,
  doubt: Float64Array,
  items: readonly T[]
): DimensionalMatch<T>[] {
  const used = new Set<string>();
  const dims: { role: 'politically' | 'economically' | 'socially'; weights: Float64Array }[] = [
    { role: 'politically', weights: POLITICAL_WEIGHTS },
    { role: 'economically', weights: ECONOMIC_WEIGHTS },
    { role: 'socially', weights: SOCIAL_WEIGHTS },
  ];

  const out: DimensionalMatch<T>[] = [];
  for (const dim of dims) {
    const ranked = items
      .map((item) => ({
        item,
        ...computeWeightedVectorMatch(positions, doubt, item.vector, dim.weights),
      }))
      .sort((a, b) => a.distance - b.distance);
    const pick = ranked.find((r) => !used.has(r.item.id)) ?? ranked[0];
    if (!pick) continue;
    used.add(pick.item.id);
    out.push({ role: dim.role, item: pick.item, fitPct: pick.fitPct, distance: pick.distance });
  }
  return out;
}

/** Picks top Modern & Historical states across Political, Economic, and Social dimensions. */
export function computeDimensionalStates(
  positions: Float64Array,
  doubt: Float64Array,
  systems: readonly SystemVectorRef[]
): {
  modern: DimensionalMatch<SystemVectorRef>[];
  historical: DimensionalMatch<SystemVectorRef>[];
} {
  const modernPool = systems.filter((s) => (s.era ?? 'modern') === 'modern');
  const historicalPool = systems.filter((s) => s.era === 'historical');
  return {
    modern: pickByDimensions(positions, doubt, modernPool.length > 0 ? modernPool : systems),
    historical: pickByDimensions(
      positions,
      doubt,
      historicalPool.length > 0 ? historicalPool : systems
    ),
  };
}

/** Picks 3 distinct movements across Political, Economic, and Social dimensions. */
export function computeDimensionalMovements(
  positions: Float64Array,
  doubt: Float64Array,
  movements: readonly MovementVectorRef[]
): DimensionalMatch<MovementVectorRef>[] {
  return pickByDimensions(positions, doubt, movements);
}

/**
 * Generates 8 circular identity emblems summarizing the respondent's profile
 * across economic order, governance, culture, future horizon, ecology,
 * justice doctrine, strategy of change, and worldview scale.
 */
export function computeIdentityEmblems(positions: Float64Array): IdeologyEmblem[] {
  const sov = positions[0] ?? 0;
  const econ = positions[1] ?? 0;
  const cult = positions[2] ?? 0;
  const prog = positions[3] ?? 0;
  const eco = positions[4] ?? 0;
  const just = positions[5] ?? 0;

  // Disjoint icon pools across all 8 emblem slots so no two emblems can ever duplicate:
  //   1. em_econ   → handshake | cog | coins
  //   2. em_gov    → shield | landmark
  //   3. em_cult   → users | crown
  //   4. em_tech   → zap | hexagon
  //   5. em_eco    → sprout | sparkles
  //   6. em_just   → scales | yin
  //   7. em_change → compass | flame | trending
  //   8. em_world  → globe | flag

  // 1. Economic-Civic Archetype (Syndicalism, National-Syndicalism, Mutualism, Distributism, Georgism)
  const econEmblem: IdeologyEmblem =
    econ <= -50
      ? sov >= 35
        ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Syndicalist Commons', label_it: 'Sindacalismo Comunitario', bg: '#B91C1C', accent: '#FFFFFF', icon: 'handshake' }
        : { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Social Planning', label_it: 'Pianificazione Sociale', bg: '#991B1B', accent: '#FFFFFF', icon: 'cog' }
      : econ <= -18 && cult <= -35 && sov <= -25
      ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'National-Syndicalism', label_it: 'Nazional-Sindacalismo', bg: '#7F1D1D', secondaryBg: '#18181B', accent: '#FDE047', icon: 'cog' }
      : econ < -15
      ? sov >= 35
        ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Distributist Mutualism', label_it: 'Mutualismo Distributista', bg: '#0F766E', accent: '#FDE047', icon: 'handshake' }
        : { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Social-Distributism', label_it: 'Social-Distributismo', bg: '#B45309', accent: '#FFFFFF', icon: 'handshake' }
      : econ <= 28
      ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Social-Georgism', label_it: 'Social-Georgismo', bg: '#9F1239', accent: '#FFFFFF', icon: 'coins' }
      : { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Free Market Order', label_it: 'Ordine di Mercato', bg: '#D97706', accent: '#FFFFFF', icon: 'coins' };

  // 2. Governance Archetype
  const govEmblem: IdeologyEmblem =
    sov >= 55
      ? econ >= 30
        ? { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Minarchism', label_it: 'Minarchismo', bg: '#CA8A04', accent: '#FFFFFF', icon: 'shield' }
        : { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Communalism', label_it: 'Comunalismo', bg: '#0F766E', accent: '#FFFFFF', icon: 'landmark' }
      : sov >= 10
      ? { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Federal Consensus', label_it: 'Federalismo Consensuale', bg: '#0284C7', accent: '#FFFFFF', icon: 'landmark' }
      : { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Civic Sovereignty', label_it: 'Sovranità Civica', bg: '#1D4ED8', accent: '#FFFFFF', icon: 'shield' };

  // 3. Culture / Civil Ethos Archetype
  const cultEmblem: IdeologyEmblem =
    cult >= 20 && prog <= -15
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Progressive Conservatism', label_it: 'Conservatorismo Progressivo', bg: '#16A34A', secondaryBg: '#0284C7', accent: '#FFFFFF', icon: 'crown' }
      : cult >= 45 && sov >= 25
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Civil Libertarianism', label_it: 'Liberismo Civile', bg: '#0EA5E9', accent: '#FFFFFF', icon: 'users' }
      : cult >= 25
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Open Pluralism', label_it: 'Pluralismo Aperto', bg: '#0284C7', accent: '#FFFFFF', icon: 'users' }
      : cult <= -30
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Heritage Stewardship', label_it: 'Custodia Storica', bg: '#1E3A8A', accent: '#FFFFFF', icon: 'crown' }
      : { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Civic Nationalism', label_it: 'Nazionalismo Civico', bg: '#0369A1', accent: '#FFFFFF', icon: 'crown' };

  // 4. Tech / Future Archetype
  const techEmblem: IdeologyEmblem =
    prog >= 45
      ? { id: 'em_tech', slot_en: 'Future Horizon', slot_it: 'Orizzonte Futuro', label_en: 'Tech Acceleration', label_it: 'Accelerazione Tech', bg: '#6D28D9', accent: '#FFFFFF', icon: 'zap' }
      : prog <= -25
      ? { id: 'em_tech', slot_en: 'Future Horizon', slot_it: 'Orizzonte Futuro', label_en: 'Convivial Precaution', label_it: 'Precauzione Conviviale', bg: '#4D7C0F', accent: '#FFFFFF', icon: 'hexagon' }
      : { id: 'em_tech', slot_en: 'Future Horizon', slot_it: 'Orizzonte Futuro', label_en: 'Pragmatic Inquiry', label_it: 'Ricerca Pragmatica', bg: '#4338CA', accent: '#FFFFFF', icon: 'hexagon' };

  // 5. Ecological Archetype
  const ecoEmblem: IdeologyEmblem =
    eco >= 55 && econ <= -45
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Eco-Communism', label_it: 'Eco-Comunismo', bg: '#15803D', secondaryBg: '#991B1B', accent: '#FFFFFF', icon: 'sprout' }
      : eco >= 40 && prog >= 30
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Ecomodernism', label_it: 'Ecomodernismo', bg: '#059669', secondaryBg: '#6D28D9', accent: '#FFFFFF', icon: 'sparkles' }
      : eco >= 35
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Social Ecology', label_it: 'Ecologia Sociale', bg: '#15803D', accent: '#FFFFFF', icon: 'sprout' }
      : eco <= -25
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Industrial Scale', label_it: 'Scala Industriale', bg: '#334155', accent: '#FFFFFF', icon: 'sparkles' }
      : { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Green Moderation', label_it: 'Equilibrio Verde', bg: '#047857', accent: '#FFFFFF', icon: 'sprout' };

  // 6. Justice / Power Realism Archetype
  const justEmblem: IdeologyEmblem =
    just >= 40
      ? { id: 'em_just', slot_en: 'Justice & Doctrine', slot_it: 'Giustizia e Dottrina', label_en: 'Restorative Repair', label_it: 'Giustizia Riparativa', bg: '#0D9488', accent: '#FFFFFF', icon: 'scales' }
      : just <= -35
      ? { id: 'em_just', slot_en: 'Justice & Doctrine', slot_it: 'Giustizia e Dottrina', label_en: 'Realpolitik', label_it: 'Realpolitik', bg: '#000000', secondaryBg: '#FFFFFF', accent: '#000000', icon: 'yin' }
      : { id: 'em_just', slot_en: 'Justice & Doctrine', slot_it: 'Giustizia e Dottrina', label_en: 'Rule-of-Law Balance', label_it: 'Equilibrio di Diritto', bg: '#000000', secondaryBg: '#FFFFFF', accent: '#000000', icon: 'yin' };

  // 7. Change Strategy Archetype (Post-Left, Revolution, Reform, Continuity)
  const changeEmblem: IdeologyEmblem =
    sov >= 55 && cult >= 40 && prog <= 10
      ? { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Post-Left Autonomy', label_it: 'Autonomia Post-Left', bg: '#18181B', secondaryBg: '#0F766E', accent: '#FFFFFF', icon: 'compass' }
      : Math.abs(econ) >= 60 && Math.abs(prog) >= 35
      ? { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Systemic Rupture', label_it: 'Rottura Sistemica', bg: '#7C2D12', accent: '#FFFFFF', icon: 'flame' }
      : cult >= 10 || prog >= 0
      ? { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Evolutionary Reform', label_it: 'Riforma Graduale', bg: '#1D4B3B', accent: '#FFFFFF', icon: 'trending' }
      : { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Institutional Continuity', label_it: 'Continuità Istituzionale', bg: '#475569', accent: '#FFFFFF', icon: 'compass' };

  // 8. Worldview & Geographic Scale Archetype (Europeanism, Internationalism, Localism, Sovereignty)
  const worldEmblem: IdeologyEmblem =
    cult >= 30 && prog >= 15 && sov <= 15
      ? { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'European Federalism', label_it: 'Federalismo Europeo', bg: '#1E40AF', accent: '#FDE047', icon: 'globe' }
      : cult >= 30 && just >= 20
      ? { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'Internationalism', label_it: 'Internazionalismo', bg: '#0E7490', accent: '#FFFFFF', icon: 'globe' }
      : sov >= 40
      ? { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'Bioregional Localism', label_it: 'Localismo Bioregionale', bg: '#3F6212', accent: '#FFFFFF', icon: 'flag' }
      : { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'National Sovereignty', label_it: 'Sovranità Nazionale', bg: '#1E293B', accent: '#FFFFFF', icon: 'flag' };

  return [
    econEmblem,
    govEmblem,
    cultEmblem,
    techEmblem,
    ecoEmblem,
    justEmblem,
    changeEmblem,
    worldEmblem,
  ];
}

function getTopDivergingAxes(
  positions: Float64Array,
  targetVector: Partial<Record<AxisName, number>>
): DivergingAxis[] {
  const list: DivergingAxis[] = [];
  for (const axis of CORE_AXES_ORDER) {
    const targetVal = targetVector[axis];
    if (targetVal === undefined) continue;
    const idx = AXIS_INDEX_MAP[axis];
    const userVal = positions[idx] ?? 0;
    list.push({ axis, gap: Math.abs(userVal - targetVal), userVal, targetVal });
  }
  return list.sort((a, b) => b.gap - a.gap).slice(0, 2);
}

/** Finds the user's farthest ideology/thinker and farthest political system. */
export function computeFarthestOpposites(
  positions: Float64Array,
  doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[],
  systems: readonly SystemVectorRef[]
): OppositesSummary {
  const rankedAnchors = anchors
    .map((anchor) => {
      const distance = computeAnchorDistance(positions, doubt, anchor);
      const confidenceScore = computeSimilarityPct(positions, doubt, anchor.target_vector);
      return {
        anchor,
        distance,
        withinThreshold: distance <= anchor.euclidean_threshold,
        confidenceScore,
      } satisfies AnchorMatch;
    })
    .sort((a, b) => b.distance - a.distance);

  const rankedSystems = systems
    .map((entry) => ({
      entry,
      ...computeVectorMatchPct(positions, doubt, entry.vector),
    }))
    .sort((a, b) => b.distance - a.distance);

  const farAnchor = rankedAnchors[0] ?? null;
  const farSystem = rankedSystems[0] ?? null;

  return {
    anchor: farAnchor,
    anchorDivergencePct: farAnchor ? Math.round(100 - farAnchor.confidenceScore) : 0,
    anchorTopAxes: farAnchor
      ? getTopDivergingAxes(positions, farAnchor.anchor.target_vector)
      : [],
    system: farSystem,
    systemDivergencePct: farSystem ? Math.round(100 - farSystem.fitPct) : 0,
    systemTopAxes: farSystem
      ? getTopDivergingAxes(positions, farSystem.entry.vector)
      : [],
  };
}

export type EverydayAxisIcon =
  | 'federal'
  | 'democracy'
  | 'liberty'
  | 'culture'
  | 'peace'
  | 'private'
  | 'market'
  | 'global'
  | 'secular'
  | 'progress'
  | 'ecology'
  | 'tech';

export interface EverydayAxisScore {
  id: string;
  name_en: string;
  name_it: string;
  dominant_en: string;
  dominant_it: string;
  pos_en: string;
  pos_it: string;
  neg_en: string;
  neg_it: string;
  /** Signed score in [-100, +100] (positive = pos pole, negative = neg pole). */
  score: number;
  /** Dominant pole percentage in [50, 100]. */
  pct: number;
  /** Positive pole percentage in [0, 100]. */
  posPct: number;
  dominantPositive: boolean;
  color: string;
  icon: EverydayAxisIcon;
}

interface EverydayAxisDef {
  id: string;
  name_en: string;
  name_it: string;
  pos_en: string;
  pos_it: string;
  neg_en: string;
  neg_it: string;
  color: string;
  icon: EverydayAxisIcon;
  weights: Partial<Record<AxisName, number>>;
}

const EVERYDAY_12_DEFS: EverydayAxisDef[] = [
  {
    id: 'federal_unitary',
    name_en: 'Federal / Unitary',
    name_it: 'Federale / Unitario',
    pos_en: 'Federal',
    pos_it: 'Federale',
    neg_en: 'Unitary',
    neg_it: 'Unitario',
    color: '#2563EB',
    icon: 'federal',
    weights: { Sovereignty: 0.85, Economy: 0.15 },
  },
  {
    id: 'democracy_authority',
    name_en: 'Democracy / Authority',
    name_it: 'Democrazia / Autorità',
    pos_en: 'Democracy',
    pos_it: 'Democrazia',
    neg_en: 'Authority',
    neg_it: 'Autorità',
    color: '#0D9488',
    icon: 'democracy',
    weights: { Sovereignty: 0.55, Justice: 0.25, Culture: 0.2 },
  },
  {
    id: 'liberty_order',
    name_en: 'Liberty / Order',
    name_it: 'Libertà / Ordine',
    pos_en: 'Liberty',
    pos_it: 'Libertà',
    neg_en: 'Order',
    neg_it: 'Ordine',
    color: '#D97706',
    icon: 'liberty',
    weights: { Sovereignty: 0.4, Justice: 0.35, Culture: 0.25 },
  },
  {
    id: 'multicultural_tradition',
    name_en: 'Multicultural / Traditional',
    name_it: 'Multiculturalismo / Tradizione',
    pos_en: 'Multicultural',
    pos_it: 'Multiculturalismo',
    neg_en: 'Traditional',
    neg_it: 'Tradizione',
    color: '#7C3AED',
    icon: 'culture',
    weights: { Culture: 0.85, Sovereignty: 0.15 },
  },
  {
    id: 'pacifist_interventionist',
    name_en: 'Pacifist / Interventionist',
    name_it: 'Pacifista / Interventista',
    pos_en: 'Pacifist',
    pos_it: 'Pacifista',
    neg_en: 'Interventionist',
    neg_it: 'Interventista',
    color: '#0891B2',
    icon: 'peace',
    weights: { Justice: 0.5, Sovereignty: 0.35, Ecology: 0.15 },
  },
  {
    id: 'private_public',
    name_en: 'Private / Public',
    name_it: 'Privato / Pubblico',
    pos_en: 'Private',
    pos_it: 'Privato',
    neg_en: 'Public',
    neg_it: 'Pubblico',
    color: '#64748B',
    icon: 'private',
    weights: { Economy: 0.9, Sovereignty: 0.1 },
  },
  {
    id: 'market_planning',
    name_en: 'Market / Planning',
    name_it: 'Mercato / Pianificazione',
    pos_en: 'Market',
    pos_it: 'Mercato',
    neg_en: 'Planning',
    neg_it: 'Pianificazione',
    color: '#E11D48',
    icon: 'market',
    weights: { Economy: 0.8, Progress: 0.2 },
  },
  {
    id: 'globalism_sovereignism',
    name_en: 'Globalism / Sovereignty',
    name_it: 'Globalismo / Sovranismo',
    pos_en: 'Globalism',
    pos_it: 'Globalismo',
    neg_en: 'Sovereignty',
    neg_it: 'Sovranismo',
    color: '#0284C7',
    icon: 'global',
    weights: { Culture: 0.5, Progress: 0.25, Economy: 0.25 },
  },
  {
    id: 'secular_religious',
    name_en: 'Secular / Religious',
    name_it: 'Laico / Religioso',
    pos_en: 'Secular',
    pos_it: 'Laico',
    neg_en: 'Religious',
    neg_it: 'Religioso',
    color: '#EA580C',
    icon: 'secular',
    weights: { Culture: 0.75, Progress: 0.25 },
  },
  {
    id: 'progressive_conservative',
    name_en: 'Progressive / Conservative',
    name_it: 'Progressista / Conservatore',
    pos_en: 'Progressive',
    pos_it: 'Progressista',
    neg_en: 'Conservative',
    neg_it: 'Conservatore',
    color: '#DB2777',
    icon: 'progress',
    weights: { Culture: 0.65, Progress: 0.35 },
  },
  {
    id: 'ecology_growth',
    name_en: 'Ecology / Growth',
    name_it: 'Ecologia / Crescita',
    pos_en: 'Ecology',
    pos_it: 'Ecologia',
    neg_en: 'Growth',
    neg_it: 'Crescita',
    color: '#16A34A',
    icon: 'ecology',
    weights: { Ecology: 0.9, Progress: -0.1 },
  },
  {
    id: 'technology_caution',
    name_en: 'Technology / Caution',
    name_it: 'Tecnologia / Precauzione',
    pos_en: 'Technology',
    pos_it: 'Tecnologia',
    neg_en: 'Caution',
    neg_it: 'Precauzione',
    color: '#4F46E5',
    icon: 'tech',
    weights: { Progress: 0.85, Ecology: -0.15 },
  },
];

/**
 * Projects the 6 core OpenAxes onto 12 everyday, intuitive political axes
 * that ordinary readers immediately understand on posters and shareable cards.
 */
export function computeEveryday12Axes(
  positions: Float64Array,
  doubt: Float64Array,
  _responses?: readonly ResponseRecord[]
): EverydayAxisScore[] {
  return EVERYDAY_12_DEFS.map((def) => {
    const { score } = projectWeightedValue(positions, doubt, def.weights);
    const dominantPositive = score >= 0;
    const posPct = Math.round(((score + 100) / 200) * 100);
    const pct = clamp(dominantPositive ? posPct : 100 - posPct, 50, 100);
    return {
      id: def.id,
      name_en: def.name_en,
      name_it: def.name_it,
      dominant_en: dominantPositive ? def.pos_en : def.neg_en,
      dominant_it: dominantPositive ? def.pos_it : def.neg_it,
      pos_en: def.pos_en,
      pos_it: def.pos_it,
      neg_en: def.neg_en,
      neg_it: def.neg_it,
      score,
      pct,
      posPct,
      dominantPositive,
      color: def.color,
      icon: def.icon,
    };
  });
}
