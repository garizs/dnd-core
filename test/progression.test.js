import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveCharacter } from '@garizs/dnd-core/derive';
import { activeEffects } from '@garizs/dnd-core/effects';
import { pointBuyState, changePointBuy } from '@garizs/dnd-core/pointbuy';
import { nextClasses, meetsRequirements, hitPointGains, hpAfterLevel, spellPools, classFeatures } from '@garizs/dnd-core/progression';
import { adjustUsed, spendResource, afterRest, carrySpent } from '@garizs/dnd-core/resources';

const entry = (classId, level, subclassId = null) => ({ classId, level, subclassId, hpRolls: [] });

test('advancement preserves rolls, hp deficit and the original build', () => {
  const c = { classes: [{ ...entry('a', 2), hpRolls: [null, 1] }], hpMethod: 'rolled', hitDiceUsed: { 8: 1 } };
  const classes = nextClasses(c, 'b');
  const { gains, hpMinimum, hitDice } = hitPointGains({ ...c, classes },
    { classes: { a: { hitDie: 8 }, b: { hitDie: 8 } } }, -2);
  assert.deepEqual(gains.map(g => g.sum), [9, 5]);
  assert.equal(hpMinimum, 2);
  assert.deepEqual(hitDice, [{ die: 8, total: 3, used: 1 }]);
  assert.deepEqual(classes[1].hpRolls, [null]);
  assert.equal(c.classes.length, 1);
  assert.notEqual(c.classes[0].hpRolls, classes[0].hpRolls);
  assert.deepEqual(nextClasses({ ...c, hpMethod: 'average' }, 'a')[0].hpRolls, [null, null, null]);
  assert.equal(hpAfterLevel(3, 8, 14), 9);
  assert.equal(hpAfterLevel(0, 8, 14), 0);
  assert.throws(() => nextClasses({ classes: [entry('a', 19), entry('b', 1)] }, 'a'), RangeError);
});

test('multiclass eligibility distinguishes one required score from both', () => {
  const scores = { str: { value: 12 }, dex: { value: 14 } };
  const multiclass = [{ ability: 'str', min: 13 }, { ability: 'dex', min: 13 }];
  assert.equal(meetsRequirements({ multiclass }, scores), false);
  assert.equal(meetsRequirements({ multiclass: multiclass.map(m => ({ ...m, any: true })) }, scores), true);
});

test('a subclass uses its own spell table while pact slots stay separate from multiclass slots', () => {
  const caster = (id, progression) => ({ id, casting: { level: 1, progression }, levels: [] });
  const classes = { a: caster('a', 'halfUp'), b: caster('b', 'half'),
    wizard: caster('wizard', 'full'), warlock: caster('warlock') };
  classes.wizard.levels[3] = { spell: { slots: [4, 3] } };
  classes.warlock.levels[2] = { spell: { slots: [0, 2] } };
  const cat = { classes, subclasses: { sub: { casting: { slots: { 3: [2], 4: [3] }, cantrips: { 3: 2 }, known: { 3: 3 } } } } };
  const third = entry('fighter', 3, 'sub');
  const pact = entry('warlock', 3);
  const one = spellPools([third, pact], cat);
  assert.deepEqual(one.slots, [2,0,0,0,0,0,0,0,0]);
  assert.equal(one.subCasters[0].known, 3);
  const mixed = spellPools([third, pact, entry('a', 3), entry('b', 3)], cat);
  assert.deepEqual(mixed.slots, [4, 3]); // 1 + 2 + 1
  assert.deepEqual(mixed.pact, { level: 2, count: 2 });
});

test('choices keep their effect indices and cannot activate unrelated or future features', () => {
  const effects = [{ k: 'ac', when: 'guard', value: 1 }, { k: 'ac', value: 2 }];
  const owner = { id: 'x', effects };
  assert.deepEqual(activeEffects([owner], {})('ac').map(x => x.i), [1]);
  assert.deepEqual(activeEffects([owner], { guard: true })('ac').map(x => x.i), [0, 1]);
  const features = {
    x: { id: 'x', level: 1, choice: { kind: 'feature', options: ['x','y'] } },
    y: { id: 'y', level: 2 }, z: { id: 'z', level: 1 },
  };
  const cat = { classes: { a: { levels: [{ level: 1, features: ['x'] }] } }, features };
  const at = n => classFeatures({ classes: [entry('a', n)], choices: { x: ['z','x','y'] } }, cat);
  assert.deepEqual(at(1).features.map(x => x.feature.id), ['x']);
  assert.deepEqual(at(2).features.map(x => x.feature.id), ['x', 'y']);
});

