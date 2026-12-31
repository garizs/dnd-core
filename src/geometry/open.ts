// Какие клетки видны из точки, сразу для целого участка доски. Ответ тот же, что у lineOfSight по каждой клетке, но считается по
// теням стен: в каждой строке тень — отрезок, и поштучно проверяются только клетки у самого её края.
import { type Board, type Point } from "./grid.js";
import { blocks, lineOfSight, onWall, reachesPoint, type Wall } from "./walls.js";

/** Клетки набором битов: по 32 в числе, строка за строкой. */
export type Cells = Int32Array;
/** Место, откуда смотрит область, выбранное заклинателем: сдвинуто с преграды в его сторону, если стояло на ней. */
export interface Start { at: Point; view: Sweep }
/** Счёт из одной точки. Стены идут тремя очередями, от самых широких теней к узким: open — ещё не закрытые клетки, до первой очереди
 *  его нет. Плохой точке первой и хватает. turn — сколько очередей прошло. */
interface Sweep { from: Point; open?: Cells; turn: number }
const turns = 3;

/** Дальше этого от края тени клетка проверяется без поштучного счёта: запас на два порядка шире погрешности луча. */
const sure = 1e-6;
/** Стена, на продолжении которой стоит точка, тени почти не даёт: рядом с её линией счёт только поштучный. */
const flat = 1e-3;
/** Сколько точек помнит участок. Одна точка — до пары сотен байт. */
const remembered = 12000;
/** Участки ложатся по доске с таким шагом: соседние положения области попадают в один и тот же. */
const tile = 8;

export class Look {
  readonly left: number; readonly top: number; readonly cols: number; readonly rows: number;
  private readonly words: number;
  /** Концы стен подряд: x и y начала, x и y конца. */
  private readonly ends: Float64Array;
  private readonly alone: Wall[][];
  private readonly seen = new Map<number, Map<number, Sweep>>();
  private readonly starts = new Map<string, Map<number, Map<number, Start | null>>>();
  /** Уже выбранные точки: прицел спрашивает об одной и той же области несколько раз подряд. */
  readonly chosen = new Map<string, Start | undefined>();
  private kept = 0;

  constructor(readonly solid: readonly Wall[], { left, top, right, bottom }: Box) {
    this.left = left; this.top = top; this.cols = right - left; this.rows = bottom - top;
    this.words = Math.ceil(this.cols / 32);
    this.ends = Float64Array.from(solid.flatMap(({ from, to }) => [from.x, from.y, to.x, to.y]));
    this.alone = solid.map(w => [w]);
  }

  /** Набор из этих клеток. Клеток за краем участка в нём нет. */
  mask(cells: readonly Point[]): Cells {
    const mask = new Int32Array(this.words * this.rows);
    for (const { x, y } of cells) mask[(y - this.top) * this.words + (x - this.left >> 5)]! |= 1 << (x - this.left & 31);
    return mask;
  }
  has(mask: Cells, { x, y }: Point): boolean {
    return (mask[(y - this.top) * this.words + (x - this.left >> 5)]! >> (x - this.left & 31) & 1) === 1;
  }

  /** Клетки со свободной линией от from. Координаты как у lineOfSight: целые числа в центрах клеток. */
  from(from: Point): Cells {
    const view = this.sweep(from);
    while (view.turn < turns) this.advance(view);
    return view.open!;
  }
  /** Сколько клеток набора shape видно, если их не меньше least; меньше — undefined, и до конца такая точка не считается. */
  count({ view }: Start, shape: Cells, where: readonly number[], least: number): number | undefined {
    for (;;) {
      if (!view.turn) this.advance(view);
      const hit = shared(view.open!, shape, where);
      if (hit < least) return;
      if (view.turn >= turns) return hit;
      this.advance(view);
    }
  }
  /** Видно ли из точки одну клетку. Тени всей доски ради неё не считаются. */
  sees({ view }: Start, cell: Point): boolean {
    return view.turn >= turns ? this.has(view.open!, cell) : (!view.open || this.has(view.open, cell)) && lineOfSight(this.solid, view.from, cell, true);
  }
  private sweep(from: Point): Sweep {
    let column = this.seen.get(from.x);
    if (!column) this.seen.set(from.x, column = new Map());
    let view = column.get(from.y);
    if (!view) {
      if (++this.kept > remembered) { this.seen.clear(); this.starts.clear(); this.chosen.clear(); this.seen.set(from.x, column = new Map()); this.kept = 1; }
      column.set(from.y, view = { from, turn: 0 });
    }
    return view;
  }

