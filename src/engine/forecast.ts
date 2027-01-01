import { acts, always, auto, reaction, type At, type Check, type Part, type Step } from "../skills/kit/index.js";
import { hitChance } from "../dice.js";
import { planChance, planD20 } from "../plan.js";
import { ref, same } from "./book.js";
import { check, shelter } from "./checks.js";
import { testAll } from "./conditions.js";
import { frame, role, type Frame, type Source } from "./frame.js";
import { amount } from "./numbers.js";
import { shortage, beforeInitiative, displayCosts, lacksItem, isTime, outsideOnly, prices, seriesLeft, timePrice, type Plan } from "./price.js";
import { Invalid, Pause, requireThat, Run } from "./runtime.js";
import { indexPreview, repelled, sources } from "./sources.js";
import { area, candidates, countTargets, picking, placedShape, pointFor, range, resolveAt, shiftAim } from "./targets.js";
import { sharePool, validShares } from "./shares.js";
import { canStrikePoint, looseObject } from "./strike-point.js";
import { canFollow } from "./again.js";
import { landing, roomAt } from "./bodies.js";
import { continuation, uncertainTarget } from "./events.js";
import { lacksComponent } from "./items.js";
import { allows, canHelp, drawBlade, grantedWays, helping, loadShot, handAttack, hands, prepare, request } from "./use.js";
import { dropFocus } from "./life.js";
import { preparations } from "./metamagic.js";
import { gives, strikeExtras, type Give, type Sum } from "./signs.js";
import { Unknown } from "./value.js";
import { never, type Area, type Command, type Id, type Price, type Use, type World } from "./world.js";

export interface Targeting {
  kind: "self" | "target" | "point" | "area" | "cells" | "path" | "object" | "either";
  min?: number; max?: number; repeat?: boolean; range?: number; long?: number;
  strike?: true;
  /** Предмета нет на карте фигурой, можно указать его клетку. */
  loose?: true;
  touch?: true;
  shares?: number;
  origin?: import("./world.js").Point; shape?: Area; targets?: Id[]; spare?: boolean | number; direction?: boolean; fromSelf?: boolean; free?: boolean;
  /** Сторона места, которое займёт призванный или перенёсшийся, если оно больше клетки. */
  width?: number;
}
export interface Card {
  help?: true;
  id: string; actor: Id; by: Id; command: Use; name: string; part?: string; art?: string; weapon?: string;
  icon?: { /** Рисунок, выбранный мастером. */ art?: string; baseId?: string; magicId?: string; damage?: string };
  category: "attack" | "skill" | "spell" | "item" | "common" | "effect" | "creature";
  level?: number; costs: Price[]; aim: Targeting; reason?: string;
  /** Сколько это занимало бы в бою: вне его в costs времени нет. */ time?: "action" | "bonus" | "reaction";
  /** «Засада»: места на карте, где можно спрятаться, кстати. */
  hides?: true;
  /** Что даёт: удар, спасбросок, урон, знаки наложения. */ gives?: Give[];
}
export interface Outlook {
  id: Id; chance: number | null; bonus: number | null; dc: number | null; adv?: boolean; dis?: boolean;
  /** Почему кость такая: только то, что смотрящему и так известно. */ why?: string[];
  /** Укрытие цели: прибавка к КД и спасброску Ловкости. */ cover?: 2 | 5;
}
export interface Forecast { legal: boolean; reason?: string; costs: Price[]; targets: Outlook[]; /** Удар по клетке вслепую: есть ли там кто, не сказано. */ dis?: true; why?: string[]; /** Прибавки к урону по единственной цели. */ extra?: Sum[];
  /** Сторона самого большого из тех, кто помещается на выбранном месте. */ width?: number }
