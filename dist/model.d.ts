import type { Ability } from "./character.js";
import type { itemMechanics } from "./schema.js";
import type { z } from "zod";
type ItemStats = z.infer<typeof itemMechanics> & {
    name?: string;
    weight?: number;
    effect?: string;
    effectDice?: string;
};
export interface ClassEntry {
    classId: string;
    subclassId: string | null;
    level: number;
    /** Rolled hit die results indexed by class level - 1 (the first class's level 1 is always max). Missing = average. */
    hpRolls: (number | null)[];
}
/** An ASI slot is identified as "<classId>:<classLevel>" */
export type AsiChoice = {
    kind: "asi";
    abilities: Partial<Record<Ability, number>>;
} | {
    kind: "feat";
    featId: string;
};
export interface InvItem {
    uid: string;
    /** base equipment (longsword, chain-mail, ...) */
    baseId: string | null;
    /** magic item (weapon-1, ring-of-protection, ...) */
    magicId: string | null;
    /** free-form item the player added */
    custom: {
        name: string;
        desc?: string;
        weight?: number;
    } | null;
    /** Per-copy overrides. The underlying catalogue entry is immutable. */
    stats?: ItemStats;
    qty: number;
    equipped: boolean;
    attuned: boolean;
    /** weapon held in two hands (versatile) */
    twoHanded?: boolean;
    /** off-hand weapon for two-weapon fighting */
    offHand?: boolean;
    notes?: string;
}
export interface KnownSpell {
    id: string;
    /** class whose list/ability it is cast with */
    classId: string;
    prepared: boolean;
    /** always prepared (domain spells etc.) */
    always?: boolean;
}
/** Only the inputs used by the calculator, independent of saves and network profiles. */
export interface CharacterBuild {
    raceId: string;
    subraceId: string | null;
    /** scores before racial bonuses and ASIs */
    base: Record<Ability, number>;
    /** chosen abilities for races with a choice (half-elf: two of them get +1) */
    raceBonusChoice: Ability[];
    classes: ClassEntry[];
    hpMethod: "average" | "rolled";
    asi: Record<string, AsiChoice>;
    /** skill ids the character is proficient in by choice (class / race / background picks) */
    skills: string[];
    /** skill ids or "thieves-tools" with doubled proficiency */
    expertise: string[];
    /** extra proficiency ids (tools, instruments, languages chosen) */
    extraProfs: string[];
    languages: string[];
    /** chosen sub-options: featureId|traitId -> option ids (fighting style, draconic ancestry, invocations, ...) */
    choices: Record<string, string[]>;
    spells: KnownSpell[];
    inventory: InvItem[];
    hp: {
        maxOverride: number | null;
    };
    hitDiceUsed: Record<string, number>;
    used: Record<string, number>;
    exhaustion: number;
    concentration: string | null;
    toggles: Record<string, boolean>;
    turn?: {
        revelation?: {
            form: string;
        };
    };
}
export {};
