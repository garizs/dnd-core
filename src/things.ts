// Предметы на поле: куда встают, как двигаются по приказу, что занимают и когда исчезают. Правила 7.5–7.7, 7.10 и 7.11 спеки.
// Всё отличие одного предмета от другого лежит в Placed. Клетки зон, касания и сроки — field.ts.
import { protectionFrom, type Effects } from "./influence.js";
import { adjustedDamage, applyDamageTypes, type DamagePart } from "./combat.js";
import { anchored, fieldCells, kindOf, type FieldView } from "./field.js";
import { aimArea, effectCells, sourceCell, type Area } from "./geometry/areas.js";
import { cellsOf, coord, feetPerCell, fits, gap, gapToPoint, inBounds, overlaps, samePoint, spanOf, type Board, type Point, type Space } from "./geometry/grid.js";
import { planPaths, spansWall, type Occupant, type Path } from "./geometry/path.js";
import { compileWalls, lineOfSight, type Wall } from "./geometry/walls.js";
import type { Carry, DamageType, OnField, Placed, Size } from "./mechanic.js";
import { farther, no } from "./refusals.js";

const sizeOf = (what: Placed): Size => "shape" in what.cells ? "medium" : what.cells.size;
const spaceAt = (what: Placed, { x, y }: Point): Space => ({ x, y, width: spanOf(sizeOf(what)) });
/** Место предмета. У зоны это одна клетка: точка, от которой она поставлена. */
export const thingSpace = (one: Pick<OnField, "what" | "at">): Space => spaceAt(one.what, one.at);

/** Откуда считаем: от хозяина при наложении или от самого предмета при приказе. */
export type From = { owner: Space; reach: number } | { thing: OnField; feet: number };
const originOf = (from: From): Space => "owner" in from ? from.owner : thingSpace(from.thing);

/** Хотя бы одна свободная линия между местами. Стекло заклинание не пропускает. PHB RU, с. 204. */
function open(walls: readonly Wall[], a: Space, b: Space) {
  const ends = cellsOf(b);
  return cellsOf(a).some(p => ends.some(q => lineOfSight(walls, p, q, true)));
}

/** PHB RU, с. 232, 236. Датчик нельзя создать за границей. Уже существующий может летать на своей стороне. */
function sensorLimits(v: FieldView, what: Placed) {
  if (!what.eyes || !("darkvision" in what.eyes)) return [];
  return v.field.filter(one => one.what.inside?.while?.some(m => "blocks" in m && m.blocks === "entry:sensor"))
    .map(one => new Set(fieldCells(v, one).map(coord)));
}

/** Куда предмет долетит по приказу с каждого из мест starts. Он парит: стены держат, местность и существа нет. */
function flights(v: FieldView, { uid, what }: OnField, starts: readonly Space[], feet: number): Map<string, Path>[] {
  const blocked = compileWalls(v.walls, v.board), limits = sensorLimits(v, what);
  return starts.map(start => planPaths({
    allowStep: limits.length ? (a, b) => limits.every(area => area.has(coord(a)) === area.has(coord(b))) : undefined,
    mover: { ...start, id: uid, size: sizeOf(what), side: "neutral" }, others: [], board: v.board,
    ground: blocked === undefined ? {} : { blocked }, ...(v.alternating ? { alternating: true } : {}),
  }).within(feet));
}

// ── Луч ──
/** Круглая зона, которую двигают приказом: «Лунный луч», PHB RU, с. 235–236. Её at — пересечение линий сетки, как у области
 *  при наложении: годятся и дальние края поля, а клетки лежат вокруг точки. undefined — это не луч. */
