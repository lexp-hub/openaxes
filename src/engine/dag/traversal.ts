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
 * Selects the next unvisited node ID from the branch priority queue first,
 * falling back to the base queue. Returns undefined when targetNodes is reached
 * or no eligible nodes remain.
 */
export function selectNextNodeId(
  dag: DagIndex,
  visited: ReadonlySet<string>,
  branchQueue: readonly string[],
  maxDepth: 1 | 2 | 3,
  targetNodes: number
): { nextNodeId: string | undefined; remainingBranchQueue: string[] } {
  if (visited.size >= targetNodes) {
    return { nextNodeId: undefined, remainingBranchQueue: [...branchQueue] };
  }

  const remainingBranchQueue = [...branchQueue];
  while (remainingBranchQueue.length > 0) {
    const candidateId = remainingBranchQueue.shift()!;
    if (visited.has(candidateId)) continue;
    const candidate = dag.nodeMap.get(candidateId);
    if (candidate && candidate.tier <= maxDepth) {
      return { nextNodeId: candidateId, remainingBranchQueue };
    }
  }

  for (const candidateId of dag.baseQueue) {
    if (visited.has(candidateId)) continue;
    const candidate = dag.nodeMap.get(candidateId);
    if (candidate && candidate.tier <= maxDepth) {
      return { nextNodeId: candidateId, remainingBranchQueue };
    }
  }

  return { nextNodeId: undefined, remainingBranchQueue };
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
        triggered_by_node: node_id,
        triggered_by_choice: match.choice_label,
        applied_updates: rule.target_updates,
      });
    }
  }

  return triggered;
}
