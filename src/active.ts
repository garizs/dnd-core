// Наложенные эффекты: как появляются, сколько живут и чем снимаются. Правила 6.1–6.10 и 4.1–4.4 спеки.
// Каждая функция возвращает новый список и перечень изменений. Приложение применяет его один раз и пишет в журнал.
// Что эффекты меняют в бросках и числах — influence.ts.
import { exhaustion, incapable, isExhaustion, lying, needsSource, stateOf, wholeState } from "./data/states.js";
import { featureTimer } from "./featureTimers.js";

import { blocks, causedBy, conditionImmunity, conditionsOf, incapacitated, lastRound, standing, type Effects, type Facts, type Reason } from "./influence.js";
import type { ActiveEffect, Change, Condition, Edge, Effect, Imposed, Mod, Stamp, Until } from "./mechanic.js";

/** Часть исхода, которую считает уже не этот модуль: урон, лечение, толчок, вопрос ГМу. */
export interface Run { uid: string; name: string; on: string; from?: string; power: number; chosen?: Record<string, string>; outcome: Effect[] }
export type Note =
  /** Не наложено или наложено не целиком: иммунитет, недееспособность. */
  | { refused: string; on: string; why: Reason; conditions?: Condition[] }
  /** Роняет то, что держит. */
  | { drops: string };
export interface Step {
  effects: ActiveEffect[];
  changes: Change[];
  run: Run[];
  notes: Note[];
  /** Закончившиеся концентрации: стол убирает предметы, зоны и существ, которые на них держались. */
  released: string[];
}
export interface Context {
  now: Stamp;
  facts?: Facts;
  /** Держит ли концентрация что-то кроме наложений: предмет, зону, призванного. */
  holds?(concentration: string): boolean;
  /** Убрать без последствий окончания: правка ГМа, выход из боя. */
  quiet?: boolean;
}

const begin = (effects: Effects): Step => ({ effects: [...effects], changes: [], run: [], notes: [], released: [] });
/** Сама концентрация — тоже наложение, на заклинателе: у неё есть срок, имя и номер, на который ссылается всё, что она держит. */
/** Отвязываем прежний остаток временных хитов при их замене. */
export function replaceTemporary(effects: Effects, who: string): Step {
  const step = begin(effects);
  for (const e of effects) {
    if (e.on !== who || e.chosen?.temp !== e.uid) continue;
    if (e.until.some(u => "drained" in u)) { drop(step, e.uid, { now: e.since, quiet: true }); continue; }
    const { temp: _, ...chosen } = e.chosen!;
    change(step, e, { chosen });
  }
  return step;
}

export const isHold = (e: ActiveEffect) => e.concentration === e.uid;
export const concentrationOf = (effects: Effects, who: string) => effects.find(e => isHold(e) && e.on === who);
/** Всё, что держит концентрация, кроме неё самой. */
export const heldBy = (effects: Effects, concentration: string) => effects.filter(e => e.concentration === concentration && !isHold(e));

function drop(s: Step, uid: string, x: Context) {
  const e = s.effects.find(v => v.uid === uid);
  if (!e) return;
  // Ждавшее очереди или приостановленное наложение ни на что не влияло, поэтому и последствий у его конца нет.
  const acted = standing(s.effects, e.on, x.facts).acting.includes(e);
  s.effects = s.effects.filter(v => v !== e);
  s.changes.push({ effectOff: e });
  if (isHold(e)) {
    s.released.push(e.uid);
    for (const held of heldBy(s.effects, e.uid)) drop(s, held.uid, x);
  } else if (e.concentration && s.effects.some(v => v.uid === e.concentration) && !heldBy(s.effects, e.concentration).length && !x.holds?.(e.concentration)) drop(s, e.concentration, x);
  // PHB RU, с. 250. При полном сроке эффект отделяется от концентрации.
  // Ранний обрыв или снятие мастером не оставляют его на цели.
  if (!x.quiet && e.persists && roundsLeft(e, x.now) <= 0) {
    const { concentration, persists, ...kept } = e;
    // Отдельный номер не даёт второму снятию в том же пакете удалить новое состояние.
    const base = e.uid + "/lasting";
    let uid = base;
    for (let n = 2; s.effects.some(v => v.uid === uid); n++) uid = base + "#" + n;
    put(s, { ...kept, uid, until: [{ manual: true }] }, x);
  }
  if (!acted || !e.onEnd) return;
  // XGE RU, с. 147. Временные ступени уходят вместе с наложением даже при
  // правке мастера. Новых последствий (вялости, урона и др.) правка не даёт.
  if (x.quiet) {
    for (const o of e.onEnd) if (o.kind === "exhaust" && o.levels < 0)
      changeExhaustion(s, e.on, exhaustionLevel(s.effects, e.on) + o.levels, x);
  } else follow(s, e, e.onEnd, x);
}