function rayOf({ kind, move, cells }: Placed): Omit<Area, "origin"> | undefined {
  if (kind !== "zone" || !move || !("shape" in cells) || (cells.shape !== "sphere" && cells.shape !== "cylinder")) return;
  return { kind: cells.shape, size: cells.size, width: cells.size, angle: 0 };
}
/** Четыре клетки, у которых эта точка — угол, по строкам. */
const around = ({ x, y }: Point): Space[] => [{ x: x - 1, y: y - 1 }, { x, y: y - 1 }, { x: x - 1, y }, { x, y }].map(c => ({ ...c, width: 1 }));
/** Ближайшие к точке из клеток, по порядку. Расстояние до середины клетки удвоено: целые числа, поэтому равенство точное. */
function nearest(cells: readonly Space[], { x, y }: Point): Space[] {
  const far = (c: Point) => (2 * (c.x - x) + 1) ** 2 + (2 * (c.y - y) + 1) ** 2, least = Math.min(...cells.map(far));
  return cells.filter(c => far(c) === least);
}
/** С какой стороны от точки окажется луч, пролетев не больше feet: клетка у неё, до которой ближе всего. undefined — не долетит.
 *  Путь начинают его собственные клетки: точка на стене или на краю поля сама ни в какой клетке не лежит. */
function arrival(v: FieldView, ray: OnField, feet: number): (to: Point) => Space | undefined {
  const own = fieldCells(v, ray).map(({ x, y }) => ({ x, y, width: 1 })), starts = nearest(own.length ? own : around(ray.at), ray.at), paths = flights(v, ray, starts, feet);
  return to => {
    let best: Space | undefined, least = Infinity;
    for (const cell of around(to)) for (const [i, start] of starts.entries()) {
      const path = paths[i]!.get(coord(cell));
      if (!path) continue;
      // Точка прошла столько же, сколько клетка, и ещё сторону клетки, если стоит теперь у другого её угла.
      const turn = Math.max(Math.abs(to.x - cell.x - ray.at.x + start.x), Math.abs(to.y - cell.y - ray.at.y + start.y)), cost = path.cost + feetPerCell * turn;
      if (cost <= feet && cost < least && sourceCell(v.walls, cell, to)) { best = cell; least = cost; }
    }
    return best;
  };
}

/** Есть ли такое место на поле: предмет помещается целиком, точка луча бывает и на дальних краях. */
const onBoard = (what: Placed, at: Point, board: Board): boolean => rayOf(what) ? inBounds(at, { cols: board.cols + 1, rows: board.rows + 1 }) : fits(spaceAt(what, at), board);
/** Свободен ли путь: по приказу предмет летит, при наложении нужна прямая линия от хозяина. */
function wayTo(v: FieldView, what: Placed, from: From): (to: Point) => boolean {
  const ray = rayOf(what);
  if ("owner" in from) {
    const limits = sensorLimits(v, what);
    return to => ray ? !!sourceCell(v.walls, from.owner, to) : !limits.some(area => area.has(coord(to))) && open(v.walls, from.owner, spaceAt(what, to));
  }
  if (ray) {
    const side = arrival(v, from.thing, from.feet);
    return to => !!side(to);
  }
  const [paths] = flights(v, from.thing, [thingSpace(from.thing)], from.feet);
  return to => paths!.has(coord(to));
}

/** Проверка одного места. Путь по приказу ищется один раз на все места. */
export function spotJudge(v: FieldView, what: Placed, from: From): (to: Point) => string | undefined {
  const moved = "thing" in from ? from.thing : undefined, limit = "owner" in from ? from.reach : from.feet;
  // «В пределах дистанции»: рука вырастает заново, и летать ей не нужно. XGE RU, с. 150.
  const owner = moved?.what.move?.by === "owner" ? v.creatures.find(c => c.id === moved.from) : undefined;
  if (moved && owner) from = { owner, reach: limit };
  const origin = originOf(from);
  // От хозяина до луча считают как до точки области, от прежней точки луча до новой — как между клетками.
  const toPoint = !moved && !!rayOf(what), clear = wayTo(v, what, from);
  // Зону ставят и на занятые клетки, свободное место нужно только предмету.
  const taken = what.kind === "thing" && !what.shares ? [...v.creatures, ...v.field.filter(one => one.what.occupies && one.uid !== moved?.uid).map(thingSpace)] : [];
  return to => {
    const space = spaceAt(what, to);
    if (!onBoard(what, to, v.board)) return "За краем поля";
    // Остаться на месте можно всегда, даже если туда уже кто-то встал.
    if (moved && samePoint(moved.at, to)) return;
    if ((toPoint ? gapToPoint(origin, to, v.alternating) : gap(origin, space, v.alternating)) > limit) return farther(limit);
    if (!clear(to)) return no.wall;
    if (taken.some(other => overlaps(space, other))) return no.taken;
  };
}

