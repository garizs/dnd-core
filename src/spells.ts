// PHB 2014 pp. 202–203. The host supplies the spells cast on this turn.
type Cast = { economy: string; level: number };
export function bonusSpellConflict(previous: readonly Cast[], next: Cast) {
  const allowed = (s: Cast) => s.economy === "action" && s.level === 0;
  if (next.economy === "bonus") return previous.some(s => !allowed(s));
  return previous.some(s => s.economy === "bonus") && !allowed(next);
}
export const concentrationDC = (damage: number) => Math.max(10, Math.floor(damage / 2));

// SRD 5.1 pp. 114, 124, 144, 169, 174, 176. For cantrips with standard scaling.
export const cantripCount = (level: number) => level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;

// PHB 2014 pp. 106–107, 164–165, 201. Pact slots keep their own level.
export interface SlotPool { level: number; max: number; used: number }
export function slotRemaining(pool: SlotPool, minimum: number) {
  return pool.level >= minimum ? Math.max(0, pool.max - pool.used) : 0;
}
export interface SlotChoice { source: "spell" | "pact"; level: number; left: number }
export function spellSlots(max: readonly number[], used: readonly number[], pact?: SlotPool | null, minimum = 1) {
  const result: SlotChoice[] = [];
  max.forEach((count, index) => {
    const level = index + 1;
    if (count && level >= minimum) result.push({ source: "spell", level,
      left: slotRemaining({ level, max: count, used: used[index] ?? 0 }, minimum) });
  });
  if (pact && pact.level >= minimum) result.push({ source: "pact", level: pact.level, left: slotRemaining(pact, minimum) });
  return result;
}
