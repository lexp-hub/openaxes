import { describe, expect, it } from 'vitest';
import bodhiNodes from '@/data/nodes/bodhi.json';
import irminsulNodes from '@/data/nodes/irminsul.json';
import yggdrasilNodes from '@/data/nodes/yggdrasil.json';
import {
  MODE_CONFIGS,
  buildDagIndex,
  findMatchingRoute,
  selectNextNodeId,
} from '@/engine/dag/traversal';
import type { QuestionNode } from '@/engine/dag/types';

describe('DAG Traversal & Dataset Integrity', () => {
  it('validates dataset node counts and unique IDs across all three modes', () => {
    const bodhi = bodhiNodes as QuestionNode[];
    const irminsul = irminsulNodes as QuestionNode[];
    const yggdrasil = yggdrasilNodes as QuestionNode[];

    expect(bodhi.length).toBe(24);
    expect(irminsul.length).toBe(60);
    expect(yggdrasil.length).toBe(120);

    const ids = new Set(yggdrasil.map((n) => n.node_id));
    expect(ids.size).toBe(120);

    // Every conditional route in yggdrasil must resolve to an existing node
    for (const node of yggdrasil) {
      for (const route of node.conditional_routes) {
        expect(ids.has(route.next_node_id)).toBe(true);
        expect(route.next_node_id).not.toBe(node.node_id);
      }
    }
  });

  it('triggers conditional routes only within inclusive [min, max] range', () => {
    const yggdrasil = yggdrasilNodes as QuestionNode[];
    const ecoMod = yggdrasil.find((n) => n.node_id === 'ECO_MOD_014')!;
    expect(ecoMod).toBeDefined();

    expect(findMatchingRoute(ecoMod, 0.75)).toBe('MKT_EXT_032');
    expect(findMatchingRoute(ecoMod, -0.5)).toBe('COM_PLAN_008');
    expect(findMatchingRoute(ecoMod, 0.1)).toBeUndefined();
  });

  it('respects mode maxDepth and prevents cycles or duplicate visits', () => {
    const yggdrasil = yggdrasilNodes as QuestionNode[];
    const bodhiDag = buildDagIndex(yggdrasil, MODE_CONFIGS.bodhi.maxDepth);
    expect(bodhiDag.baseQueue.length).toBe(24);

    const visited = new Set<string>(['SOV_BASE_001']);
    const { nextNodeId } = selectNextNodeId(
      bodhiDag,
      visited,
      ['MKT_EXT_032', 'SOV_BASE_001', 'SOV_BASE_002'],
      MODE_CONFIGS.bodhi.maxDepth,
      MODE_CONFIGS.bodhi.targetNodes
    );
    // MKT_EXT_032 is Tier 2 (> maxDepth 1) and SOV_BASE_001 is visited, so it picks SOV_BASE_002
    expect(nextNodeId).toBe('SOV_BASE_002');
  });
});
