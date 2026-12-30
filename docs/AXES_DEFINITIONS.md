# Axes, Sub-Axes, Values &amp; Issues Definitions

OpenAxes evaluates **six orthogonal polar axes** in `ℝ⁶`, then projects them onto **12 domain sub-axes**, **30 core values**, **8 identity emblems**, **8 policy issues**, and **18 historical/modern/personal conflicts**.

Machine-readable definitions live in [`src/data/axes/core_axes.json`](../src/data/axes/core_axes.json) and `src/data/values/*.json`.

---

## 1. The 6 Core Axes (`ℝ⁶`)

| # | ID | Axis | Negative Pole (`-100`) | Positive Pole (`+100`) | Color |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | `SOV` | **Sovereignty** | Centralized Authority | Distributed Autonomy | `#3B6B8C` |
| 2 | `ECO` | **Economy** | Collective Commons | Open Markets | `#B35243` |
| 3 | `CUL` | **Culture** | Inherited Tradition | Emancipatory Pluralism | `#2D6F5B` |
| 4 | `PRG` | **Progress** | Precautionary Restraint | Technological Acceleration | `#6B548A` |
| 5 | `ECL` | **Ecology** | Human Utility | Ecological Limits | `#46784B` |
| 6 | `JUS` | **Justice** | Retributive Deterrence | Restorative Repair | `#A67632` |

### Descriptions &amp; Academic References

1. **Sovereignty (`SOV`)** — Where should final decision-making power live: in a unified national state or across federated local communities and voluntary associations?
   - *References*: Hobbes (*Leviathan*, 1651), Ostrom (*Governing the Commons*, 1990), Kropotkin (*The Conquest of Bread*, 1892).
2. **Economy (`ECO`)** — How should society coordinate land, work, and capital: through public planning and shared ownership, or private property and market prices?
   - *References*: Hayek (*The Use of Knowledge in Society*, 1945), Lange (*On the Economic Theory of Socialism*, 1936), Marx (*Capital, Vol. I*, 1867).
3. **Culture (`CUL`)** — Should institutions preserve long-standing social norms and shared identity, or prioritize self-authored identity and fluid social roles?
   - *References*: Burke (*Reflections on the Revolution in France*, 1790), Mill (*On Liberty*, 1859), Butler (*Gender Trouble*, 1990).
4. **Progress (`PRG`)** — When frontier science, AI, or biotechnology disrupt society, should we slow down to verify safety or push ahead to solve scarcity?
   - *References*: Jonas (*The Imperative of Responsibility*, 1979), Bostrom (*Superintelligence*, 2014), Srnicek &amp; Williams (*Inventing the Future*, 2015).
5. **Ecology (`ECL`)** — Should nature be managed primarily as a resource for human prosperity, or treated as a living boundary that limits industrial growth?
   - *References*: Naess (*The Shallow and the Deep, Long-Range Ecology Movement*, 1973), Bookchin (*The Ecology of Freedom*, 1982), Hickel (*Less is More*, 2020).
6. **Justice (`JUS`)** — What is the purpose of justice after harm: proportional punishment and deterrence, or mediation, repair, and addressing root causes?
   - *References*: Kant (*The Metaphysics of Morals*, 1797), Foucault (*Discipline and Punish*, 1975), Braithwaite (*Crime, Shame and Reintegration*, 1989).

---

## 2. The 12 Domain Sub-Axes (`src/data/values/sub_axes.json`)

| Domain | ID | Negative Pole | Positive Pole |
| :--- | :--- | :--- | :--- |
| **Governance** | `sub_territorial` | Unitary State | Federal Autonomy |
| **Governance** | `sub_executive` | Strong Authority | Direct Democracy |
| **Governance** | `sub_enforcement` | Strict Order | Personal Liberty |
| **Economy** | `sub_ownership` | Public Ownership | Private Ownership |
| **Economy** | `sub_coordination` | Public Planning | Free Market |
| **Economy** | `sub_welfare` | Universal Welfare | Private Choice |
| **Society** | `sub_integration` | Tradition &amp; Roots | Multiculturalism |
| **Society** | `sub_secularity` | Religious Values | Secular State |
| **Society** | `sub_rehab` | Strict Punishment | Rehabilitation |
| **Future &amp; Planet** | `sub_ai_tech` | Caution &amp; Safety | Tech Progress |
| **Future &amp; Planet** | `sub_climate` | Economic Growth | Ecology First |
| **Future &amp; Planet** | `sub_scale` | Industrial Cities | Local Communities |

---

## 3. Downstream Value &amp; Issue Sets

- **30 Core Values (`src/data/values/core_values.json`)**: Concrete weighted tensions across the 6 axes (e.g., *Autonomy vs. Civic Order*, *Commons vs. Private Capital*, *Pluralism vs. Heritage*, *Innovation vs. Precaution*, *Biosphere vs. Industry*, *Restoration vs. Deterrence*, mutualism, distributism, syndicalism, land/wealth taxation, civil libertarianism, and more). Each value carries a dedicated vector icon via `CoreValueBadge` (`border-radius: 10px` soft-tinted badge).
- **8 Identity Emblems**: Circular heraldic medallions projected from the 6-axis vector via `computeIdentityEmblems`.
- **8 Policy Issues (`src/data/values/policy_issues.json`)**: *Healthcare &amp; Core Services*, *AI &amp; Biotech Regulation*, *Climate &amp; Extraction*, *Prisons &amp; Policing*, *Local Veto &amp; Referenda*, *Land &amp; Wealth Taxation*, *Culture &amp; Integration*, and *Energy Infrastructure*.
- **18 Conflicts (`src/data/values/conflicts.json`)**: 6 **Modern**, 6 **Historical**, and 6 **Personal** dilemmas projected with percentages and overridable directly in the optional `/evaluate` conflicts step or inside the collapsible **Conflicts &amp; Policy Stances** disclosure on `/results`.
