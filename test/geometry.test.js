// Сетка, стены и клетки области. Номер в названии — правило из свода; страницы книг в исходниках.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aimArea, areaCells, areaPolygon, cubeAngle, cubeAt, cubeFrom, cubeMiddle, effectCells, lineAway, lineBetween, lineFrom, placeArea, plainCube, sourceCell } from '@garizs/dnd-core/geometry/areas';
import { lookAt } from '@garizs/dnd-core/geometry/open';
import { cellsOf, contains, coord, distance, fits, gap, gapToPoint, inBounds, overlaps, samePoint, sizeRank, sizes, spanOf, trace } from '@garizs/dnd-core/geometry/grid';
import { blockedStep, clipWall, compileWalls, lineOfSight } from '@garizs/dnd-core/geometry/walls';

const board = { cols: 16, rows: 9 };
const at = (x, y, width = 1) => ({ x, y, width });
const wall = (x, y, x2, y2, kind = 'wall', closed) => ({ kind, from: { x, y }, to: { x: x2, y: y2 }, ...(closed === undefined ? {} : { closed }) });
const area = (kind, x, y, size, more) => ({ kind, origin: { x, y }, size, width: 5, angle: 0, ...more });
const names = cells => cells.map(coord).join(' ');
const cells = a => names(areaCells(a, board));
const has = (list, x, y) => list.some(c => c.x === x && c.y === y);

const sphere = area('sphere', 4, 4, 10), cone = area('cone', 4, 4, 15), cube = area('cube', 4, 4, 10), line = area('line', 4, 4, 10);

test('7.24: круг задевает клетку, закрытую хотя бы наполовину', () => {
  // 4 × 4 без угловых: в угловой закрыто 0,32.
  for (const a of [sphere, { ...sphere, kind: 'cylinder', angle: 36.5, width: 999 }]) {
    assert.deepEqual(areaPolygon(a), []);
    assert.equal(cells(a), 'D3 E3 C4 D4 E4 F4 C5 D5 E5 F5 D6 E6');
  }
  // При 8 футах центр F5 внутри круга, но закрыто только 48,87 %.
  assert.equal(cells({ ...sphere, size: 8 }), 'D4 E4 D5 E5');
  assert.match(cells({ ...sphere, size: 9 }), /F5/);
  // Четверть круга такого радиуса закрывает ровно половину клетки.
  const threshold = 5 * Math.sqrt(2 / Math.PI);
  assert.equal(cells({ ...sphere, size: threshold }), 'D4 E4 D5 E5');
  assert.equal(cells({ ...sphere, size: threshold - 0.001 }), '');
});

test('7.24: ширина конуса равна расстоянию, касание углом не в счёт', () => {
  assert.deepEqual(areaPolygon(cone), [{ x: 4, y: 4 }, { x: 7, y: 2.5 }, { x: 7, y: 5.5 }]);
  assert.equal(cells(cone), 'G3 E4 F4 G4 E5 F5 G5 G6');
  assert.equal(cells({ ...cone, angle: 45 }), 'E5 F5 G5 E6 F6 G6 H6 E7 F7 G7 F8');
  const angle = Math.atan(0.5) * 180 / Math.PI;
  assert.equal(cells({ ...cone, angle }), 'E5 F5 G5 H5 E6 F6 G6 F7 G7');
  assert.match(cells({ ...cone, angle: angle - 0.001 }), /E4/);
});

test('7.24: точка куба и линии стоит на ближней стороне', () => {
  assert.deepEqual(areaPolygon(cube), [{ x: 4, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 5 }, { x: 4, y: 5 }]);
  assert.deepEqual([0, 90, 180, 270].map(angle => cells({ ...cube, angle })), ['E4 F4 E5 F5', 'D5 E5 D6 E6', 'C4 D4 C5 D5', 'D3 E3 D4 E4']);
  // Линия в 5 футов сдвинута на полклетки, в 10 точка стоит в середине стороны.
  assert.deepEqual(areaPolygon(line), [{ x: 4, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }, { x: 4, y: 5 }]);
  assert.deepEqual(areaPolygon({ ...line, width: 10 }), [{ x: 4, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 5 }, { x: 4, y: 5 }]);
});

// Ширина линии 5 футов — один ряд, 10 футов — два. PHB RU, с. 204.
test('7.24: линия вдоль сетки задевает столько рядов, сколько в её ширине', () => {
  const ways = [0, 90, 180, 270];
  assert.deepEqual(ways.map(angle => cells({ ...line, angle })), ['E5 F5', 'D5 D6', 'C4 D4', 'E3 E4']);
  assert.deepEqual([359.999, 89.999, 179.999, 269.999].map(angle => cells({ ...line, angle })), ['E4 F4', 'E5 E6', 'C5 D5', 'D3 D4']);
  assert.deepEqual(ways.map(angle => cells({ ...line, angle, width: 10 })), ['E4 F4 E5 F5', 'D5 E5 D6 E6', 'C4 D4 C5 D5', 'D3 E3 D4 E4']);
  assert.equal(cells({ ...line, size: 5, width: 15 }), 'E4 E5 E6');
  // Уже клетки — всё равно ряд, начатая вторая клетка — уже два.
  assert.equal(cells({ ...line, size: 10, width: 1 }), 'E5 F5');
  assert.equal(cells({ ...line, width: 8 }), 'E4 F4 E5 F5');
});

