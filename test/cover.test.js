// Укрытие по линиям. Номер в названии — правило из свода; страницы книг в исходниках.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverHelps, coverOf, coverParts, strongestCover } from '@garizs/dnd-core/geometry/cover';
import { cellsOf } from '@garizs/dnd-core/geometry/grid';

const at = (x, y, width = 1) => ({ x, y, width });
const item = (x, y, cover) => ({ ...at(x, y), cover });
const wall = (x, y, x2, y2, kind = 'wall', closed) => ({ kind, from: { x, y }, to: { x: x2, y: y2 }, ...(closed === undefined ? {} : { closed }) });
const cover = (from, to, walls = [], between = []) => coverOf({ walls, from, to, between });

test('3.3: существо на линии даёт половину, сколько бы их ни стояло', () => {
  assert.equal(cover(at(0, 0), at(2, 0)), 0);
  assert.equal(coverOf({ walls: [], from: at(0, 0), to: at(2, 0) }), 0);
  assert.equal(cover(at(0, 0), at(2, 0), [], [{ id: 'ally', ...at(1, 0) }]), 2);
  assert.equal(cover(at(0, 0), at(2, 0), [], [{ id: 'enemy', ...at(1, 0) }]), 2);
  assert.equal(cover(at(0, 0), at(3, 0), [], [at(1, 0), at(2, 0)]), 2);
  // По диагонали существо закрывает не меньше трёх линий от любого угла, но даёт ту же половину.
  assert.equal(cover(at(0, 0), at(2, 2), [], [at(1, 1)]), 2);
  // Стоит в стороне.
  assert.equal(cover(at(0, 0), at(2, 0), [], [at(1, 1)]), 0);
});

test('3.3: стена закрывает линии, которые пересекает внутри', () => {
  // Атакующий (0,1), цель (3,0): углы 0,01 и 0,99 по x, 1,01 и 1,99 по y; у цели 3,01 и 3,99, 0,01 и 0,99.
  // Высота линии на x = 2 из угла (0,99; 1,99):
  //   к (3,01; 0,01): 1,99 − 1,98 · 1,01 / 2,02 = 1,00    к (3,01; 0,99): 1,99 − 1,00 · 1,01 / 2,02 = 1,49
  //   к (3,99; 0,01): 1,99 − 1,98 · 1,01 / 3,00 = 1,32    к (3,99; 0,99): 1,99 − 1,00 · 1,01 / 3,00 = 1,65
  // Стена до y = 1: первая линия задела кончик, закрытых 0.
  assert.equal(cover(at(0, 1), at(3, 0), [wall(2, 0, 2, 1)]), 0);
  // До y = 1,4: закрыты 1,00 и 1,32, две линии.
  assert.equal(cover(at(0, 1), at(3, 0), [wall(2, 0, 2, 1.4)]), 2);
  // До y = 1,5: закрыты 1,00, 1,32 и 1,49, ровно три. Из других углов закрыты все четыре:
  //   (0,01; 1,99) — 0,68, 1,33, 1,00, 1,49; из углов с y = 1,01 все линии не выше 1,01.
  assert.equal(cover(at(0, 1), at(3, 0), [wall(2, 0, 2, 1.5)]), 5);
  // Стена из двух кусков закрывает так же, хотя линия проходит точно через стык.
  assert.equal(cover(at(0, 1), at(3, 0), [wall(2, 1, 2, 0), wall(2, 1, 2, 1.5)]), 5);
  // До y = 2 закрыты все четыре: полного укрытия здесь нет, ответ 5.
  assert.equal(cover(at(0, 1), at(3, 0), [wall(2, 0, 2, 2)]), 5);
});

test('3.3: закрытая дверь и окно закрывают как стена, открытая дверь не мешает', () => {
  const doorway = (kind, closed) => cover(at(0, 0), at(3, 0), [wall(2, -1, 2, 2, kind, closed)]);
  assert.deepEqual([doorway('wall'), doorway('door', true), doorway('window', true), doorway('door', false)], [5, 5, 5, 0]);
});

