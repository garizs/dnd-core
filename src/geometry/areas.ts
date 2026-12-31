// Клетки области заклинания и точка, из которой она возникает. PHB RU, с. 204; DMG RU, с. 250.
import { cellsOf, contains, feetPerCell, gap, gapToPoint, samePoint, trace, type Board, type Point, type Space } from "./grid.js";
import { before, lookAt, type Box, type Cells, type Look, type Start } from "./open.js";
import { blocks, epsilon as rayEpsilon, firstContact, lineOfSight, onWall, reachesPoint, type Wall } from "./walls.js";

/** Область: origin — пересечение линий сетки, размеры в футах, угол по часовой стрелке от востока. */
export interface Area {
  kind: "cone" | "cube" | "sphere" | "cylinder" | "line";
  origin: Point;
  size: number;
  width: number;
  angle: number;
  /** Огибает углы: «Огненный шар», «Тьма». */
  aroundCorners?: boolean;
  /** Стены не помеха: область их пробивает. */
  through?: true;
  /** Только край круга толщиной в клетку: стена кольцом или куполом. PHB RU, с. 246, 276. */
  hollow?: true;
  /** Точка лежит на преграде: клетка у этой точки со стороны заклинателя. В тесном углу это ближайшая, откуда точка видна. */
  near?: Point;
  /** Откуда куб или линия расходится на самом деле, если не из точки: ставит только aimArea, см. faceSource. */
  from?: Point;
}

/** Погрешность на общей стороне или вершине. */
const epsilon = 1e-10;
/** Равные расстояния до дробной точки расходятся на погрешность. */
const tie = 1e-9;

/** Направление куба: ближайшая сторона света в четвертях от востока и край, к которому клонится угол, по часовой стрелке или против. */
function facing(angle: number) {
  const quarter = Math.round(angle / 90);
  return { quarter: quarter % 4, back: angle < quarter * 90 };
}

/** Сколько рядов занимает линия, если идёт вдоль сетки: чётное число или нет. Начатая клетка считается за ряд. */
const oddRows = (width: number) => Math.ceil(width / feetPerCell - epsilon) % 2 === 1;

/** Вершины фигуры, у круга пусто. Ширина конуса равна расстоянию от точки. У куба и линии точка лежит где угодно на ближней стороне,
 *  поэтому они ложатся по клеткам. Куб стоит вдоль сетки, а при нечётной стороне сдвинут на полклетки туда, куда клонится угол.
 *  Линия в нечётное число рядов идёт через середину своей первой клетки: той из четырёх у точки, куда смотрит угол, а при угле
 *  ровно вдоль сетки — следующей по часовой стрелке. В чётное — прямо от точки. PHB RU, с. 204. */
export function areaPolygon({ kind, origin, angle, size, width }: Area): Point[] {
  if (kind === "sphere" || kind === "cylinder") return [];
  const length = size / feetPerCell, { quarter, back } = facing(angle);
  const half = (kind === "line" ? width / feetPerCell : length) / 2, way = kind === "cube" ? quarter * 90 : angle;
  const radians = way * Math.PI / 180;
  const dx = way === 90 || way === 270 ? 0 : Math.cos(radians);
  const dy = way === 0 || way === 180 ? 0 : Math.sin(radians);
  const point = (forward: number, side: number) => ({ x: origin.x + forward * dx - side * dy, y: origin.y + forward * dy + side * dx });
  const aside = kind === "line" && oddRows(width) ? (Math.abs(dx) - Math.abs(dy)) / 2 * (Math.floor(angle / 90) % 2 ? -1 : 1) : 0;
  const left = kind !== "cube" ? aside - half : back ? Math.floor(half) - length : Math.ceil(-half), right = left + 2 * half;
  const far = [point(length, left), point(length, right)];
  return kind === "cone" ? [{ ...origin }, ...far] : [point(0, left), ...far, point(0, right)];
}

/** Размеры на сетке в футах, в том числе область меньшего размера по выбору героя. */
export const allowedSize = (size: number, max: number, variable = false, min = feetPerCell): boolean =>
  variable ? size >= min && size <= max && size % feetPerCell === 0 : size === max;

/** PHB RU, с. 81. Вся выбранная местность должна быть в пределах досягаемости. */
export const withinReach = (from: Space, area: Area, reach: number, alternating = false): boolean =>
  areaPolygon(area).every(point => gapToPoint(from, point, alternating) <= reach);

/** PHB RU, с. 81. Сторона области и наибольшее изменение рельефа, оба в футах. */
export const terrainChange = (size: number, terrain: { change: number }): number => size * terrain.change;

/** Середина куба от его точки. */
export function cubeMiddle(size: number, angle: number): Point {
  const [a, , c] = areaPolygon({ kind: "cube", origin: { x: 0, y: 0 }, size, width: size, angle });
  return { x: (a!.x + c!.x) / 2, y: (a!.y + c!.y) / 2 };
}

