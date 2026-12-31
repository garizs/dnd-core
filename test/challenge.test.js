// Опасность своего моба: DMG RU, с. 274–281, правила 10.1–10.10. Числа примеров из спеки и разведки вехи 3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { challenge, challengeNear, challenges } from '@garizs/dnd-core/challenge';
import { creature, creatures } from '@garizs/dnd-core/data/creatures';
import { playsOff } from '@garizs/dnd-core/creature';
import { asPrinted, blankMob, buildMob, crOf, dangerText, editBody, isMobRecipe, masteryAt, plainMobRecipe, recipeOf, setDanger } from '@garizs/dnd-core/mob';
import { copyAct, editAct, setStrikes } from '@garizs/dnd-core/mob-acts';
import { gifts, guardFrom, hasGift, healOf, numberOf, setGift, setGuard, setHeal, setNumber, setSkill, setSturdy, sturdyIds, sturdyTo } from '@garizs/dnd-core/mobTraits';

const face = { id: 'mine', name: 'Мой' }, danger = id => crOf(recipeOf(creature(id))).danger;
/** Моб с одним ударом: столько хитов, такая КД, такой бонус и ровно столько урона за раунд. */
const plain = ({ hp, ac = 13, hit = 3, damage, cost = [], area, dc }) => ({ ...blankMob(), ac, hp: { fixed: hp, own: true }, mastery: { fixed: 2 }, acts: [{ act: { ...blankMob().acts[0].act, id: 'a',
  cost: [{ economy: 'action' }, ...cost], ...(area ? { target: { kind: 'area', shape: 'cone', size: 15, reach: 0, from: 'self' } } : {}), check: dc ? { kind: 'save', ability: 'dex', dc: { fixed: dc } } : { kind: 'attack', mode: 'melee', bonus: { fixed: hit } },
  outcome: { [dc ? 'fail' : 'hit']: [{ kind: 'damage', parts: [{ dice: { fixed: damage }, type: 'fire' }] }] } } }] });
const rated = change => crOf(plain(change)).danger;

test('9.13. Таблица: 34 строки подряд, мастерство и ближайшая строка', () => {
  assert.equal(challenges.length, 34);
  for (const [i, r] of challenges.entries()) if (i) for (const key of ['value', 'mastery', 'ac', 'hp', 'attack', 'damage', 'dc', 'xp']) assert.ok(r[key] >= challenges[i - 1][key], r.cr + ' ' + key);
  for (const r of challenges) assert.equal(masteryAt(r.cr), 2 + Math.max(0, Math.ceil(r.value / 4) - 1));
  assert.deepEqual(challenge('30'), { cr: '30', value: 30, mastery: 9, ac: 19, hp: 850, attack: 14, damage: 320, dc: 23, xp: 155000 });
  // 10.2: среднее чисел. Оборона 0 и атака 3 — 2, оборона 1/4 и атака 5 — 3.
  assert.deepEqual([1.5, 2.625, 2.5, .3125, .0625, 99].map(n => challengeNear(n).cr), ['2', '3', '3', '1/4', '1/8', '30']);
});

test('Поправки, урон вниз, три раунда, область по двум', () => {
  assert.deepEqual([rated({ hp: 6, damage: 26, hit: 4 }).cr, rated({ hp: 40, damage: 38, hit: 6 }).cr], ['2', '3']);
  // Хиты 80 — строка 1. КД 15 на две выше строки: 2. КД 14 — ещё нет.
  assert.deepEqual([13, 14, 15, 17].map(ac => rated({ hp: 80, ac, damage: 14 }).defence.cr), ['1', '1', '2', '3']);
  assert.deepEqual([3, 4, 5, 1].map(hit => rated({ hp: 80, damage: 14, hit }).offence.cr), ['1', '1', '2', '1/2']);
  assert.equal(rated({ hp: 80, damage: 14, dc: 17 }).offence.cr, '3');
  // 10.3: 61 урона раз в три раунда — это 20,33, строка 2, а не 3.
  assert.deepEqual([rated({ hp: 80, damage: 61, cost: [{ recharge: 5 }] }).offence.damage, rated({ hp: 80, damage: 61, cost: [{ recharge: 5 }] }).offence.cr], [20, '2']);
  // 10.4: дважды в день — два раунда из трёх, область по двум целям.
  assert.deepEqual([rated({ hp: 80, damage: 30, cost: [{ perDay: 2 }] }), rated({ hp: 80, damage: 10, area: true, dc: 13 })].map(d => d.offence.damage), [20, 20]);
  // За краем таблицы остаются крайние строки, нули и огромные числа расчёт не ломают.
  assert.deepEqual([rated({ hp: 99999, ac: 99, damage: 1e4, hit: 99 }).cr, rated({ hp: 1, ac: 0, damage: 0, hit: -9 }).cr, crOf({ ...blankMob(), acts: [], dice: 0, ac: 0 }).danger.cr], ['30', '0', '0']);
});

