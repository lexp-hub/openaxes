/**
 * @fileoverview Shared TypeScript schema for the OpenAxes Test Hub & Marketplace.
 *
 * Every test in the catalog uses OpenAxes' core premise-choice methodology:
 * respondents select the line of reasoning closest to their own instead of
 * rating flat agree/disagree sliders.
 */

export type CatalogCategory =
  | 'politics'
  | 'economics'
  | 'ethics'
  | 'geopolitics'
  | 'technology'
  | 'minigame';

export type CatalogDepth = 'quick' | 'standard' | 'deep';

/** Unified length modes shared across OpenAxes and every Archive test. */
export type CatalogLengthMode = 'bodhi' | 'irminsul' | 'yggdrasil';

export type ArchiveSubcategory =
  | 'ideologies'
  | 'democracy'
  | 'economics'
  | 'ethics'
  | 'geopolitics'
  | 'tech_ecology'
  | 'scenarios';

export interface CatalogAxisDef {
  id: string;
  name_en: string;
  name_it: string;
  neg_en: string;
  neg_it: string;
  pos_en: string;
  pos_it: string;
  color: string;
}

export interface CatalogChoiceDef {
  id: string;
  label_en: string;
  label_it: string;
  reasoning_en: string;
  reasoning_it: string;
  impacts: Record<string, number>;
}

export interface CatalogQuestionDef {
  id: string;
  prompt_en: string;
  prompt_it: string;
  context_en: string;
  context_it: string;
  choices: CatalogChoiceDef[];
}

export interface CatalogArchetypeDef {
  id: string;
  title_en: string;
  title_it: string;
  summary_en: string;
  summary_it: string;
  target: Record<string, number>;
}

export interface CatalogTestDef {
  id: string;
  category: CatalogCategory;
  subcategory?: ArchiveSubcategory;
  depth: CatalogDepth;
  accent: string;
  icon:
    | 'compass'
    | 'coins'
    | 'scale'
    | 'globe'
    | 'cpu'
    | 'book'
    | 'leaf'
    | 'crown'
    | 'flame'
    | 'users'
    | 'landmark'
    | 'sprout'
    | 'flag'
    | 'zap'
    | 'shield';
  title_en: string;
  title_it: string;
  subtitle_en: string;
  subtitle_it: string;
  desc_en: string;
  desc_it: string;
  minutes: number;
  tags: string[];
  axes: CatalogAxisDef[];
  questions: CatalogQuestionDef[];
  archetypes: CatalogArchetypeDef[];
}

export interface CatalogAxisScore {
  axis: CatalogAxisDef;
  /** Signed normalized coordinate in [-100, +100]. */
  score: number;
  /** Positive-pole share in [0, 100]. */
  pct: number;
}

export interface CatalogArchetypeMatch {
  archetype: CatalogArchetypeDef;
  distance: number;
  fitPct: number;
}

export interface CatalogScoreResult {
  axisScores: CatalogAxisScore[];
  rankedArchetypes: CatalogArchetypeMatch[];
}
