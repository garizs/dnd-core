import { cellsOf, gap } from "../geometry/grid.js";
import { lineOfSight } from "../geometry/walls.js";
/** PHB RU, с. 204. Проверяем ближайшую открытую клетку цели, даже если она большая. */
export function reachesFrom({ walls, alternating }, cell, target, feet) {
    const start = { ...cell, width: 1 };
    return cellsOf(target).some(p => gap(start, { ...p, width: 1 }, alternating) <= feet && lineOfSight(walls, cell, p, true));
}
