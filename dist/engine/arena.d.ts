import { type Area as Footprint } from "../geometry/areas.js";
import { type Space } from "../geometry/grid.js";
import { type Wall } from "../geometry/walls.js";
import type { Book } from "./book.js";
import { type Actor, type Area, type Geometry, type Point, type World } from "./world.js";
export declare const length: (a: Point, b: Point) => number;
export declare const validPoint: (p: Point) => boolean;
export declare function straight(a: Point, b: Point): Point[] | undefined;
export declare function footprint(area: Area, center: Point): Footprint;
/** Один и тот же след используется при постановке, в прицеле и при проверке соседства. */
export declare function occupiedCells(area: Area, center: Point, board: {
    cols: number;
    rows: number;
}): Point[];
/** Откуда область растекается: near — клетка по нашу сторону стены, на которой стоит её центр, body — ширина тела-хозяина. */
export interface Source {
    near?: Point;
    body?: number;
    corners?: boolean;
}
/** Клетки области, до которых она доходит между стенами карты (PHB, с. 204). */
export declare function openCells(walls: readonly Wall[], area: Area, center: Point, board: {
    cols: number;
    rows: number;
}, { near, body, corners }?: Source, measure?: typeof length): Point[];
/** Клетка, из которой расходится область с центром на перекрестье. Нет ответа — перекрестье за стеной. */
export declare function crossingFrom(walls: readonly Wall[], caster: Space, at: Point): {
    near?: Point;
} | undefined;
/** Ряд клеток от точки в одну из восьми сторон, ближайшую к направлению. */
export declare function wallFrom(at: Point, feet: number, to: Point): Point[];
export declare function chosenSide(area: Area, center: Point, p: Point, cells: Point[]): boolean;
/** PHB 246. Отсчёт от клеток стены, жар только с одной стороны.
 * Отдельно от самой области, чтобы вход и конец хода не срабатывали дважды. */
export declare function nearCells(area: Area, center: Point, feet: number, board: {
    cols: number;
    rows: number;
}, distance?: typeof length): Point[];
/** Восемь сторон карты по часовой стрелке. */
export declare const compass: string[];
export declare function nearArea(area: Area, center: Point, feet: number, p: Point, size: number, distance?: typeof length): boolean;
/** Аура идёт от границы существа, до указанного расстояния включительно
 * (PHB 191, 278). У отдельно выбранной точки сохраняется правило половины клетки. */
export declare function withinAura(center: Point, width: number, at: Point, size: number, reach: number, distance?: typeof length): boolean;
export declare function contains(area: Area, center: Point, p: Point, size?: number): boolean;
export declare const openField: Geometry;
export declare const arena: (book: Book, actors: Actor[], map?: Partial<Geometry>) => World;
