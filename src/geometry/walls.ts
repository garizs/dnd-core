// Стены: обрезка по доске, маска шагов, линия видимости. Координаты в клетках, бывают дробными (UVTT).
import { inBounds, type Board, type Point } from "./grid.js";

export interface Wall {
  from: Point;
  to: Point;
  kind: "wall" | "door" | "window";
  /** Есть только у двери и окна. */
  closed?: boolean;
}

/** Погрешность луча. */
export const epsilon = 1e-8;
/** Окно пропускает взгляд, но не заклинание. Открытая дверь не мешает ничему. PHB RU, с. 204. */
export const blocks = (w: Wall, solidWindows: boolean): boolean => w.kind === "wall" || (w.kind === "door" ? !!w.closed : solidWindows);

/** Несколько единиц округления: столько набегает, когда вычитание, деление и умножение дают новый конец отрезка. */
export function roundOff({ from, to }: Wall): number {
  return 4 * Number.EPSILON * Math.max(Math.abs(from.x), Math.abs(from.y), Math.abs(to.x), Math.abs(to.y));
}

/** Часть стены внутри доски. Параметр отрезка пересекается с полосами по X и по Y.
 *  Исходные концы сохраняются, где это возможно, в том числе дробные координаты UVTT. */
export function clipWall(w: Wall, { cols, rows }: Board): Wall | undefined {
  const { from, to } = w;
  const dx = to.x - from.x, dy = to.y - from.y;
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || (!dx && !dy)) return;
  if (from.x >= 0 && from.x <= cols && from.y >= 0 && from.y <= rows && to.x >= 0 && to.x <= cols && to.y >= 0 && to.y <= rows) return w;
  let start = 0, end = 1;
  for (const axis of ["x", "y"] as const) {
    const limit = axis === "x" ? cols : rows;
    const a = from[axis], delta = to[axis] - a;
    if (!delta) {
      if (a < 0 || a > limit) return;
      continue;
    }
    const first = -a / delta, last = (limit - a) / delta;
    start = Math.max(start, Math.min(first, last));
    end = Math.min(end, Math.max(first, last));
    if (start >= end) return;
  }
  const tolerance = roundOff(w);
  const clamp = (value: number, max: number) => {
    const nearest = Math.round(value);
    return Math.max(0, Math.min(max, Math.abs(value - nearest) <= tolerance ? nearest : value));
  };
  const at = (t: number) => ({ x: clamp(from.x + dx * t, cols), y: clamp(from.y + dy * t, rows) });
  const a = start === 0 ? from : at(start), b = end === 1 ? to : at(end);
  if (a.x !== b.x || a.y !== b.y) return { ...w, from: a, to: b };
}

// Одна шестнадцатеричная цифра на клетку, по строкам. Обратный шаг смотрит тот же бит.
const right = 1, down = 2, downRight = 4, downLeft = 8;
const directions = [{ dx: 1, dy: 0, bit: right }, { dx: 0, dy: 1, bit: down }, { dx: 1, dy: 1, bit: downRight }, { dx: -1, dy: 1, bit: downLeft }];
/** В клетках: погрешность после обрезки карты и стен. */
const stepEpsilon = 1e-9;

// PHB RU, с. 192, углы. Шаг — замкнутый отрезок между центрами клеток: касание кончика стены запрещает диагональ,
// как и наложение на стену. В координатах центров четыре семейства шагов лежат на целых линиях y, x, x−y и x+y.
// Перебираются только линии, которые стена пересекает, поэтому даже длинная диагональ стоит O(1 + |dx| + |dy|).
function markSteps(bits: Uint8Array, { cols, rows }: Board, { from, to }: Wall) {
  const x0 = from.x - 0.5, y0 = from.y - 0.5, x1 = to.x - 0.5, y1 = to.y - 0.5;
  for (const { dx, dy, bit } of directions) {
    // u растёт на единицу за шаг, v — номер линии, на которой лежит шаг.
    const u0 = dy ? y0 : x0, u1 = dy ? y1 : x1;
    const v0 = dy ? x0 - dx * y0 : y0, v1 = dy ? x1 - dx * y1 : y1;
    const first = Math.ceil(Math.min(v0, v1) - stepEpsilon), last = Math.floor(Math.max(v0, v1) + stepEpsilon);
    const parallel = Math.abs(v1 - v0) <= stepEpsilon;
    for (let line = first; line <= last; line++) {
      const t = parallel ? 0 : Math.max(0, Math.min(1, (line - v0) / (v1 - v0)));
      const hit = u0 + t * (u1 - u0);
      // В центре клетки стена касается обоих соседних шагов, а вдоль линии накрывает целый ряд шагов.
      const begin = Math.ceil((parallel ? Math.min(u0, u1) : hit) - stepEpsilon) - 1;
      const end = Math.floor((parallel ? Math.max(u0, u1) : hit) + stepEpsilon);
      for (let u = begin; u <= end; u++) {
        const x = dy ? line + dx * u : u, y = dy ? u : line;
        if (x < 0 || x >= cols || x + dx < 0 || x + dx >= cols || y < 0 || y + dy >= rows) continue;
        bits[y * cols + x]! |= bit;
      }
    }
  }
}

