import type { Num, Step } from "../skills/kit/index.js";
import type { Frame } from "./frame.js";
import type { Id } from "./world.js";
export declare function sharePool(steps?: readonly Step[]): Num | undefined;
/** Доли одного запаса, в порядке выбора целей. Верхний предел лечения
 * применяется позднее и не выдаёт прицелу чужие хиты. */
export declare function validShares(total: number, ids: readonly Id[], values?: readonly number[]): boolean;
export type Division = {
    current?: Id;
    fixed?: Readonly<Record<Id, number>>;
};
export declare function divideHealing(total: number, ids: readonly Id[], fixed?: Readonly<Record<Id, number>>): {
    shares: number[];
    left: number;
};
export declare function divisionOf(total: number, ids: readonly Id[], { current, fixed }?: Division): {
    shares: number[];
    left: number;
    index: number;
    id: string | undefined;
    next: string | undefined;
    value: number;
    max: number;
    valid: boolean;
};
export declare function allocate(f: Frame, ids: Id[], pool: Num): readonly number[];