test('3.3: линии существ не добавляют стене до трёх четвертей', () => {
  // Стена до 1,4 закрывает две линии лучшего угла, существо у самой цели добавляет остальные.
  const walls = [wall(2, 0, 2, 1.4)], close = [at(2, 0), at(2, 1)];
  assert.equal(cover(at(0, 1), at(3, 0), walls, close), 2);
  assert.equal(cover(at(0, 1), at(3, 0), walls, close.map(o => ({ ...o, cover: 5 }))), 5);
});

test('3.3: линии, закрытые стеной и предметом, считаются вместе', () => {
  // Из лучшего угла (0,99; 1,99) стена до 1,4 закрывает линии к (3,01; 0,01) и (3,99; 0,01).
  // Предмет (3,1) закрывает третью, к (3,99; 0,99): на x = 3,05 она на высоте 1,99 − 1,00 · 2,06 / 3,00 = 1,30.
  const walls = [wall(2, 0, 2, 1.4)], from = at(0, 1), to = at(3, 0);
  assert.equal(cover(from, to, walls, [item(3, 1, 5)]), 5);
  assert.equal(cover(from, to, walls), 2);
  assert.equal(cover(from, to, [], [item(3, 1, 5)]), 0);
  assert.equal(cover(from, to, walls, [at(3, 1)]), 2);
  // Предмет (2,0) закрывает те же две линии, что и стена: дважды они не считаются.
  assert.equal(cover(from, to, [], [item(2, 0, 5)]), 2);
  assert.equal(cover(from, to, walls, [item(2, 0, 5)]), 2);
});

test('3.1: действует только сильнейшее укрытие', () => {
  const both = [item(1, 1), item(2, 2, 5)];
  assert.equal(cover(at(0, 0), at(3, 3), [], both.slice(0, 1)), 2);
  assert.equal(cover(at(0, 0), at(3, 3), [], both.slice(1)), 5);
  assert.equal(cover(at(0, 0), at(3, 3), [], both), 5);
  assert.deepEqual([strongestCover(), strongestCover(0, 2), strongestCover(2, 5, 2), strongestCover(2, 2)], [0, 2, 5, 2]);
  assert.deepEqual([0, 2, 5].map(coverParts), [[], [{ label: 'Укрытие ½', value: 2 }], [{ label: 'Укрытие ¾', value: 5 }]]);
});

test('3.3: ряд вдоль стены и коридор в одну клетку укрытия не дают', () => {
  const corridor = [wall(0, 0, 12, 0), wall(0, 1, 12, 1)];
  assert.equal(cover(at(0, 0), at(8, 0), corridor), 0);
  assert.equal(cover(at(0, 0), at(8, 0), corridor.slice(1)), 0);
  assert.equal(cover(at(0, 0, 2), at(8, 0, 2), [wall(0, 2, 12, 2)]), 0);
});

test('3.3: сквозь столб по диагонали не видно', () => {
  // Из (0,99; 0,99) линии к (4,01; 4,01) и (4,99; 4,99) идут точно через углы столба (2,2) и (3,3), остальные две — через его стены.
  const sides = [wall(2, 2, 3, 2), wall(3, 2, 3, 3), wall(3, 3, 2, 3), wall(2, 3, 2, 2)];
  assert.equal(cover(at(0, 0), at(4, 4), sides), 5);
  // Угол из двух стен: линия задела его снаружи, обе стены по одну сторону.
  assert.equal(cover(at(0, 1), at(3, 0), [wall(2, 1, 2, 0), wall(2, 1, 1, 0)]), 0);
  // Стена, по которой идёт линия, соединяет преграды по обе стороны от неё.
  const along = [wall(1.5, 1.5, 2.5, 2.5)], jog = [...along, wall(1.5, 1.5, 9, 1.5), wall(2.5, 2.5, -5, 2.5)];
  assert.equal(cover(at(0, 0), at(4, 4), along), 0);
  assert.equal(cover(at(0, 0), at(4, 4), jog), 5);
});