test('Существа книги: расчёт рядом с напечатанным', () => {
  // 10.10: у гончей по книге 3, метод даёт 2. Чаще она кусает, а не дышит.
  assert.deepEqual([danger('hell-hound').cr, danger('hell-hound').offence.by, danger('hell-hound').offence.pack], ['2', 'attack', 1]);
  assert.deepEqual(['goblin', 'veteran', 'knight', 'ogre', 'troll', 'owlbear', 'adult-red-dragon', 'tarrasque'].map(id => danger(id).cr), ['1/4', '3', '3', '1', '5', '2', '15', '28']);
  assert.deepEqual([danger('knight').defence.armor, danger('adult-red-dragon').defence.armor, danger('tarrasque').defence.armor], [{ parry: 1 }, { saves: 2 }, { magic: 2, saves: 2 }]);
  assert.deepEqual([danger('troll').defence.regeneration, danger('troll').defence.hp, danger('tarrasque').defence.factor], [10, 114, 1.25]);
  const at = cr => challenges.findIndex(r => r.cr === cr), near = Object.values(creatures).filter(c => Math.abs(at(danger(c.id).cr) - at(c.cr)) <= 1).length;
  assert.ok(near >= 250, 'в пределах строки от книги: ' + near);
  // Что не посчитано, названо.
  assert.deepEqual(danger('hell-hound').uncounted, [{ kind: 'guard', name: 'fire' }]);
  assert.ok(danger('adult-red-dragon').uncounted.some(u => u.kind === 'legendary') && danger('knight').uncounted.some(u => u.name === 'Лидерство'));
});

test('Мастерство моба с нуля следует из опасности, у копии остаётся книжным', () => {
  const tough = editBody(editBody({ ...blankMob(), size: 'huge' }, { set: 'dice', value: 60 }), { set: 'score', id: 'str', value: 30 }), record = buildMob(tough, face);
  assert.equal(record.mastery, masteryAt(record.cr));
  assert.ok(record.mastery > 2 && record.acts[0].check.bonus.fixed === record.mastery + 10, record.cr);
  assert.equal(buildMob(editBody(recipeOf(creature('adult-red-dragon')), { set: 'ac', value: 5 }), face).mastery, 6);
});

test('Особенности включаются тем же данным, что у существ книги, и снимаются без следа', () => {
  const ogre = recipeOf(creature('ogre'));
  for (const { id } of gifts) {
    const on = setGift(ogre, id, true);
    assert.ok(hasGift(on, id) && !hasGift(ogre, id) && isMobRecipe(on) && !asPrinted(on), id);
    assert.deepEqual(setGift(on, id, false), ogre, id);
  }
  const pack = buildMob(setGift(ogre, 'pack', true), face), shield = crOf(setGift(ogre, 'nonmagical', true)).danger;
  assert.deepEqual(pack.mods, creature('wolf').mods);
  assert.equal(shield.defence.factor, 2);
  // У стаи книги строка карточки и преимущество снимаются вместе.
  const alone = setGift(recipeOf(creature('wolf')), 'pack', false);
  assert.ok(!alone.mods.length && !alone.traits.some(t => t.counted));
  assert.ok(setGift(recipeOf(creature('deva')), 'magical', false).traits.some(t => t.id === 'angelic-weapons'), 'излучение в атаках осталось');
});

test('Регенерация: число меняется вместе со словами, условия книги стол ведёт сам', () => {
  const ogre = setHeal(setGift(recipeOf(creature('ogre')), 'regeneration', true), 12), { acts, traits } = buildMob(ogre, face), act = acts.at(-1);
  assert.deepEqual([healOf(ogre), playsOff(act), traits.at(-1).acts, /12/.test(traits.at(-1).text)], [12, true, [act.id], true]);
  assert.equal(crOf(ogre).danger.defence.hp, 59 + 36);
  assert.deepEqual(['oni', 'shield-guardian', 'troll', 'vampire'].map(id => creature(id).acts.some(m => m.id === 'regeneration' && playsOff(m))), [true, true, true, true]);
});

test('Защиты и состояния: снял и вернул — моб снова книжный', () => {
  const golem = recipeOf(creature('iron-golem'));
  for (const type of ['fire', 'poison', 'psychic']) assert.ok(asPrinted(setGuard(setGuard(golem, type, 'weak'), type, guardFrom(golem, type))), type);
  assert.deepEqual([guardFrom(setGuard(golem, 'cold', 'weak'), 'cold'), guardFrom(setGuard(golem, 'fire', null), 'fire')], ['weak', null]);
  for (const state of sturdyIds) assert.ok(asPrinted(setSturdy(setSturdy(golem, state, !sturdyTo(golem, state)), state, sturdyTo(golem, state))), state);
});