/** Исход эффекта: наложить и снять Core умеет сам, остальное возвращает в run. */
function follow(s: Step, e: ActiveEffect, outcome: readonly Effect[], x: Context) {
  const rest: Effect[] = [];
  for (const o of outcome) {
    if (o.kind === "apply") {
      const on = o.to === "actor" ? e.from : e.on;
      if (on === undefined) { rest.push(o); continue; }
      const base = e.uid + "/" + o.effect.key;
      let uid = base;
      for (let n = 2; s.effects.some(v => v.uid === uid); n++) uid = base + "#" + n;
      const linked = e.concentration && o.effect.until.some(u => "concentration" in u);
      put(s, { ...o.effect, uid, on, power: e.power, since: linked ? e.since : x.now,
        ...(linked && { concentration: e.concentration }), ...(e.hide && { hide: e.hide }), ...(e.from ? { from: e.from } : {}), ...(e.rule ? { rule: e.rule } : {}),
        ...(e.chosen ? { chosen: e.chosen } : {}) }, x);
    } else if (o.kind === "end" && o.what === "effect" && (o.id === undefined || o.id === e.key)) drop(s, e.uid, x);
    else if (o.kind === "end" && o.what === "effect") for (const v of s.effects.filter(v => v.on === e.on && v.key === o.id)) drop(s, v.uid, x);
    else if (o.kind === "end" && o.what === "condition") for (const v of s.effects.filter(v => v.on === e.on && v.conditions.some(c => c === o.id))) drop(s, v.uid, x);
    else if (o.kind === "end" && o.what === "concentration") {
      const hold = concentrationOf(s.effects, e.on);
      if (hold) drop(s, hold.uid, x);
    } else rest.push(o);
  }
  if (rest.length) s.run.push({ uid: e.uid, name: e.name, on: e.on, ...(e.from ? { from: e.from } : {}), power: e.power, ...(e.chosen ? { chosen: e.chosen } : {}), outcome: rest });
}

/** «Невосприимчиво к зловонию этого упыря на 24 часа»: у другого упыря зловоние своё. undefined — действует. */
export function usedTo(effects: Effects, who: string, rule: string, from?: string): { label: string; uid: string } | undefined {
  const e = effects.find(e => e.on === who && (from === undefined || e.from === undefined || e.from === from) && e.mods.some(mod => "immuneTo" in mod && mod.immuneTo === rule));
  return e && { label: e.name, uid: e.uid };
}
function put(s: Step, draft: ActiveEffect, x: Context) {
  const { on } = draft, immune = conditionImmunity(s.effects, on, x.facts, draft.from);
  // PHB RU, с. 232. Переход на другой план отличаем от отсутствия фигуры на карте.
  const travel = draft.mods.flatMap(m => "ethereal" in m ? ["plane"] : "away" in m && m.travel ? [m.travel] : [])[0];
  const stopped = travel && blocks(s.effects, on, "travel:" + travel, x.facts);
  const resisted = stopped || draft.rule && ([...x.facts?.own?.(on) ?? []].find(({ mod }) => "immuneTo" in mod && mod.immuneTo === draft.rule) ?? usedTo(s.effects, on, draft.rule, draft.from));
  if (resisted) { s.notes.push({ refused: draft.name, on, why: { label: resisted.label, ...("uid" in resisted && resisted.uid ? { uid: resisted.uid } : {}) } }); return; }
  if (draft.needs && immune.has(draft.needs)) { s.notes.push({ refused: draft.name, on, why: immune.get(draft.needs)! }); return; }
  const lost = draft.conditions.filter(c => immune.has(c)), conditions = draft.conditions.filter(c => !immune.has(c));
  if (lost.length) s.notes.push({ refused: draft.name, on, why: immune.get(lost[0]!)!, conditions: lost });
  if (lost.length && !conditions.length || draft.requires && !conditions.includes(draft.requires)) return;
  const old = s.effects.find(v => v.uid === draft.uid);
  if (old) { s.effects = s.effects.filter(v => v !== old); s.changes.push({ effectOff: old }); }
  const e: ActiveEffect = { ...draft, conditions };
  const lay = conditionsOf(s.effects, on, x.facts).has(lying);
  s.effects.push(e);
  s.changes.push({ effectOn: e });
  // PHB RU, с. 275. При входе прекращается каждая соответствующая причина, даже если другая останется.
  for (const mod of e.mods) if ("conditionImmune" in mod && mod.ends)
    for (const v of s.effects.filter(v => v.on === on && v.conditions.some(c => mod.conditionImmune.includes(c)) && causedBy(x.facts, v.from, mod.by))) drop(s, v.uid, x);
  if (e.form?.kind === "wild") for (const v of s.effects.filter(v => v.on === on && v.endsOn?.includes("shaped"))) drop(s, v.uid, x);
  if (conditions.includes("unconscious"))
    for (const v of s.effects.filter(v => v.on === on && v.endsOn?.includes("unconscious"))) drop(s, v.uid, x);
  if (conditions.some(c => wholeState(c).includes(incapable))) {
    // PHB RU, с. 203–204 и 292: недееспособность обрывает концентрацию и отпускает схваченных.
    const hold = concentrationOf(s.effects, on);
    if (hold) drop(s, hold.uid, x);
    for (const v of s.effects.filter(v => v.until.some(u => "incapacitated" in u && (u.incapacitated === "source" ? v.from : v.on) === on))) drop(s, v.uid, x);
    for (const v of s.effects.filter(v => v.from === on && v.on !== on && v.conditions.some(c => stateOf(c)?.needsAbleSource))) drop(s, v.uid, x);
  }
  if (e.knocksDown || conditions.some(c => stateOf(c)?.falls)) {
    s.notes.push({ drops: on });
    // Лежать остаётся и тот, кто очнулся, поэтому это отдельное наложение без срока (правило 5.8).
    if (!lay) put(s, { ...condition(lying), uid: e.uid + "/" + lying, on, power: 0, since: x.now }, x);
  }
}