  /** Откуда область пойдёт из этой точки сетки, если её выбрал тот, кто занимает клетки own. Точка ему не видна — undefined. */
  start(own: readonly Point[], key: string, point: Point): Start | undefined {
    let mine = this.starts.get(key);
    if (!mine) this.starts.set(key, mine = new Map());
    let column = mine.get(point.x);
    if (!column) mine.set(point.x, column = new Map());
    let found = column.get(point.y);
    if (found === undefined) {
      const at = { x: point.x - 0.5, y: point.y - 0.5 };
      let eye: Point | undefined, least = Infinity;
      for (const cell of own) {
        const far = (cell.x - at.x) ** 2 + (cell.y - at.y) ** 2;
        if (far < least && reachesPoint(this.solid, cell, at)) { eye = cell; least = far; }
      }
      const start = eye && (this.solid.some(w => onWall(w, point)) ? before(eye, at) : at);
      column.set(point.y, found = start ? { at: start, view: this.sweep(start) } : null);
    }
    return found ?? undefined;
  }

  private advance(view: Sweep): void {
    const { from } = view, open = view.open ??= new Int32Array(this.words * this.rows).fill(-1), now = view.turn++, { left, top, cols, rows, words, ends, alone } = this, x = from.x + 0.5, y = from.y + 0.5, end = cols - 1;
    const check = (line: number, y: number, wall: number, first: number, last: number) => {
      for (let col = first; col <= last; col++) {
        const word = line + (col >> 5), bit = 1 << (col & 31);
        if (open[word]! & bit && !lineOfSight(alone[wall]!, from, { x: left + col, y }, true)) open[word]! &= ~bit;
      }
    };
    // Номер клетки от числа dx: середина клетки col стоит на left + col + 0,5.
    const shift = x - left - 0.5;
    for (let wall = 0; wall < alone.length; wall++) {
      let ax = ends[4 * wall]! - x, ay = ends[4 * wall + 1]! - y, bx = ends[4 * wall + 2]! - x, by = ends[4 * wall + 3]! - y, turn = ax * by - ay * bx;
      const facing = ax * bx + ay * by, part = turn * turn / ((ax * ax + ay * ay) * (bx * bx + by * by));
      if ((Math.abs(turn) < flat ? 2 : facing < 0 || part > 0.1 ? 0 : part > 0.01 ? 1 : 2) !== now) continue;
      if (turn < 0) { let t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; turn = -turn; }
      // Луч на клетку проходит между концами стены (sa ≥ 0, sb ≤ 0) и дальше неё (sa - sb ≥ turn). Всё это линейно по dx:
      // sa = ax·dy - ay·dx, sb = bx·dy - by·dx.
      if (turn < flat) {
        for (let row = 0; row < rows; row++) {
          const dy = top + row + 0.5 - y;
          for (const sign of [1, -1]) {
            let first = 0, last = end;
            for (const [k, c] of [[-ay * sign, ax * dy * sign], [by * sign, -bx * dy * sign]] as const) {
              if (k === 0) { if (c < -sure) last = -1; continue; }
              const edge = (-sure - c) / k + shift;
              if (k > 0) first = Math.max(first, Math.ceil(edge)); else last = Math.min(last, Math.floor(edge));
            }
            check(row * words, top + row, wall, first, last);
          }
        }
        continue;
      }
      // Тень лежит по ту же сторону от точки, что и стена, и не ближе неё.
      const low = ay > 0 && by > 0 ? Math.max(0, Math.floor(Math.min(ay, by) + y - top - 0.6)) : 0;
      const high = ay < 0 && by < 0 ? Math.min(rows - 1, Math.ceil(Math.max(ay, by) + y - top - 0.4)) : rows - 1;
      const slope = by - ay, wide = ax - bx, a = ay ? 1 / ay : 0, b = by ? 1 / by : 0, s = slope ? 1 / slope : 0;
      for (let row = low; row <= high; row++) {
        const dy = top + row + 0.5 - y, sa = ax * dy, sb = bx * dy, beyond = turn - wide * dy;
        // first…last задеты точно, outer…far ещё могут быть задеты.
        let first = 0, last = end, outer = 0, far = end;
        if (ay > 0) { last = Math.min(last, Math.floor((sa - sure) * a + shift)); far = Math.min(far, Math.floor((sa + sure) * a + shift)); }
        else if (ay < 0) { first = Math.max(first, Math.ceil((sa - sure) * a + shift)); outer = Math.max(outer, Math.ceil((sa + sure) * a + shift)); }
        else { if (sa < sure) last = -1; if (sa < -sure) continue; }
        if (by > 0) { first = Math.max(first, Math.ceil((sb + sure) * b + shift)); outer = Math.max(outer, Math.ceil((sb - sure) * b + shift)); }
        else if (by < 0) { last = Math.min(last, Math.floor((sb + sure) * b + shift)); far = Math.min(far, Math.floor((sb - sure) * b + shift)); }
        else { if (sb > -sure) last = -1; if (sb > sure) continue; }
        if (slope > 0) { first = Math.max(first, Math.ceil(beyond * s + shift)); outer = Math.max(outer, Math.ceil((beyond - flat) * s + shift)); }
        else if (slope < 0) { last = Math.min(last, Math.floor(beyond * s + shift)); far = Math.min(far, Math.floor((beyond - flat) * s + shift)); }
        else { if (beyond > 0) last = -1; if (beyond > flat) continue; }
        if (outer > far) continue;
        const line = row * words;
        if (first > last) { check(line, top + row, wall, outer, far); continue; }
        for (let word = first >> 5; word <= last >> 5; word++) {
          const from = Math.max(first - 32 * word, 0), to = Math.min(last - 32 * word, 31);
          open[line + word]! &= ~((-1 << from) & (-1 >>> 31 - to));
        }
        if (outer < first) check(line, top + row, wall, outer, first - 1);
        if (last < far) check(line, top + row, wall, last + 1, far);
      }
    }
  }
}