/** Согласный Маленький или Средний: стоит на своей стороне, и места у обоих одинаковые. */
const swapsWith = (v: FieldView, actor: string, end: Space, who: FieldView["creatures"][number]): boolean =>
  who.width === 1 && end.width === 1 && !who.tiny && who.side !== undefined && who.side === v.creatures.find(t => t.id === actor)?.side;

/** Кандидаты для телепортации и переноса. Занятость и стены проверяют по доступной карте. */
export function landings(beside: readonly Space[], own: number, feet: number, allowed: (p: Point) => boolean) {
  const step = Math.ceil(feet / feetPerCell), found = new Map<string, Point>();
  for (const { x, y, width } of beside) for (let dy = 1 - step - own; dy < width + step; dy++) for (let dx = 1 - step - own; dx < width + step; dx++) {
    const at = { x: x + dx, y: y + dy }, key = at.x + "," + at.y;
    if (!found.has(key) && allowed(at)) found.set(key, at);
  }
  return [...found.values()];
}

/** PHB RU, с. 223. Расстояние считают между деревьями. Два одинаковых шага — внутрь и наружу.
 *  Если на выход не хватает, существо оказывается снаружи у первого дерева. */
export function throughPair(v: Pick<FieldView, "board" | "alternating" | "walls">, owner: Space, jump: { reach: number; strides?: number },
  via: readonly Point[], to: Point, available: number) {
  const [entry, exit] = via, step = (jump.strides ?? 0) / 2;
  if (!step || !entry || !exit || via.length !== 2 || ![entry, exit, to].every(p => inBounds(p, v.board))) return "invalid";
  const a = { ...entry, width: 1 }, b = { ...exit, width: 1 }, space = { ...to, width: owner.width };
  if (gap(owner, a, v.alternating) > step || gap(a, b, v.alternating) > jump.reach || available < step) return "range";
  const far = available >= step * 2, beside = far ? b : a;
  if (gap(space, beside, v.alternating) > step) return "range";
  // Стена между деревьями не препятствует переходу, но в дерево надо войти и из него выйти.
  if (!open(v.walls, owner, a) || !open(v.walls, beside, space)) return "blocked";
  return { feet: far ? step * 2 : step, beside: [beside], reach: step, sight: false };
}

/** PHB RU, с. 269. Растение выхода может стоять где угодно на карте. Обратно связи нет. */
export function linkedExit(board: Board, what: Placed, at: Point, spots: readonly Point[]) {
  const [exit] = spots;
  return what.passage && exit && spots.length === 1 && !overlaps(spaceAt(what, at), { ...exit, width: 1 }) && inBounds(exit, board) ? exit : undefined;
}

/** Телепортация. Видимость проверяем до занятости, чтобы не выдавать, что за закрытой дверью.
 * Путь до клетки не нужен. Сквозь окно видно, а встать поперёк него большой фигурой нельзя. */
