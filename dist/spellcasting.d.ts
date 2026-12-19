import type { Combatant as Character } from "./conditions.js";
import type { Sheet } from "./derive.js";
import type { Spell } from "./catalog.js";
import { type Economy } from "./acts.js";
import { type Turn } from "./turn.js";
export interface SpellAccess {
    spell: Spell;
    classId: string;
    prepared: boolean;
    always: boolean;
    prepares?: boolean;
    fixedSlot?: number;
    resourceId?: string;
    ritualOnly?: boolean;
}
export interface SlotSource {
    id: string;
    kind: "spellcasting" | "pact" | "mastery" | "signature";
    level: number;
    left: number;
}
/** Pact Magic and Spellcasting slots are interchangeable (PHB 2014, Multiclassing). */
export declare function spellSlotSources(spell: Spell, c: Character, sheet: Sheet, classId?: string): SlotSource[];
export declare function canRitualCast(l: SpellAccess): boolean;
/** The bonus-action restriction applies to the entire turn, in either casting order.
 * Two action spells with Action Surge are legal; reactions on another turn are unaffected. */
export declare function bonusSpellBlocked(t: Turn, economy: Economy, level: number): string | null;
export declare function spellCastingBlocked(c: Character, sheet: Sheet, l: SpellAccess, ritual?: boolean): string | null;
/** Revalidate against the latest character before spending anything. Returns the blocking reason. */
export declare function castSpell(c: Character, sheet: Sheet, l: SpellAccess, sourceId?: string, ritual?: boolean): string | null;