/** Угол того же куба от точки к его середине: разные углы одного куба сходятся в один. */
export function cubeAngle(size: number, angle: number): number {
  const { x, y } = cubeMiddle(size, angle);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

type Laid = Pick<Area, "origin" | "angle">;
/** Поле, где целятся. Без него преграды не учтены. */
export interface AimField { walls: readonly Wall[]; board: Board }
/** Первое по порядку из положений, откуда область достаёт до клетки под to. За преградой все равны, тогда просто первое. */
function firstOpen(space: Space, shape: Pick<Area, "kind" | "size" | "width">, to: Point, options: readonly Laid[], field?: AimField): Laid {
  const goal = { x: Math.floor(to.x), y: Math.floor(to.y) }, { walls, board } = field ?? {};
  if (!board || !walls?.some(w => blocks(w, true))) return options[0]!;
  return options.find(laid => {
    const area = { ...shape, ...laid }, ground = groundOf(walls, space, area, board);
    if (!ground) return areaCells(area, board).some(c => samePoint(c, goal));
    if (!ground.cells.some(c => samePoint(c, goal))) return false;
    const source = faceSource(ground, space, area, board, goal);
    return source && ground.look.sees(source, goal);
  }) ?? options[0]!;
}

/** Куб от существа: точка на пересечении сетки у его края, самого существа внутри нет. Куб стоит с той стороны, где to, а вдоль неё
 *  его середина ближе всего к лучу на to. Закрыла преграда клетку под to — берётся ближайшее положение, откуда она открыта. PHB RU, с. 204. */
export function cubeFrom({ x, y, width }: Space, size: number, to: Point, field?: AimField): Laid {
  const half = width / 2, dx = to.x - x - half, dy = to.y - y - half, first = Math.abs(dx) >= Math.abs(dy);
  const options: (Laid & { off: number })[] = [];
  for (const across of [first, !first]) {
    const [forward, side] = across ? [dx, dy] : [dy, dx], quarter = across ? forward < 0 ? 180 : 0 : forward < 0 ? 270 : 90;
    const wanted = forward && side * (half + size / feetPerCell / 2) / Math.abs(forward), edge = forward < 0 ? 0 : width;
    for (let i = 0; i <= width; i++) for (const lean of [quarter, (quarter + 359) % 360]) {
      const angle = cubeAngle(size, lean), middle = cubeMiddle(size, lean), off = Math.abs(i - half + (across ? middle.y : middle.x) - wanted);
      // Соседняя сторона существа — только когда с этой до клетки не достать.
      options.push({ origin: across ? { x: x + edge, y: y + i } : { x: x + i, y: y + edge }, angle, off: across === first ? off : off + size + width });
    }
  }
  const { origin, angle } = firstOpen({ x, y, width }, { kind: "cube", size, width: feetPerCell }, to, options.sort(byOff), field);
  return { origin, angle };
}
const byOff = (a: { off: number }, b: { off: number }) => Math.abs(a.off - b.off) < tie ? 0 : a.off - b.off;

/** Как можно записать один и тот же куб: от каждой из четырёх сторон, а при нечётной — от обеих точек у её середины. */
const leansOf = (size: number) => [0, 359, 90, 89, 180, 179, 270, 269].map(lean => ({ angle: cubeAngle(size, lean), middle: cubeMiddle(size, lean) }));
/** Тот же куб в одной записи на всех: по ней не узнать, с какой стороны его ставили. */
export function plainCube<T extends Area>(area: T): T {
  const middle = cubeMiddle(area.size, area.angle), x = area.origin.x + middle.x, y = area.origin.y + middle.y;
  for (const { angle, middle } of leansOf(area.size)) {
    const origin = { x: Math.round(x - middle.x), y: Math.round(y - middle.y) }, off = Math.abs(origin.x + middle.x - x) + Math.abs(origin.y + middle.y - y);
    if (off < tie && origin.x >= 0 && origin.y >= 0) return { ...area, origin, angle };
  }
  return area;
}

/** Куб на расстоянии: его середина ближе всего к to, а если до клетки под to оттуда не достать, он сдвинут, пока она не откроется.
 *  Записан от той стороны, что ближе к существу: от неё и считают дальность. */
export function cubeAt(space: Space, size: number, to: Point, field?: AimField, reach?: number): Laid {
  const { x, y, width } = space, length = size / feetPerCell, left = Math.round(to.x - length / 2), top = Math.round(to.y - length / 2);
  const leans = leansOf(size), laid = (left: number, top: number): Laid | undefined => {
    let best: Laid | undefined, least = Infinity;
    for (const { angle, middle } of leans) {
      const origin = { x: Math.round(left + length / 2 - middle.x), y: Math.round(top + length / 2 - middle.y) };
      const far = Math.max(x - origin.x, origin.x - x - width, y - origin.y, origin.y - y - width, 0);
      if (origin.x >= 0 && origin.y >= 0 && far < least) { best = { origin, angle }; least = far; }
    }
    return best;
  };
  const options = [laid(left, top) ?? { origin: { x: Math.max(0, left), y: Math.max(0, top) }, angle: 0 }];
  if (field?.walls.length) {
    const goal = { x: Math.floor(to.x), y: Math.floor(to.y) }, shifts: Point[] = [];
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const covers = (low: number, at: number) => at + 1 > low && at < low + length;
      if ((i || j) && covers(left + i, goal.x) && covers(top + j, goal.y)) shifts.push({ x: i, y: j });
    }
    options.push(...shifts.sort((a, b) => a.x ** 2 + a.y ** 2 - b.x ** 2 - b.y ** 2).flatMap(({ x, y }) => laid(left + x, top + y) ?? []));
  }
  const area = firstOpen(space, { kind: "cube", size, width: feetPerCell }, to, options, field);
  // PHB RU, с. 204, 226. На небольшой карте середина большого куба может лежать и за краем.
  // При касании тогда указывают сторону, а начало остаётся у самого заклинателя.
  return reach === feetPerCell && gapToPoint(space, area.origin) > reach ? cubeFrom(space, size, to, field) : area;
}