/** Размеры тех, кто встанет на точку. Предел опасности или круг ячейки ещё не известен — не известен и размер. */
function bodies(f: Frame): number[] {
  try { return landing(f); }
  catch (e) { if (e instanceof Pause || e instanceof Unknown || e instanceof Invalid) return []; throw e; }
}
function distance(n: number) { return Number.isFinite(n) ? { range: n } : {}; }
export function targeting(f: Frame, at = f.part?.at): Targeting {
  if (!at) {
    const shift = shiftAim(f);
    return shift ? { kind: "point", origin: shift.origin, range: shift.range } : { kind: "self" };
  }
  switch (at.a) {
    case "role": return { kind: "self", targets: candidates(f, at) };
    case "creature": case "object": {
      const max = at.a === "object" && at.equipment ? 1 : countTargets(f, at.count);
      const ids = candidates(f, at);
      const weapon = at.range === "weapon" ? f.blow?.weapon : undefined;
      const long = at.long ?? weapon?.long;
      return { kind: at.a === "creature" ? "target" : "object", min: f.change?.part?.metamagic && f.casting?.tweaks.some(t=>t.targets) ? max : at.min ?? 1, max, targets: ids, ...distance(weapon?.range ?? range(f, at.range)),
        ...(at.repeat ? { repeat: true } : {}), ...(long ? { long } : {}) };
    }
    case "point": {
      const z = placedShape(f), shape = z ? area(f,z.shape) : undefined;
      const path = shape?.s === "cells" || z?.shape.s === "wall" && z.shape.bends || at.count !== undefined;
      const width = shape || path ? 1 : Math.max(1, ...bodies(f));
      return { kind: path ? "cells" : shape ? "area" : "point", ...distance(range(f, at.range)), ...(width > 1 && { width }), ...(at.free ? { free: true } : {}),
        ...(shape ? { shape, ...(!path && (shape.s === "wall" || shape.s === "line") && { direction: true }) } : {}),
        ...(path && shape ? { max: at.count !== undefined ? amount(f, at.count) : shape.count ?? Math.floor(shape.size / 5) } : at.count !== undefined ? { max: amount(f, at.count) } : {}) };
    }
    case "area": {
      const shape = area(f, at.shape), fromSelf = at.from === "self" || typeof at.from === "object" && "kind" in at.from;
      return { kind: shape.s === "cells" ? "cells" : "area", shape, fromSelf, ...(shape.count && { max: shape.count }),
        // Куб от точки ложится по клеткам одним касанием, поворачивать нечего.
        direction: ["cone","line","wall"].includes(shape.s) || fromSelf && shape.s === "cube", ...(at.from === "self" || (typeof at.from === "object" && "kind" in at.from) ? {} : distance(range(f, at.from))),
        ...(at.spare ? { spare: at.spare === "chosen" ? true : amount(f, at.spare) } : {}) };
    }
    case "around": case "inside": {
      const targets = candidates(f, at);
      const max = at.a === "around" && at.count !== undefined ? amount(f, at.count) : picking(f, at) ? targets.length : undefined;
      return max === undefined ? { kind: "self", targets, ...(at.a === "around" && at.spare
        ? { spare: at.spare === "chosen" ? true : amount(f, at.spare) } : {}) } : { kind: "target", targets, min: 1, max };
    }
    case "either": {
      const radii = at.of.map(a => "range" in a ? range(f, a.range) : undefined);
      const shared = radii[0];
      const more = at.next && "count" in at.next ? amount(f, at.next.count ?? 1) : 0;
      return { kind: "either", targets: candidates(f, at), min: 1, max: 1 + more,
        ...(shared !== undefined && radii.every(n => n === shared) ? distance(shared) : {}) };
    }
    default: return never(at);
  }
}
function category(s: Source): Card["category"] {
  if (s.item) return "item";
  if (s.live) return "effect";
  const e = s.entry;
  if (!e || "variants" in e) return "creature";
  if (e.kind === "spell") return "spell";
  if ("act" in e && same(e.act, acts.attack)) return "attack";
  if ("from" in e && e.from && "everyone" in e.from) return "common";
  return "skill";
}
type Need = NonNullable<Part["needs"]>[number];
const unmet = (f: Frame): Need[] => f.part?.needs?.filter(c => !testAll(f, [c])) ?? [];
/** Этого у героя нет вовсе: уровень не тот, выбран другой вариант. Кнопка ничего бы не сказала. */
const foreign = (c: Need) => c.if === "level" || c.if === "picked" || c.if === "knows" || c.if === "not" && c.of.if === "level";
const named = (what: readonly { name: string }[]) => what.map(w => w.name).join(" или ");
function lack(c: Need, f: Frame): string | undefined {
  switch (c.if) {
    case "holds": return "Нет в руках: " + named(c.what);
    case "carries": return "Нет с собой: " + named(c.what);
    // PHB 177: прячется тот, кого не видят ясно.
    case "outOfSight": return "Нужно укрытие";
    case "pool": return c.is === "notFull" ? "Запас полон" : "Запас пуст";
    case "active": return "Сначала: " + c.what.name;
    case "exists": case "placed": return "Нет на поле";
    case "turnOf": return "Не ваш ход";
    case "canSpeak": return "Нельзя говорить";
    case "hears": return "Не услышит";
    case "hands": return "Руки заняты";
    case "light": return c.is.includes("dark") ? "Нужна тень" : "Мало света";
    case "moved": return c.max !== undefined ? "Вы уже шли" : "Нужен разбег";
    // Зверя ещё не завели или он погиб: действовать некому, а не нельзя.
    case "able": return f.r.has(role(f, c.who)) ? "Не может действовать" : "Нет на поле";
    case "not": switch (c.of.if) {
      case "active": return "Уже действует";
      case "exists": return "Уже есть";
      case "wears": return "Мешают доспехи";
      case "light": return "Слишком светло";
    }
  }
}
/** Чего не хватает: «Нет в руках: Инструменты кузнеца», «Нужно укрытие». Прочие условия видны на поле. */
function missing(f: Frame) {
  const needs = unmet(f);
  // Условия выполнены, а продолжить нечем: предмета, который занял бы действие, у героя нет.
  if (!needs.length && f.part?.do?.some(d => d.do === "again")) return "Нечего применить";
  return needs.map(c => lack(c, f)).find(Boolean) ?? "Недоступно";
}
/** Что входит в серию существа. Наборов бывает несколько, и на кнопке нужен состав, а не слово «Мультиатака» трижды. */
function series(f: Frame) {
  const { part } = f, left = seriesLeft(f);
  const list = part?.do?.length && part.do.every(d => d.do === "again") ? part.do.flatMap((d, i) => d.do !== "again" || left?.[i] === 0 ? [] : [left ? { ...d, count: left[i] } : d]) : [];
  return list.map(d => d.what.map(w => "name" in w ? w.name : "Заклинание").join(" или ") + (d.mode === "ranged" ? " издали" : "") + (typeof d.count === "number" && d.count > 1 ? " ×" + d.count : "")).join(", ");
}
function offered(f: Frame, plan: Plan | undefined, error?: string): Card {
  const { entry, part, r, by, bearer, index, aim } = f;
  const skill = entry && !f.grant ? ref(entry) : f.key, level = plan?.slot ?? f.spell?.level;
  const command: Use = { type: "use", ...(outsideOnly(entry,part) && { outside: true }), actor: bearer, skill, part: index, ...aim,
    ...(by === bearer ? {} : { by }), ...(f.live ? { active: f.live.key } : {}), ...(f.item ? { item: f.item } : {}),
    ...(plan && plan.costs.some(c => c.kind === "slot") ? { slot: plan.slot, pact: plan.costs.some(c => c.pact) } : {}) };
  // У карточки без ячейки бывает платный вариант. Вне боя второго вопроса нет.
  if (command.outside && plan && command.slot === undefined) command.slot = plan.slot;
  const cost = plan ? displayCosts(plan) : timePrice(f);
  const weapon = f.blow?.weapon?.name && f.blow.weapon.name + (f.blow.weapon.tags.includes("hurled") ? " · Метание" : "");
  const help = helping(f);
  const name = part?.ready === "release" || help ? part!.name : weapon ?? entry?.name ?? part!.name;
  const arm = f.blow?.weapon;
  const item = r.actor(bearer).items.find(i => i.id === (f.item ?? arm?.id));
  const icon = arm || item || part?.art ? { ...(part?.art && { art: part.art }), ...(item?.baseId && { baseId: item.baseId }), ...(item?.magicId && { magicId: item.magicId }),
    ...(arm?.damage && { damage: arm.damage }) } : undefined;
  const issued = { ...f, slot: level ?? 0, spent: plan?.spent ?? 0 };
  let intent: Targeting;
  try { intent = entry && "use" in entry && entry.use === "card" ? { kind: "self" } : targeting(issued); }
  catch (e) {
    if (!(e instanceof Unknown || e instanceof Pause || e instanceof Invalid)) throw e;
    intent = { kind: "self" };
  }
  if (part?.at?.a === "creature" && part.at.range === "touch" && !part.at.sees && intent.range===5) intent.touch = true;
  if (canStrikePoint(f) && (intent.kind === "target" || intent.kind === "either")) intent.strike = true;
  if (intent.kind === "object" && looseObject(f)) intent.loose = true;
  const facts = help ? [] : gives(issued);
  const pool = sharePool(part?.do);
  if (pool !== undefined && intent.kind === "target") {
    try {
      intent.shares = amount(issued,pool);
      intent.max = Math.min(intent.max ?? Infinity,intent.shares);
    } catch (e) { if (!(e instanceof Pause || e instanceof Unknown)) throw e; }
  }
  return { id: "", actor: bearer, by, name, command, aim: intent, category: category(f), costs: cost, ...(plan?.time && { time: plan.time }),
    ...(facts.length ? { gives: facts } : {}),
    ...(help ? { help:true as const } : icon && { icon }),
    ...(level !== undefined ? { level } : {}), ...(weapon ? { weapon } : {}), ...(entry && !help ? { art: entry.id } : {}), ...(entry && "act" in entry && same(entry.act, acts.hide) ? { hides: true as const } : {}),
    ...(f.change ? {part:f.change.part!.name} : f.casting?.magic?.ritual ? { part: "Ритуал" } : part && name !== part.name ? { part: part.name } : !entry && series(f) ? { part: series(f) } : {}), ...(error ? { reason: error } : {}) };
}
function admissible(f: Frame, plan: Plan) {
  return f.r.probe(() => {
    const paid = { ...f, slot: plan.slot, spent: plan.spent, die: plan.die };
    // Карточку разыгрывают словами: адресата вложенного действия стол не ищет.
    return testAll(paid, f.part?.needs) && (f.entry && "use" in f.entry && f.entry.use === "card" || canFollow(paid));
  });
}
/** Одна карточка на назначаемое действие и ступень ячейки. Размер расхода может уточняться вопросом. */
export function cards(world: World, id: Id, outside: boolean | "scene" = false): Card[] {
  const r = new Run(world, {}, true);
  indexPreview(r);
  if (outside === "scene" && !beforeInitiative(r)) return [];
  if (!r.has(id) || r.actor(id).unknown || r.actor(id).dead) return [];
  const rows: Card[] = [];
  for (const unit of r.actors()) {
    if (unit.dead || unit.unknown || unit.object && unit.id === id ||
        (unit.id !== id && !r.state.active.some(a => a.bearer === unit.id) &&
        !(unit.species && r.book.creatures.get(unit.species)?.parts.some(p => p.helpers !== undefined)))) continue;
    for (const src of sources(r, unit)) {
      if (unit.object && (!src.live?.item || src.source !== id)) continue;
      const e = src.entry;
      if (e && "use" in e && e.use === "text") continue;
      const casters = e?.kind === "spell" ? unit.magic?.[ref(e)] : undefined;
      for (const [i,p] of src.parts.entries()) {
        if (e && outside !== "scene" && outside !== outsideOnly(e,p)) continue;
        if (isTime(p.how, always) || (isTime(p.how, reaction) && !p.ready) || isTime(p.how, auto) || (p.on && !continuation(p))) continue;
        const base = frame(r, src, p, i);
        if (base.by !== id && !canHelp(base, id)) continue;
        const weapons = handAttack(p) ? hands(unit, true,r).filter(w => p.check?.check === "attack" && p.check.mode === w.mode) : [undefined];
        for (const w of weapons) for (const mage of casters?.length ? casters : [undefined]) {
          if (mage?.prepared === false || mage?.ritual && outside !== "scene") continue;
          const aim = { ...(w ? { weapon: w.id } : {}), ...(mage ? { magic: mage.id } : {}) };
          const only = prepare(r, src, i, aim, id), each = grantedWays(only);
          const bases = each.length ? each.map(way => prepare(r, src, i, { ...aim, way }, id)) : [only];
          for (const f of bases.flatMap(preparations)) try {
            if (outside !== "scene" && outside !== outsideOnly(f.entry, f.part) || !allows(f)) continue;
            const available = prices(f);
            const plans = available.filter(plan => admissible(f, plan));
            const ok = !available.length || !!plans.length;
            // Нет самой вещи — нет и кнопки: чужой комплект целителя предлагать незачем.
            if (!plans.length && (f.change || lacksItem(f) || unmet(f).some(foreign))) continue;
            if (!plans.length) { rows.push(offered(f, undefined, ok ? shortage(f) : missing(f))); continue; }
            // Без алмаза за 300 зм стол откажет, поэтому и кнопка говорит об этом сразу (PHB 2014, с. 203).
            const bare = lacksComponent(f);
            if (bare) { rows.push(offered(f, undefined, bare)); continue; }
            const levels = new Set<string>();
            for (const plan of plans) {
              const key = String(plan.slot) + "/" + plan.costs.some(c => c.pact);
              if (levels.has(key)) continue;
              levels.add(key);
              rows.push(offered(f, plan));
            }
          } catch (error) {
            if (error instanceof Pause || error instanceof Unknown) rows.push(offered(f, undefined));
            else if (error instanceof Invalid) rows.push(offered(f, undefined, error.message));
            else throw error;
          }
        }
      }
    }
  }
  return rows.map((card, i) => ({ ...card, id: String(i) }));
}
/** Если предмет на существе, спасбросок может понадобиться только его
 * владельцу при выполнении условия. Подсказка следует той же ветке записи. */
