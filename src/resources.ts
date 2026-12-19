export interface Resource {
  id: string;
  name: string;
  max: number;
  used: number;
  reset: "short" | "long";
  /** die shown next to the counter, e.g. bardic inspiration d8 */
  die?: string;
  unlimited?: boolean;
  note?: string;
}

export const usesResourceId = (ownerKey: string, i: number) => `act:${ownerKey}${i ? `#${i}` : ""}`;

export type Counter = Pick<Resource, "max" | "used" | "unlimited">;
export type Rest = Resource["reset"];

/** Signed changes are reserved for manual adjustments. No partial payment. */
export function adjustUsed(counter: Counter, delta: number): number | undefined {
  const { max, used } = counter;
  const next = used + delta;
  if (counter.unlimited || !Number.isSafeInteger(max) || !Number.isSafeInteger(used) ||
      !Number.isSafeInteger(delta) || used < 0 || used > max || next < 0 || next > max) return;
  return next;
}

/** Return the new usage, or undefined when the action cannot be paid for.
 * An unlimited resource doesn't accumulate a hidden debt. */
export function spendResource(counter: Counter, cost = 1): number | undefined {
  if (!Number.isSafeInteger(cost) || cost < 0) return;
  if (counter.unlimited) return counter.used;
  if (counter.max > 0) return adjustUsed(counter, cost);
}

/** A live build change may not erase spent uses, even when an id disappears.
 * Incoming counts are a snapshot, never authority to refill or spend. */
export function carrySpent<T extends Counter & { id: string }>(
  previous: readonly Pick<Resource, "id" | "used">[], incoming: readonly T[],
): T[] | undefined {
  const spent = new Map(previous.filter(r => r.used).map(r => [r.id, r.used]));
  const result: T[] = [];
  const ids = new Set<string>();
  for (const row of incoming) {
    const used = spent.get(row.id) ?? 0;
    if (ids.has(row.id) || (!row.unlimited && used > row.max)) return;
    ids.add(row.id);
    result.push({ ...row, used });
    spent.delete(row.id);
  }
  return spent.size ? undefined : result;
}

// PHB 2014 pp. 78, 106–107, 186, 198, 291. A long rest also restores
// short-rest counters. The host supplies the preferred Hit Die order.
export const recoversOn = (resource: Pick<Resource, "reset">, kind: Rest) =>
  resource.reset === "short" || kind === "long";

interface RestState {
  used: Record<string, number>;
  hitDiceUsed: Record<string, number>;
  slotsUsed: number[];
  pactUsed: number;
  exhaustion: number;
}

interface RestLimits {
  level: number;
  resources: readonly Pick<Resource, "id" | "reset">[];
  hitDice: readonly { die: number }[];
}

export function afterRest(state: RestState, limits: RestLimits, kind: Rest): RestState {
  const used = { ...state.used };
  for (const r of limits.resources) if (recoversOn(r, kind)) delete used[r.id];
  const hitDiceUsed = { ...state.hitDiceUsed };
  const slotsUsed = state.slotsUsed.slice();
  let exhaustion = state.exhaustion;
  if (kind === "long") {
    let regain = Math.max(1, Math.floor(limits.level / 2));
    for (const { die } of limits.hitDice) {
      const spent = hitDiceUsed[die] ?? 0;
      const back = Math.min(regain, spent);
      hitDiceUsed[die] = spent - back;
      regain -= back;
    }
    slotsUsed.fill(0);
    exhaustion = Math.max(0, exhaustion - 1);
  }
  return { used, hitDiceUsed, slotsUsed, exhaustion, pactUsed: 0 };
}
