import type { Size } from "../mechanic.js";
/** Клетка (левая верхняя у большой фигуры) либо пересечение линий сетки. Cell из mechanic.ts — кортеж, это другой тип. */
export interface Point {
    x: number;
    y: number;
}
export interface Board {
    cols: number;
    rows: number;
}
/** Место фигуры: квадрат width × width клеток от левой верхней. */
export interface Space extends Point {
    width: number;
}
/** PHB RU, с. 192. */
export declare const feetPerCell = 5;
/** Сколько Крохотных помещается в клетке. DMG RU, с. 250. */
export declare const tinyCapacity = 4;
export declare const sizes: readonly Size[];
export declare const sizeRank: (size?: Size) => number;
/** Сторона места в клетках: 5, 10, 15 и от 20 футов. У Громадного space задаёт место больше 4 × 4.
 *  Крохотный стоит в одной клетке, соседей считает tinyCapacity. PHB RU, с. 191; DMG RU, с. 250. */
export declare const spanOf: (size?: Size, space?: number) => number;
export declare function inBounds({ x, y }: Point, { cols, rows }: Board): boolean;
export declare const samePoint: (a: Point, b: Point) => boolean;
/** Имя клетки, как на доске: A1, Z1, AA1. */
export declare function coord({ x, y }: Point): string;
/** Длина ломаной в футах. С чередованием каждая вторая диагональ стоит 10 футов, счёт идёт по всей ломаной,
 *  в том числе через прямые участки. PHB RU, с. 192; DMG RU, с. 251. */
export declare function distance(points: readonly Point[], alternating?: boolean): number;
/** DMG 251–252. Счёт второй диагонали сохраняется между командами одного хода. */
export declare function traveled(points: readonly Point[], alternating?: boolean, odd?: boolean): {
    feet: number;
    odd: boolean;
};
/** Клетки, через которые проходит ломаная от центра к центру. Расстояния до линий сетки сравниваются целыми числами,
 *  угол сдвигает сразу обе оси. */
export declare function trace(points: readonly Point[]): Point[];
/** Задевает ли прямая между клетками занятые клетки. Между двумя клетками, что сошлись углами, она не проходит. */
export declare function hits(from: Point, to: Point, has: (c: Point) => boolean): boolean;
/** Футы между ближайшими занятыми клетками. Соседи на расстоянии 5 футов, хотя стоят вплотную. PHB RU, с. 192. */
export declare function gap(a: Space, b: Space, alternating?: boolean): number;
/** Футы до точки на пересечении сетки. Договорённость стола: считаем от ближайшего угла любой занятой клетки,
 *  поэтому точки на краю и внутри места стоят 0. DMG RU, с. 250. */
export declare function gapToPoint(a: Space, crossing: Point, alternating?: boolean): number;
/** Занятые клетки по строкам. */
export declare function cellsOf({ x: left, y: top, width }: Space): Point[];
export declare function contains(s: Space, p: Point): boolean;
export declare function fits(s: Space, { cols, rows }: Board): boolean;
export declare function overlaps(a: Space, b: Space): boolean;
