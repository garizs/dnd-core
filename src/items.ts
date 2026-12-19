import { parseDice } from "./dice.js";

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
