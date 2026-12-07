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

describe('Retroactive Recalibration Engine', () => {
  const rules = recalibrations as RecalibrationRule[];

  it('disables recalibration in Bodhi mode', () => {
    const responses: ResponseRecord[] = [
      { node_id: 'PROP_ENF_088', tier: 3, magnitude: 0.9, timestamp: Date.now() },
    ];
    const events = evaluateRecalibrations('bodhi', rules, responses, new Set());
    expect(events).toHaveLength(0);
  });

  it('triggers RECAL_PROP_SOV_01 when PROP_ENF_088 is answered in [70, 100]', () => {
    const responses: ResponseRecord[] = [
      { node_id: 'PROP_ENF_088', tier: 3, magnitude: 0.85, timestamp: Date.now() },
    ];
    const events = evaluateRecalibrations('yggdrasil', rules, responses, new Set());
    expect(events.some((e) => e.rule_id === 'RECAL_PROP_SOV_01')).toBe(true);

    const rule = events.find((e) => e.rule_id === 'RECAL_PROP_SOV_01')!;
    let pos = createPositionVector();
    pos[AXIS_INDEX_MAP['Sovereignty']] = 70;
    pos[AXIS_INDEX_MAP['Resource Allocation']] = 80;

    let doubt = createDoubtVector();
    doubt[AXIS_INDEX_MAP['Sovereignty']] = 40;
    doubt[AXIS_INDEX_MAP['Resource Allocation']] = 40;

    pos = applyRecalibrationToVector(pos, rule.applied_updates);
    doubt = applyRecalibrationToDoubt(doubt, rule.applied_updates);

    expect(pos[AXIS_INDEX_MAP['Sovereignty']]).toBe(35);
    expect(pos[AXIS_INDEX_MAP['Resource Allocation']]).toBe(65);
    expect(doubt[AXIS_INDEX_MAP['Sovereignty']]).toBe(55);
    expect(doubt[AXIS_INDEX_MAP['Resource Allocation']]).toBe(45);
  });

  it('does not re-trigger already applied rules', () => {
    const responses: ResponseRecord[] = [
      { node_id: 'PROP_ENF_088', tier: 3, magnitude: 0.85, timestamp: Date.now() },
    ];
    const events = evaluateRecalibrations(
      'yggdrasil',
      rules,
      responses,
      new Set(['RECAL_PROP_SOV_01'])
    );
    expect(events).toHaveLength(0);
  });
});
