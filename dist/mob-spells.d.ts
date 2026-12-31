import type { Mechanic, SpellFacts } from "./mechanic.js";
export interface Caster {
    level?: number;
    dc?: number;
    attack?: number;
    mod?: number;
}
export type SpellAct = Mechanic & {
    spell: SpellFacts & {
        en: string;
    };
};
export declare const spells: Readonly<Record<string, SpellAct>>;
export declare const spellAct: (id: string) => SpellAct | undefined;
export declare function spellModifier(id: string, kind: "damage" | "heal"): boolean;
export declare function creatureSpell(act: SpellAct, by: Caster, limit?: {
    perDay: number;
} | "will"): Mechanic;
