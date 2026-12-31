import { formatDice } from "./notation.js";
import { attackFace, effectRoll, parseDice, criticalDice, type DigitalResult, type Face } from "./dice.js";
import type { DamageType, Dice } from "./mechanic.js";
import type { ExtraDamage } from "./items.js";

// SRD 5.1 pp. 25, 94, 358–359. Automatic critical effects require a hit.
export function attackOutcome(natural: number, total: number, ac: number, critFrom = 20, criticalOnHit = false) {
  const { hit, critical } = attackFace(natural, total, ac, critFrom);
  return { hit, critical: hit && (critical || criticalOnHit) };
}

export interface Protection { immune?: boolean; resistant?: boolean; vulnerable?: boolean }
// PHB 2014 pp. 7, 196–197. Apply resistance once, then vulnerability.
export function adjustedDamage(amount: number, flags: Protection) {
  if (flags.immune) return 0;
  const reduced = flags.resistant ? Math.floor(amount / 2) : amount;
  return Math.max(0, flags.vulnerable ? 2 * reduced : reduced);
}

type DamageRoll = NonNullable<ReturnType<typeof effectRoll>>;
/** PHB RU, с. 261. Урон, который не опускает ниже 1 хита, снимает не больше, чем есть сверх него. */
export function sparing<T extends { amount: number }>(parts: readonly T[], health: { current: number; temp?: number }, form = 0): T[] {
  let left = health.current ? health.current + (health.temp ?? 0) + form - 1 : Infinity;
  return parts.map(part => { const amount = Math.min(part.amount, left); left -= amount; return { ...part, amount }; });
}
export interface DamagePart { type: string; roll: DamageRoll }
/** PHB RU, с. 196, 216. У одновременных снарядов общий бросок. Число попаданий меняет
 * урон перед защитами, не грани и не число костей в запросе к игроку. */
export const projectileDamage = (amount: number, hits: number) => amount * hits;
export const projectileParts = (parts: DamagePart[], hits: number) => hits === 1 ? parts
  : parts.map(({ type, roll }) => ({ type, roll: { kind: "fixed" as const, total: projectileDamage(roll.total, hits) } }));

export interface WeaponDamage { damage: string; damageType: string; extraCritical?: string; extraDamage?: readonly (ExtraDamage & { /** Урон после удара: крит его не удваивает. */ apart?: true })[] }

/** Части одного удара. Дополнительный урон после удара (apart) не удваивается при крите. */
export type Hurt = { dice: string; type: string; maximum?: Dice; from?: string; extraCritical?: string; apart?: true };
export const weaponOf = ([first, ...rest]: readonly Hurt[]): WeaponDamage => ({
  damage: first!.dice, damageType: first!.type, extraCritical: first!.extraCritical,
  extraDamage: rest.map(({ dice, type, apart }) => ({ dice, type: type as DamageType, ...(apart && { apart }) })) });

/** Resolve one hit. The base expression already includes the ability modifier.
 * Never combine distinct types before defences or round same-type dice separately. */
export function rollWeaponDamage(weapon: WeaponDamage, face: Face, critical = false, again?: { upTo: number; seen?: (face: number) => void }) {
  const parts: DamagePart[] = [];
  // Перебрасывают только кости самого оружия: добавки идут следом.
  const own: Face = sides => { const first = face(sides); if (!again || first > again.upTo) return first; again.seen?.(first); return face(sides); };
  for (const { type, dice, apart } of [{ type: weapon.damageType, dice: weapon.damage, apart: undefined }, ...weapon.extraDamage ?? []]) {
    const more = critical && !parts.length && weapon.extraCritical;
    const roll = more ? effectRoll(formatDice(criticalDice(parseDice(dice), true, parseDice(more))), parts.length ? face : own) : effectRoll(dice, parts.length ? face : own, critical && !apart);
    if (!roll) return;
    parts.push({ type, roll });
  }
  return parts;
}

