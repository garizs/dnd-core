import type { DiceExpr } from "./dice.js";
import type { Check } from "./mechanic.js";
/** "2к6 + 3", "1к20 − 1", "5" */
export declare function formatDice(expr: DiceExpr): string;
export declare function formatMod(v: number): string;
/** What a card costs, in the words of the sheet. */
export type Economy = "action" | "bonus" | "reaction" | "free" | "none" | "passive";
export declare const ECONOMY_RU: Record<Economy, string>;
/** Чем спасаются: «СИЛ», а на выбор цели «СИЛ/ЛОВ». */
export declare const saveWord: <A extends string>({ ability, or }: {
    ability: A;
    or?: A;
}, name: (ability: A) => string) => string;
/** Состязание двумя словами: «Убеждение · Проницательность». undefined — проверка другого вида. */
export declare const contestWord: (check: Check | undefined) => string | undefined;
/** Имя карточки без того, что видно по цене и месту: рода умения впереди и числа использований в скобках. */
export declare const cardTitle: (name: string) => string;
