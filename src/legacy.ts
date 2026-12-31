// Старые сохранения в новые наложения. Единственное место вне папки data, где можно смотреть на имя эффекта.
// Старая запись не переписывается: её читают через это преобразование, пока приложение не перейдёт на ActiveEffect целиком.
import { abilities } from "./character.js";
import { condition } from "./mob-words.js";
import { entries } from "./skills/index.js";
import { bindings } from "./engine/impose.js";
import { exhaustion, stateOf } from "./data/states.js";
import { sizes } from "./geometry/grid.js";
import { DAMAGE_TYPES } from "./damageTypes.js";
import type { ActiveEffect, Condition, Imposed, Mechanic, OnField, Placed, Stamp, Until } from "./mechanic.js";

const start: Stamp = { round: 0, turn: "", n: 0 };
const conditionUids = "condition:";
const known = (id: string): id is Condition => !!stateOf(id);

/** Отметки состояний без источника и срока: лист хранит список, стол — флаги. Чужие слова пропускаются.
 *  scope — окончание номера, чтобы отметки двух фигур одной сцены не совпали. */
export function fromConditions(who: string, ids: readonly string[], level = 0, sources: Readonly<Record<string, string>> = {}, scope?: string): ActiveEffect[] {
  const uid = (id: string) => conditionUids + id + (scope === undefined ? "" : ":" + scope);
  const marks = [...new Set(ids)].filter(known).map((id): ActiveEffect => ({ ...condition(id), uid: uid(id), on: who, power: 0, since: start, ...(sources[id] ? { from: sources[id] } : {}) }));
  return level > 0 ? [...marks, { ...exhaustion(level), uid: uid("exhaustion"), on: who, since: start }] : marks;
}
/** Флаги фигуры за столом: { restrained: true, exhaustion: 2 } и страх с известным источником. */
export function fromFlags(who: string, flags: Readonly<Record<string, boolean | number | undefined>>, fearSource?: string | null, scope?: string): ActiveEffect[] {
  const on = Object.keys(flags).filter(k => flags[k] === true);
  return fromConditions(who, fearSource ? [...on, "frightened"] : on, Number(flags.exhaustion) || 0, fearSource ? { frightened: fearSource } : {}, scope);
}

/** Запись vitals.effects листа. Имя заклинания в ней служит номером, поэтому двух одинаковых быть не может. */
export interface OldEffect {
  id: string;
  target: "self" | "other";
  slot: number;
  /** Секунды. Нет — срок определяет мастер. */
  remaining?: number;
  concentration?: boolean;
  condition?: string;
  cast?: number;
  targetName?: string;
  hexAbility?: string;
  flameType?: string;
  featureName?: string;
}
export interface OldHero {
  id: string;
  conditions: readonly string[];
  exhaustion: number;
  effects: readonly OldEffect[];
  /** Состояния, отмеченные вручную, даже если их же даёт заклинание. */
  manual?: readonly string[];
  sources?: Readonly<Record<string, string>>;
}
/** Номер, который получает старая запись. */
export const oldUid = (id: string) => "old:" + id;
export const oldTarget = (name?: string) => "other:" + (name ?? "");

// Ключ прежнего представления для переноса укрытий в старых сохранениях.
const oldAttackScreens = new Set(["arcane-hand:shield"]);
const holdTime = (until: readonly Until[]): Until[] => {
  const time = until.filter(u => "minutes" in u || "rounds" in u);
  return time.length ? time : [{ manual: true }];
};

const initial = new Map(entries.filter(e => "parts" in e).map(e => [e.id,e]));
function legacyRule(id:string): Imposed | undefined {
  const entry = initial.get(id);
  if (!entry || !("parts" in entry)) return;
  for (const part of entry.parts) {
    const binding = bindings([...part.do ?? [], ...part.anyway ?? []])[0];
    if (!binding || binding.what.kind !== "effect") continue;
    const effect = binding.what, lasts = binding.lasts;
    const until: Until[] = [];
    if (lasts?.t === "turn") until.push({ edge:{ of:lasts.of.id === "target" ? "target" : "source",
      at:lasts.edge === "end" ? "turnEnd" : "turnStart" }, skip:lasts.skip });
    const states = effect.sort === "state" ? [effect] : effect.with;
    return { key:effect.id,name:entry.name,art:entry.kind + ":" + entry.id,mods:[],
      conditions:states.map(e=>e.id).filter(known),until };
  }
}