const degrees = (x: number, y: number) => (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
/** Через что линия такой ширины проводит свою середину: клетка под to или ближайшее к to пересечение, при равенстве дальнее от from. */
function lineGoal(width: number, from: Point, to: Point): Point {
  const near = (from: number, to: number) => oddRows(width) ? Math.floor(to) + 0.5 : to < from ? Math.ceil(to - 0.5) : Math.floor(to + 0.5);
  return { x: near(from.x, to.x), y: near(from.y, to.y) };
}

/** Линия, которая начинается под from и идёт на to, от клетки к клетке. Показали одну и ту же — остаётся угол angle. */
export function lineBetween(width: number, from: Point, to: Point, angle: number): Laid {
  const start = lineGoal(width, from, from), goal = lineGoal(width, from, to), dx = goal.x - start.x, dy = goal.y - start.y;
  if (dx || dy) angle = degrees(dx, dy);
  if (!oddRows(width)) return { origin: start, angle };
  // Точка стоит у того угла первой клетки, от которого линия уходит.
  const quarter = Math.floor(angle / 90);
  return { origin: { x: start.x + (quarter % 3 ? 0.5 : -0.5), y: start.y + (quarter < 2 ? -0.5 : 0.5) }, angle };
}

/** Стена на расстоянии: середина под to, сама поперёк взгляда существа, вдоль сетки или по диагонали. turn — на сколько восьмых повернули.
 *  Не помещается у края доски — съезжает вдоль себя. */
export function wallAcross({ x, y, width: side }: Space, { size, width }: Pick<Area, "size" | "width">, to: Point, turn = 0, board: Board = { cols: Infinity, rows: Infinity }): Laid {
  const dx = to.x - x - side / 2, dy = to.y - y - side / 2, way = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 2 + turn, angle = way * Math.PI / 4;
  const half = (size - feetPerCell) / feetPerCell / 2, step = { x: Math.round(Math.cos(angle)), y: Math.round(Math.sin(angle)) }, long = half / Math.hypot(step.x, step.y);
  const start = { x: to.x - step.x * long, y: to.y - step.y * long }, steps = Math.floor(2 * long);
  const on = (k: number) => { const x = start.x + step.x * k, y = start.y + step.y * k; return x >= 0 && y >= 0 && x < board.cols && y < board.rows; };
  let slide = 0;
  while (!on(slide) && slide <= steps) slide++;
  if (!on(slide)) slide = 0;
  else if (!slide) while (!on(slide + steps) && on(slide - 1)) slide--;
  start.x += step.x * slide, start.y += step.y * slide;
  return lineBetween(width, start, { x: start.x + step.x * 2, y: start.y + step.y * 2 }, 0);
}
/** Футы до ближайшей клетки стены: в пределах дистанции должна быть хоть одна её точка, PHB RU, с. 246. */
export const feetToWall = (from: Space, area: Area, board: Board, alternating = false): number =>
  Math.min(...areaCells(area, board).map(c => gap(from, { ...c, width: 1 }, alternating)));
/** Линия на расстоянии от существа: начинается под to и смотрит от него. */
export function lineAway({ x, y, width: side }: Space, width: number, to: Point, angle: number): Laid {
  const middle = { x: x + side / 2, y: y + side / 2 }, start = lineGoal(width, middle, to);
  return lineBetween(width, start, { x: 3 * start.x - 2 * middle.x, y: 3 * start.y - 2 * middle.y }, angle);
}

/** Линия от существа: точка на пересечении сетки у его края, самого существа внутри нет. Середина линии проходит через клетку под to
 *  и ближе всего к середине существа. Закрыла преграда эту клетку — берётся ближайшая линия, откуда она открыта. PHB RU, с. 204. */
export function lineFrom(space: Space, { size, width }: Pick<Area, "size" | "width">, to: Point, field?: AimField): Laid {
  const { x, y, width: side } = space, half = side / 2, middle = { x: x + half, y: y + half }, own = cellsOf(space), pointed = lineGoal(width, middle, to);
  const clear = half + Math.ceil(width / feetPerCell), out = oddRows(width) ? 0.5 : 0, last = side + 2 * out, options: (Laid & { off: number })[] = [];
  // Мимо стены линия проходит и чуть в стороне от середины клетки, поэтому за преградой пробуем и соседние места.
  const asides = field?.walls.length ? [-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => ({ x, y }))) : [{ x: 0, y: 0 }];
  for (const aside of asides) {
    const dx = pointed.x + aside.x - middle.x, dy = pointed.y + aside.y - middle.y, far = Math.max(Math.abs(dx), Math.abs(dy));
    // Вплотную к существу направлений мало, а внутри него нет совсем: смотрим туда же, но дальше. Нечётное число шагов попадает в те же места клеток.
    const away = far ? { x: dx, y: dy } : { x: 1, y: 0 };
    let steps = 1;
    while ((far || 1) * steps < clear) steps += 2;
    const aim = { x: middle.x + away.x * steps, y: middle.y + away.y * steps };
    // Начало: клетка вплотную к существу или пересечение на его краю.
    for (let j = 0; j <= last; j++) for (let i = 0; i <= last; i++) {
      if (i && j && i < last && j < last) continue;
      const start = { x: x - out + i, y: y - out + j }, line = lineBetween(width, start, aim, 0), { origin } = line;
      if (origin.x < x || origin.x > x + side || origin.y < y || origin.y > y + side) continue;
      const inside = lineTest({ kind: "line", ...line, size: 2 * side * feetPerCell, width });
      if (own.some(cell => inside(cell.x, cell.y))) continue;
      const way = line.angle * Math.PI / 180, off = Math.abs((middle.x - start.x) * Math.sin(way) - (middle.y - start.y) * Math.cos(way));
      options.push({ ...line, off: aside.x || aside.y ? off + last + width : off });
    }
  }
  const { origin, angle } = firstOpen(space, { kind: "line", size, width }, to, options.sort(byOff), field);
  return { origin, angle };
}