// ── Наложить ──
/** Состояние само по себе, без заклинания: отметка ГМа, исход удара, старое сохранение. */
export const condition = (id: Condition, until: Until[] = [{ manual: true }]): Imposed => ({ key: id, name: stateOf(id)?.name ?? id, art: "condition:" + id, mods: [], conditions: [id], until });

export function impose(effects: Effects, draft: ActiveEffect | readonly ActiveEffect[], x: Context): Step {
  const s = begin(effects);
  for (const one of [draft].flat() as ActiveEffect[]) if (one.single && one.from !== undefined)
    for (const v of s.effects.filter(v => v.key === one.key && v.from === one.from)) drop(s, v.uid, x);
  const kin = (key: string) => key.replace(/:.*/, "");
  for (const one of [draft].flat() as ActiveEffect[]) if (one.most !== undefined && one.from !== undefined)
    for (const v of s.effects.filter(v => kin(v.key) === kin(one.key) && v.from === one.from).sort((a, b) => a.since.n - b.since.n).slice(0, 1 - one.most || undefined)) drop(s, v.uid, x);
  for (const one of [draft].flat() as ActiveEffect[]) put(s, one, x);
  return s;
}

export interface Hold { uid: string; on: string; name: string; art: string; until: Until[]; power: number; rule?: string }
/** Начать концентрацию. Прежняя снимается до наложения нового (правило 6.4). Недееспособный сосредоточиться не может. */
export function concentrate(effects: Effects, hold: Hold, x: Context): Step {
  const s = begin(effects), causes = conditionsOf(s.effects, hold.on, x.facts).get(incapable);
  if (causes) { s.notes.push({ refused: hold.name, on: hold.on, why: { label: stateOf(causes[0]!.conditions[0]!)?.name ?? causes[0]!.name, uid: causes[0]!.uid } }); return s; }
  const old = concentrationOf(s.effects, hold.on);
  if (old) drop(s, old.uid, x);
  put(s, { ...hold, key: "concentration", mods: [], conditions: [], from: hold.on, since: x.now, concentration: hold.uid }, x);
  return s;
}
/** Срок концентрации. «Пока сосредоточен» снимает её саму, поэтому у неё остаётся только время. */
export const holdTime = (until: readonly Until[]): Until[] => {
  const time = until.filter(u => "minutes" in u || "rounds" in u);
  return time.length ? time : [{ manual: true }];
};

// ── Снять ──
export function endEffects(effects: Effects, uids: string | readonly string[], x: Context): Step {
  const s = begin(effects);
  for (const uid of [uids].flat()) drop(s, uid, x);
  return s;
}
const remedyLabels: Record<string, string> = { disease: "Болезнь", curse: "Проклятие", hpLoss: "Максимум хитов", abilityLoss: "Характеристика", exhaustion: "Истощение" };
export function remedyName(key: string) {
  const state = stateOf(key);
  return state?.noun ? state.noun[0]!.toUpperCase() + state.noun.slice(1) : Object.hasOwn(remedyLabels, key) ? remedyLabels[key] : undefined;
}
export function afflicts(v: ActiveEffect, id: string) {
  if (id === "hpLoss") return v.mods.some(m => "stat" in m && m.stat === "hpMax" && (m.flat ?? 0) < 0);
  if (id === "exhaustion") return isExhaustion(v);
  if (id === "disease" || id === "curse" || id === "abilityLoss") return v.affliction === id || v.key === id;
  return v.conditions.some(c => c === id);
}
/** Только то, что видно на этом экране. Единственный видимый недуг выбирается сразу. */
export function knownAilment(options: readonly string[], states: readonly string[] = [], effects: Effects = []) {
  const known = options.filter(id => states.includes(id) || effects.some(e => afflicts(e, id)));
  return known.length === 1 ? known[0] : undefined;
}

