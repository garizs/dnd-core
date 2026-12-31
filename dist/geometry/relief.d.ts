import type { Board, Point } from "./grid.js";
export type ReliefKind = "ledge" | "cliff" | "gentle" | "steep" | "stairs" | "pass" | "forward" | "back" | "ask";
export interface Relief {
    /** Ключ heightKey, футы. */
    heights: Record<string, number>;
    /** Ключ edgeKey. */
    edges: Record<string, ReliefKind>;
    /** Края быстрого мазка: переживают перекраску и стирание высот. */
    quick?: Record<string, true>;
    bounds?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    excluded?: Record<string, true>;
    show?: boolean;
}
export type ReliefStep = "open" | "blocked" | "difficult";
export declare const heightKey: ({ x, y }: Point) => string;
/** У края одно имя, с какой стороны ни смотри. */
export declare const edgeKey: (a: Point, b: Point) => string;
export declare function spansExcluded(layer: Relief | undefined, at: Point, side?: number): boolean;
export declare const excludedCell: (layer: Relief | undefined, at: Point) => boolean;
export declare function reliefFits(relief: Relief, board: Board): boolean;
export declare function spansRelief(relief: Relief, at: Point, side: number): boolean;
/** Один шаг без таблицы: подсказка под курсором. */
export declare function reliefStep(relief: Relief | undefined, from: Point, to: Point, side?: number): ReliefStep;
/** Таблица для поиска пути: каждый край отмечен у всех левых верхних клеток фигур, которые его касаются.
 *  Проверка шага не зависит ни от размера фигуры, ни от размера доски. */
export declare function compileRelief(relief: Relief | undefined, board: Board, side: number): {
    blocked: (key: number) => boolean;
    step: (from: Point, to: Point) => ReliefStep;
} | undefined;
