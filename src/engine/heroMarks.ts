import { paused } from "./sources.js";
import { openField } from "./arena.js";
import { focusOf } from "./life.js";
import { exhaustion } from "../data/states.js";
import { exhaustionOf, isExhaustion } from "./exhaustion.js";
import { actor } from "./world.js";
import { arena } from "./arena.js";
import { Run } from "./runtime.js";
import { seed } from "./frame.js";
import { amount } from "./numbers.js";
import { signsOf } from "./signs.js";
import { stats, conditions, type Effect } from "../skills/kit/index.js";
import type { Book } from "./book.js";
import type { Active, State } from "./world.js";
import type { ActiveEffect, Condition, Until } from "../mechanic.js";

export function states(effect?: Effect): Condition[] {
  if (!effect) return [];
  const id = Object.entries(conditions).find(([, e]) => e === effect)?.[0];
  const list = effect.with.flatMap(states);
  if (id && id !== 'surprised') list.unshift(id as Condition);
  return list;
}

/** В файле v1 максимум включает временные хиты «Подмоги» (PHB RU, с. 257).
 * Сохраняем размер сдвига исходной шкалы в обе стороны. Само заклинание,
 * в том числе повышение от ячейки, определяет число. */
export function healthMark(book: Book, e: ActiveEffect): ActiveEffect {
  if (e.mods.some(m => "stat" in m && m.stat === "hpMax")) return e;
  const effects = book.of("effect","effect:" + e.key)?.mods ?? [];
  const gain = effects.find(m => m.m === "num" && m.what === stats.hp && m.by === "add");
  if (!gain || gain.m !== "num" || !effects.some(m => m.m === "num" && m.what === stats.maxHp && m.n === gain.n)) return e;
  const r = new Run(arena(book,[actor("self")]),{},true);
  const flat = amount({ ...seed(r,"self"),slot:e.power },gain.n);
  return { ...e, mods:[...e.mods,{stat:"hpMax", flat}] };
}

/** Только подписи для отрисовки. Кости, сложность и числовые поправки остаются на сервере. */
export function badge(book: Book, a: Active, now: number, turn: number, visible?: ReadonlySet<string>): ActiveEffect {
  const record = book.get(a.ref) ?? book.get(a.origin);
  const list = states(book.of('effect', a.ref));
  const status = list[0] && conditions[list[0]] === record;
  const source = a.provenance ?? a.source;
  const until = a.expiry.flatMap((e): Until[] => {
    if (e.rest && e.rest !== 'dawn') return [{ rest: e.rest }];
    const edge = { at: e.edge === 'end' ? 'turnEnd' as const : 'turnStart' as const,
      of: e.owner === a.source ? 'source' as const : 'target' as const };
    if (e.rounds !== undefined) return [{ edge, rounds: e.rounds }];
    if (e.edge) return [{ edge, skip: (e.fromTurn ?? 0) > turn ? 1 : 0 }];
    return [];
  });
  return {
    key: record?.id ?? a.ref, uid: a.key, on: a.bearer, name: record?.name ?? 'Эффект',
    art: status ? 'condition:' + list[0] : a.origin.replace(/^skill:/, 'feature:'),
    rule: a.origin.replace(/^spell:/, '').replace(/^skill:/, 'feature:'),
    ...(a.hidden && { hide: 'gm' }), ...(a.importedFrom !== undefined ? a.importedFrom && { from:a.importedFrom } :
      !visible || visible.has(source) ? { from: source } : {}),
    ...(a.focus && { concentration: a.focus }), conditions: list, mods: [], until: until.length ? until : [{ manual: true }],
    since: { round: now, turn: '', n: a.created }, power: a.slot,
  };
}

/** Когда задана видимость, прочие источники можно показать только через
 * предоставленный столом фильтр. По умолчанию такие записи закрыты. */
export function heroMarks(book: Book, state: State | undefined, id: string, now: number, visible?: ReadonlySet<string>,
  masked?: (effect: ActiveEffect) => ActiveEffect | undefined): ActiveEffect[] {
  if (!state) return [];
  const check = new Run({book,state,map:openField},{},true);
  const rows: ActiveEffect[] = [];
  const hold = focusOf(state, id);
  if (hold?.focus && (!visible || !hold.hidden)) {
    const info = badge(book, hold, now, state.clock.turn);
    rows.push({ ...info, key: 'concentration', uid: hold.focus, on: id, from: id, conditions: [] });
  }
  const level = exhaustionOf(state, id);
  if (level) {
    const { key, art, name, power } = exhaustion(level);
    rows.push({ key, art, name, power, uid: 'exhaustion:' + id, on: id, conditions: [], mods: [],
      since: { round: now, turn: '', n: 0 }, until: [{ manual: true }] });
  }
  for (const a of state.active) {
    if (a.bearer !== id || a.kind === 'zone' || isExhaustion(a) || (hold && a.kind === 'spell' && a.focus === hold.focus)) continue;
    if (visible && a.hidden) continue;
    const effect = badge(book, a, now, state.clock.turn, visible);
    const asleep = paused(check,a);
    if (effect.conditions.length && asleep) effect.conditions=[];
    // Само состояние уже стоит в списке состояний. Знаки читают только хозяин наложения и мастер:
    // остальным стол отдаёт обезличенную строку без них.
    const signs = asleep ? [] : signsOf(check,a).filter(s => s.kind !== "state" || s.off || !effect.conditions.includes(s.id));
    if (signs.length) effect.signs = signs;
    const spec = book.of("effect",a.ref);
    if (spec?.sort === "debuff") effect.foul = true;
    if (spec?.mods.some(m => m.m === "away")) effect.away = true;
    if (!visible || (a.provenance ?? a.source) === id) {
      if (a.item && a.source === id && state.actors[id]?.items.some(i=>i.id === a.item)) effect.chosen = {arms:a.item};
      rows.push(healthMark(book,effect));
      continue;
    }
    const exposed = masked?.(effect);
    if (exposed) rows.push(exposed);
  }
  return rows;
}
