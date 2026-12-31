import { reachesFrom } from "./data/turnBurst.js";
import { blocksBorder } from "./data/borderStep.js";
// Места на поле: какие клетки занимает зона или стена, кого и когда она задевает, что действует внутри, когда кончается.
// Решение владельца от 23 декабря, правило 14.1 и раздел 4 модели. Здесь только ответы: кости, урон и наложения исполняет
// вызывающий. Предметы, которые двигают по приказу, — things.ts.
import { brief, ends, roundsLeft, type Moment } from "./active.js";
import { areaCells, cubeMiddle, effectCells, type Area } from "./geometry/areas.js";
import { cellsOf, trace, feetPerCell, gap, gapToPoint, inBounds, hits, overlaps, samePoint, spanOf, type Board, type Point, type Space } from "./geometry/grid.js";
import { spansExcluded, type Relief } from "./geometry/relief.js";
import { planPaths, slips, type Occupant, counterflow, hostileSides, type Flow, type Ground, type Side } from "./geometry/path.js";
import { blockedStep, compileWalls, lineOfSight, type Wall } from "./geometry/walls.js";

import type { Effects, Facts } from "./influence.js";
import type { ActiveEffect, Trait, Hazard, Mechanic, OnField, Placed, Reach, Shape, Stamp } from "./mechanic.js";

/** up — футы над землёй. */
export interface Walker extends Space { id: string; side?: Side; up?: number; ethereal?: true; /** Крошечный. */ tiny?: true; /** Прицел видит только запрет. */ noTeleport?: true }
/** Погибших в creatures нет. */
export interface FieldView { board: Board; walls: readonly Wall[]; field: readonly OnField[]; creatures: readonly Walker[]; now: Stamp; effects: Effects; facts?: Facts; alternating?: boolean }
type Layout = Omit<FieldView, "effects"> & { effects?: Effects; lightPower?: (cell: Point) => { bright: number; dim: number } };
/** PHB RU, с. 235. Проходят вещи, уже находившиеся под куполом. Позднее полученное оружие,
 * заклинания и временные удары из карточек не дают права стрелять сквозь него. */
export function shotsInside(weapons: readonly { id: string; range?: unknown; spell?: boolean; card?: string; during?: string }[],
    acts: readonly Mechanic[] = []) {
  return [...new Set([
    ...weapons.filter(w => w.range && !w.spell && !w.card && !w.during).map(w => w.id),
    ...acts.filter(a => !a.spell && a.check?.kind === "attack" && a.check.mode === "ranged" && !a.check.spellAbility
      && (!a.tags?.includes("magical") || a.tags.includes("weapon"))).map(a => a.id)
  ])];
}

export const passesShot = (one: Pick<OnField, "shots">, who: string, weapon?: string) =>
  weapon !== undefined && !!one.shots?.[who]?.includes(weapon);

/** Зоны одного вида, наложенные друг на друга, бьют один раз. */
export const kindOf = (one: Pick<OnField, "rule" | "what" | "section">): string => one.section?.order ?? one.rule ?? one.what.name;

const cell = ({ x, y }: Point): Space => ({ x, y, width: 1 });
const cellKey = ({ x, y }: Point) => x + ":" + y;
const keyIn = ({ cols }: Board) => ({ x, y }: Point) => y * cols + x;
const keys = (cells: readonly Point[], board: Board) => new Set(cells.map(keyIn(board)));
const find = (v: Layout, id: string | undefined) => v.creatures.find(c => c.id === id);
/** Одинаковые события идут по времени наложения (правило 6.9). */
const byTime = (a: OnField, b: OnField) => a.since.n - b.since.n || (a.uid < b.uid ? -1 : 1);

// ── Клетки ──
/** 7.24. Точка области на пересечении линий видна, если видна хоть одна примыкающая клетка этой области. */
export const atOrigin = (at: Point, cells: readonly Point[]) => cells.filter(({ x, y }) => (x === at.x || x === at.x - 1) && (y === at.y || y === at.y - 1));
const square = (at: Point, width: number, board: Board) => cellsOf({ ...at, width }).filter(c => inBounds(c, board));
/** Клетки доски не дальше feet от мест, вместе с ними самими, по строкам. */
function around(spaces: readonly Space[], feet: number, board: Board, alternating?: boolean): Point[] {
  const n = Math.floor(feet / feetPerCell), out: Point[] = [];
  const right = Math.min(board.cols - 1, Math.max(...spaces.map(s => s.x + s.width - 1)) + n), bottom = Math.min(board.rows - 1, Math.max(...spaces.map(s => s.y + s.width - 1)) + n);
  for (let y = Math.max(0, Math.min(...spaces.map(s => s.y)) - n); y <= bottom; y++) for (let x = Math.max(0, Math.min(...spaces.map(s => s.x)) - n); x <= right; x++) {
    if (spaces.some(s => gap(s, { x, y, width: 1 }, alternating) <= feet)) out.push({ x, y });
  }
  return out;
}
/** Кольцо толщиной в клетку, по кругу: первая и последняя клетки соседние. */
function ringCells(at: Point, radius: number, board: Board): Point[] {
  const disc = (size: number) => size > 0 ? areaCells({ kind: "cylinder", origin: at, size, width: size, angle: 0 }, board) : [];
  const hole = keys(disc(radius - feetPerCell), board), key = keyIn(board), turn = (c: Point) => Math.atan2(c.y + 0.5 - at.y, c.x + 0.5 - at.x);
  return disc(radius).filter(c => !hole.has(key(c))).sort((a, b) => turn(a) - turn(b));
}

/** Клетки при установке: area — готовая область прицела, cells — нарисованное или линия стены, иначе форма от at.
 *  undefined — своих клеток нет: аура идёт за хозяином, предмет стоит на at. То же, если форма не выбрана или ей нужна область
 *  прицела: конус, линия. Кольцо и стена точки возникновения не имеют, поэтому преграды их не режут. */
export function placeCells(what: Placed, q: { at: Point; area?: Area; cells?: readonly Point[]; chosen?: Record<string, string> }, board: Board, walls: readonly Wall[]): Point[] | undefined {
  const { at, area, cells, chosen } = q, form = what.cells;
  if (what.kind === "thing" || (what.follows && !(area?.kind === "line"))) return undefined;
  if (area) return effectCells(walls, area, board);
  const shape = !("shape" in form) ? undefined : typeof form.shape === "string" ? form.shape : chosen?.[form.shape.choose] as Shape | undefined;
  const size = !("shape" in form) ? spanOf(form.size) * feetPerCell : (shape && form.sizes?.[shape]) ?? form.size, side = Math.floor(size / feetPerCell);
  if (cells) {
    const drawn = cells.filter((c, i) => inBounds(c, board) && cells.findIndex(o => samePoint(o, c)) === i);
    return shape === "wall" ? drawn.slice(0, side) : drawn;
  }
  if (shape === "cube" || !("shape" in form)) return square(at, side, board);
  if (shape === "sphere" || shape === "cylinder") return effectCells(walls, { kind: shape, origin: at, size, width: size, angle: 0 }, board);
  if (shape === "ring") return ringCells(at, size / 2, board);
  return shape === "wall" ? [] : undefined;
}

/** Куда можно дойти от клетки через стороны клеток, не заходя на стену. */
function flood(from: Point, wall: ReadonlySet<number>, board: Board, mask?: string): Set<number> {
  const key = keyIn(board), reached = new Set([key(from)]), queue = [from];
  for (const { x, y } of queue) for (const next of [{ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 }]) {
    const k = key(next);
    if (!inBounds(next, board) || wall.has(k) || reached.has(k) || mask && blockedStep(mask, board, { x, y }, next)) continue;
    reached.add(k);
    queue.push(next);
  }
  return reached;
}
/** С какой стороны стены клетка: 1 — где towards, −1 — на другой, 0 — на самой стене или на прямой через её концы. Кольцо, в том числе
 *  срезанное краем доски, делит её надвое: сторона — всё, куда от towards можно дойти. У остальных стен сторону даёт прямая через концы.
 *  undefined — towards сам на стене или на этой прямой. */
