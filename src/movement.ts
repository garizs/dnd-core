// Цена движения: ползком, без своей скорости, вставание, прыжок, падение. Путь по клеткам — geometry/path.ts.
import { feetPerCell } from "./geometry/grid.js";
import { abilityModifier } from "./character.js";
import type { Dice, Mechanic, Mod } from "./mechanic.js";

/** Цена фута: 1 и ещё по одному за каждую причину. Трудную местность добавляет поиск пути, шаг протиснувшись — тоже он,
 *  поэтому в planPaths с squeeze цена идёт без squeezed. PHB RU, с. 182, 190–192. */
export const moveRate = (m: { prone?: boolean; squeezed?: boolean; /** Лезет или плывёт без своей скорости. */ slow?: boolean }): number =>
  1 + Number(!!m.prone) + Number(!!m.squeezed) + Number(!!m.slow);

/** Встать — половина скорости, вниз до целого. PHB RU, с. 7, 190–191. */
export const standCost = (speed: number, quick = false): number => quick ? feetPerCell : Math.floor(speed / 2);
/** При скорости 0 не встать. PHB RU, с. 190–191. */
export const canStand = (speed: number, spent: number, budget: number, quick = false): boolean => speed > 0 && spent + standCost(speed, quick) <= budget;

/** Прыжок в футах: с разбега 10 футов или с места. Деление вниз, меньше 0 не бывает. PHB RU, с. 7, 182. */
export function jump(strength: number, run: boolean, mods: readonly Mod[] = []): { long: number; high: number } {
  const reach = (feet: number) => Math.max(0, run ? feet : Math.floor(feet / 2));
  const more = (up: boolean) => mods.reduce((n, m) => "jump" in m && (m.vertical ? up : run) ? n + m.jump : n, 0);
  return { long: reach(strength) + more(false), high: reach(3 + abilityModifier(strength)) + more(true) };
}

/** 1к6 за каждые полные 10 футов, не больше 20к6. PHB RU, с. 183. */
export function fall(feet: number, protection?: Mechanic): { dice: Dice; type: "bludgeoning" } {
  // PHB RU, с. 189, 253. Минута — десять раундов. После неё остаётся свободное падение до земли.
  const descent = protection?.outcome.always?.find(e => e.kind === "cancel")?.descent;
  const minutes = protection?.lasts?.find(u => "minutes" in u)?.minutes;
  const left = feet - (descent && minutes ? descent * minutes * 10 : 0);
  return { dice: { n: Math.max(0, Math.min(20, Math.floor(left / 10))), d: 6 }, type: "bludgeoning" };
}
/** Ничком падает тот, кто получил урон от падения. PHB RU, с. 183. */
export const fallsProne = (damage: number): boolean => damage > 0;

import { gap, type Point, type Space } from "./geometry/grid.js";
import { repelled, type ProtectedSites } from "./field.js";

export interface Guard extends Space {
  id: string;
  /** Досягаемость каждой ближней атаки, футы. */
  reaches: readonly number[];
}
export interface Exit { id: string; reach: number; from: Point; to: Point }

/** Первый выход из каждой досягаемости. Удар идёт прямо перед выходом, из клетки from. Проход внутри досягаемости не считается.
 *  cells — левая верхняя клетка идущего на каждом шаге, первая из них начальная. PHB RU, с. 195. */
export function exits(guards: readonly Guard[], mover: Space, cells: readonly Point[], alternating = false, protectedSites?: ProtectedSites): Exit[] {
  const out: Exit[] = [];
  const watch = guards.map(guard => ({ guard, left: [...new Set(guard.reaches)].sort((a, b) => b - a) }));
  for (let i = 1; i < cells.length; i++) {
    const from = cells[i - 1]!, to = cells[i]!;
    for (const w of watch) {
      const start = { ...from, width: mover.width };
      if (protectedSites && repelled(protectedSites, w.guard.id, start)) continue;
      const before = gap(start, w.guard, alternating), after = gap({ ...to, width: mover.width }, w.guard, alternating);
      w.left = w.left.filter(reach => {
        if (before > reach || after <= reach) return true;
        out.push({ id: w.guard.id, reach, from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y } });
        return false;
      });
    }
  }
  return out;
}

import type { ActiveEffect } from "./mechanic.js";
export const fleeing = (effects: readonly ActiveEffect[] = []) => effects.flatMap(e => e.mods.flatMap(m =>
  "flee" in m ? [{ from: e.from, feet: m.flee, reason: e.name + " · рывок, попытка освободиться или уклонение, если некуда бежать" }] : []));

/** Кто не отходит по своей воле. */
export const leashes = (effects: readonly ActiveEffect[] = []) => effects.flatMap(e => e.mods.flatMap(m => "leash" in m ? [{ from: e.from, feet: m.leash }] : []));
