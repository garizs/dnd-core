import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planD20 } from '../dist/plan.js';
import { luckIndex, luckSpent, withLuck } from '../dist/data/rollAid.js';
import { rollMods } from '../dist/influence.js';

test('Щедрое везение. XGE RU, с. 73. Заменили только единицу и заново сравнили с другой костью, PHB RU, с. 173', () => {
  const plan = (mode, reroll) => planD20({ kind: 'attack', label: 'Атака', mode, bonus: 6, reroll });
  assert.deepEqual(withLuck(plan('disadvantage'), [1, 8], 17), { natural: 8, change: 7, values: [17, 8], dropped: 0 });
  assert.deepEqual(withLuck(plan('advantage'), [5, 1], 14), { natural: 14, change: 9, values: [5, 14], dropped: 0 });
  assert.equal(withLuck(plan('disadvantage'), [1, 1], 15).natural, 1);
  assert.equal(withLuck(plan('normal'), [1], 1).natural, 1);
  const steady = planD20({ kind: 'check', label: 'Ловкость', min: 10, bonus: 8 });
  assert.equal(withLuck(steady, [1], 14).change, 4);
  assert.equal(withLuck(steady, [1], 4).change, 0);
  assert.equal(luckIndex(plan('normal', [1]), [1]), -1);
  assert.equal(luckIndex(plan('disadvantage'), [1]), -1);
  assert.equal(luckIndex(plan('normal'), [2]), -1);
});

test('Щедрое везение. Ровно у потратившего не работает свой переброс (SRD 5.1, с. 4)', () => {
  const facts = { own: () => [{ label: 'Удачливый', mod: { to: ['attack', 'check', 'save'], reroll: [1] } }] };
  for (const kind of ['attack', 'check', 'save']) {
    const again = (who, effects) => rollMods(effects, { who, kind }, facts).reroll;
    const spent = [{ ...luckSpent, on: 'first', from: 'first', uid: '1', power: 0 }];
    assert.deepEqual(again('first', []), [1]);
    assert.equal(again('first', spent), undefined);
    assert.deepEqual(again('second', spent), [1]);
  }
});
