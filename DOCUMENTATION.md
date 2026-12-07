# OpenAxes — Technical Reference

## 1. System Architecture

Under the hood, a Zustand store powers an in-memory Directed Acyclic Graph evaluator. This evaluator uses native `Float64Array` buffers and does not treat ideological coordinates as static points. Each of the ten axes has both a directional position and an epistemic doubt score. When deep-branch responses contradict earlier axioms, retroactive recalibration rules adjust upstream scores and raise uncertainty penalties transparently.

You can think of this like a map that changes based on new information: if you find out that a supposed landmark isn't where you thought it was, you update your map and note that some areas are less certain now.

Everything compiles via Next.js static export (`output: 'export'`) with zero external font or script dependencies, allowing deployment behind a strict `default-src 'self'` Content Security Policy.

---

## 2. Module Overview

| File | Responsibility |
| :--- | :--- |
| `src/engine/dag/types.ts` | Strict TypeScript contracts for axes, nodes, conditional routes, recalibrations, and anchors |
| `src/engine/dag/traversal.ts` | Mode configs (`MODE_CONFIGS`), DAG indexing, conditional route matching, and recalibration pass evaluation |
| `src/engine/math/vector.ts` | `Float64Array(10)` position updates, tier depth weighting, clamping, and recalibration shifts |
| `src/engine/math/doubt.ts` | Epistemic doubt decay, contradiction surge detection, and aggregate mean doubt (`D̄`) |
| `src/engine/math/projection.ts` | L1-normalized 2D orthogonal compass projection and doubt-penalized anchor Euclidean distance |
| `src/engine/state/store.ts` | Client-side Zustand store (`useOpenAxesStore`) orchestrating traversal and sub-millisecond transitions |
| `src/components/canvas/*` | Canvas 2D `CompassProjection`, SVG 10D `SpiderTopology`, and `UncertaintyBoundary` dual-state bars |
| `src/components/questionnaire/*` | `QuestionCard`, `DynamicSlider`, and `BranchIndicator` interactive evaluation UI |
| `src/pages/*` | Static Pages Router views (`/`, `/evaluate`, `/results`) |

---

## 3. Mathematical Engine (`src/engine/math/`)

### Dual-State Axis Tracking

For each axis $i \in \{0, \dots, 9\}$, the engine tracks:
- Position $P_i \in [-100, +100]$, initialized to `0`
- Epistemic Doubt $D_i \in [0, 100]$, initialized to `100`

Given a normalized response magnitude $r \in [-1, +1]$, node impact $\Delta v_i$, and tier depth weight $w_{\text{depth}}$ (`1.0` for Tier 1, `1.15` for Tier 2, `1.30` for Tier 3):

```text
P_i = clamp(P_i + (r * Δv_i * w_depth), -100, 100)
```

Epistemic doubt decays proportionally to response conviction $|r|$ scaled by the node's `doubt_modifier`, and surges if the directional impact contradicts a non-zero historical position on that axis:

```text
D_i = clamp(D_i * (1 - λ_eff * |r|) + ψ_contradiction * |sign(r * Δv_i) - sign(P_bar_i)|, 0, 100)
```

### 2D Orthogonal Compass Projection

`projectToCompass` maps the 10-dimensional vector $V \in \mathbb{R}^{10}$ onto a 2D plane using L1-normalized weight vectors ($\sum |w_{x,i}| = 1$, $\sum |w_{y,i}| = 1$):

```text
X_proj = sum(w_x,i * V_i)
Y_proj = sum(w_y,i * V_i)
```

### Doubt-Penalized Anchor Proximity

`computeAnchorDistance` evaluates weighted Euclidean distance over the axes specified in an anchor's `target_vector`, penalized by aggregate mean doubt $\bar{D}$:

```text
Distance(V, Anchor_k) = sqrt(sum(w_i * (V_i - Anchor_k,i)^2)) * (1 + D_bar / 100)
```

---

## 4. DAG Traversal & Retroactive Recalibration (`src/engine/dag/traversal.ts`)

1. **Index Construction**: `buildDagIndex` maps all nodes by `node_id` and populates a base queue filtered to `node.tier <= modeConfig.maxDepth`.
2. **Conditional Routing**: After each response, `findMatchingRoute` checks `r * 100` against each route's inclusive `[min, max]` `trigger_range`. Matched unvisited nodes within `maxDepth` are pushed onto the front of `branchQueue`.
3. **Cycle Prevention**: `visitedNodeIds` guarantees every node is visited at most once, even across converging branches.
4. **Recalibration Passes**:
   - **Bodhi**: Disabled.
   - **Irminsul**: Single-tier evaluation when the session completes.
   - **Yggdrasil**: Continuous evaluation after every node response, applying `recalibration_factor * 100` shifts and `uncertainty_penalty` additions once per rule.

---

## 5. Static Datasets (`src/data/`)

- `src/data/axes/core_axes.json`: Definitions, poles, and academic citations for all 10 axes.
- `src/data/nodes/bodhi.json`: 24 Tier-1 foundational probes.
- `src/data/nodes/irminsul.json`: 60 probes (24 Tier-1 + 36 Tier-2 conditional branch probes).
- `src/data/nodes/yggdrasil.json`: 120 probes (including 60 Tier-3 deep-branch probes).
- `src/data/rules/recalibrations.json`: Antecedent conditions and target axis updates.
- `src/data/anchors/theoretical_anchors.json`: 16 theoretical archetypes with primary literature and Euclidean thresholds.

---

## 6. Verification & Static Deployment

```bash
npm run typecheck   # tsc --noEmit (strict mode)
npm test            # Vitest suite (vector math, DAG traversal, recalibration)
npm run build       # Static export to ./out
```

See also the topic-specific references in [`docs/EPISTEMOLOGY.md`](docs/EPISTEMOLOGY.md), [`docs/MATHEMATICAL_MODELS.md`](docs/MATHEMATICAL_MODELS.md), and [`docs/AXES_DEFINITIONS.md`](docs/AXES_DEFINITIONS.md).
