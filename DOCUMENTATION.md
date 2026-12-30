# OpenAxes — Technical Reference

## 1. System Architecture

OpenAxes is a **100% client-side static web application** built with **Next.js 15 (Pages Router, `output: 'export'`)**, **React 19**, **TypeScript (strict mode)**, and **Zustand 5**.

A Zustand store (`useOpenAxesStore`) drives an in-memory **Directed Acyclic Graph (DAG)** evaluator backed by native `Float64Array(6)` buffers. Rather than assigning static quiz points, every axis tracks both a directional coordinate (`P_i ∈ [-100, +100]`) and an epistemic doubt score (`D_i ∈ [0, 100]`). When deep-branch premises create tension with earlier choices, auditable revision grafts shift upstream coordinates and raise uncertainty penalties transparently.

### Client-Side Persistence

| Storage Key | Purpose | Preserved on Reset? |
| :--- | :--- | :---: |
| `openaxes_checkpoint_v1` | Active/completed OpenAxes session, responses, vectors, grafts, and `conflictOverrides` | Cleared |
| `openaxes_archive_results_v1` | Latest run per Archive sub-test (max 20) included in posters, ZIP, and PDF | Cleared |
| `openaxes_theme_v1` | Selected UI theme (`light` / `dark`) | Preserved |
| `openaxes_locale_v1` | Selected interface language (`en` / `it`) | Preserved |

`clearAllSiteData()` in `src/engine/state/clearSiteData.ts` resets the Zustand store, removes all non-preference `openaxes_*` localStorage keys, clears `sessionStorage`, and clears browser Cache Storage best-effort.

---

## 2. Routes &amp; Pages (`src/pages/`)

| Route | File | Description |
| :--- | :--- | :--- |
| `/` | `index.tsx` | Editorial landing page: Hero + swipable poster deck, feature grid, **30 Core Values** overview (expandable from 12 to 30) + framework stats, How It Works band, 6 Core Axes, verified accuracy chart, interactive Archive card stack, **FAQ accordion**, and depth selector |
| `/evaluate` | `evaluate.tsx` | Branching DAG reading room (`Bodhi` / `Irminsul` / `Yggdrasil`) with live readout, defer/undo queue, reset button, and optional 6-dilemma **Historical &amp; Modern Conflicts** step before `/results` (also reachable via `/evaluate?step=conflicts`) |
| `/results` | `results.tsx` | 4-zone results dashboard with Dynamic-Island scroll-spy pills: **Overview** (verdict, real compact poster preview, 2-col 6 axes, compass, spectra rose, 8 emblems + auto-derived OpenValues archetype), **Reasoning Tree** (SVG DAG, 6-axis radar, revisions &amp; certainty), **Deep Profile** (3 tabs: *30 Values &amp; Sub-Axes*, *Government &amp; Cabinet*, *Distinction* + collapsed-by-default *Conflicts &amp; Policy* disclosure), and **Posters &amp; Compare** (export studio, reading list, friend comparison) |
| `/tests` | `tests.tsx` | Searchable Archive hub presenting all 18 tests (OpenAxes, OpenValues, and 16 standalone topical tests) |
| `/play` | `play.tsx` | Runner and results page for the 16 standalone Archive tests (`/play?id=...`) with glossary tooltips and PNG/JSON export |
| `/values` | `values.tsx` | OpenValues branching flowchart (15 question nodes → 36 outcomes); auto-detects a completed OpenAxes profile and offers instant jump to the derived archetype |
| `/atlas` | `atlas.tsx` | Universal Atlas covering 130 thinkers, 48 forms of government, 75 states (45 modern + 30 historical), and 64 movements, with live profile similarity fit and interactive network view |
| `/legal` | `legal.tsx` | Privacy notice, local storage breakdown, reset control, terms of use, open-source license, and static hosting note |

---

## 3. Module Overview

