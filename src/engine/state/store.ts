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
  findMatchingChoice,
  reorderNodesByIds,
  selectNextNodeId,
  shuffleNodesWithinTiers,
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
  computeNormalizedPositionVector,
  createPositionVector,
} from '@/engine/math/vector';

const NODE_DATASETS: Record<TestMode, QuestionNode[]> = {
  bodhi: bodhiNodes as QuestionNode[],
  irminsul: irminsulNodes as QuestionNode[],
  yggdrasil: yggdrasilNodes as QuestionNode[],
};

const RULES = recalibrationRules as RecalibrationRule[];

/** LocalStorage key used to persist in-progress and completed test checkpoints client-side. */
export const CHECKPOINT_STORAGE_KEY = 'openaxes_checkpoint_v1';

interface SerializedCheckpoint {
  version: 1;
  mode: TestMode;
  status: 'idle' | 'in_progress' | 'completed';
  positions: number[];
  doubt: number[];
  currentNodeId?: string;
  visitedNodeIds: string[];
  branchQueue: string[];
  deferredNodeIds?: string[];
  deckOrder?: string[];
  responses: ResponseRecord[];
  recalibrationEvents: RecalibrationEvent[];
  appliedRuleIds: string[];
  conflictOverrides?: Record<string, 'A' | 'neutral' | 'B'>;
  updatedAt: number;
}

interface HistorySnapshot {
  positions: number[];
  doubt: number[];
  currentNodeId: string | undefined;
  visitedNodeIds: string[];
  branchQueue: string[];
  deferredNodeIds: string[];
  responses: ResponseRecord[];
  recalibrationEvents: RecalibrationEvent[];
  appliedRuleIds: string[];
}

function saveCheckpoint(payload: SerializedCheckpoint): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHECKPOINT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing write errors
  }
}