/** Герой старого листа. Чего нет в книге, то остаётся с именем и сроком, но без влияния: Core его не придумывает. */
export function fromHero(hero: OldHero, name: (id: string) => string | undefined = () => undefined, now: Stamp = start): ActiveEffect[] {
  const out: ActiveEffect[] = [];
  for (const old of hero.effects) {
    const base = legacyRule(old.id), uid = oldUid(old.id), since = { ...now, n: old.cast ?? 0 };
    const label = old.featureName ?? base?.name ?? name(old.id) ?? old.id, art = base?.art ?? (old.featureName ? old.id : "spell:" + old.id);
    // Остаток в секундах точнее записанного срока. Граница хода хозяина («Щит») сильнее их обоих.
    const edges = base?.until.filter(u => "edge" in u) ?? [], left: Until[] = old.remaining === undefined ? [] : [{ minutes: old.remaining / 60 }];
    const until: Until[] = edges.length ? edges : left;
    const linked = old.condition && known(old.condition) ? old.condition : undefined, conditions = [...new Set([...base?.conditions ?? [], ...(linked ? [linked] : [])])];
    const chosen = { ...(old.hexAbility ? { ability: old.hexAbility } : {}), ...(old.flameType ? { type: old.flameType } : {}) };
    const held = old.concentration ? oldUid("hold") : undefined;
    out.push({ ...(base ?? { key: old.id, name: label, art, mods: [] }), name: label, art, conditions, uid, rule: old.id, from: hero.id, power: old.slot, since,
      on: old.target === "self" ? hero.id : oldTarget(old.targetName), until: [...until, ...(held ? [{ concentration: true } as const] : []), ...(until.length || held ? [] : [{ manual: true } as const])],
      ...(Object.keys(chosen).length ? { chosen } : {}), ...(held ? { concentration: held } : {}) });
    if (held) out.push({ key: "concentration", name: label, art, mods: [], conditions: [], uid: held, rule: old.id, on: hero.id, from: hero.id, power: old.slot, since, until: holdTime(until), concentration: held });
  }
  const given = new Set(out.filter(e => e.on === hero.id).flatMap(e => e.conditions as string[]));
  return [...out, ...fromConditions(hero.id, hero.conditions.filter(c => !given.has(c) || hero.manual?.includes(c)), hero.exhaustion, hero.sources)];
}

// ── Проверка сохранённого ──
export const text = (x: unknown, max = 120): x is string => typeof x === "string" && x.length <= max && !!x.trim();
const firstDamage = (x: unknown) => plain(x) && text(x.key) && typeof x.type === "string" && Object.hasOwn(DAMAGE_TYPES, x.type)
  && number(x.plus, 1000) && Number.isInteger(x.plus) && Object.keys(x).length === 3;
export const plain = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
export const number = (x: unknown, max: number) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= max;
/** Самый длинный выбор в действии — тела зверей: у «Превращения» их больше восьмидесяти. */
export const longest = 256;
/** Вложенные исходы проверяются только на размер: их разбирает тот, кто исполняет. Самое большое число — сто лет в минутах: «Воскрешение», PHB RU, с. 217. */
export const bounded = (x: unknown, depth = 0, words = 400, most = 64): boolean => depth <= 20 && (x === null || typeof x === "boolean" || typeof x === "string" && x.length <= words || number(x, 1e8)
  || Array.isArray(x) && x.length <= most && x.every(v => bounded(v, depth + 1, words, most))
  || plain(x) && Object.keys(x).length <= 32 && Object.entries(x).every(([k, v]) => k !== "__proto__" && k.length <= 60 && (v === undefined || bounded(v, depth + 1, words, most))));
