// Одна сборка на весь прогон. Подмешивать записи из другого дерева нельзя:
// исполнитель сравнивает объекты словаря и связывает ими владельцев.
import { resolve as absolute } from "node:path";
import { pathToFileURL } from "node:url";

const directory = process.env.BATTLE_BUILD
  ? pathToFileURL(absolute(process.env.BATTLE_BUILD) + "/") : new URL("../../dist/", import.meta.url);
export const load = path => import(new URL(path + ".js", directory));
export const { library, monster, loadout } = await load("engine/library");
export const { arena } = await load("engine/arena");
export const { actor, freshTurn } = await load("engine/world");
export const { ref } = await load("engine/book");
export const { applyChanges } = await load("engine/changes");
export const { resolve } = await load("engine/battle");
export const { Run, validAnswer } = await load("engine/runtime");
export const { sources, mods, widthOf } = await load("engine/sources");
export const { value, statSpeed } = await load("engine/value");
export const { cards, forecast } = await load("engine/forecast");
export const { openWorld, redact } = await load("engine/public");
export const { gearOf, ammoType, ownItems } = await load("engine/gear");
export const { continuation } = await load('engine/events');
export const { request, handAttack } = await load("engine/use");
export const { prices, attackCount } = await load("engine/price");
export const { Pause } = await load("engine/runtime");
export const kit = await load("skills/kit/index");
export const book = library();
export const at = (x, y = 0) => ({ x, y });
export const copy = o => JSON.parse(JSON.stringify(o));
export const rollDice = q => q.plan?.groups.flatMap(group => group.dice) ??
  Array.from({ length: q.count }, () => ({ d: q.sides }));
export const list = v => v == null ? [] : [v].flat();
export function add(map, key, row) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(row);
}
