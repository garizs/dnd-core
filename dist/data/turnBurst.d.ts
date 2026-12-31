import { type Board, type Point, type Space } from "../geometry/grid.js";
import { type Wall } from "../geometry/walls.js";
type Ground = {
    walls: readonly Wall[];
    board: Board;
    alternating?: boolean;
};
/** PHB RU, с. 204. Проверяем ближайшую открытую клетку цели, даже если она большая. */
export declare function reachesFrom({ walls, alternating }: Ground, cell: Point, target: Space, feet: number): boolean;
export {};
