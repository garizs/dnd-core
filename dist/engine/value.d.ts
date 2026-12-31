import { type Stat, type Way } from "../skills/kit/index.js";
import { type Signal } from "./frame.js";
import type { PlanDie } from "../mechanic.js";
import { Run } from "./runtime.js";
import { type Actor, type Id, type World } from "./world.js";
export interface Term {
    item?: Id;
    delta?: number;
    halfProf?: true;
    name: string;
    op: "base" | "add" | "min" | "max" | "times" | "set";
    n: number;
}
export interface Value {
    value: number | null;
    terms: Term[];
}
export declare const statSpeed: (way: Way) => Stat;
export declare class Unknown {
}
/** Чтение листа вне броска. Не подменяет неизвестные цели нулём и не отвечает
 * за игрока. У случайной прибавки видна только постоянная часть. */
export declare class FixedRead extends Run {
    constructor(world: World);
}
export declare function armorSlows(r: Run, u: Actor, e?: Signal): boolean;
/** PHB 190–192. Запас передвижения за ход: действующая скорость, а с Рывком ещё столько же.
 * PHB 182. Без своей скорости лазают и плавают за счёт ходьбы, фут стоит на фут дороже. */
export declare function allowance(r: Run, id: Id, way?: Way, e?: Signal): {
    feet: number;
    extra: number;
};
export declare const hpAdjustment: (r: Run, id: Id) => number;
export declare function rollBonus(r: Run, what: Stat, id: Id, e?: Signal): {
    bonus: number;
    dice: PlanDie[];
};
export declare const numeric: (r: Run, what: Stat, id: Id, e?: Signal) => number;
/** Единый расчёт для броска, прицела, карточки героя и мастера. Неизвестны даже слагаемые закрытой величины. */
export declare function value(world: World, what: Stat, id: Id, context?: Signal, options?: {
    fixedOnly: boolean;
}): Value;