export const timed = (u: unknown) => plain(u) && ["edge", "rounds", "minutes", "concentration", "rest", "leave", "uses", "down", "incapacitated", "manual", "beyond", "raging", "drained"].some(k => k in u)
  && (!("minutes" in u) || number(u.minutes, 1e7)) && (!("rounds" in u) || number(u.rounds, 1e7)) && (!("uses" in u) || number(u.uses, 100))
  && (!("beyond" in u) || number(u.beyond, 1e5) && (u.at === undefined || plain(u.at) && ["target", "source"].includes(u.at.of as string) && ["turnStart", "turnEnd"].includes(u.at.at as string)))
  && (!("edge" in u) || plain(u.edge) && ["target", "source"].includes(u.edge.of as string) && ["turnStart", "turnEnd"].includes(u.edge.at as string));
/** Годится ли запись из файла: форма, пределы, известные состояния. Испорченную приложение не принимает. */
const transfer = (v: unknown) => plain(v) && v.cost === "bonus" && number(v.reach, 1e5) && Number(v.reach) >= 0;
const choices = (v: unknown) => plain(v) && Object.values(v).every(k => typeof k === "string");
const mark = (v: unknown) => plain(v) && transfer(v.transfer) && (v.hide === undefined || v.hide === "gm")
  && (v.blocked === undefined || number(v.blocked, 1e9)) && (v.chosen === undefined || choices(v.chosen));
const validOrderAbility = (c: unknown) => !plain(c) || c.kind !== "attack" || maybe(c.spellAbility, among(...abilities));
export function isActiveEffect(x: unknown): x is ActiveEffect {
  return plain(x) && bounded(x) && [x.uid, x.on, x.key, x.name].every(v => text(v)) && typeof x.art === "string" && (x.from === undefined || typeof x.from === "string")
    && number(x.power, 100) && plain(x.since) && number(x.since.round, 1e9) && number(x.since.n, 1e12) && typeof x.since.turn === "string"
    && Array.isArray(x.mods) && x.mods.every(plain) && Array.isArray(x.conditions) && x.conditions.every(c => typeof c === "string" && known(c))
    && Array.isArray(x.until) && x.until.every(timed) && (x.chosen === undefined || choices(x.chosen)) && maybe(x.firstBond, v => text(v)) && maybe(x.firstDamage, firstDamage)
    && maybe(x.hop, upTo(1e5)) && maybe(x.strides, upTo(1e5)) && maybe(x.beside, yes)
    && (x.used === undefined || plain(x.used) && number(x.used.round, 1e9) && typeof x.used.turn === "string")
    && maybe(x.tossed, o => plain(o) && number(o.round, 1e9) && typeof o.turn === "string")
    && maybe(x.done, l => many(l, 64, id => typeof id === "string" && id.length <= 200)) && maybe(x.owed, o => plain(o) && number(o.round, 1e9) && typeof o.turn === "string" && number(o.n, 100)) && [x.acts, x.drives].every(list => maybe(list, l => many(l, 64, m => plain(m) && text(m.id) && text(m.name) && plain(m.target) && Array.isArray(m.cost) && validOrderAbility(m.check) && outcome(m.outcome))))
    && maybe(x.reacts, l => many(l, 64, r => plain(r) && typeof r.at === "string" && many(r.outcome, 64, plain))) && maybe(x.within, n => number(n, 1e5) && Number(n) >= 0) && maybe(x.again, n => number(n, 100)) && maybe(x.personal, yes) && maybe(x.unbind, among("curse")) && maybe(x.lends, yes) && maybe(x.sole, yes) && maybe(x.wanes, yes) && maybe(x.needs, c => typeof c === "string" && known(c))
    && (x.form === undefined || plain(x.form) && text(x.form.id) && (x.form.kind === "wild" || x.form.kind === "spell")
      && Number.isSafeInteger(x.form.current) && Number.isSafeInteger(x.form.max) && Number(x.form.current) > 0
      && Number(x.form.current) <= Number(x.form.max) && Number(x.form.max) <= 1e6)
    && (x.affliction === undefined || x.affliction === "disease" || x.affliction === "curse" || x.affliction === "abilityLoss")
    && (x.transfer === undefined || transfer(x.transfer)) && (x.mark === undefined || x.uid === x.concentration && mark(x.mark));
}
// Прежнее укрытие восстановить и на цели, и в приказах уже созданного предмета.
// У похожих домашних эффектов и у битых записей ничего не угадываем.
function screenOf<T extends Imposed>(effect: T): T {
  if (!effect || !oldAttackScreens.has(effect.key) || effect.mods?.length !== 1) return effect;
  const mod = effect.mods[0];
  return mod && typeof mod === "object" && "to" in mod && mod.to?.length === 1 && mod.to[0] === "attack" && mod.flat === -2 && mod.when?.atSource
    ? { ...effect, mods: [{ shelters: "source" }] } : effect;
}
function upgradeOrder(order: Mechanic): Mechanic {
  const one = order?.outcome?.always?.[0];
  if (one?.kind !== "apply") return order;
  const effect = screenOf(one.effect);
  return effect === one.effect ? order : { ...order, outcome: { ...order.outcome,
    always: [{ ...one, effect }, ...order.outcome.always!.slice(1)] } };
}

