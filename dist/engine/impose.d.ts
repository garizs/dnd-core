import { type Choice, type Cond, type Effect, type Part, type Spell, type Step } from "../skills/kit/index.js";
import type { Picked } from "./world.js";
type Apply = Extract<Step, {
    do: "apply";
}> & {
    what: Effect;
};
export declare function bindings(steps: readonly Step[], matches?: (conditions: readonly Cond[]) => boolean): Apply[];
declare function repeated(what: Effect): {
    ability: string;
    edge: "end" | "start" | undefined;
    hurt: boolean;
} | undefined;
export interface Imposition {
    spell: Spell;
    part: Part;
    steps: Apply[];
    main: Apply;
    select?: Choice;
    slot: boolean;
    needsSlot: boolean;
    retry?: ReturnType<typeof repeated>;
    sourceTurn: boolean;
}
export declare function impositions(spell: Spell): Imposition[];
/** У старой кампании ключ выбора мог быть родом варианта (например, характеристика). */
export declare function impose(spell: Spell, choices: Picked, slot?: number): {
    spec: Imposition;
    picks: Picked;
} | undefined;
export {};
