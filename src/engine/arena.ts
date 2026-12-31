// Мир без стен для тестов, с теми же единицами длины и фигурами, что у доски.
import { aimArea, areaCells, cubeMiddle, effectCells, spreadCells, type Area as Footprint } from "../geometry/areas.js";
import { cellsOf, distance, feetPerCell, samePoint, type Space } from "../geometry/grid.js";
import { blocks, type Wall } from "../geometry/walls.js";
import type { Book } from "./book.js";
import { initial, type Actor, type Area, type Geometry, type Point, type World } from "./world.js";

export const length = (a: Point, b: Point) => Math.max(distance([a, b]), Math.abs((a.z ?? 0) - (b.z ?? 0)));
export const validPoint = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z ?? 0);
export function straight(a: Point, b: Point): Point[] | undefined {
  const n = Math.ceil(length(a, b) / feetPerCell);
  if (!validPoint(a) || !validPoint(b) || n > 4096 || !Number.isInteger(b.x) || !Number.isInteger(b.y)) return;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n;
    return { x: Math.round(a.x + t * (b.x - a.x)), y: Math.round(a.y + t * (b.y - a.y)),
      ...((a.z || b.z) ? { z: (a.z ?? 0) + t * ((b.z ?? 0) - (a.z ?? 0)) } : {}) };
  });
}
export function footprint(area: Area, center: Point): Footprint {
  const kind = area.s === "square" ? "cube" : area.s === "hemisphere" ? "sphere" : area.s === "wall" || area.s === "cells" ? "line" : area.s;
  const angle = area.angle ?? (area.direction ? Math.atan2(area.direction.y - center.y, area.direction.x - center.x) * 180 / Math.PI : 0);
  const half = area.crossing ? 0 : 0.5;
  let origin = { x: center.x + half, y: center.y + half };
  if (area.s === "wall" && area.ring !== undefined)
    return { kind: "cylinder", hollow: true, origin, size: area.ring / 2, width: feetPerCell, angle };
  if (kind === "cube" && !area.crossing && !area.direction) {
    // Клик по свободной клетке задаёт верхний левый угол занятого места.
    const mid = cubeMiddle(area.size, angle);
    origin = { x: center.x + area.size / (feetPerCell * 2) - mid.x, y: center.y + area.size / (feetPerCell * 2) - mid.y };
  }
  return { kind, origin, size: area.size, width: area.width ?? Math.max(feetPerCell, area.thick ?? 0), angle };
}
/** Один и тот же след используется при постановке, в прицеле и при проверке соседства. */
export function occupiedCells(area: Area, center: Point, board: {cols:number;rows:number}): Point[] {
  if (area.cells) return area.cells.filter(c => c.x >= 0 && c.y >= 0 && c.x < board.cols && c.y < board.rows);
  if (!area.size) return [{x:center.x,y:center.y}];
  return areaCells(footprint(area, center), board);
}
/** Откуда область растекается: near — клетка по нашу сторону стены, на которой стоит её центр, body — ширина тела-хозяина. */
export interface Source { near?: Point; body?: number; corners?: boolean }
/** Клетки области, до которых она доходит между стенами карты (PHB, с. 204). */
export function openCells(walls: readonly Wall[], area: Area, center: Point, board: { cols: number; rows: number }, { near, body, corners }: Source = {}, measure = length): Point[] {
  const plain = area.cells || !area.size || area.s === "wall" || !walls.some(w => blocks(w, true));
  if (body === undefined) return plain ? occupiedCells(area, center, board) : effectCells(walls, { ...footprint(area, center), near, aroundCorners: corners }, board);
  const cells: Point[] = [];
  for (let y = 0; y < board.rows; y++) for (let x = 0; x < board.cols; x++) if (withinAura(center, body, { x, y }, 1, area.size, measure)) cells.push({ x, y });
  if (plain) return cells;
  const open = new Set(cellsOf({ ...center, width: body }).flatMap(from => spreadCells(walls, cells, from, board, corners).map(c => c.x + ":" + c.y)));
  return cells.filter(c => open.has(c.x + ":" + c.y));
}
/** Клетка, из которой расходится область с центром на перекрестье. Нет ответа — перекрестье за стеной. */
export function crossingFrom(walls: readonly Wall[], caster: Space, at: Point): { near?: Point } | undefined {
  const aimed = aimArea(walls, caster, { kind: "sphere", origin: { x: at.x, y: at.y }, size: feetPerCell, width: feetPerCell, angle: 0 });
  return aimed && { near: aimed.near };
}
/** Ряд клеток от точки в одну из восьми сторон, ближайшую к направлению. */
export function wallFrom(at: Point, feet: number, to: Point): Point[] {
  const turn = Math.round(Math.atan2(to.y - at.y, to.x - at.x) / (Math.PI / 4)) * Math.PI / 4;
  return Array.from({ length: Math.max(1, Math.floor(feet / feetPerCell)) }, (_, i) => ({ ...at, x: at.x + i * Math.round(Math.cos(turn)), y: at.y + i * Math.round(Math.sin(turn)) }));
}
export function chosenSide(area: Area, center: Point, p: Point, cells: Point[]) {
  if (!area.side) return true;
  const { origin, angle } = footprint(area, center);
  if (area.side === "inside" || area.side === "outside")
    return (Math.hypot(p.x + .5 - origin.x, p.y + .5 - origin.y) * feetPerCell < (area.ring ?? 0) / 2) === (area.side === "inside");
  const a = cells[0] ?? center, end = cells.at(-1) ?? a;
  const radians = angle * Math.PI / 180;
  const dx = samePoint(a, end) ? Math.cos(radians) : end.x - a.x, dy = samePoint(a, end) ? Math.sin(radians) : end.y - a.y;
  const side = dx * (p.y - a.y) - dy * (p.x - a.x);
  return area.side === "right" ? side > 0 : side < 0;
}
/** PHB 246. Отсчёт от клеток стены, жар только с одной стороны.
 * Отдельно от самой области, чтобы вход и конец хода не срабатывали дважды. */