test('7.24: косая линия идёт по своим клеткам без пропусков и без лишнего ряда', () => {
  assert.equal(cells({ ...line, size: 20, angle: 45 }), 'E5 F6 G7');
  assert.equal(cells({ ...line, size: 20, angle: 225 }), 'B2 C3 D4');
  assert.equal(cells({ ...line, size: 30, angle: Math.atan(0.5) * 180 / Math.PI }), 'E5 F5 F6 G6 H6 H7 I7');
  assert.equal(cells({ ...line, size: 15, width: 10, angle: 45 }), 'E4 D5 E5 F5 E6 F6 G6 F7');
  // Небольшой поворот второго ряда не добавляет: молния просто переходит из ряда в ряд.
  assert.equal(cells({ ...line, size: 50, angle: 5 }), 'E5 F5 G5 H5 I5 J5 K6 L6 M6 N6');
  const big = { cols: 60, rows: 60 }, middle = 30;
  for (const width of [5, 10, 15, 1]) for (let angle = 0; angle < 360; angle += 1.5) {
    const a = { ...line, size: 100, width, angle, origin: { x: middle, y: middle } }, list = areaCells(a, big), way = angle * Math.PI / 180;
    const [dx, dy] = [Math.cos(way), Math.sin(way)], across = Math.abs(dx) > Math.abs(dy) - 1e-9, rows = Math.max(1, width / 5);
    const lines = Map.groupBy(list, c => across ? c.x : c.y), steps = [...lines.keys()].sort((p, q) => p - q);
    // Ни одного пустого столбца, а в столбце клетки подряд и не больше, чем даёт наклон.
    assert.equal(steps.at(-1) - steps[0] + 1, steps.length);
    for (const own of lines.values()) {
      const at = own.map(c => across ? c.y : c.x).sort((p, q) => p - q);
      assert.equal(at.at(-1) - at[0] + 1, at.length);
      assert.ok(at.length <= Math.floor(rows * Math.SQRT2 + 1e-9) + 1);
    }
    // Точка лежит на ближней стороне, за неё линия назад не заходит.
    const [p, , , q] = areaPolygon(a), side = Math.hypot(q.x - p.x, q.y - p.y);
    assert.ok(Math.abs(Math.hypot(p.x - middle, p.y - middle) + Math.hypot(q.x - middle, q.y - middle) - side) < 1e-9 || width < 5);
    assert.ok(list.every(c => (c.x + 0.5 - middle) * dx + (c.y + 0.5 - middle) * dy > -1e-9));
  }
});

test('7.24: линия от существа достаёт до клетки, куда показали, самого существа не задевает', () => {
  const bolt = (me, to, more) => ({ ...line, size: 100, ...more, ...lineFrom(me, { size: 100, width: 5, ...more }, to) }), middle = (x, y) => ({ x: x + 0.5, y: y + 0.5 }), me = at(7, 4);
  const row = (n, from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCharCode(65 + from + i) + n).join(' ');
  assert.equal(cells(bolt(me, middle(12, 4))), row(5, 8, 15));
  assert.equal(cells(bolt(me, middle(0, 4))), row(5, 0, 6));
  assert.equal(cells(bolt(me, middle(7, 8))), 'H6 H7 H8 H9');
  assert.equal(cells(bolt(me, middle(7, 0))), 'H1 H2 H3 H4');
  assert.equal(cells(bolt(me, middle(8, 5))), 'I6 J7 K8 L9');
  // Рядом и с дальнего конца показана одна и та же линия, дрожь внутри клетки её не меняет.
  assert.deepEqual(bolt(me, middle(8, 4)), bolt(me, { x: 13.9, y: 4.1 }));
  // Большой дракон дышит вдоль того из своих рядов, куда показали.
  const dragon = at(8, 3, 2);
  assert.deepEqual([3, 4].map(y => cells(bolt(dragon, middle(1, y), { size: 30 }))), [row(4, 2, 7), row(5, 2, 7)]);
  assert.equal(cells(bolt(dragon, { x: 2, y: 4 }, { size: 30, width: 10 })), row(4, 2, 7) + ' ' + row(5, 2, 7));
  for (const width of [5, 10, 15]) for (const caster of [me, at(6, 3, 2), at(6, 3, 3), at(5, 2, 4), at(0, 0), at(15, 8)]) {
    const near = cellsOf(caster);
    for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) {
      const own = has(near, x, y), area = bolt(caster, middle(x, y), { width }), hit = areaCells(area, board), { origin } = area;
      assert.ok(!near.some(c => has(hit, c.x, c.y)), `${width} ${caster.width}: ${x},${y}`);
      assert.ok(origin.x >= caster.x && origin.x <= caster.x + caster.width && origin.y >= caster.y && origin.y <= caster.y + caster.width);
      if (!own) assert.ok(has(hit, x, y), `${width} ${caster.width}: ${x},${y}`);
    }
  }
});

test('7.24: линия от точки на карте ложится на ту клетку, куда показали', () => {
  const drawn = (from, to, width = 5, angle = 30) => ({ ...line, size: 100, width, ...lineBetween(width, from, to, angle) }), start = { x: 4.4, y: 4.7 };
  assert.equal(cells(drawn(start, { x: 9.9, y: 4.1 })), 'E5 F5 G5 H5 I5 J5 K5 L5 M5 N5 O5 P5');
  assert.equal(cells(drawn(start, { x: 0.1, y: 4.9 })), 'A5 B5 C5 D5 E5');
  assert.equal(cells(drawn(start, { x: 4.9, y: 8 })), 'E5 E6 E7 E8 E9');
  assert.equal(cells(drawn(start, { x: 4.1, y: 0 })), 'E1 E2 E3 E4 E5');
  assert.equal(cells(drawn(start, { x: 2.5, y: 2.5 })), 'A1 B2 C3 D4 E5');
  // Два ряда идут от пересечения к пересечению. Без направления остаётся прежний угол.
  assert.deepEqual(lineBetween(10, start, { x: 9.2, y: 5.3 }, 30), { origin: { x: 4, y: 5 }, angle: 0 });
  assert.deepEqual([5, 10].map(width => lineBetween(width, start, { x: 4.2, y: 4.8 }, 200)), [{ origin: { x: 5, y: 5 }, angle: 200 }, { origin: { x: 4, y: 5 }, angle: 200 }]);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) for (const width of [5, 15]) {
    const hit = areaCells(drawn(start, { x: x + 0.5, y: y + 0.5 }, width), board);
    assert.ok(has(hit, 4, 4) && has(hit, x, y), `${width}: ${x},${y}`);
  }
  // Без протяжки линия начинается с клетки под пальцем и смотрит от заклинателя.
  const away = (x, y) => cells({ ...line, ...lineAway(at(2, 4), 5, { x, y }, 90) });
  assert.deepEqual([away(6.2, 4.9), away(2.5, 6.5), away(0.5, 4.5), away(2.5, 1.5), away(4.5, 6.5), away(2.5, 4.5)], ['G5 H5', 'C7 C8', 'A5', 'C1 C2', 'E7', 'C5 C6']);
});

