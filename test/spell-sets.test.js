// Наборы заклинаний и лимит подготовки: правила 13.4–13.8 спеки. PHB RU, с. 58, 66, 84–85, 114, 164; TCE RU, с. 11, 14–18.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveCharacter } from '@garizs/dnd-core/derive';
import { applySet, editSet, freeName, isSpellSets, matchesSet, preparedNow } from '@garizs/dnd-core/spellSets';
import { preparationExcess, preparedLists } from '@garizs/dnd-core/spellAccess';

const levels = (max, step) => Array.from({ length: 20 }, (_, i) => ({ level: i + 1, features: [],
  spell: { cantrips: 0, slots: Array.from({ length: max }, (_, n) => i + 1 > n * step ? 2 : 0) } }));
const klass = (id, name, ability, casting, table) => ({ id, name, hitDie: 8, saves: [], profs: [], subclasses: [], multiclass: [], multiProfs: [], casting: { ability, level: 1, ...casting }, levels: table });
const full = levels(9, 2), half = levels(5, 4);
const classes = {
  cleric: klass('cleric', 'Жрец', 'wis', {}, full), druid: klass('druid', 'Друид', 'wis', {}, full), wizard: klass('wizard', 'Волшебник', 'int', {}, full),
  paladin: klass('paladin', 'Паладин', 'cha', { level: 2 }, half), artificer: klass('artificer', 'Изобретатель', 'int', { prepared: 'half' }, half),
};
const book = { bless: 1, bane: 1, command: 1, 'guiding-bolt': 1, 'cure-wounds': 1, sanctuary: 1, 'healing-word': 1, 'shield-of-faith': 1, 'inflict-wounds': 1,
  aid: 2, silence: 2, augury: 2, 'hold-person': 2, 'flame-strike': 5 };
const spell = (id, level, list) => ({ id, name: id, level, classes: list, school: 'evocation' });
const catalog = {
  ref: { skills: [], languages: [], proficiencies: {} }, races: {}, subraces: {}, features: {}, traits: {}, feats: {}, classes,
  subclasses: { life: { id: 'life', class: 'cleric', spellMode: 'always', levels: [], spells: [{ spell: 'bless', level: 1 }, { spell: 'cure-wounds', level: 1 }] } },
  spells: { ...Object.fromEntries(Object.entries(book).map(([id, level]) => [id, spell(id, level, ['cleric'])])),
    'fire-bolt': spell('fire-bolt', 0, ['wizard']), shield: spell('shield', 1, ['wizard']), sleep: spell('sleep', 1, ['wizard']), fireball: spell('fireball', 3, ['wizard']) },
};
const entry = (classId, level, subclassId = null) => ({ classId, level, subclassId, hpRolls: [] });
const hero = (list, base = {}, spells = []) => ({
  classes: list, raceId: '', base: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...base }, hpMethod: 'average', hp: {}, hitDiceUsed: {}, used: {},
  inventory: [], languages: [], skills: [], extraProfs: [], expertise: [], asi: {}, choices: {}, spells, toggles: {}, exhaustion: 0,
});
const casterOf = (c, id = c.classes[0].classId) => deriveCharacter(c, { catalog }).casting.find(k => k.classId === id);
const known = (classId, id, prepared) => ({ id, classId, prepared });
const put = (c, spells, id) => ({ ...applySet(c, casterOf(c, id), { spells }, catalog), caster: casterOf(c, id) });
const cleric = hero([entry('cleric', 5, 'life')], { wis: 14 });

test('Лимит подготовки у пяти классов, меньше одного не бывает', () => {
  const limit = (id, level, ability, score) => casterOf(hero([entry(id, level)], { [ability]: score })).prepared.value;
  assert.deepEqual([limit('cleric', 5, 'wis', 16), limit('druid', 5, 'wis', 16), limit('wizard', 5, 'int', 16), limit('paladin', 5, 'cha', 16), limit('artificer', 5, 'int', 16)], [8, 8, 8, 5, 5]);
  for (const [id, level, ability] of [['cleric', 1, 'wis'], ['druid', 1, 'wis'], ['wizard', 1, 'int'], ['paladin', 2, 'cha'], ['artificer', 1, 'int']]) assert.equal(limit(id, level, ability, 6), 1, id);
});

test('Набор заменяет подготовку, доменные места не занимают', () => {
  const first = put(cleric, ['bane', 'command', 'bless', 'aid']);
  assert.deepEqual([first.always, first.take, first.limit], [['bless'], ['bane', 'command', 'aid'], 7]);
  const next = { ...cleric, spells: first.spells }, again = put(next, ['guiding-bolt']);
  assert.deepEqual(preparedNow({ ...next, spells: again.spells }, again.caster, catalog), ['guiding-bolt']);
  assert.deepEqual(cleric.spells, []);
});

test('Лишнее и недоступное названо, а не потеряно', () => {
  const many = ['bane', 'command', 'aid', 'guiding-bolt', 'inflict-wounds', 'hold-person', 'healing-word', 'sanctuary', 'shield-of-faith'];
  const { take, over, missing } = put(cleric, [...many, 'flame-strike', 'fireball', 'нет-такого']);
  assert.deepEqual([take, over, missing], [many.slice(0, 7), many.slice(7), ['flame-strike', 'fireball', 'нет-такого']]);
});

