import { personalWorld, type Previous } from "./heroPrevious.js";
import type { Answer } from "./world.js";
import { resolve } from "./battle.js";
import { type Book } from "./book.js";
import { applyChanges } from "./changes.js";
import { cards, type Card } from "./forecast.js";
import { canJoin, heroActor, heroAfter, type HeroNumbers } from "./hero.js";

/** Дома лист принимает ту же карточку, что за столом. Адрес действителен лишь на снимке выдачи. */
export type OutsideCard = Pick<Card, "id" | "name" | "art" | "level" | "costs" | "part" | "reason"> &
  { source?: string; item?: string; category?: Card["category"] };

export function outside<P extends HeroNumbers>(book: Book, p: P, character: unknown, previous?: Previous) {
  const id = previous ? "self" : p.characterId;
  const world = personalWorld(book, heroActor(book, id, p, { character }), previous);
  const offers = canJoin(p) ? cards(world, id, true) : [];
  const rows: OutsideCard[] = offers.map(({ id, name, art, category, part, costs, level, reason, command }) =>
    ({ id, name, art, category, part, costs, level, reason, source: command.magic, item: command.item }));
  function use(card: string, answers:Record<string,Answer> = {}) {
    const row = offers.find(e => e.id === card);
    if (!row || row.reason) return { reason: row?.reason ?? "Нет действия" } as const;
    const result = resolve(world, row.command, answers);
    if (result.kind === "ask") return { question: result.questions[0], reason:"Требуется выбор" } as const;
    if (result.kind === "invalid") return { reason: result.reason } as const;
    const state = applyChanges(world.state, result.changes), actor = state.actors[id]!;
    const after = heroAfter(p, actor, state.active);
    const held = actor.focus && state.active.find(e => e.source === id && e.focus === actor.focus);
    const feature = held && held.origin.startsWith("skill:") ? {
      id: held.origin.slice(6), name: row.name, rounds: held.expiry.find(e => e.rounds !== undefined)?.rounds,
    } : undefined;
    if (!held) after.concentration = p.concentration;
    return { after, feature, state } as const;
  }
  return { cards: rows, use };
}