/** Только поля модели: посторонние свойства из чужого файла дальше не идут. */
export function plainEffect(e: ActiveEffect): ActiveEffect {
  e = screenOf(e);
  const { key, name, art, form, affliction, unbind, mods, conditions, until, tick, retry, afterHit, escape, count, persists, requires, knocksDown, onEnd, endsOn, single, watches, wounded, personal, hide, uid, on, from, transfer, mark, magical, reacts, acts, drives, within, again, lends, sole, needs, wanes, hop, strides, beside, done, owed, tossed, since, rule, counted, power, used, chosen, concentration, zone, firstBond, firstDamage } = e;
  return Object.fromEntries(Object.entries({ key, name, art, form: form && { id: form.id, kind: form.kind, current: form.current, max: form.max }, affliction, unbind, mods, conditions, until, tick, retry, afterHit, escape, count, persists, requires, knocksDown, onEnd, endsOn, single, watches, wounded, personal, hide, uid, on, from, transfer, mark, magical, reacts, acts, drives, within, again, lends, sole, needs, wanes, hop, strides, beside, done, owed, tossed,
    since: { round: since.round, turn: since.turn, n: since.n }, rule, counted, power, used: used && { round: used.round, turn: used.turn }, chosen, concentration, zone, firstBond, firstDamage }).filter(([, v]) => v !== undefined)) as unknown as ActiveEffect;
}
export const isEffectList = (x: unknown): x is ActiveEffect[] => Array.isArray(x) && x.length <= 200 && x.every(isActiveEffect) && new Set(x.map(e => e.uid)).size === x.length;

export const maybe = (x: unknown, ok: (x: unknown) => boolean) => x === undefined || ok(x), among = (...list: unknown[]) => (x: unknown) => list.includes(x);
export const upTo = (max: number) => (x: unknown) => number(x, max) && (x as number) >= 0, yes = (x: unknown) => x === true;
export const many = (x: unknown, max: number, ok: (x: unknown) => boolean) => Array.isArray(x) && x.length <= max && x.every(ok), named = (x: unknown) => many(x, 1000, v => text(v));
// Облако ячейкой 9 круга — около 4100 клеток. Сдвинутая к краю область частью уходит за доску, поэтому клетка бывает и отрицательной.
const point = (x: unknown) => plain(x) && [x.x, x.y].every(v => Number.isInteger(v) && number(v, 10000)), points = (x: unknown) => many(x, 10000, point);
/** Поле само читает, есть ли урон и какой эффект накладывают, поэтому это проверено здесь. Остальное разбирает исполнитель. */
const outcome = (x: unknown) => plain(x) && Object.values(x).every(list => maybe(list, v => many(v, 64, e => plain(e) && typeof e.kind === "string"
  && (e.kind !== "apply" || plain(e.effect) && text(e.effect.key)) && (e.kind !== "damage" || many(e.parts, 64, plain)))));
