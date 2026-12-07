import {
  ModeConfig,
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
    targetNodes: 24,
    maxDepth: 1,
    recalibrationMode: 'disabled',
    epistemicTarget: 'Foundational Axes Alignment',
    description:
      'Rapid baseline ideological triage and heuristic calibration across all ten core axes.',
  },
  irminsul: {
    mode: 'irminsul',
    label: 'Irminsul',
    targetNodes: 60,
    maxDepth: 2,
    recalibrationMode: 'single-tier',
    epistemicTarget: 'Quadrant Refinement & Tensions',
    description:
      'In-depth multidimensional mapping with conditional branch traversal and single-tier retroactive recalibration.',
  },
  yggdrasil: {
    mode: 'yggdrasil',
    label: 'Yggdrasil',
    targetNodes: 120,
    maxDepth: 3,
    recalibrationMode: 'continuous',
    epistemicTarget: 'Exhaustive Theoretical Topology',
    description:
      'Research-grade cognitive and philosophical classification with deep DAG sub-branches and continuous recalibration.',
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

/**
 * Evaluates conditional_routes for a node given a response magnitude in [-1, 1].
 * Scaled value r * 100 is checked against inclusive [min, max] trigger_range.
 */
export function findMatchingRoute(
  node: QuestionNode,
  responseMagnitude: number
): string | undefined {
  const scaled = responseMagnitude * 100;
  for (const route of node.conditional_routes) {
    const [min, max] = route.trigger_range;
    if (scaled >= min && scaled <= max) {
      return route.next_node_id;
    }
  }
  return undefined;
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
 * Evaluates retroactive recalibration rules against recorded responses.
 */
export function evaluateRecalibrations(
  mode: TestMode,
  rules: readonly RecalibrationRule[],
  responses: readonly ResponseRecord[],
  alreadyAppliedRuleIds: ReadonlySet<string>
): RecalibrationEvent[] {
  const config = MODE_CONFIGS[mode];
  if (config.recalibrationMode === 'disabled') {
    return [];
  }

  const responseByNode = new Map<string, ResponseRecord>();
  for (const r of responses) {
    responseByNode.set(r.node_id, r);
  }

  const triggered: RecalibrationEvent[] = [];

  for (const rule of rules) {
    if (alreadyAppliedRuleIds.has(rule.rule_id)) continue;

    const { node_id, selected_range } = rule.antecedent_conditions;
    const match = responseByNode.get(node_id);
    if (!match) continue;

    const scaled = match.magnitude * 100;
    if (scaled >= selected_range[0] && scaled <= selected_range[1]) {
      triggered.push({
        rule_id: rule.rule_id,
        description: rule.description,
        triggered_by_node: node_id,
        applied_updates: rule.target_updates,
      });
    }
  }

  return triggered;
}
