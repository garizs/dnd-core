// Квадратная сетка: клетки, расстояния, место фигуры. Про жетоны, туман и экран здесь ничего нет.
// PHB RU, с. 191–192; DMG RU, с. 250–251.
import type { Size } from "../mechanic.js";

/** Клетка (левая верхняя у большой фигуры) либо пересечение линий сетки. Cell из mechanic.ts — кортеж, это другой тип. */
export interface Point { x: number; y: number }
export interface Board { cols: number; rows: number }
/** Место фигуры: квадрат width × width клеток от левой верхней. */
export interface Space extends Point { width: number }

/** PHB RU, с. 192. */
export const feetPerCell = 5;
/** Сколько Крохотных помещается в клетке. DMG RU, с. 250. */
export const tinyCapacity = 4;
export const sizes: readonly Size[] = ["tiny", "small", "medium", "large", "huge", "gargantuan"];
export const sizeRank = (size: Size = "medium"): number => sizes.indexOf(size);

/** Сторона места в клетках: 5, 10, 15 и от 20 футов. У Громадного space задаёт место больше 4 × 4.
 *  Крохотный стоит в одной клетке, соседей считает tinyCapacity. PHB RU, с. 191; DMG RU, с. 250. */
export const spanOf = (size: Size = "medium", space?: number): number =>
  size === "large" ? 2 : size === "huge" ? 3 : size === "gargantuan" ? space ?? 4 : 1;

export function inBounds({ x, y }: Point, { cols, rows }: Board): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < cols && y < rows;
}
export const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;
/** Имя клетки, как на доске: A1, Z1, AA1. */
export function coord({ x, y }: Point): string {
  let column = "";
  for (let n = x + 1; n > 0; n = Math.floor((n - 1) / 26)) column = String.fromCharCode(65 + (n - 1) % 26) + column;
  return column + (y + 1);
}

/** Длина ломаной в футах. С чередованием каждая вторая диагональ стоит 10 футов, счёт идёт по всей ломаной,
 *  в том числе через прямые участки. PHB RU, с. 192; DMG RU, с. 251. */
export function distance(points: readonly Point[], alternating = false): number {
  return traveled(points, alternating).feet;
}

/** DMG 251–252. Счёт второй диагонали сохраняется между командами одного хода. */
export function traveled(points: readonly Point[], alternating = false, odd = false) {
  let squares = 0, diagonals = odd ? 1 : 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!;
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    squares += Math.max(dx, dy);
    diagonals += Math.min(dx, dy);
  }
  const feet = feetPerCell * (squares + (alternating ? Math.floor(diagonals / 2) : 0));
  return { feet, odd: alternating && diagonals % 2 === 1 };
}

/** Клетки, через которые проходит ломаная от центра к центру. Расстояния до линий сетки сравниваются целыми числами,
 *  угол сдвигает сразу обе оси. */
export function trace(points: readonly Point[]): Point[] {
  const result: Point[] = [];
  if (!points.length) return result;
  let { x, y } = points[0]!;
  result.push({ x, y });
  for (const target of points.slice(1)) {
    const sx = Math.sign(target.x - x), sy = Math.sign(target.y - y);
    const dx = Math.abs(target.x - x), dy = Math.abs(target.y - y);
    let vertical = dy, horizontal = dx;
    while (x !== target.x || y !== target.y) {
      const crossX = vertical <= horizontal, crossY = horizontal <= vertical;
      if (crossX) { x += sx; vertical += 2 * dy; }
      if (crossY) { y += sy; horizontal += 2 * dx; }
      result.push({ x, y });
    }
  }
  return result;
}

/** Задевает ли прямая между клетками занятые клетки. Между двумя клетками, что сошлись углами, она не проходит. */
export function hits(from: Point, to: Point, has: (c: Point) => boolean): boolean {
  const line = trace([from, to]);
  return line.some((c, i) => has(c) || i > 0 && c.x !== line[i - 1]!.x && c.y !== line[i - 1]!.y && has({ x: c.x, y: line[i - 1]!.y }) && has({ x: line[i - 1]!.x, y: c.y }));
}

/** Ближайшая пара даёт наименьший промежуток сразу по обеим осям при любом счёте диагоналей.
 *  Квадрат от at до at + extent сравнивается с границами first…last включительно. PHB RU, с. 191–192; DMG RU, с. 251. */
function toBounds(at: Point, extent: number, first: Point, last: Point, alternating: boolean) {
  const x = Math.max(0, at.x - last.x, first.x - at.x - extent);
  const y = Math.max(0, at.y - last.y, first.y - at.y - extent);
  return distance([{ x: 0, y: 0 }, { x, y }], alternating);
}
/** Футы между ближайшими занятыми клетками. Соседи на расстоянии 5 футов, хотя стоят вплотную. PHB RU, с. 192. */
export function gap(a: Space, b: Space, alternating = false): number {
  const n = b.width - 1;
  return toBounds(a, a.width - 1, b, { x: b.x + n, y: b.y + n }, alternating);
}
/** Футы до точки на пересечении сетки. Договорённость стола: считаем от ближайшего угла любой занятой клетки,
 *  поэтому точки на краю и внутри места стоят 0. DMG RU, с. 250. */
export function gapToPoint(a: Space, crossing: Point, alternating = false): number {
  return toBounds(a, a.width, crossing, crossing, alternating);
}

/** Занятые клетки по строкам. */
export function cellsOf({ x: left, y: top, width }: Space): Point[] {
  const cells: Point[] = [];
  for (let y = top; y < top + width; y++) for (let x = left; x < left + width; x++) cells.push({ x, y });
  return cells;
}
export function contains(s: Space, p: Point): boolean {
  return s.x <= p.x && p.x < s.x + s.width && s.y <= p.y && p.y < s.y + s.width;
}
export function fits(s: Space, { cols, rows }: Board): boolean {
  return Number.isInteger(s.x) && Number.isInteger(s.y) && s.x >= 0 && s.y >= 0 && s.x + s.width <= cols && s.y + s.width <= rows;
}
export function overlaps(a: Space, b: Space): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.width && a.y + a.width > b.y;
}