| Directory / File | Responsibility |
| :--- | :--- |
| `src/engine/dag/types.ts` | Strict TypeScript contracts for axes, nodes, conditional routes, revision grafts, anchors, and responses |
| `src/engine/dag/traversal.ts` | `MODE_CONFIGS`, DAG indexing, conditional route matching, and revision graft evaluation |
| `src/engine/math/vector.ts` | `Float64Array(6)` position updates, tier depth weighting, clamping, and directional exposure normalization |
| `src/engine/math/doubt.ts` | Epistemic doubt decay, contradiction surge detection, and aggregate mean doubt (`D̄`) |
| `src/engine/math/projection.ts` | L1-normalized 2D compass projection, doubt-penalized distance, linear similarity `%`, prevalence prior lift, and close-call podium resolution |
| `src/engine/math/projectionsExtended.ts` | Downstream projections: governments, 30 core values, 12 sub-axes, 8 policies, 18 conflicts, 8 emblems, 5-seat cabinet, farthest opposites, reading list, and `matchOpenValuesLeaf` |
| `src/engine/catalog/*` | Archive catalog runner, plain-language axis insights, and localStorage history persistence |
| `src/engine/export/*` | Canvas poster renderers (Horizontal, Vertical, Compact), `emblemCanvas.ts`, Carousel ZIP generator, and vector PDF builder |
| `src/engine/exportReport.ts` | Structured Markdown dossier generator |
| `src/engine/state/store.ts` | `useOpenAxesStore` (Zustand) managing DAG traversal, defer/undo, `conflictOverrides`, and checkpoints |
| `src/engine/state/clearSiteData.ts` | Unified two-step reset helper clearing test state, archive history, non-preference storage, and cache |
| `src/engine/state/useTheme.ts` | Persistent Light / Dark theme store |
| `src/i18n/*` | `useLocaleStore`, bilingual UI copy (`translations.ts`), and Italian node translations (`nodes_it.json`) |
| `src/components/canvas/*` | `CompassProjection`, `SpiderTopology`, `SpectraRoseChart`, `TreeTopology`, `UncertaintyBoundary`, `FullDossierPanel`, `IdentityEmblemBadge`, `ShareResultCard`, `DistinctionPanel`, `ReadingListPanel`, `ExploreAffinities` |
| `src/components/icons/*` | Unified soft-tinted `10px` rounded-square SVG badges (`AxisIcon` / `AxisBadge`, `SubAxisIcon`, `CoreValueIcon`) powered by `lucide-react` |
| `src/components/layout/*` | `Shell`, Waybar-style auto-hiding `Header` (with velocity/distance scroll hysteresis & reset control), and `Footer` |
| `src/components/ui/ScrollReveal.tsx` | Bidirectional two-way `useInView` hook & `<ScrollReveal>` wrapper (replays smoothly on scroll down & up, `@media print` safe) |
| `src/components/home/*` | `HeroPosterDeck`, `HomeSections` (`HomePortraitSection`, `HomeCoreValuesSection`, `HomeHowItWorksBand`, `HomeSpectrumSection`, `HomeAccuracySection`, `HomeFaqSection`), and `CardStackShowcase` |
| `src/components/questionnaire/*` | `QuestionCard`, `BranchIndicator`, and inline `GlossaryText` tooltips |

---

## 4. Mathematical Engine (`src/engine/math/`)

See [`docs/MATHEMATICAL_MODELS.md`](docs/MATHEMATICAL_MODELS.md) for full derivations. Summary:

