import { isExhaustion } from "../data/states.js";
import type { ActiveEffect, Until } from "../mechanic.js";
import { oldEffects, oldConcentration, oldForms } from "../skills/old-numbers.js";
import { ref, type Book } from "./book.js";
import { clone } from "./changes.js";
import { impose } from './impose.js';
import { importForm } from "./bodies.js";
import { own, type Binding, type Expiry, type Picked, type State } from "./world.js";

/** Лист хранит наложения героя своими строками. Здесь они входят в мир Core, когда героя приносят
 * файлом или считают дома. Прежние бои и их места на карте не переводятся. */
export interface Former { character?: string; round: number; effects: readonly ActiveEffect[] }
const keyOf = (s: string) => s.replace(/^(?:spell|act|skill|effect|zone|condition):/, "").replace(/#\d+$/, "");
function duration(state: State, one: ActiveEffect, old: Former, source: string, bearer: string): Expiry[] {
  const { turn } = state.clock;
  const passed = Math.max(0, old.round - one.since.round);
  function expiry(u: Until): Expiry[] {
    if ("rest" in u) return [{ rest: u.rest }];
    if ("minutes" in u) return [{ owner: source, edge: "start", rounds: Math.max(1, Math.ceil(10 * u.minutes) - passed), ...(u.minutes > 1 && {long:true as const}), fromTurn: turn }];
    if ("edge" in u) {
      const owner = u.edge.of === "source" ? source : bearer;
      const edge = u.edge.at === "turnEnd" ? "end" : "start";
      return [{ owner, edge, fromTurn: turn + ("skip" in u && !passed && one.since.turn === state.clock.current ? u.skip : 0),
        ...("rounds" in u && { rounds: Math.max(1, u.rounds - passed), ...(u.rounds > 10 && {long:true as const}) }) }];
    }
    return [];
  }
  return one.until.flatMap(expiry);
}
function choices(book: Book, one: ActiveEffect, origin?: string): Picked {
  // В v1 ключом мог быть тип варианта (например, характеристика).
  // Связываем его только при однозначном выборе у самого заклинания.
  const spell = origin && one.chosen && book.of("spell", origin);
  if (spell) {
    const picks = Object.fromEntries(Object.entries(one.chosen!).map(([k, v]) => [k, [v]]));
    const match = impose(spell, picks, one.power);
    if (match) return match.picks;
  }
  const result: Picked = {};
  for (const [id, answer] of Object.entries(one.chosen ?? {})) {
    const choice = book.of("choice", "choice:" + keyOf(id));
    const row = choice?.from.find(o => o.id === answer || ref(o) === answer);
    if (choice && row) result[ref(choice)] = [ref(row)];
  }
  return result;
}
// Один формат сохраняет правило отдельно от ключа, другой оставлял его в номере рисунка.
function possible(one: ActiveEffect) {
  const ids = [one.key, one.rule, one.art].filter((s): s is string => !!s).map(keyOf);
  return Array.from(new Set(ids));
}
function find(book: Book, one: ActiveEffect) {
  for (const key of possible(one)) {
    const suffixes = [...Object.values(one.chosen ?? {}), ...one.conditions];
    for (const candidate of [...suffixes.map(v => key + "-" + v), own(oldEffects, key), key, key.replaceAll(":", "-")]) {
      if (candidate && book.of("effect", "effect:" + candidate)) return "effect:" + candidate;
    }
  }
}
export function importEffects(book: Book, before: State, old: Former): { state: State; missing: string[] } {
  const state = clone(before), missing = new Set<string>();
  const { actors, active, clock } = state;
  const effects = new Map(old.effects.map(e => [e.uid, e]));
  for (const one of old.effects) {
    const hold = one.key === oldConcentration;
    const concentration = hold ? one.uid : one.concentration;
    const link = concentration ? effects.get(concentration) : undefined;
    // Имя из листа не может назначить наложение другому участнику,
    // даже если совпадёт с его номером.
    const fromFile = old.character === one.on;
    const source = fromFile ? one.on : one.from ?? link?.from ?? link?.on ?? one.on;
    const bearer = one.on;
    if (!source || !bearer || !own(actors, source) || !own(actors, bearer)) { missing.add(one.name); continue; }
    if (isExhaustion(one)) {
      actors[bearer]!.exhaustion = one.power;
      continue;
    }
    const origin = possible(one).flatMap(k => ["spell:" + k, "skill:" + k]).find(k => book.action(k));
    const focus = concentration ?? (one.until.some(u => "concentration" in u) ? one.uid : undefined);
    const base: Omit<Binding, "ref" | "origin"> = {
      ...(fromFile && one.from !== source && { importedFrom:one.from ?? null }),
      key: one.uid, source, bearer, slot: one.power, power: one.power, choices: choices(book, one, origin),
      ...(one.chosen?.arms && actors[bearer]!.items.some(i => i.id === one.chosen!.arms) ? { item:one.chosen.arms } : {}),
      stacks: 1, created: clock.turn, cast: focus ?? one.uid, ...(focus && { focus }),
      expiry: duration(state, one, old, source, bearer), ...(one.zone && { parent: one.zone }),
      ...(one.hide === "gm" && { hidden: true }),
    };
    if (hold) {
      if (!origin && !old.effects.some(a => a.concentration === one.uid)) { missing.add(one.name); continue; }
      if (origin) active.push({ ...base, kind: "spell", ref: origin, origin });
    } else if (one.form) {
      const form = book.of("form", "form:" + oldForms[one.form.kind]);
      const creature = book.creatures.get(one.form.id) ?? book.creatures.get("creature:" + one.form.id);
      if (!form || !creature) { missing.add(one.name); continue; }
      const u = actors[bearer]!;
      active.push({ ...base, ...importForm(u, creature, form, one.form.current, one.form.max),
        ref: ref(form), kind: "form", origin: origin ?? ref(form) });
    } else {
      const effect = find(book, one);
      const refs = effect ? [effect] : Array.from(new Set(one.conditions.map(k => "effect:" + k))).filter(k => book.of("effect", k));
      if (!refs.length) { missing.add(one.name); continue; }
      for (const [i, id] of refs.entries()) {
        const limit = book.of("effect", id)?.stacks;
        active.push({ ...base, kind: "effect", ref: id, origin: origin ?? id, key: i ? one.uid + "/" + i : one.uid,
          stacks: typeof limit === "number" ? Math.max(1, Math.min(limit, one.power)) : 1 });
      }
    }
    if (focus) actors[source]!.focus = focus;
  }
  return { state, missing: [...missing] };
}