function sidesOf(cells: readonly Point[], towards: Point, board: Board): ((c: Point) => number) | undefined {
  const line = cells.filter(c => inBounds(c, board)), first = line[0], last = line.at(-1), wall = keys(line, board), key = keyIn(board);
  if (!first || !last || !inBounds(towards, board) || wall.has(key(towards))) return;
  const reached = flood(towards, wall, board), closed = reached.size + wall.size < board.cols * board.rows;
  // У стены из одной клетки прямой нет: сторона — половина, обращённая к towards.
  const across = samePoint(first, last) ? { x: towards.x - first.x, y: towards.y - first.y } : { x: first.y - last.y, y: last.x - first.x };
  const side = ({ x, y }: Point) => Math.sign(across.x * (x - first.x) + across.y * (y - first.y)), mine = side(towards);
  if (closed || mine) return c => wall.has(key(c)) ? 0 : closed ? reached.has(key(c)) ? 1 : -1 : side(c) * mine;
}
/** Клетки near с той стороны стены, где лежит towards. */
export function sideCells(cells: readonly Point[], feet: number, towards: Point, board: Board): Point[] {
  const side = sidesOf(cells, towards, board);
  return side ? around(cells.filter(c => inBounds(c, board)).map(cell), feet, board).filter(c => side(c) === 1) : [];
}
/** Клетки стены по порядку: прямой — от её начала, кольца — по кругу. */
export function alongWall(cells: readonly Point[], { hollow, origin, angle }: Pick<Area, "hollow" | "origin" | "angle">): Point[] {
  const turn = angle * Math.PI / 180, dx = Math.cos(turn), dy = Math.sin(turn);
  const at = hollow ? (c: Point) => Math.atan2(c.y + 0.5 - origin.y, c.x + 0.5 - origin.x) : (c: Point) => c.x * dx + c.y * dy;
  return [...cells].sort((a, b) => at(a) - at(b));
}
/** Откуда считают сторону стены: у прямой — от хозяина, у кольца — от середины. Хозяин стоит на самой стене или на её прямой — сторона та, что справа от начала. */
function wallSides(one: Pick<OnField, "at" | "cells">, owner: Space | undefined, inner: boolean, board: Board): (c: Point) => number {
  const cells = one.cells ?? [], { at } = one, first = cells[0], last = cells.at(-1);
  if (inner) for (const c of [{ x: at.x - 1, y: at.y - 1 }, at, { x: at.x, y: at.y - 1 }, { x: at.x - 1, y: at.y }]) { const side = sidesOf(cells, c, board); if (side) return side; }
  for (const c of owner && !inner ? cellsOf(owner) : []) { const side = sidesOf(cells, c, board); if (side) return side; }
  const wall = keys(cells, board), key = keyIn(board);
  if (!first || !last || samePoint(first, last)) return c => wall.has(key(c)) ? 0 : 1;
  return ({ x, y }) => wall.has(key({ x, y })) ? 0 : Math.sign((first.y - last.y) * (x - first.x) + (last.x - first.x) * (y - first.y));
}
/** Полоса у стены с названной стороны: «Огненная стена», PHB RU, с. 246. undefined — сторону не выбирают или её назвали клетками. */
export function facedCells(v: Layout, one: OnField): Point[] | undefined {
  const { near } = one.what;
  if (!near?.side || near.side === "chosen" || !one.cells) return;
  const inner = near.side === "in" || near.side === "out", side = wallSides(one, find(v, one.from), inner, v.board), wanted = near.side === "in" || near.side === "owner" ? 1 : -1;
  return around(one.cells.map(cell), near.feet, v.board, v.alternating).filter(c => side(c) === wanted);
}
/** PHB RU, с. 232. Пустая полоса за краем карты не даёт принять этот край за твёрдую поверхность.
 * Учитываем только замкнувшиеся при установке стены клетки. На саму стену действует вытеснение. */
export function enclosure(v: Layout, cells: readonly Point[]) {
  const board = { cols: v.board.cols + 2, rows: v.board.rows + 2 };
  const shift = ({ x, y }: Point) => ({ x: x + 1, y: y + 1 }), index = keyIn(board), key = (p: Point) => index(shift(p));
  const mask = compileWalls(v.walls.map(w => ({ ...w, from: shift(w.from), to: shift(w.to) })), board);
  const solid = new Set(v.field.flatMap(o => o.what.blocks?.includes("move") && !o.what.stops && !o.exempt ? o.cells?.map(key) ?? [] : []));
  const rooms = (walls: Set<number>) => {
    const known = new Map<number, Set<number>>();
    return (p: Point) => {
      const found = known.get(key(p));
      if (found) return found;
      const room = flood(shift(p), walls, board, mask);
      for (const k of room) known.set(k, room);
      return room;
    };
  };
  const before = rooms(solid), blocked = new Set([...solid, ...cells.map(key)]), after = rooms(blocked);
  const exits = new Map<string, (k: number) => boolean>();
  const caught = v.creatures.filter(t => {
    if (t.ethereal || cellsOf(t).some(p => blocked.has(key(p)))) return false;
    const part = after(t);
    if (part.has(0)) return false;
    const room = before(t);
    // На открытом месте выход ведёт наружу. Внутри комнаты стена должна разделить её на части.
    if (room.has(0)) {
      const outside = after({ x: -1, y: -1 });
      exits.set(t.id, k => outside.has(k));
    } else {
      if (room.size === part.size + cells.filter(p => room.has(key(p))).length) return false;
      exits.set(t.id, k => room.has(k) && !part.has(k) && !blocked.has(k));
    }
    return true;
  });
  return { caught, out: (who: string, at: Space) => cellsOf(at).every(p => exits.get(who)?.(key(p))) };
}

/** Кого стена рассекла и куда вытеснила: ближайшее свободное место, своих на сторону хозяина, чужих на другую. Свободного нет — остаётся.
 *  Середина кольца, в котором стоит хозяин, — его сторона. PHB RU, с. 232, 234, 276. */
export function displaced(v: Layout, one: OnField): { who: string; to: Point }[] {
  const { cells } = one;
  if (!one.what.clears || !cells?.length) return [];
  const owner = find(v, one.from), side = wallSides(one, owner, false, v.board), wall = keys(cells, v.board), key = keyIn(v.board);
  const shut = (id: string) => groundOf({ ...v, field: v.field.filter(o => o.uid !== one.uid) }, undefined, id).closed, moved = new Map(v.creatures.map(c => [c.id, c as Space]));
  return v.creatures.filter(c => cellsOf(c).some(at => wall.has(key(at)))).flatMap(c => {
    const own = !owner || c.id === owner.id || !!owner.side && !!c.side && !hostileSides(owner.side, c.side), closed = shut(c.id);
    const spots = around([c], 6 * feetPerCell, v.board).map(({ x, y }) => ({ x, y, width: c.width })).filter(at => cellsOf(at).every(p => inBounds(p, v.board) && !wall.has(key(p)) && !closed.has(key(p)))
      && ![...moved].some(([id, o]) => id !== c.id && overlaps(at, o)) && lineOfSight(v.walls, c, at, true));
    const far = (at: Point) => Math.hypot(at.x - c.x, at.y - c.y), best = (list: Space[]) => list.reduce<Space | undefined>((a, b) => a && far(a) <= far(b) ? a : b, undefined);
    const to = best(spots.filter(at => cellsOf(at).every(p => side(p) === (own ? 1 : -1)))) ?? best(spots);
    if (!to) return [];
    moved.set(c.id, to);
    return [{ who: c.id, to: { x: to.x, y: to.y } }];
  });
}
/** TCE RU, с. 112. Выталкивает из предмета в ближайшее свободное место. Длина пути, а не цена движения.
 * Преграды заклинаний остаются. Ни само существо, ни предметы не обязаны быть открыты игрокам. */
export function insideObject(v: FieldView, mover: Occupant, others: Occupant[], hit: NonNullable<Trait["inObject"]>, relief?: Relief) {
  const key = keyIn(v.board), { closed } = groundOf(v, undefined, mover.id), filled = new Set<number>();
  for (const one of v.field) if (one.what.occupies) {
    const taken = one.what.material ? filled : closed;
    for (const p of fieldCells(v, one)) taken.add(key(p));
  }
  if (!cellsOf(mover).some(p => filled.has(key(p)))) return;
  if ("amount" in hit) return { path: [], dice: String(hit.amount) };
  const paths = planPaths({ board: v.board, mover, others, alternating: v.alternating, free: true, passage: { incorporeal: true },
    allowStep: (from, to) => !spansExcluded(relief, to, mover.width)
      && !cellsOf({ ...to, width: mover.width }).some(p => closed.has(key(p))) && !slips(closed, v.board, from, to) });
  const max = v.board.cols * v.board.rows * feetPerCell * 2;
  for (let limit = feetPerCell; limit < max * 2; limit *= 2) {
    const free = [...paths.within(limit).values()].filter(p => !cellsOf({ ...p.at, width: mover.width }).some(c => filled.has(key(c))));
    if (free.length) {
      const exit = free.reduce((a, b) => a.cost <= b.cost ? a : b);
      return { path: exit.cells.slice(1), dice: Math.floor(exit.cost / hit.eject.per) + "d" + hit.eject.die };
    }
  }
  return "blocked" as const;
}

