// Путь, рельеф, протискивание и цена движения. Номер в названии — правило из свода; страницы книг в исходниках.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distance, feetPerCell, samePoint } from '@garizs/dnd-core/geometry/grid';
import { counterflow, hostileSides, planPaths, spansWall } from '@garizs/dnd-core/geometry/path';
import { compileRelief, edgeKey, excludedCell, heightKey, reliefFits, reliefStep } from '@garizs/dnd-core/geometry/relief';
import { compileWalls } from '@garizs/dnd-core/geometry/walls';
import { canStand, fall, fallsProne, jump, moveRate, standCost } from '@garizs/dnd-core/movement';

const widths = { tiny: 1, small: 1, medium: 1, large: 2, huge: 3, gargantuan: 4 };
const figure = (id, size, side, x, y, more) => ({ id, size, side, x, y, width: widths[size], ...more });
const hero = (size = 'medium', x = 0, y = 0, more) => figure('hero', size, 'party', x, y, more);
const relief = (edges, more) => ({ heights: {}, edges, ...more });

/** Доска по рисунку: # — сплошная клетка, ~ — трудная. */
function field(...lines) {
  const board = { cols: lines[0].length, rows: lines.length };
  const walls = [], difficult = new Set();
  lines.forEach((line, y) => [...line].forEach((mark, x) => {
    if (mark === '~') difficult.add(y * board.cols + x);
    if (mark !== '#') return;
    const corners = [{ x, y }, { x: x + 1, y }, { x: x + 1, y: y + 1 }, { x, y: y + 1 }];
    corners.forEach((from, i) => walls.push({ kind: 'wall', from, to: corners[(i + 1) % 4] }));
  }));
  return { board, ground: { blocked: compileWalls(walls, board), difficult } };
}
const plan = (place, mover, others = [], more) => planPaths({ ...place, mover, others, ...more });
const cost = (place, x, y, mover = hero(), others = [], more) => plan(place, mover, others, more).to({ x, y })?.cost;
const trail = path => path.cells.map(c => `${c.x},${c.y}${c.squeezed ? '*' : ''}`).join(' ');

test('XGE RU, с. 147. Шаг против потока дороже даже на трудном участке. Боком и по течению доплаты нет', () => {
  const place = field('.....', '.~...', '.....');
  const flow = { x: 1, y: 0, cells: [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 3, y: 2 }] };
  place.ground.against = counterflow([flow, flow], 5);
  const me = hero('medium', 2, 1);
  assert.equal(cost(place, 1, 1, me), 15);
  assert.equal(cost(place, 1, 2, me), 10);
  assert.equal(cost(place, 3, 2, me), 5);
  assert.equal(cost(place, 1, 2, hero('medium', 1, 1)), 5);
  assert.equal(cost(place, 1, 0, me), 5);
  assert.equal(cost(place, 1, 1, hero('large', 2, 1)), 15);
  const diagonal = counterflow([{ ...flow, x: 1, y: 1 }], 5);
  assert.equal(diagonal(me, { x: 1, y: 2 }, 1), false);
  assert.equal(diagonal(me, { x: 1, y: 1 }, 1), true);
  assert.deepEqual(jump(15, false, [{ jump: 10, vertical: true }]), { long: 7, high: 12 });
});

test('Преследование: только кратчайшие пути, включая равноценные, XGE RU, с. 59', () => {
  const prey = figure('prey', 'medium', 'enemy', 5, 2), start = hero('medium', 0, 2);
  const board = field('......', '......', '......', '......', '......');
  const way = (more = {}) => plan(board, start, [prey], { pursue: prey, ...more });
  const go = way();
  assert.equal(go.to({ x: 4, y: 2 }).cost, 20);
  assert.equal(go.to({ x: 2, y: 0 }).cost, 10);
  assert.equal(go.to({ x: 0, y: 1 }), undefined);
  assert.equal(way({ alternating: true }).to({ x: 2, y: 0 }), undefined);
  assert.equal(way({ waypoints: [{ x: 0, y: 1 }] }).to({ x: 3, y: 2 }), undefined);
  assert.equal(way({ allowStep: (_, to) => to.x !== 1 }).within(50).size, 0);
  const wolf = hero('medium', 4, 2);
  assert.equal(plan(board, wolf, [prey], { pursue: prey }).within(50).size, 0);
});