/** Часть урона снята до защит: вычет ауры, магическая преграда. С какого типа начать, решает стол, иначе по порядку частей. */
export function absorb<T extends { type: string; amount: number }>(parts: readonly T[], available: number, first?: string, types?: readonly string[]) {
  let left = available;
  const order = first ? [...parts.filter(p => p.type === first), ...parts.filter(p => p.type !== first)] : parts;
  const after = order.map(p => {
    const off = types && !types.includes(p.type) ? 0 : Math.max(0, Math.min(left, p.amount));
    left -= off;
    return { ...p, amount: p.amount - off };
  });
  return { after, absorbed: available - left };
}

export type DamageReduction = { amount: number; types?: readonly string[] };
export interface Soak {
  /** Спасбросок удался, эффект наносит половину. */
  half?: boolean;
  /** Невероятное уклонение плута. Независимо от ослабления атакующего. */
  dodged?: boolean;
  /** Вычет вроде «весь урон меньше на 5». */
  less?: number;
  /** Вычеты в порядке ответов. За пределы указанных типов остаток не переходит (TCE с. 50). */
  reductions?: readonly DamageReduction[];
  /** С какого типа начать вычет. */
  first?: string;
}
/** Одинаковые типы складываются, затем половина за успех, затем вычеты, сопротивление и уязвимость, каждый раз вниз
 *  (правила 5.13 и 5.14, PHB RU, с. 7 и 197). Разные типы делятся порознь. */
export function applyDamageTypes(parts: readonly DamagePart[], defenses: ReadonlyMap<string, Protection>, { half, dodged, less = 0, first, reductions = [] }: Soak = {}) {
  const byType = new Map<string, number>();
  for (const { type, roll } of parts) byType.set(type, (byType.get(type) ?? 0) + roll.total);
  const divisor = (half ? 2 : 1) * (dodged ? 2 : 1);
  const dealt = Array.from(byType, ([type, raw]) => ({ type, raw, amount: Math.floor(raw / divisor) }));
  let after = less ? absorb(dealt, less, first).after : dealt;
  for (const { amount, types } of reductions) if (amount) after = absorb(after, amount, undefined, types).after;
  const amounts = after.map(({ type, raw, amount }) => ({ type, raw, amount: adjustedDamage(amount, defenses.get(type) ?? {}) }));
  return { amounts, total: amounts.reduce((sum, row) => sum + row.amount, 0) };
}

/** PHB RU, с. 197. Порции одного удара до и после сопротивлений. Защита и перенос
 * получают те же вычеты и ту же половину за спасбросок, что и окончательный расчёт. */
export interface Softening { reductions: DamageReduction[]; half?: boolean; none?: boolean; resist: string[] }
export const damageAmounts = (parts: readonly DamagePart[], defenses: ReadonlyMap<string, Protection>, base: Soak = {}) =>
  (now?: Softening, raw = false) => {
    const worn = raw ? new Map() : now?.half || now?.resist.length ? new Map(Array.from(defenses, ([kind, flags]) =>
      [kind, now.half || now.resist.includes(kind) ? { ...flags, resistant: true } : flags])) : defenses;
    const reductions = now ? [...base.reductions ?? [], ...now.reductions] : base.reductions;
    return applyDamageTypes(parts, worn, { ...base, reductions }).amounts.map(({ type, amount }) => ({ type, amount: now?.none ? 0 : amount }));
  };
export const damageTotal = (parts: readonly { amount: number }[]) => parts.reduce((sum, part) => sum + part.amount, 0);

/** Preserve individual groups for a client that animates a single damage roll. */
export function combinedRoll(parts: readonly DamagePart[]): DamageRoll {
  if (parts.length === 1) return parts[0]!.roll;
  const total = parts.reduce((n, p) => n + p.roll.total, 0);
  if (parts.every(p => p.roll.kind === "fixed")) return { kind: "fixed", total };
  const groups: DigitalResult["groups"] = [];
  const formulas: string[] = [];
  for (const { roll } of parts) {
    if (roll.kind === "digital") {
      groups.push(...roll.groups);
      formulas.push(roll.formula);
    } else {
      groups.push({ sign: roll.total < 0 ? -1 : 1, values: [Math.abs(roll.total)] });
      formulas.push(String(roll.total));
    }
  }
  return { kind: "digital", mode: "normal", total, groups, formula: formulas.join("+").replaceAll("+-", "-") };
}