test('3.3: Большой выбирает лучший угол своего места и лучшую клетку Большой цели', () => {
  const ally = [at(2, 0)], big = at(0, 0, 2), target = at(5, 0);
  assert.equal(cover(big, target, [], ally), 0);
  assert.deepEqual(cellsOf(big).map(c => cover({ ...c, width: 1 }, target, [], ally)), [2, 2, 0, 0]);
  assert.equal(cover(at(0, 0), at(4, 0), [], ally), 2);
  assert.equal(cover(at(0, 0), at(4, 0, 2), [], ally), 0);
  // Углы Большого — углы всего квадрата, поэтому Средний на одной из его клеток может видеть лучше.
  // Прорезь в стене x = 3 от 0,4 до 1,1, цель (4,0). Высота линий на x = 3 к (4,01; 0,01), (4,01; 0,99), (4,99; 0,01), (4,99; 0,99):
  //   Большой: из (0,01; 0,01) — 0,01, 0,74, 0,01, 0,60, закрыты две; из (0,01; 1,99) — 0,51, 1,24, 0,80, 1,39, закрыты две;
  //            из (1,99; 0,01) — 0,01, 0,50, 0,01, 0,34 и из (1,99; 1,99) — 1,00, 1,49, 1,32, 1,65, закрыты три.
  //   Средний (1,0) из (1,99; 0,99) — 0,50, 0,99, 0,66, 0,99, все свободны.
  const slit = [wall(3, -9, 3, 0.4), wall(3, 1.1, 3, 9)];
  assert.equal(cover(big, at(4, 0), slit), 2);
  assert.equal(cover(at(1, 0), at(4, 0), slit), 0);
});

test('3.1, 3.7: укрытие от точки области помогает спасброску Ловкости', () => {
  // Линии к (6,01; 3,99) и (6,99; 3,99) идут через существо, две верхние — по его краю.
  assert.equal(cover({ point: { x: 3, y: 3 } }, at(6, 3), [], [at(4, 3)]), 2);
  assert.equal(cover({ point: { x: 3, y: 3 } }, at(6, 3)), 0);
  assert.equal(coverHelps({ save: 'dex' }), true);
  assert.equal(coverHelps({ save: 'con' }), false);
  assert.equal(coverHelps({ save: 'dex' }, true), false);
  assert.equal(coverHelps({ save: 'dex' }, false), true);
  assert.deepEqual([coverHelps('attack'), coverHelps('attack', true)], [true, false]);
});

// ── Перебор ──
let seed = 20261223;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
const pick = list => list[rnd(list.length)];
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Половина стен по линиям сетки, остальные под углом с дробными концами.
function randomWall() {
  const kind = pick(['wall', 'wall', 'door', 'window']), closed = kind === 'wall' ? undefined : rnd(3) > 0;
  const x = rnd(11), y = rnd(11), length = 1 + rnd(4);
  if (rnd(2)) return rnd(2) ? wall(x, y, x + length, y, kind, closed) : wall(x, y, x, y + length, kind, closed);
  return wall(rnd(1000) / 100, rnd(1000) / 100, rnd(1000) / 100, rnd(1000) / 100, kind, closed);
}
const randomBarrier = () => ({ ...at(rnd(10), rnd(10), 1 + rnd(2)), ...(rnd(3) ? {} : { cover: pick([2, 5]) }) });

test('3.1–3.3: 1 000 случайных полей — порядок не важен, лишнее препятствие укрытие не уменьшает', () => {
  const seen = { 0: 0, 2: 0, 5: 0 };
  for (let i = 0; i < 1000; i++) {
    const from = rnd(4) ? at(rnd(9), rnd(9), 1 + rnd(3)) : { point: { x: rnd(11), y: rnd(11) } }, to = at(rnd(9), rnd(9), 1 + rnd(3));
    const walls = Array.from({ length: rnd(7) }, randomWall), between = Array.from({ length: rnd(4) }, randomBarrier);
    const say = JSON.stringify({ from, to, walls, between }), result = cover(from, to, walls, between);
    assert.ok(result in seen, say);
    seen[result]++;
    const turned = walls.map(w => rnd(2) ? w : { ...w, from: w.to, to: w.from });
    assert.equal(cover(from, to, shuffle(turned), shuffle(between)), result, say);
    assert.ok(cover(from, to, [...walls, randomWall()], between) >= result, say);
    assert.ok(cover(from, to, walls, [...between, randomBarrier()]) >= result, say);
  }
  // Перебор задел все три ответа.
  assert.ok(Object.values(seen).every(n => n >= 50), JSON.stringify(seen));
});