function loadCheckpoint(): SerializedCheckpoint | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CHECKPOINT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedCheckpoint;
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.positions) &&
      Array.isArray(parsed.doubt) &&
      (parsed.mode === 'bodhi' || parsed.mode === 'irminsul' || parsed.mode === 'yggdrasil')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function clearCheckpoint(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CHECKPOINT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Central state container for an OpenAxes evaluation session.
 *
 * OpenAxes models political reasoning as a Directed Acyclic Graph (DAG) rather than
 * a flat Likert survey:
 * 1. `positions` (Float64Array[6]): Signed ideological coordinates P_i in [-100, +100].
 * 2. `doubt` (Float64Array[6]): Epistemic uncertainty D_i in [0, 1] per axis.
 * 3. `branchQueue`: Priority stack of follow-up Tier 2/3 nodes unlocked by the user's premises.
 * 4. `recalibrationEvents`: Retroactive "revision grafts" triggered when a deep answer
 *    contradicts or refines an earlier premise.
 */
export interface OpenAxesState {
  mode: TestMode;
  status: 'idle' | 'in_progress' | 'completed';
  positions: Float64Array;
  doubt: Float64Array;
  dag: DagIndex;
  currentNodeId: string | undefined;
  visitedNodeIds: string[];
  branchQueue: string[];
  deferredNodeIds: string[];
  historyStack: HistorySnapshot[];
  responses: ResponseRecord[];
  recalibrationEvents: RecalibrationEvent[];
  appliedRuleIds: string[];
  conflictOverrides: Record<string, 'A' | 'neutral' | 'B'>;
  lastTransitionMs: number;
  hasHydratedCheckpoint: boolean;

  /** Starts a fresh session for `mode`, shuffling the deck and overwriting any previous checkpoint. */
  startSession: (mode: TestMode) => void;
  /** Extends an active or completed session upward (Bodhi→Irminsul/Yggdrasil, Irminsul→Yggdrasil) without losing answers. */
  extendSession: (targetMode: TestMode) => void;
  /** Reshuffles the active deck ONLY if no answers have been submitted yet. */
  reshuffleIfUnstarted: () => void;
  /** Records a choice, updates dual-state vectors, advances the DAG, and saves a checkpoint. */
  submitChoice: (choiceId: string, subjectiveConfidence?: 1 | 2 | 3) => void;
  /** Sends the current card to the back of the deck to be revisited after all other cards. */
  deferCurrentNode: () => void;
  /** Reverts to the previous card and state before the last answer. */
  undoLastChoice: () => void;
  /** Completes the evaluation early using the responses collected so far (min 12). */
  finishEarly: () => void;
  /** Sets or clears a user override on a modern, historical, or personal conflict dilemma. */
  setConflictOverride: (id: string, side: 'A' | 'neutral' | 'B' | null) => void;
  /** Resets the active session and clears local checkpoint storage. */
  resetSession: () => void;
  /** Restores a previously saved checkpoint from localStorage (client-side only). */
  hydrateCheckpoint: () => boolean;
  /** Loads a completed profile directly from a 6-axis vector (e.g. OpenValues decision tree). */
  loadProfileFromVector: (positions: number[], doubt: number[], mode?: TestMode) => void;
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
  deferredNodeIds: [],
  historyStack: [],
  responses: [],
  recalibrationEvents: [],
  appliedRuleIds: [],
  conflictOverrides: {},
  lastTransitionMs: 0,
  hasHydratedCheckpoint: false,

  startSession: (mode) => {
    const config = MODE_CONFIGS[mode];
    const shuffled = shuffleNodesWithinTiers(NODE_DATASETS[mode]);
    const dag = buildDagIndex(shuffled, config.maxDepth);
    const { nextNodeId } = selectNextNodeId(
      dag,
      new Set<string>(),
      [],
      config.maxDepth,
      config.targetNodes
    );

    const nextPositions = createPositionVector();
    const nextDoubt = createDoubtVector();
    const nextStatus = nextNodeId ? 'in_progress' : 'completed';

    // Starting a new test immediately supersedes any previous test or checkpoint.
    clearCheckpoint();
    saveCheckpoint({
      version: 1,
      mode,
      status: nextStatus,
      positions: Array.from(nextPositions),
      doubt: Array.from(nextDoubt),
      currentNodeId: nextNodeId,
      visitedNodeIds: [],
      branchQueue: [],
      deferredNodeIds: [],
      deckOrder: dag.baseQueue,
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      conflictOverrides: {},
      updatedAt: Date.now(),
    });

    set({
      mode,
      status: nextStatus,
      positions: nextPositions,
      doubt: nextDoubt,
      dag,
      currentNodeId: nextNodeId,
      visitedNodeIds: [],
      branchQueue: [],
      deferredNodeIds: [],
      historyStack: [],
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      conflictOverrides: {},
      lastTransitionMs: 0,
      hasHydratedCheckpoint: true,
    });
  },

  reshuffleIfUnstarted: () => {
    const state = get();
    if (state.status !== 'in_progress' || state.responses.length > 0) return;
    get().startSession(state.mode);
  },

  extendSession: (targetMode) => {
    const state = get();
    const currentTarget = MODE_CONFIGS[state.mode].targetNodes;
    const nextConfig = MODE_CONFIGS[targetMode];
    if (nextConfig.targetNodes <= currentTarget) return;

    const shuffled = shuffleNodesWithinTiers(NODE_DATASETS[targetMode]);
    const dag = buildDagIndex(shuffled, nextConfig.maxDepth);
    const visitedSet = new Set(state.visitedNodeIds);
    const deferredSet = new Set(state.deferredNodeIds);

    const { nextNodeId, remainingBranchQueue } = selectNextNodeId(
      dag,
      visitedSet,
      state.branchQueue,
      nextConfig.maxDepth,
      nextConfig.targetNodes,
      deferredSet
    );
    const nextStatus = nextNodeId ? 'in_progress' : 'completed';

    saveCheckpoint({
      version: 1,
      mode: targetMode,
      status: nextStatus,
      positions: Array.from(state.positions),
      doubt: Array.from(state.doubt),
      currentNodeId: nextNodeId,
      visitedNodeIds: state.visitedNodeIds,
      branchQueue: remainingBranchQueue,
      deferredNodeIds: state.deferredNodeIds,
      deckOrder: dag.baseQueue,
      responses: state.responses,
      recalibrationEvents: state.recalibrationEvents,
      appliedRuleIds: state.appliedRuleIds,
      conflictOverrides: state.conflictOverrides,
      updatedAt: Date.now(),
    });

    set({
      mode: targetMode,
      status: nextStatus,
      dag,
      currentNodeId: nextNodeId,
      branchQueue: remainingBranchQueue,
      hasHydratedCheckpoint: true,
    });
  },

  submitChoice: (choiceId, subjectiveConfidence) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const state = get();
    if (state.status !== 'in_progress' || !state.currentNodeId) return;

    const currentNode = state.dag.nodeMap.get(state.currentNodeId);
    if (!currentNode) return;

    const choice = findMatchingChoice(currentNode, choiceId);
    if (!choice) return;

    const config = MODE_CONFIGS[state.mode];

    // Save snapshot so user can step back / undo effortlessly.
    const snapshot: HistorySnapshot = {
      positions: Array.from(state.positions),
      doubt: Array.from(state.doubt),
      currentNodeId: state.currentNodeId,
      visitedNodeIds: [...state.visitedNodeIds],
      branchQueue: [...state.branchQueue],
      deferredNodeIds: [...state.deferredNodeIds],
      responses: [...state.responses],
      recalibrationEvents: [...state.recalibrationEvents],
      appliedRuleIds: [...state.appliedRuleIds],
    };

    // 1. Update epistemic doubt using the prior position snapshot
    let nextDoubt = updateDoubtVector(
      state.doubt,
      state.positions,
      choice.vector_impacts,
      choice.doubt_modifier ?? 1.0
    );

    // 2. Branch to the premise's target node if present
    const nextVisited = new Set(state.visitedNodeIds);
    nextVisited.add(currentNode.node_id);

    // Remove the answered card from deferred queue if it was being revisited.
    const nextDeferred = state.deferredNodeIds.filter((id) => id !== currentNode.node_id);
    const deferredSet = new Set(nextDeferred);

    const nextBranchQueue = [...state.branchQueue];
    if (choice.next_node_id && !nextVisited.has(choice.next_node_id)) {
      const targetNode = state.dag.nodeMap.get(choice.next_node_id);
      if (targetNode && targetNode.tier <= config.maxDepth) {
        nextBranchQueue.unshift(choice.next_node_id);
      }
    }

    const nextResponses: ResponseRecord[] = [
      ...state.responses,
      {
        node_id: currentNode.node_id,
        tier: currentNode.tier,
        category: currentNode.category,
        choice_id: choice.choice_id,
        choice_label: choice.label,
        timestamp: Date.now(),
        triggered_route: choice.next_node_id,
        ...(subjectiveConfidence ? { subjective_confidence: subjectiveConfidence } : {}),
      },
    ];

    // 3. Determine next non-deferred node; once exhausted, pop deferred cards FIFO
    let { nextNodeId, remainingBranchQueue } = selectNextNodeId(
      state.dag,
      nextVisited,
      nextBranchQueue,
      config.maxDepth,
      config.targetNodes,
      deferredSet
    );
    if (
      nextNodeId === undefined &&
      nextVisited.size < config.targetNodes &&
      nextDeferred.length > 0
    ) {
      nextNodeId = nextDeferred.shift();
    }
    const isCompleted = nextNodeId === undefined;

    // 4. Retroactive recalibration pass (active in all 3 modes)
    const appliedSet = new Set(state.appliedRuleIds);
    const nextRecalEvents = [...state.recalibrationEvents];

    const shouldRunRecalibration =
      config.recalibrationMode === 'continuous' ||
      config.recalibrationMode === 'axiomatic' ||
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
        nextDoubt = applyRecalibrationToDoubt(nextDoubt, ev.applied_updates);
        nextRecalEvents.push(ev);
      }
    }

    // Recompute normalized 6-axis position vector across all responses + grafts
    const nextPositions = computeNormalizedPositionVector(
      nextResponses,
      state.dag.nodeMap,
      nextRecalEvents
    );

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const nextVisitedArr = Array.from(nextVisited);
    const nextAppliedArr = Array.from(appliedSet);
    const nextStatus = isCompleted ? 'completed' : 'in_progress';

    saveCheckpoint({
      version: 1,
      mode: state.mode,
      status: nextStatus,
      positions: Array.from(nextPositions),
      doubt: Array.from(nextDoubt),
      currentNodeId: nextNodeId,
      visitedNodeIds: nextVisitedArr,
      branchQueue: remainingBranchQueue,
      deferredNodeIds: nextDeferred,
      deckOrder: state.dag.baseQueue,
      responses: nextResponses,
      recalibrationEvents: nextRecalEvents,
      appliedRuleIds: nextAppliedArr,
      conflictOverrides: state.conflictOverrides,
      updatedAt: Date.now(),
    });

    set({
      positions: nextPositions,
      doubt: nextDoubt,
      currentNodeId: nextNodeId,
      visitedNodeIds: nextVisitedArr,
      branchQueue: remainingBranchQueue,
      deferredNodeIds: nextDeferred,
      historyStack: [...state.historyStack, snapshot],
      responses: nextResponses,
      recalibrationEvents: nextRecalEvents,
      appliedRuleIds: nextAppliedArr,
      status: nextStatus,
      lastTransitionMs: Math.max(0, t1 - t0),
    });
  },

  deferCurrentNode: () => {
    const state = get();
    if (state.status !== 'in_progress' || !state.currentNodeId) return;

    const config = MODE_CONFIGS[state.mode];
    const currentId = state.currentNodeId;
    const visitedSet = new Set(state.visitedNodeIds);

    // Move current card to the back of the deferred deck (deduplicated).
    const nextDeferred = [
      ...state.deferredNodeIds.filter((id) => id !== currentId),
      currentId,
    ];
    const deferredSet = new Set(nextDeferred);

    let { nextNodeId, remainingBranchQueue } = selectNextNodeId(
      state.dag,
      visitedSet,
      state.branchQueue,
      config.maxDepth,
      config.targetNodes,
      deferredSet
    );

    if (nextNodeId === undefined) {
      // Only deferred cards remain: cycle FIFO so the oldest deferred card comes forward.
      nextNodeId = nextDeferred.shift();
      // If only 1 card remains total, keep it in place cleanly without adding it back.
      if (nextNodeId === currentId && nextDeferred.length === 0) {
        return;
      }
    }

    saveCheckpoint({
      version: 1,
      mode: state.mode,
      status: state.status,
      positions: Array.from(state.positions),
      doubt: Array.from(state.doubt),
      currentNodeId: nextNodeId,
      visitedNodeIds: state.visitedNodeIds,
      branchQueue: remainingBranchQueue,
      deferredNodeIds: nextDeferred,
      deckOrder: state.dag.baseQueue,
      responses: state.responses,
      recalibrationEvents: state.recalibrationEvents,
      appliedRuleIds: state.appliedRuleIds,
      conflictOverrides: state.conflictOverrides,
      updatedAt: Date.now(),
    });

    set({
      currentNodeId: nextNodeId,
      branchQueue: remainingBranchQueue,
      deferredNodeIds: nextDeferred,
    });
  },

  undoLastChoice: () => {
    const state = get();
    if (state.historyStack.length === 0) return;

    const nextHistory = [...state.historyStack];
    const prev = nextHistory.pop()!;

    saveCheckpoint({
      version: 1,
      mode: state.mode,
      status: 'in_progress',
      positions: prev.positions,
      doubt: prev.doubt,
      currentNodeId: prev.currentNodeId,
      visitedNodeIds: prev.visitedNodeIds,
      branchQueue: prev.branchQueue,
      deferredNodeIds: prev.deferredNodeIds,
      deckOrder: state.dag.baseQueue,
      responses: prev.responses,
      recalibrationEvents: prev.recalibrationEvents,
      appliedRuleIds: prev.appliedRuleIds,
      conflictOverrides: state.conflictOverrides,
      updatedAt: Date.now(),
    });

    set({
      status: 'in_progress',
      positions: new Float64Array(prev.positions),
      doubt: new Float64Array(prev.doubt),
      currentNodeId: prev.currentNodeId,
      visitedNodeIds: prev.visitedNodeIds,
      branchQueue: prev.branchQueue,
      deferredNodeIds: prev.deferredNodeIds,
      historyStack: nextHistory,
      responses: prev.responses,
      recalibrationEvents: prev.recalibrationEvents,
      appliedRuleIds: prev.appliedRuleIds,
    });
  },

  finishEarly: () => {
    const state = get();
    if (state.status !== 'in_progress' || state.responses.length < 12) return;

    saveCheckpoint({
      version: 1,
      mode: state.mode,
      status: 'completed',
      positions: Array.from(state.positions),
      doubt: Array.from(state.doubt),
      currentNodeId: undefined,
      visitedNodeIds: state.visitedNodeIds,
      branchQueue: [],
      deferredNodeIds: [],
      responses: state.responses,
      recalibrationEvents: state.recalibrationEvents,
      appliedRuleIds: state.appliedRuleIds,
      conflictOverrides: state.conflictOverrides,
      updatedAt: Date.now(),
    });

    set({
      status: 'completed',
      currentNodeId: undefined,
      branchQueue: [],
      deferredNodeIds: [],
    });
  },

  resetSession: () => {
    const mode = get().mode;
    clearCheckpoint();
    set({
      status: 'idle',
      positions: createPositionVector(),
      doubt: createDoubtVector(),
      dag: getInitialDag(mode),
      currentNodeId: undefined,
      visitedNodeIds: [],
      branchQueue: [],
      deferredNodeIds: [],
      historyStack: [],
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      conflictOverrides: {},
      lastTransitionMs: 0,
      hasHydratedCheckpoint: true,
    });
  },

  setConflictOverride: (id, side) => {
    const state = get();
    const nextOverrides = { ...state.conflictOverrides };
    if (side === null) {
      delete nextOverrides[id];
    } else {
      nextOverrides[id] = side;
    }
    set({ conflictOverrides: nextOverrides });
    if (state.status !== 'idle') {
      saveCheckpoint({
        version: 1,
        mode: state.mode,
        status: state.status,
        positions: Array.from(state.positions),
        doubt: Array.from(state.doubt),
        currentNodeId: state.currentNodeId,
        visitedNodeIds: state.visitedNodeIds,
        branchQueue: state.branchQueue,
        deferredNodeIds: state.deferredNodeIds,
        responses: state.responses,
        recalibrationEvents: state.recalibrationEvents,
        appliedRuleIds: state.appliedRuleIds,
        conflictOverrides: nextOverrides,
        updatedAt: Date.now(),
      });
    }
  },

  hydrateCheckpoint: () => {
    const state = get();
    // If a live session is already active in memory, don't overwrite it.
    if (state.status !== 'idle' && state.responses.length > 0) {
      if (!state.hasHydratedCheckpoint) set({ hasHydratedCheckpoint: true });
      return true;
    }

    const saved = loadCheckpoint();
    if (!saved) {
      set({ hasHydratedCheckpoint: true });
      return false;
    }

    // If the user hasn't answered any question yet, deal a fresh shuffled deck.
    if (saved.status === 'in_progress' && saved.responses.length === 0) {
      get().startSession(saved.mode);
      return true;
    }

    const orderedNodes =
      saved.deckOrder && saved.deckOrder.length > 0
        ? reorderNodesByIds(NODE_DATASETS[saved.mode], saved.deckOrder)
        : NODE_DATASETS[saved.mode];
    const dag = buildDagIndex(orderedNodes, MODE_CONFIGS[saved.mode].maxDepth);
    set({
      mode: saved.mode,
      status: saved.status,
      positions: new Float64Array(saved.positions),
      doubt: new Float64Array(saved.doubt),
      dag,
      currentNodeId: saved.currentNodeId,
      visitedNodeIds: saved.visitedNodeIds,
      branchQueue: saved.branchQueue,
      deferredNodeIds: saved.deferredNodeIds ?? [],
      historyStack: [],
      responses: saved.responses,
      recalibrationEvents: saved.recalibrationEvents,
      appliedRuleIds: saved.appliedRuleIds,
      conflictOverrides: saved.conflictOverrides ?? {},
      lastTransitionMs: 0,
      hasHydratedCheckpoint: true,
    });
    return true;
  },

  loadProfileFromVector: (positions, doubt, mode = 'bodhi') => {
    const posArr = new Float64Array(6);
    const doubtArr = new Float64Array(6);
    for (let i = 0; i < 6; i++) {
      posArr[i] = positions[i] ?? 0;
      doubtArr[i] = doubt[i] ?? 35;
    }

    const dag = getInitialDag(mode);
    clearCheckpoint();
    saveCheckpoint({
      version: 1,
      mode,
      status: 'completed',
      positions: Array.from(posArr),
      doubt: Array.from(doubtArr),
      currentNodeId: undefined,
      visitedNodeIds: [],
      branchQueue: [],
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      updatedAt: Date.now(),
    });

    set({
      mode,
      status: 'completed',
      positions: posArr,
      doubt: doubtArr,
      dag,
      currentNodeId: undefined,
      visitedNodeIds: [],
      branchQueue: [],
      responses: [],
      recalibrationEvents: [],
      appliedRuleIds: [],
      lastTransitionMs: 0,
      hasHydratedCheckpoint: true,
    });
  },
}));
