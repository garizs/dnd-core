import { hitPointGains } from "../progression.js";
import type { CharacterBuild } from "../model.js";
import { classes } from "./heroData.js";
import { races, stats, con } from "../skills/kit/index.js";
import { value } from "./value.js";
import { abilityModifier } from "../character.js";
import type { Actor, Build, World } from "./world.js";

// PHB 2014 с. 20. Отдельный признак оставляет расчёт скорости общим для всех владельцев.
const armorStride = new Set<string>([races.dwarf.id]);
export function physique(build: Build) {
  return build.race && armorStride.has(build.race) ? { armorStride: 1 } : undefined;
}

const dice = Object.fromEntries(Object.entries(classes).map(([id, c]) => [id, { name: id, hitDie: c.die }]));
type GrowthHp = Pick<CharacterBuild, "classes" | "hitDiceUsed" | "hpMethod" | "hp">;

/** PHB с. 15, 163. Хиты от класса и Телосложения до влияний предметов и умений на максимум. */
export function health(world: World, body: Actor, hero: GrowthHp, source = dice) {
  const score = value(world, stats.score(con), body.id).value;
  if (score === null) throw new Error("Нет Телосложения героя");
  const modifier = abilityModifier(score);
  const { gains, hpMinimum, hitDice } = hitPointGains(hero, { classes: source }, modifier);
  const parts = gains.map(g => ({ label: g.name + " " + g.level + " (к" + g.die + ")", value: g.sum }));
  parts.push({ label: "ТЕЛ " + modifier + " × " + body.level, value: modifier * body.level });
  if (hpMinimum) parts.push({ label: "Минимум 1 хит за повышение уровня", value: hpMinimum });
  const base = parts.reduce((sum, p) => sum + p.value, 0);
  return { base, parts, hitDice };
}
