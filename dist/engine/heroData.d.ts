import type { WeaponData } from "../catalog.js";
import type { Advancement } from "../progression.js";
import type { Heritage } from "./heroBuild.js";
export declare const classes: Record<string, Advancement["classes"][string] & {
    saves: string[];
    profs: string[];
    multiProfs: string[];
    die: number;
    ability?: string;
}>;
export declare const subclasses: Record<string, Advancement["subclasses"][string] & {
    cls: string;
    ability?: string;
}>;
export declare const features: Record<string, Advancement["features"][string]>;
export declare const races: Record<string, Heritage>;
export declare const subraces: Record<string, Heritage>;
export declare const traits: Record<string, Heritage>;
export declare const feats: Record<string, Heritage>;
export declare const backgrounds: Record<string, Heritage>;
export declare const weaponData: Record<string, WeaponData & {
    weight: number;
}>;
export declare const spellLists: Record<string, readonly string[]>;