// DMG RU, с. 250. Точка стоит на пересечении сетки, поэтому клетка целиком лежит в одной четверти.
// Отражаем её в первую и считаем площадь круга внутри клетки.
function circleTest({ origin, size }: Area) {
  const r = size / feetPerCell;
  const arc = (t: number) => Math.sqrt(Math.max(0, r * r - t * t));
  const integral = (t: number) => (t * arc(t) + r * r * Math.asin(t / r)) / 2;
  return (col: number, row: number) => {
    const x = Math.abs(col + 0.5 - origin.x) - 0.5, y = Math.abs(row + 0.5 - origin.y) - 0.5;
    // Шар в одну клетку стоит посреди неё и до углов не достаёт.
    if (r <= 0.5 && x === -0.5 && y === -0.5) return Math.PI * r * r >= 0.5;
    if (x * x + y * y >= r * r) return false;
    if ((x + 1) ** 2 + (y + 1) ** 2 <= r * r) return true;
    // От x до a клетка закрыта целиком, от a до b её режет дуга.
    const a = Math.max(x, arc(y + 1)), b = Math.min(x + 1, arc(y));
    return a - x + integral(b) - integral(a) - y * (b - a) >= 0.5 - epsilon;
  };
}

// Порог в половину клетки DMG RU, с. 250, даёт только кругам. У конуса и куба стол считает любое наложение.
// Разделяющие оси — нормали клетки и выпуклой фигуры.
function polygonTest(vertices: readonly Point[]) {
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (const [i, a] of vertices.entries()) {
    const b = vertices[(i + 1) % vertices.length]!, length = Math.hypot(b.x - a.x, b.y - a.y);
    axes.push({ x: (a.y - b.y) / length, y: (b.x - a.x) / length });
  }
  const bands = axes.map(({ x, y }) => {
    const projections = vertices.map(v => x * v.x + y * v.y);
    // Полоса расширена на полуширину проекции клетки: тогда хватает проверки её центра.
    const half = (Math.abs(x) + Math.abs(y)) / 2;
    return { x, y, min: Math.min(...projections) - half, max: Math.max(...projections) + half };
  });
  return (col: number, row: number) => bands.every(({ x, y, min, max }) => {
    const center = (col + 0.5) * x + (row + 0.5) * y;
    return center > min + epsilon && center < max - epsilon;
  });
}

/** Линия задевает клетку, если накрыла её середину. Договорённость стола: при любом наложении косая линия в 5 футов била бы по трём
 *  рядам. Середины идут подряд без пропусков, потому что линия не уже клетки: тонкая бьёт по всем клеткам, через которые проходит. */
function lineTest(area: Area) {
  const [a, b, , d] = areaPolygon({ ...area, size: Math.max(area.size, feetPerCell), width: Math.max(area.width, feetPerCell) });
  const within = (p: Point, to: Point) => {
    const x = to.x - a!.x, y = to.y - a!.y, long = Math.hypot(x, y), along = ((p.x - a!.x) * x + (p.y - a!.y) * y) / long;
    return along >= -epsilon && along <= long + epsilon;
  };
  return (col: number, row: number) => {
    const center = { x: col + 0.5, y: row + 0.5 };
    return within(center, b!) && within(center, d!);
  };
}