/** PHB RU, с. 218, 237, 240, 261, 278. Восстановление с выбором снимает одну причину.
 * Эффекты без выбора снимают все подходящие наложения. Истощение снимается по одной степени. */
export function remedy(effects: Effects, who: string, e: Extract<Effect, { kind: "end" }>, x: Context,
  chosen?: Record<string, string>, source?: string): Step {
  const id = typeof e.id === "object" ? chosen?.[e.id.choose] : e.id;
  if (e.what === "concentration") return breakConcentration(effects, who, x);
  if (e.what === "exhaustion" || e.what === "ailment" && id === "exhaustion")
    return setExhaustion(effects, who, exhaustionLevel(effects, who) - 1, x);
  const suitable = effects.filter(v => {
    if (v.on !== who) return false;
    if (e.what === "effect") return id === undefined ? v.uid === source : v.key === id || id === "disease" && v.affliction === "disease";
    if (e.what === "curse") return v.affliction === "curse" || v.key === "curse";
    if (!id) return false;
    if (e.what === "ailment") return (!e.knownOrRandom || !source || v.uid === source) && afflicts(v, id);
    return v.conditions.some(c => c === id) && causedBy(x.facts, v.from, e.by);
  });
  return endEffects(effects, (e.what === "ailment" ? suitable.slice(0, 1) : suitable).map(v => v.uid), x);
}

/** Концентрация прервана: уроном, новым заклинанием, по своей воле. */
export function breakConcentration(effects: Effects, who: string, x: Context): Step {
  return endEffects(effects, concentrationOf(effects, who)?.uid ?? [], x);
}
export type Happening = "hurt" | "shaken" | "attacks" | "casts" | "harms" | "down";
/** По носителю ударил или колдовал who. Кончается то, что не терпит союзников наложившего: «Щегольство», XGE RU, с. 49.
 * hurt — и нанёс урон: «Внушение» и «Дружба с животными» не терпят и вреда от самого наложившего, PHB RU, с. 215 и 224. */
export const assailed = (effects: Effects, on: string, who: string, x: Context, hurt = false): Step => endEffects(effects, effects.filter(e =>
  e.on === on && e.from !== undefined && (e.from === who ? hurt && e.endsOn?.includes("wronged") : (e.endsOn?.includes("allies") || hurt && e.endsOn?.includes("wronged")) && x.facts?.ally?.(e.from, who))).map(e => e.uid), x);
/** Событие, которое обрывает часть эффектов: атака снимает «Невидимость», урон будит спящего. */
export function happened(effects: Effects, who: string, what: Happening, x: Context): Step {
  const step = endEffects(effects, effects.filter(e => what === "down" && e.from === who && e.until.some(u => "incapacitated" in u && u.incapacitated === "source" || "down" in u && u.down === "source")
    || e.on === who && (what === "down" ? e.until.some(u => "down" in u && u.down === true) : e.endsOn?.includes(what))).map(e => e.uid), x);
  if (what !== "down") return step;
  // 7.21. PHB RU, с. 239, 275. Концентрация держится даже после удаления поверженного со сцены.
  for (const old of step.effects.filter(e => e.on === who && e.transfer && e.concentration)) {
    const hold = old.from && concentrationOf(step.effects, old.from);
    if (!hold || hold.uid !== old.concentration) continue;
    const { transfer, hide, chosen } = old;
    if (!transfer) continue;
    const mark = { transfer, ...(hide && { hide }), ...(chosen && { chosen }), ...(x.now.turn === hold.on && { blocked: x.now.round }) };
    put(step, { ...hold, mark }, x);
    drop(step, old.uid, { ...x, holds: uid => uid === hold.uid || !!x.holds?.(uid) });
  }
  return step;
}

/** Бонусное действие в один из следующих ходов, дальность и видимость как при первом наложении. */
export function transferMark(effects: Effects, holder: string, uid: string, target: string, effect: Imposed, x: Context): Step | undefined {
  const hold = concentrationOf(effects, holder), ready = hold?.mark, move = effect.transfer;
  if (!hold || !ready || !move || hold.rule !== effect.key || (x.now.turn && (x.now.turn !== holder || ready.blocked === x.now.round))) return;
  const distance = x.facts?.feet?.(holder, target);
  if (distance === undefined || distance > move.reach || !x.facts?.sees?.(holder, target)) return;
  const step = begin(effects), { mark, ...keeping } = hold;
  put(step, keeping, x);
  put(step, { ...effect, magical: true, ...(ready.hide && { hide: ready.hide }), uid, from: holder, on: target, since: hold.since, power: hold.power, concentration: hold.uid,
    ...(hold.rule && { rule: hold.rule }), ...(ready.chosen && { chosen: ready.chosen }) }, x);
  return step;
}
/** Существо вышло из места, либо места больше нет. */
export const leftZone = (effects: Effects, zone: string, who: string | undefined, x: Context): Step => endEffects(effects,
  effects.filter(e => e.zone === zone && (who === undefined || e.on === who) && e.until.some(u => "leave" in u)).map(e => e.uid), x);
