import { type Run } from "./runtime.js";
import type { Actor } from "./world.js";
type Group = {
    die: number;
    n: number;
};
/** PHB 163. Разные кости классов лежат отдельно. Кости одинакового размера взаимозаменяемы. */
export declare function setHitDice(a: Actor, groups: {
    die: number;
    total: number;
    used: number;
}[]): void;
export declare function heroHitDice(a: Actor): Record<string, number>;
/** PHB 163, 186. Выбор нужен лишь при нескольких разных наборах подходящего размера.
 * delta > 0 означает восстановление после отдыха, delta < 0 — расход. */
export declare function changeHitDice(r: Run, a: Actor, delta: number): Group[];
/** Грани уже разыграны на экране отдыха. Один выбор расходуется из тех же
 * запасов, что оплачивают приёмы и восстанавливаются после сна. PHB 186. */
export declare function spendHitDice(a: Actor, sides: readonly number[]): void;
export {};