/** Клетки области по строкам, преграды не учтены. */
export function areaCells(area: Area, { cols, rows }: Board): Point[] {
  const vertices = areaPolygon(area);
  if (area.kind === "cube") {
    // Куб стоит вдоль сетки: его клетки — прямоугольник.
    const [xs, ys] = [vertices.map(p => p.x), vertices.map(p => p.y)], cells: Point[] = [];
    const right = Math.min(cols, Math.ceil(Math.max(...xs) - epsilon)), bottom = Math.min(rows, Math.ceil(Math.max(...ys) - epsilon));
    for (let y = Math.max(0, Math.floor(Math.min(...ys) + epsilon)); y < bottom; y++) for (let x = Math.max(0, Math.floor(Math.min(...xs) + epsilon)); x < right; x++) cells.push({ x, y });
    return cells;
  }
  const inside = area.kind === "line" ? lineTest(area) : vertices.length ? polygonTest(vertices) : circleTest(area);
  const { origin: { x, y }, size } = area, r = size / feetPerCell, box = vertices.length ? vertices : [{ x: x - r, y: y - r }, { x: x + r, y: y + r }];
  // Линия не уже и не короче клетки, поэтому вокруг вершин берём ещё ряд.
  const [xs, ys] = [box.map(p => p.x), box.map(p => p.y)], cells: Point[] = [];
  const [left, right, top, bottom] = [Math.floor(Math.min(...xs)) - 1, Math.ceil(Math.max(...xs)) + 1, Math.floor(Math.min(...ys)) - 1, Math.ceil(Math.max(...ys)) + 1];
  const hole = area.hollow && size > feetPerCell ? circleTest({ ...area, size: size - feetPerCell }) : () => false;
  for (let y = Math.max(0, top); y < Math.min(rows, bottom); y++) for (let x = Math.max(0, left); x < Math.min(cols, right); x++) if (inside(x, y) && !hole(x, y)) cells.push({ x, y });
  return cells;
}

/** Лучи идут между центрами клеток, поэтому пересечение сетки сдвинуто на полклетки. */
const crossing = ({ x, y }: Point): Point => ({ x: x - 0.5, y: y - 0.5 });
const squared = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
/** Ближайшая подходящая клетка, при равенстве первая в списке. */
function nearest(cells: readonly Point[], to: Point, open: (cell: Point) => boolean = () => true) {
  let best: Point | undefined, least = Infinity;
  for (const cell of cells) {
    const d = squared(cell, to);
    if (d < least && open(cell)) { best = cell; least = d; }
  }
  return best;
}

/** Откуда область идёт, пока не известно, кто её накладывает: у куба с нечётной стороной и у прямой линии в нечётное число рядов это
 *  середина стороны первой клетки. От какого из двух её углов фигура записана, значения не имеет. */
function openPoint({ kind, origin, angle, size, width }: Area): Point {
  const { quarter, back } = facing(angle);
  if (kind === "cube" ? size / feetPerCell % 2 !== 1 : kind !== "line" || angle !== quarter * 90 || !oddRows(width)) return origin;
  const lean = back ? -0.5 : 0.5;
  return quarter % 2 ? { x: origin.x + (quarter === 1 ? -lean : lean), y: origin.y } : { x: origin.x, y: origin.y + (quarter ? -lean : lean) };
}

/** Откуда идут лучи. Точка на преграде сдвинута к near, иначе область била бы по обе стороны.
 *  Если точка от near закрыта, лучи начинаются перед первой преградой на пути к ней. */
function raysFrom(walls: readonly Wall[], area: Area) {
  const { near, from, origin } = area;
  if (from) return crossing(from);
  const at = crossing(near ? origin : openPoint(area));
  return near ? before(near, at, firstContact(walls, near, at)) : at;
}

/** Прямоугольник вокруг клеток и точек, у точек с полем pad. */
function boxOf(cells: readonly Point[], points: readonly Point[], pad = 0): Box {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const add = ({ x, y }: Point, wide: number) => {
    box.left = Math.min(box.left, x); box.right = Math.max(box.right, x + wide);
    box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y + wide);
  };
  for (const cell of cells) add(cell, 1);
  for (const { x, y } of points) add({ x: x + 0.5 - pad, y: y + 0.5 - pad }, 2 * pad);
  return box;
}

/** Преграда задевает прямоугольник. Ни один луч между его точками за него не выходит. */
const meets = (w: Wall, { left, top, right, bottom }: Box) => blocks(w, true)
  && Math.max(w.from.x, w.to.x) >= left - rayEpsilon && Math.min(w.from.x, w.to.x) <= right + rayEpsilon
  && Math.max(w.from.y, w.to.y) >= top - rayEpsilon && Math.min(w.from.y, w.to.y) <= bottom + rayEpsilon;
const wallsAround = (walls: readonly Wall[], cells: readonly Point[], from: Point) => { const box = boxOf(cells, [from]); return walls.filter(w => meets(w, box)); };