/** Кто сейчас внутри по воле самого места: держит его наложение. */
const seized = (v: FieldView, uid: string) => new Set(v.effects.filter(e => e.zone === uid && !e.uid.startsWith("inside:")).map(e => e.on));
/** Куда вытолкнет место того, кто в нём стоит: ближайшая свободная клетка снаружи. Снаружи и так — undefined. «Водяная сфера», XGE RU, с. 148. */
export function expelled(v: FieldView, uid: string, who: string): Point | undefined {
  const one = v.field.find(o => o.uid === uid), c = find(v, who);
  if (!one || !c) return;
  const inside = keys(fieldCells(v, one), v.board), key = keyIn(v.board), { closed } = groundOf(v, undefined, who);
  if (!cellsOf(c).some(at => inside.has(key(at)))) return;
  const far = (at: Point) => Math.hypot(at.x - c.x, at.y - c.y);
  return around([c], 6 * feetPerCell, v.board).map(({ x, y }) => ({ x, y, width: c.width })).filter(at => cellsOf(at).every(p => inBounds(p, v.board) && !inside.has(key(p)) && !closed.has(key(p)))
    && !v.creatures.some(o => o.id !== who && overlaps(at, o)) && lineOfSight(v.walls, c, at, true)).map(({ x, y }) => ({ x, y })).reduce<Point | undefined>((a, b) => a && far(a) <= far(b) ? a : b, undefined);
}
/** Куда встанет внутри тот, кого место схватило: его же клетка, если он весь внутри и никого там не держат, иначе ближайшая такая. undefined — тесно. */
export function enclosed(v: FieldView, uid: string, who: string): Point | undefined {
  const one = v.field.find(o => o.uid === uid), c = find(v, who), inside = one && keys(fieldCells(v, one), v.board), key = keyIn(v.board), held = seized(v, uid);
  if (!one || !c) return;
  const far = (at: Point) => Math.hypot(at.x - c.x, at.y - c.y);
  return fieldCells(v, one).map(({ x, y }) => ({ x, y, width: c.width })).filter(at => cellsOf(at).every(p => inside!.has(key(p))) && !v.creatures.some(o => o.id !== who && held.has(o.id) && overlaps(at, o)))
    .map(({ x, y }) => ({ x, y })).reduce<Point | undefined>((a, b) => a && far(a) <= far(b) ? a : b, undefined);
}
/** На кого место наехало, пока летело по прямой из before в after. Кого оно уже держит, те едут с ним. */
export function rammed(v: FieldView, before: OnField, after: OnField): Touch[] {
  const hazard = after.what.inside?.swept, dx = after.at.x - before.at.x, dy = after.at.y - before.at.y, n = Math.max(Math.abs(dx), Math.abs(dy)), key = keyIn(v.board), held = seized(v, after.uid);
  if (!hazard) return [];
  const way = new Set(Array.from({ length: n }, (_, k) => (after.cells ?? []).map(({ x, y }) => ({ x: x - Math.round(dx * k / n), y: y - Math.round(dy * k / n) }))).flat().filter(c => inBounds(c, v.board)).map(key));
  return v.creatures.filter(c => !held.has(c.id) && concerns(v, after, c) && cellsOf(c).some(at => way.has(key(at)))).map(({ id }) => ({ zone: after.uid, who: id, by: "appear", hazard }));
}
/** Куски стены по порядку и хиты каждого: «Каменная стена», «Ледяная стена», PHB RU, с. 232, 234. Хвост короче куска — тоже кусок. */
export function piecesOf({ what: { panels, hp }, cells }: Pick<OnField, "what" | "cells">): OnField["pieces"] {
  if (!panels || !cells?.length || !hp || !("fixed" in hp)) return;
  const n = Math.max(1, Math.floor(panels.size / feetPerCell)), { fixed } = hp;
  return Array.from({ length: Math.ceil(cells.length / n) }, (_, i) => ({ cells: cells.slice(i * n, i * n + n).map(({ x, y }) => ({ x, y })), hp: fixed }));
}
/** Приказ укоротил стену с дальнего конца, см. Placed.frays. */
export function frayed(one: OnField): OnField | "gone" {
  const { what: { frays }, cells } = one;
  if (!frays || !cells) return one;
  const left = cells.slice(0, -Math.max(1, Math.round(frays / feetPerCell)));
  return left.length ? { ...one, cells: left } : "gone";
}
/** Глухая стена для взгляда, области и удара: наружные стороны её клеток. Прозрачная закрывает всё, кроме взгляда. PHB RU, с. 276. */
export function shell(cells: readonly Point[], opaque: boolean): Wall[] {
  const has = new Set(cells.map(c => c.x + "," + c.y)), out: Wall[] = [], wall = (from: Point, to: Point) => out.push(opaque ? { from, to, kind: "wall" } : { from, to, kind: "window", closed: true });
  for (const { x, y } of cells) {
    if (!has.has(x + "," + (y - 1))) wall({ x, y }, { x: x + 1, y });
    if (!has.has(x + "," + (y + 1))) wall({ x, y: y + 1 }, { x: x + 1, y: y + 1 });
    if (!has.has((x - 1) + "," + y)) wall({ x, y }, { x, y: y + 1 });
    if (!has.has((x + 1) + "," + y)) wall({ x: x + 1, y }, { x: x + 1, y: y + 1 });
  }
  return out;
}
/** Стены без кусков, на месте которых пробит проход. Кусок пропадает, если проход по обе его стороны: по бокам прохода стена цела. */
export function pierced<W extends Wall>(walls: readonly W[], holes: readonly (readonly Point[])[], beside = false): readonly W[] {
  if (!holes.length) return walls;
  const near = (v: number) => Math.abs(v - Math.round(v)) < 1e-6 ? [Math.round(v) - 1, Math.round(v)] : [Math.floor(v)];
  return holes.reduce<readonly W[]>((list, cells) => {
    const open = new Set(cells.map(c => c.x + "," + c.y));
    return list.flatMap(w => {
      const { from: a, to: b } = w, dx = b.x - a.x, dy = b.y - a.y, at = (t: number) => ({ x: a.x + dx * t, y: a.y + dy * t }), cuts = new Set([0, 1]);
      for (const [from, by] of [[a.x, dx], [a.y, dy]] as const) if (by) for (let n = Math.ceil(Math.min(from, from + by)); n <= Math.max(from, from + by); n++) cuts.add((n - from) / by);
      const ts = [...cuts].filter(t => t >= 0 && t <= 1).sort((p, q) => p - q), left: [number, number][] = [];
      for (let i = 1; i < ts.length; i++) {
        const [s, e] = [ts[i - 1]!, ts[i]!], { x, y } = at((s + e) / 2), last = left.at(-1);
        const touch = (cx: number, cy: number) => open.has(cx + "," + cy);
        if (e - s < 1e-9 || (beside ? near(x).some(cx => near(y).some(cy => touch(cx, cy)))
          : near(x).every(cx => near(y).every(cy => touch(cx, cy))))) continue;
        if (last && last[1] === s) last[1] = e; else left.push([s, e]);
      }
      return left.length === 1 && left[0]![0] === 0 && left[0]![1] === 1 ? [w] : left.map(([s, e]) => ({ ...w, from: at(s), to: at(e) }));
    });
  }, walls);
}
/** PHB RU, с. 280. Проём хранится по концам отрезка. Индекс меняется при каждой правке стены. */
export const doorKey = ({ from, to }: Wall) => [from.x, from.y, to.x, to.y].join(",");
/** PHB RU, с. 280. Рассеивание маскировки двери не снимает замок. */
export const locksDoor = (one: OnField, walls: readonly Wall[]) => !!one.what.lockBonus && !!one.cells?.length &&
  walls.some(w => w.kind === "door" && !pierced([w], [one.cells!], true).length);
/** У выбранной клетки ровно одна закрытая дверь. Весь проём должен примыкать к области. */
export function doorIn(walls: readonly Wall[], area: readonly Point[], at: Point): string | undefined {
  const doors = walls.filter(w => w.kind === "door" && w.closed
    && Math.min(w.from.x, w.to.x) <= at.x + 1 && Math.max(w.from.x, w.to.x) >= at.x
    && Math.min(w.from.y, w.to.y) <= at.y + 1 && Math.max(w.from.y, w.to.y) >= at.y
    && pierced([w], [[at]], true)[0] !== w && !pierced([w], [area], true).length);
  if (doors.length === 1) return doorKey(doors[0]!);
}
const holesIn = (field: readonly OnField[] | undefined) => field?.flatMap(one => one.what.opens && one.cells?.length ? [one.cells] : []) ?? [];
/** PHB RU, с. 236. Угол направлен от центра к активной стороне. У прежних врат стороны не выбирали. */
export function gateAngle({ what, chosen }: OnField) {
  const angle = Number(chosen?.facing);
  return what.gate && angle >= 0 && angle < 360 ? angle : undefined;
}

const normal = (angle: number) => ({ x: Math.cos(angle * Math.PI / 180), y: Math.sin(angle * Math.PI / 180) });
/** Для входа нужно приближаться с активной стороны, для обзора достаточно быть с неё. */
export function facesGate(one: OnField, from: Space, to?: Space) {
  return onFace(one.at, gateAngle(one), from, to);
}
export function onFace(at: Point, angle: number | undefined, from: Space, to?: Space) {
  if (angle === undefined) return true;
  const n = normal(angle);
  const distance = ({ x, y, width }: Space) => (x + width / 2 - at.x) * n.x + (y + width / 2 - at.y) * n.y;
  const before = distance(from);
  return before > 1e-8 && (!to || before - distance(to) > 1e-8);
}

/** Выход должен зацепить проём любой клеткой фигуры. Для прежней записи без сторон сохраняем старые позиции. */
export function gateExits(one: OnField, width: number): Point[] {
  const cells = one.cells ?? [];
  if (gateAngle(one) === undefined) return [...cells];
  const offsets = cellsOf({ x: 0, y: 0, width });
  const exits: Point[] = [];
  for (const c of cells) for (const offset of offsets) {
    const p = { x: c.x - offset.x, y: c.y - offset.y };
    if (facesGate(one, { ...p, width }) && !exits.some(at => samePoint(at, p))) exits.push(p);
  }
  return exits;
}

/** Непрозрачен сам проём со стороны входа. Стеной для движения он не становится. */
export function gateMist(field: readonly OnField[] | undefined, eye: Space): Wall[] {
  return field?.flatMap(one => {
    const angle = gateAngle(one), form = one.what.cells;
    if (angle === undefined || !("shape" in form) || !facesGate(one, eye)) return [];
    const n = normal(angle), r = form.size / feetPerCell;
    const rim = (side: number) => ({ x: one.at.x - n.y * side, y: one.at.y + n.x * side });
    return [{ kind: "wall" as const, from: rim(-r), to: rim(r) }];
  }) ?? [];
}

export const pairedGate = (one: OnField, field: readonly OnField[]) => field.find(other => other.uid !== one.uid
  && other.what.gate && other.from === one.from && other.rule === one.rule && other.concentration === one.concentration);

