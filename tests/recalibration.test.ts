import { describe, expect, it } from 'vitest';
import recalibrations from '@/data/rules/recalibrations.json';
import { evaluateRecalibrations } from '@/engine/dag/traversal';
import type { RecalibrationRule, ResponseRecord } from '@/engine/dag/types';
import { applyRecalibrationToDoubt, createDoubtVector } from '@/engine/math/doubt';
import {
  AXIS_INDEX_MAP,
  applyRecalibrationToVector,
  createPositionVector,
} from '@/engine/math/vector';

describe('Retroactive Recalibration & Graft Engine', () => {
  const rules = recalibrations as RecalibrationRule[];

  it('activates recalibration even in Bodhi mode', () => {
    const responses: ResponseRecord[] = [
      {
        node_id: 'ECO_PROP_014',
        tier: 2,
        category: 'Economy',
        choice_id: 'A',
        choice_label: 'State police & emergency injunctions',
        timestamp: Date.now(),
      },
    ];
    const events = evaluateRecalibrations('bodhi', rules, responses, new Set());
    expect(events.some((e) => e.rule_id === 'GRAFT_PROP_SOV_01')).toBe(true);
  });

  it('applies GRAFT_PROP_SOV_01 shifts and uncertainty penalties', () => {
    const responses: ResponseRecord[] = [
      {
        node_id: 'ECO_PROP_014',
        tier: 2,
        category: 'Economy',
        choice_id: 'A',
        choice_label: 'State police & emergency injunctions',
        timestamp: Date.now(),
      },
    ];
    const events = evaluateRecalibrations('yggdrasil', rules, responses, new Set());
    const rule = events.find((e) => e.rule_id === 'GRAFT_PROP_SOV_01')!;

    let pos = createPositionVector();
    pos[AXIS_INDEX_MAP['Sovereignty']] = 70;
    pos[AXIS_INDEX_MAP['Economy']] = 80;

    let doubt = createDoubtVector();
    doubt[AXIS_INDEX_MAP['Sovereignty']] = 40;
    doubt[AXIS_INDEX_MAP['Economy']] = 40;

    pos = applyRecalibrationToVector(pos, rule.applied_updates);
    doubt = applyRecalibrationToDoubt(doubt, rule.applied_updates);

    expect(pos[AXIS_INDEX_MAP['Sovereignty']]).toBe(35);
    expect(pos[AXIS_INDEX_MAP['Economy']]).toBe(65);
    expect(doubt[AXIS_INDEX_MAP['Sovereignty']]).toBe(55);
    expect(doubt[AXIS_INDEX_MAP['Economy']]).toBe(45);
  });

  it('does not re-trigger already applied graft rules', () => {
    const responses: ResponseRecord[] = [
      {
        node_id: 'ECO_PROP_014',
        tier: 2,
        category: 'Economy',
        choice_id: 'A',
        choice_label: 'State police & emergency injunctions',
        timestamp: Date.now(),
      },
    ];
    const events = evaluateRecalibrations(
      'yggdrasil',
      rules,
      responses,
      new Set(['GRAFT_PROP_SOV_01'])
    );
    expect(events).toHaveLength(0);
  });
});
