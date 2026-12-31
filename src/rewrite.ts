// Та же запись с другими числами: ячейка выше, сложность и бонусы конкретного заклинателя. Всё, кроме чисел, остаётся как было.
import type { Amount, Check, DamageType, Dice, Effect, Hazard, Imposed, Mechanic, Mod, Outcome, Placed, Reach, Until, Upcast } from "./mechanic.js";

/** Ветка выбирается после подстановки ячейки и сложности, до разбора урона и прочих последствий. */
export function outcomeFor({ outcome, alt }: Pick<Mechanic, "outcome" | "alt">, chosen: Readonly<Record<string, string>> = {}): Outcome {
  for (const [key, by] of Object.entries(alt ?? {})) {
    const value = chosen[key];
    if (value === undefined || !Object.hasOwn(by, value)) continue;
    const branch = by[value]!, orders = outcome.always?.find(e => e.kind === "place")?.what.orders;
    // Если приказ повторяет этот вариант, место и после выбора сохраняет все приказы.
    // У прежних записей в каждой ветке свой полный список.
    if (!branch.always || !orders?.some(o => o.outcome.always?.some(e =>
      e.kind === "place" && e.again?.key === key && e.again.value === value))) return branch;
    return { ...branch, always: branch.always.map(e =>
      e.kind === "place" && !e.what.orders ? { ...e, what: { ...e.what, orders } } : e) };
  }
  return outcome;
}

/** Действие с проверкой и сроком выбранного варианта: «Внимательный взгляд» ищет Внимательностью или Анализом. */
export function chosenWay(act: Mechanic, chosen: Readonly<Record<string, string>>): Mechanic {
  return Object.entries(act.ways ?? {}).reduce((one, [key, by]) => ({ ...one, ...by[chosen[key]!] }), act);
}

// ── Обход записи ──
/** Заменить каждое последствие, в том числе внутри вложенных проверок. */
export const mapOutcome = (outcome: Outcome, change: (e: Effect) => Effect[]): Outcome => Object.fromEntries(Object.entries(outcome).map(([key, list]) =>
  [key, list.flatMap(e => change(inner(e, o => mapOutcome(o, change))))]));