/** Проверка свободной линии для многих лучей: стены разложены по строкам сетки, луч смотрит только свои строки. */
function rayTest(walls: readonly Wall[], { rows }: Board) {
  const byRow = new Map<number, Wall[]>();
  for (const w of walls) {
    const last = Math.min(rows, Math.max(w.from.y, w.to.y));
    for (let y = Math.max(-1, Math.floor(Math.min(w.from.y, w.to.y))); y <= last; y++) {
      const row = byRow.get(y);
      if (row) row.push(w); else byRow.set(y, [w]);
    }
  }
  return (from: Point, to: Point) => {
    const a = Math.floor(from.y + 0.5), b = Math.floor(to.y + 0.5);
    for (let y = Math.min(a, b); y <= Math.max(a, b); y++) if (!lineOfSight(byRow.get(y) ?? [], from, to, true)) return false;
    return true;
  };
}

/** Клетки, до которых область доходит. Нет свободной линии от точки — клетка не задета, стекло тоже преграда. PHB RU, с. 204. */
export function effectCells(walls: readonly Wall[], area: Area, board: Board): Point[] {
  return spreadCells(walls, areaCells(area, board), raysFrom(walls, area), board, area.aroundCorners);
}

/** Клетки фигуры, до которых от её начала from есть прямая, а огибающая углы дотекает и дальше. PHB, с. 204. */
export function spreadCells(walls: readonly Wall[], cells: Point[], from: Point, board: Board, aroundCorners?: boolean): Point[] {
  const box = boxOf(cells, [from]);
  if (!cells.length || !walls.some(w => meets(w, box))) return cells;
  const look = lookAt(walls, box, board)!, seen = look.from(from);
  if (!aroundCorners) return cells.filter(cell => look.has(seen, cell));
  const open = rayTest(walls.filter(w => meets(w, box)), board);

  // Огибание углов. PHB RU, с. 248, 284. Договорённость стола: область растекается внутри своей фигуры через общие
  // стороны клеток. По диагонали между сошедшимися стенами, сквозь окно и закрытую дверь она не проходит.
  const key = (x: number, y: number) => x + board.cols * y;
  const remaining = new Map(cells.map(c => [key(c.x, c.y), c]));
  const queue: Point[] = [];
  const enter = (start: Point, x: number, y: number) => {
    if (x < 0 || x >= board.cols) return;
    const cell = remaining.get(key(x, y));
    if (!cell || !open(start, cell)) return;
    remaining.delete(key(x, y));
    queue.push(cell);
  };
  // Клетка с прямой линией от точки задета и без огибания, даже если соседние с ней закрыты. PHB RU, с. 204.
  for (const cell of cells) enter(from, cell.x, cell.y);
  for (const cell of queue) {
    enter(cell, cell.x - 1, cell.y);
    enter(cell, cell.x + 1, cell.y);
    enter(cell, cell.x, cell.y - 1);
    enter(cell, cell.x, cell.y + 1);
  }
  return cells.filter(c => !remaining.has(key(c.x, c.y)));
}

/** Клетка заклинателя со свободной линией до точки, ближайшая к ней; нет такой — undefined. Стекло преграждает. PHB RU, с. 204. */
export function sourceCell(walls: readonly Wall[], caster: Space, origin: Point): Point | undefined {
  const at = crossing(origin);
  return nearest(cellsOf(caster), at, cell => reachesPoint(walls, cell, at));
}

/** Клетка для near. Путь от неё до точки свободен, и лежит она с той же стороны преград, что и клетка заклинателя source. */
function nearCell(walls: readonly Wall[], source: Point, origin: Point): Point {
  const { x, y } = origin, at = crossing(origin);
  const around = [{ x: x - 1, y: y - 1 }, { x, y: y - 1 }, { x: x - 1, y }, { x, y }];
  const solid = wallsAround(walls, [source, ...around], at);
  // Центр клетки бывает виден мимо конца короткой стены, хотя сама клетка за ней. Поэтому стороны сверяются у самой точки.
  const close = solid.filter(w => onWall(w, origin, 0.02)), side = before(source, at);
  const suits = (cell: Point) => cell.x >= 0 && cell.y >= 0 && lineOfSight(close, before(cell, at), side, true) && reachesPoint(solid, cell, at);
  const beside = nearest(around, source, cell => suits(cell) && lineOfSight(solid, source, cell, true));
  if (beside) return beside;
  // Тесный угол: ближайшая к точке клетка из прямоугольника между ней и source. При равенстве выше, затем левее.
  const cells: Point[] = [];
  for (let row = Math.min(source.y, y); row <= Math.max(source.y, y - 1); row++) {
    for (let col = Math.min(source.x, x); col <= Math.max(source.x, x - 1); col++) cells.push({ x: col, y: row });
  }
  return cells.sort((a, b) => squared(a, at) - squared(b, at)).find(suits) ?? source;
}

