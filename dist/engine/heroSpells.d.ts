import type { Spell } from "../catalog.js";
import type { Sheet } from "../derive.js";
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
export declare function canRitualCast(row: SpellAccess): boolean;
/** Право на способ накладывания сохраняется независимо от остатка ячеек и очереди. */
export declare function readySpell(row: SpellAccess): boolean;
export interface ResourceSlot {
    source: "spell" | "pact";
    level: number;
    left: number;
    created?: boolean;
}
export declare function slotChoices(c: {
    slotsUsed: readonly number[];
    pactUsed: number;
}, sheet: Pick<Sheet, "slots" | "pact">, minimum?: number): ResourceSlot[];