/** Один приказ меняет активную сторону обоих колец. */
export function turnGates(one: OnField, field: readonly OnField[]) {
  const other = pairedGate(one, field);
  if (!other || gateAngle(one) === undefined || gateAngle(other) === undefined) return;
  return [one, other].map(end => ({ ...end, chosen: { ...end.chosen, facing: String((gateAngle(end)! + 180) % 360) } }));
}

/** Стены карты вместе с теми, что поставили на поле, и без тех, что пробили. */
export const standingWalls = (walls: readonly Wall[], field: readonly OnField[] | undefined): readonly Wall[] => {
  const solid = field?.filter(one => one.what.blocks?.includes("attack") && one.cells?.length);
  walls = pierced(walls, holesIn(field));
  return solid?.length ? [...walls, ...solid.flatMap(one => shell(one.cells!, one.what.blocks!.includes("sight") && !one.what.clear))] : walls;
};
/** Места, сквозь которые идёт линия между двумя существами: ни одна прямая от клетки к клетке их не минует. Стоящий внутри бьёт сквозь край.
 *  Оба внутри — нет. */
export function between(v: Pick<Layout, "board">, places: readonly { cells: readonly Point[]; /** Не стена, а ветер вокруг: мешает и тем, кто оба внутри. */ around?: boolean }[], from: Space, to: Space): number[] {
  const key = keyIn(v.board);
  return places.flatMap(({ cells, around: wide }, i) => {
    const wall = keys(cells, v.board), into = (one: Space) => cellsOf(one).some(c => wall.has(key(c)));
    if (into(from) && into(to)) return wide ? [i] : [];
    return cellsOf(from).every(a => cellsOf(to).every(b => hits(a, b, c => wall.has(key(c))))) ? [i] : [];
  });
}
/** XGE RU, с. 147. Область меняет накрытые клетки, направленный луч — только пройденные.
 * Для больших фигур считаем так же, как для укрытия: есть свободная линия — луч стену минует. */
export type SpellPath = { area: readonly Point[] } | { from: Space; to: Space };
export function crossedPart(board: Board, one: OnField, change: { type: import("./mechanic.js").DamageType; name: string; ac: number; hp: number; size: number; blocks: Placed["blocks"] } | undefined, types: readonly string[], path: SpellPath) {
  const { cells, what } = one;
  if (!change || !types.includes(change.type) || !cells?.length || what.kind !== "wall" || one.pieces) return;
  const key = keyIn(board);
  let reached: Set<number>;
  if ("area" in path) reached = keys(path.area, board);
  else {
    const { from, to } = path;
    if (!between({ board }, [{ cells }], from, to).length) return;
    const rays = cellsOf(from).flatMap(a => cellsOf(to).map(b => ({ a, b, distance: Math.hypot(a.x - b.x, a.y - b.y) })));
    const { a, b } = rays.sort((p, q) => p.distance - q.distance)[0]!;
    const line = trace([a, b]), wall = keys(cells, board);
    reached = keys(line, board);
    for (let i = 1; i < line.length; i++) {
      const prev = line[i - 1]!, next = line[i]!;
      if (prev.x === next.x || prev.y === next.y) continue;
      const p = key({ x: prev.x, y: next.y }), q = key({ x: next.x, y: prev.y });
      if (wall.has(p) && wall.has(q)) { reached.add(p); reached.add(q); }
    }
  }
  const changed = cells.filter(c => reached.has(key(c)));
  if (!changed.length) return;
  const left = cells.filter(c => !reached.has(key(c)));
  const { name, ac, hp, blocks, size } = change;
  const part: Placed = { kind: what.kind, name, art: what.art, cells: what.cells, until: what.until, occupies: false,
    blocks, ac, hp: { fixed: hp }, panels: { count: changed.length, size } };
  return { left, part: { what: part, at: changed[0]!, cells: changed, pieces: piecesOf({ what: part, cells: changed }) } };
}

/** Что даёт цели стена между ней и тем, кто бьёт. Временные наложения, как insideEffects. */
export function behindEffects(v: Layout, from: Space, target: string): ActiveEffect[] {
  const who = find(v, target), field = v.field.filter(one => one.what.behind);
  if (!who || !field.length) return [];
  return between(v, field.map(one => ({ cells: fieldCells(v, one), around: one.what.kind === "zone" })), from, who).map(i => {
    const { uid, what, since, power } = field[i]!;
    return { uid: `behind:${uid}:${target}`, key: kindOf(field[i]!), name: what.name, art: what.art, mods: what.behind!, conditions: [], until: [{ leave: true }], on: target, zone: uid, since, power };
  });
}
/** Стена, которая сносит стрелы на этом пути. PHB RU, с. 280. */
export const deflected = (v: Layout, from: Space, to: Space): boolean => {
  const field = v.field.filter(one => one.what.deflects);
  return !!field.length && between(v, field.map(one => ({ cells: fieldCells(v, one) })), from, to).length > 0;
};

/** PHB RU, с. 215. Расстояние проверяют после каждого шага хозяина и после перемещения самого предмета. */
export function outOfReach(v: Layout, one: OnField): boolean {
  const { tether, cells } = one.what;
  if (tether === undefined) return false;
  const owner = find(v, one.from);
  // PHB RU, с. 235. Из области хозяин не выходит.
  if ("shape" in cells) return !owner || !covers(v, one, owner);
  return !owner || Math.max(gap(owner, { ...one.at, width: spanOf(cells.size) }, v.alternating), owner.up ?? 0) > tether;
}

/** PHB RU, с. 214. Исходное место остаётся на месте даже при смене эффекта.
 * У прежней записи восстанавливаем сторону только по исходным клеткам. */
function oldCube({ at, cells, what }: OnField) {
  if (!cells?.length || !("shape" in what.cells) || what.cells.shape !== "cube") return;
  const { size } = what.cells, half = size / (2 * feetPerCell);
  const angles = [0, 90, 180, 270].filter(angle => {
    const centre = cubeMiddle(size, angle);
    return cells.every(p => Math.abs(p.x + 0.5 - at.x - centre.x) < half && Math.abs(p.y + 0.5 - at.y - centre.y) < half);
  });
  if (angles.length === 1) return { size, angle: angles[0]! };
}

/** PHB RU, с. 280, XGE RU, с. 163. Части выбирают при наложении. Постановка не даёт новых
 *  ячеек и не продлевает исходный срок. Старые области без приказов остаются как есть. */
export const placedPart = (order: Mechanic) => {
  const placed = order.outcome.always?.find(e => e.kind === "place");
  return placed?.section && { what: placed.what, ...placed.section };
};

export function mayAddPart({ field, now }: Pick<Layout, "field" | "now">, one: OnField, order: Mechanic) {
  const part = placedPart(order);
  if (!part) return true;
  if (one.since.round !== now.round || one.since.turn !== now.turn) return false;
  if (part.extend) return (one.cells?.length ?? 0) < part.extend;
  const siblings = field.filter(f => f.section?.area === one.uid);
  return !(part.exclusive && siblings.some(f => f.section?.exclusive === part.exclusive && f.section?.order !== order.id))
    && (!part.limit || siblings.filter(f => f.section?.order === order.id).length < part.limit);
}

type Section = Pick<NonNullable<OnField["section"]>, "area" | "order" | "layer">;
/** Участки составной области считают дальность от ближайшей клетки, даже за поворотом.
 *  Продление начинается у заклинателя, который должен подойти сам. */
export const sectionRim = (what: Placed, cells: readonly Point[]) =>
  what.orders?.some(o => placedPart(o)?.extend) ? cells : undefined;
export function sectionOrigin({ at, cells }: Pick<Whence, "at" | "cells">, to: Point): Point {
  if (!cells?.length) return at;
  const distance = (p: Point) => (p.x + .5 - to.x) ** 2 + (p.y + .5 - to.y) ** 2;
  return cells.reduce((best, c) => distance(c) < distance(best) ? c : best);
}
export interface PartLimit { extend?: number; area: readonly Point[]; taken: Point[]; old: readonly Point[]; origins?: Point[]; floor?: true }
/** Для экрана учитываются только части, которые уже видны владельцу. */
export function partLimit(uid: string, area: readonly Point[], field: readonly { section?: Section; at: Point; cells?: readonly Point[] }[], order: Mechanic): PartLimit | undefined {
  const part = placedPart(order);
  if (!part) return;
  if (part.extend) return { extend: part.extend, area, old: area, taken: [] };
  const siblings = field.filter(f => f.section?.area === uid);
  const mine = siblings.filter(f => f.section?.order === order.id);
  const taken = part.layer ? siblings.filter(f => f.section?.layer === part.layer && f.section?.order !== order.id).flatMap(f => f.cells ?? []) : [];
  return { area, taken, old: part.limit ? [] : mine.flatMap(f => f.cells ?? []), ...(part.limit && { origins: mine.map(f => f.at) }), ...(part.layer && { floor: true }) };
}

/** Сплошной участок можно набрать из нескольких квадратов. Повтор старой клетки не касается
 *  стоящих в ней второй раз. У эффекта в точке центр внутри, сам эффект обрезается границей. */