const hazard = (x: unknown): boolean => plain(x) && outcome(x.outcome) && maybe(x.store, yes)
  && maybe(x.paid, p => plain(p) && upTo(9)(p.level) && maybe(p.dc, upTo(999))
    && maybe(p.chosen, c => plain(c) && Object.values(c).every(v => typeof v === "string")) && plain(p.act) && text(p.act.id) && text(p.act.name)
    && plain(p.act.target) && plain(p.act.spell) && outcome(p.act.outcome) && many(p.act.cost, 64, plain)) && maybe(x.manual, yes) && maybe(x.everyEntry, yes) && maybe(x.whole, yes) && maybe(x.only, plain) && maybe(x.also, hazard) && maybe(x.held, held => outcome({ held }))
  && maybe(x.check, c => plain(c) && typeof c.kind === "string");
const reach = (x: unknown) => plain(x) && [x.appear, x.swept, x.step, x.enter, x.turnStart, x.turnEnd].every(h => maybe(h, hazard)) && maybe(x.while, m => many(m, 64, plain))
  && maybe(x.bySlot, yes) && maybe(x.extra, e => plain(e) && text(e.key) && many(e.mods, 64, plain) && maybe(e.states, v => many(v, 64, s => typeof s === "string" && known(s))) && maybe(e.energy, among("resist", "weak")))
  && maybe(x.terrain, among("difficult")) && maybe(x.price, upTo(100)) && maybe(x.sight, among("blocked", "dim")) && maybe(x.light, among("bright", "dim", "dark")) && maybe(x.states, s => many(s, 64, c => typeof c === "string"));
const shape = among("sphere", "cone", "line", "cube", "cylinder", "ring", "wall");
const form = (x: unknown) => plain(x) && ("shape" in x ? (shape(x.shape) || plain(x.shape) && text(x.shape.choose)) && upTo(1e5)(x.size) && [x.width, x.height].every(v => maybe(v, upTo(1e5)))
  && maybe(x.variable, yes) && maybe(x.min, upTo(1e5)) && maybe(x.inner, upTo(1e5)) && maybe(x.sizes, v => plain(v) && Object.entries(v).every(([k, n]) => shape(k) && upTo(1e5)(n))) : (sizes as readonly unknown[]).includes(x.size));