/** Существо убрали со сцены. Кончается его концентрация и состояния от него, которые без источника ничего не значат: захват, испуг,
 *  очарование. Остальное живёт по своему сроку. */
export const sourceGone = (effects: Effects, who: string, x: Context): Step => endEffects(effects,
  effects.filter(e => (isHold(e) && e.on === who) || (e.from === who && e.conditions.some(needsSource))).map(e => e.uid), x);
/** Одно применение потрачено: кость «Указания», атака после «Направляющего снаряда». */
export function useUp(effects: Effects, uids: string | readonly string[], x: Context): Step {
  const s = begin(effects);
  for (const uid of [uids].flat()) {
    const e = s.effects.find(v => v.uid === uid), left = e?.until.find(u => "uses" in u);
    // «Раз в ход»: остаётся, но до следующего хода молчит.
    if (e?.mods.some(mod => "to" in mod && mod.turn)) change(s, e, { used: { round: x.now.round, turn: x.now.turn } });
    if (!e || !left) continue;
    if (left.uses <= 1) drop(s, uid, x);
    else change(s, e, { until: e.until.map(u => u === left ? { uses: left.uses - 1 } : u) });
  }
  return s;
}
function change(s: Step, e: ActiveEffect, patch: Partial<ActiveEffect>) {
  const next = { ...e, ...patch };
  s.effects = s.effects.map(v => v === e ? next : v);
  s.changes.push({ effectOff: e }, { effectOn: next });
  return next;
}

/** Ступени, которые уйдут вместе со сроком. Два таких воздействия держатся порознь, поэтому ключ у каждого свой. XGE RU, с. 147. */
export const tiring = (id: string, name: string, art: string, levels: number, until: Until[]): Imposed => ({ key: "tired:" + id, name: "Истощение: " + name, art, mods: [], conditions: [], until, onEnd: [{ kind: "exhaust", levels: -levels }] });
/** Приказ эффекта отдан: сколько ещё можно в этот ход без цены, и одно применение из запаса. */
/** once — приказ «раз в день»: он занимает весь ход того, кому приказали. */
export function ordered(effects: Effects, uid: string, free: boolean | "bonus", x: Context, hand?: "leaves" | "returns", once?: string): Step {
  const s = begin(effects), e = s.effects.find(v => v.uid === uid);
  if (!e) return s;
  const { round, turn } = x.now, left = freeOrders(e, x.now) ?? e.again ?? 1;
  // Приказ дан, но своё бонусное действие спутник оплачивает отдельно от Мультиатаки.
  const n = free === "bonus" ? left : once !== undefined ? 0 : Math.max(0, (free ? left : e.again ?? 1) - 1);
  change(s, e, { owed: { round, turn, n }, ...(once !== undefined && { done: [...e.done ?? [], once] }), ...(hand && { tossed: hand === "leaves" ? { round, turn } : undefined }) });
  return e.until.some(u => "uses" in u) ? useMore(s, uid, x) : s;
}
function useMore(s: Step, uid: string, x: Context): Step {
  const { effects, changes, run, notes, released } = useUp(s.effects, uid, x);
  return { effects, changes: [...s.changes, ...changes], run: [...s.run, ...run], notes: [...s.notes, ...notes], released: [...s.released, ...released] };
}
/** undefined — в этот ход им ещё не приказывали и наложен он раньше. */
export function freeOrders(e: Pick<ActiveEffect, "owed" | "since" | "again">, now?: Pick<Stamp, "round" | "turn">): number | undefined {
  const same = (at?: { round: number; turn: string }) => !!now && !!at && at.round === now.round && at.turn === now.turn;
  return same(e.owed) ? e.owed!.n : same(e.since) ? e.again : undefined;
}

/** Истощение — одно наложение со ступенью. Новое воздействие ступень прибавляет (PHB RU, с. 291). */
export const exhaustionLevel = (effects: Effects, who: string) => effects.find(e => e.on === who && isExhaustion(e))?.power ?? 0;
export function setExhaustion(effects: Effects, who: string, level: number, x: Context): Step {
  const s = begin(effects);
  changeExhaustion(s, who, level, x);
  return s;
}
function changeExhaustion(s: Step, who: string, level: number, x: Context) {
  const old = s.effects.find(e => e.on === who && isExhaustion(e)), to = Math.max(0, Math.min(6, level));
  if (to === (old?.power ?? 0)) return;
  if (old) drop(s, old.uid, { ...x, quiet: true });
  if (to) put(s, { ...exhaustion(to), uid: old?.uid ?? "exhaustion:" + who, on: who, since: x.now }, x);
}