test('Преследование сквозь преграду и существо за двойную цену, XGE RU, с. 59', () => {
  const prey = figure('prey', 'medium', 'enemy', 5, 0), guard = figure('guard', 'medium', 'enemy', 3, 0);
  const road = plan(field('.#....'), hero(), [prey, guard], { pursue: prey, passage: { incorporeal: true } });
  assert.equal(road.to({ x: 3, y: 0 }), undefined);
  assert.equal(road.to({ x: 4, y: 0 }).cost, 35);
});

test('2.1, 2.2: через союзника за двойную цену, остановиться на нём нельзя', () => {
  const row = field('...'), ally = figure('ally', 'medium', 'party', 1, 0);
  const p = plan(row, hero(), [ally]);
  assert.equal(p.to({ x: 2, y: 0 }).cost, 15);
  assert.equal(p.full({ x: 1, y: 0 }), true);
  assert.equal(p.canEnter({ x: 1, y: 0 }), true);
  assert.equal(p.to({ x: 1, y: 0 }), undefined);
  assert.deepEqual([...p.within(30).keys()], ['C1']);
  assert.equal(cost(row, 2, 0, hero(), [ally], { free: true }), 10);
  assert.equal(cost(row, 2, 0, hero(), [ally], { checked: false }), 10);
  // Невраждебный — это и нейтральный.
  assert.equal(cost(row, 2, 0, hero(), [{ ...ally, side: 'neutral' }]), 15);
  assert.deepEqual([['party', 'enemy'], ['enemy', 'neutral'], ['party', 'party']].map(([a, b]) => hostileSides(a, b)), [true, false, false]);
});

test('2.3: через врага проходит тот, кто на две категории больше или меньше', () => {
  const row = field('...'), foe = figure('foe', 'medium', 'enemy', 1, 0);
  assert.equal(cost(row, 2, 0, hero('medium'), [foe]), undefined);
  assert.equal(cost(row, 2, 0, hero('small'), [foe]), undefined);
  assert.equal(cost(row, 2, 0, hero('tiny'), [foe]), 15);
  const wide = field('..........', '..........'), hall = field('.......', '.......', '.......');
  assert.equal(cost(wide, 8, 0, hero('large'), [{ ...foe, x: 4 }]), undefined);
  // Огромный задевает врага в трёх положениях из четырёх: 3 × 10 + 5.
  assert.equal(cost(hall, 4, 0, hero('huge'), [{ ...foe, x: 3, y: 1 }]), 35);
  assert.equal(cost(row, 2, 0, hero(), [foe], { free: true }), 10);
  assert.equal(plan(row, hero(), [foe], { checked: false }).to({ x: 1, y: 0 }), undefined);
});

// SRD 5.1, с. 389–391. Чужое место остаётся трудным, тело роя не пускает никого, как любое другое.
test('Рой встаёт в чужое место, и к нему встают', () => {
  const row = field('...'), orc = figure('orc', 'medium', 'enemy', 1, 0), bats = { ...orc, shares: true };
  assert.deepEqual([cost(row, 1, 0, hero(), [orc]), cost(row, 1, 0, hero(), [bats]), cost(row, 1, 0, hero('medium', 0, 0, { shares: true }), [orc])], [undefined, 10, 10]);
  assert.equal(cost(row, 2, 0, hero(), [bats]), 15);
  assert.equal(cost(row, 1, 0, hero(), [{ ...bats, corpse: true }]), undefined);
  assert.equal(cost(row, 1, 0, hero(), [bats, { ...orc, id: 'second' }]), undefined);
});