test('7.24, 3.5: стена поперёк линии её обрывает, а стена вдоль ряда не мешает', () => {
  const me = at(2, 4), bolt = { ...line, size: 100, ...lineFrom(me, { size: 100, width: 5 }, { x: 12.5, y: 4.5 }) };
  const shot = (...walls) => names(effectCells(walls, aimArea(walls, me, bolt), board));
  assert.equal(shot(wall(8, 0, 8, 9)), 'D5 E5 F5 G5 H5');
  // Коридор в одну клетку.
  assert.equal(shot(wall(0, 4, 16, 4), wall(0, 5, 16, 5), wall(7, 4, 7, 5)), 'D5 E5 F5 G5');
});

// Точка куба лежит где угодно на его стороне: 15 футов — 3 на 3 клетки, задетых половинок нет. PHB RU, с. 204.
test('7.24: куб ложится по клеткам при любой стороне и любом угле', () => {
  const wave = { ...cube, size: 15 }, box = a => {
    const list = areaCells(a, board), xs = list.map(c => c.x), ys = list.map(c => c.y), [x, y] = [Math.min(...xs), Math.min(...ys)];
    assert.equal(list.length, (Math.max(...xs) - x + 1) * (Math.max(...ys) - y + 1));
    return [x, y, Math.max(...xs) - x + 1, Math.max(...ys) - y + 1];
  };
  // Угол клонится по часовой стрелке или стоит ровно — куб сдвинут туда же, против стрелки — в другую сторону.
  assert.deepEqual([0, 90, 180, 270].map(angle => box({ ...wave, angle })), [[4, 3, 3, 3], [2, 4, 3, 3], [1, 2, 3, 3], [3, 1, 3, 3]]);
  assert.deepEqual([359, 89, 179, 269].map(angle => box({ ...wave, angle })), [[4, 2, 3, 3], [3, 4, 3, 3], [1, 3, 3, 3], [2, 1, 3, 3]]);
  // Диагональ: куб лежит вдоль сетки по обе стороны от неё.
  assert.deepEqual([44, 45, 134, 135].map(angle => box({ ...wave, angle })), [[4, 3, 3, 3], [3, 4, 3, 3], [2, 4, 3, 3], [1, 3, 3, 3]]);
  for (let feet = 5; feet <= 45; feet += 5) for (let angle = 0; angle < 360; angle += 7) {
    const a = { ...cube, size: feet, angle, origin: { x: 20, y: 20 } }, list = areaCells(a, { cols: 40, rows: 40 }), corners = areaPolygon(a);
    assert.equal(list.length, (feet / 5) ** 2);
    assert.ok(corners.every(p => Math.abs(p.x - Math.round(p.x)) < 1e-9 && Math.abs(p.y - Math.round(p.y)) < 1e-9));
    // Точка куба остаётся на его стороне, а прямой угол к середине описывает тот же куб.
    assert.ok(Math.min(...corners.map(p => p.x)) <= 20 && Math.max(...corners.map(p => p.x)) >= 20 && Math.min(...corners.map(p => p.y)) <= 20 && Math.max(...corners.map(p => p.y)) >= 20);
    assert.deepEqual(areaCells({ ...a, angle: cubeAngle(feet, angle) }, { cols: 40, rows: 40 }), list);
  }
  // У края карты куб обрезан, целые клетки остаются.
  assert.deepEqual(box({ ...wave, origin: { x: 14, y: 0 } }), [14, 0, 2, 2]);
  // Большой куб: угол к середине не съедает сдвиг.
  assert.ok(cubeAngle(995, 359) > 359.5 && cubeAngle(995, 0) < 0.5);
});

test('7.24: куб от существа стоит вплотную, самого существа не задевает и достаёт до клетки, куда показали', () => {
  const wave = (me, to, size = 15) => ({ ...cube, size, ...cubeFrom(me, size, to) }), me = at(7, 4), middle = (x, y) => ({ x: x + 0.5, y: y + 0.5 });
  assert.deepEqual([middle(12, 4), middle(7, 8), middle(2, 4), middle(7, 0)].map(to => cells(wave(me, to))),
    ['I4 J4 K4 I5 J5 K5 I6 J6 K6', 'G6 H6 I6 G7 H7 I7 G8 H8 I8', 'E4 F4 G4 E5 F5 G5 E6 F6 G6', 'G2 H2 I2 G3 H3 I3 G4 H4 I4']);
  for (const [caster, size] of [[me, 15], [me, 10], [me, 5], [at(6, 3, 2), 15], [at(6, 3, 3), 15], [at(6, 3, 2), 10]]) {
    const near = cellsOf(caster), length = size / 5, w = caster.width;
    for (let x = 0; x < 16; x++) for (let y = 0; y < 9; y++) {
      if (has(near, x, y)) continue;
      const hit = areaCells(wave(caster, middle(x, y), size), board);
      assert.ok(!near.some(c => has(hit, c.x, c.y)));
      // Куб касается стороны существа, поэтому сбоку он уходит не дальше своей длины.
      const [far, aside] = [Math.max(caster.x - x, x - caster.x - w + 1), Math.max(caster.y - y, y - caster.y - w + 1)].sort((a, b) => b - a);
      if (far <= length && aside <= Math.floor(length / 2 + 0.5)) assert.ok(has(hit, x, y), `${w} ${size}: ${x},${y}`);
    }
  }
});

