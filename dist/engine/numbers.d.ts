import { type Class, type Num, type Subclass } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import type { Run } from "./runtime.js";
import { type Actor, type Id } from "./world.js";
import type { PlanDie } from "../mechanic.js";
export declare const threshold: <T>(table: Readonly<Record<number, T>>, n: number) => T | undefined;
export declare function levels(unit: Actor, cls?: Class | Subclass): number;
export declare const sizeIndex: (id: string) => number;
export declare const total: (ns: readonly number[]) => number;
export interface Dice {
    mean?: true;
    groups?: import("./reroll.js").Group[];
    purpose: "attack" | "check" | "save" | "damage" | "heal" | "other";
    who?: Id;
    title?: string;
    type?: string;
    faces?: number[];
    crit?: boolean;
    max?: boolean;
    fixedOnly?: boolean;
    /** Для мгновенного общего урона ключ относится к броску, а не к пострадавшему. */
    key?: string;
    index?: number;
}
/** Только слагаемые исходного броска. Нелинейные выражения по-прежнему
 * вычисляет amount. Одну и ту же грань вводить второй раз не нужно. */
export declare function rollTerm(f: Frame, n: Num, dice: PlanDie[], source: string, sign?: number): number;
export declare function amount(f: Frame, n: Num, dice?: Dice): number;
export declare const modifier: (f: Frame, who: Id, id: string) => number;
/** Пассивная Внимательность наблюдателя. У фигуры без числа Мудрости берём обычные десять. */
export declare function watchful(r: Run, id: Id): number;
