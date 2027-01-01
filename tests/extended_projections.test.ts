import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import theoreticalAnchors from '../src/data/anchors/theoretical_anchors.json';
import catalogTestsData from '../src/data/catalog/tests.json';
import systemsData from '../src/data/countries/systems.json';
import governmentsData from '../src/data/governments/forms_of_government.json';
import movementsData from '../src/data/movements/movements.json';
import conflictsData from '../src/data/values/conflicts.json';
import coreValuesData from '../src/data/values/core_values.json';
import decisionTreeData from '../src/data/values/decision_tree.json';
import policyIssuesData from '../src/data/values/policy_issues.json';
import subAxesData from '../src/data/values/sub_axes.json';
import { rankTheoreticalAnchors } from '../src/engine/math/projection';
import {
  CORE_AXES_ORDER,
  type TheoreticalAnchor,
} from '../src/engine/dag/types';
import { buildPrintablePdfReportHtml } from '../src/engine/exportPdfReport';
import {
  getFlagPrimitives,
  hasExplicitFlagSpec,
  renderFlagSvgString,
} from '../src/engine/flags/flagRenderer';
import { encodeQrVersion3L } from '../src/engine/qr/encodeQr';
import { getQuestionsForLengthMode, scoreCatalogTest } from '../src/engine/catalog/runner';
import type { CatalogLengthMode, CatalogTestDef } from '../src/engine/catalog/types';
import {
  ConflictDef,
  CoreValueDef,
  FormOfGovernment,
  MovementVectorRef,
  PolicyIssueDef,
  SubAxisDef,
  SystemVectorRef,
  buildIdealCabinet,
  computeConflictStances,
  computeCoreValues,
  computeDimensionalLeaders,
  computeDimensionalMovements,
  computeDimensionalStates,
  computeFarthestOpposites,
  computeIdentityEmblems,
  computePolicyIssues,
  computeSubAxes,
  rankFormsOfGovernment,
} from '../src/engine/math/projectionsExtended';

const ANCHORS = theoreticalAnchors as TheoreticalAnchor[];
const SYSTEMS = systemsData as SystemVectorRef[];
const MOVEMENTS = movementsData as MovementVectorRef[];
const GOVERNMENTS = governmentsData as FormOfGovernment[];
const CORE_VALUES = coreValuesData as CoreValueDef[];
const SUB_AXES = subAxesData as SubAxisDef[];
const POLICY_ISSUES = policyIssuesData as PolicyIssueDef[];
const CONFLICTS = conflictsData as ConflictDef[];
const CATALOG_TESTS = catalogTestsData as CatalogTestDef[];

