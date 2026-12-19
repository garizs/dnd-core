import { z } from "zod";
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
export declare const itemMechanics: z.ZodObject<{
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