export function partCells(limit: PartLimit, at: Point, cells: readonly Point[]): Point[] {
  const { area, taken, old, origins, floor } = limit, key = cellKey;
  const allowed = new Set(area.map(key)), used = new Set(old.map(key)), busy = new Set(taken.map(key));
  const fresh = cells.filter(c => !used.has(key(c)));
  if (limit.extend) return used.size + fresh.length <= limit.extend ? fresh : [];
  const extra = fresh.filter(c => allowed.has(key(c)) && !busy.has(key(c)));
  if (floor && extra.length !== fresh.length || origins && (!atOrigin(at, extra).length || origins.some(p => samePoint(p, at)))) return [];
  return extra;
}

export function addPart(v: Layout, one: OnField, order: Mechanic, at: Point, cells: readonly Point[]) {
  const part = placedPart(order);
  if (!part || !mayAddPart(v, one, order)) return;
  const { what, layer, exclusive, limit } = part;
  const current = part.extend ? one : limit ? undefined : v.field.find(f => f.section?.area === one.uid && f.section.order === order.id);
  const extra = partCells(partLimit(one.uid, fieldCells(v, one), v.field, order)!, at, cells);
  if (!extra.length) return;
  const section = { area: one.uid, order: order.id, ...(layer && { layer }), ...(exclusive && { exclusive }) };
  return { what, section, current, added: extra, cells: [...current?.cells ?? [], ...extra] };
}

/** На приказ остаются прежние срок, хозяин, Сл и клетки. Внутренняя область может не поместиться. */
export function switchedPlace(v: Layout, one: OnField, order: Mechanic, orders?: Mechanic[]): OnField | false | undefined {
  const place = order.outcome.always?.find(e => e.kind === "place");
  if (!place || place.section) return;
  const { what, again } = place, { move } = one.what;
  const next = { ...one, what: { ...what, ...(orders && { orders }), ...(move && { move }) } };
  if ((!again || again.change) && what.name === one.what.name) return false;
  if (!again) return next;
  next.chosen = { ...one.chosen, [again.key]: again.value };
  if (again.change) return next;
  const cube = one.cube ?? oldCube(one);
  if (cube) next.cube = cube;
  const { cells } = what;
  if ("shape" in cells && cells.inner && (!cube || cube.size < cells.inner || !fieldCells(v, next).length)) return false;
  return next;
}

/** Клетки места на доске: у сдвинутой к краю области часть клеток за ней. Аура — все клетки не дальше её размера от хозяина, до которых от него есть свободная линия (PHB RU,
 *  с. 204). Хозяина на сцене нет — пусто. */
export function fieldCells(v: Layout, one: OnField): Point[] {
  const { cells: form, follows } = one.what;
  if (one.cube && one.cells && "shape" in form && form.inner && one.cube.size > form.inner) {
    const middle = cubeMiddle(one.cube.size, one.cube.angle), side = form.inner / feetPerCell;
    const x = Math.round(one.at.x + middle.x - side / 2), y = Math.round(one.at.y + middle.y - side / 2);
    return one.cells.filter(c => inBounds(c, v.board) && x <= c.x && c.x < x + side && y <= c.y && c.y < y + side);
  }
  if (!follows) return one.cells?.filter(c => inBounds(c, v.board)) ?? ("shape" in form ? [] : square(one.at, spanOf(form.size), v.board));
  const owner = find(v, one.from);
  if (!owner) return [];
  const from = cellsOf(owner);
  // Линию хозяин направил сам: она идёт за ним, пока он не повернёт её. at — где он стоял, когда направлял.
  if (one.cells) return one.cells.map(c => ({ x: c.x + owner.x - one.at.x, y: c.y + owner.y - one.at.y })).filter(c => inBounds(c, v.board) && from.some(f => lineOfSight(v.walls, f, c, true)));
  return around([owner], "shape" in form ? form.size : 0, v.board, v.alternating).filter(to => from.some(c => lineOfSight(v.walls, c, to, true)));
}
/** PHB RU, с. 226, 275. Смотрим на реальные клетки, в том числе у прежних мест без separate. */
export function sharesArea(v: Layout, rule: string, cells: readonly Point[]): boolean {
  const mine = keys(cells, v.board), key = keyIn(v.board);
  return v.field.some(one => one.rule === rule && fieldCells(v, one).some(c => mine.has(key(c))));
}
/** Полоса вокруг места или с выбранной стороны стены. Сквозь преграду она не достаёт, как и аура. Клетки самого места в неё входят. */
export function nearCells(v: Layout, one: OnField): Point[] {
  const { near } = one.what, own = near ? fieldCells(v, one).map(cell) : [];
  if (!near || !own.length || (near.side && !one.side)) return [];
  return (one.side ?? around(own, near.feet, v.board, v.alternating)).filter(to => own.some(from => gap(from, cell(to), v.alternating) <= near.feet && lineOfSight(v.walls, from, to, true)));
}

// ── Кто внутри ──
/** Не выше ли места: стоящего на земле задевает всегда. extra — на сколько футов достаёт полоса вокруг. */
function low({ cells: form }: Placed, { up }: Pick<Walker, "up">, extra = 0): boolean {
  return !up || up < ("shape" in form ? form.height ?? form.size : spanOf(form.size) * feetPerCell) + extra;
}
/** При постановке стена вытесняет всех на линии. Остальных касается только доступная высота. */
export function placementReaches(what: Placed, up: number): boolean {
  return !!what.clears || low(what, { up }, what.near?.appear ? what.near.feet : 0);
}
function standsOn(cells: readonly Point[], who: Walker, board: Board): boolean {
  const zone = keys(cells, board), key = keyIn(board);
  return cellsOf(who).some(c => zone.has(key(c)));
}
/** Внутри ли: хоть одна клетка существа и высота. */
export function covers(v: Layout, one: OnField, who: Walker): boolean {
  return low(one.what, who) && standsOn(fieldCells(v, one), who, v.board);
}
/** Касается ли место этого существа вообще. */
export function concerns(v: Layout, { what, exempt, from }: OnField, who: Walker): boolean {
  // PHB RU, с. 276, 289. Лава, облако и ауры остаются на своём плане.
  if (who.ethereal && !blocksBorder(what)) return false;
  if (what.follows && find(v, from)?.ethereal && !who.ethereal) return false;
  // Там, где решают вид и порог, exempt говорит только о проходе: «Магический круг», PHB RU, с. 236.
  if (!what.stops && exempt?.includes(who.id)) return false;
  const owner = what.who && what.who !== "any" && find(v, from);
  if (owner && what.who === "ally") return owner.id === who.id || !!owner.side && !!who.side && !hostileSides(owner.side, who.side);
  return !owner || (owner.id !== who.id && (!owner.side || !who.side || hostileSides(owner.side, who.side)));
}
interface Part { reach: Reach; near?: true }
/** Все клетки существа внутри, и ростом оно не выше места. */
function whole(v: Layout, one: OnField, who: Walker): boolean {
  const zone = keys(fieldCells(v, one), v.board), key = keyIn(v.board);
  return low(one.what, who) && cellsOf(who).every(c => zone.has(key(c)));
}
/** Части места, в которых стоит существо. Само место раньше полосы: стоящего в огне она второй раз не жжёт. */
function partsAt(v: Layout, one: OnField, who: Walker): Part[] {
  const { inside, near } = one.what;
  if (!concerns(v, one, who)) return [];
  return [
    ...(inside && covers(v, one, who) ? [{ reach: inside }] : []),
    ...(near && low(one.what, who, near.feet) && standsOn(nearCells(v, one), who, v.board) ? [{ reach: near, near: true as const }] : []),
  ];
}

/** PHB RU, с. 255. ГМ указывает, на что опирается область. На полу она тоньше, в воздухе без опоры опадёт. */
export type Support = "flat" | "anchored" | "loose";
export function supportOf({ what, loose }: OnField): Support | undefined {
  if (!what.support || !("shape" in what.cells)) return;
  return loose ? "loose" : what.cells.height === what.support.depth ? "flat" : "anchored";
}
export function supported(one: OnField, by: Support): OnField | undefined {
  const { loose, ...rest } = one, { support, cells } = one.what;
  if (!support || !("shape" in cells)) return;
  return { ...rest, ...(by === "loose" ? { loose: true } : {}), what: { ...one.what, cells: { ...cells, height: by === "flat" ? support.depth : cells.size } } };
}
/** PHB RU, с. 255. У каждой горящей клетки свой срок. Повторное пламя не продлевает его. */
export function ignited(one: OnField, at: Point, now: Stamp): OnField | undefined {
  const { burning = [] } = one;
  if (!one.what.burn || !one.cells?.some(c => samePoint(c, at)) || burning.some(c => samePoint(c.at, at))) return;
  return { ...one, burning: [...burning, { at, since: now }] };
}
/** PHB RU, с. 280. Разорванный или выгоревший участок восстанавливается отдельно.
 *  Рассеивание снимает место целиком, там восстанавливать уже нечего. */
export function redraw(one: OnField, cells: Point[], round: number, ended?: ReadonlyMap<string, number>): OnField {
  const present = new Set(cells.map(cellKey)), has = (c: Point) => present.has(cellKey(c));
  const { burning, missing, ...rest } = one, left = burning?.filter(f => has(f.at));
  const gone = one.what.reform ? (one.cells ?? []).filter(c => !has(c)).map(at => ({ at, round: (ended?.get(cellKey(at)) ?? round) + one.what.reform! * 10 })) : [];
  const absent = [...missing?.filter(p => !has(p.at)) ?? [], ...gone];
  return { ...rest, cells, at: !cells.length || has(one.at) ? one.at : cells[0]!,
    ...(left?.length && { burning: left }), ...(absent.length && { missing: absent }) };
}