describe('Extended downstream projections', () => {
  it('ranks distributed vs centralized forms of government accurately', () => {
    const doubt = new Float64Array([15, 15, 15, 15, 15, 15]);
    const distributed = new Float64Array([88, -72, 65, 20, 62, 74]);
    const govDist = rankFormsOfGovernment(distributed, doubt, GOVERNMENTS);
    expect(['confederal_direct', 'bioregional_commune', 'council_syndicalist']).toContain(
      govDist[0]!.government.id
    );

    const centralized = new Float64Array([-82, 25, -25, 80, -25, -65]);
    const govCent = rankFormsOfGovernment(centralized, doubt, GOVERNMENTS);
    expect(['developmental_technocracy', 'unitary_dirigiste']).toContain(
      govCent[0]!.government.id
    );
  });

  it('computes 31 core values strictly within bounds', () => {
    const pos = new Float64Array([70, -60, 50, 40, 80, 60]);
    const doubt = new Float64Array([20, 25, 20, 30, 15, 20]);
    const vals = computeCoreValues(pos, doubt, CORE_VALUES);
    expect(vals.length).toBeGreaterThanOrEqual(30);
    for (const v of vals) {
      expect(v.score).toBeGreaterThanOrEqual(-100);
      expect(v.score).toBeLessThanOrEqual(100);
      expect(v.pct).toBeGreaterThanOrEqual(0);
      expect(v.pct).toBeLessThanOrEqual(100);
    }
  });

  it('computes 12 sub-axes across all 4 domains', () => {
    const pos = new Float64Array([-40, 55, -20, -10, 15, -35]);
    const doubt = new Float64Array([30, 20, 30, 35, 35, 30]);
    const subs = computeSubAxes(pos, doubt, [], SUB_AXES);
    expect(subs).toHaveLength(12);
    const domains = new Set(subs.map((s) => s.def.domain));
    expect(domains).toEqual(new Set(['governance', 'economy', 'society', 'future_planet']));
  });

  it('builds a 5-seat ideal cabinet with 5 distinct thinkers', () => {
    const pos = new Float64Array([80, -70, 75, 30, 85, 70]);
    const doubt = new Float64Array([15, 15, 15, 25, 15, 15]);
    const cabinet = buildIdealCabinet(pos, doubt, ANCHORS);
    expect(cabinet).toHaveLength(5);
    const uniqueIds = new Set(cabinet.map((s) => s.anchor.anchor_id));
    expect(uniqueIds.size).toBe(5);
  });

  it('identifies farthest ideology and political system opposites', () => {
    const pos = new Float64Array([90, -85, 80, 25, 85, 85]);
    const doubt = new Float64Array([15, 15, 15, 25, 15, 15]);
    const opp = computeFarthestOpposites(pos, doubt, ANCHORS, SYSTEMS);
    expect(opp.anchor).not.toBeNull();
    expect(opp.system).not.toBeNull();
    expect(opp.anchorDivergencePct).toBeGreaterThan(50);
    expect(opp.systemDivergencePct).toBeGreaterThan(50);
    expect(opp.anchorTopAxes.length).toBeGreaterThan(0);
    expect(opp.systemTopAxes.length).toBeGreaterThan(0);
  });

  it('meets expanded dataset minimums and validates all 130 thinker portraits', () => {
    expect(ANCHORS.length).toBeGreaterThanOrEqual(125);
    expect(SYSTEMS.length).toBeGreaterThanOrEqual(75);
    expect(GOVERNMENTS.length).toBeGreaterThanOrEqual(48);
    expect(MOVEMENTS.length).toBeGreaterThanOrEqual(64);
    expect(POLICY_ISSUES.length).toBeGreaterThanOrEqual(8);
    expect(CORE_VALUES.length).toBeGreaterThanOrEqual(30);
    expect(CONFLICTS.length).toBeGreaterThanOrEqual(18);
    expect(CONFLICTS.filter((c) => c.category === 'modern')).toHaveLength(6);
    expect(CONFLICTS.filter((c) => c.category === 'historical')).toHaveLength(6);
    expect(CONFLICTS.filter((c) => c.category === 'personal')).toHaveLength(6);

    const modernCount = SYSTEMS.filter((s) => (s.era ?? 'modern') === 'modern').length;
    const histCount = SYSTEMS.filter((s) => s.era === 'historical').length;
    expect(modernCount).toBeGreaterThanOrEqual(20);
    expect(histCount).toBeGreaterThanOrEqual(15);

    for (const a of ANCHORS) {
      const p = path.resolve(process.cwd(), 'public/portraits', `${a.anchor_id}.jpg`);
      expect(fs.existsSync(p), `Missing portrait ${p}`).toBe(true);
      expect(fs.statSync(p).size, `Portrait too small ${p}`).toBeGreaterThan(2000);
    }
  });

  it('computes dimensional leaders, states, movements, policy issues, and 8 emblems', () => {
    const pos = new Float64Array([74, -68, 70, 18, 86, 72]);
    const doubt = new Float64Array([16, 18, 18, 24, 14, 16]);

    const leaders = computeDimensionalLeaders(pos, doubt, ANCHORS);
    expect(leaders).toHaveLength(5);
    expect(new Set(leaders.map((l) => l.anchor.anchor_id)).size).toBe(5);

    const states = computeDimensionalStates(pos, doubt, SYSTEMS);
    expect(states.modern).toHaveLength(3);
    expect(states.historical).toHaveLength(3);

    const movs = computeDimensionalMovements(pos, doubt, MOVEMENTS);
    expect(movs).toHaveLength(3);
    expect(new Set(movs.map((m) => m.item.id)).size).toBe(3);

    const issues = computePolicyIssues(pos, doubt, POLICY_ISSUES);
    expect(issues).toHaveLength(8);
    for (const is of issues) {
      expect(is.dominantPct).toBeGreaterThanOrEqual(50);
      expect(is.dominantPct).toBeLessThanOrEqual(100);
    }

    const emblems = computeIdentityEmblems(pos);
    expect(emblems).toHaveLength(8);

    // Individualist Mutualism & Proudhonian Mutualism produce coherent mutualist emblems
    const indMut = computeIdentityEmblems(new Float64Array([92, 15, 65, 30, 25, 58]));
    expect(indMut.find((e) => e.id === 'em_econ')?.label_en).toBe('Free-Market Mutualism');
    expect(indMut.find((e) => e.id === 'em_gov')?.label_en).toBe('Voluntary Association');
    expect(new Set(indMut.map((e) => e.icon)).size).toBe(8);

    const proudhonMut = computeIdentityEmblems(new Float64Array([85, -25, 45, 15, 35, 65]));
    expect(proudhonMut.find((e) => e.id === 'em_econ')?.label_en).toBe('Cooperative Mutualism');
    expect(new Set(proudhonMut.map((e) => e.icon)).size).toBe(8);

    const conflicts = computeConflictStances(pos, doubt, CONFLICTS, {
      pers_corp_activism: 'neutral',
    });
    expect(conflicts).toHaveLength(18);
    const overridden = conflicts.find((c) => c.def.id === 'pers_corp_activism');
    expect(overridden?.side).toBe('neutral');
    expect(overridden?.isUserOverride).toBe(true);
    expect(overridden?.pct).toBe(50);
  });
});

