import type { Frame } from "./frame.js";
import type { Step } from "../skills/kit/index.js";
type Harm = Extract<Step, {
    do: "harm";
}>;
/** Отдельный набор костей одного вида в сумме. При общем броске
 * результат берут из того же набора и на следующей цели. */
export interface Group {
    sides: number;
    first: number;
    count: number;
    weapon: boolean;
    key?: string;
}
export declare function canReroll(f: Frame, d: Harm): boolean;
export declare function reroll(f: Frame, d: Harm): void;
export {};
