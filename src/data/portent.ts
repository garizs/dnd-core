import type { RollPlan } from "../mechanic.js";
import { spendResource, type Counter } from "../resources.js";

// PHB RU, с. 119. Два предсказания после долгого отдыха, до броска, одно за ход.
// Одинаковые числа различаются местом в запасе. Сторона, делающая бросок, передаёт грани извне.
export const portent = "divination-portent";
/** У раннего профиля сохранился только запас. */
export const storedCard = { id: portent + "#0", name: "Знамение", art: "feature:" + portent,
  economy: "none", cost: { res: portent, n: 1 }, perTurn: 1, addsAction: false } as const;
export type Omen = { face: number; spent: boolean };
interface Pool extends Counter { id: string; portents?: Omen[]; foretold?: true }
export const foreteller = (pool: Pool) => pool.id === portent && pool.max === 2 && !pool.unlimited;
export const validOmens = (pool: Pool): pool is Pool & { portents: Omen[] } => !!pool.portents && foreteller(pool)
  && pool.portents.length === pool.max && pool.portents.filter(p => p.spent).length === pool.used
  && pool.portents.every(p => Number.isInteger(p.face) && p.face >= 1 && p.face <= 20);
export const newOmens = (pool: Pool, faces: number[]) => {
  const portents = faces.map(face => ({ face, spent: false }));
  return validOmens({ ...pool, used: 0, portents }) ? portents : undefined;
};
export function predictions(pool: Pool) {
  const used = spendResource(pool);
  if (used === undefined || pool.foretold || !validOmens(pool)) return [];
  return pool.portents!.flatMap(({ face, spent }, i) => spent ? [] : [{
    id: "omen:" + i, face, used, portents: pool.portents!.map((p, j) => i === j ? { face, spent: true } : p),
  }]);
}

/** PHB RU, с. 119, SRD 5.1, с. 4. Выбранное число не бросают заново даже при расовом перебросе единицы. */
export function predictedPlan(plan: RollPlan): RollPlan {
  const [first, ...rest] = plan.groups, { reroll: _reroll, ...fixed } = first!.dice[0]!;
  const extra = first!.dice.slice(plan.mode === "normal" ? 1 : 2);
  return { ...plan, mode: "normal", groups: [{ ...first!, dice: [fixed, ...extra] }, ...rest] };
}