describe('OpenValues decision tree integrity', () => {
  it('has valid links, no cycles, reachable leaves, valid anchors/governments, and portraits', () => {
    const tree = decisionTreeData as {
      root_id: string;
      nodes: Record<
        string,
        | { id: string; type: 'question'; options: { next_id: string }[] }
        | { id: string; type: 'leaf'; anchor_id: string; government_id: string; positions: number[]; doubt: number[] }
      >;
    };

    const anchorIds = new Set(ANCHORS.map((a) => a.anchor_id));
    const govIds = new Set(GOVERNMENTS.map((g) => g.id));
    expect(tree.nodes[tree.root_id]).toBeDefined();

    const visited = new Set<string>();
    const stack = new Set<string>();

    const dfs = (id: string) => {
      const node = tree.nodes[id];
      expect(node, `Missing node ${id}`).toBeDefined();
      expect(stack.has(id), `Cycle detected at ${id}`).toBe(false);
      if (visited.has(id)) return;
      visited.add(id);
      stack.add(id);
      if (node!.type === 'question') {
        expect(node!.options.length).toBeGreaterThanOrEqual(2);
        for (const opt of node!.options) {
          dfs(opt.next_id);
        }
      } else {
        expect(anchorIds.has(node!.anchor_id), `Unknown anchor ${node!.anchor_id}`).toBe(true);
        expect(govIds.has(node!.government_id), `Unknown gov ${node!.government_id}`).toBe(true);
        expect(node!.positions).toHaveLength(6);
        expect(node!.doubt).toHaveLength(6);
        const portraitPath = path.resolve(process.cwd(), 'public/portraits', `${node!.anchor_id}.jpg`);
        expect(fs.existsSync(portraitPath), `Missing portrait ${portraitPath}`).toBe(true);
      }
      stack.delete(id);
    };

    dfs(tree.root_id);
    expect(visited.size).toBe(Object.keys(tree.nodes).length);
    const leafCount = Object.values(tree.nodes).filter((n) => n.type === 'leaf').length;
    expect(leafCount).toBeGreaterThanOrEqual(36);
  });
});

