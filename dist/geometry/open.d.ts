import { type Board, type Point } from "./grid.js";
import { type Wall } from "./walls.js";
/** Клетки набором битов: по 32 в числе, строка за строкой. */
export type Cells = Int32Array;
/** Место, откуда смотрит область, выбранное заклинателем: сдвинуто с преграды в его сторону, если стояло на ней. */
export interface Start {
    at: Point;
    view: Sweep;
}
/** Счёт из одной точки. Стены идут тремя очередями, от самых широких теней к узким: open — ещё не закрытые клетки, до первой очереди
 *  его нет. Плохой точке первой и хватает. turn — сколько очередей прошло. */
interface Sweep {
    from: Point;
    open?: Cells;
    turn: number;
}
export declare class Look {
    readonly solid: readonly Wall[];
    readonly left: number;
    readonly top: number;
    readonly cols: number;
    readonly rows: number;
    private readonly words;
    /** Концы стен подряд: x и y начала, x и y конца. */
    private readonly ends;
    private readonly alone;
    private readonly seen;
    private readonly starts;
    /** Уже выбранные точки: прицел спрашивает об одной и той же области несколько раз подряд. */
    readonly chosen: Map<string, Start | undefined>;
    private kept;
    constructor(solid: readonly Wall[], { left, top, right, bottom }: Box);
    /** Набор из этих клеток. Клеток за краем участка в нём нет. */
    mask(cells: readonly Point[]): Cells;
    has(mask: Cells, { x, y }: Point): boolean;
    /** Клетки со свободной линией от from. Координаты как у lineOfSight: целые числа в центрах клеток. */
    from(from: Point): Cells;
    /** Сколько клеток набора shape видно, если их не меньше least; меньше — undefined, и до конца такая точка не считается. */
    count({ view }: Start, shape: Cells, where: readonly number[], least: number): number | undefined;
    /** Видно ли из точки одну клетку. Тени всей доски ради неё не считаются. */
    sees({ view }: Start, cell: Point): boolean;
    private sweep;
    /** Откуда область пойдёт из этой точки сетки, если её выбрал тот, кто занимает клетки own. Точка ему не видна — undefined. */
    start(own: readonly Point[], key: string, point: Point): Start | undefined;
    private advance;
}
/** Место на отрезке, не дошедшее 0,01 клетки до его доли t. Раньше начала отрезка не бывает. */
export declare function before(from: Point, to: Point, t?: number): Point;
/** Сколько клеток набора b есть в a. Числа, где в b пусто, не перечислены в where. */
export declare function shared(a: Cells, b: Cells, where: readonly number[]): number;
export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}
/** Участок доски, где лежат эти точки, со всеми преградами в нём; преград нет — undefined. Список стен не меняется, пока он в ходу:
 *  другие стены — другой список. */
export declare function lookAt(walls: readonly Wall[], { left, top, right, bottom }: Box, { cols, rows }: Board): Look | undefined;
export {};
