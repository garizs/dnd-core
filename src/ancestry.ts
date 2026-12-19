import type { CharacterBuild as Character } from "./model.js";
import { ABILITIES, type Ability } from "./catalog.js";

// Mordenkainen Presents: Monsters of the Multiverse, pp. 5–7. Keep Volo's
// three subraces and their save keys independent of Celestial Revelation.
export const AASIMAR = "aasimar-mpmm";
export const REVELATION = "mpmm-celestial-revelation";
export const WINGS = "mpmm-radiant-soul";

// Two ordered picks give +2/+1. Three distinct picks give +1 each.
export function aasimarBonuses(c: Character): Partial<Record<Ability, number>> {
  const picks = c.raceBonusChoice;
  if (c.raceId !== AASIMAR || (picks.length !== 2 && picks.length !== 3) ||
      new Set(picks).size !== picks.length || picks.some(a => !ABILITIES.includes(a))) return {};
  return Object.fromEntries(picks.map((a, i) => [a, picks.length === 2 && i === 0 ? 2 : 1]));
}

export function revelationChoice(c: Character, options: string[] | null) {
  const picks = c.choices[REVELATION];
  return picks?.length === 1 && options?.includes(picks[0]!) ? picks[0] : undefined;
}

const formKeys = new Set(["trait:" + WINGS, "trait:mpmm-radiant-consumption", "trait:mpmm-necrotic-shroud"]);

export function raceSize(c: Character, race?: import("./catalog.js").Race) {
  return race?.id === AASIMAR && c.choices[AASIMAR]?.[0] === "small" ? "Маленький" : race?.size;
}

export function revelationAction(card: import("./acts.js").ActCard) {
  if (!formKeys.has(card.key)) return;
  return card.cost ? "start" : card.on ? "damage" : "end";
}