export function jumpRefusal(v: FieldView, actor: string, from: Space, to: Point, jump: { reach: number; sight: boolean; /** Идёт или летит. Преграды проверяются по маршруту до клетки. */ flown?: true; /** Со своим можно поменяться местами. */ swap?: true;
  /** Дальность считают от любого из этих мест, а не от себя. */ beside?: readonly Space[] },
  visible: (point: Point) => boolean): "invalid" | "range" | "unseen" | "occupied" | "blocked" | undefined {
  const end = { x: to.x, y: to.y, width: from.width };
  if (samePoint(from, end) || !fits(end, v.board)) return "invalid";
  if (!(jump.beside ?? [from]).some(one => gap(one, end, v.alternating) <= jump.reach)) return "range";
  if (jump.sight && !cellsOf(end).some(p => visible(p) && cellsOf(from).some(q => lineOfSight(v.walls, q, p)))) return "unseen";
  if (end.width > 1 && spansWall(end, v.board, compileWalls(v.walls, v.board))) return "blocked";
  if (!jump.flown && anchored(v, actor, from, end)) return "blocked";
  const other = !!v.creatures.find(t => t.id === actor)?.ethereal;
  for (const t of v.creatures) {
    if (!!t.ethereal !== other || t.id === actor || !overlaps(end, t)) continue;
    if (!jump.swap || !swapsWith(v, actor, end, t)) return "occupied";
    // PHB RU, с. 116, 226, 236. Чужое место должно быть открыто каждому из двоих.
    if (anchored(v, t.id, t, from)) return "blocked";
  }
  if (!other && v.field.some(one => one.what.occupies && overlaps(end, thingSpace(one)))) return "occupied";
}

