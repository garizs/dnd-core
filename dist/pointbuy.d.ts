import { type Ability } from "./catalog.js";
/** Standard array and point-buy costs, PHB chapter 1 "Determine Ability Scores" */
export declare const STANDARD_ARRAY: number[];
export declare const POINT_BUY_COST: Record<number, number>;
export declare const POINT_BUY_BUDGET = 27;
export type AbilityScores = Record<Ability, number>;
export type AbilityMethod = "standard" | "pointbuy" | "roll" | "manual";
/** PHB 2014, p. 13: costs apply before racial bonuses and ASIs. */
export declare function pointBuyState(base: AbilityScores): {
    spent: number | null;
    remaining: number | null;
    valid: boolean;
};
export declare function changePointBuy(base: AbilityScores, ability: Ability, delta: -1 | 1): AbilityScores | null;
export declare function isStandardArray(base: AbilityScores): boolean;
