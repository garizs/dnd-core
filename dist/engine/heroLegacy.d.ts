import type { ActiveEffect } from "../mechanic.js";
type Previous = readonly ActiveEffect[];
export declare function shiftedHealth<T extends {
    current: number;
    max?: number;
    temp?: number;
}>(before: Previous, after: Previous, who: string, hp: T): T;
export {};
