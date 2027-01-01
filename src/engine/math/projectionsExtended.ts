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
  RecalibrationEvent,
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
        ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Syndicalist Commons', label_it: 'Sindacalismo Comunitario', bg: '#8C3B38', accent: '#FFFFFF', icon: 'handshake' }
        : { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Social Planning', label_it: 'Pianificazione Sociale', bg: '#783330', accent: '#FFFFFF', icon: 'cog' }
      : econ <= -18 && cult <= -35 && sov <= -25
      ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'National-Syndicalism', label_it: 'Nazional-Sindacalismo', bg: '#6E2F2C', secondaryBg: '#1E2421', accent: '#F3E7C8', icon: 'cog' }
      : sov >= 45 && econ >= -35 && econ <= 35
      ? econ >= 0
        ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Free-Market Mutualism', label_it: 'Mutualismo di Mercato', bg: '#2B625D', accent: '#F7FAF8', icon: 'handshake' }
        : { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Cooperative Mutualism', label_it: 'Mutualismo Cooperativo', bg: '#2B625D', accent: '#F7FAF8', icon: 'handshake' }
      : econ < -15
      ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Social-Distributism', label_it: 'Social-Distributismo', bg: '#9A5638', accent: '#FFFFFF', icon: 'handshake' }
      : econ <= 28
      ? { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Social-Georgism', label_it: 'Social-Georgismo', bg: '#7F3B4A', accent: '#FFFFFF', icon: 'coins' }
      : { id: 'em_econ', slot_en: 'Economic Order', slot_it: 'Ordine Economico', label_en: 'Free Market Order', label_it: 'Ordine di Mercato', bg: '#9A7432', accent: '#FFFFFF', icon: 'coins' };

  // 2. Governance Archetype
  const govEmblem: IdeologyEmblem =
    sov >= 55
      ? econ >= 35
        ? { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Minarchism', label_it: 'Minarchismo', bg: '#8E7034', accent: '#FFFFFF', icon: 'shield' }
        : econ >= -15
        ? { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Voluntary Association', label_it: 'Libera Associazione', bg: '#2E635B', accent: '#FFFFFF', icon: 'shield' }
        : { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Communalism', label_it: 'Comunalismo', bg: '#275E58', accent: '#FFFFFF', icon: 'landmark' }
      : sov >= 10
      ? { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Federal Consensus', label_it: 'Federalismo Consensuale', bg: '#345B7A', accent: '#FFFFFF', icon: 'landmark' }
      : { id: 'em_gov', slot_en: 'State Model', slot_it: 'Modello Statale', label_en: 'Civic Sovereignty', label_it: 'Sovranità Civica', bg: '#2E4A6F', accent: '#FFFFFF', icon: 'shield' };

  // 3. Culture / Civil Ethos Archetype
  const cultEmblem: IdeologyEmblem =
    cult >= 20 && prog <= -15
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Progressive Conservatism', label_it: 'Conservatorismo Progressivo', bg: '#3A6648', secondaryBg: '#345B7A', accent: '#FFFFFF', icon: 'crown' }
      : cult >= 45 && sov >= 25
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Civil Libertarianism', label_it: 'Liberismo Civile', bg: '#3A6E8C', accent: '#FFFFFF', icon: 'users' }
      : cult >= 25
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Open Pluralism', label_it: 'Pluralismo Aperto', bg: '#325F7D', accent: '#FFFFFF', icon: 'users' }
      : cult <= -30
      ? { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Heritage Stewardship', label_it: 'Custodia Storica', bg: '#2C3E5E', accent: '#FFFFFF', icon: 'crown' }
      : { id: 'em_cult', slot_en: 'Cultural Ethos', slot_it: 'Ethos Culturale', label_en: 'Civic Nationalism', label_it: 'Nazionalismo Civico', bg: '#2E586E', accent: '#FFFFFF', icon: 'crown' };

  // 4. Tech / Future Archetype
  const techEmblem: IdeologyEmblem =
    prog >= 45
      ? { id: 'em_tech', slot_en: 'Future Horizon', slot_it: 'Orizzonte Futuro', label_en: 'Tech Acceleration', label_it: 'Accelerazione Tech', bg: '#5C4872', accent: '#FFFFFF', icon: 'zap' }
      : prog <= -25
      ? { id: 'em_tech', slot_en: 'Future Horizon', slot_it: 'Orizzonte Futuro', label_en: 'Convivial Precaution', label_it: 'Precauzione Conviviale', bg: '#4C6B38', accent: '#FFFFFF', icon: 'hexagon' }
      : { id: 'em_tech', slot_en: 'Future Horizon', slot_it: 'Orizzonte Futuro', label_en: 'Pragmatic Inquiry', label_it: 'Ricerca Pragmatica', bg: '#424B73', accent: '#FFFFFF', icon: 'hexagon' };

  // 5. Ecological Archetype
  const ecoEmblem: IdeologyEmblem =
    eco >= 55 && econ <= -45
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Eco-Communism', label_it: 'Eco-Comunismo', bg: '#2E6140', secondaryBg: '#7C3835', accent: '#FFFFFF', icon: 'sprout' }
      : eco >= 40 && prog >= 30
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Ecomodernism', label_it: 'Ecomodernismo', bg: '#2E664E', secondaryBg: '#5C4872', accent: '#FFFFFF', icon: 'sparkles' }
      : eco >= 35
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Social Ecology', label_it: 'Ecologia Sociale', bg: '#346642', accent: '#FFFFFF', icon: 'sprout' }
      : eco <= -25
      ? { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Industrial Scale', label_it: 'Scala Industriale', bg: '#3B474D', accent: '#FFFFFF', icon: 'sparkles' }
      : { id: 'em_eco', slot_en: 'Biosphere', slot_it: 'Biosfera', label_en: 'Green Moderation', label_it: 'Equilibrio Verde', bg: '#265C47', accent: '#FFFFFF', icon: 'sprout' };

  // 6. Justice / Power Realism Archetype
  const justEmblem: IdeologyEmblem =
    just >= 40
      ? { id: 'em_just', slot_en: 'Justice & Doctrine', slot_it: 'Giustizia e Dottrina', label_en: 'Restorative Repair', label_it: 'Giustizia Riparativa', bg: '#2A6966', accent: '#FFFFFF', icon: 'scales' }
      : just <= -35
      ? { id: 'em_just', slot_en: 'Justice & Doctrine', slot_it: 'Giustizia e Dottrina', label_en: 'Realpolitik', label_it: 'Realpolitik', bg: '#000000', secondaryBg: '#FFFFFF', accent: '#000000', icon: 'yin' }
      : { id: 'em_just', slot_en: 'Justice & Doctrine', slot_it: 'Giustizia e Dottrina', label_en: 'Rule-of-Law Balance', label_it: 'Equilibrio di Diritto', bg: '#000000', secondaryBg: '#FFFFFF', accent: '#000000', icon: 'yin' };

  // 7. Change Strategy Archetype (Post-Left, Revolution, Reform, Continuity)
  const changeEmblem: IdeologyEmblem =
    sov >= 55 && cult >= 40 && prog <= 10
      ? { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Post-Left Autonomy', label_it: 'Autonomia Post-Left', bg: '#1E2421', secondaryBg: '#2B625D', accent: '#FFFFFF', icon: 'compass' }
      : Math.abs(econ) >= 60 && Math.abs(prog) >= 35
      ? { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Systemic Rupture', label_it: 'Rottura Sistemica', bg: '#7C3F2C', accent: '#FFFFFF', icon: 'flame' }
      : cult >= 10 || prog >= 0
      ? { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Evolutionary Reform', label_it: 'Riforma Graduale', bg: '#234739', accent: '#FFFFFF', icon: 'trending' }
      : { id: 'em_change', slot_en: 'Change Strategy', slot_it: 'Strategia di Cambiamento', label_en: 'Institutional Continuity', label_it: 'Continuità Istituzionale', bg: '#48565E', accent: '#FFFFFF', icon: 'compass' };

  // 8. Worldview & Geographic Scale Archetype (Europeanism, Internationalism, Localism, Sovereignty)
  const worldEmblem: IdeologyEmblem =
    cult >= 30 && prog >= 15 && sov <= 15
      ? { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'European Federalism', label_it: 'Federalismo Europeo', bg: '#2B4673', accent: '#E9D28A', icon: 'globe' }
      : cult >= 30 && just >= 20
      ? { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'Internationalism', label_it: 'Internazionalismo', bg: '#275E6E', accent: '#FFFFFF', icon: 'globe' }
      : sov >= 40
      ? { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'Bioregional Localism', label_it: 'Localismo Bioregionale', bg: '#425F2E', accent: '#FFFFFF', icon: 'flag' }
      : { id: 'em_world', slot_en: 'Worldview & Scale', slot_it: 'Orizzonte e Scala', label_en: 'National Sovereignty', label_it: 'Sovranità Nazionale', bg: '#28343E', accent: '#FFFFFF', icon: 'flag' };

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

// =====================================================================
// Spectrum Families, Distinction Profile & Further Reading Projections
// =====================================================================

export type SpectrumFamilyId =
  | 'radical_left'
  | 'left'
  | 'center'
  | 'right'
  | 'conservatism'
  | 'heterodox'
  | 'libertarian'
  | 'anarchist';

export interface SpectrumFamilyMeta {
  id: SpectrumFamilyId;
  color: string;
  bg: string;
  title_en: string;
  title_it: string;
  desc_en: string;
  desc_it: string;
}

export const SPECTRUM_FAMILIES: SpectrumFamilyMeta[] = [
  {
    id: 'radical_left',
    color: '#9E3B3B',
    bg: '#F5ECEB',
    title_en: 'Radical Left',
    title_it: 'Sinistra radicale',
    desc_en: 'Eco-communism, council democracy, and collective planning beyond capitalism.',
    desc_it: 'Eco-comunismo, democrazia consiliare e pianificazione comune oltre il capitalismo.',
  },
  {
    id: 'left',
    color: '#236B4E',
    bg: '#EBF3EE',
    title_en: 'Left',
    title_it: 'Sinistra',
    desc_en: 'Social democracy, universal welfare, progressive taxation, and labor rights.',
    desc_it: 'Socialdemocrazia, welfare universale, fiscalità progressiva e tutela del lavoro.',
  },
  {
    id: 'center',
    color: '#5B736C',
    bg: '#EDF1EF',
    title_en: 'Center',
    title_it: 'Centro',
    desc_en: 'Social-market balance, institutional reform, pluralism, and mixed economy.',
    desc_it: 'Equilibrio sociale di mercato, riformismo istituzionale, pluralismo ed economia mista.',
  },
  {
    id: 'right',
    color: '#2B5B84',
    bg: '#EBF1F6',
    title_en: 'Right',
    title_it: 'Destra',
    desc_en: 'Free markets, fiscal discipline, liberal-conservatism, and property rights.',
    desc_it: 'Mercati aperti, disciplina fiscale, liberal-conservatorismo e diritti di proprietà.',
  },
  {
    id: 'conservatism',
    color: '#3F4B63',
    bg: '#ECEFF3',
    title_en: 'Conservatism',
    title_it: 'Conservatorismo',
    desc_en: 'Traditional continuity, civic order, national cohesion, and institutional prudence.',
    desc_it: 'Continuità storica, ordine civico, coesione nazionale e prudenza istituzionale.',
  },
  {
    id: 'heterodox',
    color: '#6D4C7D',
    bg: '#F1ECF4',
    title_en: 'Heterodox Currents',
    title_it: 'Correnti eterodosse',
    desc_en: 'Distributism, Georgism, corporativism, national-syndicalism, and guild models.',
    desc_it: 'Distributismo, georgismo, corporativismo, nazional-sindacalismo e modelli di gilda.',
  },
  {
    id: 'libertarian',
    color: '#A67C2D',
    bg: '#F6F1E6',
    title_en: 'Libertarian',
    title_it: 'Libertario',
    desc_en: 'Minarchism, civil liberties, voluntary exchange, and strictly limited authority.',
    desc_it: 'Minarchismo, libertà civili, scambio volontario e autorità fortemente limitata.',
  },
  {
    id: 'anarchist',
    color: '#333C38',
    bg: '#ECEFED',
    title_en: 'Anarchist',
    title_it: 'Anarchico',
    desc_en: 'Mutualism, syndicalism, municipalist commons, and stateless federalism.',
    desc_it: 'Mutualismo, sindacalismo, beni comuni municipalisti e federalismo senza Stato.',
  },
];

const ANCHOR_FAMILY_MAP: Record<string, SpectrumFamilyId> = {
  // Radical Left
  STATE_SOC: 'radical_left',
  LEFT_ACCEL: 'radical_left',
  DEGROWTH: 'radical_left',
  MARXISM: 'radical_left',
  GRAMSCI_HEG: 'radical_left',
  LUXEMBURG_COUNCIL: 'radical_left',
  CABRAL_LIB: 'radical_left',
  SANKARA_ECO: 'radical_left',
  SAITO_ECOCOM: 'radical_left',
  SHIVA_ECOFEM: 'radical_left',
  // Left
  RAWLS_SOC_LIB: 'left',
  REST_ABOL: 'left',
  SOC_DEM: 'left',
  POLANYI_EMB: 'left',
  BERNSTEIN_SOCDEM: 'left',
  HOBHOUSE_SOCLIB: 'left',
  SEN_CAPAB: 'left',
  ROUSSEAU_WILL: 'left',
  // Center
  PRAG_DEM: 'center',
  ARENDT_CIVIC: 'center',
  MILL_LIB: 'center',
  HABERMAS_DELIB: 'center',
  KEYNES_MIXED: 'center',
  MONTESQUIEU_BAL: 'center',
  GOBETTI_RADLIB: 'center',
  SPINELLI_EURO: 'center',
  OSTROM_COMMONS: 'center',
  // Right
  ORDOLIB: 'right',
  CLASS_LIB: 'right',
  SMITH_MORAL: 'right',
  SCHUMPETER_DYN: 'right',
  EINAUDI_LIBCON: 'right',
  CATTANEO_FED: 'right',
  PARETO_ELITE: 'right',
  TECHNO_CAP: 'right',
  // Conservatism & Order Realism
  TRAD_CON: 'conservatism',
  HOBBES_SOV: 'conservatism',
  MACHIAVELLI_REAL: 'conservatism',
  LKY_DEV: 'conservatism',
  DEGAULLE_SOV: 'conservatism',
  SCHMITT_DEC: 'conservatism',
  WEIL_ROOTS: 'conservatism',
  // Heterodox Currents
  GEOLIB: 'heterodox',
  BELLOC_DIST: 'heterodox',
  CHESTERTON_DIST: 'heterodox',
  SCHUMACHER_SMALL: 'heterodox',
  OLIVETTI_COM: 'heterodox',
  PRIMO_NATSYND: 'heterodox',
  GESELL_FREIWIRT: 'heterodox',
  SOREL_SYND: 'heterodox',
  // Libertarian
  ANARCHO_CAP: 'libertarian',
  FRIEDMAN_MON: 'libertarian',
  NOZICK_MIN: 'libertarian',
  RAND_OBJ: 'libertarian',
  THOREAU_CIVIL: 'libertarian',
  // Anarchist & Municipalist
  LIB_SOC: 'anarchist',
  SOC_ECO: 'anarchist',
  MUTUALISM: 'anarchist',
  BAKUNIN_ANARCH: 'anarchist',
  KROPOTKIN_ANCOM: 'anarchist',
  STIRNER_EGO: 'anarchist',
  ILLICH_CONVIV: 'anarchist',
  DEBORD_POSTLEFT: 'anarchist',
  TUCKER_INDANARCH: 'anarchist',
};

/**
 * Classifies every theoretical anchor into one of OpenAxes' 8 macro spectrum families.
 */
export function classifyAnchorFamily(anchor: TheoreticalAnchor): SpectrumFamilyId {
  const mapped = ANCHOR_FAMILY_MAP[anchor.anchor_id];
  if (mapped) return mapped;

  const text = `${anchor.label} ${anchor.school_of_thought}`.toLowerCase();
  if (text.includes('anarch') || text.includes('mutual') || text.includes('municipal')) return 'anarchist';
  if (text.includes('libertar') || text.includes('minarch') || text.includes('objectiv')) return 'libertarian';
  if (text.includes('distribut') || text.includes('georg') || text.includes('syndical')) return 'heterodox';
  if (text.includes('conserv') || text.includes('sovereign') || text.includes('realism')) return 'conservatism';
  if (text.includes('marx') || text.includes('communis') || text.includes('degrowth')) return 'radical_left';
  if (text.includes('social dem') || text.includes('welfare') || text.includes('socialist')) return 'left';
  if ((anchor.target_vector.Economy ?? 0) > 35) return 'right';
  return 'center';
}

export interface SpectrumFamilyScore {
  family: SpectrumFamilyMeta;
  scorePct: number;
  topAnchor: AnchorMatch;
  anchorCount: number;
}

/**
 * Projects dual-state coordinates onto the 8 macro political spectrum families,
 * scoring each family by a weighted blend of its top 2 closest catalog anchors.
 */
export function computeSpectrumBreakdown(
  positions: Float64Array,
  doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[]
): SpectrumFamilyScore[] {
  const grouped = new Map<SpectrumFamilyId, AnchorMatch[]>();
  for (const fam of SPECTRUM_FAMILIES) grouped.set(fam.id, []);

  for (const anchor of anchors) {
    const distance = computeAnchorDistance(positions, doubt, anchor);
    const confidenceScore = computeSimilarityPct(positions, doubt, anchor.target_vector);
    const famId = classifyAnchorFamily(anchor);
    grouped.get(famId)!.push({
      anchor,
      distance,
      withinThreshold: distance <= anchor.euclidean_threshold,
      confidenceScore,
    });
  }

  return SPECTRUM_FAMILIES.map((family) => {
    const list = (grouped.get(family.id) ?? []).sort((a, b) => b.confidenceScore - a.confidenceScore);
    const topAnchor = list[0]!;
    const second = list[1];
    const scorePct = second
      ? clamp(Math.round(topAnchor.confidenceScore * 0.65 + second.confidenceScore * 0.35), 0, 100)
      : clamp(Math.round(topAnchor.confidenceScore), 0, 100);
    return {
      family,
      scorePct,
      topAnchor,
      anchorCount: list.length,
    };
  }).sort((a, b) => b.scorePct - a.scorePct);
}

const AXIS_POLE_LABELS: Record<
  AxisName,
  { pos_en: string; pos_it: string; neg_en: string; neg_it: string }
> = {
  Sovereignty: {
    pos_en: 'Distributed Autonomy',
    pos_it: 'Autonomia Distribuita',
    neg_en: 'Centralized Authority',
    neg_it: 'Autorità Centralizzata',
  },
  Economy: {
    pos_en: 'Open Markets',
    pos_it: 'Mercati Aperti',
    neg_en: 'Collective Commons',
    neg_it: 'Beni Comuni',
  },
  Culture: {
    pos_en: 'Emancipatory Pluralism',
    pos_it: 'Pluralismo Emancipativo',
    neg_en: 'Inherited Tradition',
    neg_it: 'Tradizione Ereditata',
  },
  Progress: {
    pos_en: 'Technological Acceleration',
    pos_it: 'Accelerazione Tecnologica',
    neg_en: 'Precautionary Restraint',
    neg_it: 'Cautela Precauzionale',
  },
  Ecology: {
    pos_en: 'Ecological Limits',
    pos_it: 'Limiti Ecologici',
    neg_en: 'Human Utility',
    neg_it: 'Utilità Umana',
  },
  Justice: {
    pos_en: 'Restorative Repair',
    pos_it: 'Giustizia Riparativa',
    neg_en: 'Retributive Deterrence',
    neg_it: 'Deterrenza Retributiva',
  },
};

export interface AxisDistinctionEntry {
  axis: AxisName;
  position: number;
  median: number;
  percentile: number;
  deviation: number;
  poleLabel_en: string;
  poleLabel_it: string;
}

export interface InternalTensionEntry {
  axisA: AxisName;
  axisB: AxisName;
  poleA_en: string;
  poleA_it: string;
  poleB_en: string;
  poleB_it: string;
  sharedCount: number;
  totalAnchors: number;
  matchingAnchors: TheoreticalAnchor[];
  graftCount: number;
}

export interface DistinctionProfile {
  mostUnusual: AxisDistinctionEntry;
  mostTypical: AxisDistinctionEntry;
  internalTension: InternalTensionEntry | null;
  axisStats: AxisDistinctionEntry[];
}

function axisMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

/**
 * Highlights what makes a user's profile statistically distinctive compared to the
 * 64-anchor catalog, plus the rarest pair of strong positions ("internal tension").
 */
export function computeDistinctionProfile(
  positions: Float64Array,
  _doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[],
  recalibrationEvents: readonly RecalibrationEvent[] = []
): DistinctionProfile {
  const axisStats: AxisDistinctionEntry[] = CORE_AXES_ORDER.map((axis, idx) => {
    const pos = positions[idx] ?? 0;
    const vals = anchors.map((a) => a.target_vector[axis] ?? 0);
    const median = axisMedian(vals);
    const belowCount = vals.filter((v) => v <= pos).length;
    const rawPct = Math.round((belowCount / Math.max(1, vals.length)) * 100);
    const percentile = clamp(rawPct, 1, 99);
    const labels = AXIS_POLE_LABELS[axis];
    return {
      axis,
      position: pos,
      median,
      percentile,
      deviation: Math.abs(pos - median),
      poleLabel_en: pos >= 0 ? labels.pos_en : labels.neg_en,
      poleLabel_it: pos >= 0 ? labels.pos_it : labels.neg_it,
    };
  });

  const sortedByDev = [...axisStats].sort((a, b) => b.deviation - a.deviation);
  const mostUnusual = sortedByDev[0]!;
  const mostTypical = sortedByDev[sortedByDev.length - 1]!;

  // Find rarest co-occurring pair among axes where the user holds a clear leaning (|P| >= 25)
  const strong = axisStats.filter((s) => Math.abs(s.position) >= 25);
  let bestTension: InternalTensionEntry | null = null;

  for (let i = 0; i < strong.length; i++) {
    for (let j = i + 1; j < strong.length; j++) {
      const a = strong[i]!;
      const b = strong[j]!;
      const signA = a.position >= 0 ? 1 : -1;
      const signB = b.position >= 0 ? 1 : -1;
      const matches = anchors.filter((anchor) => {
        const va = anchor.target_vector[a.axis] ?? 0;
        const vb = anchor.target_vector[b.axis] ?? 0;
        return va * signA >= 20 && vb * signB >= 20;
      });
      if (
        !bestTension ||
        matches.length < bestTension.sharedCount ||
        (matches.length === bestTension.sharedCount &&
          Math.abs(a.position) + Math.abs(b.position) >
            Math.abs(positions[AXIS_INDEX_MAP[bestTension.axisA]] ?? 0) +
              Math.abs(positions[AXIS_INDEX_MAP[bestTension.axisB]] ?? 0))
      ) {
        bestTension = {
          axisA: a.axis,
          axisB: b.axis,
          poleA_en: a.poleLabel_en,
          poleA_it: a.poleLabel_it,
          poleB_en: b.poleLabel_en,
          poleB_it: b.poleLabel_it,
          sharedCount: matches.length,
          totalAnchors: anchors.length,
          matchingAnchors: matches.slice(0, 4),
          graftCount: recalibrationEvents.length,
        };
      }
    }
  }

  return {
    mostUnusual,
    mostTypical,
    internalTension: bestTension,
    axisStats,
  };
}

export interface ReadingListEntry {
  anchor: TheoreticalAnchor;
  confidenceScore: number;
  texts: string[];
}

/**
 * Builds a concise further-reading list from the user's closest distinct thinkers.
 */
export function computeReadingList(
  rankedAnchors: readonly AnchorMatch[],
  limit = 4
): ReadingListEntry[] {
  const seenThinkers = new Set<string>();
  const out: ReadingListEntry[] = [];
  for (const m of rankedAnchors) {
    if (out.length >= limit) break;
    if (!m.anchor.primary_texts || m.anchor.primary_texts.length === 0) continue;
    const key = m.anchor.thinker_name.toLowerCase();
    if (seenThinkers.has(key)) continue;
    seenThinkers.add(key);
    out.push({
      anchor: m.anchor,
      confidenceScore: m.confidenceScore,
      texts: m.anchor.primary_texts,
    });
  }
  return out;
}

export interface OpenValuesLeafNode {
  id: string;
  type: 'leaf';
  title_en: string;
  title_it: string;
  tagline_en: string;
  tagline_it: string;
  summary_en: string;
  summary_it: string;
  anchor_id: string;
  government_id: string;
  positions: number[];
  doubt: number[];
}

export interface OpenValuesLeafMatch {
  leaf: OpenValuesLeafNode;
  fitPct: number;
}

/**
 * Matches a 6-axis OpenAxes position vector directly to the closest OpenValues
 * decision-tree outcome using `computeVectorMatchPct` so both tools stay aligned.
 */
export function matchOpenValuesLeaf(
  positions: Float64Array,
  doubt: Float64Array,
  nodes: Record<string, { type: string; [k: string]: unknown }>
): OpenValuesLeafMatch | null {
  let best: OpenValuesLeafMatch | null = null;
  for (const raw of Object.values(nodes)) {
    if (raw.type !== 'leaf') continue;
    const leaf = raw as unknown as OpenValuesLeafNode;
    if (!Array.isArray(leaf.positions) || leaf.positions.length < 6) continue;
    const targetVector: Partial<Record<AxisName, number>> = {};
    CORE_AXES_ORDER.forEach((axis, idx) => {
      targetVector[axis] = leaf.positions[idx] ?? 0;
    });
    const fitPct = Math.round(computeVectorMatchPct(positions, doubt, targetVector).fitPct);
    if (!best || fitPct > best.fitPct) {
      best = { leaf, fitPct };
    }
  }
  return best;
}

export type EconomicDimensionId =
  | 'market_coordination'
  | 'productive_ownership'
  | 'ownership_pluralism'
  | 'entrepreneurial_access'
  | 'competition'
  | 'labour_autonomy';

export interface EconomicDimensionResult {
  id: EconomicDimensionId;
  name_en: string;
  name_it: string;
  neg_pole_en: string;
  neg_pole_it: string;
  pos_pole_en: string;
  pos_pole_it: string;
  score: number;
  pct: number;
  signalCount: number;
}

type EconNudge = Partial<Record<EconomicDimensionId, number>>;

const ECON_PREMISE_NUDGES: Record<string, Record<string, EconNudge>> = {
  ECO_ROOT_002: {
    A: { market_coordination: -48, productive_ownership: -30, ownership_pluralism: -35, entrepreneurial_access: -25, competition: -25, labour_autonomy: -18 },
    B: { market_coordination: 8, ownership_pluralism: 18, entrepreneurial_access: 8, competition: 10 },
    C: { market_coordination: 12, productive_ownership: 38, ownership_pluralism: 36, entrepreneurial_access: 22, competition: 18, labour_autonomy: 42 },
    D: { market_coordination: 45, entrepreneurial_access: 24, competition: 22, labour_autonomy: 10 },
  },
  ECO_AX_008: {
    A: { market_coordination: 30, entrepreneurial_access: 18, competition: 12 },
    B: { market_coordination: 26, productive_ownership: 22, ownership_pluralism: 20, competition: 28 },
    C: { productive_ownership: 18, labour_autonomy: 18 },
  },
  ECO_PROP_014: {
    A: { market_coordination: 15, productive_ownership: -18, competition: -10, labour_autonomy: -14 },
    B: { market_coordination: 28, ownership_pluralism: 24, entrepreneurial_access: 22, labour_autonomy: 24 },
    C: { productive_ownership: 24, ownership_pluralism: 22, labour_autonomy: 22 },
  },
  ECO_PLAN_015: {
    A: { market_coordination: -45, ownership_pluralism: -30, entrepreneurial_access: -22, competition: -24 },
    B: { market_coordination: 16, productive_ownership: 28, ownership_pluralism: 30, entrepreneurial_access: 20, competition: 16, labour_autonomy: 24 },
    C: { market_coordination: 36, entrepreneurial_access: 24, competition: 24 },
  },
  ECO_LAND_020: {
    A: { productive_ownership: -18, competition: -10 },
    B: { market_coordination: 18, productive_ownership: 26, ownership_pluralism: 18, entrepreneurial_access: 26, competition: 28 },
    C: { productive_ownership: 24, ownership_pluralism: 22, labour_autonomy: 16 },
  },
  ECO_PAT_026: {
    A: { competition: -22, entrepreneurial_access: -18 },
    B: { competition: 20, entrepreneurial_access: 20, ownership_pluralism: 16 },
    C: { market_coordination: 14, competition: 28, entrepreneurial_access: 26, ownership_pluralism: 22 },
  },
  ECO_CYB_033: {
    A: { market_coordination: -42, ownership_pluralism: -24, entrepreneurial_access: -20 },
    B: { market_coordination: 40, entrepreneurial_access: 22, competition: 22 },
    C: { market_coordination: -8, ownership_pluralism: 18 },
  },
  YGG_ECO_046: {
    A: { market_coordination: 18, entrepreneurial_access: 14, competition: 18 },
    B: { productive_ownership: 26, ownership_pluralism: 26, labour_autonomy: 24 },
    C: { productive_ownership: 18, ownership_pluralism: 20, labour_autonomy: 20 },
  },
  EX_T2_051: {
    A: { labour_autonomy: -28, ownership_pluralism: -20, competition: -16 },
    B: { labour_autonomy: 24, ownership_pluralism: 16 },
    C: { labour_autonomy: 22, ownership_pluralism: 24, productive_ownership: 16 },
    D: { market_coordination: 24, entrepreneurial_access: 18, labour_autonomy: 8 },
  },
  EX_T2_054: {
    A: { productive_ownership: 42, ownership_pluralism: 30, entrepreneurial_access: 30, competition: 30, labour_autonomy: 24 },
    B: { market_coordination: 20, competition: 28, entrepreneurial_access: 18 },
    C: { productive_ownership: 18, ownership_pluralism: 20, labour_autonomy: 22 },
    D: { market_coordination: 26, productive_ownership: -22, competition: -12 },
  },
  EX_T2_055: {
    A: { ownership_pluralism: 18, labour_autonomy: 20 },
    B: { ownership_pluralism: 12 },
    C: { market_coordination: 22, entrepreneurial_access: 28, competition: 26 },
    D: { entrepreneurial_access: -18, competition: -16 },
  },
  EX_T2_056: {
    A: { productive_ownership: 34, competition: 22, entrepreneurial_access: 18 },
    B: { productive_ownership: 18, entrepreneurial_access: 12 },
    C: { productive_ownership: 22, ownership_pluralism: 16 },
    D: { productive_ownership: -28, entrepreneurial_access: -14 },
  },
  EX_T2_057: {
    A: { productive_ownership: 32, ownership_pluralism: 24, labour_autonomy: 26, competition: 16 },
    B: { market_coordination: 16, productive_ownership: 22, competition: 22 },
    C: { productive_ownership: 14, market_coordination: -26 },
    D: { market_coordination: 26, productive_ownership: -24 },
  },
  EX_T2_058: {
    A: { productive_ownership: 18, ownership_pluralism: 18 },
    B: { market_coordination: 22, productive_ownership: 30, ownership_pluralism: 32, entrepreneurial_access: 34, competition: 26, labour_autonomy: 28 },
    C: { market_coordination: -22, entrepreneurial_access: -8 },
    D: { market_coordination: 28, competition: 16 },
  },
  EX_T2_059: {
    A: { market_coordination: 24, productive_ownership: 28, ownership_pluralism: 26, entrepreneurial_access: 24, competition: 28, labour_autonomy: 30 },
    B: { market_coordination: -36, labour_autonomy: 10 },
    C: { market_coordination: 38, competition: 20 },
  },
};

const ECON_DIM_META: Array<{
  id: EconomicDimensionId;
  name_en: string;
  name_it: string;
  neg_pole_en: string;
  neg_pole_it: string;
  pos_pole_en: string;
  pos_pole_it: string;
}> = [
  {
    id: 'market_coordination',
    name_en: 'Market Coordination',
    name_it: 'Coordinamento economico',
    neg_pole_en: 'Planning',
    neg_pole_it: 'Pianificazione',
    pos_pole_en: 'Markets & prices',
    pos_pole_it: 'Mercato e prezzi',
  },
  {
    id: 'productive_ownership',
    name_en: 'Productive Ownership',
    name_it: 'Proprietà produttiva',
    neg_pole_en: 'Concentrated',
    neg_pole_it: 'Concentrata',
    pos_pole_en: 'Diffused / Co-op',
    pos_pole_it: 'Diffusa / Cooperativa',
  },
  {
    id: 'ownership_pluralism',
    name_en: 'Ownership Pluralism',
    name_it: 'Pluralismo proprietario',
    neg_pole_en: 'Single model',
    neg_pole_it: 'Modello unico',
    pos_pole_en: 'Plural forms',
    pos_pole_it: 'Forme plurali',
  },
  {
    id: 'entrepreneurial_access',
    name_en: 'Entrepreneurial Access',
    name_it: 'Accesso imprenditoriale',
    neg_pole_en: 'High barriers',
    neg_pole_it: 'Alte barriere',
    pos_pole_en: 'Open entry',
    pos_pole_it: 'Libero accesso',
  },
  {
    id: 'competition',
    name_en: 'Competition',
    name_it: 'Concorrenza',
    neg_pole_en: 'Monopoly power',
    neg_pole_it: 'Potere monopolistico',
    pos_pole_en: 'Effective rivalry',
    pos_pole_it: 'Concorrenza effettiva',
  },
  {
    id: 'labour_autonomy',
    name_en: 'Labour Autonomy',
    name_it: 'Autonomia del lavoro',
    neg_pole_en: 'Subordinate wage',
    neg_pole_it: 'Dipendenza lavorativa',
    pos_pole_en: 'Productive autonomy',
    pos_pole_it: 'Autonomia produttiva',
  },
];

/**
 * Separates the broad `Economy` axis into 6 distinct analytical dimensions
 * combining baseline 6-axis projections with direct premise-level signals from
 * economic DAG nodes so hybrid models (liberal mutualism, distributism,
 * market socialism, ordoliberalism) are never collapsed into a single line.
 */
export function computeEconomicProfile(
  positions: Float64Array,
  _doubt: Float64Array,
  responses: readonly ResponseRecord[]
): EconomicDimensionResult[] {
  const sov = positions[AXIS_INDEX_MAP['Sovereignty']] ?? 0;
  const eco = positions[AXIS_INDEX_MAP['Economy']] ?? 0;
  const jus = positions[AXIS_INDEX_MAP['Justice']] ?? 0;
  const prg = positions[AXIS_INDEX_MAP['Progress']] ?? 0;

  const scores: Record<EconomicDimensionId, number> = {
    market_coordination: eco * 0.85 + sov * 0.15,
    productive_ownership: sov * 0.45 - eco * 0.25 + jus * 0.15,
    ownership_pluralism: sov * 0.4 + jus * 0.15,
    entrepreneurial_access: sov * 0.35 + eco * 0.25 + prg * 0.15,
    competition: sov * 0.3 + eco * 0.2 + jus * 0.1,
    labour_autonomy: sov * 0.55 - eco * 0.15 + jus * 0.2,
  };

  const counts: Record<EconomicDimensionId, number> = {
    market_coordination: 0,
    productive_ownership: 0,
    ownership_pluralism: 0,
    entrepreneurial_access: 0,
    competition: 0,
    labour_autonomy: 0,
  };

  for (const r of responses) {
    const nodeNudges = ECON_PREMISE_NUDGES[r.node_id];
    if (!nodeNudges) continue;
    const nudge = nodeNudges[r.choice_id];
    if (!nudge) continue;
    for (const [dimId, delta] of Object.entries(nudge) as [EconomicDimensionId, number][]) {
      scores[dimId] = (scores[dimId] ?? 0) + delta * 0.55;
      counts[dimId] = (counts[dimId] ?? 0) + 1;
    }
  }

  return ECON_DIM_META.map((meta) => {
    const score = clamp(scores[meta.id], -100, 100);
    return {
      ...meta,
      score,
      pct: Math.round(((score + 100) / 200) * 100),
      signalCount: counts[meta.id],
    };
  });
}