test('2.4: через тело не пройти никому', () => {
  const row = field('...'), body = figure('body', 'medium', 'enemy', 1, 0, { corpse: true });
  for (const size of ['tiny', 'medium']) for (const side of ['party', 'enemy', 'neutral']) {
    assert.equal(cost(row, 2, 0, { ...hero(size), side }, [body]), undefined);
  }
  const hall = field(...Array(4).fill('.........'));
  assert.equal(cost(hall, 5, 0, hero('gargantuan'), [{ ...body, x: 4, y: 2 }]), undefined);
  // Вне боя чужие клетки пройти можно, тело по-прежнему нельзя.
  assert.equal(cost(row, 2, 0, hero(), [body], { free: true }), undefined);
  const wide = field('...', '...');
  assert.equal(cost(wide, 2, 0, hero(), [body], { free: true }), 10);
  // Учёт движения выключен: пройти можно, встать нельзя.
  const p = plan(row, hero('tiny'), [{ ...body, size: 'tiny' }], { checked: false });
  assert.equal(p.to({ x: 2, y: 0 }).cost, 10);
  for (const off of [{ free: true }, { checked: false }]) {
    assert.equal(plan(row, hero('tiny'), [{ ...body, size: 'tiny' }], off).full({ x: 1, y: 0 }), true);
  }
});

// Рой погиб под серединой огромного: каждый его шаг в сторону ещё задевает тело.
test('С тела, которое легло под идущего, он сходит, обратно не ступает', () => {
  const hall = field(...Array(5).fill('.......')), body = figure('bats', 'medium', 'enemy', 2, 2, { corpse: true }), me = hero('huge', 1, 1);
  const way = plan(hall, me, [body]);
  assert.equal(way.to({ x: 3, y: 1 }).cost, 10);
  assert.deepEqual([way.to({ x: 2, y: 1 }), way.full({ x: 2, y: 1 })], [undefined, true]);
  // Второе тело рядом по-прежнему не пускает: под ним он не стоял.
  assert.equal(cost(field('.....', '.....', '.....'), 2, 0, hero('huge', 0, 0), [{ ...body, x: 1, y: 1 }, { ...body, id: 'orc', x: 3, y: 1 }]), undefined);
  assert.equal(plan(field('....', '....'), hero('large', 0, 0), [{ ...body, x: 1, y: 0 }]).within(60).has('B1'), false);
});

test('2.2, 2.5: несколько причин замедления считаются один раз', () => {
  assert.equal(cost(field('.~'), 1, 0), 10);
  assert.equal(cost(field('.~.'), 2, 0, hero(), [figure('ally', 'medium', 'party', 1, 0)]), 15);
  assert.equal(cost(field('.~~'), 2, 0, hero(), [figure('ally', 'medium', 'party', 1, 0)]), 20);
  // Одной трудной клетки под большой фигурой достаточно. Не хватает на всю цену — войти нельзя.
  assert.equal(cost(field('...', '.~~'), 1, 0, hero('large')), 10);
  assert.deepEqual([5, 10].map(limit => plan(field('.~'), hero()).within(limit).size), [0, 1]);
  assert.equal(cost(field('.~'), 1, 0, hero(), [], { checked: false }), 5);
});

test('2.6: ползком и вставание', () => {
  assert.equal(moveRate({}), 1);
  assert.equal(cost(field('..~'), 2, 0, hero(), [], { rate: moveRate({ prone: true }) }), 25);
  assert.equal(standCost(25), 12);
  assert.equal(canStand(0, 0, 0), false);
  assert.deepEqual([18, 19].map(spent => canStand(25, spent, 30)), [true, false]);
});