// Записанное заклинание — отдельное действие. Проверяем глубину и размер обеих записей независимо.
function boundedPlace(x: Record<string, unknown>) {
  const { inside } = x;
  if (!plain(inside) || !plain(inside.enter) || !plain(inside.enter.paid)) return bounded(x);
  const { enter } = inside, paid = inside.enter.paid;
  return bounded({ ...x, inside: { ...inside, enter: { ...enter, paid: { ...paid, act: 0 } } } }) && bounded(paid.act);
}
export const isPlaced = (x: unknown): boolean => plain(x) && boundedPlace(x) && among("thing", "zone", "wall")(x.kind) && text(x.name) && typeof x.art === "string" && form(x.cells) && typeof x.occupies === "boolean"
  && maybe(x.material, v => yes(v) && x.kind === "thing" && !!x.occupies)
  && many(x.until, 64, timed) && maybe(x.follows, among("source")) && maybe(x.exempt, among("chosen", "inside")) && maybe(x.passGear, yes) && maybe(x.separate, yes) && maybe(x.room, v => plain(v) && upTo(1000)(v.count) && (sizes as readonly unknown[]).includes(v.maxSize)) && maybe(x.anchors, among("in", "both")) && maybe(x.veil, yes) && maybe(x.keeps, yes) && maybe(x.opens, yes) && maybe(x.lockBonus, upTo(100)) && maybe(x.veilDoor, yes) && maybe(x.wraps, yes) && maybe(x.who, among("enemy", "ally", "any")) && maybe(x.replaces, among(true, "card")) && maybe(x.changesForm, text) && maybe(x.above, yes) && maybe(x.stops, plain) && maybe(x.charges, upTo(1000)) && maybe(x.disguised, yes) && maybe(x.clear, among("source", "exempt"))
  && maybe(x.move, m => plain(m) && many(m.cost, 64, plain) && upTo(1e5)(m.feet) && maybe(m.within, upTo(1e5)) && maybe(m.by, among("owner"))) && maybe(x.drift, d => plain(d) && upTo(1e5)(d.feet)) && maybe(x.quells, plain) && maybe(x.orders, o => many(o, 64, m => plain(m) && text(m.id) && text(m.name) && hazard(m)))
  && maybe(x.flow, p => plain(p) && among(-1, 0, 1)(p.x) && among(-1, 0, 1)(p.y) && (p.x !== 0 || p.y !== 0))
  && maybe(x.blocks, b => many(b, 4, among("move", "sight", "attack", "ethereal"))) && maybe(x.ac, upTo(100)) && maybe(x.hp, plain) && maybe(x.budget, upTo(1e6))
  && maybe(x.hunts, v => text(v)) && maybe(x.glow, v => plain(v) && upTo(1e5)(v.bright) && upTo(1e5)(v.dim)) && maybe(x.carries, yes)
  && maybe(x.eyes, v => plain(v) && ("instead" in v ? v.instead === true && !("darkvision" in v) : upTo(1e5)(v.darkvision))) && maybe(x.trails, upTo(1e5))
  && maybe(x.shares, yes) && maybe(x.tether, upTo(1e5)) && maybe(x.dismiss, d => many(d, 64, plain))
  && maybe(x.onlyVisible, yes) && maybe(x.support, v => plain(v) && upTo(1e5)(v.depth) && v.fall === "turnStart")
  && maybe(x.reform, upTo(1e5))
  && maybe(x.burn, v => plain(v) && many(v.until, 64, timed) && hazard(v.turnStart))
  && maybe(x.inside, reach) && maybe(x.near, n => reach(n) && plain(n) && upTo(1e5)(n.feet) && maybe(n.side, among("chosen", "owner", "away", "in", "out")))
  && maybe(x.panels, v => plain(v) && upTo(1000)(v.count) && upTo(1e5)(v.size)) && maybe(x.clears, yes) && maybe(x.behind, m => many(m, 64, plain)) && maybe(x.weak, v => many(v, 13, t => typeof t === "string")) && maybe(x.deflects, yes) && maybe(x.passage, upTo(1e5)) && maybe(x.gate, v => plain(v) && upTo(1e5)(v.near)) && maybe(x.frays, upTo(1e5)) && maybe(x.ruins, isPlaced);
