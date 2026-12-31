import { type Book } from "./book.js";
import { type GearInput } from "./gear.js";
import { partUses } from "../skills/heroes/grants.js";
export { heroHitDice } from "./heroDice.js";
import type { Omen } from "../data/portent.js";
import { type Actor, type Active, type Point, type Scores } from "./world.js";
interface SpellNumber {
    check?: number;
    boosts?: {
        level: number;
        list: {
            id: string;
            on: string;
            plus?: number;
            type?: string;
            once?: true;
        }[];
    }[];
    mod?: number;
    save?: {
        dc: number;
    } | null;
    healing?: {
        level: number;
        plus: number;
        self?: number;
        highest?: true;
    }[];
    id: string;
    level: number;
    classId: string;
    ability?: string;
    dc?: number;
    attack?: number | null;
    ritual?: boolean;
    ritualOnly?: boolean;
    resourceId?: string | null;
    fixedSlot?: number | null;
    card?: string;
}
interface Strike {
    id: string;
    toHit: number;
    damage: string;
    damageType?: string;
    ability?: string;
    name?: string;
    range?: {
        normal: number;
        long?: number;
    };
    reach?: number;
    base?: string;
    marks?: string[];
    magical?: boolean;
    offHand?: boolean;
    twoHanded?: boolean;
    unarmed?: boolean;
    spell?: boolean;
    during?: string;
    card?: string;
}
interface Supply {
    portents?: Omen[];
    foretold?: true;
    id: string;
    used: number;
    max: number;
    reset: "short" | "long";
    copy?: string;
    unlimited?: boolean;
}
export interface HeroNumbers {
    name: string;
    characterId: string;
    level: number;
    size?: string;
    speed: number;
    travel?: {
        walk: number;
        speeds?: Scores;
    };
    ac: number;
    bare?: number;
    initiative: number;
    hp: {
        current: number;
        max: number;
        temp: number;
    };
    deathSaves?: {
        ok: number;
        fail: number;
        stable?: boolean;
    };
    slots: {
        max: number[];
        used: number[];
    };
    pact: {
        level: number;
        max: number;
        used: number;
    } | null;
    spells: SpellNumber[];
    concentration: {
        id: string;
        slot: number;
    } | null;
    checks: Scores;
    skills: Scores;
    saves: Scores;
    deathSave?: number;
    mods?: Scores;
    trained?: string[];
    darkvision?: number;
    attacksPerAction?: number;
    resources: Supply[];
    attacks: Strike[];
    abilities: {
        id: string;
        key?: string;
        cost?: unknown;
        made?: {
            level: number;
        };
        wild?: {
            level: number;
        };
        channel?: number;
    }[];
    inventory?: GearInput[];
}
export interface HeroContext {
    character?: unknown;
    position?: Point;
    side?: string;
    player?: string;
}
export declare function canJoin(p: Pick<HeroNumbers, "level" | "spells" | "slots" | "pact">): boolean;
export { partUses };
export declare function heroActor(book: Book, id: string, p: HeroNumbers, context?: HeroContext): Actor;
/** Не меняет снимок. Одинаковые экземпляры сверяются по uid, а не названию или положению в списке. */
export declare function heroAfter<P extends HeroNumbers>(p: P, a: Actor, active: readonly Active[]): P;
