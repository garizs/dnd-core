import { type Actor, type Active, type Clock, type Id, type State } from "./world.js";
interface ChangeOf<K extends string, V> {
    kind: K;
    id: Id;
    before: V;
    after: V;
}
declare const groups: {
    readonly hp: readonly ["hp", "temp", "dead", "stable", "success", "failed", "diedAt"];
    readonly stock: readonly ["stock", "pact", "slots", "slotMax", "createdSlots", "diceLeft", "focus"];
    readonly position: readonly ["position", "plane", "hiddenFrom"];
    readonly turn: readonly ["turn", "orders", "lastSpells"];
    readonly items: readonly ["items"];
};
type Group = keyof typeof groups;
type Fields = {
    [K in Group]: ChangeOf<K, Partial<Pick<Actor, typeof groups[K][number]>>>;
}[Group];
export type Change = Fields | ChangeOf<"actor", Actor | null> | ChangeOf<"form", Partial<Actor>> | (ChangeOf<"effect" | "place", Active | null> & {
    index: number;
}) | ChangeOf<"clock", Clock> | ChangeOf<"ground", State["ground"] | null>;
export declare const clone: <T>(v: T) => T;
/** Сравниваем только два снимка. События, открытые вопросы и промежуточные результаты в журнал отмены не попадают. */
export declare function changes(before: State, after: State): Change[];
export declare function applyChanges(base: State, diff: readonly Change[], undo?: boolean): State;
export {};
