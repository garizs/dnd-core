// Рельеф: высоты клеток, переходы на рёбрах, границы и вырезы игрового поля.
// Что пускает и что нет, решает ГМ краем на карте: сама разница высот шагу не мешает.
import type { Board, Point } from "./grid.js";

export type ReliefKind = "ledge" | "cliff" | "gentle" | "steep" | "stairs" | "pass" | "forward" | "back" | "ask";
export interface Relief {
  /** Ключ heightKey, футы. */
  heights: Record<string, number>;
  /** Ключ edgeKey. */
  edges: Record<string, ReliefKind>;
  /** Края быстрого мазка: переживают перекраску и стирание высот. */
  quick?: Record<string, true>;
  bounds?: { x: number; y: number; width: number; height: number };
  excluded?: Record<string, true>;
  show?: boolean;
}
export type ReliefStep = "open" | "blocked" | "difficult";

export const heightKey = ({ x, y }: Point): string => `${x},${y}`;
/** У края одно имя, с какой стороны ни смотри. */
export const edgeKey = (a: Point, b: Point): string => a.x === b.x
  ? `${a.x},${Math.min(a.y, b.y)},S` : `${Math.min(a.x, b.x)},${a.y},E`;

export function spansExcluded(layer: Relief | undefined, at: Point, side = 1): boolean {
  const bounds = layer?.bounds;
  if (bounds && (at.x < bounds.x || at.y < bounds.y
      || at.x + side > bounds.x + bounds.width || at.y + side > bounds.y + bounds.height)) return true;
  if (layer?.excluded) {
    for (let y = at.y; y < at.y + side; y++) for (let x = at.x; x < at.x + side; x++) {
      if (layer.excluded[`${x},${y}`]) return true;
    }
  }
  return false;
}
export const excludedCell = (layer: Relief | undefined, at: Point): boolean => spansExcluded(layer, at);

export function reliefFits(relief: Relief, board: Board): boolean {
  function fits(key: string) {
    const [x, y, direction] = key.split(",");
    return Number(x) + Number(direction === "E") < board.cols && Number(y) + Number(direction === "S") < board.rows;
  }
  const { bounds, excluded } = relief;
  if (bounds && (bounds.x + bounds.width > board.cols || bounds.y + bounds.height > board.rows)) return false;
  if (excluded && !Object.keys(excluded).every(fits)) return false;
  return Object.keys(relief.heights).every(fits) && Object.keys(relief.edges).every(fits);
}

/** Уступ, обрыв и «спросить ГМа» не пускают ни в одну сторону. На одностороннем проходе можно стоять поперёк края. */
function closed(kind: ReliefKind | undefined) {
  return kind === "ledge" || kind === "cliff" || kind === "ask";
}
export function spansRelief(relief: Relief, at: Point, side: number): boolean {
  if (spansExcluded(relief, at, side)) return true;
  if (side === 1) return false;
  const { edges } = relief;
  const right = at.x + side - 1, bottom = at.y + side - 1;
  for (let y = at.y; y <= bottom; y++) for (let x = at.x; x <= right; x++) {
    if (x < right && closed(edges[`${x},${y},E`])) return true;
    if (y < bottom && closed(edges[`${x},${y},S`])) return true;
  }
  return false;
}

// Младшие четыре бита — закрытые направления, старшие четыре — крутые. Фигура сдвигается целиком, один край видят
// несколько её клеток, но побитовое «или» берёт плату за него один раз.
const east = 1, south = 2, west = 4, north = 8;
const outside = 1 << 8, straddles = 1 << 9;
const both = (directions: number) => directions | (directions << 4);
function flag(kind: ReliefKind | undefined, direction: number, reverse: boolean) {
  if (!kind) return 0;
  if (closed(kind) || kind === (reverse ? "forward" : "back")) return direction;
  return kind === "steep" ? direction << 4 : 0;
}
function anchor(edges: Relief["edges"], x: number, y: number, side: number) {
  let bits = 0;
  for (let j = y; j < y + side; j++) for (let i = x; i < x + side; i++) {
    bits |= flag(edges[`${i},${j},E`], east, false) | flag(edges[`${i - 1},${j},E`], west, true)
      | flag(edges[`${i},${j},S`], south, false) | flag(edges[`${i},${j - 1},S`], north, true);
  }
  return bits;
}
function step(mask: (x: number, y: number) => number, from: Point, to: Point): ReliefStep {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return "blocked";
  const h = dx > 0 ? east : dx < 0 ? west : 0;
  const v = dy > 0 ? south : dy < 0 ? north : 0;
  let bits = mask(from.x, from.y) & both(h | v);
  // По диагонали годятся только оба порядка осей сразу, иначе косой шаг обошёл бы конец обрыва или крутого края.
  if (h && v) {
    const across = mask(to.x, from.y), along = mask(from.x, to.y);
    if ((across | along) & outside) return "blocked";
    bits |= (across & both(v)) | (along & both(h));
  }
  return bits & 15 ? "blocked" : bits ? "difficult" : "open";
}

/** Один шаг без таблицы: подсказка под курсором. */
export function reliefStep(relief: Relief | undefined, from: Point, to: Point, side = 1): ReliefStep {
  if (!relief) return "open";
  if (spansRelief(relief, to, side)) return "blocked";
  return step((x, y) => spansExcluded(relief, { x, y }, side) ? outside : anchor(relief.edges, x, y, side), from, to);
}

/** Таблица для поиска пути: каждый край отмечен у всех левых верхних клеток фигур, которые его касаются.
 *  Проверка шага не зависит ни от размера фигуры, ни от размера доски. */
export function compileRelief(relief: Relief | undefined, board: Board, side: number): {
  blocked: (key: number) => boolean; step: (from: Point, to: Point) => ReliefStep;
} | undefined {
  if (!relief) return;
  const { edges, bounds, excluded } = relief;
  const keys = Object.keys(edges);
  if (!keys.length && !bounds && !excluded) return;
  const { cols, rows } = board;
  const flags = new Uint16Array(cols * rows);
  function cover(x: number, y: number, bits: number, dx = 0, dy = 0) {
    if (!bits) return;
    const left = Math.max(0, x + dx + 1 - side), right = Math.min(x, cols - side);
    const top = Math.max(0, y + dy + 1 - side), bottom = Math.min(y, rows - side);
    for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) flags[j * cols + i]! |= bits;
  }
  for (const key of keys) {
    const kind = edges[key];
    const [col, row, direction] = key.split(",");
    const x = Number(col), y = Number(row);
    const dx = direction === "E" ? 1 : 0, dy = 1 - dx;
    cover(x, y, flag(kind, dx ? east : south, false));
    cover(x + dx, y + dy, flag(kind, dx ? west : north, true));
    // Общие клетки двух наборов стоят поперёк закрытого края.
    if (side > 1 && closed(kind)) cover(x, y, straddles, dx, dy);
  }
  if (bounds) {
    const right = bounds.x + bounds.width, bottom = bounds.y + bounds.height;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (x < bounds.x || x + side > right || y < bounds.y || y + side > bottom) flags[y * cols + x]! |= outside;
    }
  }
  if (excluded) for (const key of Object.keys(excluded)) {
    const [x, y] = key.split(",");
    cover(Number(x), Number(y), outside);
  }
  const mask = (x: number, y: number) => flags[y * cols + x]!;
  return {
    blocked: key => !!(flags[key]! & (outside | straddles)),
    step: (from, to) => step(mask, from, to),
  };
}