export function weathered(one: OnField, m: Moment, skipTime = false): OnField | "gone" {
  const { what: { support, burn, reform }, from, cells, burning } = one;
  if (one.loose && support && (skipTime || (m.who === from && m.at === support.fall))) return "gone";
  if (!cells) return one;
  let result = one;
  if (burn && burning?.length) {
    const gone = burning.filter(({ since }) => skipTime || ends({ on: since.turn, from: since.turn, since, until: burn.until }, m));
    if (gone.length) {
      // При перемотке считаем от конца горения каждой клетки, даже если открыли сцену через месяц.
      const ending = new Map(gone.map(({ at, since }) => [cellKey(at), skipTime ? since.round + roundsLeft({ since, until: burn.until }, since) : m.now.round]));
      const left = cells.filter(c => !ending.has(cellKey(c)));
      if (!left.length && !reform) return "gone";
      result = redraw(one, left, m.now.round, ending);
    }
  }
  const back = result.missing?.filter(p => p.round <= m.now.round);
  return back?.length ? redraw(result, [...result.cells!, ...back.map(p => p.at)], m.now.round) : result;
}

/** Откуда место действует по приказу. width 0 — точка на пересечении клеток. cells — считать от края этих клеток: см. Target.around. */
export interface Whence { part?: PartLimit; at: Point; width: number; cells?: readonly Point[]; above?: true }
export function whence({ what: { cells: form, kind, above }, at }: Pick<OnField, "what" | "at">, cells: readonly Point[], around?: boolean): Whence {
  return { at: { x: at.x, y: at.y }, width: kind === "thing" && !("shape" in form) ? spanOf(form.size) : 0, ...(around ? { cells } : {}), ...(above ? { above } : {}) };
}
/** Футы от места до существа и до точки области. */
export const feetFrom = ({ at, width, cells }: Whence, to: Space, alternating = false): number => cells ? Math.min(...cells.map(c => gap(cell(c), to, alternating))) : gap({ ...at, width }, to, alternating);
export const feetToPoint = ({ at, width }: Whence, to: Point, alternating = false): number => gapToPoint({ ...at, width }, to, alternating);
/** Не закрыта ли цель стеной. Сверху и внутри самой области преграды не мешают. */
export function clearFrom({ at, width, cells, above }: Whence, to: Space, walls: readonly Wall[]): boolean {
  if (cells || above) return true;
  const start = width ? { ...at, width } : { x: at.x - 1, y: at.y - 1, width: 2 };
  return cellsOf(start).some(a => cellsOf(to).some(b => lineOfSight(walls, a, b, true)));
}
/** Середина места: от неё и к ней сдвигает само место, а не хозяин. Точка области лежит на пересечении линий, вокруг неё четыре клетки. */
export function centreOf({ what, at, cells }: Pick<OnField, "what" | "at" | "cells">): Space {
  if (!("shape" in what.cells)) return { x: at.x, y: at.y, width: spanOf(what.cells.size) };
  // Точка куба лежит на его стороне, а не в середине. PHB RU, с. 204.
  if (what.cells.shape !== "cube" || !cells?.length) return { x: at.x - 1, y: at.y - 1, width: 2 };
  const middle = (of: number[]) => Math.round((Math.min(...of) + Math.max(...of) + 1) / 2) - 1;
  return { x: middle(cells.map(c => c.x)), y: middle(cells.map(c => c.y)), width: 2 };
}

/** PHB RU, с. 244. В начале хода хозяина место отходит от него по прямой. Кого оно накрыло, тот в него не входил.
 *  Стоит прямо на хозяине — направления нет, и оно остаётся на месте. */
export function drifted(v: Layout, one: OnField, aroundCorners = false): OnField {
  const owner = find(v, one.from), { drift, cells: form, follows } = one.what;
  if (!drift || !owner || follows || !("shape" in form) || !one.cells) return one;
  const dx = one.at.x - owner.x - owner.width / 2, dy = one.at.y - owner.y - owner.width / 2;
  const far = v.alternating ? Math.hypot(dx, dy) : Math.max(Math.abs(dx), Math.abs(dy)), steps = drift.feet / feetPerCell;
  if (!far) return one;
  const at = { x: one.at.x + Math.round(dx / far * steps), y: one.at.y + Math.round(dy / far * steps) };
  const { shape, size } = form, area: Area | undefined = shape === "sphere" || shape === "cylinder" ? { kind: shape, origin: at, size, width: size, angle: 0, ...(aroundCorners ? { aroundCorners } : {}) } : undefined;
  const cells = placeCells(one.what, { at, chosen: one.chosen, area }, v.board, v.walls);
  return cells ? { ...one, at, cells } : one;
}

// ── Касания ──
/** near — задела полоса вокруг места, а не оно само. */
export interface Touch { zone: string; who: string; by: "appear" | "step" | "enter" | "turnStart" | "turnEnd"; near?: true; hazard: Hazard }
interface Found { one: OnField; hazard: Hazard; near?: true }
const foundAt = (v: Layout, fields: readonly OnField[], who: Walker, by: Touch["by"]): Found[] => [...fields].sort(byTime).flatMap((one): Found[] => {
  const part = partsAt(v, one, who).find(p => p.reach[by] && !p.reach[by]!.manual);
  const hazard = part?.reach[by];
  if (!hazard || hazard.whole && !whole(v, one, who)) return [];
  // Чужой вид не активирует знак, не занимает вход и не подавляет другой знак (PHB RU, с. 252).
  if (one.what.charges && hazard.only?.type && !applies(v, one, hazard.only, who.id)) return [];
  return [{ one, hazard, ...(part?.near ? { near: true } : {}) }];
});
/** Из мест одного вида — сильнейшее, при равенстве более раннее. Порядок остаётся прежним. */
const strongest = (found: readonly Found[]) => found.filter(f => !found.some(o => o !== f && kindOf(o.one) === kindOf(f.one)
  && (o.one.power - f.one.power || byTime(f.one, o.one)) > 0));
/** PHB RU, с. 275. Успех сохраняется именно в этой области, пока из неё не вышли. */
function exemptFromExtra(v: Layout, one: OnField, who: string) {
  return one.what.inside?.extra && one.what.inside.enter?.outcome.success?.some(o => o.kind === "apply"
    && v.effects?.some(e => e.on === who && e.zone === one.uid && e.key === o.effect.key));
}
/** Провал ничего не добавит: всё, что он накладывает, от этого места уже действует. Спасбросок тогда не спрашивают. */
function settled(v: FieldView, { one, hazard: { outcome } }: Found, who: string): boolean {
  if (exemptFromExtra(v, one, who)) return true;
  const { effects } = v, { always, success, fail } = outcome;
  return !always?.length && !success?.length && !!fail?.length
    && fail.every(o => o.kind === "apply" && o.to !== "actor" && effects.some(e => e.on === who && e.zone === one.uid && e.key === o.effect.key));
}
/** Кто проходит спасбросок сам, и успех ему ничего не даёт, того место не трогает: бросать нечего. */
const passes = ({ facts }: FieldView, { hazard: { check, outcome } }: Found, who: string): boolean =>
  check?.kind === "save" && !!check.passes && !check.half && !outcome.success?.length && !outcome.always?.length && facts?.fits?.(who, check.passes) === true;
/** Держит ли это место существо уже: всё, что вешает провал, от него и действует. */
function holding({ effects }: FieldView, { one, hazard: { outcome } }: Found, who: string): boolean {
  const hung = outcome.fail?.filter(o => o.kind === "apply" && o.to !== "actor") ?? [];
  return !!hung.length && hung.every(o => effects.some(e => e.on === who && e.zone === one.uid && o.kind === "apply" && e.key === o.effect.key));
}
/** Опасность и второй бросок в тот же миг, если он есть. */
const both = (f: Found): Found[] => [f, ...(f.hazard.also ? both({ ...f, hazard: f.hazard.also }) : [])];
const touching = (v: FieldView, found: readonly Found[], who: string, by: Touch["by"]): Touch[] => found.flatMap(both)
  .map(f => f.hazard.held && holding(v, f, who) ? { ...f, hazard: { outcome: { always: f.hazard.held } } } : f)
  .filter(f => !settled(v, f, who) && !passes(v, f, who) && (!f.hazard.only || applies(v, f.one, f.hazard.only, who)))
  .map(({ one, hazard, near }) => ({ zone: one.uid, who, by, ...(near ? { near } : {}), hazard }));

/** Шаг на 5 футов или телепортация закончились: v.creatures уже с новым местом, from — прежнее, up в нём — прежняя высота, если она
 *  менялась. started — где существо начало свой ход: за эту клетку уже ответило начало хода. Наезд ауры на существо сюда не попадает:
 *  считаются только касания того, кто сдвинулся, а своя аура идёт вместе с ним. field — поле с отметками входа. */
