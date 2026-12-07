<div align="center">
  <h1>OpenAxes</h1>
  <p align="center">
    <strong>Self-Contained, Dynamically Branching Epistemic &amp; Political Diagnostic Engine</strong>
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/Runtime-Next.js_Static_Export-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js Static Export" />
    <img src="https://img.shields.io/badge/Engine-Float64Array_DAG-38bdf8?style=flat-square" alt="Float64Array DAG" />
    <img src="https://img.shields.io/badge/State-Zustand_In--Memory-a78bfa?style=flat-square" alt="Zustand" />
    <img src="https://img.shields.io/badge/Telemetry-Zero_Retention-34d399?style=flat-square" alt="Zero Telemetry" />
    <img src="https://img.shields.io/badge/TypeScript-Strict_Mode-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
  </p>
</div>

---

Traditional political spectrum tests have clear weaknesses: they force you to pick between two options on complex issues, use scoring systems that don't change, hide how much each answer affects your score, and oversimplify your views by squeezing them onto a basic two-axis chart. **OpenAxes** fixes this by using a Directed Acyclic Graph instead of fixed questions. This tracks not just your stance but also your uncertainty about it, all within your own device's memory.

OpenAxes runs right in your browser. It has zero remote telemetry, no tracking tokens, and no server-side profile storage. Every evaluation compiles to static bundles that you can host on any edge node. Three depth modes, **Bodhi**, **Irminsul**, and **Yggdrasil**, unlock deeper conditional branches and retroactive recalibration passes when deep-level tensions appear.

### Key Capabilities

- **10-Dimensional Vector Space (`Float64Array`)**: Evaluates Sovereignty, Resource Allocation, Social Ordering, International Order, Epistemic Progress, Ecology & Biome, Justice & Penal Theory, Epistemic Institutionalism, Labor & Production, and Information Architecture in `ℝ¹⁰`.
- **Non-Linear DAG Traversal**: Inflection points on foundational Tier-1 probes route respondents into targeted Tier-2 and Tier-3 sub-branches without cycles or duplicate visits.
- **Dual-State Scoring (`Position` + `Doubt`)**: Tracks directional coordinates `P_i` in `[-100, +100]` alongside epistemic uncertainty `D_i` in `[0, 100]`, decaying on consistent conviction and surging when answers contradict earlier stances.
- **Retroactive Recalibration**: Deep-branch probes detect axiomatic tensions (such as defending market property rights via authoritarian state coercion) and transparently adjust upstream scores and uncertainty penalties.
- **Client-Side Visual Topology**: Renders a Canvas 2D orthogonal compass projection with uncertainty halo, a 10D SVG spider manifold, and ranked academic anchor matches with primary literature citations.

### Test Modes

| Mode | Nodes | Traversal Depth | Recalibration | Epistemic Target |
| :--- | :--- | :--- | :--- | :--- |
| **Bodhi** | 24 Nodes | Tier 1 (Foundational) | Disabled | Rapid baseline alignment across all 10 axes |
| **Irminsul** | 60 Nodes | Tier 2 (Intermediate) | Single-Tier Pass | Quadrant refinement and conditional branching |
| **Yggdrasil** | 120 Nodes | Tier 3 (Deep DAG) | Continuous | Exhaustive theoretical topology and deep tensions |

### Quick Start

```bash
# Install dependencies
npm install

# Run engine unit tests (Vitest) & strict typecheck
npm run typecheck && npm test

# Start local development server
npm run dev

# Build static zero-telemetry bundle into ./out
npm run build
```

For full architecture, module-by-module explanations, mathematical formulas, and JSON schemas, see [DOCUMENTATION.md](DOCUMENTATION.md).

---

## Academic & Methodology Attribution

Every axis, vector impact, and theoretical anchor in OpenAxes maps to foundational literature across political economy, epistemology, and jurisprudence (including Hayek, Ostrom, Rawls, Chomsky, Bookchin, Habermas, Brennan, and Hickel). Full machine-readable definitions live in [`src/data/axes/core_axes.json`](src/data/axes/core_axes.json) and [`src/data/anchors/theoretical_anchors.json`](src/data/anchors/theoretical_anchors.json).