test('7.24, 3.5: стена поперёк куба прячет от его точки', () => {
  const wave = { ...cube, size: 15 }, walls = [wall(5, 0, 5, 9)];
  assert.equal(names(effectCells(walls, wave, board)), 'E4 E5 E6');
  assert.equal(names(effectCells([wall(4, 5, 9, 5)], wave, board)), 'E4 F4 G4 E5 F5 G5');
  assert.equal(names(effectCells([], wave, board)), 'E4 F4 G4 E5 F5 G5 E6 F6 G6');
});

// Точку на грани выбирает заклинатель, PHB RU, с. 204: один и тот же куб задевает одних и тех же, от какой бы точки его ни задали.
test('7.24, 3.5: конец стены у одной из двух точек не гасит куб', () => {
  const me = at(8, 4), wave = { ...cube, size: 15 }, hit = (walls, more, caster = me) => names(effectCells(walls, aimArea(walls, caster, { ...wave, ...more }), board));
  const twins = [{ origin: { x: 9, y: 4 }, angle: 0 }, { origin: { x: 9, y: 5 }, angle: 359 }], all = 'J4 K4 L4 J5 K5 L5 J6 K6 L6';
  for (const twin of twins) {
    // Стена до угла клетки сверху, снизу и проход шириной в клетку.
    for (const walls of [[wall(9, 0, 9, 4)], [wall(9, 5, 9, 9)], [wall(9, 0, 9, 4), wall(9, 5, 9, 9)]]) assert.equal(hit(walls, twin), all);
    // Стена закрыла половину стороны: точка берётся на свободной половине.
    assert.match(hit([wall(9, 4.5, 9, 9)], twin), /J4.*J5/);
    // Стена перед самым заклинателем не пускает никуда.
    assert.equal(hit([wall(9, 0, 9, 9)], twin), '');
  }
  // Сбоку от заклинателя середина грани не его: за стену перед собой он так не достанет.
  assert.ok(!hit([wall(9, 0, 9, 5)], { origin: { x: 9, y: 5 }, angle: 0 }).includes('J5'));
  // Издали тоже: обе записи куба за концом стены одинаковы.
  const far = [{ origin: { x: 11, y: 4 }, angle: 0 }, { origin: { x: 11, y: 5 }, angle: 359 }].map(twin => hit([wall(11, 5, 11, 9)], twin, at(5, 4)));
  assert.deepEqual(far, ['L4 M4 N4 L5 M5 N5 L6 M6 N6', 'L4 M4 N4 L5 M5 N5 L6 M6 N6']);
  // Линия вдоль ряда, широкая и узкая, одинаково зеркальна.
  const bolt = (walls, width) => names(effectCells(walls, aimArea(walls, me, { ...line, size: 10, width, origin: { x: 9, y: 4 } }), board));
  assert.deepEqual([[wall(9, 0, 9, 4)], [wall(9, 5, 9, 9)]].map(walls => [bolt(walls, 5), bolt(walls, 15)]), Array(2).fill(['J5 K5', 'J4 K4 J5 K5 J6 K6']));
});

// Одна и та же фигура при любых стенах по сетке: обе записи куба от заклинателя дают одни и те же клетки.
test('7.24, 3.5: две записи одного куба совпадают на случайных полях', () => {
  let seed = 7;
  const rnd = n => (seed = seed * 16807 % 2147483647) % n, me = at(8, 4);
  for (let i = 0; i < 400; i++) {
    const walls = Array.from({ length: 1 + rnd(6) }, () => { const x = 5 + rnd(8), y = 1 + rnd(7), long = 1 + rnd(3); return rnd(2) ? wall(x, y, x, y + long) : wall(x, y, x + long, y); });
    for (const [x, y, x2, y2, angle] of [[9, 4, 9, 5, 0], [9, 5, 8, 5, 90], [8, 5, 8, 4, 180], [8, 4, 9, 4, 270]]) {
      const cells = [[x, y, angle], [x2, y2, (angle + 359) % 360]].map(([x, y, angle]) => {
        const area = aimArea(walls, me, { ...cube, size: 15, origin: { x, y }, angle });
        return area && names(effectCells(walls, area, board));
      });
      assert.equal(cells[0], cells[1], JSON.stringify([walls, angle]));
    }
  }
});