describe('OpenAxes Archive catalog & universal length modes', () => {
  it('validates all 16 standalone tests across Bodhi (6), Irminsul (12), and Yggdrasil (18) modes', () => {
    expect(CATALOG_TESTS.length).toBeGreaterThanOrEqual(16);
    const modes: CatalogLengthMode[] = ['bodhi', 'irminsul', 'yggdrasil'];

    for (const test of CATALOG_TESTS) {
      expect(test.questions.length, `${test.id} needs >=12 questions`).toBeGreaterThanOrEqual(12);
      expect(test.archetypes.length, `${test.id} needs >=4 archetypes`).toBeGreaterThanOrEqual(4);
      const axisIds = new Set(test.axes.map((a) => a.id));

      const bodhiQs = getQuestionsForLengthMode(test, 'bodhi');
      const irminsulQs = getQuestionsForLengthMode(test, 'irminsul');
      const yggQs = getQuestionsForLengthMode(test, 'yggdrasil');
      expect(bodhiQs.length).toBe(6);
      expect(irminsulQs.length).toBe(12);
      expect(yggQs.length).toBe(18);

      // Verify Bodhi (6 Q) achieves broad coverage across every single axis.
      const fullCounts = new Map<string, number>();
      const shortCounts = new Map<string, number>();
      for (const ax of test.axes) {
        fullCounts.set(ax.id, 0);
        shortCounts.set(ax.id, 0);
      }
      for (const q of test.questions) {
        const touched = new Set(q.choices.flatMap((c) => Object.keys(c.impacts)));
        for (const axId of touched) fullCounts.set(axId, (fullCounts.get(axId) ?? 0) + 1);
      }
      for (const q of bodhiQs) {
        const touched = new Set(q.choices.flatMap((c) => Object.keys(c.impacts)));
        for (const axId of touched) shortCounts.set(axId, (shortCounts.get(axId) ?? 0) + 1);
      }
      for (const ax of test.axes) {
        const expectedMin = Math.min(2, fullCounts.get(ax.id) ?? 0);
        expect(
          shortCounts.get(ax.id) ?? 0,
          `${test.id} Bodhi axis ${ax.id} coverage too low`
        ).toBeGreaterThanOrEqual(expectedMin);
      }

      // Verify Yggdrasil synthesis pairs (_ygg_1.._ygg_5) always contrast >= 2 distinct axes.
      const pairQs = yggQs.filter((q) => /_ygg_[1-5]$/.test(q.id));
      expect(pairQs.length).toBe(5);
      for (const pq of pairQs) {
        const touched = new Set(pq.choices.flatMap((c) => Object.keys(c.impacts)));
        expect(touched.size, `${test.id}/${pq.id} must impact >=2 distinct axes`).toBeGreaterThanOrEqual(2);
      }

      for (const m of modes) {
        const qs = getQuestionsForLengthMode(test, m);
        const sampleAnswers: Record<string, string> = {};
        for (const q of qs) {
          expect(q.choices.length).toBeGreaterThanOrEqual(2);
          sampleAnswers[q.id] = q.choices[0]!.id;
          for (const ch of q.choices) {
            for (const key of Object.keys(ch.impacts)) {
              expect(axisIds.has(key), `Invalid axis ${key} in ${test.id}/${q.id}`).toBe(true);
            }
          }
        }

        const result = scoreCatalogTest(test, sampleAnswers, qs);
        expect(result.axisScores).toHaveLength(test.axes.length);
        for (const s of result.axisScores) {
          expect(s.score).toBeGreaterThanOrEqual(-100);
          expect(s.score).toBeLessThanOrEqual(100);
          expect(s.pct).toBeGreaterThanOrEqual(0);
          expect(s.pct).toBeLessThanOrEqual(100);
        }
        expect(result.rankedArchetypes[0]).toBeDefined();
        expect(result.rankedArchetypes[0]!.fitPct).toBeGreaterThan(0);
      }
    }
  });
});