function ownerCheck(f: Frame, steps?: readonly Step[]): Check | undefined {
  for (const d of steps ?? []) {
    if (d.do === "try" && d.at?.a === "role" && role(f,d.at.who) === f.target) return d.check;
    if (d.do === "when") return ownerCheck(f,testAll(f,d.if) ? d.then : d.otherwise);
  }
  return;
}
function odds(f: Frame, spec?: Check): Outlook {
  const hidden = { id: f.target, chance: null, bonus: null, dc: null };
  if (!spec && f.equipment) spec = ownerCheck(f,f.part?.do);
  if (!spec || !f.r.has(f.target) || f.r.actor(f.target).noHp || f.r.actor(f.by).unknown) return hidden;
  // О незнакомой цели известно лишь, помогает ли что-нибудь удару.
  const veiled = f.r.actor(f.target).unknown;
  if (veiled && spec.check !== "attack") return hidden;
  try {
    if (uncertainTarget(f) || spec.check === "roll" || spec.check === "contest") return hidden;
    const c = check(f, spec), shielded = shelter(f, spec);
    const adv = c.adv && !c.dis, dis = c.dis && !c.adv;
    const mode = adv ? "advantage" : dis ? "disadvantage" : "normal";
    const edge = { ...(adv ? { adv } : {}), ...(dis ? { dis } : {}), ...(c.why?.length ? { why: c.why } : {}), ...(shielded ? { cover: shielded } : {}) };
    if (veiled) return { ...hidden, ...edge };
    // К постоянной прибавке нельзя просто прибавить среднюю грань. Вблизи
    // границы попадания считаются все исходы тех же костей, что и при броске.
    const success = c.automatic !== undefined ? Number(c.automatic) :
      c.dice?.length ? Math.min(1, planChance(planD20({
        kind: c.kind === "attack" || c.kind === "save" ? c.kind : "check",
        label: c.stat.name, mode, bonus: c.bonus, dice: c.dice, critFrom: c.critFrom,
      }), c.dc)) : hitChance(c.bonus, c.dc, mode, c.kind === "attack", c.critFrom);
    return { id: f.target, dc: c.dc, bonus: c.bonus, chance: c.kind === "save" ? 1 - success : success,
      ...edge };
  } catch (error) {
    if (error instanceof Pause || error instanceof Unknown) return hidden;
    throw error;
  }
}
/** PHB 203. Прежняя концентрация обрывается в начале нового заклинания, поэтому
 * бросок цели считается уже без неё. Считаем по копии, сам снимок не меняется. */
