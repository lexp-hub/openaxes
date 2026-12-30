# Mathematical Models

All core scoring lives in `src/engine/math/` using native `Float64Array(6)` buffers over:

$$[0:\text{Sovereignty},\; 1:\text{Economy},\; 2:\text{Culture},\; 3:\text{Progress},\; 4:\text{Ecology},\; 5:\text{Justice}]$$

---

## 1. Dual-State Axis Tracking

For each axis $i \in \{0, \dots, 5\}$:
- Position $P_i \in [-100, +100]$, initialized to `0`.
- Epistemic Doubt $D_i \in [0, 100]$, initialized to `100`.

### Tier Depth Weights (`vector.ts`)

$$w_{\text{depth}}(\text{tier}) = \begin{cases} 1.00 & \text{Tier 1 (Root Axioms)} \\ 1.15 & \text{Tier 2 (Thematic Branches)} \\ 1.30 & \text{Tier 3 (Deep Edge Cases)} \end{cases}$$

### Incremental Position Update

Given a premise choice's vector impacts $\Delta v_i$:

$$P_i \leftarrow \text{clamp}\!\left(P_i + \Delta v_i \cdot w_{\text{depth}},\; -100,\; 100\right)$$

### Directional Exposure Normalization (`computeNormalizedPositionVector`)

To prevent additive clipping as session length grows (`30`, `72`, `135` questions), OpenAxes tracks each axis's accumulated weighted sum $s_i$ alongside the maximum reachable weighted delta in the positive ($\text{posCap}_i$) and negative ($\text{negCap}_i$) directions across all answered nodes:

$$\text{dirCap}_i = \begin{cases} \text{posCap}_i & s_i \ge 0 \\ \text{negCap}_i & s_i < 0 \end{cases}, \qquad \text{symCap}_i = \frac{\text{posCap}_i + \text{negCap}_i}{2}$$

$$P_i^{\text{norm}} = \text{clamp}\!\left(\frac{s_i}{\max(55,\; \text{dirCap}_i,\; 0.9 \cdot \text{symCap}_i)} \cdot 104,\; -100,\; 100\right)$$

Retroactive revision grafts are applied on top of $P^{\text{norm}}$.

---

## 2. Epistemic Doubt Decay &amp; Surges (`doubt.ts`)

With base decay rate $\lambda_{\text{decay}} = 0.24$, node `doubt_modifier` $m \in [0.2, 2.0]$, and contradiction penalty $\psi_{\text{contradiction}} = 12.0$:

$$\lambda_{\text{eff}} = \text{clamp}(\lambda_{\text{decay}} \cdot m,\; 0,\; 0.95), \qquad \text{strength} = \text{clamp}\!\left(\frac{|\Delta v_i|}{25},\; 0.25,\; 1.0\right)$$

$$D_i \leftarrow \text{clamp}\!\left(D_i \cdot (1 - \lambda_{\text{eff}} \cdot \text{strength}) + \mathbb{I}_{|\bar{P}_i|\ge 10 \land |\Delta v_i|\ge 6} \cdot \psi_{\text{contradiction}} \cdot \text{strength} \cdot |\text{sign}(\Delta v_i) - \text{sign}(\bar{P}_i)|,\; 0,\; 100\right)$$

The contradiction term applies only on meaningful opposition ($|\bar{P}_i| \ge 10$ and $|\Delta v_i| \ge 6$), preventing tiny secondary nudges from artificially suppressing coherence. Overall **Model-Estimated Response Coherence (%)** displayed in the UI is $100 - \bar{D}$, where $\bar{D} = \frac{1}{6}\sum_{i=0}^{5} D_i$.

Separately, optional self-reported user certainty (`subjective_confidence` $\in \{1, 2, 3\} \mapsto \{30\%, 70\%, 100\%\}$) is aggregated independently via `computeSubjectiveCertainty(responses)`.

### Retroactive Revision Grafts &amp; Tension Taxonomy

When a rule in `src/data/rules/recalibrations.json` triggers, each target update shifts position and uncertainty and carries an explicit `tension_type` (`institutional_tradeoff`, `normative_tension`, `potential_inconsistency`, or `logical_contradiction`):

$$P_i \leftarrow \text{clamp}(P_i + \text{recalibration\_factor} \cdot 100,\; -100,\; 100)$$

$$D_i \leftarrow \text{clamp}(D_i + \text{uncertainty\_penalty},\; 0,\; 100)$$

---

## 3. 2D Orthogonal Compass Projection (`projection.ts`)

`projectToCompass` maps $P \in \mathbb{R}^6$ onto a 2D plane using L1-normalized weights ($\sum |w_{x,i}| = \sum |w_{y,i}| = 1$):

