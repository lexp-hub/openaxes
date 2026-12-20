/**
 * @fileoverview Extended NeoAxes-Style Projections
 *
 * All functions in this module are pure downstream projections of OpenAxes'
 * dual-state vectors (positions P_i ∈ [-100, 100]^6, doubt D_i ∈ [0, 100]^6)
 * plus optional node response history. Zero extra questions are required:
 *   - `rankFormsOfGovernment`: Matches P_i, D_i to 12 institutional models.
 *   - `computeCoreValues`: Projects 6 axes onto 10 NeoAxes-style Core Values.
 *   - `computeSubAxes`: Derives 12 domain-grouped subcategories (Governance,
 *     Economy, Society, Future & Planet), applying optional response nudges.
 *   - `buildIdealCabinet`: Selects 5 distinct thinkers for 5 ministerial portfolios.
 *   - `computeFarthestOpposites`: Identifies the most divergent ideology & system
 *     along with the top 2 opposing axes.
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
  /** Signed score in [-100, +100] (negative = neg_label, positive = pos_label). */
  score: number;
  /** Normalized positive-pole percentage in [0, 100]. */
  pct: number;
  /** Weighted epistemic doubt in [0, 100]. */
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
  name_en: string;
  name_it: string;
  system_en: string;
  system_it: string;
  vector: Partial<Record<AxisName, number>>;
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

/** Projects weighted position and doubt from a partial axis weight map. */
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

/** Computes the 10 NeoAxes-style Core Values from the 6-axis dual-state vectors. */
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

/**
 * Builds a 5-seat Ideal Cabinet of distinct thinkers, weighting each portfolio
 * heavily toward its corresponding ideological domain(s).
 */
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
        const confidenceScore = clamp(100 * Math.exp(-distance / 65), 0, 100);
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

/**
 * Finds the user's farthest ideology/thinker and farthest political system,
 * along with the top 2 diverging axes explaining the contrast.
 */
export function computeFarthestOpposites(
  positions: Float64Array,
  doubt: Float64Array,
  anchors: readonly TheoreticalAnchor[],
  systems: readonly SystemVectorRef[]
): OppositesSummary {
  const rankedAnchors = anchors
    .map((anchor) => {
      const distance = computeAnchorDistance(positions, doubt, anchor);
      const confidenceScore = clamp(100 * Math.exp(-distance / 65), 0, 100);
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