/** Длинные списки проверены отдельно, у остального общий предел размера. */
const isOnField = (x: unknown): x is OnField => plain(x) && bounded({ ...x, what: 0, cells: 0, side: 0, pieces: 0, burning: 0, missing: 0, shots: 0, exempt: 0, repels: 0, known: 0, entered: 0, ordered: 0 }) && text(x.uid) && x.uid !== "__proto__" && isPlaced(x.what) && maybe(x.exit, point)
  && maybe(x.firstDamage, firstDamage) && [x.from, x.rule, x.concentration, x.on, x.firstBond].every(v => maybe(v, t => text(t))) && number(x.power, 100) && plain(x.since) && number(x.since.round, 1e9) && number(x.since.n, 1e12) && typeof x.since.turn === "string"
  && maybe(x.cube, a => plain(a) && upTo(1e5)(a.size) && number(a.angle, 360))
  && point(x.at) && maybe(x.cells, points) && maybe(x.side, points) && maybe(x.pieces, v => many(v, 1000, p => plain(p) && points(p.cells) && upTo(1e6)(p.hp))) && maybe(x.dc, upTo(100)) && maybe(x.hp, upTo(1e6)) && maybe(x.budget, upTo(1e6)) && maybe(x.exempt, named) && maybe(x.repels, named) && maybe(x.known, named) && maybe(x.secret, yes)
  && maybe(x.section, part => plain(part) && text(part.area) && text(part.order) && maybe(part.layer, text) && maybe(part.exclusive, text) && maybe(part.door, text) && maybe(part.guards, g => many(g, 64, v => text(v))))
  && maybe(x.shots, rows => plain(x.what) && x.what.passGear === true && plain(rows) && Object.entries(rows).every(([id, arms]) => Array.isArray(x.exempt) && x.exempt.includes(id) && named(arms)))
  && maybe(x.missing, list => many(list, 10000, b => plain(b) && point(b.at) && upTo(1e9)(b.round)))
  && maybe(x.loose, yes) && maybe(x.burning, list => many(list, 10000, b => plain(b) && point(b.at) && plain(b.since)
    && number(b.since.round, 1e9) && number(b.since.n, 1e12) && typeof b.since.turn === "string" && b.since.turn.length <= 400))
  && maybe(x.chosen, c => plain(c) && Object.values(c).every(v => typeof v === "string")) && maybe(x.entered, e => plain(e) && typeof e.turn === "string" && named(e.who)) && maybe(x.ordered, e => plain(e) && typeof e.turn === "string" && named(e.acts));
/** Годятся ли места сцены из файла: форма, пределы, разные номера. */
export const isFieldList = (x: unknown): x is OnField[] => many(x, 200, isOnField) && new Set((x as OnField[]).map(one => one.uid)).size === (x as OnField[]).length;
export const kept = <T extends object>(fields: T): T => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as T;
/** Только поля модели, как у plainEffect. */
export function plainPlace(one: OnField): OnField {
  const { uid, what, from, rule, since, power, chosen, concentration, dc, at, exit, cells, cube, side, hp, pieces, budget, on, exempt, repels, shots, section, known, entered, ordered, firstBond, firstDamage, loose, missing, burning } = one, spot = ({ x, y }: OnField["at"]) => ({ x, y });
  const { kind, name, art, cells: form, material, occupies, follows, move, drift, quells, orders, above, stops, charges, ac, hp: hits, budget: limit, passGear, separate, exempt: spares, who, replaces, changesForm, disguised, clear, flow, inside, near, blocks, support, burn, reform, during, shares, tether, dismiss, hunts, glow, eyes, trails, room, anchors, veil, keeps, opens, lockBonus, veilDoor, wraps, carries, weak, panels, clears, behind, deflects, frays, ruins, gate, passage, until } = what;
  const body: Placed = kept({ kind, name, art, cells: form, material, occupies, follows, move, drift, quells, orders: Array.isArray(orders) ? orders.map(upgradeOrder) : orders, above, stops, charges, ac, hp: hits, budget: limit, passGear, separate, exempt: spares, who, replaces, changesForm, disguised, clear, flow, inside, near, blocks, support, burn, reform, during, shares, tether, dismiss, hunts, glow, eyes, trails, room, anchors, veil, keeps, opens, lockBonus, veilDoor, wraps, carries, weak, panels, clears, behind, deflects, frays, ruins, gate, passage, until });
  return kept({ uid, what: body, from, rule, since: { round: since.round, turn: since.turn, n: since.n }, power, chosen, concentration, dc, at: spot(at), exit: exit && spot(exit), cells: cells?.map(spot), cube: cube && { size: cube.size, angle: cube.angle }, side: side?.map(spot), hp, pieces: pieces?.map(p => ({ cells: p.cells.map(spot), hp: p.hp })), budget, on, exempt, repels, shots, section, known,
    firstBond, firstDamage, loose, missing: missing?.map(({ at, round }) => ({ at: spot(at), round })), burning: burning?.map(({ at, since: { round, turn, n } }) => ({ at: spot(at), since: { round, turn, n } })),
    entered: entered && { turn: entered.turn, who: entered.who }, ordered: ordered && { turn: ordered.turn, acts: ordered.acts } });
}