// PHB RU, с. 204: точку на грани куба и на ближнем краю линии выбирает заклинатель, до неё нужна свободная линия.
test('7.24, 3.5: кого заклинатель видит, того он достаёт кубом и линией', () => {
  const field = { cols: 18, rows: 14 };
  let seed = 41, seen = 0, shut = 0, cut = 0;
  const rnd = n => (seed = seed * 16807 % 2147483647) % n;
  for (let i = 0; i < 500; i++) {
    const me = at(5 + rnd(6), 4 + rnd(5), [1, 1, 2, 3][rnd(4)]), foe = at(rnd(18), rnd(14)), near = cellsOf(me), goal = { x: foe.x + 0.5, y: foe.y + 0.5 };
    const walls = Array.from({ length: 1 + rnd(3) }, () => { const x = 3 + rnd(12), y = 2 + rnd(9), long = 1 + rnd(4); return rnd(2) ? wall(x, y, x, y + long) : wall(x, y, x + long, y); });
    if (near.some(c => c.x === foe.x && c.y === foe.y)) continue;
    const say = JSON.stringify({ me, foe, walls }), far = gap(me, foe), hit = (area, by = me) => { const aimed = aimArea(walls, by, area, field); return aimed ? effectCells(walls, aimed, field) : []; };
    const bolt = width => ({ ...line, size: 100, width, ...lineFrom(me, { size: 100, width }, goal, { walls, board: field }) }), cubes = [5, 15, 20].map(size => ({ ...cube, size, ...cubeAt(me, size, goal, { walls, board: field }) }));
    const shapes = [...far <= 40 ? [bolt(5), bolt(10)] : [], ...cubes, ...far <= 10 ? [15, 20].map(size => ({ ...cube, size, ...cubeFrom(me, size, goal, { walls, board: field }) })) : []];
    if (near.some(c => lineOfSight(walls, c, foe, true))) {
      seen++;
      for (const area of shapes) assert.ok(has(hit(area), foe.x, foe.y), say + JSON.stringify(area));
    }
    // Один куб записан от всех четырёх сторон и от обеих точек на каждой.
    const all = [0, 359, 90, 89, 180, 179, 270, 269].flatMap(lean => [5, 15, 25].map(size => [size, lean]));
    const spots = new Map(), told = new Set();
    for (const [size, lean] of all) {
      const m = cubeMiddle(size, cubeAngle(size, lean)), from = { x: foe.x + 0.5 - m.x, y: foe.y + 0.5 - m.y }, hits = names(hit({ ...cube, size, angle: cubeAngle(size, lean), origin: from }));
      assert.equal(spots.get(size) ?? hits, hits, say + size + ' ' + lean);
      spots.set(size, hits);
      if (size === 15) told.add(JSON.stringify(plainCube({ ...cube, size, angle: cubeAngle(size, lean), origin: from })));
      cut += hits.split(' ').length < size * size / 25;
    }
    assert.equal(told.size, 1, 'запись куба выдаёт, от какой стороны его ставили');
    // Стена от края до края: за неё не бьёт ничего.
    const x = me.x + me.width + 1 + rnd(3), across = [...walls, wall(x, 0, x, field.rows)];
    for (const area of shapes) {
      const aimed = aimArea(across, me, area, field), past = aimed ? effectCells(across, aimed, field).filter(c => c.x >= x) : [];
      assert.deepEqual(past, [], say + JSON.stringify(area));
      shut++;
    }
  }
  assert.ok(seen > 200 && shut > 1000 && cut > 300, `${seen} ${shut} ${cut}`);
});

// Клетки считаются по теням стен целыми строками. Ответ обязан совпасть с лучом на каждую клетку, как он описан в PHB RU, с. 204.
test('7.24: тени стен дают те же клетки, что луч на каждую', () => {
  let seed = 97, open = 0, shut = 0;
  const rnd = n => (seed = seed * 16807 % 2147483647) % n, spot = () => ({ x: rnd(4) ? rnd(41) : rnd(40000) / 1000, y: rnd(4) ? rnd(31) : rnd(30000) / 1000 });
  for (let i = 0; i < 150; i++) {
    const field = { cols: 33 + rnd(8), rows: 20 + rnd(10) }, walls = Array.from({ length: 12 }, () => { const a = spot(), b = rnd(3) ? { x: a.x + rnd(6), y: a.y } : rnd(2) ? { x: a.x, y: a.y + 1 + rnd(6) } : spot(); return wall(a.x, a.y, b.x, b.y); }).filter(w => w.from.x !== w.to.x || w.from.y !== w.to.y);
    const look = lookAt(walls, { left: 0, top: 0, right: 42, bottom: 32 }, field);
    for (let n = 0; n < 6; n++) {
      const at = [{ x: rnd(field.cols), y: rnd(field.rows) }, { x: rnd(2 * field.cols) / 2, y: rnd(2 * field.rows) / 2 }, spot(), { x: walls[0].from.x - 0.5, y: walls[0].from.y - 0.49 }][n % 4], seen = look.from(at);
      for (let y = 0; y < field.rows; y++) for (let x = 0; x < field.cols; x++) {
        const free = lineOfSight(walls, at, { x, y }, true);
        if (look.has(seen, { x, y }) !== free) assert.fail(JSON.stringify({ at, x, y, free, walls }));
        if (free) open++; else shut++;
      }
    }
  }
  assert.ok(open > 50000 && shut > 50000, `${open} ${shut}`);
});

test('7.24, 3.5: чтение 02 — стена за спиной врага и конец стены у точки', () => {
  // «Сотворение костра»: стена 6:4–6:8 у дальнего от заклинателя края клетки волка.
  const bonfire = { ...cube, size: 5, ...cubeAt(at(8, 0), 5, { x: 6.5, y: 4.5 }) }, behind = [wall(6, 4, 6, 8)];
  assert.equal(names(effectCells(behind, aimArea(behind, at(8, 0), bonfire, board), board)), 'G5');
  // «Молния» мимо конца стены 4:2–4:5.
  const beside = [wall(4, 2, 4, 5)], bolt = { ...line, size: 100, ...lineFrom(at(2, 4), { size: 100, width: 5 }, { x: 4.5, y: 5.5 }, { walls: beside, board }) };
  assert.ok(has(effectCells(beside, aimArea(beside, at(2, 4), bolt, board), board), 4, 5));
  // Без стен куб на расстоянии стоит под указателем и записан от стороны, что ближе к заклинателю.
  assert.deepEqual([{ x: 6.5, y: 4.5 }, { x: 0.5, y: 4.5 }, { x: 2.5, y: 0.5 }].map(to => cells({ ...cube, size: 5, ...cubeAt(at(2, 4), 5, to) })), ['G5', 'A5', 'C1']);
  assert.deepEqual(cubeAt(at(8, 4), 5, { x: 2.5, y: 4.5 }).origin.x, 3);
});