// ── Время ──
export interface Moment {
  who: string;
  at: Edge["at"];
  now: Stamp;
  /** Очередь инициативы: по ней узнаётся, прошло ли место того, чей ход был при наложении. */
  order?: readonly string[];
}
/** Всё, у чего есть срок: наложение, предмет, зона. */
export type Timed = Pick<ActiveEffect, "on" | "from" | "since" | "until">;
const owner = (e: Timed, edge: Edge) => edge.of === "target" ? e.on : e.from;
const meets = (e: Timed, edge: Edge, m: Moment) => edge.at === m.at && owner(e, edge) === m.who;
/** Наложен в этот самый ход. */
const sameTurn = (e: Timed, m: Moment) => e.since.turn === m.who && e.since.round === m.now.round;

function due(e: Timed, u: Until, m: Moment, facts?: Facts): boolean {
  const place = (id: string) => m.order?.indexOf(id) ?? -1, passed = m.now.round - e.since.round;
  if ("minutes" in u) {
    // Минута — 10 раундов: кончается в начале того же хода, в который наложен.
    const left = Math.ceil(u.minutes * 10) - passed;
    if (left) return left < 0;
    const began = place(e.since.turn);
    return e.since.turn === m.who || (began < 0 ? !!m.order || !e.since.turn : place(m.who) > began);
  }
  // Чего стол не знает, то эффекта не снимает: решает мастер.
  if ("beyond" in u) return !!u.at && e.from !== undefined && meets(e, u.at, m) && ((facts?.feet?.(e.from, e.on) ?? 0) > u.beyond || facts?.sees?.(e.from, e.on) === false);
  if (!("edge" in u) || !meets(e, u.edge, m)) return false;
  // Граница хода, в который эффект наложен, целым раундом не считается.
  if ("rounds" in u) return passed + (m.who !== e.since.turn && place(m.who) > place(e.since.turn) && place(e.since.turn) >= 0 ? 1 : 0) >= u.rounds;
  // skip 0 — ближайшая граница, хотя бы этого же хода. skip 1 — граница хода, который ещё не начался.
  // Начало того же хода после наложения бывает, только когда мастер дал участнику ещё один ход.
  return !sameTurn(e, m) || u.skip === 0;
}
/** Кончается сразу, как только носитель оказался дальше: проверяют после каждого перемещения. */
export const strayed = (e: Timed, facts?: Facts): boolean => e.until.some(u => "beyond" in u && !u.at && e.from !== undefined && (facts?.feet?.(e.from, e.on) ?? 0) > u.beyond);
/** Кончается ли на этой границе хода. */
export const ends = (e: Timed, m: Moment, facts?: Facts): boolean => e.until.some(u => due(e, u, m, facts));

/** PHB RU, с. 223. Сам переход исчерпан, его источник в этом раунде второго не даст. */
const renewsStep = (e: ActiveEffect) => e.tick?.outcome.some(one => one.kind === "apply" && one.effect.strides);
export function spentJump(effects: Effects, uid: string, x: Context): Step {
  const hop = effects.find(one => one.uid === uid), step = endEffects(effects, uid, x);
  if (!hop?.strides) return step;
  const { round, turn } = x.now;
  return { ...step, effects: step.effects.map(e => e.on === hop.on && e.rule === hop.rule && renewsStep(e) ? { ...e, used: { round, turn } } : e) };
}

export interface Beat { uid: string; act: "tick" | "retry" | "end" }
/** Что происходит в начале или в конце хода, по порядку: урон, повторные спасброски, снятие по сроку. Внутри — по времени
 *  наложения. Тот, чей ход идёт, может назвать свой порядок в first (правило 6.9, XGE RU, с. 77). */
export function beats(effects: Effects, m: Moment, first: readonly string[] = [], facts?: Facts): Beat[] {
  const rank = (e: ActiveEffect) => { const i = first.indexOf(e.uid); return i < 0 ? first.length : i; };
  const list = [...effects].sort((a, b) => rank(a) - rank(b) || a.since.n - b.since.n || (a.uid < b.uid ? -1 : 1)), stand = new Map<string, ReturnType<typeof standing>>();
  // «В начале каждого хода стирга»: у каждого источника свой ход, поэтому два стирга пьют оба. Одинаковые от одного источника не складываются.
  const drains = (e: ActiveEffect) => e.tick!.at.of === "source" && of(e).waiting.includes(e) && !effects.some(v => v !== e && v.on === e.on && v.key === e.key && v.from === e.from
    && (of(v).acting.includes(v) || v.power > e.power || (v.power === e.power && v.uid > e.uid)));
  const of = (e: ActiveEffect) => { let s = stand.get(e.on); if (!s) stand.set(e.on, s = standing(effects, e.on, facts)); return s; };
  return [
    ...list.filter(e => e.tick && !(e.used?.round === m.now.round && renewsStep(e)) && meets(e, e.tick.at, m) && !(m.at === "turnStart" && sameTurn(e, m)) && (of(e).acting.includes(e) || drains(e))).map((e): Beat => ({ uid: e.uid, act: "tick" })),
    ...list.filter(e => e.retry?.at && meets(e, e.retry.at, m) && retriesNow(e, facts) !== false && !of(e).suspended.includes(e)).map((e): Beat => ({ uid: e.uid, act: "retry" })),
    ...list.filter(e => ends(e, m, facts)).map((e): Beat => ({ uid: e.uid, act: "end" })),
  ];
}

