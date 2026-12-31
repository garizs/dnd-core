import type { Ability, Armor, Creature, CreatureType, Item, Kind, Size, Skill, Weapon } from "./things.js";
import type { Form, Part } from "./part.js";
import type { MobSkill, Source } from "./skill.js";
import type { Mod, Way } from "./effect.js";
import type { Num } from "./numbers.js";
import type { Pool } from "./time.js";
export interface MobStats {
    readonly type: CreatureType;
    readonly size: Size;
    readonly kinds?: readonly Kind[];
    readonly ac: number;
    readonly hp: number;
    readonly hitDice: Num;
    readonly scores: readonly (readonly [Ability, number])[];
    readonly saves: readonly (readonly [Ability, number])[];
    readonly skills: readonly (readonly [Skill, number])[];
    readonly speeds: Partial<Record<Way, number>>;
    readonly senses: Partial<Record<"darkvision" | "blindsight" | "truesight" | "tremorsense", number>>;
    readonly passive: number;
    readonly cr: number;
    readonly mastery: number;
    readonly languages?: string;
    readonly inorganic?: boolean;
    readonly onZero?: "dies" | "falls" | "waitTurn";
}
export interface MobMagic {
    readonly ability: Ability;
    readonly dc?: number;
    readonly hit?: number;
    readonly level?: number;
    readonly slots?: readonly Pool[];
    readonly parts: readonly Part[];
}
export interface MobForm extends Form {
    readonly minSize?: Size;
    readonly legendary?: false;
    readonly classFeatures?: false;
    readonly actions: readonly MobSkill[];
    readonly multiattack?: readonly Part[];
    readonly speeds?: MobStats["speeds"];
    readonly senses?: MobStats["senses"];
    readonly keepFeatures?: readonly MobSkill[];
    readonly gear?: "mergeOrWear" | "keep" | "resizeWeapon" | "worn";
    readonly keepsSenses?: true;
    readonly ifAvailable?: readonly MobSkill[];
    readonly lair?: false;
}
export interface MobGear {
    readonly item: Weapon | Item | Armor;
    readonly use?: MobSkill;
    readonly hands: 1 | 2;
    readonly count?: number;
}
export interface MobCard {
    /** Первый комплект уже в руках, остальные можно сменить. */
    readonly loadouts?: readonly (readonly MobGear[])[];
    readonly creature: Creature;
    readonly source: Source;
    readonly stats: MobStats;
    readonly traits: readonly MobSkill[];
    readonly actions: readonly MobSkill[];
    readonly reactions: readonly MobSkill[];
    readonly guards: readonly Mod[];
    readonly multiattack?: readonly Part[];
    readonly legendary?: {
        readonly max: number;
        readonly parts: readonly Part[];
    };
    readonly legendaryResistance?: {
        readonly max: number;
        readonly skill: MobSkill;
    };
    readonly spells?: readonly MobMagic[];
    readonly forms?: readonly MobForm[];
    readonly changeForm?: readonly Part[];
}
