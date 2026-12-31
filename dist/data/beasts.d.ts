import type { Ability } from "../mechanic.js";
export interface BeastAttack {
    name: string;
    id: string;
    reach: number;
    bonus?: number;
    ranged?: boolean;
    damage: {
        dice: string;
        type: string;
    }[];
    dc?: {
        ability: Ability;
        value: number;
        prone?: boolean;
    };
    multi?: {
        name: string;
        n: number;
    }[];
}
export interface Beast {
    /** Страница печатной записи. У ручных чисел мастера её нет. */ page?: number;
    id: string;
    name: string;
    elemental?: boolean;
    cr: number;
    ac: number;
    hp: number;
    hd: string;
    pack?: boolean;
    profs: Record<string, number>;
    speeds: Record<string, number>;
    scores: Record<"str" | "dex" | "con", number>;
    resists: string[];
    immune: string[];
    vulnerable: string[];
    senses: Record<string, number>;
    attacks: BeastAttack[];
}
export declare const beasts: Beast[];
