/** d(2, 6) — 2к6. */
export const d = (count, sides) => ({ n: "dice", count, sides });
export const sum = (...of) => ({ n: "sum", of });
export const minus = (a, b) => sum(a, times(b, -1));
export const times = (of, by) => ({ n: "times", of, by });
/** Половина с округлением вниз. */
export const half = (of) => ({ n: "half", of });
export const halfUp = (of) => ({ n: "half", of, up: true });
export const atLeast = (of, least) => ({ n: "max", of: [of, least] });
export const atMost = (of, most) => ({ n: "min", of: [of, most] });
/** Модификатор характеристики. */
export const mod = (ability, who) => ({ n: "mod", ability, ...(who ? { who } : {}) });
/** Модификатор базовой характеристики заклинателя. */
export const castMod = { n: "castMod" };
/** Модификатор, которым бьют этим ударом. */
export const blowMod = { n: "blowMod" };
/** Бонус мастерства. */
export const prof = { n: "prof" };
/** Уровень в классе, без класса — уровень персонажа. */
export const level = (cls) => ({ n: "level", ...(cls ? { cls } : {}) });
/** Круг потраченной ячейки. */
export const slot = { n: "slot" };
export function byLevel(a, b) {
    return b ? { n: "byLevel", cls: a, steps: b } : { n: "byLevel", steps: a };
}
/** Кость заговора: 1, с 5 уровня 2, с 11 уровня 3. */
export const cantrip = (sides) => byLevel({ 1: d(1, sides), 5: d(2, sides), 11: d(3, sides) });
/** Прибавка за ячейку выше: above(3, d(1, 6)) — ещё 1к6 за каждый круг выше третьего. per — за каждые столько кругов. */
export const above = (base, add, per = 1) => ({ n: "above", base, per, add });
/** Число, известное в момент исполнения: of("dealt"), of("hp", target). power — число, с которым повесили эффект; weaponDamage — весь урон своего удара, spentDie — кость запаса, из которого заплатили за эту часть; её помнят повешенный частью эффект и повторённый удар. */
export const of = (what, who) => ({ n: "of", what, ...(who ? { who } : {}) });
export const named = (id, name, value) => ({ n: "named", id, name, value });
/** Сколько таких существ рядом: countOf(30, me, ally, sees(me, target)). Проверяемый — target. */
export const countOf = (feet, ofWhom, who, ...conds) => ({ n: "countOf", feet, of: ofWhom, who, ...(conds.length ? { if: conds } : {}) });
/** Число называет ГМ: сложность замка, проверки по месту. */
export const byGm = { n: "gm" };
/** Сложность спасброска. */
export const spellDc = { n: "spellDc" };
/** 8 + бонус мастерства + модификатор. */
export const dc = (ability) => sum(8, prof, mod(ability));
export const poolLeft = (pool) => ({ n: "poolLeft", pool });
export const dealtThisTurn = (by, to) => ({ n: "dealtThisTurn", by, to });
export const dealt = (type) => ({ n: "dealtType", type });
