import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criticalDice, combineRollMode, effectRoll, hitChance, parseDice, parseFormula, rollD20, rollDice } from '@garizs/dnd-core/dice';
import { applyDamageTypes, attackOutcome, combinedRoll, rollWeaponDamage } from '@garizs/dnd-core/combat';
import { exhaustionDisadvantage, speedAfterExhaustion } from '@garizs/dnd-core/character';
import { checkExpr, countAt, dieAt, evalExpr } from '@garizs/dnd-core/effects';
import { weaponDie, weaponModifiers } from '@garizs/dnd-core/items';
import { itemMechanics } from '@garizs/dnd-core/schema';

test('the item flag never implies a +1 and attunement gates all granted damage', () => {
  const item = itemMechanics.parse({ magical: true, attackBonus: 0, damageBonus: 0,
    extraDamage: [{ type: 'psychic', dice: '3к6' }] });
  assert.deepEqual(weaponModifiers(item, true, true, 2), item);
  assert.equal(weaponModifiers({ magical: true }, true, false).attackBonus, 0);
  assert.deepEqual(weaponModifiers(item, false, true, 2),
    { attackBonus: 0, damageBonus: 0, magical: false, extraDamage: [] });
  assert.equal(weaponDie('1d4', 6), '1d6');
  assert.equal(weaponDie('1d4', 6, true), '1d4');
});

test('dice and limits at the trust boundary', () => {
  for (const formula of ['3d6+MOD', '1d6 1d4', '2d0', '51d4', '1d1001', '1d4+10000', '1d6+'])
    assert.equal(parseFormula(formula), undefined);
  assert.deepEqual(parseDice('1к4 + MOD', { MOD: 4 }), { dice: [{ n: 1, d: 4 }], flat: 4 });
  assert.equal(parseFormula('к20 − 2')?.formula, '1d20-2');
  for (const value of [{ notes: 'private' }, { extraDamage: [{ dice: '99d6', type: 'cold' }] },
    { extraDamage: [{ type: 'other', dice: '1d6' }] }]) assert.equal(itemMechanics.safeParse(value).success, false);
});

test('one kept d20, cancelling modes, automatic misses and critical thresholds', () => {
  const values = [1, 19, 3];
  const roll = rollDice({ kind: 'digital', formula: 'd20+d4', mode: 'advantage' }, () => values.shift());
  assert.equal(roll.natural, 19);
  assert.equal(roll.total, 22);
  assert.equal(combineRollMode('advantage', true, true), 'normal');
  assert.equal(rollD20(2, 'normal', { rng: () => 0.9, critFrom: 19 }).crit, true);
  assert.deepEqual(attackOutcome(1, 50, 8, 20, true), { hit: false, critical: false });
  assert.deepEqual(attackOutcome(19, 20, 25, 19), { hit: true, critical: true });
});

// PHB RU, p. 194: 20 hits any AC, 1 misses any AC. P. 75: the Champion's attack scores
// a critical hit on 19-20, later 18-20, and a critical hit is a hit.
test('a roll, its chance and its outcome agree on every face at each critical threshold', () => {
  for (const critFrom of [20, 19, 18]) for (const [bonus, ac] of [[5, 15], [0, 40], [30, 10]]) {
    let hits = 0;
    for (let face = 1; face <= 20; face++) {
      const outcome = attackOutcome(face, face + bonus, ac, critFrom);
      const roll = rollD20(bonus, 'normal', { rng: () => (face - 1) / 20, critFrom });
      assert.equal(roll.kept, face);
      assert.equal(outcome.critical, face >= critFrom);
      assert.equal(roll.crit, outcome.critical);
      assert.equal(outcome.hit, face !== 1 && (face >= critFrom || face + bonus >= ac));
      hits += outcome.hit;
    }
    assert.equal(hitChance(bonus, ac, 'normal', true, critFrom), hits / 20);
    assert.ok(Math.abs(hitChance(bonus, ac, 'advantage', true, critFrom) - (1 - (1 - hits / 20) ** 2)) < 1e-12);
  }
  assert.equal(hitChance(0, 40), 1 / 20);
  assert.equal(hitChance(0, 21, 'normal', false), 0);
});

test('typed dagger damage and one modifier, even on critical hits', () => {
  const dagger = { damage: '1к4 + 4', damageType: 'piercing', extraDamage: [{ type: 'psychic', dice: '3d6' }] };
  const defenses = new Map([['psychic', { resistant: true }]]);
  for (const critical of [false, true]) {
    const parts = rollWeaponDamage(dagger, sides => sides === 4 ? 3 : 4, critical);
    assert.equal(applyDamageTypes(parts, defenses).total, critical ? 22 : 13);
    assert.equal(combinedRoll(parts).total, critical ? 34 : 19);
    assert.equal(applyDamageTypes(parts, new Map([['psychic', { immune: true }]])).total, critical ? 10 : 7);
  }
  const expr = criticalDice(parseDice('1d6+4'), true, parseDice('1d6'));
  assert.deepEqual(expr, parseDice('3d6+4'));
  assert.equal(effectRoll('26d6', () => assert.fail(), true), undefined);
});

test('merge same damage types before rounding', () => {
  const parts = rollWeaponDamage({ damage: '3', damageType: 'fire',
    extraDamage: [{ type: 'fire', dice: '1' }, { type: 'cold', dice: '3' }] }, () => assert.fail(), true);
  assert.equal(applyDamageTypes(parts, new Map([['fire', { resistant: true }], ['cold', { vulnerable: true }]])).total, 8);
});

test('level-based effects, expressions and exhaustion', () => {
  assert.equal(countAt({ 3: 2, 7: 5 }, 6), 2);
  assert.equal(dieAt({ 3: 'd6', 7: 'd8' }, 7), 'd8');
  assert.equal(evalExpr('max(1, floor(level/2)) + mod.dex', { level: 5, 'mod.dex': 3 }), 5);
  assert.ok(checkExpr('constructor(1)'));
  assert.equal(speedAfterExhaustion(45, 2), 22);
  assert.equal(exhaustionDisadvantage('save', 2), false);
});
