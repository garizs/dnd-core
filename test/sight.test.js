// Взгляд и выход из досягаемости по клеткам. Номер в названии — правило из свода; страницы книг в исходниках.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sees, sight } from '@garizs/dnd-core/geometry/senses';
import { exits } from '@garizs/dnd-core/movement';

const cell = (x, y = 0) => ({ x, y });
const at = (x, y = 0, width = 1) => ({ x, y, width });

// ── Взгляд ──
const board = { cols: 20, rows: 5 };
const index = ({ x, y }) => y * board.cols + x;
/** Смотрящий в A1, цель на той же строке в feet футах. */
const look = (viewer, feet, field = {}, seen = {}) =>
  sight({ id: 'eye', ...at(0), ...viewer }, { id: 'goal', ...at(feet / 5), ...seen }, { walls: [], board, ...field });
const inLight = (viewer, feet, seen) => [2, 1, 0].map(level => look(viewer, feet, { light: () => level }, seen));
const darkvision = { senses: { darkvision: 60 } }, blindsight = { senses: { blindsight: 10 } }, truesight = { senses: { truesight: 60 } };

test('1.6: свет и особые чувства', () => {
  const plain = ['clear', 'dim', false], everything = ['clear', 'clear', 'clear'], nothing = [false, false, false];
  const invisible = { invisible: true }, blinded = { blinded: true };
  // Ожидания по порядку: ярко, тускло, тьма.
  for (const [name, viewer, feet, expected, seen] of [
    ['обычное зрение', {}, 30, plain],
    ['тёмное 60 на 30', darkvision, 30, ['clear', 'clear', 'dim']],
    ['тёмное 60 на 60', darkvision, 60, ['clear', 'clear', 'dim']],
    ['тёмное 60 на 65', darkvision, 65, plain],
    ['слепое 10 на 5', blindsight, 5, everything],
    ['слепое 10 на 15', blindsight, 15, plain],
    ['истинное 60 на 30', truesight, 30, everything],
    ['истинное 60 на 65', truesight, 65, plain],
    ['вибрация 60 на 30', { senses: { tremorsense: 60 } }, 30, plain],
    ['общая клетка без особых чувств', { senses: { blindsight: 0 } }, 0, plain],
    ['невидимый, обычное зрение', {}, 5, nothing, invisible],
    ['невидимый, тёмное зрение', darkvision, 5, nothing, invisible],
    ['невидимый, вибрация', { senses: { tremorsense: 60 } }, 5, nothing, invisible],
    ['невидимый, слепое 10 на 5', blindsight, 5, everything, invisible],
    ['невидимый, слепое 10 на 15', blindsight, 15, nothing, invisible],
    ['невидимый, истинное 60 на 30', truesight, 30, everything, invisible],
    ['ослеплённый', blinded, 5, nothing],
    ['ослеплённый, истинное 60 на 5', { ...blinded, ...truesight }, 5, nothing],
    ['ослеплённый, слепое 10 на 5', { ...blinded, ...blindsight }, 5, everything],
    ['ослеплённый, слепое 10 на 15', { ...blinded, ...blindsight }, 15, nothing],
  ]) assert.deepEqual(inLight(viewer, feet, seen), expected, name);
  assert.equal(look({}, 30), 'clear', 'без функции света ярко');
  assert.equal(look({ blinded: true }, 5, { light: () => 0 }, { id: 'eye', invisible: true }), 'clear', 'себя видно всегда');
  const field = { walls: [], board, light: () => 0 };
  assert.equal(sees({ id: 'eye', ...at(0) }, { id: 'goal', ...at(1) }, field), false);
  assert.equal(sees({ id: 'eye', ...at(0), ...darkvision }, { id: 'goal', ...at(1) }, field), true);
});

test('1.6: густой туман, стена, дверь и окно', () => {
  const fog = (...cells) => ({ heavy: new Set(cells.map(index)) });
  for (const [name, viewer, feet, field, expected] of [
    ['туман на цели', {}, 30, fog(cell(6)), false],
    ['туман на смотрящем', {}, 30, fog(cell(0)), false],
    ['туман посередине', {}, 30, fog(cell(3)), false],
    ['туман в стороне', {}, 30, fog(cell(3, 1), cell(7)), 'clear'],
    ['сосед в тумане', {}, 5, fog(cell(1)), false],
    ['туман, тёмное зрение', darkvision, 5, fog(cell(1)), false],
    ['туман, истинное зрение', truesight, 5, fog(cell(1)), false],
    ['туман, слепое зрение', blindsight, 5, fog(cell(1)), 'clear'],
  ]) assert.equal(look(viewer, feet, field), expected, name);
  const barrier = (kind, closed) => ({ walls: [{ kind, from: cell(1, 0), to: cell(1, 5), ...(closed === undefined ? {} : { closed }) }] });
  for (const viewer of [{}, darkvision, blindsight, truesight]) {
    assert.equal(look(viewer, 5, barrier('wall')), false);
    assert.equal(look(viewer, 5, barrier('door', true)), false);
    assert.equal(look(viewer, 5, barrier('door', false)), 'clear');
    assert.equal(look(viewer, 5, barrier('window', true)), 'clear');
  }
});

