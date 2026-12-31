import { z } from "zod";
import { type Effect } from "../effects.js";
import { type Book } from "./book.js";
import { type Build, type Picked, type Scores } from "./world.js";
export interface Heritage {
    race?: string;
    speed?: number;
    languages?: string[];
    traits?: string[];
    bonuses?: Scores;
    profs?: string[];
    options?: string[];
    bonusChoice?: {
        n: number;
        from: string[];
        bonus: number;
    };
    profChoice?: {
        n: number;
        from: string[];
    };
    replaceBonuses?: boolean;
    removeTraits?: string[];
    effects?: (Effect | null)[];
}
declare const source: z.ZodObject<{
    id: z.ZodString;
    raceId: z.ZodOptional<z.ZodString>;
    subraceId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    backgroundId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    hpMethod: z.ZodDefault<z.ZodEnum<{
        average: "average";
        rolled: "rolled";
    }>>;
    hp: z.ZodDefault<z.ZodObject<{
        maxOverride: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodInt>>, z.ZodTransform<number | null, number | null | undefined>>;
    }, z.core.$strip>>;
    exhaustion: z.ZodDefault<z.ZodInt>;
    base: z.ZodRecord<z.ZodEnum<{
        cha: "cha";
        con: "con";
        dex: "dex";
        int: "int";
        str: "str";
        wis: "wis";
    }> & z.core.$partial, z.ZodInt>;
    skills: z.ZodDefault<z.ZodArray<z.ZodString>>;
    expertise: z.ZodDefault<z.ZodArray<z.ZodString>>;
    extraProfs: z.ZodDefault<z.ZodArray<z.ZodString>>;
    used: z.ZodCatch<z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodNumber>>>;
    profiles: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        warrior: z.ZodOptional<z.ZodObject<{
            terrain: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
        arcana: z.ZodOptional<z.ZodObject<{
            stone: z.ZodOptional<z.ZodString>;
            stoneHeld: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
        powers: z.ZodOptional<z.ZodObject<{
            blade: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
        divine: z.ZodOptional<z.ZodObject<{
            forge: z.ZodOptional<z.ZodString>;
            ground: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
        artificer: z.ZodOptional<z.ZodObject<{
            holders: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            armor: z.ZodOptional<z.ZodString>;
            model: z.ZodOptional<z.ZodString>;
            infusions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                uid: z.ZodString;
                id: z.ZodString;
                linked: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strip>>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>>;
    vitals: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        form: z.ZodOptional<z.ZodObject<{
            merged: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>>;
    deathSaves: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        fail: z.ZodInt;
    }, z.core.$strip>>>;
    inventory: z.ZodDefault<z.ZodArray<z.ZodObject<{
        uid: z.ZodString;
        baseId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>>;
    languages: z.ZodDefault<z.ZodArray<z.ZodString>>;
    raceBonusChoice: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        cha: "cha";
        con: "con";
        dex: "dex";
        int: "int";
        str: "str";
        wis: "wis";
    }>>>;
    classes: z.ZodArray<z.ZodObject<{
        classId: z.ZodString;
        level: z.ZodInt;
        subclassId: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
        hpRolls: z.ZodDefault<z.ZodArray<z.ZodNullable<z.ZodInt>>>;
    }, z.core.$strip>>;
    choices: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
    asi: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"feat">;
        featId: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"asi">;
        abilities: z.ZodRecord<z.ZodEnum<{
            cha: "cha";
            con: "con";
            dex: "dex";
            int: "int";
            str: "str";
            wis: "wis";
        }> & z.core.$partial, z.ZodInt>;
    }, z.core.$strip>], "kind">>>;
    spells: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        classId: z.ZodString;
        prepared: z.ZodBoolean;
        always: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>>;
    hitDiceUsed: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodInt>>;
}, z.core.$strip>;
export type Growth = z.output<typeof source>;
/** Отпечаток build прежнего профиля не является личной копией. */
export declare function readGrowth(character: unknown, id: string, level: number): Growth | undefined;
/** PHB 271. Новое тело приносит свои черты расы, прежние уходят вместе со старым. */
export declare function reborn(build: Build, race: string, branch?: string): {
    build: {
        race: string;
        ancestry: string[];
        selected: string[];
        classes?: Scores;
        classFloor?: Scores;
        subclasses?: string[];
        feats?: string[];
        excluded?: string[];
        learned?: string[];
        spellbook?: string[];
        prepared?: string[];
        choices?: Picked;
    };
    speed: number | undefined;
};
/** PHB 11–15, 163–165. Источники владений и исходные значения до предметов и временных влияний. */
export declare function growth(book: Book, c: Growth): {
    build: Build;
    blade: string | undefined;
    scores: Scores;
    languages: string[];
    trained: string[];
    expertise: string[];
    known: string[];
    speed: number | undefined;
};
export {};
