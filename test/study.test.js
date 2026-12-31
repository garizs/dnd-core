// Осмотр врага: навык по типу, сложность, что открывает бросок. TCE RU, с. 148, и домашние правила из examine.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creatures } from '@garizs/dnd-core/data/creatures';
import { skills } from '@garizs/dnd-core/data/skills';
import { loreSkills, reveals, studyDc, woundOf } from '@garizs/dnd-core/study';

test('навык есть у каждого типа из бестиария', () => {
  for (const { id, type } of Object.values(creatures)) assert.ok(loreSkills[type]?.length, id);
  for (const list of Object.values(loreSkills)) for (const skill of list) assert.ok(skills[skill], skill);
  assert.deepEqual([loreSkills.humanoid, loreSkills.beast, loreSkills.undead], [['history'], ['survival', 'nature', 'animal-handling'], ['arcana', 'religion']]);
});

test('сложность: 10 + опасность вниз до целого, у Проницательности 10 + Харизма, без данных 10', () => {
  assert.deepEqual(['0', '1/8', '1/4', '1/2', '1', '10', '30'].map(cr => studyDc('lore', { cr })), [10, 10, 10, 10, 11, 20, 40]);
  assert.deepEqual([undefined, '', '—', '1/0'].map(cr => studyDc('lore', { cr })), [10, 10, 10, 10]);
  assert.deepEqual([studyDc('perception', { cr: '10', cha: 4 }), studyDc('insight', { cr: '10', cha: 4 }), studyDc('insight', { cha: -2 }), studyDc('insight', {})], [10, 14, 8, 10]);
});

test('волк ПО 1/4, Природа: 9 / 10 / 15 / 20', () => {
  const dc = studyDc('lore', { cr: '1/4' }), nature = total => reveals('lore', total, dc);
  assert.deepEqual([nature(9), nature(10), nature(14)], [[], ['ac', 'defence'], ['ac', 'defence']]);
  assert.deepEqual([nature(15), nature(19)], Array(2).fill(['ac', 'defence', 'stats', 'acts']));
  assert.deepEqual(nature(20), ['ac', 'defence', 'stats', 'acts', 'traits', 'hp', 'wound']);
  assert.deepEqual([reveals('perception', 9, 10), reveals('perception', 30, 10), reveals('insight', 30, 10)], [[], ['ac', 'wound'], []]);
});

test('раны: с половины тяжело, с четверти едва стоит', () => {
  assert.deepEqual([20, 19, 11, 10, 6, 5, 1, 0].map(hp => woundOf(hp, 20)), ['whole', 'hurt', 'hurt', 'bad', 'bad', 'barely', 'barely', 'down']);
});