test('7.24: область обрезается по доске даже у крайнего пересечения', () => {
  const origin = { x: 16, y: 9 };
  assert.equal(cells({ ...sphere, size: 5, origin }), 'P9');
  assert.equal(cells({ ...line, origin }), '');
  assert.equal(cells({ ...cube, origin, angle: 180 }), 'O9 P9');
  assert.equal(cells({ ...cone, origin: { x: 0, y: 0 } }), 'A1 B1 C1 C2');
  assert.equal(areaCells({ ...sphere, size: 999 }, board).length, 16 * 9);
});

test('3.5: точка на стене бьёт только в сторону заклинателя', () => {
  const walls = [wall(5, 0, 5, 9)], blast = area('sphere', 5, 4, 10);
  for (const aroundCorners of [undefined, true]) {
    const left = aimArea(walls, at(1, 4), { ...blast, aroundCorners }), right = aimArea(walls, at(8, 4), { ...blast, aroundCorners });
    assert.deepEqual([left.near, right.near], [{ x: 4, y: 4 }, { x: 5, y: 4 }]);
    assert.equal(names(effectCells(walls, left, board)), 'E3 D4 E4 D5 E5 E6');
    assert.equal(names(effectCells(walls, right, board)), 'F3 F4 G4 F5 G5 F6');
  }
  // Старая клетка не переживает новую точку, а без преграды её нет совсем.
  assert.deepEqual(aimArea([], at(1, 4), { ...blast, near: { x: 9, y: 9 } }), blast);
  assert.deepEqual(aimArea([wall(5, 0, 5, 9, 'door', false)], at(1, 4), blast), blast);
  // На стыке двух стен область остаётся в углу заклинателя.
  const corner = [...walls, wall(0, 4, 5, 4)];
  assert.equal(names(effectCells(corner, aimArea(corner, at(1, 6), blast), board)), 'D5 E5 E6');
});

test('3.5: точка за преградой возникает с ближней стороны', () => {
  const walls = [wall(5, 0, 5, 9)], blast = area('sphere', 8, 4, 10);
  assert.equal(aimArea(walls, at(1, 4), blast), undefined);
  const placed = placeArea(walls, at(1, 4), blast, board);
  assert.deepEqual(placed, { moved: true, area: { ...blast, origin: { x: 5, y: 4 }, near: { x: 4, y: 4 } } });
  assert.equal(names(effectCells(walls, placed.area, board)), 'E3 D4 E4 D5 E5 E6');
  assert.deepEqual(placeArea(walls, at(6, 4), blast, board), { moved: false, area: blast });
  // Большой заклинатель: прямая от его ближайшей клетки упёрлась в стену в (5; 4,69).
  assert.deepEqual(placeArea(walls, at(1, 4, 2), { ...blast, origin: { x: 9, y: 5 } }, board).area.origin, { x: 5, y: 5 });
  // Короткая стенка x = 5,5: точки (5,4) и (6,4) видны и равно далеки от неё, берётся ближняя к заклинателю.
  const post = [wall(5.5, 4.1, 5.5, 4.4)];
  assert.deepEqual([placeArea(post, at(1, 4), { ...blast, origin: { x: 9, y: 4 } }, board), placeArea(post, at(9, 4), { ...blast, origin: { x: 2, y: 4 } }, board)]
    .map(p => p.area), [{ ...blast, origin: { x: 5, y: 4 } }, { ...blast, origin: { x: 6, y: 4 } }]);
  assert.deepEqual(placeArea([wall(5.5, 0, 5.5, 9)], at(1, 4), { ...blast, origin: { x: 9, y: 4 } }, board).area.origin, { x: 5, y: 4 });
});

// Клетки без огибания и с ним.
const both = (walls, a, field) => [undefined, true].map(aroundCorners => names(effectCells(walls, { ...a, aroundCorners }, field)));
const tall = { cols: 16, rows: 12 };

test('3.5: в тесном углу область остаётся со стороны заклинателя', () => {
  const wedge = [wall(8, 4, 2, 4), wall(8, 4, 2, 1)], aimed = aimArea(wedge, at(3, 3), area('sphere', 8, 4, 10));
  assert.deepEqual(aimed.near, { x: 6, y: 3 });
  assert.deepEqual(both(wedge, aimed, tall), ['G4', 'G4']);
  assert.deepEqual(both(wedge, { ...aimed, size: 20 }, tall), ['E3 E4 F4 G4', 'E3 E4 F4 G4']);
  // У края доски клетка не выходит за него.
  const edge = [wall(0, 4, 1, 2), wall(0, 4, 3, 4)], low = aimArea(edge, at(1, 0), area('sphere', 0, 4, 10));
  assert.deepEqual(low.near, { x: 0, y: 2 });
  assert.deepEqual(both(edge, low, tall), ['A3', 'A3']);
});

test('3.5: в коридоре уже клетки область возникает у места, где прямая упёрлась в стену', () => {
  const corridor = [wall(2.05, 0, 2.05, 12), wall(2.95, 0, 2.95, 12)], blast = area('sphere', 3, 9, 10);
  assert.equal(aimArea(corridor, at(2, 1), blast), undefined);
  const placed = placeArea(corridor, at(2, 1), blast, tall);
  assert.deepEqual(placed, { moved: true, area: { ...blast, origin: { x: 3, y: 8 }, near: { x: 2, y: 8 } } });
  assert.deepEqual(both(corridor, placed.area, tall), ['C7 C8 C9 C10', 'C7 C8 C9 C10']);
});

test('3.5: заклинателя отрезало от всех пересечений сетки', () => {
  const box = [wall(2.2, 4.2, 2.8, 4.2), wall(2.8, 4.2, 2.8, 4.8), wall(2.8, 4.8, 2.2, 4.8), wall(2.2, 4.8, 2.2, 4.2)];
  const placed = placeArea(box, at(2, 4), area('sphere', 8, 4, 10), board);
  assert.deepEqual(placed.area, { ...area('sphere', 3, 4, 10), near: { x: 2, y: 4 } });
  assert.equal(placed.moved, true);
  assert.deepEqual(both(box, placed.area, board), ['C5', 'C5']);
});

