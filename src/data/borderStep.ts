import type { ActiveEffect, Mod, Placed } from "../mechanic.js";

/** XGE RU, с. 54, PHB RU, с. 289, SRD 5.1 Etherealness.
 * Пока герой в Пограничном эфире, он различает материальный план лишь в 60 футах. */
export const borderStep = { ethereal: { sight: 60, perFoot: 2 } } as const satisfies Mod;

type Bearer = { effects?: readonly ActiveEffect[]; ethereal?: true };
export function border({ effects }: Bearer) {
  if (effects) for (const e of effects) for (const mod of e.mods) if ("ethereal" in mod) return mod.ethereal;
}
export const samePlane = (a: Bearer, b: Bearer) => !!(a.ethereal || border(a)) === !!(b.ethereal || border(b));
export const reentry = (rule: { perFoot: number }, feet: number) =>
  ({ type: "force", amount: rule.perFoot * feet } as const);

/** PHB RU, с. 119, 214, 231. Эфирный взгляд и истинное зрение
 * позволяют видеть, но не переносить действие между планами. */
export function seesBorder({ effects }: Bearer) {
  let feet = 0;
  if (effects) for (const e of effects) for (const mod of e.mods) {
    if ("sense" in mod && (mod.sense === "ethereal" || mod.sense === "truesight")) feet = Math.max(feet, mod.feet);
  }
  return feet;
}

// Силовая стена из старой кампании, PHB RU, с. 276. Записи в сцене и в архиве
// хранят собственную копию места, которая появилась до признака в blocks.
const sharedWalls: ReadonlySet<string> = new Set(["spell:wall-of-force"]);
export const blocksBorder = ({ kind, art, blocks }: Pick<Placed, "kind" | "art" | "blocks">) =>
  !!blocks?.includes("ethereal") || kind === "wall" && sharedWalls.has(art);