test('Повтор ничего не меняет, совпадение без учёта порядка', () => {
  const first = put(cleric, ['bane', 'command']), next = { ...cleric, spells: first.spells }, set = { spells: ['command', 'bane', 'bane'] };
  assert.equal(matchesSet(next, first.caster, set, catalog), true);
  assert.deepEqual(put(next, set.spells).spells, first.spells);
  assert.equal(matchesSet(cleric, first.caster, set, catalog), false);
});

test('Волшебник берёт только из книги, заговоры не трогаются', () => {
  const wizard = hero([entry('wizard', 5)], { int: 15 }, [known('wizard', 'fire-bolt', true), known('wizard', 'shield', false), known('wizard', 'sleep', true)]);
  const { missing, spells } = put(wizard, ['shield', 'fireball']);
  assert.deepEqual(missing, ['fireball']);
  assert.deepEqual(spells.filter(s => s.prepared).map(s => s.id), ['fire-bolt', 'shield']);
});

test('У мультикласса другой класс не затронут', () => {
  const both = hero([entry('cleric', 5, 'life'), entry('wizard', 1)], { wis: 15, int: 14 }, [known('wizard', 'shield', true)]);
  assert.deepEqual(put(both, ['bane', 'shield'], 'cleric').spells, [known('wizard', 'shield', true), known('cleric', 'bane', true)]);
  assert.deepEqual(put(both, ['sleep'], 'wizard').spells, [known('wizard', 'shield', false)]);
});

test('Имя копии', () => {
  assert.equal(freeName([{ name: 'Босс' }], 'Босс'), 'Босс 2');
  assert.equal(freeName([{ name: 'Босс' }, { name: 'Босс 2' }], 'Босс'), 'Босс 3');
});

test('После правки в наборе остаётся всё, что сейчас не поместилось или недоступно', () => {
  const set = { spells: ['bless', 'fireball', 'command', 'bane'] }, fit = { always: ['bless'], missing: ['fireball'], over: ['bane'] };
  assert.deepEqual(editSet(set, fit, ['command']), ['command', 'bless', 'fireball', 'bane']);
  assert.deepEqual(editSet(set, fit, ['aid', 'bane'], ['fireball']), ['bane', 'aid', 'bless']);
});

test('Поле сохранения проверяется, неизвестное заклинание в нём допустимо', () => {
  const set = { id: 'a', classId: 'cleric', name: 'Босс', spells: ['borrowed-knowledge'] };
  assert.equal(isSpellSets([]), true);
  assert.equal(isSpellSets([set, { ...set, id: 'b', goal: 'Один сильный враг' }]), true);
  for (const bad of [{}, [null], [set, set], [{ ...set, name: 1 }], [{ ...set, goal: null }], [{ ...set, spells: 'bane' }], [{ ...set, spells: [''] }], [{ ...set, classId: '__proto__' }]])
    assert.equal(isSpellSets(bad), false, JSON.stringify(bad));
});

test('Стол проверяет подготовку без каталога: места, короткий отдых, лишнее готовое', () => {
  // Так героя видит стол: занятые места и всё, что можно наложить. Доменные «bless» и «cure-wounds» мест не занимают.
  const seen = spells => {
    const c = { ...cleric, spells: put(cleric, spells).spells }, lists = preparedLists(c, [casterOf(c)], catalog);
    return { prepared: lists, spells: ['bless', 'cure-wounds', ...lists[0].ids].map(id => ({ classId: 'cleric', id, level: 1, resourceId: null, ritualOnly: false })) };
  };
  const seven = ['bane', 'command', 'aid', 'guiding-bolt', 'inflict-wounds', 'hold-person', 'healing-word'], before = seen(['bane', 'command']);
  assert.deepEqual(before.prepared, [{ classId: 'cleric', max: 7, ids: ['bane', 'command'] }]);
  const eight = seen(seven);
  eight.prepared[0].ids = [...seven, 'sanctuary'];
  assert.equal(preparationExcess(before, seen(seven), 'long'), undefined);
  assert.equal(preparationExcess(before, eight, 'long'), 'limit');
  assert.equal(preparationExcess(before, { ...seen(seven), prepared: [{ classId: 'cleric', max: 20, ids: [...seven, 'sanctuary'] }] }, 'long'), 'limit');
  assert.equal(preparationExcess(before, seen(['bane']), 'short'), undefined);
  assert.equal(preparationExcess(before, seen(['aid']), 'short'), 'early');
  assert.equal(preparationExcess(before, { ...seen(seven), prepared: before.prepared }, 'long'), 'free');
  // Мудрость упала, мест стало меньше: прежнее остаётся, новое только в пределах.
  const fewer = { ...seen(seven), prepared: [{ classId: 'cleric', max: 5, ids: seven }] };
  assert.equal(preparationExcess(fewer, seen(seven), 'long'), undefined);
  assert.equal(preparationExcess(fewer, seen([...seven.slice(1), 'sanctuary']), 'long'), 'limit');
  // Герой с листа прежней сборки мест не назвал.
  assert.equal(preparationExcess({ spells: before.spells }, eight, 'long'), undefined);
});