- **X-axis (Material &amp; Ecological Allocation)**: Economy `0.75`, Progress `0.10`, Ecology `-0.15` (all others `0`).
  - `X < 0`: Collective / Commons · `X > 0`: Market / Individual
- **Y-axis (Sovereignty &amp; Social Autonomy)**: Sovereignty `0.60`, Culture `0.20`, Justice `0.20` (all others `0`).
  - `Y < 0`: Centralized / Authority · `Y > 0`: Distributed / Autonomy

$$X_{\text{proj}} = \text{clamp}\!\left(\sum_{i=0}^{5} w_{x,i} P_i,\; -100,\; 100\right), \qquad Y_{\text{proj}} = \text{clamp}\!\left(\sum_{i=0}^{5} w_{y,i} P_i,\; -100,\; 100\right)$$

---

## 4. Anchor Distance, Similarity &amp; Prevalence Prior (`projection.ts`)

### Doubt-Penalized Weighted Euclidean Distance

$$\text{Distance}(P, \text{Anchor}_k) = \sqrt{\sum_{i \in S_k} \hat{w}_i (P_i - \text{Anchor}_{k,i})^2} \cdot \left(1 + \frac{\bar{D}}{100}\right)$$

### Linear-Normalized Similarity Percentage

With weighted root-mean-square gap $\text{rms} = \sqrt{\sum_{i \in S_k} \hat{w}_i (P_i - \text{Anchor}_{k,i})^2}$ and weighted doubt $D_w$:

$$\text{rawSim} = \text{clamp}\!\left(100 \cdot \left(1 - \frac{\text{rms}}{200}\right),\; 0,\; 100\right), \qquad \text{sim} = \text{clamp}\!\left(\text{rawSim} \cdot \left(1 - 0.15 \cdot \frac{D_w}{100}\right),\; 0,\; 100\right)$$

### Prevalence Prior Lift &amp; Podium Resolution

To break statistical near-ties cleanly while letting genuinely closer niche matches win:

| Prevalence | Prior Lift (at 100% rawSim) | Posterior Weight |
| :--- | :---: | :---: |
| `mainstream` | `+1.4%` | `1.35` |
| `established` | `+0.6%` | `1.00` |
| `niche` | `+0.0%` | `0.72` |

$$\text{confidenceScore} = \text{clamp}\!\left(\text{rawSim} + \frac{\text{lift} \cdot \text{rawSim}}{100},\; 0,\; 100\right)$$

When top contenders finish close together, `computePodiumResolution` reports each contender's `rawSimilarityPct`, the score `classificationMargin` (`gapPct` between #1 and #2), and a normalized `relativeSharePct` across podium contenders summing to `100%` (aliased as `likelihoodPct` for backwards compatibility). These shares are **relative similarity weights, not calibrated statistical population probabilities**.

---

## 5. Downstream Projections (`projectionsExtended.ts`)

All secondary views derive purely from $(P, D)$ (plus optional user overrides / response nudges):

- `computeEconomicProfile(positions, doubt, responses)` — Separates the broad `Economy` axis into 6 distinct analytical dimensions (*Market Coordination*, *Productive Ownership*, *Ownership Pluralism*, *Entrepreneurial Access*, *Competition*, *Labour Autonomy*) using baseline vector projections plus direct premise-level nudges from economic DAG nodes.
- `matchOpenValuesLeaf(positions, doubt, nodes)` — Matches $P$ against all 36 leaf vectors in `decision_tree.json` via `computeVectorMatchPct`.
- `rankFormsOfGovernment` — Ranks all 48 institutional forms of government.
- `computeCoreValues` — Projects onto 30 weighted core value tensions.
- `computeSubAxes` — Computes 12 domain sub-axes across Governance, Economy, Society, and Future &amp; Planet.
- `computePolicyIssues` — Projects 8 concrete policy stances.
- `computeConflictStances` — Projects 18 conflicts (modern, historical, personal) merged with user `conflictOverrides`.
- `computeIdentityEmblems`, `buildIdealCabinet`, `computeFarthestOpposites`, `computeReadingList`.

---

## 6. Automated Accuracy Benchmark

Verified via `tests/ideology_accuracy_benchmark.test.ts` across 10 reference ideologies (*Social Democracy*, *Classical Liberalism*, *Einaudi Liberal-Conservatism*, *Ordoliberalism*, *Chesterton Distributism*, *National Syndicalism*, *Mutualism*, *Libertarian Socialism*, *Eco-Communism*, *Anarcho-Capitalism*):

| Mode | Questions | Baseline Top-3 | Calibrated Top-3 | Exact #1 |
| :--- | :---: | :---: | :---: | :---: |
| **Bodhi** | `30` | `60%` | `80%` | `50%` |
| **Irminsul** | `72` | `50%` | `100%` | `80%` |
| **Yggdrasil** | `135` | `40%` | `100%` | `80%` |
