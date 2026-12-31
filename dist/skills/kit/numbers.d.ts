import type { Ability, Class, Role, Subclass, Thing } from "./things.js";
export type Num = number | Expr;
export type Expr = {
    n: "dealtType";
    type: import("./things.js").DamageType;
} | {
    n: "dealtThisTurn";
    by: Role;
    to: Role;
} | {
    n: "poolLeft";
    pool: import("./time.js").Pool;
} | {
    n: "dice";
    count: Num;
    sides: Num;
} | {
    n: "sum";
    of: readonly Num[];
} | {
    n: "times";
    of: Num;
    by: Num;
} | {
    n: "half";
    of: Num;
    up?: true;
} | {
    n: "max";
    of: readonly Num[];
} | {
    n: "min";
    of: readonly Num[];
} | {
    n: "mod";
    ability: Ability;
    who?: Role;
} | {
    n: "castMod";
} | {
    n: "blowMod";
} | {
    n: "prof";
} | {
    n: "spellDc";
} | {
    n: "level";
    cls?: Class | Subclass;
} | {
    n: "slot";
} | {
    n: "byLevel";
    cls?: Class | Subclass;
    steps: Readonly<Record<number, Num>>;
} | {
    n: "above";
    base: number;
    per: number;
    add: Num;
} | {
    n: "of";
    what: Known;
    who?: Role;
} | {
    n: "gm";
} | {
    n: "countOf";
    feet: Num;
    of: Role;
    who: import("./things.js").Who;
    if?: readonly import("./needs.js").Cond[];
} | {
    n: "named";
    id: string;
    name: string;
    value: Num;
};
/** Число, известное в момент исполнения: сколько нанесли, сколько выпало, сколько потратили. */
export type Known = "passive" | /** Самая низкая пассивная Внимательность среди врагов. */ "leastWatchful" | "dealt" | "totalDealt" | "damageTotal" | "healed" | "rolled" | "spent" | "hp" | "prof" | "size" | "sizeFeet" | "maxHp" | "missingHp" | "speed" | "ac" | "weaponDie" | "attackBonus" | "count" | "cr" | "score" | "hitDie" | "maxDie" | "pool" | "checkTotal" | "feetMoved" | "overkill" | "weaponDamage" | "power" | "slotLevel" | "spentDie" | "spentHitDice" | "stacks" | "hitDice" | "shieldAc" | "spellDc" | "darkvision" | "tempHp" | "reach" | "damageThisTurn";
/** d(2, 6) — 2к6. */
export declare const d: (count: Num, sides: Num) => Expr;
export declare const sum: (...of: Num[]) => Expr;
export declare const minus: (a: Num, b: Num) => Expr;
export declare const times: (of: Num, by: Num) => Expr;
/** Половина с округлением вниз. */
export declare const half: (of: Num) => Expr;
export declare const halfUp: (of: Num) => Expr;
export declare const atLeast: (of: Num, least: Num) => Expr;
export declare const atMost: (of: Num, most: Num) => Expr;
/** Модификатор характеристики. */
export declare const mod: (ability: Ability, who?: Role) => Expr;
/** Модификатор базовой характеристики заклинателя. */
export declare const castMod: Expr;
/** Модификатор, которым бьют этим ударом. */
export declare const blowMod: Expr;
/** Бонус мастерства. */
export declare const prof: Expr;
/** Уровень в классе, без класса — уровень персонажа. */
export declare const level: (cls?: Class | Subclass) => Expr;
/** Круг потраченной ячейки. */
export declare const slot: Expr;
/** Число по уровню: byLevel(bard, { 3: d(1, 6), 5: d(1, 8) }). Без класса — по уровню персонажа. */
export declare function byLevel(steps: Readonly<Record<number, Num>>): Expr;
export declare function byLevel(cls: Class | Subclass, steps: Readonly<Record<number, Num>>): Expr;
/** Кость заговора: 1, с 5 уровня 2, с 11 уровня 3. */
export declare const cantrip: (sides: number) => Expr;
/** Прибавка за ячейку выше: above(3, d(1, 6)) — ещё 1к6 за каждый круг выше третьего. per — за каждые столько кругов. */
export declare const above: (base: number, add: Num, per?: number) => Expr;
/** Число, известное в момент исполнения: of("dealt"), of("hp", target). power — число, с которым повесили эффект; weaponDamage — весь урон своего удара, spentDie — кость запаса, из которого заплатили за эту часть; её помнят повешенный частью эффект и повторённый удар. */
export declare const of: (what: Known, who?: Role) => Expr;
/** Число с именем: другое умение может его улучшить через tune. */
export type Named = Extract<Expr, {
    n: "named";
}>;
export declare const named: (id: string, name: string, value: Num) => Named;
/** Сколько таких существ рядом: countOf(30, me, ally, sees(me, target)). Проверяемый — target. */
export declare const countOf: (feet: Num, ofWhom: Role, who: import("./things.js").Who, ...conds: import("./needs.js").Cond[]) => Expr;
/** Число называет ГМ: сложность замка, проверки по месту. */
export declare const byGm: Expr;
/** Сложность спасброска. */
export declare const spellDc: Expr;
/** 8 + бонус мастерства + модификатор. */
export declare const dc: (ability: Ability) => Expr;
export type Unit = Thing<"unit">;
export declare const poolLeft: (pool: import("./time.js").Pool) => Expr;
export declare const dealtThisTurn: (by: Role, to: Role) => Expr;
export declare const dealt: (type: import("./things.js").DamageType) => Expr;
