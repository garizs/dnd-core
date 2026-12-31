import { type DamagePart } from "./combat.js";
import { type DiceExpr, type Face, type RollMode } from "./dice.js";
import type { DamageType, Dice, PlanDie, RollInput, RollKind, RollPart, RollPlan, RollResult } from "./mechanic.js";
type Range = [number, number];
/** Прибавка числом либо по слагаемым, тогда каждое видно в разборе. */
export type Bonus = number | readonly RollPart[];
export interface D20Request {
    kind: Exclude<RollKind, "damage">;
    label: string;
    bonus?: Bonus;
    /** Режим, который выбрал сам игрок. Гасится помехой и преимуществом правил. */
    mode?: RollMode;
    advantage?: boolean;
    disadvantage?: boolean;
    /** Кости с источником: «Благословение», «Порча», вдохновение. */
    dice?: readonly PlanDie[];
    /** «Надёжный талант» (PHB RU, с. 96): грань меньше min считается за min. */
    min?: number;
    /** «Везучий» (PHB RU, с. 28): эти грани к20 перебрасываются один раз. */
    reroll?: readonly number[];
    /** «Эльфийская точность» (XGE RU, с. 75): при преимуществе меньшая к20 перебрасывается один раз. */
    thrice?: boolean;
    critFrom?: number;
}
export declare function planD20(r: D20Request): RollPlan;
export interface DamageRequest {
    /** Урон после удара: крит его не удваивает. */ apart?: true;
    label: string;
    type?: DamageType;
    dice: DiceExpr | Dice;
    /** Слагаемые прибавки, если их нужно показать. Иначе берётся прибавка из dice. */
    bonus?: Bonus;
    /** Кости, которые появляются только при крите и не удваиваются. */
    critical?: DiceExpr;
    /** «Сражение большим оружием» (PHB RU, с. 72): [1, 2]. */
    reroll?: readonly number[];
    min?: number;
    source?: string;
    by?: string;
}
/** Dice модели в выражение костей. Прибавка может быть и без костей: 0к1 + 5. */
export declare function diceExpr(dice: DiceExpr | Dice, critical?: boolean, extra?: DiceExpr): DiceExpr;
/** Каждый тип урона — своя часть. Крит удваивает все кости, прибавки остаются (PHB RU, с. 196). */
export declare function planDamage(label: string, parts: readonly DamageRequest[], crit?: boolean): RollPlan;
/** PHB RU, с. 173. Преимущество и помеха уже могли погасить друг друга.
 * Эту причину знает только стол, в план игрока она не входит. */
export declare function preparedD20(r: D20Request): {
    plan: RollPlan;
    opposed?: true | undefined;
};
/** TCE RU, с. 45. Учитываем все ответы вместе, без изменения плана вручную. */
export declare function withEdges(plan: RollPlan, edges: readonly string[], opposed?: boolean): RollPlan;
/** Игрок сменил режим броска: меняется только число к20 и отметка в журнале. */
export declare function withMode(plan: RollPlan, mode: RollMode, manual?: boolean): RollPlan;
/** Грани, которые остались на костях: после переброса и не ниже наименьшей. По одной на каждую кость плана. */
export declare const keptFaces: (plan: RollPlan, faces: readonly number[]) => number[];
/** Какую кость взять следующей. again — это переброс уже выпавшей грани. Пусто, если кости кончились. */
export declare const nextDie: (plan: RollPlan, faces?: readonly number[]) => {
    die: PlanDie;
    group: number;
    again: boolean;
} | undefined;
/** Грани плана от источника случайности: сервера, листа или теста. */
export declare function rollFaces(plan: RollPlan, face: Face): number[];
/** Какие грани к20 игрок обязан назвать, если считает сам: 1 и всё, что даёт крит. */
export declare const markedFaces: (plan: RollPlan) => number[];
/** Что вообще может выпасть: по частям и всего. natural сужает к20 до названной грани, 0 — «ни то ни другое».
 *  1к6 + 3 даёт 4–9, атака +6 даёт 7–26, она же с «Благословением» 8–30. */
export declare function rollBounds(plan: RollPlan, natural?: number): {
    groups: Range[];
    total: Range;
};
export type RollRefusal = 
/** Не хватает костей: next говорит, какой. */
{
    ok: false;
    error: "count";
    next?: ReturnType<typeof nextDie>;
}
/** Такой грани на кости нет или граней больше, чем костей. */
 | {
    ok: false;
    error: "face";
    at: number;
}
/** Число вне границ этой части. */
 | {
    ok: false;
    error: "range";
    group: number;
    min: number;
    max: number;
}
/** «Отметьте грань»: без неё не узнать 1 и крит. */
 | {
    ok: false;
    error: "natural";
    faces: number[];
};
export type RollAnswer = {
    ok: true;
    result: RollResult;
} | RollRefusal;
/** Один расчёт на три способа ввода. Отказ ничего не тратит: приложение получает причину и границы. */
export declare function resolveRoll(plan: RollPlan, input: RollInput): RollAnswer;
/** Кость, которую игрок решил потратить после броска: «Указание», вдохновение барда. Остальные грани не меняются. */
export declare function withDie(plan: RollPlan, faces: readonly number[], die: PlanDie, face: number): {
    plan: RollPlan;
    faces: number[];
};
/** Попадание и крит. Если игрок ответил «ни 1, ни 20», грань неизвестна, но и не важна. */
export declare const attackRollOutcome: (plan: RollPlan, result: RollResult, ac: number, criticalOnHit?: boolean) => {
    hit: boolean;
    critical: boolean;
};
/** Какая доля исходов удачна: атака попала в КД need, у остальных итог не меньше need. Точно, со всеми костями
 *  и перебросами, поэтому совпадает с тем, что будет брошено. У плана урона нет ни КД, ни сложности. */
export declare function planChance(plan: RollPlan, need: number): number;
/** Части урона для общей защиты по типам. Меньше нуля урон не бывает (SRD 5.1, Damage Rolls). */
export declare const damageParts: (plan: RollPlan, result: RollResult) => DamagePart[];
export {};