/** XGE RU, с. 77. Сохраняем только пожелание ходящего. Состав и применимость
 * при каждом наступлении хода всё равно решает beats. Скрытые от ходящего
 * наложения сохраняют своё место, даже если поменяли двух их соседей. */
export interface EffectOrder { at: Edge["at"]; act: Beat["act"]; uids: string[] }
function arranged(ids: string[], preference?: readonly string[]): string[] {
  if (!preference?.length) return ids;
  const present = new Set(ids), chosen = new Set(preference.filter(id => present.has(id)));
  const order = [...chosen];
  let i = 0;
  return ids.map(id => chosen.has(id) ? order[i++]! : id);
}

/** Варианты до броска. Нужны и вне своего хода, чтобы назначить порядок начала хода. */
export function effectOrders(effects: Effects, who: string, preferences: readonly EffectOrder[] = []): EffectOrder[] {
  const groups: EffectOrder[] = [];
  const held = new Map(effects.filter(isHold).map(e => [e.uid, e]));
  const add = (uid: string, at: Edge["at"], act: Beat["act"]) => {
    let group = groups.find(g => g.at === at && g.act === act);
    if (!group) groups.push(group = { at, act, uids: [] });
    if (!group.uids.includes(uid)) group.uids.push(uid);
  };
  for (const e of [...effects].sort((a, b) => a.since.n - b.since.n || (a.uid < b.uid ? -1 : 1))) {
    if (e.tick && owner(e, e.tick.at) === who) add(e.uid, e.tick.at.at, "tick");
    if (e.retry?.at && owner(e, e.retry.at) === who) add(e.uid, e.retry.at.at, "retry");
    for (const u of e.until) {
      if ("edge" in u && owner(e, u.edge) === who) add(e.uid, u.edge.at, "end");
      if ("minutes" in u && e.since.turn === who) {
        // One end for the spell. The focus already removes its targets at the same boundary.
        const hold = e.concentration && !isHold(e) ? held.get(e.concentration) : undefined;
        if (hold && hold.since.turn === who && hold.until.some(t => "minutes" in t &&
          hold.since.round + Math.round(10 * t.minutes) === e.since.round + Math.round(10 * u.minutes))) continue;
        add(e.uid, "turnStart", "end");
      }
    }
  }
  return groups.filter(g => g.uids.length > 1).map(g => ({
    ...g, uids: arranged(g.uids, preferences.find(p => p.at === g.at && p.act === g.act)?.uids),
  }));
}

export function orderedBeats(effects: Effects, m: Moment, preferences: readonly EffectOrder[] = [], facts?: Facts): Beat[] {
  const all = beats(effects, m, [], facts);
  const ending = new Set(all.flatMap(b => b.act === "end" ? [b.uid] : []));
  const linked = new Set(effects.filter(e => !isHold(e) && e.concentration && ending.has(e.concentration)).map(e => e.uid));
  const steps = all.filter(b => b.act !== "end" || !linked.has(b.uid));
  for (const { at, act, uids } of preferences) {
    if (at !== m.at) continue;
    const group = steps.filter(b => b.act === act);
    const ids = arranged(group.map(b => b.uid), uids);
    group.forEach((b, i) => { b.uid = ids[i]!; });
  }
  return steps;
}

/** PHB RU, с. 284. Видимость смотрим из клетки носителя к источнику. */
export function retriesNow(e: ActiveEffect, facts?: Facts): boolean | undefined {
  if (!e.retry) return false;
  if (!e.retry.if?.unseen) return true;
  const seen = e.from ? facts?.sees?.(e.on, e.from) : undefined;
  return seen === undefined ? undefined : !seen;
}

/** Исход части эффекта после броска: tick, проверка внутри него, повтор, попытка вырваться.
 *  passed — удался ли спасбросок, frees — успех снимает эффект. Счётчик count растёт здесь же. */
export function answered(effects: Effects, uid: string, answer: { outcome?: readonly Effect[]; passed?: boolean; frees?: boolean }, x: Context): Step {
  const s = begin(effects), find = () => s.effects.find(v => v.uid === uid);
  let e = find();
  if (!e) return s;
  const outcome = answer.outcome ?? (answer.passed === false ? e.retry?.fail : undefined);
  if (outcome) follow(s, e, outcome, x);
  if (answer.passed && answer.frees && !e.count?.successes) drop(s, uid, x);
  if ((e = find()) && e.count && answer.passed !== undefined) {
    const counted = { fails: (e.counted?.fails ?? 0) + Number(!answer.passed), successes: (e.counted?.successes ?? 0) + Number(answer.passed) };
    e = change(s, e, { counted });
    const { fails, successes, onSuccess, then } = e.count!;
    if (successes && counted.successes >= successes) follow(s, e, onSuccess ?? then, x);
    else if (fails && counted.fails >= fails) follow(s, e, then, x);
  }
  return s;
}