test('3.5: стекло и закрытая дверь преграждают путь заклинанию, взгляду мешает только дверь', () => {
  const hero = at(2, 4), enemy = at(5, 4);
  for (const [w, open, seen] of [[wall(4, 3, 4, 6, 'door', true), false, false], [wall(4, 3, 4, 6, 'door', false), true, true], [wall(4, 3, 4, 6, 'window', false), false, true]]) {
    assert.equal(lineOfSight([w], hero, enemy, true), open);
    assert.equal(lineOfSight([w], hero, enemy), seen);
    assert.deepEqual(sourceCell([w], hero, { x: 5, y: 4 }), open ? { x: 2, y: 4 } : undefined);
  }
  // Большой заклинатель целится из той своей клетки, которой видна точка.
  assert.deepEqual(sourceCell([wall(4, 0, 4, 5)], at(2, 4, 2), { x: 6, y: 5 }), { x: 3, y: 5 });
  assert.deepEqual(sourceCell([], at(2, 4, 2), { x: 6, y: 5 }), { x: 3, y: 4 });
});

test('3.6: огонь огибает дверь, но не проходит сквозь стену и не выходит за круг', () => {
  const blast = area('sphere', 3, 4, 20), door = wall(4, 3, 4, 6, 'door', true), sealed = wall(4, 0, 4, 8, 'door', true);
  const reaches = (w, aroundCorners) => has(effectCells([w], { ...blast, aroundCorners }, board), 5, 4);
  assert.deepEqual([reaches(door), reaches(door, true), reaches(sealed), reaches(sealed, true)], [false, true, false, false]);
  assert.equal(reaches({ ...sealed, closed: false }, true), true);
  const inside = areaCells(blast, board);
  assert.ok(effectCells([door], { ...blast, aroundCorners: true }, board).every(c => has(inside, c.x, c.y)));
});

test('3.6: клетка с прямой линией от точки задета, даже если соседние с ней закрыты', () => {
  // Стены по серединам клеток: по соседним клеткам внутри круга до K10 и L10 не дойти, а прямая от точки до них свободна.
  const walls = [wall(7, 9, 9, 9), wall(9.5, 8.5, 12.5, 8.5), wall(9.5, 9.5, 9.5, 12)];
  const [straight, spread] = both(walls, area('sphere', 8, 8, 20), tall).map(list => list.split(' '));
  for (const name of ['K10', 'L10']) assert.deepEqual([straight.includes(name), spread.includes(name)], [true, true]);
});

test('7.24: конус из угла своей клетки накрывает её, большую фигуру — любой клеткой', () => {
  // Исключать ли самого заклинателя, решает механика, а не сетка.
  const hit = effectCells([], area('cone', 2, 4, 15, { angle: 35 }), board);
  const touched = [at(2, 4), at(3, 5, 2), at(2, 5)].map(s => cellsOf(s).some(c => has(hit, c.x, c.y)));
  assert.deepEqual(touched, [true, true, true]);
});

test('2.10: место фигуры по размеру', () => {
  assert.deepEqual(sizes.map(s => spanOf(s)), [1, 1, 1, 2, 3, 4]);
  assert.deepEqual([spanOf(), spanOf('gargantuan', 6), spanOf('large', 6)], [1, 6, 2]);
  assert.deepEqual([sizeRank(), sizeRank('tiny'), sizeRank('gargantuan')], [2, 0, 5]);
  const ogre = at(2, 3, 2);
  assert.equal(names(cellsOf(ogre)), 'C4 D4 C5 D5');
  assert.deepEqual([contains(ogre, { x: 3, y: 4 }), contains(ogre, { x: 4, y: 4 })], [true, false]);
  assert.deepEqual([fits(at(14, 7, 2), board), fits(at(15, 7, 2), board), fits(at(0.5, 0), board)], [true, false, false]);
  assert.deepEqual([overlaps(ogre, at(3, 4)), overlaps(ogre, at(4, 4))], [true, false]);
  assert.deepEqual([inBounds({ x: 15, y: 8 }, board), inBounds({ x: 16, y: 8 }, board), inBounds({ x: 1.5, y: 0 }, board)], [true, false, false]);
  assert.deepEqual([coord({ x: 0, y: 0 }), coord({ x: 25, y: 1 }), coord({ x: 26, y: 1 })], ['A1', 'Z2', 'AA2']);
  assert.equal(samePoint({ x: 1, y: 2 }, at(1, 2, 3)), true);
});

test('2.8: диагональ 5 футов, при чередовании каждая вторая 10', () => {
  const path = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }];
  assert.deepEqual([distance(path), distance(path, true)], [15, 20]);
  // Прямой участок между диагоналями счёт не сбрасывает.
  assert.equal(distance([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 4, y: 1 }, { x: 5, y: 2 }], true), 30);
  assert.equal(names(trace([{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 4, y: 3 }])), 'A1 B2 C3 D3 D4 E4');
  assert.deepEqual(trace([]), []);
});

test('2.8: расстояние между фигурами и до точки берётся от ближайших клеток', () => {
  const big = at(2, 2, 2);
  assert.deepEqual([gap(big, big), gap(big, at(4, 3)), gap(big, at(4, 4))], [0, 5, 5]);
  assert.deepEqual([gapToPoint(big, { x: 4, y: 3 }), gapToPoint(big, { x: 4, y: 4 }), gapToPoint(at(1, 1), { x: 2, y: 2 })], [0, 0, 0]);
  const caster = at(1, 1, 2), huge = at(4, 4, 3);
  assert.deepEqual([gap(caster, huge), gap(caster, huge, true), gap(huge, caster, true)], [10, 15, 15]);
  assert.deepEqual([gapToPoint(caster, { x: 5, y: 5 }), gapToPoint(caster, { x: 5, y: 5 }, true)], [10, 15]);
  assert.equal(gap(at(0, 0), at(199, 199), true), 1490);
});

