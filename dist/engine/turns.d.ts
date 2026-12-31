import { type InitiativeRoll } from "./initiative.js";
import { type Renew, type Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Run } from "./runtime.js";
import { type Active, type Actor, type Id, type RestOptions } from "./world.js";
export declare function renew(u: Actor, kinds: Renew[]): void;
export declare function deathResult(face: number, total?: number, passes?: boolean): "double" | "failure" | "revive" | "success";
export declare function saveDeath(r: Run, id: Id): void;
export declare function start(r: Run, id: Id): void;
/** Начало инициативы не зависит от того, сколько применений и сколько отдыха было до боя. */
export declare function startBattle(r: Run, id: Id, existing?: boolean, rolls?: Record<Id, InitiativeRoll>): void;
/** Решение владельца (spec/02-mechanics, «После боя»). Смотрим на
 * первоначальный срок. Последняя минута часового эффекта остаётся. */
export declare function endsWithBattle(a: Active): boolean;
export declare function stopBattle(r: Run, id: Id): void;
export declare function next(r: Run, id: Id): void;
export declare function advanceTime(r: Run, minutes: number): void;
export declare function rest(r: Run, id: Id, kind: "short" | "long" | "dawn", opts?: RestOptions, alreadyElapsed?: boolean): void;
export declare function changeResource(f: Frame, d: Extract<Step, {
    do: "gain" | "lose";
}>): void;
