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