test('Своё число помечено, равное правилу — нет, напечатанное книгой без пометки', () => {
  const wolf = recipeOf(creature('wolf')), own = setNumber(wolf, 'saves.wis', 9);
  assert.deepEqual([numberOf(own, 'saves.wis'), buildMob(own, face).own], [{ value: 9, rule: 1 }, ['saves.wis']]);
  assert.deepEqual([setNumber(own, 'saves.wis', 1), setNumber(own, 'saves.wis', null)], [wolf, wolf]);
  const knight = recipeOf(creature('knight')), wise = setNumber(knight, 'saves.wis', 9);
  assert.ok(isMobRecipe(wise) && !isMobRecipe({ ...wise, saves: { wis: { fixed: 1, was: 3 } } }) && asPrinted(setNumber(wise, 'saves.wis', null)));
  // Скрытность волка +4 — удвоенное мастерство от ЛОВ 15.
  assert.deepEqual([setNumber(wolf, 'skills.stealth', 4).skills.stealth, setNumber(wolf, 'skills.stealth', 6).skills.stealth, numberOf(setNumber(wolf, 'skills.stealth', 7), 'skills.stealth')], [1, 2, { value: 7, rule: 4 }]);
  assert.ok(asPrinted(setNumber(setNumber(wolf, 'mastery', 5), 'mastery', null)));
  assert.equal(buildMob(setNumber(wolf, 'mastery', 5), face).acts[0].check.bonus.fixed, creature('wolf').acts[0].check.bonus.fixed + 3);
  assert.deepEqual(setSkill(setSkill(wolf, 'arcana', 2), 'arcana', null), wolf);
  assert.match(dangerText(own), /^≈ /);
});

test('Свободное действие входит в раунд один раз, а неучтённое названо', () => {
  const two = copyAct(blankMob(), 'strike-1'), burst = edit => crOf(editAct(two.recipe, two.id, { cost: 'free', name: 'Всплеск', parts: [{ id: 'part-1', n: 20, d: 6, plus: 0, mod: false, type: 'fire' }], ...edit })).danger;
  // Удар 1к6 (3,5) и всплеск 20к6 (70): каждый раунд, раз в бой, дважды в день.
  assert.deepEqual([burst(), burst({ limit: { kind: 'recharge', count: 5 } }), burst({ limit: { kind: 'day', count: 2 } })].map(d => [d.offence.damage, d.uncounted]), [[73, []], [26, []], [50, []]]);
  assert.deepEqual(['reaction', 'legendary', 'bonus', 'action'].map(cost => { const d = burst({ cost }); return [d.offence.damage, d.uncounted]; }), [[3, [{ kind: 'act', name: 'Всплеск' }]], [3, [{ kind: 'legendary' }]], [73, []], [70, []]]);
  // Дыхание одно и в мультиатаке, и свободным: запас у него общий.
  const breath = editAct(two.recipe, two.id, { cost: 'free', limit: { kind: 'recharge', count: 5 }, parts: [{ id: 'part-1', n: 0, d: 6, plus: 90, mod: false, type: 'fire' }] });
  assert.equal(crOf(setStrikes(breath, 0, two.id, 1)).danger.offence.damage, Math.floor((90 + 3.5 * 2) / 3));
  assert.deepEqual(danger('archmage').uncounted.filter(u => u.kind === 'ward'), [{ kind: 'ward', name: 'spells' }, { kind: 'ward', name: 'nonmagical' }]);
  const tiring = editAct(blankMob(), 'strike-1', { status: { id: 'exhaustion', resist: null } });
  assert.deepEqual(crOf(tiring).danger.uncounted, [{ kind: 'status', name: 'Истощение' }]);
});

// Лич: опасность 21 и мастерство +7 напечатаны, MM RU, с. 206. После правки КД расчёт даёт другую, мастер возвращает 21 рукой.
test('Свою опасность мастер ставит рукой, мастерство за ней не идёт', () => {
  const lich = recipeOf(creature('lich')), weak = editBody(lich, { set: 'ac', value: 10 }), { cr: counted } = crOf(weak), own = setDanger(weak, '21');
  assert.ok(counted !== '21' && dangerText(weak) === '≈ ' + counted);
  assert.deepEqual([dangerText(own), crOf(own).rule, buildMob(own, face).cr, buildMob(own, face).mastery, buildMob(own, face).own], ['21', counted, '21', 7, ['cr']]);
  assert.deepEqual([setDanger(own, null), setDanger(own, counted), setDanger(own, '40')], [weak, weak, weak]);
  assert.ok(isMobRecipe(own) && isMobRecipe(weak) && !isMobRecipe({ ...own, danger: '40' }) && !isMobRecipe({ ...own, danger: 21 }));
  assert.equal(plainMobRecipe(own).danger, '21');
  // У нетронутой копии своя опасность возвращается к напечатанной, у моба с нуля мастерство остаётся от расчёта.
  assert.ok(asPrinted(setDanger(lich, '5')) && buildMob(setDanger(lich, '5'), face).cr === '5' && setDanger(setDanger(lich, '5'), '21').danger === undefined);
  assert.equal(buildMob(setDanger(blankMob(), '20'), face).mastery, 2);
  assert.equal(recipeOf(buildMob(own, face)).danger, '21');
});
