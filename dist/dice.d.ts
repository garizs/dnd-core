export interface DiceTerm {
    n: number;
    d: number;
}
export interface DiceExpr {
    dice: DiceTerm[];
    flat: number;
}
export type Rng = () => number;
export declare const EMPTY: DiceExpr;
/** Merge equal dice, drop zeros, sort big dice first. */
export declare function normalize(expr: DiceExpr): DiceExpr;
export declare function add(...exprs: DiceExpr[]): DiceExpr;
export declare function scale(expr: DiceExpr, k: number): DiceExpr;
export declare function dice(n: number, d: number): DiceExpr;
export declare function flat(v: number): DiceExpr;
export declare function average(expr: DiceExpr): number;
export declare function minimum(expr: DiceExpr): number;
export declare function maximum(expr: DiceExpr): number;
export declare function rollDie(d: number, rng: Rng): number;
export interface RolledTerm {
    d: number;
    sign: 1 | -1;
    rolls: number[];
}
export interface ExprRoll {
    terms: RolledTerm[];
    flat: number;
    total: number;
}
/** SRD 5.1 pp. 96–97. Critical hits double dice only. */
export declare function rollExpr(expr: DiceExpr, opts: {
    crit?: boolean;
    rng: Rng;
    maxDice?: boolean;
}): ExprRoll;
export type RollMode = "normal" | "advantage" | "disadvantage";
/** Any advantage cancels any disadvantage, regardless of their number (PHB 2014). */
export declare function combineRollMode(manual: RollMode, advantage?: boolean, disadvantage?: boolean): RollMode;
export interface D20Roll {
    rolls: number[];
    kept: number;
    bonus: number;
    total: number;
    mode: RollMode;
    crit: boolean;
    fumble: boolean;
}
/** PHB RU pp. 75, 194. A natural 1 always misses. A critical hit is a hit whatever the AC,
 * at a widened threshold too: the Champion's attack "scores a critical hit" on that face. */
export declare function attackFace(natural: number, total: number, ac: number, critFrom?: number): {
    hit: boolean;
    critical: boolean;
};
/** Probability that a d20 + bonus meets or beats `target`. An attack also follows the faces above. */
export declare function hitChance(bonus: number, target: number, mode?: RollMode, attack?: boolean, critFrom?: number): number;
export type Face = (sides: number) => number;
export declare const formulaLimit = 64;
type Term = {
    sign: number;
    count: number;
    sides?: number;
};
/** Trusted sheet expressions, including constants and variables. */
export declare function parseDice(input: string, vars?: Record<string, number>): DiceExpr;
/** Bounded untrusted formula. No variables, implicit operators or constants-only rolls. */
export declare function parseFormula(input: string, mode?: RollMode): {
    formula: string;
    terms: Term[];
    singleD20: boolean;
} | undefined;
export type DigitalRequest = {
    kind: "digital";
    formula: string;
    mode: RollMode;
};
type Group = {
    sign: number;
    values: number[];
    dropped?: number;
};
export type DigitalResult = DigitalRequest & {
    total: number;
    groups: Group[];
    natural?: number;
};
export declare function rollDice(request: DigitalRequest, face: (sides: number) => number): DigitalResult | undefined;
export declare function rollD20(bonus: number, mode: RollMode, opts: {
    rng: Rng;
    critFrom?: number;
}): D20Roll;
export declare function criticalDice(expr: DiceExpr, critical?: boolean, extra?: DiceExpr): DiceExpr;
export declare function effectRoll(formula: string, face: Face, critical?: boolean): {
    kind: "fixed";
    total: number;
} | DigitalResult | undefined;
export {};
