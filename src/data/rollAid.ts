import type { ActiveEffect, Imposed, RollPlan } from "../mechanic.js";

// XGE RU, с. 73. За помощь союзнику полурослик временно теряет свой расовый переброс (SRD 5.1, с. 4).
const key = "feat:bountiful-luck";
export const luckyFriend = { id: key + "#0", feet: 30, name: "Щедрое везение", art: "feature:" + key } as const;
export const luckSpent: Imposed = {
  key, name: luckyFriend.name, art: luckyFriend.art, mods: [], conditions: [],
  until: [{ edge: { of: "source", at: "turnEnd" }, skip: 1 }],
};
export const sharedLuck = (effects: readonly ActiveEffect[], id: string) => effects.some(e => e.on === id && e.key === key);

/** PHB RU, с. 173. Перебрасывают только одну кость. При преимуществе и помехе сравнивают заново.
 * Если переброс этого броска уже есть в плане, ещё одного не дают. При вводе суммы без граней не угадываем вторую. */
export function luckIndex(plan: RollPlan | undefined, faces: readonly number[], on = 1) {
  if (plan && (plan.kind === "damage" || plan.thrice && plan.mode === "advantage" || plan.groups[0]?.dice[0]?.reroll?.includes(on))) return -1;
  if (faces.length !== (plan && plan.mode !== "normal" ? 2 : 1)) return -1;
  return faces.indexOf(on);
}

export function withLuck(plan: RollPlan | undefined, faces: readonly number[], replacement: number, on = 1) {
  const index = luckIndex(plan, faces, on);
  if (index < 0) return;
  const values = faces.map((face, i) => i === index ? replacement : face);
  const keep = values.length === 1 || (plan?.mode === "advantage" ? values[0]! >= values[1]! : values[0]! <= values[1]!) ? 0 : 1;
  const min = plan?.groups[0]?.dice[0]?.min ?? 1, natural = Math.max(min, values[keep]!);
  const before = plan?.mode === "advantage" ? Math.max(...faces) : Math.min(...faces);
  return { values, natural, change: natural - Math.max(min, before), ...(values.length === 2 && { dropped: 1 - keep }) };
}


// TCE RU, с. 39. На день определяют знак. Величину бросают при каждом ответе.
export const cosmic = { pool: "stars-cosmic-omen", id: "stars-cosmic-omen#0", name: "Космическое знамение", art: "feature:stars-cosmic-omen", feet: 30, die: 6, otherOnly: true } as const;
export type SignRule = { pool: string; die: number; name: string };
export function cosmicDie({ id, omen }: { id: string; omen?: number }, rule: SignRule = cosmic) {
  if (id !== rule.pool || !omen || !Number.isInteger(omen) || omen < 1 || omen > rule.die) return;
  return { source: rule.name, d: rule.die, ...(omen % 2 === 1 && { negative: true as const }) };
}
export function cosmicPlan(plan: RollPlan, die: NonNullable<ReturnType<typeof cosmicDie>>): RollPlan {
  return { ...plan, groups: plan.groups.map((group, i) => i ? group : { ...group, dice: [...group.dice, die] }) };
}
