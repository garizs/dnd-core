import { type Check, type Edge, type Stat, type Step } from "../skills/kit/index.js";
import { type Decoy, type Frame, type Roll, type Signal } from "./frame.js";
import { type Run } from "./runtime.js";
import { type Id } from "./world.js";
export declare const roll: (kind: Check["check"], stat: Stat, by: Id, dc: number, extra?: Partial<Roll>) => Roll;
export declare function edges(f: Frame, e: Signal, c: Roll, extra?: readonly Edge[], bare?: boolean): void;
/** PHB 196. Что закрывает цель на глазах у стреляющего: 2 или 5. Само КД цели при этом не называется. */
export declare function shelter(f: Frame, spec: Check): 2 | 5 | undefined;
export declare function specialSave(f: Frame, stat: Stat, id: Id, dc: number): Roll;
export declare function check(f: Frame, spec: Check, decoy?: Decoy): Roll;
/** Тот же бросок атаки по другой цели: её КД и её укрытие. */
export declare function strikeAside(r: Run, e: Signal, id: Id): void;
export declare function bendRoll(f: Frame, d: Extract<Step, {
    do: "roll";
}>): void;
