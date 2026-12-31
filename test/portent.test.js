import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portent, newOmens, predictions, predictedPlan } from '../dist/data/portent.js';
import { planD20, rollFaces } from '../dist/plan.js';

test('К-9. Одинаковые грани по отдельности, с преимуществом меняется весь к20', () => {
  const row = { id: portent, max: 2, used: 0 };
  const portents = newOmens(row, [8, 8]), second = predictions({ ...row, portents })[1];
  assert.deepEqual(second.portents, [{ face: 8, spent: false }, { face: 8, spent: true }]);
  assert.equal(predictions({ ...row, ...second, id: portent, foretold: true }).length, 0);
  assert.equal(predictions({ ...row, ...second, id: portent }).length, 1);
  assert.equal(newOmens(row, [20, 21]), undefined);
  const plan = predictedPlan({ mode: 'advantage', groups: [{ dice: [{ d: 20 }, { d: 20 }, { d: 4 }] }] });
  assert.equal(plan.mode, 'normal');
  assert.deepEqual(plan.groups[0].dice, [{ d: 20 }, { d: 4 }]);
});

test('Знамение сохраняет единицу полурослика. Дополнительная кость по-прежнему перебрасывается', () => {
  for (const mode of ['normal', 'advantage', 'disadvantage']) {
    const plan = planD20({ kind: 'save', label: 'Спасбросок', mode, reroll: [1], dice: [{ d: 4, reroll: [1] }] });
    const sides = [];
    const rolled = rollFaces(predictedPlan(plan), d => sides.push(d) <= 2 ? 1 : 3);
    assert.deepEqual(sides, [20, 4, 4]);
    assert.deepEqual(rolled, [1, 1, 3]);
    assert.deepEqual(plan.groups[0].dice[0].reroll, [1]);
  }
});
