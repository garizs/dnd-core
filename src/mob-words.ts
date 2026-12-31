// Имена в прежней форме записи мастера. Ссылки в бою даёт общий словарь.
import type { Condition, Imposed, Until } from "./mechanic.js";
import { acts } from "./skills/kit/acts.js";
import { states } from "./data/states.js";

export const basicNames: Readonly<Record<string,string>> =
  Object.fromEntries(Object.values(acts).map(act => ["base:" + act.id,act.name]));
export const searchAct = "base:" + acts.search.id;
export const condition = (id: Condition, until: Until[] = [{ manual:true }]): Imposed =>
  ({ key:id, name:states[id].name, art:"condition:" + id, mods:[], conditions:[id], until });

export function effectLines(effect: Pick<Imposed,"conditions"|"mods">) {
  const lines = effect.conditions.map(id => states[id].name);
  for (const mod of effect.mods) {
    if (mod.label) lines.push(mod.label);
    else if ("stat" in mod) {
      const name = { ac:"КД", speed:"Скорость", hpMax:"Максимум хитов" }[mod.stat];
      if (mod.flat !== undefined) lines.push(name + " " + (mod.flat >= 0 ? "+" : "") + mod.flat);
      if (mod.times !== undefined) lines.push(name + " ×" + mod.times);
    } else if ("conditionImmune" in mod) lines.push("Иммунитет " + mod.conditionImmune.map(id=>states[id].name).join(", "));
    else if ("mode" in mod && (mod.mode === "advantage" || mod.mode === "disadvantage"))
      lines.push(mod.mode === "advantage" ? "Преимущество" : "Помеха");
  }
  return [...new Set(lines)];
}