test('2.7: Большой протискивается в проход шириной в клетку', () => {
  const rooms = field('.......', '..###..');
  const large = hero('large'), start = { x: 0, y: 0 }, end = { x: 5, y: 0 };
  assert.equal(cost(rooms, 5, 0, large), undefined);
  assert.equal(cost(rooms, 3, 0, large), undefined);
  const p = plan(rooms, large, [], { squeeze: true }), path = p.to(end);
  assert.equal(trail(path), '0,0 1,0* 2,0* 3,0* 4,0* 5,0');
  assert.deepEqual([path.cost, path.diagonals, path.at], [50, 0, end]);
  // Остановка внутри: сжался к проходу бесплатно, дальше по 10 футов за клетку.
  assert.deepEqual([2, 3, 4].map(x => p.to({ x, y: 0 }).cost), [10, 20, 30]);
  assert.equal(trail(p.to({ x: 3, y: 0 })), '0,0 1,0* 2,0* 3,0*');
  assert.deepEqual(p.to({ x: 3, y: 0 }).at, { x: 3, y: 0, squeezed: true });
  assert.equal(p.canEnter({ x: 3, y: 0 }), true);
  // Обратно, вдоль нижнего ряда и по вертикали то же самое.
  assert.equal(cost(rooms, 0, 0, { ...large, ...end }, [], { squeeze: true }), 50);
  assert.equal(cost(field('..###..', '.......'), 5, 0, large, [], { squeeze: true }), 50);
  assert.equal(cost(field('..', '..', '#.', '#.', '#.', '..', '..'), 0, 5, large, [], { squeeze: true }), 50);
  // Огромному и сжавшись нужны две клетки.
  const halls = tight => field('.........', tight ? '...###...' : '.........', '...###...');
  assert.equal(cost(halls(true), 6, 0, hero('huge'), [], { squeeze: true }), undefined);
  assert.equal(cost(halls(false), 6, 0, hero('huge'), [], { squeeze: true }), 60);
  assert.equal(cost(rooms, 0, 0, hero('medium', 5, 0), [], { squeeze: true }), 25);
  // Протиснувшийся начинает ход в проходе и расправляется в комнате.
  const inside = plan(rooms, hero('large', 3, 0, { squeezed: true }), [], { squeeze: true });
  assert.equal(inside.valid, true);
  assert.equal(trail(inside.to(end)), '3,0* 4,0* 5,0');
  assert.equal(inside.to(end).cost, 20);
  assert.equal(inside.to(start).cost, 20);
});

test('2.7: сжатие не переносит бесплатно, цена узкого шага складывается с остальными', () => {
  const open = field('......', '......', '......'), large = hero('large');
  assert.deepEqual([1, 2, 3, 4].map(x => cost(open, x, 0, large, [], { squeeze: true })), [5, 10, 15, 20]);
  // Ползком по трудному проходу: фут за фут, ползком, протиснувшись и местность.
  const rough = field('...~...', '..###..');
  assert.equal(cost(rough, 5, 0, large, [], { squeeze: true, rate: 2 }), 4 * 15 + 20);
  // Мимо врага рядом остаётся одна клетка: 5 до него, 3 × 10 мимо, 5 после.
  const foe = figure('foe', 'medium', 'enemy', 3, 0), hall = field('.......', '.......');
  assert.equal(cost(hall, 5, 0, large, [foe]), undefined);
  assert.equal(cost(hall, 5, 0, large, [foe], { squeeze: true }), 40);
  // Расправиться на чужом месте нельзя, остановиться рядом с ним узким можно.
  const ally = { ...foe, side: 'party' };
  const beside = plan(hall, large, [ally], { squeeze: true });
  assert.deepEqual(beside.to({ x: 3, y: 1 }).at, { x: 3, y: 1, squeezed: true });
  assert.deepEqual([beside.full({ x: 3, y: 1 }), beside.full({ x: 3, y: 0 })], [false, true]);
  // Точка маршрута внутри прохода.
  const via = plan(field('.......', '..###..'), large, [], { squeeze: true, waypoints: [{ x: 3, y: 0 }] });
  assert.equal(via.valid, true);
  assert.equal(via.to({ x: 5, y: 0 }).cost, 50);
  assert.ok(via.to({ x: 5, y: 0 }).cells.some(c => c.squeezed && samePoint(c, { x: 3, y: 0 })));
  assert.equal(via.to({ x: 0, y: 0 }).cost, 40);
});

test('2.9: диагональ не срезает угол стены', () => {
  assert.equal(cost(field('..', '..'), 1, 1), 5);
  assert.equal(cost(field('.#', '..'), 1, 1), 10);
  assert.equal(cost(field('.#', '#.'), 1, 1), undefined);
  assert.equal(cost(field('.#', '#.'), 1, 1, hero(), [], { checked: false }), 5);
  const { board, ground } = field('...', '.#.', '...');
  assert.equal(spansWall({ x: 0, y: 0, width: 2 }, board, ground.blocked), true);
  assert.equal(spansWall({ x: 0, y: 0, width: 1 }, board, ground.blocked), false);
});

