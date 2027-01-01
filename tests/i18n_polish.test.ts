import { describe, expect, it } from 'vitest';
import yggdrasilNodes from '@/data/nodes/yggdrasil.json';
import { CORE_AXES_ORDER, type QuestionNode } from '@/engine/dag/types';
import nodesPl from '@/i18n/nodes_pl.json';
import { AXIS_PL, MODE_PL, RECAL_IT, RECAL_PL, UI_COPY } from '@/i18n/translations';
import { LOCALE_ORDER, useLocaleStore } from '@/i18n/useLocale';

const RAW_NODES = yggdrasilNodes as QuestionNode[];
const PL_NODES = nodesPl as Record<
  string,
  {
    prompt: string;
    epistemic_context: string;
    choices: Record<string, { label: string; reasoning: string }>;
  }
>;

describe('Polish (pl) localization completeness', () => {
  it('cycles locale order cleanly: en -> it -> pl -> en', () => {
    expect(LOCALE_ORDER).toEqual(['en', 'it', 'pl']);
    const store = useLocaleStore.getState();
    store.setLocale('en');
    store.toggleLocale();
    expect(useLocaleStore.getState().locale).toBe('it');
    store.toggleLocale();
    expect(useLocaleStore.getState().locale).toBe('pl');
    store.toggleLocale();
    expect(useLocaleStore.getState().locale).toBe('en');
  });

  it('provides full UI_COPY.pl, AXIS_PL, MODE_PL, and RECAL_PL dictionaries', () => {
    expect(Object.keys(UI_COPY.pl).sort()).toEqual(Object.keys(UI_COPY.en).sort());

    for (const axis of CORE_AXES_ORDER) {
      expect(AXIS_PL[axis].name.trim().length).toBeGreaterThan(0);
      expect(AXIS_PL[axis].positive_pole.trim().length).toBeGreaterThan(0);
      expect(AXIS_PL[axis].negative_pole.trim().length).toBeGreaterThan(0);
      expect(AXIS_PL[axis].description.trim().length).toBeGreaterThan(0);
    }

    for (const mode of ['bodhi', 'irminsul', 'yggdrasil'] as const) {
      expect(MODE_PL[mode].description.trim().length).toBeGreaterThan(0);
      expect(MODE_PL[mode].epistemicTarget.trim().length).toBeGreaterThan(0);
    }

    expect(Object.keys(RECAL_PL).sort()).toEqual(Object.keys(RECAL_IT).sort());
    for (const text of Object.values(RECAL_PL)) {
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });

  it('translates all 135 main OpenAxes quiz nodes and choices into Polish', () => {
    expect(Object.keys(PL_NODES).length).toBe(RAW_NODES.length);
    for (const node of RAW_NODES) {
      const tr = PL_NODES[node.node_id];
      expect(tr, `Missing Polish node ${node.node_id}`).toBeDefined();
      expect(tr!.prompt.trim().length, `Empty prompt for ${node.node_id}`).toBeGreaterThan(0);
      expect(
        tr!.epistemic_context.trim().length,
        `Empty epistemic_context for ${node.node_id}`
      ).toBeGreaterThan(0);
      for (const ch of node.choices) {
        const tch = tr!.choices[ch.choice_id];
        expect(tch, `Missing choice ${ch.choice_id} in ${node.node_id}`).toBeDefined();
        expect(tch!.label.trim().length, `Empty label for ${node.node_id}.${ch.choice_id}`).toBeGreaterThan(0);
        expect(
          tch!.reasoning.trim().length,
          `Empty reasoning for ${node.node_id}.${ch.choice_id}`
        ).toBeGreaterThan(0);
      }
    }
  });
});
