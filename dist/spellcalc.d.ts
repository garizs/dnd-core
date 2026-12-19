import type { CharacterBuild as Character } from "./model.js";
import type { Sheet, Calc } from "./derive.js";
import { calc } from "./derive.js";
import type { Ability, Spell } from "./catalog.js";
import { type DiceExpr } from "./dice.js";
export type EffectKind = "damage" | "heal" | "temp" | "hpmax" | "pool" | "rider";
export interface SpellEffect {
    kind: EffectKind;
    /** one instance (one ray / beam / dart) */
    expr: DiceExpr;
    /** number of instances (rays, beams, darts); 1 for most spells */
    count: number;
    countLabel?: string;
    type: string | null;
    parts: string[];
    note?: string;
}
export interface SpellResult {
    spell: Spell;
    classId: string | null;
    ability: Ability | null;
    slot: number;
    slotOptions: number[];
    attack: Calc | null;
    save: {
        ability: Ability;
        dc: Calc;
        success: "half" | "none" | "other";
    } | null;
    effects: SpellEffect[];
    /** Actor-specific modifiers needing adjudication beyond the base spell. */
    manual?: boolean;
    notes: string[];
}
interface OverrideCtx {
    slot: number;
    charLevel: number;
}
interface Override {
    effects: (x: OverrideCtx) => SpellEffect[];
}
export declare const SPELL_OVERRIDES: Record<string, Override>;
/** Pick the entry with the largest key not above `level` ("2": "3d6", "4": "4d6" -> slot 3 = 3d6). */
export declare function pickByLevel(table: Record<string, string>, level: number): string | null;
export declare function spellSlotOptions(spell: Spell, sheet: Sheet, _classId: string | null): number[];
export declare function computeSpell(spell: Spell, c: Character, sheet: Sheet, opts?: {
    slot?: number;
    classId?: string | null;
}): SpellResult;
/** Total for one effect across all its instances */
export declare function effectTotal(e: SpellEffect): DiceExpr;
export declare function effectAverage(e: SpellEffect): number;
export { calc };