test('2.13: прыжок, лазание и плавание', () => {
  assert.deepEqual(jump(15, true), { long: 15, high: 5 });
  assert.deepEqual(jump(15, false), { long: 7, high: 2 });
  assert.deepEqual(jump(1, true), { long: 1, high: 0 });
  assert.deepEqual(jump(1, false), { long: 0, high: 0 });
  assert.equal(moveRate({ slow: true, prone: true }), 3);
  assert.equal(moveRate({ slow: true, prone: true, squeezed: true }), 4);
  assert.equal(cost(field('.~'), 1, 0, hero(), [], { rate: moveRate({ slow: true }) }), 15);
});

test('2.14: падение', () => {
  assert.deepEqual(fall(25), { dice: { n: 2, d: 6 }, type: 'bludgeoning' });
  assert.deepEqual([0, 9, 10, 300].map(feet => fall(feet).dice.n), [0, 0, 1, 20]);
  assert.deepEqual([0, 1].map(fallsProne), [false, true]);
});

test('2.15: лестница, крутой край и уступ', () => {
  const across = (kind, line = '..', more) => {
    const { board, ground } = field(line);
    return cost({ board, ground: { ...ground, relief: relief({ '0,0,E': kind }) } }, 1, 0, hero(), [], more);
  };
  assert.deepEqual([across('stairs'), across('stairs', '.~')], [5, 10]);
  assert.deepEqual([across('steep'), across('steep', '.~')], [10, 10]);
  // Рельеф считается и при выключенном учёте.
  assert.deepEqual([across('ledge'), across('ledge', '..', { checked: false })], [undefined, undefined]);
  assert.deepEqual([across('forward'), across('back')], [5, undefined]);
});

test('рельеф: шаг без таблицы совпадает с таблицей', () => {
  const board = { cols: 5, rows: 4 };
  assert.equal(heightKey({ x: 2, y: 1 }), '2,1');
  assert.equal(edgeKey({ x: 2, y: 1 }, { x: 1, y: 1 }), '1,1,E');
  assert.equal(edgeKey({ x: 2, y: 1 }, { x: 2, y: 0 }), '2,0,S');
  const layer = relief({ '1,1,E': 'cliff', '2,2,S': 'steep', '3,0,E': 'forward', '0,2,S': 'back' }, { excluded: { '4,3': true } });
  assert.deepEqual([excludedCell(layer, { x: 4, y: 3 }), excludedCell(layer, { x: 3, y: 3 })], [true, false]);
  assert.deepEqual([reliefFits(layer, board), reliefFits(layer, { cols: 4, rows: 4 })], [true, false]);
  for (const side of [1, 2]) {
    const table = compileRelief(layer, board, side);
    for (let y = 0; y <= board.rows - side; y++) for (let x = 0; x <= board.cols - side; x++) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const to = { x: x + dx, y: y + dy };
        if (to.x < 0 || to.y < 0 || to.x + side > board.cols || to.y + side > board.rows) continue;
        const quick = table.blocked(to.y * board.cols + to.x) ? 'blocked' : table.step({ x, y }, to);
        assert.equal(quick, reliefStep(layer, { x, y }, to, side), `${side}: ${x},${y} → ${to.x},${to.y}`);
      }
    }
  }
});

test('Крохотные делят клетку вчетвером, скрытый мешает только скрытому', () => {
  const row = field('...');
  const crowd = n => Array.from({ length: n }, (_, i) => figure(`rat${i}`, 'tiny', 'party', 1, 0));
  assert.deepEqual([3, 4].map(n => plan(row, hero('tiny'), crowd(n)).full({ x: 1, y: 0 })), [false, true]);
  assert.equal(plan(row, hero(), crowd(1)).full({ x: 1, y: 0 }), true);
  const ghost = figure('ghost', 'medium', 'enemy', 1, 0, { hidden: true });
  assert.equal(cost(row, 2, 0, hero(), [ghost]), 10);
  assert.equal(cost(row, 2, 0, hero('medium', 0, 0, { hidden: true }), [ghost]), undefined);
});

