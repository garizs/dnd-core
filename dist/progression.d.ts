import type { Catalog, Feature, CharClass, Ability } from "./catalog.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";
export declare const totalLevel: (c: {
    classes: readonly Pick<ClassEntry, "level">[];
}) => number;
export interface ActiveFeature {
    feature: Feature;
    classId: string;
}
/** choices key holding the optional class features (Tasha's) enabled for a class */
export declare const optionalKey: (classId: string) => string;
export declare function classFeatures(c: Pick<Character, "classes" | "choices">, cat: Pick<Catalog, "classes" | "subclasses" | "features">): {
    features: ActiveFeature[];
    has: (id: string) => boolean;
};
export declare function spellPools(classes: readonly ClassEntry[], cat: Pick<Catalog, "classes" | "subclasses">): {
    slots: number[];
    pact: {
        level: number;
        count: number;
    } | null;
    subCasters: {
        classId: string;
        level: number;
        name: string;
        ability: "cha" | "con" | "dex" | "int" | "str" | "wis";
        list: string;
        slots: number[];
        known: number | null;
        cantrips: number;
    }[];
};
export declare function meetsRequirements(cls: Pick<CharClass, "multiclass">, scores: Record<Ability, {
    value: number;
}>): boolean;
export declare function hasAsi(cls: CharClass, level: number): boolean;
export declare function hpAfterLevel(current: number, previousMax: number, nextMax: number): number;
export declare function nextClasses(c: Pick<Character, "classes" | "hpMethod">, id: string): ClassEntry[];
export declare function hitPointGains(c: Pick<Character, "classes" | "hpMethod" | "hitDiceUsed">, cat: Pick<Catalog, "classes">, constitutionModifier: number): {
    gains: {
        name: string;
        level: number;
        die: number;
        sum: number;
    }[];
    hpMinimum: number;
    hitDice: {
        die: number;
        total: number;
        used: number;
    }[];
};