test('point buy validates the budget before applying character bonuses', () => {
  const scores = { str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 };
  assert.equal(pointBuyState(scores).remaining, 0);
  assert.equal(changePointBuy(scores, 'wis', 1), null);
  assert.equal(pointBuyState(changePointBuy(scores, 'dex', -1)).remaining, 2);
});

test('derivation uses only the supplied rules, with no shared state across characters', () => {
  const character = {
    classes: [entry('example', 2)], raceId: '', base: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    hpMethod: 'average', hp: {}, hitDiceUsed: {}, used: { charges: 1 }, inventory: [],
    languages: [], skills: [], extraProfs: [], expertise: [], asi: {}, choices: {}, spells: [],
    toggles: { guard: true }, exhaustion: 4,
  };
  const rules = bonus => ({ catalog: {
    ref: { skills: [], languages: [], proficiencies: {} }, races: {}, subraces: {},
    classes: { example: { id: 'example', name: 'Example', hitDie: 8, saves: [], profs: [], subclasses: [],
      levels: [{ level: 1, features: ['guard'] }, { level: 2, features: [] }] } },
    features: { guard: { id: 'guard', name: 'Guard', effects: [
      { k: 'ac', when: 'guard', value: bonus }, { k: 'resource', id: 'charges', name: 'Charges', max: 'clevel', reset: 'short' },
    ] } },
  }, acts: { guard: { uses: { max: 'prof', reset: 'long' } } } });
  const first = rules(1);
  const copy = structuredClone([character, first]);
  const sheet = deriveCharacter(character, first);
  assert.equal(sheet.ac.value, 11);
  assert.equal(sheet.hpBeforeExhaustion, 13);
  assert.equal(sheet.hpMax.value, 6);
  assert.deepEqual(sheet.resources.map(r => [r.id, r.max, r.used]), [['charges', 2, 1], ['act:guard', 2, 0]]);
  assert.equal(deriveCharacter(character, rules(3)).ac.value, 13);
  assert.equal(deriveCharacter({ ...character, toggles: {} }, first).ac.value, 10);
  assert.deepEqual(deriveCharacter(character, first), sheet);
  assert.deepEqual([character, first], copy);
});

test('resource payments are whole, bounded and distinct from refunds', () => {
  const r = { max: 3, used: 1 };
  assert.equal(spendResource(r, 2), 3);
  assert.equal(spendResource(r, 3), undefined);
  for (const n of [-1, 0.5, NaN, Infinity]) assert.equal(spendResource(r, n), undefined);
  assert.equal(adjustUsed(r, -1), 0);
  assert.equal(adjustUsed(r, -2), undefined);
  assert.equal(spendResource({ max: 0, used: 0 }), undefined);
  assert.equal(spendResource({ max: 0, used: 0, unlimited: true }), 0);
  assert.equal(r.used, 1);
});

test('a build update cannot silently erase a live payment or create a new one', () => {
  const previous = [{ id: 'a', used: 2 }];
  const row = { id: 'a', max: 4, used: 0 };
  assert.deepEqual(carrySpent(previous, [row, { ...row, id: 'b', used: 1 }]).map(x => x.used), [2, 0]);
  assert.equal(carrySpent(previous, [{ ...row, max: 1 }]), undefined);
  assert.equal(carrySpent(previous, []), undefined);
  assert.equal(carrySpent(previous, [row, row]), undefined);
});

test('short and long rests restore distinct counters and respect Hit Die order', () => {
  const limits = { level: 5, resources: [{ id: 'a', reset: 'short' }, { id: 'b', reset: 'long' }], hitDice: [{ die: 10 }, { die: 6 }] };
  const state = { used: { a: 1, b: 1, other: 1 }, hitDiceUsed: { 10: 1, 6: 3 }, slotsUsed: [2, 1], pactUsed: 2, exhaustion: 4 };
  assert.deepEqual(afterRest(state, limits, 'short'), { ...state, pactUsed: 0, used: { b: 1, other: 1 } });
  assert.deepEqual(afterRest(state, limits, 'long'), {
    used: { other: 1 }, hitDiceUsed: { 10: 0, 6: 2 }, slotsUsed: [0, 0], pactUsed: 0, exhaustion: 3,
  });
  assert.equal(state.used.a, 1);
  assert.equal(state.hitDiceUsed[10], 1);
  assert.equal(state.slotsUsed[0], 2);
});
