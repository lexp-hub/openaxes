import { describe, expect, it } from 'vitest';
import bodhiNodes from '@/data/nodes/bodhi.json';
import irminsulNodes from '@/data/nodes/irminsul.json';
import yggdrasilNodes from '@/data/nodes/yggdrasil.json';
import {
  MODE_CONFIGS,
  buildDagIndex,
  findMatchingChoice,
  selectNextNodeId,
} from '@/engine/dag/traversal';
import type { QuestionNode } from '@/engine/dag/types';

describe('DAG Traversal & Premise Dataset Integrity', () => {
  it('validates 18 / 30 / 48 node counts, unique IDs, and 3-4 premise choices per node', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const irminsul = irminsulNodes as QuestionNode[];
    const yggdrasil = yggdrasilNodes as QuestionNode[];

    expect(bodhi.length).toBe(18);
    expect(irminsul.length).toBe(30);
    expect(yggdrasil.length).toBe(48);

    const ids = new Set(yggdrasil.map((n) => n.node_id));
    expect(ids.size).toBe(48);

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
});
