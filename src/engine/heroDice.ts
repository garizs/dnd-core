import { requireThat, type Run } from "./runtime.js";
import type { Actor, Resource } from "./world.js";

type Group = { die: number; n: number };
const prefix = "hitDice:";
const pools = (a: Actor) => Object.entries(a.stock)
  .filter(([key, v]) => v.die && key === prefix + v.die)
  .map(([, v]) => v as Resource & { die: number })
  .sort((x, y) => y.die - x.die);

/** PHB 163. Разные кости классов лежат отдельно. Кости одинакового размера взаимозаменяемы. */
export function setHitDice(a: Actor, groups: { die: number; total: number; used: number }[]) {
  a.diceLeft = 0;
  for (const { die, total, used } of groups) {
    const spent = Math.max(0, Math.min(used, total));
    a.stock[prefix + die] = { die, max: total, used: spent, renew: "never" };
    a.diceLeft += total - spent;
  }
}
export function heroHitDice(a: Actor): Record<string, number> {
  return Object.fromEntries(pools(a).map(v => [v.die, v.used]));
}

/** PHB 163, 186. Выбор нужен лишь при нескольких разных наборах подходящего размера.
 * delta > 0 означает восстановление после отдыха, delta < 0 — расход. */
export function changeHitDice(r: Run, a: Actor, delta: number): Group[] {
  if (!delta) return [];
  const have = pools(a);
  if (!have.length) {
    a.diceLeft += delta;
    return a.hitDie ? [{ die: a.hitDie, n: Math.abs(delta) }] : [];
  }
  const variants: Group[][] = [];
  function add(i: number, left: number, picked: Group[]) {
    if (!left) { variants.push(picked); return; }
    const v = have[i];
    if (!v) return;
    const limit = Math.min(left, delta > 0 ? v.used : v.max - v.used);
    for (let n = limit; n >= 0; n--) add(i + 1, left - n, n ? [...picked, { die: v.die, n }] : picked);
  }
  add(0, Math.abs(delta), []);
  requireThat(variants.length, "Нет доступных костей хитов");
  const [index] = r.choose(a.id, delta > 0 ? "Вернуть кости хитов" : "Потратить кости хитов",
    variants.map((v, i) => ({ id: String(i), name: v.map(g => g.n + "к" + g.die).join(" + ") })));
  const used = variants[Number(index)]!;
  for (const g of used) a.stock[prefix + g.die]!.used -= Math.sign(delta) * g.n;
  a.diceLeft += delta;
  return used;
}

/** Грани уже разыграны на экране отдыха. Один выбор расходуется из тех же
 * запасов, что оплачивают приёмы и восстанавливаются после сна. PHB 186. */
export function spendHitDice(a: Actor, sides: readonly number[]) {
  requireThat(sides.length <= a.diceLeft, "Не хватает костей хитов");
  const have = pools(a);
  for (const die of sides) {
    if (have.length) {
      const pool = have.find(v => v.die === die);
      requireThat(pool && pool.used < pool.max, "Нет такой кости хитов");
      pool.used++;
    } else requireThat(a.hitDie && die === a.hitDie, "Нет такой кости хитов");
    a.diceLeft--;
  }
}
