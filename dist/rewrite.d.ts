import type { Amount, Check, Dice, Effect, Hazard, Imposed, Mechanic, Outcome, Placed, Upcast } from "./mechanic.js";
/** Ветка выбирается после подстановки ячейки и сложности, до разбора урона и прочих последствий. */
export declare function outcomeFor({ outcome, alt }: Pick<Mechanic, "outcome" | "alt">, chosen?: Readonly<Record<string, string>>): Outcome;
/** Действие с проверкой и сроком выбранного варианта: «Внимательный взгляд» ищет Внимательностью или Анализом. */
export declare function chosenWay(act: Mechanic, chosen: Readonly<Record<string, string>>): Mechanic;
/** Заменить каждое последствие, в том числе внутри вложенных проверок. */
export declare const mapOutcome: (outcome: Outcome, change: (e: Effect) => Effect[]) => Outcome;
/** Заменить проверки исхода и всего, что он накладывает. change — остальные числа последствия. */
export declare function mapChecks(outcome: Outcome, check: (c: Check) => Check, change?: (e: Effect) => Effect): Outcome;
export declare function mapImposed(effect: Imposed, check: (c: Check) => Check, change?: (e: Effect) => Effect): Imposed;
/** Заменить опасности места и приказы предмету. */
export declare function mapPlaced(what: Placed, change: (h: Hazard) => Hazard, order: (m: Mechanic) => Mechanic): Placed;
/** Число, которое зависело от участника, когда value уже известно: «1к8 + модификатор». */
export declare function valued(a: Extract<Amount, {
    of: unknown;
}>, value: number): Dice;
type Struck = Effect & {
    kind: "damage";
};
/** XGE RU, с. 159. Кость меняется после прибавки за уровень. Временные хиты не восполняют потерянные. */
export declare function woundDice(e: Struck, hp?: {
    current: number;
    max: number;
}): Struck;
/** Мастер может наложить эффект вручную. Внутри растут и кости урона в начале хода. */
export declare function effectAt(known: {
    effect: Imposed;
    level: number;
    upcast?: Upcast;
}, slot?: number): Imposed;
/** Запись с учётом ячейки выше и уровня героя: кости, число целей, срок, в том числе внутри place, orders и pool. */
export declare function raise(m: Mechanic, power: number, level: number): Mechanic;
export {};