export function stepped(v: FieldView, who: string, from: Point & { up?: number }, how: "own" | "forced" | "teleport" | "gm", started?: Point): { touches: Touch[]; field: OnField[] } {
  const walker = find(v, who), same = { touches: [], field: [...v.field] };
  if (!walker || how === "gm") return same;
  const own = v.now.turn === who, turn = `${v.now.round}:${v.now.turn}`, before: Walker = { ...walker, ...from };
  const fields = v.field.filter(one => !(one.what.follows && one.from === who)), timely = ({ hazard }: Found) => own || !hazard.ownTurn;
  // Когда путь прерван в воздухе, на эту клетку уже пришлись касания полёта.
  // Приземление добавляет только места ниже прежней высоты.
  const landing = samePoint(before, walker) && (before.up ?? 0) > (walker.up ?? 0);
  const fresh = ({ one, near }: Found) => !partsAt(v, one, before).some(p => p.near === near);
  const steps = own && started && samePoint(walker, started) ? [] : strongest(foundAt(v, fields, walker, "step")).filter(f => timely(f) && (!landing || fresh(f)));
  const inside = foundAt(v, fields, walker, "enter"), entered = inside.filter(f =>
    (f.hazard.everyEntry || !(f.one.entered?.turn === turn && f.one.entered.who.includes(who))) && (!landing && f.hazard.within || fresh(f)));
  const enters = strongest(inside).filter(f => entered.includes(f) && timely(f));
  return {
    touches: [...touching(v, steps, who, "step"), ...touching(v, enters, who, "enter")],
    field: v.field.map(one => entered.some(f => f.one === one && !f.hazard.everyEntry) ? { ...one, entered: { turn, who: [...one.entered?.turn === turn ? one.entered.who : [], who] } } : one),
  };
}
/** Начало или конец хода того, кто стоит в месте. */
export function boundary(v: FieldView, who: string, at: "turnStart" | "turnEnd"): Touch[] {
  const walker = find(v, who);
  if (!walker) return [];
  const touches = touching(v, strongest(foundAt(v, v.field, walker, at)), who, at);
  if (at === "turnEnd") return touches;
  // PHB RU, с. 255. Горящая клетка жжёт и тех, кто уже опутан.
  const fire = v.field.flatMap((one): Found[] => one.burning?.length && one.what.burn && concerns(v, one, walker) && covers(v, one, walker)
    && cellsOf(walker).some(c => one.burning!.some(b => samePoint(b.at, c))) ? [{ one, hazard: one.what.burn.turnStart }] : []);
  return [...touches, ...touching(v, strongest(fire), who, at)];
}
/** TCE RU, с. 24. Взрыв в конце того хода, на котором поставили фигуру, в том числе чужого. */
export const burstsAt = (v: Layout, who: string) => v.field.flatMap(({ uid, from, at, what: { burst }, since }) =>
  burst && since.turn === who ? [{ uid, from, hazard: burst.hazard, targets: v.creatures
    .filter(t => !t.ethereal && reachesFrom(v, at, t, burst.feet)).map(t => t.id) }] : []);
/** PHB RU, с. 252. При входе срабатывает вся область вокруг самого места. Включая тех, кто не может запустить её. */
export function burstOnEntry(v: FieldView, one: OnField, touch: Touch, tags?: Mechanic["tags"]) {
  const { check, outcome: { always } } = touch.hazard;
  const burst = always?.[0];
  if (touch.by !== "enter" || check || always?.length !== 1 || burst?.kind !== "around" || burst.who || burst.count || burst.others || burst.picks) return;
  const area: Area = { kind: "sphere", origin: one.at, size: burst.size, width: burst.size, angle: 0, aroundCorners: tags?.includes("aroundCorners") };
  const cells = effectCells(v.walls, area, v.board);
  const targets = v.creatures.filter(t => !t.ethereal && standsOn(cells, t, v.board)).map(t => t.id);
  return { targets, hazard: { check: burst.check, outcome: burst.outcome } };
}

/** Место появилось на существах. Срабатывает, только если так написано: «Огненная стена». */
export function appeared(v: FieldView, zone: string): Touch[] {
  const fresh = v.field.filter(one => one.uid === zone).map(one => one.what.inside?.appear?.recipients
    ? { ...one, what: { ...one.what, who: "any" as const } } : one);
  return v.creatures.flatMap(c => touching(v, foundAt(v, fresh, c, "appear"), c.id, "appear"));
}

// ── Пока внутри ──
/** Наложения с leave, чьё условие кончилось: вышел из зоны, отошёл от предмета дальше 5 футов или от схватившего дальше его
 *  досягаемости. Существа или места нет — тоже кончилось. */
export function strayed(v: FieldView): string[] {
  const holds = (e: ActiveEffect): boolean => {
    const who = find(v, e.on);
    if (!who) return false;
    if (e.zone !== undefined) {
      const one = v.field.find(o => o.uid === e.zone);
      return !!one && (one.what.kind === "thing" ? fieldCells(v, one).some(c => gap(who, cell(c), v.alternating) <= feetPerCell) : covers(v, one, who));
    }
    const source = find(v, e.from);
    return !!source && Math.max(gap(who, source, v.alternating), Math.abs((who.up ?? 0) - (source.up ?? 0))) <= Number(e.chosen?.reach ?? feetPerCell);
  };
  return v.effects.filter(e => (e.zone !== undefined || e.from !== undefined) && e.until.some(u => "leave" in u) && !holds(e)).map(e => e.uid);
}
function applies(v: Layout, one: OnField, only: NonNullable<Hazard["only"]>, who: string) {
  const fits = v.facts?.fits?.(who, only, one.from);
  return one.what.inside?.extra || one.what.charges && only.type ? fits === true : fits !== false;
}
/** Что даёт стояние внутри: while зон. Временные наложения, их не хранят и в журнал не пишут. */
export function insideEffects(v: Layout): ActiveEffect[] {
  const lasting = (reach?: Reach) => !!(reach?.while || reach?.states || reach?.extra);
  return v.field.filter(({ what }) => lasting(what.inside) || lasting(what.near)).flatMap(one => v.creatures.flatMap((who): ActiveEffect[] => {
    if (one.what.keeps && !keeps(v, one, who)) return [];
    const reach = partsAt(v, one, who).find(p => lasting(p.reach))?.reach;
    if (!reach) return [];
    const { while: mods = [], states = [], extra, enter } = reach, { uid, what, from, rule, since, power, chosen } = one;
    const effect: ActiveEffect = { uid: `inside:${uid}:${who.id}`, key: kindOf(one), name: what.name, art: what.art, mods, conditions: states, until: [{ leave: true }],
      on: who.id, zone: uid, since, power, ...(from !== undefined ? { from } : {}), ...(rule !== undefined ? { rule } : {}), ...(chosen ? { chosen } : {}) };
    const result = mods.length || states.length ? [effect] : [];
    if (extra && !exemptFromExtra(v, one, who.id) && (!enter?.only || applies(v, one, enter.only, who.id)))
      result.push({ ...effect, uid: effect.uid + ":extra", key: extra.key, personal: true, mods: extra.mods, conditions: extra.states ?? [] });
    return result;
  }));
}

/** Место сработало: на одно срабатывание меньше. undefined — это было последнее. «Силок», XGE RU, с. 164. */
export const charged = (one: OnField): OnField | undefined => one.what.charges === undefined ? one : one.what.charges > 1 ? { ...one, what: { ...one.what, charges: one.what.charges - 1 } } : undefined;

// ── Местность ──
/** Знает ли о месте. Незамаскированное видят все. */
export const knows = (one: OnField, who: string): boolean => !one.what.disguised || !one.secret && one.from === who || !!one.known?.includes(who);
/** Скрытое место задело героя или остановило его: теперь это обычное место, его видят все. Решение владельца от 26 декабря. */
export function revealed(one: OnField): OnField {
  const { disguised, ...what } = one.what;
  return disguised ? { ...one, what } : one;
}
/** Защита призвавшего остаётся на месте призыва. Только призванный отряд не входит и не атакует стоящих внутри. XGE RU, с. 161. */
export type ProtectedSites = readonly Pick<OnField, "repels" | "cells">[];
export function repelled(field: ProtectedSites | undefined, by: string, target: Space) {
  return !!field?.some(p => p.repels?.includes(by) && p.cells?.some(at => overlaps(target, cell(at))));
}

/** PHB RU, с. 236, 263, 275. Хозяина собственной ауры она не задерживает. В неподвижном круге
 * вид хозяина проверяется и в старом бою, где его автоматически внесли в exempt. */
const stoppedByKind = (v: Layout, one: OnField, who: Walker) =>
  (one.from === who.id ? !one.what.follows : !one.exempt?.includes(who.id)) && v.facts?.fits?.(who.id, one.what.stops ?? {}, one.from) !== false;
/** Закрыт ли этому существу проход в место, которое не пускает не всех. Кто уже внутри, того оно не держит. */
export const bars = (v: Layout, one: OnField, who: Walker): boolean => one.repels ? one.repels.includes(who.id) : !one.what.keeps &&
  (one.what.stops ? stoppedByKind(v, one, who) && !covers(v, one, who) : !one.exempt?.includes(who.id));
/** PHB RU, с. 236. «Магический круг» наоборот. XGE RU, с. 163. Хранители не покидают область. */
export const keeps = (v: Layout, one: OnField, who: Walker): boolean =>
  !!one.section?.guards?.includes(who.id) || !!one.what.keeps && stoppedByKind(v, one, who) && covers(v, one, who);
