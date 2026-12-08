import {
  CORE_AXES_ORDER,
  type QuestionNode,
  type RecalibrationEvent,
  type ResponseRecord,
} from '@/engine/dag/types';
import { computeAggregateMeanDoubt } from '@/engine/math/doubt';
import { AXIS_INDEX_MAP } from '@/engine/math/vector';

export type EpistemicNodeStatus = 'confirmed' | 'revised' | 'open-doubt';

export interface EpistemicPoint {
  x: number;
  y: number;
}

export interface EpistemicTreeNode {
  id: string;
  tier: 1 | 2 | 3;
  category: string;
  x: number;
  y: number;
  doubt: number;
  status: EpistemicNodeStatus;
  shortLabel?: string;
  dilemma: string;
  choiceLabel: string;
  graftNote?: string;
  parent?: EpistemicPoint;
  ghostFrom?: EpistemicPoint;
  ghostX?: number;
}

export interface EpistemicTreeData {
  coherence: number;
  isSample: boolean;
  roots: EpistemicTreeNode[];
  nodes: EpistemicTreeNode[];
}

const SAMPLE_RESPONSES: ResponseRecord[] = [
  {
    node_id: 'SAMPLE_R1',
    tier: 1,
    category: 'Sovereignty',
    choice_id: 'C1',
    choice_label: 'Polycentric federation over centralized monopoly',
    timestamp: 1,
  },
  {
    node_id: 'SAMPLE_R2',
    tier: 1,
    category: 'Economy',
    choice_id: 'C2',
    choice_label: 'Distributed commons and cooperative ownership',
    timestamp: 2,
  },
  {
    node_id: 'SAMPLE_R3',
    tier: 1,
    category: 'Justice',
    choice_id: 'C3',
    choice_label: 'Restorative mediation over retributive sentencing',
    timestamp: 3,
  },
  {
    node_id: 'SAMPLE_B1',
    tier: 2,
    category: 'Sovereignty',
    choice_id: 'C4',
    choice_label: 'Municipal assemblies hold veto over federal mandates',
    timestamp: 4,
  },
  {
    node_id: 'SAMPLE_B2',
    tier: 2,
    category: 'Economy',
    choice_id: 'C5',
    choice_label: 'Public credit unions fund local ecological transition',
    timestamp: 5,
  },
  {
    node_id: 'SAMPLE_B3',
    tier: 2,
    category: 'Ecology',
    choice_id: 'C6',
    choice_label: 'Bioregional stewardship bounds industrial extraction',
    timestamp: 6,
  },
  {
    node_id: 'SAMPLE_B4',
    tier: 2,
    category: 'Progress',
    choice_id: 'C7',
    choice_label: 'Open-source infrastructure audited by civic peers',
    timestamp: 7,
  },
  {
    node_id: 'SAMPLE_C1',
    tier: 3,
    category: 'Culture',
    choice_id: 'C8',
    choice_label: 'Pluralist civic norms without state-enforced orthodoxy',
    timestamp: 8,
  },
  {
    node_id: 'SAMPLE_C2',
    tier: 3,
    category: 'Ecology',
    choice_id: 'C9',
    choice_label: 'Steady-state resource caps with local dividend',
    timestamp: 9,
  },
  {
    node_id: 'SAMPLE_C3',
    tier: 3,
    category: 'Justice',
    choice_id: 'C10',
    choice_label: 'Community accountability boards replace detention',
    timestamp: 10,
  },
];

const SAMPLE_RECALIBRATIONS: RecalibrationEvent[] = [
  {
    rule_id: 'SAMPLE_GRAFT_1',
    description:
      'Retroactive recalibration: municipal veto premise conflicts with uniform ecological caps; branch grafted toward polycentric coordination.',
    triggered_by_node: 'SAMPLE_B3',
    triggered_by_choice: 'Bioregional stewardship bounds industrial extraction',
    applied_updates: [],
  },
];