/** XGE RU, с. 153. Одна опора на клетку, даже если цели сошлись уже после выбора. Явная точка земли остаётся на месте. */
export function groundMarks(figures: readonly (Point & { id: string })[], targets: readonly string[], spots: readonly Point[] = []) {
  const seen = new Set<string>();
  const take = (at: Point) => {
    const key = coord(at);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  const ground = spots.filter(take);
  const named = targets.filter(id => {
    const token = figures.find(t => t.id === id);
    return !token || take(token);
  });
  return { targets: named, spots: ground };
}

/** XGE RU, с. 153. Существа на точке не препятствуют выбору земли под ними. */
export function groundRefusal(v: FieldView, by: Space, to: Point, reach: number, visible: () => boolean) {
  const end = { ...to, width: 1 };
  if (!fits(end, v.board)) return "invalid";
  if (gap(by, end, v.alternating) > reach) return "range";
  if (!visible()) return "unseen";
  if (!cellsOf(by).some(p => lineOfSight(v.walls, p, to, true)) ||
      v.field.some(one => one.what.occupies && overlaps(end, thingSpace(one)) ||
        !one.repels && !one.what.stops && one.what.blocks?.includes("move") && one.cells?.some(cell => samePoint(cell, to)))) return "blocked";
}

/** PHB RU, с. 281, XGE RU, с. 163. Клетка, в которую хозяин ставит чужую фигуру. step — её несут, и стена на пути мешает, без него она телепортируется. */
/** PHB RU, с. 281. Вещь не занимает клетку фигуры. Первую точку надо видеть, для несомой вещи виден её носитель. */
export function itemRefusal(v: FieldView, by: Space, carrier: Space | undefined, points: readonly Point[], rule: Carry, visible: (p: Point) => boolean) {
  const end = points.at(-1), start = carrier ?? (points[0] && { ...points[0], width: 1 });
  if (!rule.lift || !start || !end || points.length !== (carrier ? 1 : 2) || points.some(p => !inBounds(p, v.board))) return "invalid";
  const next = { ...end, width: 1 };
  if (gap(by, start, v.alternating) > rule.reach || gap(by, next, v.alternating) > rule.reach ||
    rule.step !== undefined && gap(start, next, v.alternating) > rule.step) return "range";
  if (!carrier && !visible(start) || !visible(next)) return "unseen";
  if (!open(v.walls, by, start) || !open(v.walls, start, next)) return "blocked";
}

export function carryRefusal(v: FieldView, by: Space, who: { id: string } & Space, to: Point, { reach, step, fromTarget, called, blind }: Carry, visible: (point: Point) => boolean): "invalid" | "range" | "unseen" | "occupied" | "blocked" | undefined {
  const end = { ...to, width: called ? spanOf(called.size) : who.width };
  if (!fits(end, v.board) || step === undefined && samePoint(who, end)) return "invalid";
  if (gap(fromTarget ? who : by, end, v.alternating) > reach || step !== undefined && gap(who, end, v.alternating) > step) return "range";
  if (samePoint(who, end)) return;
  if (!blind && !cellsOf(end).some(p => visible(p) && cellsOf(by).some(q => lineOfSight(v.walls, q, p)))) return "unseen";
  if (end.width > 1 && spansWall(end, v.board, compileWalls(v.walls, v.board))) return "blocked";
  if (step === undefined ? !called && anchored(v, who.id, who, end) : !cellsOf(end).some(p => cellsOf(who).some(q => lineOfSight(v.walls, q, p, true)))) return "blocked";
  if (v.creatures.some(t => (called || t.id !== who.id) && overlaps(end, t)) || v.field.some(one => one.what.occupies && overlaps(end, thingSpace(one)))) return "occupied";
}

/** Где встанет спутник: в 5 футах от прыгуна, с той же стороны, что и был, иначе в ближайшей к ней клетке. undefined — места нет, он остаётся. PHB RU, с. 255. */
export function landsBeside(v: FieldView, actor: { id: string; from: Space; to: Point }, friend: { id: string } & Space): Point | undefined {
  const end = { ...actor.from, ...actor.to }, was = { x: end.x + friend.x - actor.from.x, y: end.y + friend.y - actor.from.y }, taken = v.creatures.filter(t => t.id !== actor.id && t.id !== friend.id);
  const walls = compileWalls(v.walls, v.board), side = friend.width ?? 1, width = end.width ?? 1, found: Point[] = [];
  for (let y = end.y - side; y <= end.y + width; y++) for (let x = end.x - side; x <= end.x + width; x++) {
    const space = { ...friend, x, y };
    if (!fits(space, v.board) || overlaps(space, end) || side > 1 && spansWall(space, v.board, walls) || taken.some(t => overlaps(space, t)) || v.field.some(one => one.what.occupies && overlaps(space, thingSpace(one)))) continue;
    if (anchored(v, friend.id, friend, space)) continue;
    if (cellsOf(space).some(p => cellsOf(end).some(q => lineOfSight(v.walls, q, p)))) found.push({ x, y });
  }
  const far = ({ x, y }: Point) => (x - was.x) ** 2 + (y - was.y) ** 2;
  return found.sort((a, b) => far(a) - far(b) || a.y - b.y || a.x - b.x)[0];
}
/** Куда предмет подтянется за хозяином, см. Placed.trails: самое близкое место, до которого он долетит и откуда до хозяина не дальше положенного. undefined — стоит. */
export function trailed(v: FieldView, one: OnField): Point | undefined {
  const { trails } = one.what, owner = v.creatures.find(c => c.id === one.from), own = thingSpace(one);
  if (trails === undefined || !owner || gap(own, owner, v.alternating) <= trails) return;
  let best: { at: Point; cost: number } | undefined;
  // Из равных — та, что на прямой к хозяину.
  const aside = (at: Point) => Math.hypot(at.x - owner.x, at.y - owner.y);
  for (const { cost, at: { x, y } } of flights(v, one, [own], feetPerCell * (v.board.cols + v.board.rows))[0]!.values()) {
    if ((!best || cost < best.cost || cost === best.cost && aside({ x, y }) < aside(best.at)) && gap({ x, y, width: own.width }, owner, v.alternating) <= trails) best = { at: { x, y }, cost };
  }
  return best?.at;
}
/** Хозяин отошёл дальше, чем место ещё слушается: «Рассвет», XGE RU, с. 163. Считают до ближайшей клетки места. */
export function tooFar(v: FieldView, one: OnField): boolean {
  const limit = one.what.move?.within, owner = v.creatures.find(c => c.id === one.from);
  return limit !== undefined && !!owner && !fieldCells(v, one).some(c => gap(owner, { ...c, width: 1 }, v.alternating) <= limit);
}
/** Почему сюда нельзя, словами. undefined — можно. */
export function spotRefusal(v: FieldView, what: Placed, to: Point, from: From): string | undefined {
  return spotJudge(v, what, from)(to);
}
/** Все допустимые места, по строкам. У луча это точки, поэтому перебор идёт до дальних краёв включительно. */
export function spots(v: FieldView, what: Placed, from: From): Point[] {
  const refusal = spotJudge(v, what, from), out: Point[] = [];
  for (let y = 0; y <= v.board.rows; y++) for (let x = 0; x <= v.board.cols; x++) if (refusal({ x, y }) === undefined) out.push({ x, y });
  return out;
}
/** Достаёт ли предмет из клетки at до цели: не дальше reach футов и есть свободная линия от него. Где стоит хозяин, неважно. */
export function canStrike(v: FieldView, what: Placed, at: Point, target: Space, reach: number): boolean {
  const space = spaceAt(what, at);
  return gap(space, target, v.alternating) <= reach && open(v.walls, space, target);
}
/** Куда встанет, если выбрали цель: не дальше reach футов от неё и не за преградой, ближе всего к месту отсчёта,
 *  при равенстве выше и левее. */
export function landing(v: FieldView, what: Placed, target: Space, reach: number, from: From): Point | undefined {
  const origin = originOf(from);
  // Удвоенное расстояние между серединами: целые числа, поэтому равенство точное.
  function far(to: Point) {
    const { x, y, width } = spaceAt(what, to), shift = width - origin.width;
    return (2 * (x - origin.x) + shift) ** 2 + (2 * (y - origin.y) + shift) ** 2;
  }
  return spots(v, what, from).filter(to => canStrike(v, what, to, target, reach)).reduce<Point | undefined>((best, to) => best && far(best) <= far(to) ? best : to, undefined);
}

/** Переставить. Луч на новом месте складывается заново, как при наложении: режут его здешние стены и край поля, а не прежние.
 *  Мастер носит его и туда, куда не долететь, тогда сторона та, что ближе к прежнему месту. У прочих зон сдвигаются клетки. */
export function movedTo(v: FieldView, one: OnField, to: Point): OnField {
  const ray = rayOf(one.what);
  if (ray && !samePoint(one.at, to)) {
    const area: Area = { ...ray, origin: { x: to.x, y: to.y } };
    const side = arrival(v, one, one.what.move!.feet)(to) ?? nearest(around(to).filter(c => inBounds(c, v.board) && sourceCell(v.walls, c, to)), one.at)[0];
    return { ...one, at: area.origin, cells: effectCells(v.walls, (side && aimArea(v.walls, side, area)) ?? area, v.board) };
  }
  const dx = to.x - one.at.x, dy = to.y - one.at.y, shift = (cells: readonly Point[]) => cells.map(({ x, y }) => ({ x: x + dx, y: y + dy }));
  return { ...one, at: { x: to.x, y: to.y }, ...(one.cells ? { cells: shift(one.cells) } : {}), ...(one.side ? { side: shift(one.side) } : {}), ...(one.pieces ? { pieces: one.pieces.map(p => ({ ...p, cells: shift(p.cells) })) } : {}),
    ...(one.missing ? { missing: one.missing.map(({ at, round }) => ({ at: { x: at.x + dx, y: at.y + dy }, round })) } : {}),
    ...(one.burning ? { burning: one.burning.map(({ at, since }) => ({ at: { x: at.x + dx, y: at.y + dy }, since })) } : {}) };
}
/** Что займёт путь: через такой предмет не пройти и на него не встать никому. */
export function blockers(field: readonly OnField[]): Occupant[] {
  return field.filter(one => one.what.occupies).map(one => ({ ...thingSpace(one), id: one.uid, size: sizeOf(one.what), side: "neutral", corpse: true }));
}

/** Прежние наложения того же правила того же хозяина, если what.replaces. Поставленное мастером хозяина не имеет и ничего не убирает. */
export function replacedBy(field: readonly OnField[], draft: Pick<OnField, "rule" | "from" | "what">): string[] {
  if (!draft.what.replaces || draft.from === undefined) return [];
  // Вторая карточка того же умения («за ячейку») кладёт ту же вещь.
  const same = (one: Pick<OnField, "rule" | "what">) => draft.what.replaces === "card" ? kindOf(one) : kindOf(one).replace(/#\d+$/, "");
  return field.filter(one => one.from === draft.from && same(one) === same(draft)).map(one => one.uid);
}

/** Ударили по предмету: нет хитов — undefined, на нуле — "gone". */
export function struck(one: OnField, amount: number): OnField | "gone" | undefined {
  if (one.hp === undefined) return;
  const hp = one.hp - Math.max(0, amount);
  return hp > 0 ? { ...one, hp } : "gone";
}
/** SRD 5.1, Objects. Предмет неуязвим к яду и психическому урону. Остальное — свойства самого предмета. */
function objectProtection(what: Placed, type?: string) {
  return { immune: type === "poison" || type === "psychic" || what.proof?.some(t => t === type),
    vulnerable: what.weak?.some(t => t === type) };
}
export function objectDamage({ what, uid }: Pick<OnField, "what" | "uid">, parts: readonly DamagePart[], half = false, walls: Effects = []) {
  return applyDamageTypes(parts, new Map(parts.map(({ type }) => [type, { ...objectProtection(what, type),
    resistant: protectionFrom(walls, uid, type as DamageType).resistant }])), { half });
}
/** Из уже видимых клеток подходят только те, у которых есть КД и запас хитов. */
export const breakable = (one: OnField, at: Point) => one.what.ac !== undefined && (one.pieces
  ? one.pieces.some(p => p.cells.some(c => samePoint(c, at))) : one.hp !== undefined && !one.what.panels);
export const strikesObject = (attack: { spell?: unknown; damage?: string; damageType?: string }) =>
  !!attack.damage && !!attack.damageType && !attack.spell;

/** Ударили по стене или предмету. У стены из кусков достаётся куску под at. cells — клетки сломанного куска. undefined — хитов нет или под at пусто. */
export function battered(one: OnField, { amount, type, at }: { amount: number; type?: DamageType; at?: Point }): { left: OnField | "gone"; dealt: number; cells?: Point[] } | undefined {
  const dealt = adjustedDamage(amount, objectProtection(one.what, type)), { pieces, cells } = one;
  if (!pieces) { const left = struck(one, dealt); return left && { left, dealt }; }
  const i = at ? pieces.findIndex(p => p.cells.some(c => samePoint(c, at))) : -1, piece = pieces[i];
  if (!piece || !cells) return;
  const hp = piece.hp - dealt;
  if (hp > 0) return { left: { ...one, pieces: pieces.with(i, { ...piece, hp }) }, dealt };
  const rest = cells.filter(c => !piece.cells.some(p => samePoint(p, c)));
  return { left: rest.length ? { ...one, cells: rest, pieces: pieces.toSpliced(i, 1) } : "gone", dealt, cells: piece.cells };
}
/** Место нанесло урон: budget уменьшился, на нуле — "gone". Без budget — тот же предмет. */
export function dealtBy(one: OnField, amount: number): OnField | "gone" {
  if (one.budget === undefined) return one;
  const budget = one.budget - Math.max(0, amount);
  return budget > 0 ? { ...one, budget } : "gone";
}
