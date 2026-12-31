// Существа книги одной строкой: числа из записи creatures.ts, слова из карточки creatureCards.ts. Своих чисел здесь нет.
import { creatureCards } from "./data/creatureCards.js";
import { creatures } from "./data/creatures.js";
import { hitsOf, initiativeOf, sharesCell } from "./creature.js";
import type { Amount, Creature, CreatureType, Mechanic, Size } from "./mechanic.js";

/** Удар, как он напечатан: первый бросок урона, досягаемость только у ближнего боя. */
export interface PrintedAttack { name: string; hit: number; damage: string; reach?: number }
export interface BookCreature {
  id: string; /** Название в книге, английское. */ name: string; page: number; size: Size;
  /** Рой книга считает отдельным видом. */ type: CreatureType | "swarm";
  ac: number; hp: number; speeds: Creature["speeds"] & { walk: number }; initiative: number; darkvision: number; reach: number; cr: string;
  /** Шесть характеристик по порядку блока. */ stats: number[]; attacks: PrintedAttack[]; /** Блок SRD слово в слово. */ text: string;
}

const formula = (dice: Amount): string => "fixed" in dice ? String(dice.fixed) : "n" in dice ? `${dice.n}d${dice.d}${dice.plus ? (dice.plus > 0 ? "+" : "") + dice.plus : ""}` : "";
/** Двойники после двоеточия — тот же удар: метнуть, другой облик. «Проглатывание» бьёт укусом, и в карточке он напечатан один раз. */
const blows = (c: Creature): Mechanic[] => c.acts.filter((a, i, all) => a.check?.kind === "attack" && !a.spell && !a.blow && all.findIndex(v => v.id.split(":")[0] === a.id.split(":")[0]) === i);
function bookOf(c: Creature): BookCreature {
  const card = creatureCards[c.id]!, attacks = blows(c).map(({ check, target, outcome }, i): PrintedAttack => {
    const hurt = outcome.hit?.find(e => e.kind === "damage");
    return { name: card.attacks[i]![0], hit: check?.kind === "attack" && "fixed" in check.bonus ? check.bonus.fixed : 0, damage: hurt ? formula(hurt.parts[0]!.dice) : "",
      ...(check?.kind === "attack" && check.mode === "melee" && target.kind === "creature" ? { reach: target.reach } : {}) };
  }), reaches = attacks.flatMap(a => a.reach ?? []);
  return { id: c.id, name: card.english, type: sharesCell(c) ? "swarm" : c.type, size: c.size, page: card.page, ac: c.ac, hp: hitsOf(c), speeds: { walk: 0, ...c.speeds }, initiative: initiativeOf(c),
    // Без ближних атак — обычные 5 футов, SRD 5.1, с. 95.
    darkvision: c.senses.darkvision ?? 0, reach: reaches.length ? Math.max(...reaches) : 5, cr: c.cr, stats: Object.values(c.scores), attacks, text: card.source };
}
/** По порядку книги. */
export const bookCreatures: readonly BookCreature[] = Object.values(creatures).map(bookOf);
