import type { Cond, Effect, Lasts, Step, Thing } from "../skills/kit/index.js";
import { type Frame, type Signal } from "./frame.js";
import { type Active, type Actor, type Binding, type Expiry, type Id, type Point, type State } from "./world.js";
import { Run } from "./runtime.js";
export declare function span(f: Frame, t: Lasts, options?: (readonly Cond[])[], links?: {
    focus?: boolean;
    spell?: boolean;
}): Expiry[];
export declare function bind(f: Frame, what: Thing, bearer: Id, t?: Lasts, step?: object): Binding;
export declare function isImmune(r: Run, id: Id, def: Effect, e?: Signal): boolean;
export declare function attach(f: Frame, a: Active): boolean;
/** named: в чьих глазах названы роли шага. «На себя, источник — цель» говорит о прежней цели, а не о новом носителе. */
export declare function applyEffect(f: Frame, d: Extract<Step, {
    do: "apply";
}>, named?: Frame): void;
export declare function place(outer: Frame, d: Extract<Step, {
    do: "place";
}>, cells?: Point[], burns?: string): void;
/** PHB 229. Вернувшийся встаёт туда же, а если место заняли — на ближайшее свободное. */
export declare function comeBack(r: Run, u: Actor): void;
/** full — срок вышел сам, а не прерван. */
export declare function remove(r: Run, a: Active, full?: boolean): void;
/** Ключ концентрации общий для всех целей, отдельного эффекта у источника может не быть. */
export declare function focusOf(state: State, id: Id): Active | undefined;
export declare function dropFocus(r: Run, who: Id): void;
export declare function expireAction(r: Run, cast: Id): void;
export declare function expireEdge(r: Run, edge: "start" | "end", id: Id): void;
export declare function elapse(r: Run, rounds: number): void;
export declare function onSignal(r: Run, e: Signal): void;
export declare function sustain(r: Run): void;
export declare function finish(f: Frame, d: Extract<Step, {
    do: "end";
}>): void;
export declare function forgetActor(r: Run, id: Id): void;
/** Окончательное удаление. Временно ушедшие герои остаются носителями до истечения срока. */
export declare function detachSource(state: State, id: Id, book?: import("./book.js").Book, actorId?: (serial: string) => Id): State;
