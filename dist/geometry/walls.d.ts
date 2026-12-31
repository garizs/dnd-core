import { type Board, type Point } from "./grid.js";
export interface Wall {
    from: Point;
    to: Point;
    kind: "wall" | "door" | "window";
    /** Есть только у двери и окна. */
    closed?: boolean;
}
/** Погрешность луча. */
export declare const epsilon = 1e-8;
/** Окно пропускает взгляд, но не заклинание. Открытая дверь не мешает ничему. PHB RU, с. 204. */
export declare const blocks: (w: Wall, solidWindows: boolean) => boolean;
/** Несколько единиц округления: столько набегает, когда вычитание, деление и умножение дают новый конец отрезка. */
export declare function roundOff({ from, to }: Wall): number;
/** Часть стены внутри доски. Параметр отрезка пересекается с полосами по X и по Y.
 *  Исходные концы сохраняются, где это возможно, в том числе дробные координаты UVTT. */
export declare function clipWall(w: Wall, { cols, rows }: Board): Wall | undefined;
/** Маска запрещённых шагов на всю доску. Ни один шаг не запрещён — undefined. */
export declare function compileWalls(walls: readonly Wall[], board: Board): string | undefined;
/** Нельзя шагнуть: стена, край доски, не соседняя клетка или испорченная маска. */
export declare function blockedStep(mask: string | undefined, board: Board, from: Point, to: Point): boolean;
/** Свободна ли линия между центрами клеток. Линии от центра к центру — договорённость стола. */
export declare function lineOfSight(walls: readonly Wall[], from: Point, to: Point, solidWindows?: boolean): boolean;
/** Свободен ли путь заклинания до самой точки to. Преграда, на которой точка лежит, не мешает. */
export declare function reachesPoint(walls: readonly Wall[], from: Point, to: Point): boolean;
/** Доля пути заклинания до первой преграды, не больше 1. */
export declare function firstContact(walls: readonly Wall[], from: Point, to: Point): number;
/** Лежит ли точка сетки на отрезке или не дальше within от него. Допуск шире погрешности луча: на длинном луче такая близкая
 *  стена сошла бы за касание в начале. */
export declare function onWall({ from, to }: Wall, p: Point, within?: number): boolean;