/** Место на отрезке, не дошедшее 0,01 клетки до его доли t. Раньше начала отрезка не бывает. */
export function before(from: Point, to: Point, t = 1): Point {
  const dx = to.x - from.x, dy = to.y - from.y, part = Math.max(0, t - 0.01 / Math.hypot(dx, dy));
  return { x: from.x + part * dx, y: from.y + part * dy };
}

/** Сколько клеток набора b есть в a. Числа, где в b пусто, не перечислены в where. */
export function shared(a: Cells, b: Cells, where: readonly number[]): number {
  let count = 0;
  for (const i of where) {
    let n = a[i]! & b[i]!;
    n -= n >>> 1 & 0x55555555;
    n = (n & 0x33333333) + (n >>> 2 & 0x33333333);
    count += Math.imul(n + (n >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24;
  }
  return count;
}

export interface Box { left: number; top: number; right: number; bottom: number }
const looks = new WeakMap<readonly Wall[], Map<string, Look | null>>();
/** Участок доски, где лежат эти точки, со всеми преградами в нём; преград нет — undefined. Список стен не меняется, пока он в ходу:
 *  другие стены — другой список. */
export function lookAt(walls: readonly Wall[], { left, top, right, bottom }: Box, { cols, rows }: Board): Look | undefined {
  if (!walls.length) return;
  const box = { left: Math.floor(left / tile) * tile, top: Math.floor(top / tile) * tile, right: Math.ceil(right / tile) * tile, bottom: Math.ceil(bottom / tile) * tile };
  let known = looks.get(walls);
  if (!known) looks.set(walls, known = new Map());
  const key = [box.left, box.top, box.right, box.bottom, cols, rows].join();
  let look = known.get(key);
  if (look === undefined) {
    const solid = walls.filter(w => blocks(w, true) && Math.max(w.from.x, w.to.x) >= box.left - 1 && Math.min(w.from.x, w.to.x) <= box.right + 1
      && Math.max(w.from.y, w.to.y) >= box.top - 1 && Math.min(w.from.y, w.to.y) <= box.bottom + 1);
    if (known.size >= 32) known.clear();
    known.set(key, look = solid.length ? new Look(solid, { left: Math.max(0, box.left), top: Math.max(0, box.top), right: Math.min(cols, box.right), bottom: Math.min(rows, box.bottom) }) : null);
  }
  return look ?? undefined;
}
