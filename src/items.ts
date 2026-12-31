import { parseDice } from "./dice.js";
import { cursedItems } from "./skills/itemLabels.js";
import type { ActiveEffect } from "./mechanic.js";
import type { InvItem } from "./model.js";

type Copy = Pick<InvItem, "uid" | "magicId" | "baseId" | "attuned" | "qty">;
export const cursed = (item: Copy): item is Copy & { magicId: string } =>
  item.attuned && item.qty > 0 && !!item.magicId && Object.hasOwn(cursedItems, item.magicId);

/** PHB RU, с. 278. Носитель выбирает одну из своих копий, связанных с ним в момент наложения. */
export function boundCopies(bag: readonly Copy[] = []): Record<string, string> {
  // Нельзя настроиться на два экземпляра одного предмета. В старой неоднозначной записи не выбираем за владельца.
  const bound = bag.filter(cursed), result: Record<string, string> = {};
  for (const key of Object.keys(cursedItems)) {
    const copies = bound.filter(i => i.magicId === key);
    if (copies.length === 1) result[key] = copies[0]!.uid;
  }
  return result;
}
export function unbinds(effects: readonly ActiveEffect[] | undefined, on: string, item: Copy) {
  return cursed(item) ? effects?.find(e => e.unbind === "curse" && e.on === on && !e.hide
    && e.chosen?.[item.magicId] === item.uid) : undefined;
}

/** Отсутствие изменения, отказ или номер единственного израсходованного разрешения. */
export function attunementChange(before: readonly Copy[] = [], after: readonly Copy[] = [], effects?: readonly ActiveEffect[], on = "") {
  let paid: string | undefined;
  for (const old of before.filter(cursed)) {
    const next = after.find(i => i.uid === old.uid);
    if (!next || next.magicId !== old.magicId || next.baseId !== old.baseId) return false;
    if (next.attuned) continue;
    const mark = unbinds(effects, on, old);
    if (paid || !mark) return false;
    paid = mark.uid;
  }
  return paid;
}

// Bound both the displayed formula and the number of dice before rolling imported items.
export function itemFormula(text: string) {
  return text.toLowerCase().replaceAll("к", "d").replaceAll("−", "-").replace(/\s/g, "");
}

export function validItemDice(text: string) {
  const value = itemFormula(text);
  if (text.length > 48 || !/^(?:\d{1,3}|(?:\d{0,2}d\d{1,3})(?:\+\d{0,2}d\d{1,3}){0,4}(?:[+-]\d{1,3})?)$/.test(value)) return false;
  if (/(?:^|\+)0\d*d/.test(value)) return false;
  const expr = parseDice(value);
  return expr.dice.every(t => t.d >= 2 && t.d <= 100) && expr.dice.reduce((n, t) => n + t.n, 0) <= 20;
}

export const damageTypes = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing",
  "poison", "psychic", "radiant", "slashing", "thunder"] as const;
export const MAX_EXTRA_DAMAGE = 5;

export type DamageType = typeof damageTypes[number];
export type ExtraDamage = { dice: string; type: DamageType };
export interface WeaponStats {
  magical?: boolean;
  attackBonus?: number;
  damageBonus?: number;
  extraDamage?: readonly ExtraDamage[];
}

// PHB 2014 pp. 138, 194–196 and DMG 2014 pp. 136, 213. A magic flag
// alone never grants a numeric bonus. Explicit zero overrides a preset.
export function weaponModifiers(stats: WeaponStats | undefined, active: boolean, magic: boolean, preset = 0) {
  return {
    attackBonus: active ? stats?.attackBonus ?? preset : 0,
    damageBonus: active ? stats?.damageBonus ?? preset : 0,
    magical: active && (stats?.magical ?? magic),
    extraDamage: active ? stats?.extraDamage ?? [] : [],
  };
}

// PHB 2014 pp. 78, 147, 195. Only replace the base die, never a rider.
export function weaponDie(base: string, martialDie?: number | null, custom = false) {
  return !custom && martialDie && martialDie > (parseDice(base).dice[0]?.d ?? 1) ? "1d" + martialDie : base;
}
export function weaponAbilityDamage(mod: number, offHand: boolean, fightingStyle: boolean) {
  return offHand && !fightingStyle ? Math.min(0, mod) : mod;
}