/** Последствие, у которого внутри свой исход: проверка, второй круг, ветвь, таблица. */
function inner(e: Effect, map: (o: Outcome) => Outcome): Effect {
  const list = (effects: Effect[]) => map({ always: effects }).always!;
  if (e.kind === "check" || e.kind === "around") return { ...e, outcome: map(e.outcome) };
  if (e.kind === "if") return { ...e, then: list(e.then), ...(e.else ? { else: list(e.else) } : {}) };
  return e.kind === "table" ? { ...e, rows: e.rows.map(row => ({ ...row, effects: list(row.effects) })) } : e;
}
/** Заменить проверки исхода и всего, что он накладывает. change — остальные числа последствия. */
export function mapChecks(outcome: Outcome, check: (c: Check) => Check, change: (e: Effect) => Effect = e => e): Outcome {
  return mapOutcome(outcome, one => { const e = change(one); return [e.kind === "check" || e.kind === "around" && e.check ? { ...e, check: check(e.check!) } : e.kind === "apply" ? { ...e, effect: mapImposed(e.effect, check, change) } : e]; });
}
export function mapImposed(effect: Imposed, check: (c: Check) => Check, change?: (e: Effect) => Effect): Imposed {
  const { tick, retry, escape, count, onEnd, reacts } = effect, list = (effects: Effect[]) => mapChecks({ always: effects }, check, change).always!;
  const after = effect.afterHit;
  return { ...effect, ...(after ? { afterHit: { ...(after.check ? { check: check(after.check) } : {}), outcome: mapChecks(after.outcome, check, change) } } : {}),
    ...(tick ? { tick: { ...tick, outcome: list(tick.outcome) } } : {}), ...(retry ? { retry: { ...retry, check: check(retry.check), ...(retry.fail && { fail: list(retry.fail) }) } } : {}),
    ...(escape?.check ? { escape: { ...escape, check: check(escape.check) } } : {}), ...(count ? { count: { ...count, then: list(count.then), ...(count.onSuccess && { onSuccess: list(count.onSuccess) }) } } : {}), ...(onEnd ? { onEnd: list(onEnd) } : {}),
    ...(reacts ? { reacts: reacts.map(one => ({ ...one, outcome: list(one.outcome) })) } : {}) };
}
/** Заменить опасности места и приказы предмету. */
export function mapPlaced(what: Placed, change: (h: Hazard) => Hazard, order: (m: Mechanic) => Mechanic): Placed {
  // Что достаётся тем, кого место уже держит, меняется тем же правилом, что и исход.
  const hazard = (h: Hazard): Hazard => ({ ...change(h), ...(h.also ? { also: hazard(h.also) } : {}), ...(h.held ? { held: change({ outcome: { always: h.held } }).outcome.always! } : {}) });
  const reach = <T extends Reach>(r: T): T => Object.fromEntries(Object.entries(r).map(([key, v]) => [key, typeof v === "object" && "outcome" in v ? hazard(v) : v])) as T;
  return { ...what, ...(what.burst && { burst: { ...what.burst, hazard: hazard(what.burst.hazard) } }),
    ...(what.inside ? { inside: reach(what.inside) } : {}), ...(what.near ? { near: reach(what.near) } : {}), ...(what.orders ? { orders: what.orders.map(order) } : {}), ...(what.ruins ? { ruins: mapPlaced(what.ruins, change, order) } : {}) };
}
/** Число, которое зависело от участника, когда value уже известно: «1к8 + модификатор». */
export function valued(a: Extract<Amount, { of: unknown }>, value: number): Dice {
  const { n, d, plus = 0 } = a.plus ?? { n: 0, d: 1 };
  return { n, d, plus: Math.floor(value * (a.times ?? 1)) + plus };
}

// ── Ячейка выше ──
/** Прибавка к записанному. lasts не прибавляется, а заменяет срок. */
interface Gain { dice?: Dice; count?: number; flat?: number; size?: number; uses?: number; lasts?: Until[]; type?: DamageType | { choose: string } }
/** Числа одного действия: base — круг, с которого считают, step — ключ ступени: круг ячейки, у заговора уровень героя. */
interface Rise { base: number; power: number; step: number }
function gainOf(upcast: Upcast | undefined, { base, power, step }: Rise): Gain {
  if (!upcast) return {};
  if ("at" in upcast) return upcast.at[Math.max(...Object.keys(upcast.at).map(Number).filter(n => n <= step))] ?? {};
  const times = Math.floor(Math.max(0, Math.min(power, upcast.upTo ?? power) - base) / upcast.per), { dice, count = 0, flat = 0, size = 0, uses = 0 } = upcast;
  return times ? { count: count * times, flat: flat * times, size: size * times, ...(uses && { uses: uses * times }), ...(dice ? { dice: { ...dice, n: dice.n * times, plus: (dice.plus ?? 0) * times } } : {}), ...(upcast.type ? { type: upcast.type } : {}) } : {};
}
/** Сложить с костями той же величины. undefined — в одно число не сложить. */
function sum(a: Amount, { n, d, plus = 0 }: Dice): Amount | undefined {
  if ("fixed" in a) return { n, d, plus: a.fixed + plus };
  if ("of" in a) { const more = a.plus ? sum(a.plus, { n, d, plus }) as Dice | undefined : { n, d, plus }; return more && { ...a, plus: more }; }
  return n && a.n && a.d !== d ? undefined : { n: a.n + n, d: a.n ? a.d : d, plus: (a.plus ?? 0) + plus };
}
const dieOf = (a: Amount): number | undefined => "n" in a ? a.n || a.d > 1 ? a.d : undefined : "of" in a && a.plus && (a.plus.n || a.plus.d > 1) ? a.plus.d : undefined;
type Struck = Effect & { kind: "damage" };
/** XGE RU, с. 159. Кость меняется после прибавки за уровень. Временные хиты не восполняют потерянные. */
export function woundDice(e: Struck, hp?: { current: number; max: number }): Struck {
  const d = e.wounded;
  return !d || !hp || hp.current >= hp.max ? e : { ...e, parts: e.parts.map(p => "n" in p.dice ? { ...p, dice: { ...p.dice, d } } : p) };
}
/** Прибавка к урону идёт к костям той же величины, а если таких в действии нет — к первой части. */
function more(e: Struck, { dice, flat, type }: Gain, matched: boolean): Struck {
  if (dice && type) return { ...e, parts: [...e.parts, { dice, type }] };
  const parts = [...e.parts], at = matched ? parts.findIndex(p => dieOf(p.dice) === dice!.d) : 0;
  const add = (i: number, by: Dice) => { const total = sum(parts[i]!.dice, by); if (total) parts[i] = { ...parts[i]!, dice: total }; else parts.push({ ...parts[i]!, dice: by }); };
  if (dice && at >= 0) add(at, dice);
  if (flat) add(Math.max(0, at), { n: 0, d: 1, plus: flat });
  return { ...e, parts };
}