function castAnew(world: World, command: Extract<Command, {type:"attack"|"use"}>): World {
  try {
    const f = request(new Run(world, {}, true), command), focus = f.r.actor(f.by).focus;
    if (!f.spell?.concentration || f.noConcentration || !focus) return world;
    const quiet = { ...world, trace: undefined, history: undefined };
    const r = new Run(quiet);
    try { dropFocus(r, f.by); return { ...quiet, state: r.state }; }
    catch (e) {
      if (!(e instanceof Pause || e instanceof Unknown)) throw e;
      // Снятие само о чём-то спрашивает. Для прогноза хватает того, что его больше нет.
      const { active } = world.state;
      return { ...world, state: { ...world.state, active: active.filter(a => a.focus !== focus) } };
    }
  } catch (e) {
    if (e instanceof Pause || e instanceof Unknown || e instanceof Invalid) return world;
    throw e;
  }
}
export function forecast(scene: World, command: Extract<Command, {type:"attack"|"use"}>): Forecast {
  const now = outlook(scene, command), world = now.legal ? castAnew(scene, command) : scene;
  if (world === scene) return now;
  // Решение и цена принимаются до обрыва: вялость после Ускорения не запрещает уже начатое заклинание.
  const then = outlook(world, command);
  return then.legal ? { ...then, costs: now.costs } : now;
}
function outlook(world: World, command: Extract<Command, {type:"attack"|"use"}>): Forecast {
  const r = new Run(world, {}, true);
  indexPreview(r);
  let costs: Price[] = [];
  try {
    const f = request(r, command);
    requireThat(allows(f), "Недоступно");
    const plan = prices(f).find(p => (command.slot === undefined || p.slot === command.slot) &&
      (command.pact === undefined || command.pact === p.costs.some(c => c.pact)));
    requireThat(plan, shortage(f));
    costs = displayCosts(plan);
    f.slot = plan.slot; f.spent = plan.spent;
    if (f.casting) f.casting.slot = plan.slot;
    loadShot(f, plan); f.die = plan.die;
    requireThat(admissible(f, plan), missing(f));
    if (f.entry && "use" in f.entry && f.entry.use === "card") return { legal: true, costs, targets: [] };
    if (f.cell) return { legal:true, costs, targets:[], ...(f.cell.blind && { dis:true as const, why:["Помеха: Цели не видно"] }) };
    if (!f.part?.at) {
      const shift = shiftAim(f);
      if (shift) pointFor(f,shift.origin,shift.range,false,shift.sees);
    }
    const ids = r.probe(() => resolveAt(f,f.part?.at)).filter(id => !f.spell || !repelled(r, ref(f.spell), f.by, id));
    const widths = f.part?.at?.a === "point" && f.aim.point && !f.aim.cells?.length ? bodies(f) : [], fit = widths.filter(w => w === 1 || roomAt(f, f.aim.point!, w));
    requireThat(!widths.length || fit.length, "Не помещается", "blocked");
    const width = Math.max(1, ...widths) > 1 ? { width: Math.max(...fit) } : {};
    const few = lacksComponent(f, ids);
    requireThat(!few, few ?? "");
    if (f.aim.shares) {
      const pool = sharePool(f.part?.do);
      requireThat(pool !== undefined && validShares(amount(f,pool),ids,f.aim.shares),"Неверные доли");
    }
    try { drawBlade(f); }
    catch (e) {
      if (!(e instanceof Pause)) throw e;
      return { legal: true, costs, ...width, targets: ids.map(id => ({ id, chance: null, bonus: null, dc: null })) };
    }
    const extra = ids.length === 1 ? strikeExtras({ ...f, target: ids[0]! }) : [];
    return { legal: true, costs, ...width, ...(extra.length && { extra }), // Одна цель или несколько, знают и условия броска: щит мастера щитов, парные чары.
      targets: ids.map(target => odds({ ...f, target, chosen: ids }, f.part?.check)) };
  } catch (error) {
    if (error instanceof Invalid) return { legal: false, reason: error.message, costs, targets: [] };
    if (error instanceof Pause || error instanceof Unknown) return { legal: true, costs, targets: [] };
    throw error;
  }
}
