<div align="center">
  <img src="public/logo.svg" alt="OpenAxes Logo" width="110" />
  <h1>OpenAxes</h1>
  <p align="center">
    <strong>Self-Contained, Dynamically Branching Political &amp; Philosophical Diagnostic Engine</strong>
  </p>
  <p align="center">
    <a href="https://lexp-hub.github.io/openaxes/">Live App ↗</a>
    &nbsp;·&nbsp;
    <a href="DOCUMENTATION.md">Technical Docs</a>
    &nbsp;·&nbsp;
    <a href="docs/AXES_DEFINITIONS.md">Axes &amp; Values</a>
    &nbsp;·&nbsp;
    <a href="docs/MATHEMATICAL_MODELS.md">Math Models</a>
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/Next.js-15_Static_Export-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15 Static Export" />
    <img src="https://img.shields.io/badge/React-19-234739?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-Strict_Mode-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
    <img src="https://img.shields.io/badge/State-Zustand-46784B?style=flat-square" alt="Zustand" />
    <img src="https://img.shields.io/badge/Languages-EN_%7C_IT-3B6B8C?style=flat-square" alt="Bilingual EN and IT" />
    <img src="https://img.shields.io/badge/Telemetry-Zero_Tracking-2D6F5B?style=flat-square" alt="Zero Tracking" />
  </p>
</div>

---

Traditional political quizzes rely on flat agree/disagree statements, hide how answers affect scores, and collapse complex worldviews onto a basic two-axis grid. **OpenAxes** replaces fixed surveys with a **Directed Acyclic Graph (DAG)** of explicit premise choices that tracks both your **directional position** and your **uncertainty** across six core axes — entirely inside your browser.

There is no backend, no account requirement, no cookies, and zero remote telemetry. Every page builds into a static export suitable for GitHub Pages or any static host.

## Test Modes

| Mode | Questions | Duration | Branching &amp; Revisions | Benchmark (Top-3 / Top-1) |
| :--- | :---: | :---: | :--- | :---: |
| **Bodhi** *(Quick)* | `30` | ~5 min | Tier 1 foundational baseline (5 per axis) | `80%` / `60%` |
| **Irminsul** *(Standard · Recommended)* | `72` | ~12 min | Tier 1–2 conditional routing + all 15 revision grafts | `100%` / `80%` |
| **Yggdrasil** *(Deep)* | `135` | ~25 min | Exhaustive Tier 1–3 DAG + continuous revision grafts | `100%` / `70%` |

At the end of the evaluation on `/evaluate`, an **optional 6-dilemma Conflicts step** lets you record stances on curated modern and historical conflicts (`mod_trade`, `mod_ai_open`, `mod_energy`, `hist_french_rev`, `hist_spain_1936`, `hist_industrial`). You can skip directly to Results anytime.

## Key Capabilities

- **6-Axis `Float64Array` Dual-State Engine**: Measures **Sovereignty**, **Economy**, **Culture**, **Progress**, **Ecology**, and **Justice** in `ℝ⁶`, tracking both coordinate `P_i ∈ [-100, +100]` and epistemic doubt `D_i ∈ [0, 100]`.
- **Directional Exposure Normalization**: Scales scores by the maximum reachable delta across answered nodes so moderate positions stay faithfully centered across 30, 72, and 135 questions instead of clipping to `±100`.
- **15 Auditable Revision Grafts**: Detects tensions between deep-branch choices and earlier axioms, transparently recording position adjustments and uncertainty penalties.
- **Integrated OpenValues &amp; Downstream Projections**: Every OpenAxes vector automatically maps to:
  - **OpenValues Archetype** (derived from the 15-node, 36-outcome branching flowchart on `/values`),
  - **30 Core Values** with unified botanical SVG iconography,
  - **12 Domain Sub-Axes** across Governance, Economy, Society, and Future &amp; Planet,
  - **8 Identity Emblems** and an ideal **5-Seat Cabinet**,
  - **8 Policy Issues** and **18 Conflicts** (6 modern, 6 historical, 6 personal — tucked cleanly behind a collapsible disclosure on `/results`).
- **Universal Atlas (`/atlas`)**: Browse **130 thinkers** (with portraits and primary texts), **48 forms of government** (8 institutional categories), **75 states** (45 modern + 30 historical), and **64 political movements**, with live profile fit and an interactive network view.
- **Test Archive (`/tests` &amp; `/play`)**: 18 total tests — OpenAxes main DAG, OpenValues, and **16 standalone topical tests** (economic architecture, ethics, constitutional design, Europe, ecology, and political strategy).
- **Results Studio &amp; Exports (`/results`)**: Interactive Reasoning Tree, 2D Compass, Polar Spectra Rose, 6-Axis Radar, Live What-If Simulator, Close-Call Podium Resolver, Compare-with-Friend hash URL sharing, PNG Posters (Horizontal, Vertical, Compact), Carousel ZIP, Vector PDF dossier, Markdown, and JSON.
- **Privacy &amp; UX**: Bilingual **EN / IT**, botanical **Light / Dark** theme, auto-hiding floating toolbar, Dynamic-Island scroll-spy navigation on `/results`, bidirectional two-way scroll animations (`ScrollReveal`), and two-step **Reset test &amp; site data** controls in the drawer, `/evaluate`, and `/results`.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to run the app locally.

## Verification &amp; Static Build

```bash
npm run typecheck                           # Strict TypeScript check (tsc --noEmit)
npm test                                    # 7 Vitest suites / 50 tests (incl. 10-ideology benchmark)
NEXT_PUBLIC_BASE_PATH=/openaxes npm run build   # Static export (10/10 pages -> ./out)
```

## Documentation

- [`DOCUMENTATION.md`](DOCUMENTATION.md) — Architecture, modules, routes, datasets, and build pipeline
- [`docs/AXES_DEFINITIONS.md`](docs/AXES_DEFINITIONS.md) — 6 core axes, 12 sub-axes, 30 core values, policies, and conflicts
- [`docs/EPISTEMOLOGY.md`](docs/EPISTEMOLOGY.md) — Epistemic commitments, DAG branching, doubt modeling, and privacy
- [`docs/MATHEMATICAL_MODELS.md`](docs/MATHEMATICAL_MODELS.md) — Vector updates, exposure normalization, doubt decay, compass projection, and benchmark table

## Academic Attribution

All axes, vector impacts, and theoretical anchors link to foundational works across political economy, epistemology, and jurisprudence (including Hayek, Ostrom, Rawls, Burke, Mill, Kropotkin, Bookchin, Braithwaite, Jonas, Naess, and Hickel). Machine-readable definitions live in [`src/data/axes/core_axes.json`](src/data/axes/core_axes.json) and [`src/data/anchors/theoretical_anchors.json`](src/data/anchors/theoretical_anchors.json).