function getAxisDoubt(doubt: Float64Array, category: string): number {
  const idx = AXIS_INDEX_MAP[category as (typeof CORE_AXES_ORDER)[number]];
  if (idx === undefined) return 28;
  return doubt[idx] ?? 28;
}

function resolveStatus(
  isGraft: boolean,
  nodeDoubt: number
): EpistemicNodeStatus {
  if (isGraft) return 'revised';
  if (nodeDoubt > 45) return 'open-doubt';
  return 'confirmed';
}

export function buildEpistemicTreeData(
  responses: readonly ResponseRecord[],
  recalibrationEvents: readonly RecalibrationEvent[],
  doubt: Float64Array,
  nodeMap?: ReadonlyMap<string, QuestionNode>
): EpistemicTreeData {
  const isSample = responses.length === 0;
  const activeResponses = isSample ? SAMPLE_RESPONSES : responses;
  const activeEvents = isSample ? SAMPLE_RECALIBRATIONS : recalibrationEvents;

  const meanDoubt = isSample ? 22 : computeAggregateMeanDoubt(doubt);
  const coherence = Math.max(0, Math.min(100, 100 - meanDoubt));

  const graftByNode = new Map<string, RecalibrationEvent>();
  for (const ev of activeEvents) {
    graftByNode.set(ev.triggered_by_node, ev);
  }

  const rootResponses = activeResponses.filter((r) => r.tier === 1).slice(0, 8);
  const branchResponses = activeResponses.filter((r) => r.tier === 2).slice(0, 14);
  const canopyResponses = activeResponses.filter((r) => r.tier === 3).slice(0, 14);

  const trunkBase: EpistemicPoint = { x: 380, y: 345 };
  const trunkTop: EpistemicPoint = { x: 380, y: 270 };

  const roots: EpistemicTreeNode[] = rootResponses.map((r, i) => {
    const spread = (i - (rootResponses.length - 1) / 2) * 75;
    const endX = trunkBase.x + spread;
    const endY = 415 + (i % 2) * 14;
    const nodeDoubt = isSample ? 16 + (i % 3) * 6 : getAxisDoubt(doubt, r.category);
    const graft = graftByNode.get(r.node_id);
    const qNode = nodeMap?.get(r.node_id);

    return {
      id: r.node_id,
      tier: 1,
      category: r.category,
      x: endX,
      y: endY,
      doubt: nodeDoubt,
      status: resolveStatus(Boolean(graft), nodeDoubt),
      shortLabel: r.category,
      dilemma:
        qNode?.prompt ??
        `Foundational ${r.category} axiom: ${r.choice_label}`,
      choiceLabel: r.choice_label,
      graftNote: graft?.description,
    };
  });

  // If a session somehow has no tier-1 responses yet, synthesize 3 subtle root anchors
  if (roots.length === 0) {
    ['Sovereignty', 'Economy', 'Justice'].forEach((cat, i) => {
      const spread = (i - 1) * 75;
      roots.push({
        id: `ROOT_ANCHOR_${i}`,
        tier: 1,
        category: cat,
        x: trunkBase.x + spread,
        y: 415 + (i % 2) * 14,
        doubt: getAxisDoubt(doubt, cat),
        status: 'confirmed',
        shortLabel: cat,
        dilemma: `Foundational ${cat} axiom`,
        choiceLabel: 'Implicit baseline',
      });
    });
  }

  const nodes: EpistemicTreeNode[] = [];

  // Tier 2: Thematic Branches
  const branchSpread = Math.min(430, Math.max(180, branchResponses.length * 72));
  const branchNodes: EpistemicTreeNode[] = branchResponses.map((r, i) => {
    const ratio =
      branchResponses.length === 1 ? 0.5 : i / (branchResponses.length - 1);
    const x = 380 - branchSpread / 2 + ratio * branchSpread;
    const archOffset = Math.abs(ratio - 0.5) * 28;
    const y = (canopyResponses.length > 0 ? 185 : 145) + archOffset;

    const graft = graftByNode.get(r.node_id);
    const isGraft = Boolean(graft);
    const nodeDoubt = isSample
      ? r.node_id === 'SAMPLE_B4'
        ? 52
        : 20 + (i % 3) * 8
      : getAxisDoubt(doubt, r.category);
    const qNode = nodeMap?.get(r.node_id);

    const ghostOffset = x >= 380 ? -58 : 58;

    return {
      id: r.node_id,
      tier: 2,
      category: r.category,
      x,
      y,
      doubt: nodeDoubt,
      status: resolveStatus(isGraft, nodeDoubt),
      shortLabel: r.category,
      dilemma:
        qNode?.prompt ??
        `Thematic ${r.category} dilemma (${r.node_id})`,
      choiceLabel: r.choice_label,
      graftNote: graft?.description,
      parent: trunkTop,
      ghostFrom: isGraft ? trunkTop : undefined,
      ghostX: isGraft ? x + ghostOffset : undefined,
    };
  });

  nodes.push(...branchNodes);

  // Tier 3: Canopy Edge Cases
  const canopySpread = Math.min(460, Math.max(200, canopyResponses.length * 68));
  const canopyNodes: EpistemicTreeNode[] = canopyResponses.map((r, i) => {
    const ratio =
      canopyResponses.length === 1 ? 0.5 : i / (canopyResponses.length - 1);
    const x = 380 - canopySpread / 2 + ratio * canopySpread;
    const archOffset = Math.abs(ratio - 0.5) * 34;
    const y = 86 + archOffset;

    const parentBranch =
      branchNodes.length > 0
        ? branchNodes[i % branchNodes.length]
        : undefined;
    const parentPoint: EpistemicPoint = parentBranch
      ? { x: parentBranch.x, y: parentBranch.y }
      : trunkTop;

    const graft = graftByNode.get(r.node_id);
    const isGraft = Boolean(graft);
    const nodeDoubt = isSample
      ? r.node_id === 'SAMPLE_C2'
        ? 54
        : 18 + (i % 4) * 7
      : getAxisDoubt(doubt, r.category);
    const qNode = nodeMap?.get(r.node_id);
    const ghostOffset = x >= parentPoint.x ? -48 : 48;

    return {
      id: r.node_id,
      tier: 3,
      category: r.category,
      x,
      y,
      doubt: nodeDoubt,
      status: resolveStatus(isGraft, nodeDoubt),
      shortLabel: r.category,
      dilemma:
        qNode?.prompt ??
        `Canopy ${r.category} edge case (${r.node_id})`,
      choiceLabel: r.choice_label,
      graftNote: graft?.description,
      parent: parentPoint,
      ghostFrom: isGraft ? parentPoint : undefined,
      ghostX: isGraft ? x + ghostOffset : undefined,
    };
  });

  nodes.push(...canopyNodes);

  return {
    coherence,
    isSample,
    roots,
    nodes,
  };
}

