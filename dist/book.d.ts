import type { Creature, CreatureType, Size } from "./mechanic.js";
/** Удар, как он напечатан: первый бросок урона, досягаемость только у ближнего боя. */
export interface PrintedAttack {
    name: string;
    hit: number;
    damage: string;
    reach?: number;
}
export interface BookCreature {
    id: string; /** Название в книге, английское. */
    name: string;
    page: number;
    size: Size;
    /** Рой книга считает отдельным видом. */ type: CreatureType | "swarm";
    ac: number;
    hp: number;
    speeds: Creature["speeds"] & {
        walk: number;
    };
    initiative: number;
    darkvision: number;
    reach: number;
    cr: string;
    /** Шесть характеристик по порядку блока. */ stats: number[];
    attacks: PrintedAttack[]; /** Блок SRD слово в слово. */
    text: string;
}
/** По порядку книги. */
export declare const bookCreatures: readonly BookCreature[];
