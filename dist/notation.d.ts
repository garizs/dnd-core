import type { DiceExpr } from "./dice.js";
/** "2к6 + 3", "1к20 − 1", "5" */
export declare function formatDice(expr: DiceExpr): string;
export declare function formatMod(v: number): string;
