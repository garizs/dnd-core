import { abilities } from "./character.js";
// Shared allowlist for game files, the private inventory and its receipt.
// Keep names, free-form effects, personal weights and notes in the sheet.
import { z } from "zod";
import { damageTypes, itemFormula, MAX_EXTRA_DAMAGE, validItemDice } from "./items.js";
const ability = z.enum(abilities);
const bonus = z.int().min(-99).max(99);
export const itemDice = z.string().max(48).refine(validItemDice).transform(itemFormula);
const damageType = z.enum(damageTypes);
export const extraDamage = z.array(z.strictObject({ dice: itemDice, type: damageType })).max(MAX_EXTRA_DAMAGE);
export const itemMechanics = z.strictObject({
    ac: z.int().min(0).max(99).optional(),
    acBonus: bonus.optional(),
    dice: itemDice.optional(),
    twoHanded: itemDice.optional(),
    damageType: damageType.optional(),
    extraDamage: extraDamage.optional(),
    ability: ability.optional(),
    abilityBonuses: z.partialRecord(ability, z.int().min(0).max(29)).optional(),
    attackBonus: bonus.optional(),
    damageBonus: bonus.optional(),
    magical: z.boolean().optional(),
});
