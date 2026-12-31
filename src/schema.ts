import { enchantedHits, everyWeaponHit } from "./skills/old-numbers.js";

type Equipped = { magicId: string | null; equipped: boolean; attuned: boolean; uid: string };
const enchantmentOf = (item: Equipped) =>
  item.equipped && item.attuned ? enchantedHits.find(r => r.magicId === item.magicId) : undefined;

import { abilities } from "./character.js";
// Shared allowlist for game files, the private inventory and its receipt.
// Keep names, free-form effects, personal weights and notes in the sheet.
import { z } from "zod";
import { damageTypes, itemFormula, MAX_EXTRA_DAMAGE, validItemDice, type ExtraDamage, type WeaponStats } from "./items.js";

const ability = z.enum(abilities);
const bonus = z.int().min(-99).max(99);
export const itemDice = z.string().max(48).refine(validItemDice).transform(itemFormula);
const damageType = z.enum(damageTypes);
const parts = z.array(z.strictObject({ dice: itemDice, type: damageType }));
export const extraDamage = parts.max(MAX_EXTRA_DAMAGE);
// На ударе сверх свойств самого предмета могут быть зачарование и постоянные добавки класса.
export const strikeDamage = parts.max(MAX_EXTRA_DAMAGE + 1 + everyWeaponHit.length);

type Weapon = { id: string; reach?: number; unarmed?: true; spell?: true; extraDamage?: ExtraDamage[] };
type Gear = { uid: string; magicId: string | null; equipped: boolean; attuned: boolean; stats?: WeaponStats };
/** Только постоянная добавка умения или зачарование расширяют
 * предел предмета. Сами свойства приходят в том же порядке, что у вещи. */
export function fitsWeaponDamage(weapon: Weapon, cards: ReadonlySet<string>, inventory?: readonly Gear[]) {
  const parts = weapon.extraDamage;
  if (!parts || parts.length <= MAX_EXTRA_DAMAGE) return true;
  if (weapon.unarmed || weapon.spell) return false;
  const item = inventory?.find(i => i.uid === weapon.id);
  const custom = item?.stats?.extraDamage ?? [];
  const same = (p: ExtraDamage, i: number) => parts[i]?.type === p.type && parts[i]?.dice === p.dice;
  if (!item || !custom.every(same)) return false;
  let next = custom.length;
  for (const rule of everyWeaponHit) {
    if (cards.has(rule.feature + "#0") && rule.range === (weapon.reach ? "melee" : "ranged") && same(rule, next)) next++;
  }
  const magic = enchantmentOf(item);
  if (magic && same(magic, next)) next++;
  return next === parts.length;
}

export const itemMechanics = z.strictObject({
  component: z.string().max(120).regex(/^spell:[a-z0-9-]+$/).optional(),
  gold: z.number().nonnegative().max(1_000_000).optional(),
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