test('точки маршрута, известные клетки, запрет шага и чередование диагоналей', () => {
  const open = field('.....', '.....', '.....', '.....');
  assert.equal(cost(open, 1, 0, hero(), [], { waypoints: [{ x: 3, y: 0 }] }), 25);
  assert.equal(cost(open, 3, 3, hero(), [], { alternating: true }), 20);
  assert.equal(cost(open, 3, 3, hero(), [], { alternating: true, odd: true }), 25);
  assert.equal(plan(open, hero(), [], { open: new Set([1]) }).valid, false);
  const seen = plan(open, hero(), [], { open: new Set([0, 1]) });
  assert.deepEqual([seen.to({ x: 1, y: 0 }).cost, seen.to({ x: 2, y: 0 }), seen.canEnter({ x: 2, y: 0 })], [5, undefined, false]);
  assert.equal(plan(open, hero(), [], { open: new Set([0, 1]), waypoints: [{ x: 2, y: 0 }] }).valid, false);
  const allowStep = (from, to) => to.x <= from.x;
  assert.equal(cost(open, 1, 0, hero(), [], { allowStep }), undefined);
  assert.equal(cost(open, 1, 0, hero(), [], { allowStep, checked: false }), 5);
});

// Простой генератор с зерном: поле из упавшего случая повторяется по номеру.
function random(seed) {
  let n = seed;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Цена пути, посчитанная заново по его клеткам. */
function priced({ cells }, { ground, board }, others, { width, alternating, odd, rate }) {
  let sum = 0, diagonals = odd ? 1 : 0;
  for (let i = 1; i < cells.length; i++) {
    const a = cells[i - 1], b = cells[i];
    const diagonal = a.x !== b.x && a.y !== b.y;
    const touched = (x, y) => b.x <= x && x < b.x + width && b.y <= y && y < b.y + width;
    const slow = others.some(o => touched(o.x, o.y)) || [...ground.difficult].some(k => touched(k % board.cols, Math.floor(k / board.cols)));
    sum += feetPerCell * (alternating && diagonal && diagonals % 2 ? 2 : 1) * (rate + (slow ? 1 : 0));
    if (diagonal) diagonals++;
  }
  return sum;
}

test('penalty: из путей одной цены — тот, где меньше плохих шагов, дороже ради них путь не идёт', () => {
  // Прямо на 15 футов — две плохие клетки или одна, цена та же. Чистый путь стоит 20.
  const bad = new Set(['1,1', '2,1', '1,0']), penalty = (_, to) => bad.has(`${to.x},${to.y}`) ? 1 : 0;
  const open = field('....', '....', '####'), from = hero('medium', 0, 1);
  assert.equal(trail(plan(open, from, [], { penalty }).to({ x: 3, y: 1 })), '0,1 1,1 2,0 3,1');
  assert.equal(trail(plan(open, from).to({ x: 3, y: 1 })), '0,1 1,1 2,1 3,1');
  // Точка маршрута и чередование диагоналей правило не меняют: сначала цена.
  assert.equal(trail(plan(open, from, [], { penalty, waypoints: [{ x: 2, y: 1 }] }).to({ x: 3, y: 1 })), '0,1 1,1 2,1 3,1');
  assert.equal(plan(open, from, [], { penalty, alternating: true }).to({ x: 3, y: 1 }).cost, 15);

  // Сверка с полным перебором: по цене и по числу плохих шагов.
  let seed = 20140907;
  const next = () => (seed = seed * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff, cols = 6, rows = 5;
  for (let n = 0; n < 100; n++) {
    const marks = Array.from({ length: cols * rows }, (_, i) => i && next() < .2 ? '~' : '.'), heavy = marks.map(() => next() < .4 ? 1 : 0);
    const place = field(...Array.from({ length: rows }, (_, y) => marks.slice(y * cols, (y + 1) * cols).join('')));
    const best = marks.map((_, i) => i ? [Infinity, 0] : [0, 0]);
    for (let changed = true; changed;) {
      changed = false;
      for (let a = 0; a < best.length; a++) for (let b = 0; b < best.length; b++) {
        if (a === b || Math.abs(a % cols - b % cols) > 1 || Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) > 1) continue;
        const way = [best[a][0] + (marks[b] === '~' ? 10 : 5), best[a][1] + heavy[b]];
        if (way[0] < best[b][0] || way[0] === best[b][0] && way[1] < best[b][1]) { best[b] = way; changed = true; }
      }
    }
    const paths = plan(place, hero(), [], { penalty: (_, to) => heavy[to.y * cols + to.x] }).within(Infinity);
    for (const { at, cost: price, cells } of paths.values()) {
      assert.deepEqual([price, cells.slice(1).reduce((sum, c) => sum + heavy[c.y * cols + c.x], 0)], best[at.y * cols + at.x], `поле ${n}, ${at.x},${at.y}`);
    }
  }
});

test('500 случайных полей: соседние клетки, сумма шагов, продолжение поиска и протискивание', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const next = random(seed), pick = n => Math.floor(next() * n);
    const cols = 5 + pick(5), rows = 5 + pick(4), size = seed % 2 ? 'medium' : 'large', width = widths[size];
    const mark = walls => Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) =>
      x < width && y < width ? '.' : walls && next() < 0.18 ? '#' : next() < 0.2 ? '~' : '.').join(''));
    const options = { alternating: next() < 0.5, odd: next() < 0.5, rate: 1 + pick(2) };
    const others = Array.from({ length: pick(4) }, (_, i) => figure(`ally${i}`, 'medium', 'party', width + pick(cols - width), pick(rows)));
    const message = `поле ${seed}`;

    const walled = field(...mark(true)), mover = hero(size);
    const all = plan(walled, mover, others, options).within(Infinity);
    for (const [key, path] of all) {
      assert.deepEqual(path.cells[0], { x: 0, y: 0 }, message);
      assert.equal(path.cells.at(-1), path.at, message);
      assert.ok(path.cells.every((c, i, list) => !i || distance([list[i - 1], c]) === feetPerCell), `${message}, ${key}`);
      assert.equal(path.cost, priced(path, walled, others, { width, ...options }), `${message}, ${key}`);
    }
    // Один и тот же поиск: сначала до клетки, затем на 30 футов, затем по всей доске.
    const steps = plan(walled, mover, others, options);
    const prices = paths => Object.fromEntries([...paths].map(([key, { cost }]) => [key, cost]).sort());
    const goal = [...all.values()][pick(all.size)];
    if (goal) assert.deepEqual(steps.to(goal.at).cells, goal.cells, message);
    assert.deepEqual(prices(steps.within(30)), prices([...all].filter(([, { cost }]) => cost <= 30)), message);
    assert.deepEqual(prices(steps.within(Infinity)), prices(all), message);
    if (goal) assert.equal(steps.to(goal.at).cost, goal.cost, message);

    // Со стенами протискивание лишь добавляет пути, и клетки в них тоже соседние.
    const squeezed = plan(walled, mover, others, { ...options, squeeze: true });
    const more = squeezed.within(Infinity);
    for (const [key, { cost }] of all) assert.ok(more.get(key).cost <= cost, `${message}, ${key}`);
    for (const [key, path] of more) {
      assert.ok(path.cells.every((c, i, list) => !i || distance([list[i - 1], c]) === feetPerCell), `${message}, ${key}`);
      assert.deepEqual([path.cells[0].x, path.cells[0].y, path.cells.at(-1)], [0, 0, path.at], `${message}, ${key}`);
      assert.equal(squeezed.to(path.at).cost, path.cost, `${message}, ${key}`);
    }
    assert.deepEqual(prices(plan(walled, mover, others, { ...options, squeeze: true }).within(30)),
      prices([...more].filter(([, { cost }]) => cost <= 30)), message);

    // Без узких мест цена прежняя.
    const plain = field(...mark(false));
    const usual = plan(plain, mover, others, options).within(Infinity);
    const wide = plan(plain, mover, others, { ...options, squeeze: true }).within(Infinity);
    for (const [key, path] of usual) assert.deepEqual([wide.get(key).cost, wide.get(key).cells], [path.cost, path.cells], `${message}, ${key}`);
  }
});