test('1.6: большую фигуру видно по лучшей из видимых клеток', () => {
  const large = { width: 2 }, bright = cell(5, 1);
  const light = c => index(c) === index(bright) ? 2 : 0;
  assert.equal(look({}, 20, { light }, large), 'clear');
  // Освещённая клетка в тумане: остаются тёмные.
  assert.equal(look({}, 20, { light, heavy: new Set([index(bright)]) }, large), false);
  assert.equal(look(darkvision, 20, { light, heavy: new Set([index(bright)]) }, large), 'dim');
  // Верхние клетки цели в тумане, нижнюю видно мимо него.
  assert.equal(look({}, 10, { heavy: new Set([cell(2), cell(3)].map(index)) }, large), 'clear');
  // Стена закрывает верхнюю клетку большого смотрящего, нижняя смотрит под ней.
  const walls = [{ kind: 'wall', from: cell(2.5, 0), to: cell(2.5, 1) }];
  assert.equal(look({}, 20, { walls }), false);
  assert.equal(look(large, 20, { walls }), 'clear');
});

test('1.6: фигура частично в густом тумане видна, если до неё есть линия мимо тумана', () => {
  const large = { width: 2 }, column = x => [cell(x), cell(x, 1)];
  for (const [name, viewer, seen, fog, expected] of [
    ['большой смотрящий, туман на дальнем столбце', large, {}, column(0), 'clear'],
    ['большой смотрящий, туман на ближнем столбце', large, {}, column(1), false],
    ['большой смотрящий весь в тумане', large, {}, [...column(0), ...column(1)], false],
    ['большая цель, туман на верхнем ряду', {}, large, [cell(4), cell(5)], 'clear'],
    ['большая цель, туман на ближнем столбце', {}, large, column(4), false],
    ['большая цель вся в тумане', {}, large, [...column(4), ...column(5)], false],
    ['истинное зрение, большая цель вся в тумане', truesight, large, [...column(4), ...column(5)], false],
  ]) assert.equal(look(viewer, 20, { heavy: new Set(fog.map(index)) }, seen), expected, name);
});

test('1.6: радиус чувства считается тем же счётом диагоналей, что и ход', () => {
  const goal = cell(2, 2), dark = { light: () => 0 };
  assert.equal(look(blindsight, 0, dark, goal), 'clear');
  assert.equal(look(blindsight, 0, { ...dark, alternating: true }, goal), false);
});

// ── Удар вслед ──
const orc = { id: 'orc', ...at(0), reaches: [5] };
const path = (...xs) => xs.map(x => cell(x));

test('1.9: у каждой атаки свой выход', () => {
  const beast = { ...orc, reaches: [10, 5] };
  assert.deepEqual(exits([beast], at(1), path(1, 2, 3, 4)), [
    { id: 'orc', reach: 5, from: cell(1), to: cell(2) },
    { id: 'orc', reach: 10, from: cell(2), to: cell(3) },
  ]);
  assert.deepEqual(exits([{ ...orc, reaches: [5, 5] }], at(1), path(1, 2, 3)), [{ id: 'orc', reach: 5, from: cell(1), to: cell(2) }]);
  assert.deepEqual(exits([{ ...orc, reaches: [] }], at(1), path(1, 2, 3)), []);
  // Вторая диагональ стоит 10 футов: один шаг выводит из обеих досягаемостей, большая первой.
  assert.deepEqual(exits([{ ...orc, reaches: [5, 10] }], at(1, 1), [cell(1, 1), cell(2, 2)], true), [
    { id: 'orc', reach: 10, from: cell(1, 1), to: cell(2, 2) },
    { id: 'orc', reach: 5, from: cell(1, 1), to: cell(2, 2) },
  ]);
});

test('1.12: проход внутри досягаемости не провоцирует', () => {
  const guard = { ...orc, ...cell(1, 1) }, around = [cell(0, 0), cell(1, 0), cell(2, 0), cell(2, 1)];
  assert.deepEqual(exits([guard], at(0), around), []);
  assert.deepEqual(exits([guard], at(0), []), []);
  assert.deepEqual(exits([guard], at(0), [cell(0)]), []);
});

test('1.1: первый выход от каждого, порядок по пути и по списку', () => {
  // Обход мимо второго врага: выход, возвращение в досягаемость и новый выход дают одну запись.
  const guard = { ...orc, ...cell(1, 2) }, route = [cell(0, 1), cell(1, 0), cell(2, 1), cell(1, 0)];
  assert.deepEqual(exits([guard], at(0, 1), route), [{ id: 'orc', reach: 5, from: cell(0, 1), to: cell(1, 0) }]);
  assert.deepEqual(exits([guard], at(0, 1), route.slice(1, 3)), []);
  // Герой бьёт вслед уходящему мобу так же.
  assert.deepEqual(exits([{ id: 'hero', ...at(0), reaches: [5] }], at(1, 1), [cell(1, 1), cell(2, 1)]), [{ id: 'hero', reach: 5, from: cell(1, 1), to: cell(2, 1) }]);
  const near = { ...orc, ...cell(1, 1) }, twin = { ...near, id: 'twin' }, far = { ...orc, id: 'far', ...cell(4, 1) };
  assert.deepEqual(exits([far, near, twin], at(0), path(0, 1, 2, 3, 4, 5, 6)).map(e => [e.id, e.to.x]), [['orc', 3], ['twin', 3], ['far', 6]]);
});

test('1.9: размер идущего и нулевая досягаемость', () => {
  // Большой идущий уходит, только когда уходят все его клетки.
  assert.deepEqual(exits([{ ...orc, ...cell(3, 1) }], at(0, 0, 2), [cell(2), cell(1), cell(0)]), [{ id: 'orc', reach: 5, from: cell(1), to: cell(0) }]);
  // Крохотный с досягаемостью 0 бьёт только из своей клетки.
  assert.deepEqual(exits([{ ...orc, ...cell(1), reaches: [0] }], at(0), path(0, 1, 2)), [{ id: 'orc', reach: 0, from: cell(1), to: cell(2) }]);
});