/** Маска запрещённых шагов на всю доску. Ни один шаг не запрещён — undefined. */
export function compileWalls(walls: readonly Wall[], board: Board): string | undefined {
  if (!walls.length) return;
  const bits = new Uint8Array(board.cols * board.rows);
  for (const w of walls) {
    if (w.kind === "door" && w.closed === false) continue;
    const clipped = clipWall(w, board);
    if (clipped) markSteps(bits, board, clipped);
  }
  if (bits.some(Boolean)) return Array.from(bits, n => n.toString(16)).join("");
}

/** Нельзя шагнуть: стена, край доски, не соседняя клетка или испорченная маска. */
export function blockedStep(mask: string | undefined, board: Board, from: Point, to: Point): boolean {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1 || !inBounds(from, board) || !inBounds(to, board)) return true;
  if (mask === undefined) return false;
  const start = dy < 0 || (!dy && dx < 0) ? to : from;
  const bit = !dy ? right : !dx ? down : dx === dy ? downRight : downLeft;
  const digit = Number.parseInt(mask[start.y * board.cols + start.x]!, 16);
  return mask.length !== board.cols * board.rows || Number.isNaN(digit) || (digit & bit) !== 0;
}

/** Доля пути из точки (x, y) на (dx, dy), где он касается отрезка; не касается — Infinity. Больше 1 — отрезок за концом пути.
 *  Касание в самом начале не в счёт, кроме отрезка вдоль пути. Конец стены тоже преграда: сквозь закрытый угол не заглянуть. */
function contact({ from, to }: Wall, x: number, y: number, dx: number, dy: number) {
  const ax = from.x - x, ay = from.y - y, bx = to.x - x, by = to.y - y;
  const sa = ax * dy - ay * dx, sb = bx * dy - by * dx;
  if (Math.abs(sa) < epsilon && Math.abs(sb) < epsilon) {
    const a = dx * ax + dy * ay, b = dx * bx + dy * by;
    return Math.max(a, b) > epsilon ? Math.max(0, Math.min(a, b)) / (dx * dx + dy * dy) : Infinity;
  }
  if ((sa <= epsilon && sb >= -epsilon) || (sb <= epsilon && sa >= -epsilon)) {
    const fraction = (ax * by - ay * bx) / (sa - sb);
    if (fraction > epsilon) return fraction;
  }
  return Infinity;
}
function clear(walls: readonly Wall[], from: Point, to: Point, solidWindows: boolean, limit: number) {
  const x = from.x + 0.5, y = from.y + 0.5, dx = to.x - from.x, dy = to.y - from.y;
  if (!dx && !dy) return true;
  for (const w of walls) if (blocks(w, solidWindows) && contact(w, x, y, dx, dy) <= limit) return false;
  return true;
}

/** Свободна ли линия между центрами клеток. Линии от центра к центру — договорённость стола. */
export function lineOfSight(walls: readonly Wall[], from: Point, to: Point, solidWindows = false): boolean {
  return clear(walls, from, to, solidWindows, 1 + epsilon);
}
/** Свободен ли путь заклинания до самой точки to. Преграда, на которой точка лежит, не мешает. */
export function reachesPoint(walls: readonly Wall[], from: Point, to: Point): boolean {
  return clear(walls, from, to, true, 1 - epsilon);
}
/** Доля пути заклинания до первой преграды, не больше 1. */
export function firstContact(walls: readonly Wall[], from: Point, to: Point): number {
  let least = 1;
  for (const w of walls) if (blocks(w, true)) least = Math.min(least, contact(w, from.x + 0.5, from.y + 0.5, to.x - from.x, to.y - from.y));
  return least;
}
/** Лежит ли точка сетки на отрезке или не дальше within от него. Допуск шире погрешности луча: на длинном луче такая близкая
 *  стена сошла бы за касание в начале. */
export function onWall({ from, to }: Wall, p: Point, within = 1e-5): boolean {
  const dx = to.x - from.x, dy = to.y - from.y, length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.y - from.y) * dy) / length)) : 0;
  return Math.hypot(from.x + t * dx - p.x, from.y + t * dy - p.y) <= within;
}