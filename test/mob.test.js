// Свой моб: рецепт собирается в запись, которой играет стол. Копия книги обязана собраться без единого отличия.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creature, creatures } from '@garizs/dnd-core/data/creatures';
import { hitsOf, initiativeOf, sharesCell } from '@garizs/dnd-core/creature';
import { asPrinted, blankMob, buildMob, dangerText, editBody, isCreature, isMobRecipe, masteryAt, plainCreature, plainMobRecipe, recipeOf, recipeOfOld } from '@garizs/dnd-core/mob';
import { addSpell, readAct } from '@garizs/dnd-core/mob-acts';
import { spells } from '@garizs/dnd-core/mob-spells';
const mobSpells = Object.values(spells);

const all = Object.values(creatures), face = { id: 'mine', name: 'Мой' };
const act = (r, id) => buildMob(r, face).acts.find(a => a.id === id);
const edited = (id, ...edits) => edits.reduce(editBody, recipeOf(creature(id)));

test('Нетронутая копия равна записи книги, все 317', () => {
  assert.equal(all.length, 317);
  for (const c of all) {
    const recipe = recipeOf(c), built = buildMob(recipe, c);
    assert.deepEqual(built, c, c.id);
    assert.ok(!built.own && asPrinted(recipe), c.id);
    // Рецепт и запись проходят проверку сохранения и не теряют в ней ни поля, в том числе после записи в JSON.
    const saved = JSON.parse(JSON.stringify(recipe));
    assert.ok(isMobRecipe(saved) && isCreature(built), c.id);
    assert.deepEqual(buildMob(plainMobRecipe(saved), c), plainCreature(c), c.id);
  }
});

test('Характеристика тянет за собой бонус, урон, сложность, хиты и спасбросок', () => {
  // Огр: СИЛ 19, палица +6 и 2к8+4. СИЛ 23 — на два больше и там и там.
  const { check, outcome } = act(edited('ogre', { set: 'score', id: 'str', value: 23 }), 'greatclub');
  assert.deepEqual([check.bonus, outcome.hit[0].parts[0].dice], [{ fixed: 8 }, { n: 2, d: 8, plus: 6 }]);
  // Взрослый красный дракон: выдох от Телосложения, сложность 21. ТЕЛ 25 → 21.
  const dragon = edited('adult-red-dragon', { set: 'score', id: 'con', value: 21 }), record = buildMob(dragon, face);
  assert.deepEqual([record.acts.find(a => a.check?.kind === 'save' && a.check.ability === 'dex').check.dc, record.saves.con, hitsOf(record)], [{ fixed: 19 }, 11, Math.floor(19 * 13 / 2) + 19 * 5]);
  // Сила до сложности выдоха не достаёт.
  const breath = record => record.acts.find(a => a.check?.kind === 'save' && a.check.ability === 'dex').check.dc.fixed;
  assert.equal(breath(buildMob(edited('adult-red-dragon', { set: 'score', id: 'str', value: 10 }), face)), breath(creature('adult-red-dragon')));
});

test('Размер меняет кость, своё число хитов отмечено и снимается правкой костей', () => {
  const big = edited('wolf', { set: 'size', value: 'huge' });
  assert.deepEqual(buildMob(big, face).hp, { dice: { n: 2, d: 12, plus: 2 } });
  const own = editBody(big, { set: 'hp', value: 90 }), record = buildMob(own, face);
  assert.deepEqual([hitsOf(record), record.own, asPrinted(own)], [90, ['hp'], false]);
  assert.equal(buildMob(editBody(own, { set: 'dice', value: 4 }), face).own, undefined);
  const winged = editBody(editBody(big, { set: 'speed', id: 'fly', value: 60 }), { set: 'sense', id: 'blindsight', value: 30 });
  assert.deepEqual([winged.speeds, winged.senses], [{ walk: 40, fly: 60 }, { blindsight: 30 }]);
  assert.deepEqual(editBody(editBody(winged, { set: 'speed', id: 'fly', value: null }), { set: 'speed', id: 'walk', value: null }).speeds, { walk: 0 });
  assert.equal(editBody(big, { set: 'hp', value: hitsOf(buildMob(big, face)) }).hp, undefined, 'равное правилу своим не считается');
});

test('Опасность книги держится, пока игровые числа те же', () => {
  const r = recipeOf(creature('goblin'));
  assert.ok(asPrinted({ ...r, acts: r.acts.map(a => ({ ...a, act: { ...a.act, name: 'Ржавый нож', art: 'item:dagger' } })) }));
  assert.ok(!asPrinted(editBody(r, { set: 'ac', value: r.ac + 1 })));
  assert.ok(asPrinted(editBody(editBody(r, { set: 'ac', value: r.ac + 1 }), { set: 'ac', value: r.ac })), 'вернул как было');
  assert.deepEqual([r, editBody(r, { set: 'ac', value: 9 }), blankMob()].map(dangerText), ['1/4', '≈ 1/8', '≈ 1/8']);
  assert.deepEqual(['1/8', '4', '5', '13', '17', '21', '30'].map(masteryAt), [2, 2, 3, 5, 6, 7, 9]);
});