test('2.8: стена и угол запрещают шаг, открытая дверь пропускает прямой', () => {
  const small = { cols: 4, rows: 3 }, sides = [wall(1, 0, 1, 1), wall(1, 2, 1, 3)], open = wall(1, 1, 1, 2, 'door', false);
  const step = (walls, x, y, x2, y2) => blockedStep(compileWalls(walls, small), small, { x, y }, { x: x2, y: y2 });
  assert.equal(compileWalls([open], small), undefined);
  assert.equal(step([...sides, open], 0, 1, 1, 1), false);
  for (const to of [[0, 0, 1, 0], [0, 0, 1, 1], [1, 0, 0, 1], [1, 1, 0, 2], [0, 1, 1, 2]]) assert.equal(step([...sides, open], ...to), true);
  for (const shut of [{ ...open, closed: true }, wall(1, 1, 1, 2, 'window', false)]) assert.equal(step([...sides, shut], 0, 1, 1, 1), true);
  assert.equal(compileWalls([wall(-2, 0.5, 5, 0.5)], { cols: 2, rows: 2 }), '7a00');
  assert.equal(blockedStep(undefined, small, { x: 0, y: 0 }, { x: 2, y: 0 }), true);
  assert.equal(blockedStep('0', small, { x: 0, y: 0 }, { x: 1, y: 0 }), true);
  // Обрезка сохраняет наклон, направление и дверь.
  assert.deepEqual(clipWall(wall(6, 3.25, -2, -0.75, 'door', false), small), wall(4, 2.25, 0, 0.25, 'door', false));
  assert.equal(clipWall(wall(4, 3, 5, 5), small), undefined);
});

// ── Перебор ──
let seed = 20261223;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
const pick = list => list[rnd(list.length)];
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function randomField() {
  const field = { cols: 6 + rnd(15), rows: 6 + rnd(15) }, { cols, rows } = field;
  // Половина стен по линиям сетки, остальные под углом с дробными концами.
  const walls = Array.from({ length: 1 + rnd(25) }, () => {
    const x = rnd(cols + 1), y = rnd(rows + 1), kind = pick(['wall', 'wall', 'door', 'window']), closed = kind === 'wall' ? undefined : kind === 'door' && !!rnd(3);
    if (rnd(2)) return rnd(2) ? wall(x, y, x, Math.min(rows, y + 1 + rnd(6)), kind, closed) : wall(x, y, Math.min(cols, x + 1 + rnd(6)), y, kind, closed);
    return wall(x, y, rnd(cols * 8) / 8, rnd(rows * 8) / 8, kind, closed);
  });
  const width = pick([1, 1, 2, 3, 4]), caster = at(rnd(cols - width + 1), rnd(rows - width + 1), width);
  const shape = area(pick(['cone', 'cube', 'sphere', 'cylinder', 'line']), rnd(cols + 1), rnd(rows + 1), 5 * (1 + rnd(8)), { width: 5 * (1 + rnd(3)), angle: rnd(360) });
  if (rnd(2)) shape.aroundCorners = true;
  // Стены из самой точки дают тесные углы.
  if (!rnd(3)) for (let n = 2 + rnd(3); n; n--) walls.push(wall(shape.origin.x, shape.origin.y, rnd(cols * 8) / 8, rnd(rows * 8) / 8));
  return { field, walls, caster, shape };
}

test('3.5, 3.6: 1 000 случайных полей — внутри фигуры, порядок стен не важен, без стен равно фигуре', () => {
  let moved = 0, near = 0, tight = 0;
  for (let i = 0; i < 1000; i++) {
    const { field, walls, caster, shape } = randomField(), mixed = shuffle(walls), say = JSON.stringify({ field, walls, caster, shape });
    const placed = placeArea(walls, caster, shape, field);
    assert.deepEqual(placeArea(mixed, caster, shape, field), placed, say);
    const aimed = aimArea(walls, caster, shape, field), face = ['cube', 'line'].includes(shape.kind);
    assert.equal(placed.moved, !aimed, say);
    if (aimed) assert.deepEqual(placed.area, aimed, say);
    // Точка, перенесённая перед преграду, всегда видна заклинателю. У куба и линии довольно одной видной точки на грани.
    assert.ok(!placed.moved && face || sourceCell(walls, caster, placed.area.origin), say);
    for (const a of [shape, placed.area]) {
      const whole = new Set(areaCells(a, field).map(coord)), hit = effectCells(walls, a, field);
      assert.ok(hit.every(c => whole.has(coord(c))), say);
      assert.deepEqual(effectCells(mixed, a, field), hit, say);
      assert.deepEqual(effectCells([], a, field), areaCells(a, field), say);
      // Огибание только добавляет клетки к тем, куда от точки есть прямая линия.
      const [straight, spread] = [undefined, true].map(aroundCorners => effectCells(walls, { ...a, aroundCorners }, field).map(coord));
      const reached = new Set(spread);
      assert.ok(straight.every(c => reached.has(c)), say);
    }
    const { near: cell, origin } = placed.area;
    if (cell) {
      assert.ok(cell.x >= 0 && cell.y >= 0, say);
      tight += Math.abs(cell.x + 0.5 - origin.x) > 1 || Math.abs(cell.y + 0.5 - origin.y) > 1;
    }
    moved += placed.moved; near += !!cell;
  }
  assert.ok(moved > 100 && near > 100 && tight > 10, `${moved} ${near} ${tight}`);
});