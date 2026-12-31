import { type Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
export declare function strongest(list: Frame[]): string;
type Repeat = Extract<Step, {
    do: "again";
}>;
export declare function canFollow(f: Frame): boolean;
/** Серия существа. Удар, до которого не дотянуться или который отложили, остаётся за существом до конца хода:
 * между ударами одного действия можно пройти (PHB, с. 190). */
export declare function series(f: Frame, steps: readonly Step[], left: number[]): void;
export declare function again(f: Frame, d: Repeat, wait?: boolean): "done" | "none" | "later";
export {};
