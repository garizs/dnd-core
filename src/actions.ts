import type { Economy, ActCard } from "./acts.js";
import { requiresManual } from "./manualActs.js";
import type { SlotChoice } from "./spells.js";
import { spendResource } from "./resources.js";

// PHB 2014 pp. 72, 78, 192. Finish Extra Attack before a matching grant.
// Starting another action is subject to the host's turn and action checks.
export type AttackKind = "weapon" | "unarmed";
interface AttackBudget {
  attacking?: boolean;
  attacks?: number;
  pool?: { left: number; kind?: AttackKind } | null;
}
export function nextAttack(state: AttackBudget, perAction: number, kind: AttackKind) {
  if (state.attacking && (state.attacks ?? 0) < perAction)
    return { from: "continue", attacks: (state.attacks ?? 0) + 1 } as const;
  const pool = state.pool;
  if (pool && pool.left > 0 && (!pool.kind || pool.kind === kind))
    return { from: "pool", left: pool.left - 1 } as const;
  return { from: "start", attacks: 1 } as const;
}

// PHB 2014 pp. 72, 189–193. Labels and wire flags represent the same slots.
interface Budget {
  action?: string | null;
  bonus?: string | boolean | null;
  reaction?: string | boolean | null;
  outsideTurn?: boolean;
  extraActions?: number;
}
export function economyUse(state: Budget, cost: Economy) {
  if (cost !== "action" && cost !== "bonus" && cost !== "reaction") return "free";
  if (state.outsideTurn && cost !== "reaction") return "outside";
  if (!state[cost]) return "available";
  if (cost === "action" && (state.extraActions ?? 0) > 0) return "extra";
  return "spent";
}

interface Ability {
  id: string;
  key?: string | null;
  grants?: number | null;
  attacks?: number;
  addsAction?: boolean | null;
  perTurn?: number | null;
}

// PHB 2014 pp. 72, 78. Older profiles lacked keys and Flurry grants.
export function abilityRules(card: Ability) {
  const key = card.key ?? card.id.replace(/#\d+$/, "");
  const flurry = key === "flurry-of-blows";
  const grants = card.grants ?? card.attacks ?? (flurry ? 2 : 0);
  return { key, grants, perTurn: card.addsAction ? 1 : card.perTurn ?? null };
}

interface AbilityState extends AttackBudget {
  once?: Record<string, number>;
  extraActions?: number;
  raging?: boolean;
  turn: "own" | "other" | "inactive";
}

// PHB 2014 pp. 48, 72, 78, 96. A plan is inert until the host has
// validated the cost. Offline once-per-turn reminders can be overridden.
export function planAbility(card: Ability, state: AbilityState, perAction: number, reminders = false) {
  const { key, grants, perTurn } = abilityRules(card);
  const flurry = key === "flurry-of-blows";
  const used = state.once?.[key] ?? 0;
  if (requiresManual(card.id)) return "manual";
  if (flurry && (state.turn !== "own" || !state.attacking || state.attacks !== perAction)) return "attack";
  if ((grants || card.addsAction) && state.turn !== "own") return "turn";
  if (grants && state.pool?.left) return "pool";
  if (key === "rage" && state.raging) return "rage";
  if (!reminders && perTurn && state.turn !== "inactive" && used >= perTurn) return "limit";
  return {
    key,
    rage: key === "rage",
    once: perTurn && state.turn !== "inactive" ? { ...state.once, [key]: used + 1 } : undefined,
    pool: grants ? { left: grants, ...(flurry ? { kind: "unarmed" as const } : {}) } : undefined,
    extraActions: card.addsAction ? (state.extraActions ?? 0) + 1 : undefined,
  };
}

// PHB 2014 pp. 85, 165, XGE p. 56. A chosen slot may never fall back
// to a different one. Pools are ordered ordinary first, then Pact Magic.
export type SlotId = number | "pact";
export const slotId = (s: SlotChoice): SlotId => s.source === "pact" ? "pact" : s.level;
export function slotRequestError(key: string, selected?: SlotId) {
  if (key === "divine-smite" && selected === undefined) return "invalid";
  if (key === "eldritch-smite" && selected !== "pact") return "access";
}

export function abilitySlot(slots: SlotChoice[], key: string, minimum: number, selected?: SlotId) {
  if (key === "divine-smite" && selected === undefined) return;
  return slots.find(s => s.left > 0 && s.level >= minimum && (selected === undefined || slotId(s) === selected)
    && (key !== "eldritch-smite" || s.source === "pact"));
}

export function canPayResources(c: { used: Record<string, number> }, cards: readonly ActCard[]) {
  const reserved = new Map<string, number>();
  for (const { cost } of cards) {
    if (!cost || !("res" in cost) || cost.unlimited) continue;
    const used = reserved.get(cost.res) ?? c.used[cost.res] ?? 0;
    const next = spendResource({ ...cost, used }, cost.n);
    if (next === undefined) return false;
    reserved.set(cost.res, next);
  }
  return true;
}