function raiseImposed(effect: Imposed, upcast: Upcast | undefined, rise: Rise, list: (effects: Effect[]) => Effect[]): Imposed {
  const { flat = 0, dice, lasts, uses } = gainOf(upcast, rise);
  const grown = (m: Mod): Mod => "stat" in m && m.flat && flat ? { ...m, flat: m.flat + flat } : "to" in m && m.flat && flat ? { ...m, flat: m.flat + flat }
    : "weapon" in m && m.weapon.shot && dice?.d === m.weapon.shot.dice.d ? { ...m, weapon: { ...m.weapon, shot: { ...m.weapon.shot, dice: { ...m.weapon.shot.dice, n: m.weapon.shot.dice.n + dice.n } } } }
    : "onHit" in m && dice?.d === m.onHit.dice.d ? { ...m, onHit: { ...m.onHit, dice: { ...m.onHit.dice, n: m.onHit.dice.n + dice.n } } } : "onHit" in m && !m.onHit.dice.n && flat ? { ...m, onHit: { ...m.onHit, dice: { ...m.onHit.dice, plus: (m.onHit.dice.plus ?? 0) + flat } } } : m;
  const up = { ...effect, mods: effect.mods.map(grown), until: (lasts ?? effect.until).map(u => uses && "uses" in u ? { uses: u.uses + uses } : u) };
  const { tick, count, onEnd, reacts, acts, drives, retry, afterHit } = up;
  // Растут либо кости самого попадания, либо то, что идёт за ним: «Палящая кара» и «Град шипов», PHB RU, с. 255 и 220.
  const after = afterHit && !effect.mods.some(m => "onHit" in m && dice?.d === m.onHit.dice.d) ? Object.fromEntries(Object.entries(afterHit.outcome).map(([side, effects]) => [side, list(effects)])) : undefined;
  return { ...up, ...(retry?.fail && { retry: { ...retry, fail: list(retry.fail) } }), ...(tick ? { tick: upcast && "now" in upcast ? tick : { ...tick, outcome: list(tick.outcome) } } : {}), ...(count ? { count: { ...count, then: list(count.then), ...(count.onSuccess && { onSuccess: list(count.onSuccess) }) } } : {}), ...(onEnd ? { onEnd: list(onEnd) } : {}),
    ...(reacts ? { reacts: reacts.map(one => ({ ...one, outcome: list(one.outcome) })) } : {}), ...(acts ? { acts: acts.map(one => lift(one, upcast, rise)) } : {}), ...(drives ? { drives: upcast && "now" in upcast ? drives : drives.map(one => lift(one, upcast, rise)) } : {}), ...(after ? { afterHit: { ...afterHit, outcome: after } } : {}) };
}
/** Опасности места: что бьёт внутри и рядом. */
const hazardsOf = (what: Placed): Hazard[] => [what.inside, what.near, what.ruins?.inside].flatMap(reach => Object.values(reach ?? {}).filter((v): v is Hazard => typeof v === "object" && "outcome" in v));
/** Есть ли в исходе кости урона этой величины, в том числе в том, что он накладывает и ставит. */
function deals(o: Outcome, die: number): boolean {
  let found = false;
  mapOutcome(o, e => {
    const inner = e.kind === "place" ? hazardsOf(e.what).map(h => h.outcome) : e.kind === "apply" ? [{ always: [...e.effect.tick?.outcome ?? [], ...e.effect.retry?.fail ?? []] }] : [];
    found ||= (e.kind === "damage" && e.parts.some(p => dieOf(p.dice) === die)) || inner.some(v => deals(v, die));
    return [e];
  });
  return found;
}
/** Один расчёт и для ручного наложения, и для полного заклинания. */
function liftOutcomes(upcast: Upcast | undefined, rise: Rise, outcomes: Outcome[], growSummons: boolean) {
  const gain = gainOf(upcast, rise), { dice, count = 0, flat = 0, size = 0, lasts } = gain;
  const matched = !!dice && outcomes.some(o => deals(o, dice.d));
  const all = (o: Outcome) => mapOutcome(o, change), list = (effects: Effect[]) => all({ always: effects }).always!;
  // Доля полученного урона уже выросла вместе с уроном.
  const plus = (a: Amount) => "of" in a && a.of === "dealt" ? a : sum(a, { ...(dice ?? { n: 0, d: 1 }), plus: (dice?.plus ?? 0) + flat }) ?? a;
  const after = (what: Placed): Placed => {
    const own = upcast && "ruins" in upcast ? upcast.ruins : undefined;
    const [one] = own && "per" in upcast! ? liftOutcomes({ per: upcast.per, dice: own }, rise, [{ always: [{ kind: "place", what }] }], false).list([{ kind: "place", what }]) : [];
    return one?.kind === "place" ? one.what : what;
  };
  const lifted = (what: Placed, mapped = mapPlaced(what, h => ({ ...h, outcome: all(h.outcome) }), v => lift(v, upcast, rise))): Placed => ({ ...mapped,
    ...("shape" in what.cells && size ? { cells: { ...what.cells, size: what.cells.size + size } } : {}),
    // PHB RU, с. 225. Боеприпасов в земле становится больше.
    ...(what.charges !== undefined && count ? { charges: what.charges + count } : {}),
    // PHB RU, с. 281. За каждый круг выше растёт и круг, который не проходит.
    ...(flat && mapped.inside?.while?.some(m => "blocksUpTo" in m) ? { inside: { ...mapped.inside, while: mapped.inside.while.map(m => "blocksUpTo" in m && m.blocksUpTo !== "all" ? { blocksUpTo: m.blocksUpTo + flat } : m) } } : {}), ...(lasts ? { until: lasts } : {}), ...(what.ruins ? { ruins: after(what.ruins) } : {}) });
  const change = (e: Effect): Effect[] => {
    if (e.kind === "damage") return [dice || flat ? more(e, gain, matched) : e];
    if (e.kind === "heal" || e.kind === "temp" || e.kind === "hpMax") return [dice || flat ? { ...e, dice: plus(e.dice) } : e];
    if (e.kind === "share") return [dice || flat ? { ...e, pool: plus(e.pool) } : e];
    if (e.kind === "pool") return [{ ...e, dice: plus(e.dice) as Dice, effect: raiseImposed(e.effect, upcast, rise, list) }];
    if (e.kind === "apply") return [{ ...e, effect: raiseImposed(e.effect, upcast, rise, list) }];
    if (e.kind === "place") return [{ ...e, what: lifted(e.what) }];
    // TCE RU, с. 108–114. Показатели духа и число его атак считают от круга ячейки.
    if (e.kind === "summon" && e.grows && e.body) {
      const { ac = 0, hp = 0, damage, attacks, from } = e.grows, up = Math.max(0, rise.power - from), body = e.body, own = (body.hp.own ?? 0) + hp * up, plus: Gain = { flat: up };
      return [{ ...e, body: { ...body, ac: body.ac + ac * up, hp: { dice: { n: 0, d: 1, plus: own }, own }, acts: body.acts.map(one => lift(one, undefined, rise)) }, ...(attacks && { again: Math.max(1, Math.floor(rise.power / 2)) }),
        ...(damage && up && e.orders && { orders: e.orders.map(one => ({ ...one, outcome: mapOutcome(one.outcome, v => [v.kind === "damage" ? more(v, plus, false) : v.kind === "heal" ? { ...v, dice: sum(v.dice, { n: 0, d: 1, plus: up }) ?? v.dice } : v]) })) }) }];
    }
    // PHB RU, с. 217, 249, 264. Ячейка выше зовёт больше существ.
    if (e.kind === "summon" && (e.times || e.adds)) {
      const times = Math.max(1, ...Object.entries(e.times ?? {}).filter(([level]) => +level <= rise.power).map(([, n]) => n)), more = e.adds ? Math.floor((e.adds.remainder ?? 0) + e.adds.n * Math.max(0, rise.power - e.adds.from)) : 0;
      return [e.like !== undefined ? { ...e, grown: { times, more } } : { ...e, count: { ...e.count, plus: (e.count.plus ?? 0) * times + more } }];
    }
    // Целей у призыва нет, поэтому прибавка достаётся числу существ.
    return [e.kind === "summon" && count && growSummons ? { ...e, count: { ...e.count, plus: (e.count.plus ?? 0) + count } } : e];
  };
  return { all, list, count, size, lasts };
}

