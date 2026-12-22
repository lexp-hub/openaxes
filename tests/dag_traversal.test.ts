import { describe, expect, it } from 'vitest';
import bodhiNodes from '@/data/nodes/bodhi.json';
import irminsulNodes from '@/data/nodes/irminsul.json';
import yggdrasilNodes from '@/data/nodes/yggdrasil.json';
import recalibrationsData from '@/data/rules/recalibrations.json';
import { findGlossaryTerms } from '@/data/glossary/terms';
import nodesItData from '@/i18n/nodes_it.json';
import { useOpenAxesStore } from '@/engine/state/store';
import {
  MODE_CONFIGS,
  buildDagIndex,
  findMatchingChoice,
  reorderNodesByIds,
  selectNextNodeId,
  shuffleNodesWithinTiers,
} from '@/engine/dag/traversal';
import type { QuestionNode } from '@/engine/dag/types';

describe('DAG Traversal & Premise Dataset Integrity', () => {
  it('validates 30 / 72 / 135 node counts, unique IDs, and 3-4 premise choices per node', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const irminsul = irminsulNodes as QuestionNode[];
    const yggdrasil = yggdrasilNodes as QuestionNode[];

    expect(bodhi.length).toBe(30);
    expect(irminsul.length).toBe(72);
    expect(yggdrasil.length).toBe(135);
    expect(MODE_CONFIGS.bodhi.targetNodes).toBe(30);
    expect(MODE_CONFIGS.irminsul.targetNodes).toBe(72);
    expect(MODE_CONFIGS.yggdrasil.targetNodes).toBe(135);

    const ids = new Set(yggdrasil.map((n) => n.node_id));
    expect(ids.size).toBe(135);

    const checkSubset = (subset: QuestionNode[], expectedPerAxis: number, label: string) => {
      const subIds = new Set(subset.map((n) => n.node_id));
      expect(subIds.size, `${label} duplicate IDs`).toBe(subset.length);
      const counts = new Map<string, number>();
      for (const node of subset) {
        expect(ids.has(node.node_id), `${label} node ${node.node_id} not in yggdrasil`).toBe(true);
        counts.set(node.category, (counts.get(node.category) ?? 0) + 1);
        for (const choice of node.choices) {
          if (choice.next_node_id) {
            expect(subIds.has(choice.next_node_id), `${label} dangling next ${node.node_id}.${choice.choice_id} -> ${choice.next_node_id}`).toBe(true);
            expect(choice.next_node_id).not.toBe(node.node_id);
          }
        }
      }
      expect(counts.size).toBe(6);
      for (const [axis, count] of counts.entries()) {
        expect(count, `${label} axis ${axis} count`).toBe(expectedPerAxis);
      }
      return subIds;
    };

    const bodhiIds = checkSubset(bodhi, 5, 'bodhi');
    const irminsulIds = checkSubset(irminsul, 12, 'irminsul');
    for (const id of bodhiIds) {
      expect(irminsulIds.has(id), `bodhi node ${id} missing from irminsul`).toBe(true);
    }

    for (const node of yggdrasil) {
      expect(node.choices.length).toBeGreaterThanOrEqual(3);
      expect(node.choices.length).toBeLessThanOrEqual(4);
      for (const choice of node.choices) {
        if (choice.next_node_id) {
          expect(ids.has(choice.next_node_id)).toBe(true);
          expect(choice.next_node_id).not.toBe(node.node_id);
        }
      }
    }
  });

  it('has complete Italian translations for all 135 Yggdrasil nodes', () => {
    const yggdrasil = yggdrasilNodes as QuestionNode[];
    const nodesIt = nodesItData as Record<
      string,
      { prompt?: string; epistemic_context?: string; choices?: Record<string, { label?: string; reasoning?: string }> }
    >;

    for (const node of yggdrasil) {
      const tr = nodesIt[node.node_id];
      expect(tr, `Missing IT translation for ${node.node_id}`).toBeDefined();
      expect(tr!.prompt?.trim().length, `Empty IT prompt for ${node.node_id}`).toBeGreaterThan(0);
      expect(tr!.epistemic_context?.trim().length, `Empty IT epistemic_context for ${node.node_id}`).toBeGreaterThan(0);
      for (const choice of node.choices) {
        const cTr = tr!.choices?.[choice.choice_id];
        expect(cTr, `Missing IT choice ${choice.choice_id} for ${node.node_id}`).toBeDefined();
        expect(cTr!.label?.trim().length, `Empty IT label ${node.node_id}.${choice.choice_id}`).toBeGreaterThan(0);
        expect(cTr!.reasoning?.trim().length, `Empty IT reasoning ${node.node_id}.${choice.choice_id}`).toBeGreaterThan(0);
      }
    }
  });

  it('validates all 15 recalibration graft rules reference existing node & choice IDs', () => {
    const yggdrasil = yggdrasilNodes as QuestionNode[];
    const byId = new Map(yggdrasil.map((n) => [n.node_id, n]));
    const rules = recalibrationsData as {
      rule_id: string;
      antecedent_conditions: { node_id: string; choice_ids: string[] };
    }[];

    expect(rules.length).toBeGreaterThanOrEqual(15);
    for (const rule of rules) {
      const { node_id, choice_ids } = rule.antecedent_conditions;
      const node = byId.get(node_id);
      expect(node, `Rule ${rule.rule_id} references unknown node ${node_id}`).toBeDefined();
      expect(choice_ids.length, `Rule ${rule.rule_id} has empty choice_ids`).toBeGreaterThan(0);
      for (const cid of choice_ids) {
        expect(
          node!.choices.some((c) => c.choice_id === cid),
          `Rule ${rule.rule_id} references unknown choice ${cid} on ${node_id}`
        ).toBe(true);
      }
    }
  });

  it('branches to the target node of the chosen philosophical premise', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const ecoRoot = bodhi.find((n) => n.node_id === 'ECO_ROOT_002')!;
    expect(ecoRoot).toBeDefined();

    const choiceA = findMatchingChoice(ecoRoot, 'A');
    const choiceD = findMatchingChoice(ecoRoot, 'D');
    expect(choiceA?.next_node_id).toBe('ECO_PLAN_015');
    expect(choiceD?.next_node_id).toBe('ECO_PROP_014');
  });

  it('prevents cycles or duplicate visits during branch priority selection', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const bodhiDag = buildDagIndex(bodhi, MODE_CONFIGS.bodhi.maxDepth);

    const visited = new Set<string>(['SOV_ROOT_001']);
    const { nextNodeId } = selectNextNodeId(
      bodhiDag,
      visited,
      ['SOV_ROOT_001', 'ECO_PROP_014'],
      MODE_CONFIGS.bodhi.maxDepth,
      MODE_CONFIGS.bodhi.targetNodes
    );
    expect(nextNodeId).toBe('ECO_PROP_014');
  });

  it('balances axes in fallback selection when branchQueue is empty', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const bodhiDag = buildDagIndex(bodhi, MODE_CONFIGS.bodhi.maxDepth);

    // After visiting Sovereignty T1, fallback with empty branchQueue should NOT pick another Sovereignty node.
    const visited = new Set<string>(['SOV_ROOT_001']);
    const { nextNodeId } = selectNextNodeId(
      bodhiDag,
      visited,
      [],
      MODE_CONFIGS.bodhi.maxDepth,
      MODE_CONFIGS.bodhi.targetNodes
    );
    expect(nextNodeId).toBeDefined();
    expect(bodhiDag.nodeMap.get(nextNodeId!)?.category).not.toBe('Sovereignty');
  });

  it('skips deferred nodes while non-deferred nodes remain', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const bodhiDag = buildDagIndex(bodhi, MODE_CONFIGS.bodhi.maxDepth);

    const { nextNodeId } = selectNextNodeId(
      bodhiDag,
      new Set<string>(),
      ['ECO_ROOT_002'],
      MODE_CONFIGS.bodhi.maxDepth,
      MODE_CONFIGS.bodhi.targetNodes,
      new Set<string>(['SOV_ROOT_001', 'ECO_ROOT_002'])
    );
    expect(nextNodeId).toBeDefined();
    expect(nextNodeId).not.toBe('SOV_ROOT_001');
    expect(nextNodeId).not.toBe('ECO_ROOT_002');
  });

  it('defers cards to the back of the deck, revisits them at the end, and undoes cleanly', () => {
    const store = useOpenAxesStore.getState();
    store.startSession('bodhi');

    const firstId = useOpenAxesStore.getState().currentNodeId!;
    expect(firstId).toBeDefined();

    // Defer the first card -> moves to deferredNodeIds and picks a different card
    useOpenAxesStore.getState().deferCurrentNode();
    const afterDefer = useOpenAxesStore.getState();
    expect(afterDefer.deferredNodeIds).toContain(firstId);
    expect(afterDefer.currentNodeId).not.toBe(firstId);

    // Answer the next card, then undo -> restores exact state right before answering
    const secondId = afterDefer.currentNodeId!;
    const secondNode = afterDefer.dag.nodeMap.get(secondId)!;
    const prePositions = Array.from(afterDefer.positions);
    useOpenAxesStore.getState().submitChoice(secondNode.choices[0]!.choice_id);
    expect(useOpenAxesStore.getState().visitedNodeIds).toContain(secondId);

    useOpenAxesStore.getState().undoLastChoice();
    const afterUndo = useOpenAxesStore.getState();
    expect(afterUndo.currentNodeId).toBe(secondId);
    expect(afterUndo.visitedNodeIds).not.toContain(secondId);
    expect(Array.from(afterUndo.positions)).toEqual(prePositions);
    expect(afterUndo.deferredNodeIds).toContain(firstId);

    // Answer all remaining non-deferred cards -> deferred card must return at the end
    let guard = 0;
    while (guard < 40) {
      guard += 1;
      const st = useOpenAxesStore.getState();
      if (st.status === 'completed' || !st.currentNodeId) break;
      if (st.currentNodeId === firstId) break;
      const node = st.dag.nodeMap.get(st.currentNodeId)!;
      st.submitChoice(node.choices[0]!.choice_id);
    }
    const revisited = useOpenAxesStore.getState();
    expect(revisited.currentNodeId).toBe(firstId);
    expect(revisited.visitedNodeIds.length).toBe(29);

    // Answer the deferred card -> session completes cleanly at 30/30
    const firstNode = revisited.dag.nodeMap.get(firstId)!;
    revisited.submitChoice(firstNode.choices[0]!.choice_id);
    expect(useOpenAxesStore.getState().status).toBe('completed');
    expect(useOpenAxesStore.getState().visitedNodeIds.length).toBe(30);
  });

  it('matches bilingual plain-language glossary terms cleanly', () => {
    const itMatches = findGlossaryTerms(
      'Preferisci il mutualismo o la decrescita con giustizia riparativa?',
      'it'
    );
    expect(itMatches.map((m) => m.entry.id)).toEqual([
      'mutualism',
      'degrowth',
      'restorative_justice',
    ]);

    const enMatches = findGlossaryTerms(
      'Should sortition replace career parliaments under federalism?',
      'en'
    );
    expect(enMatches.map((m) => m.entry.id)).toEqual(['sortition', 'federalism']);
  });

  it('shuffles cards within tiers cleanly and preserves active session decks', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const shuffled = shuffleNodesWithinTiers(bodhi, rng);
    expect(shuffled.length).toBe(bodhi.length);
    expect(new Set(shuffled.map((n) => n.node_id)).size).toBe(bodhi.length);

    // Tier ordering stays non-decreasing (all Tier 1 before Tier 2)
    for (let i = 1; i < shuffled.length; i++) {
      expect(shuffled[i]!.tier).toBeGreaterThanOrEqual(shuffled[i - 1]!.tier);
    }

    // Order actually changed compared to original
    const origIds = bodhi.map((n) => n.node_id);
    const shufIds = shuffled.map((n) => n.node_id);
    expect(shufIds).not.toEqual(origIds);

    // reorderNodesByIds restores the exact saved order
    const restored = reorderNodesByIds(bodhi, shufIds);
    expect(restored.map((n) => n.node_id)).toEqual(shufIds);

    // reshuffleIfUnstarted must NOT alter a deck once at least one answer exists
    const st = useOpenAxesStore.getState();
    st.startSession('bodhi');
    const firstId = useOpenAxesStore.getState().currentNodeId!;
    const firstNode = useOpenAxesStore.getState().dag.nodeMap.get(firstId)!;
    useOpenAxesStore.getState().submitChoice(firstNode.choices[0]!.choice_id);
    const savedQueue = [...useOpenAxesStore.getState().dag.baseQueue];
    const savedVisited = [...useOpenAxesStore.getState().visitedNodeIds];

    useOpenAxesStore.getState().reshuffleIfUnstarted();
    expect(useOpenAxesStore.getState().dag.baseQueue).toEqual(savedQueue);
    expect(useOpenAxesStore.getState().visitedNodeIds).toEqual(savedVisited);
  });
});
