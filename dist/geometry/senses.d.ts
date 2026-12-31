import { type Board, type Point, type Space } from "./grid.js";
import { type Wall } from "./walls.js";
/** Радиусы в футах. */
export interface Senses {
    darkvision?: number;
    blindsight?: number;
    truesight?: number;
    tremorsense?: number;
}
export interface Viewer extends Space {
    id: string;
    blinded?: boolean;
    senses?: Senses;
}
export interface Seen extends Space {
    id: string;
    invisible?: boolean;
}
export interface SightField {
    walls: readonly Wall[];
    board: Board;
    alternating?: boolean;
    /** Свет в клетке: 0 тьма, 1 тускло, 2 ярко. Нет функции — ярко. */
    light?: (cell: Point) => 0 | 1 | 2;
    /** Густой туман, листва: номер клетки y * cols + x. Закрывает обзор, это не «неизвестная область» карты. */
    heavy?: ReadonlySet<number>;
}
/** "clear" — хорошо, "dim" — слабо заслонён, false — не видит. Большую фигуру видно по лучшей из её клеток.
 *  Чувство вибрации выдаёт место, но зрением не считается. PHB RU, с. 183, 185. */
export declare function sight(viewer: Viewer, seen: Seen, { walls, board, alternating, light, heavy }: SightField): "clear" | "dim" | false;
export declare const sees: (viewer: Viewer, seen: Seen, field: SightField) => boolean;
