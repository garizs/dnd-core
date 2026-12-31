// Числа умения: кости, модификаторы, рост с уровнем и ячейкой. Записаны выражением, считает их движок.
import type { Ability, Class, Role, Subclass, Thing } from "./things.js";

export type Num = number | Expr;
export type Expr =
  | { n: "dealtType"; type: import("./things.js").DamageType }
  | { n: "dealtThisTurn"; by: Role; to: Role }
  | { n: "poolLeft"; pool: import("./time.js").Pool }
  | { n: "dice"; count: Num; sides: Num }
  | { n: "sum"; of: readonly Num[] } | { n: "times"; of: Num; by: Num } | { n: "half"; of: Num; up?: true }
  | { n: "max"; of: readonly Num[] } | { n: "min"; of: readonly Num[] }
  | { n: "mod"; ability: Ability; who?: Role } | { n: "castMod" } | { n: "blowMod" } | { n: "prof" } | { n: "spellDc" }
  | { n: "level"; cls?: Class | Subclass } | { n: "slot" } | { n: "byLevel"; cls?: Class | Subclass; steps: Readonly<Record<number, Num>> }
  | { n: "above"; base: number; per: number; add: Num }
  | { n: "of"; what: Known; who?: Role }
  | { n: "gm" } | { n: "countOf"; feet: Num; of: Role; who: import("./things.js").Who; if?: readonly import("./needs.js").Cond[] }
  | { n: "named"; id: string; name: string; value: Num };
/** Число, известное в момент исполнения: сколько нанесли, сколько выпало, сколько потратили. */
export type Known = "passive" | /** Самая низкая пассивная Внимательность среди врагов. */ "leastWatchful" | "dealt" | "totalDealt" | "damageTotal" | "healed" | "rolled" | "spent" | "hp" | "prof" | "size" | "sizeFeet" | "maxHp" | "missingHp" | "speed" | "ac" | "weaponDie" | "attackBonus" | "count" | "cr" | "score" | "hitDie" | "maxDie" | "pool" | "checkTotal" | "feetMoved" | "overkill" | "weaponDamage" | "power" | "slotLevel" | "spentDie" | "spentHitDice" | "stacks" | "hitDice" | "shieldAc" | "spellDc" | "darkvision" | "tempHp" | "reach" | "damageThisTurn";

/** d(2, 6) — 2к6. */
export const d = (count: Num, sides: Num): Expr => ({ n: "dice", count, sides });
export const sum = (...of: Num[]): Expr => ({ n: "sum", of });
export const minus = (a: Num, b: Num): Expr => sum(a, times(b, -1));
export const times = (of: Num, by: Num): Expr => ({ n: "times", of, by });
/** Половина с округлением вниз. */
export const half = (of: Num): Expr => ({ n: "half", of });
export const halfUp = (of: Num): Expr => ({ n: "half", of, up: true });
export const atLeast = (of: Num, least: Num): Expr => ({ n: "max", of: [of, least] });
export const atMost = (of: Num, most: Num): Expr => ({ n: "min", of: [of, most] });
/** Модификатор характеристики. */
export const mod = (ability: Ability, who?: Role): Expr => ({ n: "mod", ability, ...(who ? { who } : {}) });
/** Модификатор базовой характеристики заклинателя. */
export const castMod: Expr = { n: "castMod" };
/** Модификатор, которым бьют этим ударом. */
export const blowMod: Expr = { n: "blowMod" };
/** Бонус мастерства. */
export const prof: Expr = { n: "prof" };
/** Уровень в классе, без класса — уровень персонажа. */
export const level = (cls?: Class | Subclass): Expr => ({ n: "level", ...(cls ? { cls } : {}) });
/** Круг потраченной ячейки. */
export const slot: Expr = { n: "slot" };
/** Число по уровню: byLevel(bard, { 3: d(1, 6), 5: d(1, 8) }). Без класса — по уровню персонажа. */
export function byLevel(steps: Readonly<Record<number, Num>>): Expr;
export function byLevel(cls: Class | Subclass, steps: Readonly<Record<number, Num>>): Expr;
export function byLevel(a: Class | Subclass | Readonly<Record<number, Num>>, b?: Readonly<Record<number, Num>>): Expr {
  return b ? { n: "byLevel", cls: a as Class | Subclass, steps: b } : { n: "byLevel", steps: a as Readonly<Record<number, Num>> };
}
/** Кость заговора: 1, с 5 уровня 2, с 11 уровня 3. */
export const cantrip = (sides: number): Expr => byLevel({ 1: d(1, sides), 5: d(2, sides), 11: d(3, sides) });
/** Прибавка за ячейку выше: above(3, d(1, 6)) — ещё 1к6 за каждый круг выше третьего. per — за каждые столько кругов. */
export const above = (base: number, add: Num, per = 1): Expr => ({ n: "above", base, per, add });
/** Число, известное в момент исполнения: of("dealt"), of("hp", target). power — число, с которым повесили эффект; weaponDamage — весь урон своего удара, spentDie — кость запаса, из которого заплатили за эту часть; её помнят повешенный частью эффект и повторённый удар. */
export const of = (what: Known, who?: Role): Expr => ({ n: "of", what, ...(who ? { who } : {}) });
/** Число с именем: другое умение может его улучшить через tune. */
export type Named = Extract<Expr, { n: "named" }>;
export const named = (id: string, name: string, value: Num): Named => ({ n: "named", id, name, value });

/** Сколько таких существ рядом: countOf(30, me, ally, sees(me, target)). Проверяемый — target. */
export const countOf = (feet: Num, ofWhom: Role, who: import("./things.js").Who, ...conds: import("./needs.js").Cond[]): Expr => ({ n: "countOf", feet, of: ofWhom, who, ...(conds.length ? { if: conds } : {}) });
/** Число называет ГМ: сложность замка, проверки по месту. */
export const byGm: Expr = { n: "gm" };
/** Сложность спасброска. */
export const spellDc: Expr = { n: "spellDc" };
/** 8 + бонус мастерства + модификатор. */
export const dc = (ability: Ability): Expr => sum(8, prof, mod(ability));
export type Unit = Thing<"unit">;
export const poolLeft = (pool: import("./time.js").Pool): Expr => ({ n: "poolLeft", pool });
export const dealtThisTurn = (by: Role, to: Role): Expr => ({ n: "dealtThisTurn", by, to });
export const dealt = (type: import("./things.js").DamageType): Expr => ({ n: "dealtType", type });
