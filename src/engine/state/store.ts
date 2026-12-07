import { create } from 'zustand';
import bodhiNodes from '@/data/nodes/bodhi.json';
import irminsulNodes from '@/data/nodes/irminsul.json';
import yggdrasilNodes from '@/data/nodes/yggdrasil.json';
import recalibrationRules from '@/data/rules/recalibrations.json';
import {
  DagIndex,
  MODE_CONFIGS,
  buildDagIndex,
  evaluateRecalibrations,
  findMatchingRoute,
  selectNextNodeId,
} from '@/engine/dag/traversal';
import {
  QuestionNode,
  RecalibrationEvent,
  RecalibrationRule,
  ResponseRecord,
  TestMode,
} from '@/engine/dag/types';
import {
  applyRecalibrationToDoubt,
  createDoubtVector,
  updateDoubtVector,
} from '@/engine/math/doubt';
import {
  applyRecalibrationToVector,
  createPositionVector,
  updatePositionVector,
} from '@/engine/math/vector';

const NODE_DATASETS: Record<TestMode, QuestionNode[]> = {
  bodhi: bodhiNodes as QuestionNode[],
  irminsul: irminsulNodes as QuestionNode[],
  yggdrasil: yggdrasilNodes as QuestionNode[],
};

const RULES = recalibrationRules as RecalibrationRule[];

export interface OpenAxesState {
  mode: TestMode;
  status: 'idle' | 'in_progress' | 'completed';
  positions: Float64Array;
  doubt: Float64Array;
  dag: DagIndex;
  currentNodeId: string | undefined;
  visitedNodeIds: string[];
  branchQueue: string[];
  responses: ResponseRecord[];
  recalibrationEvents: RecalibrationEvent[];
  appliedRuleIds: string[];
  lastTransitionMs: number;

  startSession: (mode: TestMode) => void;
  submitResponse: (magnitude: number) => void;
  resetSession: () => void;
}

function getInitialDag(mode: TestMode): DagIndex {
  return buildDagIndex(NODE_DATASETS[mode], MODE_CONFIGS[mode].maxDepth);
}

export const useOpenAxesStore = create<OpenAxesState>((set, get) => ({
  mode: 'bodhi',
  status: 'idle',
  positions: createPositionVector(),
  doubt: createDoubtVector(),
  dag: getInitialDag('bodhi'),
  currentNodeId: undefined,
  visitedNodeIds: [],
  branchQueue: [],
  responses: [],
  recalibrationEvents: [],
  appliedRuleIds: [],
  lastTransitionMs: 0,

  startSession: (mode) => {
    const config = MODE_CONFIGS[mode];
    const dag = buildDagIndex(NODE_DATASETS[mode], config.maxDepth);
    const { nextNodeId } = selectNextNodeId(
      dag,
      new Set<string>(),
      [],
      config.maxDepth,
      config.targetNodes
    );

    set({
      mode,
      status: nextNodeId ? 'in_progress' : 'completed',
      positions: createPositionVector(),
      doubt: createDoubtVector(),
      dag,
      currentNodeId: nextNodeId,
      visitedNodeIds: [],
      branchQueue: [],
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      lastTransitionMs: 0,
    });
  },

  submitResponse: (magnitude) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const state = get();
    if (state.status !== 'in_progress' || !state.currentNodeId) return;

    const currentNode = state.dag.nodeMap.get(state.currentNodeId);
    if (!currentNode) return;

    const config = MODE_CONFIGS[state.mode];

    // 1. Update dual-state vectors (position & epistemic doubt)
    let nextPositions = updatePositionVector(
      state.positions,
      currentNode.vector_impacts,
      magnitude,
      currentNode.tier
    );
    let nextDoubt = updateDoubtVector(
      state.doubt,
      state.positions,
      currentNode.vector_impacts,
      magnitude,
      currentNode.doubt_modifier
    );

    // 2. Evaluate conditional DAG route
    const matchedRoute = findMatchingRoute(currentNode, magnitude);
    const nextVisited = new Set(state.visitedNodeIds);
    nextVisited.add(currentNode.node_id);

    const nextBranchQueue = [...state.branchQueue];
    if (matchedRoute && !nextVisited.has(matchedRoute)) {
      const targetNode = state.dag.nodeMap.get(matchedRoute);
      if (targetNode && targetNode.tier <= config.maxDepth) {
        nextBranchQueue.unshift(matchedRoute);
      }
    }

    const nextResponses: ResponseRecord[] = [
      ...state.responses,
      {
        node_id: currentNode.node_id,
        tier: currentNode.tier,
        magnitude,
        timestamp: Date.now(),
        triggered_route: matchedRoute,
      },
    ];

    // 3. Determine next node
    const { nextNodeId, remainingBranchQueue } = selectNextNodeId(
      state.dag,
      nextVisited,
      nextBranchQueue,
      config.maxDepth,
      config.targetNodes
    );
    const isCompleted = nextNodeId === undefined;

    // 4. Retroactive recalibration pass
    const appliedSet = new Set(state.appliedRuleIds);
    let nextRecalEvents = [...state.recalibrationEvents];

    const shouldRunRecalibration =
      config.recalibrationMode === 'continuous' ||
      (config.recalibrationMode === 'single-tier' && isCompleted);

    if (shouldRunRecalibration) {
      const newlyTriggered = evaluateRecalibrations(
        state.mode,
        RULES,
        nextResponses,
        appliedSet
      );
      for (const ev of newlyTriggered) {
        appliedSet.add(ev.rule_id);
        nextPositions = applyRecalibrationToVector(nextPositions, ev.applied_updates);
        nextDoubt = applyRecalibrationToDoubt(nextDoubt, ev.applied_updates);
        nextRecalEvents.push(ev);
      }
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    set({
      positions: nextPositions,
      doubt: nextDoubt,
      currentNodeId: nextNodeId,
      visitedNodeIds: Array.from(nextVisited),
      branchQueue: remainingBranchQueue,
      responses: nextResponses,
      recalibrationEvents: nextRecalEvents,
      appliedRuleIds: Array.from(appliedSet),
      status: isCompleted ? 'completed' : 'in_progress',
      lastTransitionMs: Math.max(0, t1 - t0),
    });
  },

  resetSession: () => {
    const mode = get().mode;
    set({
      status: 'idle',
      positions: createPositionVector(),
      doubt: createDoubtVector(),
      dag: getInitialDag(mode),
      currentNodeId: undefined,
      visitedNodeIds: [],
      branchQueue: [],
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      lastTransitionMs: 0,
    });
  },
}));