test('Прежний свой моб становится рецептом с теми же числами', () => {
  const old = { type: 'beast', size: 'large', ac: 13, hp: 45, speed: 40, initiative: 2, darkvision: 60, speeds: { fly: 80 },
    attacks: [{ name: 'Клюв', hit: 7, damage: '2d6+1d4+3', reach: 10, type: 'piercing' }, { name: 'Плевок', hit: 5, damage: '1d8' }] };
  const recipe = recipeOfOld(old), record = buildMob(recipe, face), [beak, spit] = record.acts;
  assert.deepEqual([record.ac, hitsOf(record), initiativeOf(record), record.speeds, record.senses], [13, 45, 2, { walk: 40, fly: 80 }, { darkvision: 60 }]);
  assert.deepEqual([beak.check.bonus, beak.target.reach, beak.outcome.hit[0].parts], [{ fixed: 7, own: true }, 10,
    [{ dice: { n: 2, d: 6, plus: 3 }, type: 'piercing' }, { dice: { n: 1, d: 4 }, type: 'piercing' }]]);
  assert.deepEqual([spit.check.mode, spit.outcome.hit[0].parts[0].type, spit.choose[0].key], ['ranged', { choose: 'type' }, 'type']);
  assert.ok(isMobRecipe(recipe) && isCreature(record));
  // Нечётная добавка к инициативе и ноль хитов тоже не теряются.
  assert.equal(initiativeOf(buildMob(recipeOfOld({ ...old, initiative: 13, hp: null }), face)), 13);
});

test('Моб с нуля бьёт по правилу, а чужая запись с мусором не проходит', () => {
  const r = blankMob(), record = buildMob(r, face);
  assert.deepEqual([hitsOf(record), record.acts[0].check.bonus, isMobRecipe(r), isCreature(record)], [13, { fixed: 2 }, true, true]);
  assert.ok(![{}, null, { ...r, size: 'big' }, { ...r, acts: [...r.acts, ...r.acts] }, { ...r, scores: { str: 10 } }, { ...r, acts: [{ act: { id: 'x' } }] }].some(isMobRecipe));
  assert.equal(plainCreature({ ...record, secret: 1 }).secret, undefined);
});

test('В чужую клетку встаёт рой, а не его имя', () => assert.equal(all.filter(sharesCell).length, 6));

test('Рецепт из файла: всё книжное и своё годится, незнакомое и чужого вида внутри отвергнуто', () => {
  const plain = x => JSON.parse(JSON.stringify(x)), books = Object.values(creatures).map(c => recipeOf(c)), spells = mobSpells.map(spell => addSpell(blankMob(), spell, { kind: 'day', count: 2 }).recipe);
  assert.deepEqual([...books, ...spells].filter(r => !isMobRecipe(plain(r))).map(r => r.acts.at(-1)?.act.id), []);
  const wolf = plain(recipeOf(creature('wolf'))), mods = mod => ({ ...wolf, mods: [...wolf.mods, mod] }), act = change => { const r = plain(wolf); change(r.acts[0].act); return r; };
  const lay = change => act(a => { a.outcome.hit.push({ kind: 'apply', effect: { key: 'k', name: 'Яд', art: '', mods: [], conditions: [], until: [], ...change } }); });
  assert.ok([wolf, mods({ conditionImmune: ['poisoned'] }), mods({ damage: 'all', how: 'resist' }), lay({})].every(isMobRecipe));
  const broken = [mods({ conditionImmune: ['dazed'] }), mods({ conditionImmune: 3 }), mods({ damage: 5, how: 'resist' }), mods({ damage: [5], how: 'resist' }), mods({}), { ...wolf, wards: [{ how: 'resist', from: 'spells', damage: [5] }] },
    { ...wolf, traits: [{ id: 't', name: 'Т', acts: 5 }] }, act(a => { a.target.only = { condition: ['zz'] }; }), lay({ retry: {} }), lay({ escape: {} }), lay({ onEnd: 5 }), lay({ until: [5] }), lay({ mods: [{ conditionImmune: 3 }] }),
    act(a => { a.outcome.hit.push({ kind: 'hpMax', dice: { fixed: 1 }, sign: 1, until: [5] }); }), act(a => { a.if = { target: 5 }; }), act(a => { a.upcast = 5; }), act(a => { a.outcome.hit.push({ kind: 'dazzle' }); })];
  assert.deepEqual(broken.map((r, i) => isMobRecipe(r) ? i : -1).filter(i => i >= 0), []);
  // Чужое на месте любого поля: рецепт либо отвергнут, либо собирается и читается без ошибки.
  const junk = [5, {}, 'zz', [5], null], seen = new Set(), odd = [];
  const walk = (root, node, path) => { for (const k of Object.keys(node)) {
    const was = node[k], at = path + '.' + (Array.isArray(node) ? '*' : k), key = `${at}:${node.kind ?? ''}:${was?.kind ?? ''}`;
    if (!seen.has(key)) for (const other of junk) {
      node[k] = other;
      if (isMobRecipe(root)) try { buildMob(root, { id: 'm', name: 'М' }); for (const own of root.acts) readAct(root, own); } catch (e) { odd.push(key + ' ' + e.message); }
    }
    seen.add(key); node[k] = was;
    if (was && typeof was === 'object') walk(root, was, at);
  } };
  for (const r of [...books, ...spells].map(plain)) walk(r, r, '');
  assert.deepEqual(odd, []);
});

test('Запись атаки в файле. Характеристика заклинания необязательна, но только из шести', () => {
  const own = structuredClone(creature('goblin')), recipe = recipeOf(own);
  const checks = [own.acts.find(a => a.check?.kind === 'attack').check, recipe.acts.find(a => a.act.check?.kind === 'attack').act.check];
  for (const spellAbility of [undefined, 'wis', 'other']) {
    for (const check of checks) check.spellAbility = spellAbility;
    const valid = spellAbility !== 'other';
    assert.equal(isCreature(own), valid);
    assert.equal(isMobRecipe(recipe), valid);
  }
});
