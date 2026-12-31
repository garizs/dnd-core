import type { Catalog, Spell } from "./catalog.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";
/** Subclass spells of one class entry, with the swaps the player has made. */
export declare function classSpellsWithOrigin(c: Character, entry: ClassEntry, cat: Catalog): {
    spell: string;
    level: number;
    feature?: string;
}[];
export declare function originExchange(c: Character, before: Character, cat: Catalog): {
    rows: {
        key: string;
        row: {
            spell: string;
            level: number;
            feature?: string;
        };
        level: number;
        spell: string;
    }[];
    changed: {
        key: string;
        row: {
            spell: string;
            level: number;
            feature?: string;
        };
        level: number;
        spell: string;
    }[];
    options: (key: string) => Spell[];
    problem: string | null;
    feature: import("./catalog.js").Feature;
} | undefined;
export declare function exchangeOriginSpell(c: Character, before: Character, key: string, id: string | undefined, cat: Catalog): boolean;