describe('Vector SVG PDF report builder', () => {
  it('renders a Results screenshot-style PDF without the Reasoning Tree and with zero external refs', () => {
    const pos = new Float64Array([74, -68, 70, 18, 86, 72]);
    const doubt = new Float64Array([16, 18, 18, 24, 14, 16]);
    const html = buildPrintablePdfReportHtml({
      locale: 'it',
      mode: 'yggdrasil',
      positions: pos,
      doubt,
      coherence: 82,
      compass: { x: -68, y: 74 },
      rankedAnchors: ANCHORS.slice(0, 5).map((anchor, i) => ({
        anchor,
        distance: 12 + i * 5,
        withinThreshold: true,
        confidenceScore: 90 - i * 8,
      })),
      traits: [],
      responses: [
        { node_id: 'SOV_ROOT_001', tier: 1, category: 'Sovereignty', choice_id: 'C', choice_label: 'Confederated local assemblies', timestamp: 1 },
        { node_id: 'ECO_ROOT_002', tier: 1, category: 'Economy', choice_id: 'C', choice_label: 'Worker cooperatives', timestamp: 2 },
        { node_id: 'ECO_PLAN_015', tier: 2, category: 'Economy', choice_id: 'A', choice_label: 'Binding state quotas', timestamp: 3 },
        { node_id: 'ECL_SEA_036', tier: 3, category: 'Ecology', choice_id: 'B', choice_label: 'Deep-sea moratorium', timestamp: 4 },
      ],
      recalibrationEvents: [
        {
          rule_id: 'GRAFT_PLAN_SOV_02',
          description: 'Test graft rule',
          triggered_by_node: 'ECO_PLAN_015',
          triggered_by_choice: 'Binding state quotas',
          applied_updates: [{ axis: 'Sovereignty', recalibration_factor: -0.2, uncertainty_penalty: 10 }],
        },
      ],
      archiveResults: [
        {
          testId: 'econ_architecture',
          title_en: 'Economic Architecture',
          title_it: 'Architettura Economica',
          mode: 'irminsul',
          accent: '#B91C1C',
          completedAt: '2026-12-21T00:00:00Z',
          questionCount: 6,
          topArchetype: {
            title_en: 'Georgist Social Market',
            title_it: 'Economia Sociale Georgista',
            summary_en: 'Summary EN',
            summary_it: 'Riepilogo IT',
            fitPct: 84,
          },
          axes: [
            {
              id: 'ownership',
              name_en: 'Ownership',
              name_it: 'Proprietà',
              neg_en: 'Commons',
              neg_it: 'Comuni',
              pos_en: 'Private',
              pos_it: 'Privato',
              color: '#DC2626',
              score: -40,
              pct: 30,
            },
          ],
        },
      ],
    });

    expect(html).toContain('#D3D8D1');
    expect(html).toContain('aria-label="Political Compass"');
    expect(html).toContain('rgb(235,92,118)');
    expect(html).toContain('rgb(245,208,92)');
    expect(html).toContain('TRAD');
    expect(html).toContain('COLL');
    expect(html).toContain('IND');
    expect(html).toContain('POLITICA');
    expect(html).toContain('ECONOMIA');
    expect(html).toContain('SOCIETÀ');
    expect(html).toContain('aria-label="6-Axis Polar Radar"');
    expect(html).not.toContain('aria-label="Full Expanded Reasoning Tree"');
    expect(html).not.toContain('Albero del Ragionamento');
    expect(html).not.toContain('Registro delle Premesse');
    expect(html).toContain('GRAFT_PLAN_SOV_02');
    expect(html).toContain('Architettura Economica');
    expect(html).toContain('Economia Sociale Georgista');
    expect(html).toContain('30 Valori Fondamentali');
    expect(html).not.toMatch(/neoaxes|neovalues|12axes|12 axes/i);
  });

  it('matches heterodox & exotic ideological anchors #1 when queried with their target vector', () => {
    const targets = [
      'PRIMO_NATSYND',
      'MUTUALISM',
      'TUCKER_INDANARCH',
      'CHESTERTON_DIST',
      'GESELL_FREIWIRT',
      'DEBORD_POSTLEFT',
      'SAITO_ECOCOM',
    ];
    const zeroDoubt = new Float64Array([10, 10, 10, 10, 10, 10]);

    for (const id of targets) {
      const anchor = ANCHORS.find((a) => a.anchor_id === id);
      expect(anchor, `Missing anchor ${id}`).toBeDefined();
      const vec = new Float64Array(
        CORE_AXES_ORDER.map((ax) => anchor!.target_vector[ax] ?? 0)
      );
      const ranked = rankTheoreticalAnchors(vec, zeroDoubt, ANCHORS);
      expect(ranked[0]?.anchor.anchor_id, `${id} should rank #1 at its exact vector`).toBe(id);
    }
  });
});