/** Точки, откуда могла бы расходиться область: вся грань куба или ближний край линии, через полклетки. */
function rim(area: Area): { sides: [Point, Point][]; points: Point[] } {
  const [a, b, c, d] = areaPolygon(area) as [Point, Point, Point, Point];
  const sides: [Point, Point][] = area.kind === "cube" ? [[a, b], [b, c], [c, d], [d, a]] : [[a, d]], points = area.kind === "line" ? [area.origin] : [];
  for (const [p, q] of sides) {
    const steps = Math.ceil(2 * Math.hypot(q.x - p.x, q.y - p.y) - epsilon);
    for (let i = 0; i <= steps; i++) points.push({ x: p.x + (q.x - p.x) * i / steps, y: p.y + (q.y - p.y) * i / steps });
  }
  return { sides, points };
}
/** Где отрезок между центрами клеток входит через сторону pq. */
function entry(from: Point, to: Point, [p, q]: [Point, Point]): Point | undefined {
  const x = from.x + 0.5, y = from.y + 0.5, dx = to.x - from.x, dy = to.y - from.y, ex = q.x - p.x, ey = q.y - p.y, across = dx * ey - dy * ex;
  if (Math.abs(across) < epsilon) return;
  const t = ((p.x - x) * ey - (p.y - y) * ex) / across, u = ((p.x - x) * dy - (p.y - y) * dx) / across;
  return t >= 0 && t <= 1 && u >= -epsilon && u <= 1 + epsilon ? { x: x + t * dx, y: y + t * dy } : undefined;
}

/** Клетки области набором и участок, где она лежит вместе с заклинателем. */
interface Ground { look: Look; cells: Point[]; shape: Cells; where: number[] }
/** undefined — преград рядом нет, и выбирать точку незачем. */
function groundOf(walls: readonly Wall[], caster: Space, area: Area, board: Board): Ground | undefined {
  const cells = areaCells(area, board), box = boxOf([...cells, ...cellsOf(caster)], [area.origin, ...areaPolygon(area)].map(crossing), 0.5);
  if (!walls.some(w => meets(w, box))) return;
  const look = lookAt(walls, box, board)!, shape = look.mask(cells);
  return { look, cells, shape, where: [...shape.keys()].filter(i => shape[i]) };
}

/** Точку на грани куба и на ближнем краю линии выбирает заклинатель, PHB RU, с. 204, поэтому стол берёт лучшую для него: ту, откуда
 *  закрыто меньше всего клеток, при равенстве ближайшую к нему. Годятся точки, до которых от него свободная линия, а у области, прижатой
 *  к нему стороной, — только те, что на его собственном краю: она расходится от него самого. Точка на преграде бьёт с той стороны, откуда на неё
 *  смотрят. Выбор зависит от того, где лежит область, а не от того, как она записана. undefined — такой точки нет. */
function faceSource({ look, cells, shape, where }: Ground, caster: Space, area: Area, board: Board, goal?: Point): Start | undefined {
  const own = cellsOf(caster), middle = { x: caster.x + caster.width / 2, y: caster.y + caster.width / 2 }, { sides, points } = rim(area);
  const touching = ({ x, y }: Point) => x >= caster.x - epsilon && x <= caster.x + caster.width + epsilon && y >= caster.y - epsilon && y <= caster.y + caster.width + epsilon;
  const near = points.filter(touching), beside = near.some(p => Math.hypot(p.x - near[0]!.x, p.y - near[0]!.y) > tie) && !cells.some(c => contains(caster, c));
  const key = [caster.x, caster.y, caster.width].join(), starts: { start: Start; point: Point }[] = [];
  const offer = (point: Point) => {
    if (point.x < -epsilon || point.y < -epsilon || point.x > board.cols + epsilon || point.y > board.rows + epsilon || beside && !touching(point)) return;
    const start = look.start(own, key, point);
    if (start) starts.push({ start, point });
  };
  points.forEach(offer);
  // Несколько точек грани вразбивку: хуже лучшей из них выбранная не будет, и остальные отсеиваются раньше.
  let least = 0;
  for (let i = 0; i < starts.length; i += 7) least = look.count(starts[i]!.start, shape, where, least) ?? least;
  // Прямые от заклинателя к самим клеткам: кого он видит, того одна из точек точно видит тоже.
  const eyes = own.map(cell => ({ cell, open: look.from(cell) }));
  for (const cell of cells) {
    let eye: Point | undefined, least = Infinity;
    for (const one of eyes) {
      const far = squared(one.cell, cell);
      if (far < least && look.has(one.open, cell)) { eye = one.cell; least = far; }
    }
    if (eye) for (const side of sides) { const point = entry(eye, cell, side); if (point) offer(point); }
  }
  // Ни одна из точек, откуда видна клетка goal, лучшей не станет: дальше можно не считать.
  if (goal && !starts.some(({ start }) => look.sees(start, goal) && look.count(start, shape, where, least) !== undefined)) return;
  let best: Start & { hit: number; far: number } | undefined;
  for (const { start, point } of starts) {
    const hit = look.count(start, shape, where, best?.hit ?? least);
    if (hit === undefined) continue;
    const far = Math.hypot(point.x - middle.x, point.y - middle.y), { at } = start;
    if (!best || hit > best.hit || far < best.far - tie || far < best.far + tie && (at.y - best.at.y || at.x - best.at.x) < 0) best = { ...start, hit, far };
  }
  return best;
}
/** Область от заклинателя с учётом преград: у куба и линии выбрана точка на грани, у прочих на преграде поставлена near.
 *  Нет свободной линии до точки — undefined. Без board клетки за дальним краем поля считаются открытыми. */
