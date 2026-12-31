// Тяжесть боя: DMG RU, с. 82–84, раздел 11 спеки. Опыт здесь только мера, сколько его выдать, не считает никто.
import { challenge } from "./challenge.js";

/** Уровни героев, 1–20. Кого нет в списке, тот в бою не считается. */
export type Party = readonly number[];
type Four = readonly [number, number, number, number];
/** Пороги одного героя на уровне 1–20: легко, средне, сложно, смертельно. С. 82. */
const edges: readonly Four[] = [
  [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100],
  [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700],
];
/** Сколько герой уровня 1–20 выдерживает за день. С. 84. */
const day: readonly number[] = [300, 600, 1200, 1700, 3500, 4000, 5000, 6000, 7500, 9000, 10500, 11500, 13500, 15000, 18000, 20000, 25000, 27000, 30000, 40000];
/** Множители по числу врагов: 1, 2, 3–6, 7–10, 11–14, от 15. По краям те, что достаются только малой и большой группе. С. 82–83. */
const steps = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5] as const, crowds = [2, 3, 7, 11, 15];

const sum = (party: Party, of: (level: number) => number) => party.reduce((n, level) => n + of(Math.max(1, Math.min(20, Math.trunc(level))) - 1), 0);
export const partyEdges = (party: Party): Four => [0, 1, 2, 3].map(i => sum(party, at => edges[at]![i]!)) as unknown as Four;
/** Во сколько раз врагов вместе труднее одолеть, чем порознь. Меньше трёх героев — следующий множитель, шесть и больше — предыдущий. */
export function crowdOf(foes: number, heroes: number): number {
  const at = 1 + crowds.filter(n => foes >= n).length;
  return steps[at + (heroes < 3 ? 1 : heroes > 5 ? -1 : 0)]!;
}

export interface Difficulty {
  /** 0 — ниже лёгкого, 1 — лёгкий, 2 — средний, 3 — тяжёлый, 4 — смертельный. */
  level: 0 | 1 | 2 | 3 | 4;
  foes: number; crowd: number;
  /** Сумма с множителем и пороги группы: для шкалы и для сравнения, не для показа. */
  value: number; edges: Four;
}
/** foes — опасность каждого врага. undefined: некого или не для кого считать. */
export function difficultyOf(party: Party, foes: readonly string[]): Difficulty | undefined {
  if (!party.length || !foes.length) return;
  const crowd = crowdOf(foes.length, party.length), value = crowd * foes.reduce((n, cr) => n + (challenge(cr)?.xp ?? 0), 0), limits = partyEdges(party);
  return { level: limits.filter(edge => value >= edge).length as Difficulty["level"], foes: foes.length, crowd, value, edges: limits };
}
/** Волны считаются отдельно, но если все части вместе тяжелее трети дня, бой труднее, чем каждая из них. С. 83. */
export const harderTogether = (party: Party, parts: readonly Pick<Difficulty, "value">[]): boolean =>
  parts.length > 1 && parts.reduce((n, { value }) => n + value, 0) > sum(party, at => day[at]!) / 3;
