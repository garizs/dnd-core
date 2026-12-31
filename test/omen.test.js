import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planD20, resolveRoll } from '../dist/plan.js';
import { cosmic, cosmicDie, cosmicPlan } from '../dist/data/rollAid.js';

test('Космическое знамение. TCE RU, с. 39. Знак дня и одна дополнительная кость при двух к20', () => {
  for (const [mode, omen, natural, total] of [['advantage', 3, 17, 16], ['disadvantage', 2, 1, 10]]) {
    const plan = planD20({ kind: 'save', label: 'Ловкость', bonus: 4, mode });
    const extra = cosmicPlan(plan, cosmicDie({ id: cosmic.pool, omen }));
    const { result } = resolveRoll(extra, { by: 'hand', faces: [1, 17, 5] });
    assert.equal(result.natural, natural);
    assert.equal(result.total, total);
    assert.equal(plan.groups[0].dice.length, 2);
    assert.equal(resolveRoll(extra, { by: 'hand', faces: [1, 17, 7] }).ok, false);
  }
  for (const omen of [undefined, 0, 1.5, 7]) assert.equal(cosmicDie({ id: cosmic.pool, omen }), undefined);
});
