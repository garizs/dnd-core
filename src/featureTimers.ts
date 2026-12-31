// Одни и те же часы при передаче, применении карточки за столом и возвращении домой.
import { intervention, featureTimers, type FeatureTimer, type TimerOwner } from "./data/featureTimers.js";
import { lastRound } from "./influence.js";
import type { Resource } from "./resources.js";
import type { Sheet } from "./derive.js";
import type { ActiveEffect, Effect, Imposed } from "./mechanic.js";
export { intervention };

type Table = Extract<Effect, { kind: "table" }>;
/** Общая граница строки таблицы для листа, действия и повторного броска. */
export function rolledRow({ die, rows }: Table, face: number) {
  return Number.isInteger(face) && face >= 1 && face <= die ? rows.find(r => face <= r.upTo) : undefined;
}
export function levelTable(rule: typeof intervention, level: number): Table {
  const { key, die, automatic, first, success, failure } = rule;
  const effect = timedFeature(key, { int: 0, features: new Set() })!;
  const upTo = level >= automatic ? die : level < first ? 0 : level;
  return { kind: "table", die, rows: [
    { upTo, name: success, effects: [{ kind: "apply", effect }] },
    { upTo: die, name: failure, effects: [] },
  ] };
}
/** Старый лист указывает уровень класса только у связанного канала. Не заменяем его уровнем героя. */
export function rollLevel(card: { id: string; made?: { level: number } }, cards?: readonly { id: string; channel?: number }[]) {
  const rule = levelRolls.get(card.id);
  return rule ? cards?.find(c => c.id === rule.channel)?.channel ?? card.made?.level ?? 0 : card.made?.level;
}
const levelRolls = new Map([[intervention.key + "#0", intervention]]);
export const levelRoll = (id: string) => levelRolls.get(id);

/** Проверяем и старую карточку: уровень, действие и ровно одну единицу её запаса. */
export function validLevelRoll(card: { id: string; made?: { level: number }; economy: string; cost: { res: string; n: number; most?: number; pact?: number } | { slot: number } | null },
    owner: { level: number; abilities: readonly { id: string; channel?: number }[]; resources: readonly Omit<Resource, "name">[] }) {
  const rule = levelRoll(card.id);
  if (!rule) return true;
  const level = rollLevel(card, owner.abilities)!, cost = card.cost;
  return level >= rule.first && level <= owner.level && (!card.made || level === card.made.level)
    && card.economy === "action" && !!cost && "res" in cost && cost.res === rule.cooldown && cost.n === 1 && !cost.pact && !cost.most
    && owner.resources.some(r => r.id === cost.res && !r.unlimited && r.max === 1 && r.reset === "long" && r.used === 0);
}

export const timerLeft = (rule: FeatureTimer, until: number | undefined, elapsed = 0) =>
  Math.min(rule.minutes * 60, Math.max(0, (until ?? 0) - elapsed));

/** Собственные сроки. Чужое одноимённое наложение не меняет запас героя. */
export function heldPools(effects: readonly ActiveEffect[] = [], at?: { round: number; minutes: number }) {
  const pools = new Set<string>();
  for (const e of effects) {
    const pool = e.on === e.from && featureTimer(e.key)?.cooldown;
    if (pool && (!at || lastRound(e) > at.round + at.minutes * 10)) pools.add(pool);
  }
  return pools;
}
/** До окончания срока и правка листа, и отдых должны сохранить потраченный запас. */
export function restoredEarly(held: ReadonlySet<string>, resources: readonly Pick<Resource, "id" | "used" | "max" | "unlimited">[]) {
  for (const id of held) if (!resources.some(r => r.id === id && !r.unlimited && r.used === r.max && r.max > 0)) return true;
  return false;
}

export const featureTimer = (key: string): FeatureTimer | undefined => Object.hasOwn(featureTimers, key) ? featureTimers[key] : undefined;
export const timedSwitches = Object.entries(featureTimers).flatMap(([key, t]) => t.toggle ? [{ key, toggle: t.toggle }] : []);
/** seconds — сколько осталось на часах листа. Если лист сохранил только переключатель, берём обычный срок. */
export function timedFeature(key: string, owner: TimerOwner, seconds?: number): Imposed | undefined {
  const t = featureTimer(key);
  if (!t || (seconds !== undefined && !(seconds > 0))) return;
  const minutes = seconds === undefined ? t.minutes : Math.min(t.minutes, seconds / 60);
  return { key, name: t.name, art: t.art ?? "feature:" + key, conditions: [], mods: t.mods(owner),
    until: t.mind ? [{ minutes }, { incapacitated: true }] : [{ minutes }] };
}

/** Ограничение проверяется на надетом снаряжении, без оглядки на навык владения доспехом. */
export function incompatibleGear(key: string | undefined, items: Sheet["items"]): boolean {
  return !!(key && featureTimer(key)?.lightOnly) && items.some(({ item, base }) => item.equipped && base?.armor && base.armor.cat !== "light");
}
export const twoHandedAttack = (uid: string, items: Sheet["items"]) =>
  items.some(({ item, base }) => item.uid === uid && (item.twoHanded || base?.weapon?.props.includes("two-handed")));

type Vial = { uid: string; kind: number };
const row = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object";
function batch(source: unknown): Vial[] | undefined {
  if (!row(source) || !row(source.profiles) || !row(source.profiles.artificer)) return;
  const { elixirs = [] } = source.profiles.artificer;
  if (Array.isArray(elixirs) && elixirs.length <= 80 && elixirs.every(v => row(v) && typeof v.uid === "string"
    && typeof v.kind === "number" && Number.isInteger(v.kind) && v.kind >= 1 && v.kind <= 6)) return elixirs;
}

/** TCE RU, с. 14. Сверяем расход одной склянки, включая несколько одинаковых в стопке.
 * Телефон сообщает только о том, что выпил сам герой. Числа и срок ставит стол. */
export function drunkElixir(before: unknown, after: unknown, inventory: readonly { uid: string }[]) {
  if (!row(before) || !Array.isArray(before.classes) || !before.classes.some(c => row(c)
    && c.classId === "artificer" && c.subclassId === "alchemist" && typeof c.level === "number" && c.level >= 3)) return;
  const was = batch(before), left = batch(after);
  if (!was || !left || was.length !== left.length + 1) return;
  const same = (a: Vial, b?: Vial) => a.uid === b?.uid && a.kind === b.kind;
  const index = was.findIndex((v, i) => !same(v, left[i])), bottle = was[index];
  if (!bottle || !inventory.some(item => item.uid === bottle.uid) || !left.every((v, i) => same(v, was[i < index ? i : i + 1]))) return;
  return { key: "elixir-" + bottle.kind };
}