/** Сколько раундов осталось, считая от now. Infinity — срок не по времени. */
export const roundsLeft = (e: Pick<Timed, "since" | "until">, now: Stamp) => lastRound(e) - now.round;
/** Прошло время без ходов: вне боя, отдых, перемотка. Снимается всё, чей срок вышел. */
export const outlived = (effects: Effects, x: Context): Step => endEffects(effects, effects.filter(e => roundsLeft(e, x.now) <= 0).map(e => e.uid), x);
/** Срок до минуты включительно: после боя такое не остаётся. */
export const brief = (until: readonly Until[]): boolean => until.some(u => "edge" in u || ("minutes" in u && u.minutes <= 1));
/** Короткий остаток срока восстановления не прекращается с боем. */
export const briefEffect = (e: ActiveEffect): boolean => brief(e.until) && !featureTimer(e.key)?.cooldown;
/** Заклинание держит кого-то вне поля. Бой кончился, а вернуться ему ещё рано: PHB RU, с. 229. */
const holdsAway = (effects: Effects, { concentration }: ActiveEffect) => concentration !== undefined && effects.some(e => e.concentration === concentration && e.mods.some(mod => "away" in mod));
/** После боя остаётся только то, что дольше минуты, и то, что держится не временем: до отдыха, вручную, до выхода из места. */
export const leaveCombat = (effects: Effects, x: Context): Step => endEffects(effects, effects.filter(e => briefEffect(e) && !holdsAway(effects, e)).map(e => e.uid), { quiet: true, ...x });
/** Отдых закончен. now уже сдвинут на 600 или 4800 раундов. Длинный отдых снимает и то, что до короткого. */
export function rested(effects: Effects, who: readonly string[], kind: "short" | "long", x: Context): Step {
  // За час встанет всякий, кто может стоять: PHB RU, с. 292.
  const stands = (e: ActiveEffect) => e.key === lying && e.until.some(u => "manual" in u) && !conditionsOf(effects, e.on).has(incapable);
  const ended = effects.filter(e => who.includes(e.on) && (roundsLeft(e, x.now) <= 0 || stands(e)) ||
    e.until.some(u => "rest" in u && (u.rest === kind || kind === "long") && who.includes(u.by === "source" && e.from ? e.from : e.on)));
  const s = endEffects(effects, ended.map(e => e.uid), x);
  if (kind === "long") for (const e of s.effects.filter(e => e.wanes && who.includes(e.on))) {
    const mods = e.mods.map(mod => "flat" in mod && mod.flat ? { ...mod, flat: mod.flat - Math.sign(mod.flat) } : mod);
    if (mods.some(mod => "flat" in mod && mod.flat)) change(s, e, { mods }); else drop(s, e.uid, x);
  }
  return s;
}

/** Приказ сменил наложению вид: «Смена обличья», PHB RU, с. 277. Срок, концентрация и приказы прежние. */
export function became(effects: Effects, uid: string, { name, mods }: { name: string; mods: Mod[] }): Step {
  const s = begin(effects), e = s.effects.find(v => v.uid === uid);
  if (e) change(s, e, { name, mods });
  return s;
}

// ── Журнал ──
/** Применить записанные изменения наложений: из журнала, после перезапуска. */
export function applyEffects(effects: Effects, changes: readonly Change[]): ActiveEffect[] {
  let out = [...effects];
  for (const c of changes) if ("effectOff" in c) out = out.filter(e => e.uid !== c.effectOff.uid); else if ("effectOn" in c) out = [...out.filter(e => e.uid !== c.effectOn.uid), c.effectOn];
  return out;
}
const same = (a: unknown, b: unknown): boolean => a === b || (!!a && !!b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)
  && [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])));
/** Отменить их. Чего после события коснулся кто-то ещё, то не трогается и возвращается в lost: решает ГМ. */
export function undoEffects(effects: Effects, changes: readonly Change[]): { effects: ActiveEffect[]; lost: Change[] } {
  let out = [...effects];
  const lost: Change[] = [];
  for (const c of [...changes].reverse()) {
    if ("effectOn" in c) {
      if (same(out.find(e => e.uid === c.effectOn.uid), c.effectOn)) out = out.filter(e => e.uid !== c.effectOn.uid);
      else lost.push(c);
    } else if ("effectOff" in c) {
      if (out.some(e => e.uid === c.effectOff.uid)) lost.push(c);
      else out = [...out, c.effectOff];
    }
  }
  return { effects: out.sort((a, b) => a.since.n - b.since.n), lost };
}
export { incapacitated };
