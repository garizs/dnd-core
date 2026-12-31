import { type Run } from "./runtime.js";
import { type Id, type State } from "./world.js";
export type InitiativeRoll = {
    total: number;
    bonus?: number;
    faces?: number[];
    mode?: "normal" | "advantage" | "disadvantage";
};
export declare function initiativePlan(r: Run, who: Id): {
    bonus: number;
    mode: "advantage" | "disadvantage" | "normal";
    why?: string[] | undefined;
};
export declare function turnOf(state: State, id: Id): "own" | "afterMe" | "none";
/** Очередь, где каждый спутник стоит по своей записи. Остальные мест не меняют. */
export declare function besideMasters(state: State, order: readonly Id[]): Id[];
/** Для ручной очереди без бросков мастер уже задал порядок. Значение без
 * известной кости не даёт повода перебросить натуральную единицу. */
export declare function openInitiative(r: Run, start: Id, rolls?: Record<Id, InitiativeRoll>): Id;
export declare function enroll(r: Run, rolls: Record<Id, InitiativeRoll>, scores?: Record<Id, number>): void;
/** PHB 264. Призванные бросают один раз на всю группу и ходят своим ходом. */
export declare function joinInitiative(r: Run, ids: Id[]): void;