- **6D Dual-State Buffers**: `[Sovereignty, Economy, Culture, Progress, Ecology, Justice]` stored in `Float64Array(6)`.
- **Tier Depth Weights**: Tier 1 (Root Axioms) `1.0x`, Tier 2 (Thematic Branches) `1.15x`, Tier 3 (Deep Edge Cases) `1.30x`.
- **Directional Exposure Normalization**: Divides each axis's accumulated weighted delta by `max(55, maxReachableDirectionalDelta)` and multiplies by `104`, clamped to `[-100, +100]`, before applying retroactive revision grafts.
- **Doubt Decay, Response Coherence &amp; Subjective Certainty**: Initializes every axis to `100%` model-estimated uncertainty; decays with `λ = 0.24` scaled by impact strength and `doubt_modifier`, and adds `ψ = 12.0 * |sign(Δv) - sign(P̄)|` when opposing established direction. This measures **model-estimated response coherence**, NOT raw user certainty. Separately, `QuestionCard` offers an optional 3-level subjective certainty toggle (`1/2/3`), aggregated by `computeSubjectiveCertainty(responses)`.
- **6-Dimension Economic Architecture**: `computeEconomicProfile(positions, doubt, responses)` separates the broad `Economy` axis into **Market Coordination**, **Productive Ownership**, **Ownership Pluralism**, **Entrepreneurial Access**, **Competition**, and **Labour Autonomy** so hybrid models (liberal mutualism, distributism, market socialism, ordoliberalism) are never compressed into a single line.
- **Similarity Score, Classification Margin &amp; Relative Podium Share**: Applies a gentle prevalence lift (`+2.0%` mainstream, `+0.8%` established, `0%` niche) on raw similarity `%` and surfaces a close-call selector reporting `rawSimilarityPct`, `classificationMargin` (`Δ` score gap between #1 and #2), and `relativeSharePct` (normalized podium weight summing to `100%`, **not** a calibrated statistical population probability).
- **OpenValues Auto-Mapping**: `matchOpenValuesLeaf(positions, doubt, nodes)` finds the closest `decision_tree.json` leaf via `computeVectorMatchPct`.

---

## 5. DAG Traversal &amp; Revision Grafts (`src/engine/dag/traversal.ts`)

1. **Index Construction**: `buildDagIndex` maps nodes by `node_id` and populates a base queue filtered to `node.tier <= modeConfig.maxDepth`.
2. **Branch Prioritization + Balanced Reserve Coverage**: After each premise choice, `findMatchingRoute` checks inclusive trigger ranges and pushes matched unvisited follow-ups onto the front of `branchQueue`. When `branchQueue` is empty, the engine falls back to `baseQueue` picking the least-explored category so profiles stay balanced (hybrid *branch prioritization*, rather than strictly exclusive branching).
3. **Defer &amp; Undo**: Users can defer tricky questions to the back of the queue or undo the previous choice with full state restoration.
4. **Cycle Prevention**: `visitedNodeIds` guarantees every node is visited at most once.
5. **Revision Grafts &amp; Tension Taxonomy** (`15` rules in `src/data/rules/recalibrations.json`):
   - Every rule carries an explicit `tension_type`: `institutional_tradeoff`, `normative_tension`, `potential_inconsistency`, or `logical_contradiction` (avoiding treating every theoretical trade-off as a logical error).
   - **Bodhi** (`30`), **Irminsul** (`72`), and **Yggdrasil** (`135`) all evaluate recalibration rules transparently when antecedent choices match.

---

## 6. Static Datasets (`src/data/`)

| File | Records | Description |
| :--- | :---: | :--- |
| `src/data/axes/core_axes.json` | `6` | Core axes, poles, descriptions, and primary academic citations |
| `src/data/nodes/bodhi.json` | `30` | Tier 1 foundational probes (5 per axis) |
| `src/data/nodes/irminsul.json` | `72` | Tier 1 + Tier 2 conditional branch probes |
| `src/data/nodes/yggdrasil.json` | `135` | Full Tier 1–3 DAG including deep edge cases |
| `src/data/rules/recalibrations.json` | `15` | Retroactive revision graft rules and uncertainty penalties |
| `src/data/anchors/theoretical_anchors.json` | `130` | Thinkers and ideological traditions with vectors, roles, prevalence, and primary texts |
| `src/data/governments/forms_of_government.json` | `48` | Institutional forms of government across 8 categories |
| `src/data/countries/systems.json` | `75` | `45` modern states and `30` historical systems with flags and 6-axis vectors |
| `src/data/movements/movements.json` | `64` | Historical and contemporary political movements |
| `src/data/values/core_values.json` | `30` | Core value pairs projected from the 6 axes |
| `src/data/values/sub_axes.json` | `12` | Domain sub-axes (Governance, Economy, Society, Future &amp; Planet) |
| `src/data/values/policy_issues.json` | `8` | Concrete policy issue stances |
| `src/data/values/conflicts.json` | `18` | Dilemmas: `6` modern, `6` historical, `6` personal |
| `src/data/values/decision_tree.json` | `15` Q / `36` leaves | OpenValues branching value flowchart |
| `src/data/catalog/tests.json` | `16` | Standalone topical tests rendered via `/play` |
| `src/i18n/nodes_it.json` | — | Italian translations for DAG prompts, context, and premise choices |

---

## 7. Design System &amp; Motion

- **Unified Botanical Palette**: Light mode (`#ecefe9` canvas, `#ffffff` cards, `#234739` accent) and Dark mode (`#101513` canvas, `#171f1c` cards, `#8eb3a0` accent).
- **Harmonized 6-Axis Colors**: Sovereignty `#3B6B8C`, Economy `#B35243`, Culture `#2D6F5B`, Progress `#6B548A`, Ecology `#46784B`, Justice `#A67632`.
- **Single Surface &amp; Icon Law**: Outer cards use `border-radius: 16px` (`--r-card`), inner tiles and all non-emblem thematic badges (`AxisBadge`, `SubAxisBadge`, `SpectrumBadge`, `PolicyBadge`, `GovernmentCategoryBadge`, `CoreValueBadge`) use soft-tinted `border-radius: 10px` (`--r-inner`) squares. Only the 8 heraldic Identity Emblems are circular medallions.
- **Bidirectional Scroll Motion**: `useInView` / `<ScrollReveal>` replay smoothly on both scroll-down and scroll-up, resetting only when elements leave the viewport completely (`bottom <= 0` or `top >= window.innerHeight`), with `@media print` forcing full visibility.
- **Auto-Hiding Waybar Header**: Frosted pill top bar that hides on downward scroll (`> 28px` past `96px`) and reappears only on deliberate upward scroll (`≥ 160px`), fast upward flick (`≥ 2.2 px/ms` over `≥ 55px`), or tight desktop top-edge hover (`clientY ≤ 14px` after `260ms` scroll settle).

---

## 8. Verification &amp; Deployment

```bash
npm run typecheck                               # tsc --noEmit (0 errors)
npm test                                        # 7 Vitest suites / 50 tests
NEXT_PUBLIC_BASE_PATH=/openaxes npm run build   # Static export (10/10 pages -> ./out)
```

Test suites in `tests/`:
- `vector_math.test.ts` — Clamping, depth weighting, normalization
- `recalibration.test.ts` — Revision graft rules and uncertainty penalties
- `dag_traversal.test.ts` — Routing, cycle prevention, mode depths
- `ideology_accuracy_benchmark.test.ts` — Automated 10-ideology recovery benchmark
- `extended_projections.test.ts` — Governments, core values, sub-axes, policies, conflicts, emblems
- `export_builders.test.ts` — Report and export payload builders
- `v2_features.test.ts` — Additional v2 scoring and catalog checks

Related topic guides:
- [`docs/AXES_DEFINITIONS.md`](docs/AXES_DEFINITIONS.md)
- [`docs/EPISTEMOLOGY.md`](docs/EPISTEMOLOGY.md)
- [`docs/MATHEMATICAL_MODELS.md`](docs/MATHEMATICAL_MODELS.md)
