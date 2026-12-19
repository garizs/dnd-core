import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextAttack } from '@garizs/dnd-core/actions';
import { criticalDice, combineRollMode, effectRoll, parseDice, parseFormula, rollD20, rollDice } from '@garizs/dnd-core/dice';
import { applyDamageTypes, attackOutcome, combinedRoll, rollWeaponDamage } from '@garizs/dnd-core/combat';
import { deathSave, exhaustionDisadvantage, loseHealth, savesAfterDamage, speedAfterExhaustion } from '@garizs/dnd-core/character';
import { checkExpr, countAt, dieAt, evalExpr } from '@garizs/dnd-core/effects';
import { weaponDie, weaponModifiers } from '@garizs/dnd-core/items';
import { itemMechanics } from '@garizs/dnd-core/schema';
import { bonusSpellConflict, cantripCount, spellSlots } from '@garizs/dnd-core/spells';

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

test('one temporary HP deduction and one death transition for a hit', () => {
  const hp = Object.freeze({ current: 5, max: 10, temp: 3 });
  assert.deepEqual(loseHealth(hp, 8), { current: 0, max: 10, temp: 0 });
  assert.equal(savesAfterDamage(hp, undefined, 18).fail, 3);
  assert.equal(savesAfterDamage({ ...hp, current: 0 }, { ok: 0, fail: 0, stable: true }, 1, true).fail, 2);
  assert.equal(deathSave(undefined, 20).current, 1);
  assert.equal(deathSave(undefined, 1, 12).saves.fail, 2);
  assert.equal(deathSave({ ok: 2, fail: 1 }, 9, 10).saves.stable, true);
});

test('attack action is consumed before the monk’s unarmed pool', () => {
  const state = { attacking: true, attacks: 1, pool: { kind: 'unarmed', left: 2 } };
  assert.equal(nextAttack(state, 2, 'unarmed').from, 'continue');
  state.attacks = 2;
  assert.equal(nextAttack(state, 2, 'weapon').from, 'start');
  assert.equal(nextAttack(state, 2, 'unarmed').left, 1);
  assert.equal(state.pool.left, 2);
});

test('slots, scaling and bonus-action conflicts use turn facts supplied by the host', () => {
  const bonus = { economy: 'bonus', level: 1 }, action = { economy: 'action', level: 2 };
  assert.equal(bonusSpellConflict([bonus], action), true);
  assert.equal(bonusSpellConflict([action], bonus), true);
  assert.equal(bonusSpellConflict([bonus], { ...action, level: 0 }), false);
  assert.deepEqual([1, 5, 11, 17].map(cantripCount), [1, 2, 3, 4]);
  assert.deepEqual(spellSlots([3, 2], [0, 2], { level: 3, used: 0, max: 1 }, 2),
    [{ source: 'spell', level: 2, left: 0 }, { source: 'pact', level: 3, left: 1 }]);
});

test('level-based effects, expressions and exhaustion', () => {
  assert.equal(countAt({ 3: 2, 7: 5 }, 6), 2);
  assert.equal(dieAt({ 3: 'd6', 7: 'd8' }, 7), 'd8');
  assert.equal(evalExpr('max(1, floor(level/2)) + mod.dex', { level: 5, 'mod.dex': 3 }), 5);
  assert.ok(checkExpr('constructor(1)'));
  assert.equal(speedAfterExhaustion(45, 2), 22);
  assert.equal(exhaustionDisadvantage('save', 2), false);
});