export function aimArea(walls: readonly Wall[], caster: Space, area: Area, board?: Board): Area | undefined {
  const { near: _, from: __, ...aimed } = area;
  if (area.kind === "cube" || area.kind === "line") {
    const reach = [...areaPolygon(area), { x: caster.x + caster.width, y: caster.y + caster.width }];
    const field = board ?? { cols: Math.ceil(Math.max(...reach.map(p => p.x))) + 1, rows: Math.ceil(Math.max(...reach.map(p => p.y))) + 1 };
    const ground = groundOf(walls, caster, aimed, field);
    if (!ground) return aimed;
    const { look, shape, where } = ground, key = [caster.x, caster.y, caster.width, area.kind, area.origin.x, area.origin.y, area.angle, area.size, area.width].join();
    if (look.chosen.size > 5000) look.chosen.clear();
    if (!look.chosen.has(key)) look.chosen.set(key, faceSource(ground, caster, aimed, field));
    const source = look.chosen.get(key);
    if (!source) return;
    // Ничего не меняет — не пишем: область читается и без неё.
    const chosen = { ...aimed, from: { x: source.at.x + 0.5, y: source.at.y + 0.5 } };
    if (!area.aroundCorners) { const plain = look.from(raysFrom(walls, aimed)), open = look.from(source.at); return where.every(i => !((plain[i]! ^ open[i]!) & shape[i]!)) ? aimed : chosen; }
    const [plain, spread] = [aimed, chosen].map(a => effectCells(walls, a, field));
    return plain!.length === spread!.length && plain!.every((c, i) => samePoint(c, spread![i]!)) ? aimed : chosen;
  }
  const source = sourceCell(walls, caster, area.origin);
  if (!source) return;
  if (!walls.some(w => blocks(w, true) && onWall(w, area.origin))) return aimed;
  return { ...aimed, near: nearCell(walls, source, area.origin) };
}

/** Пересечение сетки со свободной линией от заклинателя, ближайшее к hit. При равенстве ближе к заклинателю, выше, левее.
 *  Круг поиска растёт вдвое: обычно хватает первого, а большую карту целиком перебирать незачем. */
function nearestCrossing(walls: readonly Wall[], caster: Space, hit: Point, { cols, rows }: Board) {
  const cells = cellsOf(caster);
  for (let inner = -1, outer = 1; inner < cols + rows; inner = outer, outer *= 2) {
    const ring: (Point & { far: number })[] = [];
    for (let y = Math.max(0, Math.floor(hit.y - outer)); y <= Math.min(rows, hit.y + outer + 1); y++) {
      for (let x = Math.max(0, Math.floor(hit.x - outer)); x <= Math.min(cols, hit.x + outer + 1); x++) {
        const far = Math.hypot(x - hit.x, y - hit.y);
        if (far > inner && far <= outer + tie) ring.push({ x, y, far });
      }
    }
    ring.sort((a, b) => a.far - b.far);
    const first = ring.find(p => sourceCell(walls, caster, p));
    if (!first) continue;
    const away = ({ x, y }: Point) => Math.min(...cells.map(cell => squared(cell, crossing({ x, y }))));
    const [best] = ring.filter(p => p.far >= first.far && p.far <= first.far + tie && sourceCell(walls, caster, p))
      .sort((a, b) => away(a) - away(b) || a.y - b.y || a.x - b.x);
    return { x: best!.x, y: best!.y };
  }
}

/** То же, что aimArea, но точка за преградой переносится перед неё. PHB RU, с. 204. */
export function placeArea(walls: readonly Wall[], caster: Space, area: Area, board: Board): { area: Area; moved: boolean } {
  const aimed = aimArea(walls, caster, area, board);
  if (aimed) return { area: aimed, moved: false };
  const cells = cellsOf(caster), at = crossing(area.origin);
  // Сначала стены вокруг заклинателя: они чаще других обрывают луч, и поиск точки кончается быстро.
  const solid = [...wallsAround(walls, cells, cells[0]!), ...walls.filter(w => blocks(w, true))];
  const start = nearest(cells, at)!, t = firstContact(solid, start, at);
  const hit = { x: start.x + 0.5 + t * (at.x - start.x), y: start.y + 0.5 + t * (at.y - start.y) };
  const origin = nearestCrossing(solid, caster, hit, board);
  if (origin) return { area: aimArea(solid, caster, { ...area, origin }, board) ?? { ...area, origin }, moved: true };
  // В коридоре уже клетки не видно ни одного пересечения сетки. Область возникает там, где прямая упёрлась в преграду:
  // near — клетка упора или следующая за ней к заклинателю, видная от него, точка — её угол у места упора.
  const stop = before(start, at, t), stopCell = { x: Math.floor(stop.x + 0.5), y: Math.floor(stop.y + 0.5) };
  const near = trace([stopCell, start]).find(cell => lineOfSight(solid, start, cell, true)) ?? start;
  const corner = (value: number, low: number) => Math.max(low, Math.min(low + 1, Math.round(value)));
  return { area: { ...area, origin: { x: corner(hit.x, near.x), y: corner(hit.y, near.y) }, near }, moved: true };
}