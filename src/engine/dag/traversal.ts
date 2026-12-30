/**
 * @fileoverview DAG Traversal & Retroactive Recalibration Engine
 *
 * OpenAxes evaluates reasoning as a Directed Acyclic Graph (DAG):
 *   1. `selectNextNodeId`: Prioritizes follow-up nodes pushed onto `branchQueue`
 *      by the user's previous choice (`choice.next_node_id`) before falling back
 *      to unvisited nodes in `baseQueue`.
 *   2. `evaluateRecalibrations`: Inspects the cumulative response history against
 *      `recalibrations.json`. When a deeper answer exposes a practical tension
 *      with an earlier premise (e.g. defending market property via centralized
 *      policing), it emits a `RecalibrationEvent` ("revision graft") that
 *      adjusts the affected axis position and increases epistemic doubt.
 */
import {
  ModeConfig,
  PremiseChoice,
  QuestionNode,
  RecalibrationEvent,
  RecalibrationRule,
  ResponseRecord,
  TestMode,
} from './types';

export const MODE_CONFIGS: Record<TestMode, ModeConfig> = {
  bodhi: {
    mode: 'bodhi',
    label: 'Bodhi',
    targetNodes: 30,
    maxDepth: 2,
    recalibrationMode: 'axiomatic',
    recalibrationLabel: 'Active (Axiomatic Check)',
    epistemicTarget: 'Foundational Roots & Early Grafts',
    description:
      'Focused 30-node tree that maps your core axioms and immediately tests key tensions.',
  },
  irminsul: {
    mode: 'irminsul',
    label: 'Irminsul',
    targetNodes: 72,
    maxDepth: 3,
    recalibrationMode: 'single-tier',
    recalibrationLabel: 'Active (Branch Pass)',
    epistemicTarget: 'Thematic Branches & Coherence',
    description:
      'Balanced 72-node exploration following your chosen premises into deeper thematic branches.',
  },
  yggdrasil: {
    mode: 'yggdrasil',
    label: 'Yggdrasil',
    targetNodes: 135,
    maxDepth: 3,
    recalibrationMode: 'continuous',
    recalibrationLabel: 'Active (Continuous Grafts)',
    epistemicTarget: 'Full Canopy & Deep Revision Grafts',
    description:
      'Complete 135-node diagnostic covering heterodox schools, third-tier edge cases, and continuous retroactive grafts.',
  },
};

export interface DagIndex {
  nodeMap: Map<string, QuestionNode>;
  baseQueue: string[];
}

/**
 * Unbiased Fisher-Yates shuffle executed independently within each DAG tier
 * so every fresh run deals a new card order while keeping foundational Tier-1
 * questions ahead of Tier-2 follow-ups and Tier-3 edge trade-offs.
 */
export function shuffleNodesWithinTiers(
  nodes: readonly QuestionNode[],
  rng: () => number = Math.random
): QuestionNode[] {
  const byTier: [QuestionNode[], QuestionNode[], QuestionNode[]] = [[], [], []];
  for (const node of nodes) {
    byTier[node.tier - 1]!.push(node);
  }
  for (const bucket of byTier) {
    for (let i = bucket.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = bucket[i]!;
      bucket[i] = bucket[j]!;
      bucket[j] = tmp;
    }
  }
  return [...byTier[0], ...byTier[1], ...byTier[2]];
}

/**
 * Restores a previously saved deck order when resuming an active checkpoint,
 * appending any nodes not listed in `orderedIds` at the end cleanly.
 */
export function reorderNodesByIds(
  nodes: readonly QuestionNode[],
  orderedIds: readonly string[]
): QuestionNode[] {
  const byId = new Map(nodes.map((n) => [n.node_id, n]));
  const result: QuestionNode[] = [];
  const seen = new Set<string>();
  for (const id of orderedIds) {
    const node = byId.get(id);
    if (node && !seen.has(id)) {
      result.push(node);
      seen.add(id);
    }
  }
  for (const node of nodes) {
    if (!seen.has(node.node_id)) {
      result.push(node);
    }
  }
  return result;
}

export function buildDagIndex(
  nodes: readonly QuestionNode[],
  maxDepth: 1 | 2 | 3
): DagIndex {
  const nodeMap = new Map<string, QuestionNode>();
  const baseQueue: string[] = [];

  for (const node of nodes) {
    nodeMap.set(node.node_id, node);
    if (node.tier <= maxDepth) {
      baseQueue.push(node.node_id);
    }
  }

  return { nodeMap, baseQueue };
}