/** Мастер может наложить эффект вручную. Внутри растут и кости урона в начале хода. */
export function effectAt(known: { effect: Imposed; level: number; upcast?: Upcast }, slot = known.level): Imposed {
  const { effect, upcast, level } = known;
  if (!upcast) return effect;
  const rise = { base: level, power: slot, step: slot };
  const { list } = liftOutcomes(upcast, rise, [{ always: [{ kind: "apply", effect }] }], false);
  return raiseImposed(effect, upcast, rise, list);
}

/** Приказ предмету растёт от своей прибавки, а без неё — от прибавки заклинания. */
function lift(m: Mechanic, inherited: Upcast | undefined, rise: Rise): Mechanic {
  const { upcast: own, ...rest } = m, { target } = m;
  const outcomes = [m.outcome, ...Object.values(m.alt ?? {}).flatMap(by => Object.values(by))];
  const { all, count, size, lasts } = liftOutcomes(own ?? inherited, rise, outcomes, target.kind !== "creature");
  return { ...rest, outcome: all(m.outcome), ...(m.alt ? { alt: Object.fromEntries(Object.entries(m.alt).map(([key, by]) => [key, Object.fromEntries(Object.entries(by).map(([id, o]) => [id, all(o)]))])) } : {}),
    ...(m.lasts && lasts ? { lasts } : {}), target: target.kind === "creature" ? { ...target, count: target.count + count } : target.kind === "area" ? { ...target, size: target.size + size } : target };
}
/** Запись с учётом ячейки выше и уровня героя: кости, число целей, срок, в том числе внутри place, orders и pool. */
export function raise(m: Mechanic, power: number, level: number): Mechanic {
  const base = m.cost.find(c => "slot" in c)?.slot ?? m.spell?.level ?? power;
  return lift(m, undefined, { base, power, step: base ? power : level });
}
