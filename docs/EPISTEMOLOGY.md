# OpenAxes Epistemology

OpenAxes rejects the false precision of static agree/disagree political quizzes. Instead, it models political and philosophical orientation as a **dynamic dual-state field** in a 6-dimensional vector space (`ℝ⁶`).

## Core Epistemic Commitments

1. **Explicit Premise Choices Over Likert Sliders**: Two people can agree with the same slogan for opposite philosophical reasons. Every node asks the respondent to pick among concrete lines of reasoning (e.g., local autonomy vs. state coordination, property as commons vs. price discovery), revealing the underlying principle rather than surface sentiment.
2. **Non-Linear Branching (DAG Traversal)**: Tier-1 root axioms route respondents into targeted Tier-2 thematic branches and Tier-3 deep edge cases via `conditional_routes`. A respondent can defer ambiguous cards to the end of the queue or undo any previous choice without losing consistency.
3. **Dual-State Modeling (`Position` + `Doubt`)**: Every axis tracks both a directional coordinate `P_i ∈ [-100, +100]` and epistemic doubt `D_i ∈ [0, 100]`. High remaining doubt slightly tempers similarity confidence and widens visible uncertainty intervals.
4. **Directional Exposure Normalization**: Flat additive scoring clips moderate worldviews toward `±100` as questionnaires grow longer. OpenAxes normalizes each axis against the maximum reachable delta across answered nodes, preserving faithful differentiation across **Bodhi (30)**, **Irminsul (72)**, and **Yggdrasil (135)**.
5. **Auditable Revision Grafts**: Fifteen explicit recalibration rules (`src/data/rules/recalibrations.json`) detect tensions between deep-branch choices and earlier axioms, adjusting affected axes and documenting every update transparently in the Reasoning Tree and exported dossier.
6. **Prevalence-Aware Podium Resolution**: To prevent obscure niche traditions from unfairly eclipsing near-identical mainstream schools due to statistical noise, anchor matching applies a gentle prevalence prior (`mainstream` / `established` / `niche`). Whenever top contenders remain close, `/results` surfaces a **close-call podium selector** so the user can inspect likelihoods, pick their preferred match, or display a combined `#1 × #2` label.
7. **Self-Contained Client-Side Privacy**: All DAG traversal, `Float64Array` math, atlas matching, poster rendering, ZIP bundling, and vector PDF generation run exclusively inside the user's browser with zero servers, zero accounts, and zero telemetry.
