import type { Catalog, Feature, Spell } from "./catalog.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";
export declare const trainingOf: (id: string) => {
    since?: number;
    learn?: {
        from: string;
        n: number;
    };
} | undefined;
import { type Effect } from "./effects.js";
/** A row with a feature belongs to one option of the subclass: the land of a circle, the kind of a genie. */
export declare function subclassSpells(c: Character, e: ClassEntry, cat: Catalog): {
    spell: string;
    level: number;
    feature?: string;
}[];
export declare function optionalFeature(f: Feature): boolean | undefined;
export declare function featureCount(f: Feature, level: number, catalog: Catalog): number;
export declare function availableAt(parent: Pick<Feature, "id">, option: Pick<Feature, "level">): number;
/** Тот же список, что у класса, с собственным ключом и количеством выборов. */
export declare function taughtFeature(c: Character, key: string, choice: Extract<Effect, {
    k: "featureChoice";
}>, catalog: Catalog): Feature | undefined;
export declare function optionRestriction(c: Character, f: Feature, opt: Feature, level: number, catalog: Catalog, active?: readonly {
    feature: Feature;
}[]): string | undefined;
export declare const divineMagic = "divine-soul-divine-magic";
export declare const affinities: Record<string, string>;
export declare function divineLevel(c: Character): number;
export declare function divineSpell(c: Character, spell: Spell): boolean;
export interface GrantedChoice {
    key: string;
    title: string;
    count: number;
    list?: string;
    min: number;
    max: number;
    specific?: string[];
    arcanum?: boolean;
    book?: boolean;
    ritualOnly?: boolean;
}
export declare function grantedChoices(f: Feature, catalog: Catalog): GrantedChoice[];
export declare function matchesGrant(g: GrantedChoice, spell: Spell, c: Character): boolean;
export declare function pickedGrants(c: Character, g: GrantedChoice, cat: Catalog): string[];
export declare function wizardSpellFeature(c: Character, spell: Spell): "mastery" | "signature" | undefined;