export function findMatchingChoice(
  node: QuestionNode,
  choiceId: string
): PremiseChoice | undefined {
  return node.choices.find((c) => c.choice_id === choiceId);
}

/**
 * Selects the next unvisited, non-deferred node ID from the branch priority
 * queue first, falling back to an axis-balanced selection from the base queue:
 *   1. Unvisited Tier 1 root axioms first, picking the least-visited axis.
 *   2. Then remaining eligible unvisited nodes (tier <= maxDepth), picking the
 *      least-visited axis (preserving baseQueue order on ties).
 * Nodes in `deferred` are skipped until all non-deferred eligible nodes are
 * visited (the store pops deferred cards back FIFO at the end of the deck).
 * Returns undefined when targetNodes is reached or no non-deferred eligible
 * nodes remain.
 */
export function selectNextNodeId(
  dag: DagIndex,
  visited: ReadonlySet<string>,
  branchQueue: readonly string[],
  maxDepth: 1 | 2 | 3,
  targetNodes: number,
  deferred?: ReadonlySet<string>
): { nextNodeId: string | undefined; remainingBranchQueue: string[] } {
  if (visited.size >= targetNodes) {
    return { nextNodeId: undefined, remainingBranchQueue: [...branchQueue] };
  }

  const isDeferred = (id: string) => Boolean(deferred && deferred.has(id));

  const remainingBranchQueue = [...branchQueue];
  while (remainingBranchQueue.length > 0) {
    const candidateId = remainingBranchQueue.shift()!;
    if (visited.has(candidateId) || isDeferred(candidateId)) continue;
    const candidate = dag.nodeMap.get(candidateId);
    if (candidate && candidate.tier <= maxDepth) {
      return { nextNodeId: candidateId, remainingBranchQueue };
    }
  }

  // Count visited nodes per axis so fallback always maximizes topic balance.
  const visitedCounts = new Map<string, number>();
  for (const id of visited) {
    const node = dag.nodeMap.get(id);
    if (!node) continue;
    visitedCounts.set(node.category, (visitedCounts.get(node.category) ?? 0) + 1);
  }

  let bestTier1Id: string | undefined;
  let bestTier1Count = Infinity;
  let bestOtherId: string | undefined;
  let bestOtherCount = Infinity;

  for (const candidateId of dag.baseQueue) {
    if (visited.has(candidateId) || isDeferred(candidateId)) continue;
    const candidate = dag.nodeMap.get(candidateId);
    if (!candidate || candidate.tier > maxDepth) continue;

    const count = visitedCounts.get(candidate.category) ?? 0;
    if (candidate.tier === 1) {
      if (count < bestTier1Count) {
        bestTier1Count = count;
        bestTier1Id = candidateId;
      }
    } else if (count < bestOtherCount) {
      bestOtherCount = count;
      bestOtherId = candidateId;
    }
  }

  return {
    nextNodeId: bestTier1Id ?? bestOtherId,
    remainingBranchQueue,
  };
}

/**
 * Evaluates retroactive recalibration rules against recorded premise choices.
 * Active across all three modes (Bodhi, Irminsul, Yggdrasil).
 */
export function evaluateRecalibrations(
  _mode: TestMode,
  rules: readonly RecalibrationRule[],
  responses: readonly ResponseRecord[],
  alreadyAppliedRuleIds: ReadonlySet<string>
): RecalibrationEvent[] {
  const responseByNode = new Map<string, ResponseRecord>();
  for (const r of responses) {
    responseByNode.set(r.node_id, r);
  }

  const triggered: RecalibrationEvent[] = [];

  for (const rule of rules) {
    if (alreadyAppliedRuleIds.has(rule.rule_id)) continue;

    const { node_id, choice_ids } = rule.antecedent_conditions;
    const match = responseByNode.get(node_id);
    if (!match) continue;

    if (choice_ids.includes(match.choice_id)) {
      triggered.push({
        rule_id: rule.rule_id,
        description: rule.description,
        tension_type: rule.tension_type,
        triggered_by_node: node_id,
        triggered_by_choice: match.choice_label,
        applied_updates: rule.target_updates,
      });
    }
  }

  return triggered;
}
