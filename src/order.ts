export interface Turnable {
  id: string;
  total: number;
  /** Значение Ловкости, не спасбросок. */
  dex: number;
  hero?: boolean;
}
/** Порядок для sort: больше итог, больше Ловкость, герой раньше моба. По id — чтобы у равных порядок был один и тот же (правило 8.4). */
export function byInitiative(a: Turnable, b: Turnable): number {
  return b.total - a.total || b.dex - a.dex || Number(!!b.hero) - Number(!!a.hero) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export type Initiative = {
  order: string[];
  round: number;
  scores: Record<string, number>;
};

function scoresFor(order: string[], scores: Record<string, number>): Record<string, number> {
  return Object.fromEntries(order.filter(id => Object.hasOwn(scores, id)).map(id => [id, scores[id]!]));
}

export type Tie = { dex: number; hero: boolean };

// Core settles a tie: a higher Dexterity score, then a hero before a monster.
// The ids stay empty, so a complete tie keeps the order the table already has.
function ranking(scores: Record<string, number>, tie: (id: string) => Tie) {
  const row = (id: string) => ({ id: '', total: scores[id]!, ...tie(id) });
  return (a: string, b: string) => {
    const aScored = Object.hasOwn(scores, a);
    const bScored = Object.hasOwn(scores, b);
    if (aScored !== bScored) return aScored ? -1 : 1;
    return aScored ? byInitiative(row(a), row(b)) : 0;
  };
}

/** PHB 2014 p. 189. Scores descend, missing scores come last. The GM may still reorder. */
export function sortInitiative(order: string[], scores: Record<string, number>, tie: (id: string) => Tie): string[] {
  return [...order].sort(ranking(scores, tie));
}

/** Newcomers enter by their scores, nobody else changes places. A participant
 * without a score counts as lower than any score. */
export function insertByScore(
  state: Initiative, ids: string[], scores: Record<string, number>, tie: (id: string) => Tie,
): Initiative {
  const all = { ...state.scores, ...scores };
  const compare = ranking(all, tie);
  const entering = new Set(ids);
  const order = state.order.filter(id => !entering.has(id));
  for (const id of [...entering].sort(compare)) {
    const at = order.findIndex(other => compare(id, other) < 0);
    order.splice(at < 0 ? order.length : at, 0, id);
  }
  return { order, round: state.round, scores: scoresFor(order, all) };
}
