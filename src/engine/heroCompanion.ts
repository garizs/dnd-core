import type { Num } from "../skills/kit/index.js";
import { arena } from "./arena.js";
import type { Book } from "./book.js";
import { seed } from "./frame.js";
import { amount } from "./numbers.js";
import { Run } from "./runtime.js";
import { actor, type Actor } from "./world.js";

/** PHB 93, TCE 17, 23. Хиты спутника записаны у него самого либо в призыве его умения. */
function formulaOf(book: Book, id: string): Num | undefined {
  const own = book.of("being", "being:" + id)?.hp;
  if (own !== undefined) return own;
  const entry = book.of("skill", "skill:" + id);
  for (const p of entry && "parts" in entry ? entry.parts : []) for (const step of p.do ?? [])
    if (step.do === "summon" && step.hp !== undefined) return step.hp;
  return;
}

export function companionMax(book: Book, owner: Actor, id: string, beastMax = 1): number | undefined {
  const formula = formulaOf(book, id);
  if (formula === undefined) return;
  const ally = actor(owner.id + "/ally", { maxHp: beastMax });
  const run = new Run(arena(book, [owner, ally]), {}, true);
  return Math.max(1, amount({ ...seed(run, owner.id), summoned: ally.id }, formula));
}

// MM 341, опись зверя по умолчанию прежнего личного файла.
export const wolf = { name: "Волк", attackName: "Укус", ac: 13, max: 11, bonus: 4, damage: "2к4 + 2" };
