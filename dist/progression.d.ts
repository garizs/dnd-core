import type { Catalog, Feature, CharClass, Ability } from "./catalog.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";
export declare const heroLevelLimit = 12;
export declare const heroSpellLimit = 6;
export declare const totalLevel: (c: {
    classes: readonly Pick<ClassEntry, "level">[];
}) => number;
export interface ActiveFeature {
    feature: Feature;
    classId: string;
}
/** choices key holding the optional class features (Tasha's) enabled for a class */
export declare const optionalKey: (classId: string) => string;
/** Рост не зависит от названий или описаний. Серверу достаточно числовой части того же каталога. */
type Step = {
    level: number;
    features: string[];
};
type Learned = Pick<Feature, "id" | "class" | "level" | "optional"> & Partial<Pick<Feature, "parent" | "choice" | "invocations">> & {
    effects?: (import("./effects.js").Effect | null)[];
};
export interface Advancement<F extends Learned = Learned> {
    classes: Record<string, {
        levels: Step[];
    }>;
    subclasses: Record<string, {
        levels: Step[];
    }>;
    features: Record<string, F>;
}
export declare function classFeatures<F extends Learned>(c: Pick<Character, "classes" | "choices">, cat: Advancement<F>): {
    features: {
        feature: F;
        classId: string;
    }[];
    addFeature: (id: string, classId: string) => void;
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
export declare function hitPointGains(c: Pick<Character, "classes" | "hpMethod" | "hitDiceUsed">, cat: {
    classes: Record<string, {
        name: string;
        hitDie: number;
    }>;
}, constitutionModifier: number): {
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
export {};
