import { exhaustionMods, incapable, stateOf, wholeState } from "./data/states.js";
import type { Condition } from "./mechanic.js";

export const abilities = ["str", "dex", "con", "int", "wis", "cha"] as const;
export type Ability = typeof abilities[number];

// PHB 2014 pp. 13, 15, 173. Progression is based on total character level.
export const abilityModifier = (score: number) => Math.floor((score - 10) / 2);
export const proficiencyBonus = (level: number) => Math.ceil(Math.max(1, level) / 4) + 1;
/** PHB RU, с. 91, 114. В прежнем листе не было готовой Сл ответа. */
export const replyDC = (level: number, bonus?: number, dc?: number) => dc ?? (bonus === undefined ? undefined : 8 + proficiencyBonus(level) + bonus);

// PHB 2014 pp. 290–292. A grapple stops movement without breaking concentration.
// What each condition does is data: data/states.ts.
export const incapacitates = (id: string) => !!stateOf(id) && wholeState(id as Condition).includes(incapable);
export const incapacitated = (flags?: object) => Object.entries(flags ?? {}).some(([id, on]) => !!on && incapacitates(id));
/** «Схваченный», «Опутанный» и беспомощные состояния обнуляют скорость. */
export const stopsMovement = (id: string) => !!stateOf(id)?.mods.some(m => "stat" in m && m.stat === "speed" && m.times === 0);
export const speedAfterExhaustion = (speed: number, level = 0) =>
  exhaustionMods(level).reduce((n, m) => "stat" in m && m.stat === "speed" ? Math.floor(n * (m.times ?? 1)) : n, speed);

// PHB 2014 p. 291. The first level affects only ability checks.
export const exhaustionDisadvantage = (kind: "attack" | "save" | "check", level = 0) =>
  exhaustionMods(level).some(m => "to" in m && m.to.includes(kind));
