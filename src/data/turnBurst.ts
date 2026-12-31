import { cellsOf, gap, inBounds, type Board, type Point, type Space } from "../geometry/grid.js";
import { lineOfSight, type Wall } from "../geometry/walls.js";
type Ground = { walls: readonly Wall[]; board: Board; alternating?: boolean };
/** PHB RU, с. 204. Проверяем ближайшую открытую клетку цели, даже если она большая. */
export function reachesFrom({ walls, alternating }: Ground, cell: Point, target: Space, feet: number) {
  const start = { ...cell, width: 1 };
  return cellsOf(target).some(p => gap(start, { ...p, width: 1 }, alternating) <= feet && lineOfSight(walls, cell, p, true));
}