export function nearCells(area: Area, center: Point, feet: number, board: {cols:number;rows:number}, distance = length): Point[] {
  const cells = occupiedCells(area, center, board);
  const used = new Set(cells.map(c => c.y * board.cols + c.x)), out: Point[] = [];
  const radius = Math.ceil(feet / feetPerCell);
  for (const c of cells) {
    for (let y = Math.max(0, c.y - radius); y <= Math.min(board.rows - 1, c.y + radius); y++)
      for (let x = Math.max(0, c.x - radius); x <= Math.min(board.cols - 1, c.x + radius); x++) {
        const p = {x,y}, index = y * board.cols + x;
        if (used.has(index) || distance({x:c.x,y:c.y}, p) > feet) continue;
        used.add(index);
        if (chosenSide(area, center, p, cells)) out.push(p);
      }
  }
  return out;
}
/** Восемь сторон карты по часовой стрелке. */
export const compass = ["Вверх","Вверх и вправо","Вправо","Вниз и вправо","Вниз","Вниз и влево","Влево","Вверх и влево"];
export function nearArea(area: Area, center: Point, feet: number, p: Point, size: number, distance = length): boolean {
  const z = (p.z ?? 0) - (center.z ?? 0);
  if (z < -feet || z > (area.height ?? area.depth ?? area.size) + feet) return false;
  if (contains(area,center,p,size)) return !area.side;
  // Границы арены произвольны, в том числе отрицательны. Сдвигаем весь след,
  // а не только дальний конец стены, чтобы не изменить сторону на диагонали.
  const radius = Math.ceil((Math.max(area.size, area.ring ?? 0) + feet) / feetPerCell) + 2;
  const dx = radius - center.x, dy = radius - center.y;
  const shift = (c: Point) => ({ x: c.x + dx, y: c.y + dy });
  const at = shift(p), limit = 2 * radius + 1;
  if (at.x >= limit || at.y >= limit || at.x + size <= 0 || at.y + size <= 0) return false;
  const shape = { ...area, cells: area.cells?.map(shift), direction: area.direction && shift(area.direction) };
  return nearCells(shape, shift(center), feet, {cols:limit,rows:limit}, distance).some(
    c => c.x >= at.x && c.x < at.x + size && c.y >= at.y && c.y < at.y + size);
}
/** Аура идёт от границы существа, до указанного расстояния включительно
 * (PHB 191, 278). У отдельно выбранной точки сохраняется правило половины клетки. */
export function withinAura(center: Point, width: number, at: Point, size: number, reach: number, distance = length) {
  const near = (a: number, b: number, n: number) => Math.min(Math.max(a, b), b + n - 1);
  return distance({ ...center, x: near(at.x, center.x, width), y: near(at.y, center.y, width) },
    { ...at, x: near(center.x, at.x, size), y: near(center.y, at.y, size) }) <= reach;
}
export function contains(area: Area, center: Point, p: Point, size = 1): boolean {
  const z = (p.z ?? 0) - (center.z ?? 0);
  if (area.cells && area.height !== undefined && (z < 0 || z > area.height)) return false;
  if (area.cells) return area.cells.some(cell => cell.x >= p.x && cell.y >= p.y && cell.x < p.x + size && cell.y < p.y + size);
  if (!area.size) return z === 0 && center.x >= p.x && center.y >= p.y && center.x < p.x + size && center.y < p.y + size;
  if (area.s === "hemisphere" && z < 0) return false;
  if (area.s === "sphere" || area.s === "hemisphere") {
    if (Math.abs(z) > area.size) return false;
    if (z) area = { ...area, size: Math.sqrt(area.size ** 2 - z ** 2) };
  } else if (z < 0 || z > (area.height ?? area.depth ?? area.size)) return false;
  // Доска обрезана до занимаемых целью клеток, даже для очень больших областей.
  const origin = { x: center.x - p.x, y: center.y - p.y };
  const direction = area.direction && { x: area.direction.x - p.x, y: area.direction.y - p.y };
  return areaCells(footprint({ ...area, direction }, origin), { cols: size, rows: size }).length > 0;
}
export const openField: Geometry = {
  distance: length, sees: () => true, cover: () => 0, path: straight, walkable: () => true, terrain: () => [], contains,
};
export const arena = (book: Book, actors: Actor[], map: Partial<Geometry> = {}): World =>
  ({ state: begun(initial(actors)), book, map: { ...openField, ...map } });
/** Бой уже идёт: у первого в очереди начался ход. */
function begun(state: World["state"]) {
  const c = state.clock;
  if (c.current) c.marks.push({ kind: "start", by: c.current, turn: c.turn, round: c.round });
  return state;
}