describe('Vexillological flag renderer', () => {
  it('provides explicit accurate flag specs for all 75 modern & historical systems', () => {
    expect(SYSTEMS.length).toBeGreaterThanOrEqual(75);
    for (const sys of SYSTEMS) {
      expect(hasExplicitFlagSpec(sys.id), `Missing explicit flag spec for ${sys.id}`).toBe(true);
    }

    // Italy & France: vertical tricolors (3 stripes of width ~10 at x=0, 10, 20)
    for (const id of ['italy', 'france']) {
      const prims = getFlagPrimitives(id);
      expect(prims).toHaveLength(3);
      for (const p of prims) {
        expect(p.kind).toBe('rect');
        if (p.kind === 'rect') {
          expect(p.h).toBe(20);
          expect(p.w).toBeCloseTo(10.15, 2);
        }
      }
      expect(prims.map((p) => (p.kind === 'rect' ? p.x : -1))).toEqual([0, 10, 20]);
    }

    // Switzerland: red field + centered white cross (NOT 3 horizontal bands)
    const ch = getFlagPrimitives('switzerland');
    expect(ch).toHaveLength(3);
    expect(ch[0]).toEqual({ kind: 'rect', x: 0, y: 0, w: 30, h: 20, fill: '#D52B1E' });
    const whiteArms = ch.filter((p) => p.kind === 'rect' && p.fill === '#FFFFFF');
    expect(whiteArms).toHaveLength(2);

    // Nordic crosses: contain off-center vertical cross bar (crossX ~ 9.0–9.2, h=20)
    for (const id of ['sweden', 'denmark', 'norway', 'finland', 'iceland']) {
      const prims = getFlagPrimitives(id);
      const hasVerticalCrossBar = prims.some(
        (p) => p.kind === 'rect' && p.x >= 8 && p.x <= 10 && p.h === 20 && p.w < 6
      );
      expect(hasVerticalCrossBar, `${id} should render a Nordic cross`).toBe(true);
    }

    // Japan: centered crimson disc
    const jp = getFlagPrimitives('japan');
    expect(jp.some((p) => p.kind === 'circle' && p.cx === 15 && p.cy === 10)).toBe(true);

    // USA: 13 stripes + blue canton + stars
    const us = getFlagPrimitives('usa');
    expect(us.filter((p) => p.kind === 'rect' && p.w === 30)).toHaveLength(13);
    expect(us.some((p) => p.kind === 'rect' && p.fill === '#3C3B6E')).toBe(true);

    const svg = renderFlagSvgString('italy', undefined, 28, 18);
    expect(svg).toContain('<svg width="28" height="18" viewBox="0 0 30 20"');
    expect(svg).toContain('#009246');
    expect(svg).toContain('#CE2B37');
  });
});

describe('QR Version 3-L encoder', () => {
  it('encodes the OpenAxes URL into a valid 29×29 matrix with intact finders and timing', () => {
    const m = encodeQrVersion3L('https://lexp-hub.github.io/openaxes');
    expect(m).toHaveLength(29);
    for (const row of m) expect(row).toHaveLength(29);

    const checkFinder = (top: number, left: number) => {
      for (let dr = 0; dr < 7; dr++) {
        for (let dc = 0; dc < 7; dc++) {
          const expected =
            dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
          expect(m[top + dr]![left + dc]).toBe(expected);
        }
      }
    };
    checkFinder(0, 0);
    checkFinder(0, 22);
    checkFinder(22, 0);

    // Timing patterns (row 6 and col 6, indices 8..20)
    for (let i = 8; i <= 20; i++) {
      expect(m[6]![i]).toBe(i % 2 === 0);
      expect(m[i]![6]).toBe(i % 2 === 0);
    }

    // Dark module (row 21, col 8)
    expect(m[21]![8]).toBe(true);
  });
});