export function renderEpistemicTree(
  svgEl: SVGSVGElement,
  treeData: EpistemicTreeData,
  onNodeSelect?: (node: EpistemicTreeNode) => void,
  selectedNodeId?: string | null
): void {
  const NS = 'http://www.w3.org/2000/svg';
  svgEl.setAttribute('viewBox', '0 0 720 460');
  svgEl.innerHTML = '';

  const el = (tag: string, attrs: Record<string, string | number> = {}) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  };

  // 1. Chioma di sfondo
  svgEl.appendChild(
    el('ellipse', {
      cx: 380,
      cy: 175,
      rx: 255,
      ry: 135,
      fill: 'rgba(38, 52, 46, 0.06)',
      stroke: 'rgba(38, 52, 46, 0.16)',
    })
  );

  // 2. Radici
  const base = { x: 380, y: 345 };
  treeData.roots.forEach((r, i) => {
    const spread = (i - (treeData.roots.length - 1) / 2) * 75;
    const endX = base.x + spread;
    const endY = 415 + (i % 2) * 14;
    svgEl.appendChild(
      el('path', {
        d: `M ${base.x} ${base.y} C ${base.x + spread * 0.3} 375, ${endX} 385, ${endX} ${endY}`,
        fill: 'none',
        stroke: '#4a5852',
        'stroke-width': Math.max(1.5, (100 - r.doubt) / 22),
        opacity: '0.75',
      })
    );

    // Interactive root anchor node
    const rg = el('g', { style: 'cursor:pointer' });
    const isSelected = selectedNodeId === r.id;
    rg.appendChild(
      el('circle', {
        cx: endX,
        cy: endY,
        r: isSelected ? 6.5 : 4.5,
        fill: '#4a5852',
        stroke: isSelected ? '#ffffff' : '#f3f3ef',
        'stroke-width': isSelected ? 2 : 1.5,
      })
    );
    if (r.shortLabel) {
      const rtxt = el('text', {
        x: endX,
        y: endY + 15,
        'text-anchor': 'middle',
        fill: '#5c6661',
        'font-size': '9.5',
      });
      rtxt.textContent = r.shortLabel;
      rg.appendChild(rtxt);
    }
    rg.addEventListener('click', () => onNodeSelect?.(r));
    svgEl.appendChild(rg);
  });

  // 3. Tronco
  svgEl.appendChild(
    el('path', {
      d: 'M 380 345 L 380 270',
      stroke: '#26342e',
      'stroke-width': Math.max(4, treeData.coherence / 11),
      'stroke-linecap': 'round',
    })
  );

  // 4. Rami, innesti e nodi
  treeData.nodes.forEach((n) => {
    if (n.ghostFrom && typeof n.ghostX === 'number') {
      svgEl.appendChild(
        el('path', {
          d: `M ${n.ghostFrom.x} ${n.ghostFrom.y} Q ${(n.ghostFrom.x + n.ghostX) / 2} ${n.y + 20}, ${n.ghostX} ${n.y}`,
          fill: 'none',
          stroke: '#9aa39e',
          'stroke-width': '1.5',
          'stroke-dasharray': '4 4',
        })
      );
    }
    if (n.parent) {
      const isGraft = n.status === 'revised';
      svgEl.appendChild(
        el('path', {
          d: `M ${n.parent.x} ${n.parent.y} C ${n.parent.x} ${(n.parent.y + n.y) / 2}, ${n.x} ${(n.parent.y + n.y) / 2}, ${n.x} ${n.y}`,
          fill: 'none',
          stroke: isGraft ? '#b85d3b' : '#26342e',
          'stroke-width': isGraft ? '2.2' : '2',
        })
      );
    }

    const g = el('g', { style: 'cursor:pointer' });
    const color =
      n.status === 'revised'
        ? '#b85d3b'
        : n.doubt > 45
        ? '#d69e36'
        : '#26342e';
    const isSelected = selectedNodeId === n.id;

    if (n.doubt > 35) {
      g.appendChild(
        el('circle', {
          cx: n.x,
          cy: n.y,
          r: 8 + n.doubt / 12,
          fill: color,
          opacity: '0.18',
        })
      );
    }
    g.appendChild(
      el('circle', {
        cx: n.x,
        cy: n.y,
        r: isSelected ? '7.5' : '5.5',
        fill: color,
        stroke: isSelected ? '#ffffff' : '#f3f3ef',
        'stroke-width': isSelected ? '2.2' : '1.5',
      })
    );

    if (n.shortLabel) {
      const txt = el('text', {
        x: n.x,
        y: n.y - 11,
        'text-anchor': 'middle',
        fill: '#3a423e',
        'font-size': '10',
      });
      txt.textContent = n.shortLabel;
      g.appendChild(txt);
    }
    g.addEventListener('click', () => onNodeSelect?.(n));
    svgEl.appendChild(g);
  });
}
