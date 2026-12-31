import { z } from "zod";
import { type ExtraDamage, type WeaponStats } from "./items.js";
export declare const itemDice: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
export declare const extraDamage: z.ZodArray<z.ZodObject<{
    dice: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    type: z.ZodEnum<{
        acid: "acid";
        bludgeoning: "bludgeoning";
        cold: "cold";
        fire: "fire";
        force: "force";
        lightning: "lightning";
        necrotic: "necrotic";
        piercing: "piercing";
        poison: "poison";
        psychic: "psychic";
        radiant: "radiant";
        slashing: "slashing";
        thunder: "thunder";
    }>;
}, z.core.$strict>>;
export declare const strikeDamage: z.ZodArray<z.ZodObject<{
    dice: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    type: z.ZodEnum<{
        acid: "acid";
        bludgeoning: "bludgeoning";
        cold: "cold";
        fire: "fire";
        force: "force";
        lightning: "lightning";
        necrotic: "necrotic";
        piercing: "piercing";
        poison: "poison";
        psychic: "psychic";
        radiant: "radiant";
        slashing: "slashing";
        thunder: "thunder";
    }>;
}, z.core.$strict>>;
type Weapon = {
    id: string;
    reach?: number;
    unarmed?: true;
    spell?: true;
    extraDamage?: ExtraDamage[];
};
type Gear = {
    uid: string;
    magicId: string | null;
    equipped: boolean;
    attuned: boolean;
    stats?: WeaponStats;
};
/** Только постоянная добавка умения или зачарование расширяют
 * предел предмета. Сами свойства приходят в том же порядке, что у вещи. */
export declare function fitsWeaponDamage(weapon: Weapon, cards: ReadonlySet<string>, inventory?: readonly Gear[]): boolean;
export declare const itemMechanics: z.ZodObject<{
    component: z.ZodOptional<z.ZodString>;
    gold: z.ZodOptional<z.ZodNumber>;
    ac: z.ZodOptional<z.ZodInt>;
    acBonus: z.ZodOptional<z.ZodInt>;
    dice: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    twoHanded: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    damageType: z.ZodOptional<z.ZodEnum<{
        acid: "acid";
        bludgeoning: "bludgeoning";
        cold: "cold";
        fire: "fire";
        force: "force";
        lightning: "lightning";
        necrotic: "necrotic";
        piercing: "piercing";
        poison: "poison";
        psychic: "psychic";
        radiant: "radiant";
        slashing: "slashing";
        thunder: "thunder";
    }>>;
    extraDamage: z.ZodOptional<z.ZodArray<z.ZodObject<{
        dice: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        type: z.ZodEnum<{
            acid: "acid";
            bludgeoning: "bludgeoning";
            cold: "cold";
            fire: "fire";
            force: "force";
            lightning: "lightning";
            necrotic: "necrotic";
            piercing: "piercing";
            poison: "poison";
            psychic: "psychic";
            radiant: "radiant";
            slashing: "slashing";
            thunder: "thunder";
        }>;
    }, z.core.$strict>>>;
    ability: z.ZodOptional<z.ZodEnum<{
        cha: "cha";
        con: "con";
        dex: "dex";
        int: "int";
        str: "str";
        wis: "wis";
    }>>;
    abilityBonuses: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
        cha: "cha";
        con: "con";
        dex: "dex";
        int: "int";
        str: "str";
        wis: "wis";
    }> & z.core.$partial, z.ZodInt>>;
    attackBonus: z.ZodOptional<z.ZodInt>;
    damageBonus: z.ZodOptional<z.ZodInt>;
    magical: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export {};