/** Личный запрет действует и для перемещения внутри области до успешного спасброска. PHB RU, с. 275. */
export const boundHere = (one: OnField, who: string, effects?: Effects) => {
  const extra = one.what.inside?.extra;
  return !!extra && !!effects?.some(e => e.on === who && e.zone === one.uid && e.key === extra.key
    && e.mods.some(m => "blocks" in m && m.blocks === "travel:teleport"));
};
/** Телепортацию сюда не пускает место, см. Placed.anchors. На экране источник запрета может быть неизвестен. */
export const anchored = (v: Layout, who: string, from: Space, end: Space): OnField | true | undefined =>
  v.creatures.some(t => t.id === who && t.noTeleport) || v.field.find(one => {
  if (one.section?.guards?.includes(who)) {
    const inner = keys(fieldCells(v, one), v.board), key = keyIn(v.board);
    return cellsOf(end).some(c => !inner.has(key(c)));
  }
  const { anchors, stops, keeps: kept } = one.what;
  if (boundHere(one, who, v.effects)) return true;
  if (!anchors || one.repels && !one.repels.includes(who) || stops && v.facts?.fits?.(who, stops, one.from) === false) return false;
  const cells = keys(fieldCells(v, one), v.board), key = keyIn(v.board), [was, will] = [from, end].map(s => cellsOf(s).some(c => cells.has(key(c))));
  return was !== will && (anchors === "both" || (kept ? was! : will!));
});
/** Хозяин шагнул и накрыл того, кого его место не пускает: оно на этом кончается. */
export const overrun = (v: Layout, owner: string, from: Point): string[] => {
  const before = { ...v, creatures: v.creatures.map(c => c.id === owner ? { ...c, ...from } : c) };
  return v.field.filter(one => one.from === owner && one.what.follows && one.what.stops && v.creatures.some(who => covers(v, one, who) && bars(before, one, who))).map(one => one.uid);
};
/** Клетки для пути и взгляда, номер y * cols + x. viewer — без замаскированного, о чём он не знает. Трудная местность и преграда ниже
 *  летящего ему не мешают, а трудная местность — и тому, кого место не касается. */
export function groundOf(v: Layout, viewer?: string, /** Кого двигают: ему закрыто и то, о чём он не знает. */ moved = viewer): { difficult: Set<number>; dear: Map<number, number>; dim: Set<number>; heavy: Set<number>; closed: Set<number>; against?: Ground["against"] } {
  const flows: Flow[] = [];
  const out = { difficult: new Set<number>(), dear: new Map<number, number>(), dim: new Set<number>(), heavy: new Set<number>(), closed: new Set<number>() }, key = keyIn(v.board), who = find(v, moved);
  for (const one of v.field) {
    if (viewer !== undefined && !knows(one, viewer)) continue;
    const { inside, near, blocks } = one.what, add = (set: Set<number>, cells: readonly Point[]) => { for (const c of cells) set.add(key(c)); };
    const parts: [Reach | undefined, Point[], number][] = [[inside, fieldCells(v, one), 0], [near, nearCells(v, one), near?.feet ?? 0]];
    for (const [reach, cells, extra] of parts) {
      if ((reach?.terrain || reach?.price) && (!who || (concerns(v, one, who) && low(one.what, who, extra) && !(one.what.follows && one.from === who.id)))) {
        add(out.difficult, cells);
        if (reach.price) for (const c of cells) out.dear.set(key(c), Math.max(out.dear.get(key(c)) ?? 0, reach.price - 1));
      }
      if (reach?.sight) add(reach.sight === "dim" ? out.dim : out.heavy, reach.light === "dark" ? darkCells(v, one, reach, cells) : cells);
    }
    if (one.what.flow && (!who || concerns(v, one, who) && low(one.what, who))) flows.push({ ...one.what.flow, cells: parts[0]![1] });
    if (blocks?.includes("sight")) add(out.heavy, parts[0]![1]);
    if (who && keeps(v, one, who)) { const inner = keys(parts[0]![1], v.board); for (let i = 0; i < v.board.cols * v.board.rows; i++) if (!inner.has(i)) out.closed.add(i); }
    if (blocks?.includes("move") && (who ? (!!one.repels || low(one.what, who)) && bars(v, one, who) : !one.what.stops && !one.repels)) add(out.closed, parts[0]![1]);
  }
  return flows.length ? { ...out, against: counterflow(flows, v.board.cols) } : out;
}

/** PHB RU, с. 275. Более слабое заклинание не рассеивается. Вне пересечения и после снятия другого места оно действует. */
function darkCells(v: Layout, dark: OnField, reach: Reach, cells: Point[], dimOnly?: Set<number>): Point[] {
  const key = keyIn(v.board), bright = new Set<number>(), dim = new Set<number>();
  for (const one of v.field) {
    if (!one.rule || one === dark) continue;
    for (const [lit, area] of [[one.what.inside, fieldCells], [one.what.near, nearCells]] as const) {
      if (!lit?.light || lit.light === "dark") continue;
      if (reach.bySlot ? one.power < dark.power : !lit.bySlot || one.power <= dark.power) continue;
      const into = lit.light === "bright" ? bright : dim;
      for (const c of area(v, one)) into.add(key(c));
    }
  }
  return cells.filter(c => {
    const i = key(c), power = reach.bySlot && v.lightPower?.(c);
    if (bright.has(i) || power && power.bright >= dark.power) return false;
    if (!dim.has(i) && !(power && power.dim >= dark.power)) return true;
    // Внешнее кольцо магического света не возвращает обычное дневное освещение.
    if (reach.bySlot) dimOnly?.add(i);
    return false;
  });
}

/** Свет, который дают сами места, и темнота, которую он не берёт. «Дневной свет», «Тьма», PHB RU, с. 222 и 284. */
export function lightOf(v: Layout) {
  const out = { bright: new Set<number>(), dim: new Set<number>(), dimOnly: new Set<number>(), dark: new Set<number>() }, key = keyIn(v.board);
  for (const one of v.field) for (const [reach, cells] of [[one.what.inside, fieldCells], [one.what.near, nearCells]] as const) if (reach?.light) {
    const area = cells(v, one);
    for (const c of reach.light === "dark" ? darkCells(v, one, reach, area, out.dimOnly) : area) out[reach.light].add(key(c));
  }
  return out;
}

/** Что светит само, с каждой своей клетки: «Пылающий шар», «Пляшущие огоньки», PHB RU, с. 257 и 269. */
export const glows = (v: Layout) =>
  v.field.flatMap(one => one.what.glow ? fieldCells(v, one).map(({ x, y }) => ({ at: { x, y }, power: one.rule ? one.power : 0, ...one.what.glow! })) : []);
/** Кого место бьёт само в начале хода хозяина: ближайший враг, до которого оно достаёт, при равенстве первый в списке. «Верный пёс», PHB RU, с. 213. */
export function hunted(v: FieldView, one: OnField): string | undefined {
  const order = one.what.orders?.find(o => o.id === one.what.hunts), owner = find(v, one.from);
  if (order?.target.kind !== "creature" || !owner) return;
  const { reach, only } = order.target, from = whence(one, fieldCells(v, one));
  const near = v.creatures.filter(c => c.id !== owner.id && (!c.side || !owner.side || hostileSides(owner.side, c.side)) && feetFrom(from, c, v.alternating) <= reach
    && clearFrom(from, c, v.walls) && (!only || v.facts?.fits?.(c.id, only, owner.id) !== false));
  // PHB RU 213, 252. Если нарушитель по-прежнему подходящий враг, пёс кусает его.
  const intruder = one.chosen?.intruder;
  if (intruder && near.some(c => c.id === intruder)) return intruder;
  return near.reduce<Walker | undefined>((best, c) => !best || feetFrom(from, c, v.alternating) < feetFrom(from, best, v.alternating) ? c : best, undefined)?.id;
}

/** Чей свет или чью тьму гасит только что появившееся место: круг не выше названного, области пересекаются. Решает и то, что стояло раньше:
 *  свет заклинания 2 круга не загорится во «Тьме». */
export function quelled(v: Layout, fresh: OnField): string[] {
  const kind = (one: OnField) => { const all = [one.what.inside?.light, one.what.near?.light].filter(l => l !== undefined); return all.includes("dark") ? "dark" : all.length ? "lit" : undefined; };
  const area = (one: OnField) => keys([...fieldCells(v, one), ...nearCells(v, one)], v.board), key = keyIn(v.board);
  const puts = (by: OnField, one: OnField) => !!by.what.quells && kind(one) === by.what.quells.light && one.rule !== undefined && one.power <= by.what.quells.upTo;
  const near = v.field.filter(one => one.uid !== fresh.uid && (puts(fresh, one) || puts(one, fresh)));
  if (!near.length) return [];
  const mine = area(fresh);
  return [...new Set(near.filter(one => [...fieldCells(v, one), ...nearCells(v, one)].some(c => mine.has(key(c)))).flatMap(one => [...(puts(fresh, one) ? [one.uid] : []), ...(puts(one, fresh) ? [fresh.uid] : [])]))];
}

// ── Срок ──
const names = (field: readonly OnField[], over: (one: OnField) => boolean) => [...field].sort(byTime).filter(over).map(one => one.uid);
/** Чей срок вышел на этой границе хода, по времени, после боя. */
export function fieldEnds(field: readonly OnField[], m: Moment): string[] {
  return names(field, ({ from, since, what }) => ends({ on: from ?? "", from, since, until: what.until }, m));
}
/** Прошло время без ходов: перемотка, отдых. */
export function fieldOutlived(field: readonly OnField[], now: Stamp): string[] {
  return names(field, ({ since, what }) => roundsLeft({ since, until: what.until }, now) <= 0);
}
/** Бой кончился: уходит всё со сроком до минуты включительно. */
export function fieldAfterFight(field: readonly OnField[]): string[] {
  return names(field, one => brief(one.what.until));
}
/** Держится на этих концентрациях. */
export const heldPlaces = (field: readonly OnField[], concentrations: readonly string[]): string[] =>
  names(field, one => one.concentration !== undefined && concentrations.includes(one.concentration));
