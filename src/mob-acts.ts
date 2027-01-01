// Правка действий своего моба по частям. readAct показывает действие величинами, которые мастер правит руками, editAct меняет
// ровно одну из них. Чего этими величинами не выразить, остаётся в действии нетронутым и названо в rest словами: любое действие
// книги можно открыть, закрыть и поправить, ничего в нём не потеряв.
import { basicNames, condition, effectLines, searchAct } from "./mob-words.js";
import { abilityModifier as mod, type Ability } from "./character.js";
import { creatureTypeNames } from "./data/creatureTypes.js";
import { damageName } from "./damageTypes.js";
import { exhaustion, states } from "./data/states.js";
import type { DamageType } from "./items.js";
import { kept } from "./legacy.js";
import type { Amount, Check, Condition, Cost, Creature, CreatureType, Effect, Filter, Imposed, Mechanic, Outcome, RollPlan, Size, Target, Trigger, Until, When } from "./mechanic.js";
import { builtAct, damageParts, masteryOf, ownSource, plusBy, type MobAct, type MobRecipe, type Plus } from "./mob.js";
import { formatDice, saveWord } from "./notation.js";
import { creatureSpell, spellModifier, type SpellAct } from "./mob-spells.js";
import { diceExpr, planD20, planDamage, resolveRoll, rollFaces } from "./plan.js";
import { average, type Face } from "./dice.js";

// ── Действие величинами ──
export type ActCost = "action" | "bonus" | "reaction" | "free" | "legendary";
export type ActShape = "one" | "self" | "cone" | "line" | "sphere" | "cube" | "cylinder";
/** Срок состояния: до конца хода цели, до конца следующего хода моба, минута с повторным спасброском, минута, пока не снимут. */
export type ActTerm = "turn" | "source" | "save" | "minute" | "stay";
export type ActStatus = Condition | "exhaustion";
/** rule есть только у числа, которое придумал мастер: столько вышло бы по правилу. */
export interface ActNumber { value: number; rule?: number }
/** Часть урона. type "" — тип стол спросит у мастера. n 0 — одна прибавка. */
export interface ActDamage { id: string; n: number; d: number; plus: number; mod: boolean; type: DamageType | "" }
export interface ActState {
  id: ActStatus;
  /** Чем от него спасаются после попадания. null — ничем, без поля — спасбросок уже есть у самого действия. */ resist?: Ability | null;
  dc?: ActNumber; /** Характеристика моба, от которой считается сложность. */ own?: Ability;
  /** У истощения срока нет: ступень держится до отдыха. */ term?: ActTerm;
}
/** Чего редактор не выражает. gm — и стол сам не разыгрывает. */
export interface ActRest { id: string; text: string; gm?: true }
export interface ActParts {
  cost: ActCost; /** Сколько легендарных действий стоит. */ price?: number;
  limit: { kind: "none" | "recharge" | "day" | "slot"; count: number };
  shape?: ActShape; count: number; reach: number; long?: number; size: number; width?: number;
  check: { kind: "attack" | "save" | "auto"; mode: "melee" | "ranged"; number: ActNumber; own: Ability; versus: Ability; half: boolean };
  parts: ActDamage[]; status?: ActState; rest: ActRest[];
}
export type ActEdit = {
  name?: string; art?: string; cost?: ActCost; price?: number; limit?: ActParts["limit"]; shape?: ActShape; count?: number; reach?: number; /** null — второй дальности нет. */ long?: number | null; size?: number; width?: number;
  check?: Partial<Pick<ActParts["check"], "kind" | "mode" | "own" | "versus" | "half">>; /** null — вернуть число по правилу. */ number?: number | null;
  parts?: readonly ActDamage[]; status?: ActState | null; /** Убрать строку rest. */ drop?: string;
};

type Side = keyof Outcome;
type Hurt = Extract<Effect, { kind: "damage" }>;
type Lay = Extract<Effect, { kind: "apply" }>;
type SaveCheck = Extract<Check, { kind: "save" }>;
type Then = Extract<Effect, { kind: "check" }> & { check: SaveCheck };

const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].every(k => same(x[k], y[k]));
};
const without = <T extends object, K extends keyof T>(value: T, ...keys: K[]): Omit<T, K> => Object.fromEntries(Object.entries(value).filter(([k]) => !keys.includes(k as K))) as Omit<T, K>;

/** Куда попадает главное последствие. */
const sideOf = ({ check }: Pick<Mechanic, "check">): Side => check?.kind === "attack" ? "hit" : check?.kind === "save" ? "fail" : "always";
const mainOf = (act: Mechanic): Effect[] => act.outcome[sideOf(act)] ?? [];
const countable = (dice: Amount): dice is Extract<Amount, { n: number }> | { fixed: number } => "n" in dice || "fixed" in dice;
const hurtOf = (list: readonly Effect[]): number => list.findIndex(e => e.kind === "damage" && !e.to && e.parts.every(p => countable(p.dice)));

// ── Состояние и срок ──
const targetTurn = { of: "target", at: "turnEnd" } as const, sourceTurn = { of: "source", at: "turnEnd" } as const;
const untilOf: Readonly<Record<ActTerm, Until[]>> = { turn: [{ edge: targetTurn, skip: 0 }], source: [{ edge: sourceTurn, skip: 1 }], save: [{ minutes: 1 }], minute: [{ minutes: 1 }], stay: [{ manual: true }] };
const isSave = (check: Check): check is SaveCheck => check.kind === "save";
/** Срок простого состояния. undefined — состояние сложнее, чем умеет редактор. guard — спасбросок, которым от него отбивались. */
function termOf({ effect, to }: Lay, guard: SaveCheck | undefined): ActTerm | undefined {
  const [id] = effect.conditions, { retry, until } = effect;
  if (to || !id || !same(without(effect, "retry", "until"), without(condition(id), "until"))) return undefined;
  if (retry) return same(until, untilOf.save) && same(retry.at, targetTurn) && guard && same(retry.check, without(guard, "half")) ? "save" : undefined;
  return (["turn", "source", "minute", "stay"] as const).find(term => same(until, untilOf[term]));
}
interface Found { at: number; status: ActState; check?: SaveCheck }
function statusIn(act: Mechanic): Found | undefined {
  const list = mainOf(act), own = act.check?.kind === "save" ? act.check : undefined, strike = act.check?.kind === "attack";
  const plainOf = (e: Effect, guard: SaveCheck | undefined): ActState | undefined => {
    if (e.kind === "exhaust") return e.levels === 1 ? { id: "exhaustion" } : undefined;
    const term = e.kind === "apply" ? termOf(e, guard) : undefined;
    return term && e.kind === "apply" ? { id: e.effect.conditions[0]!, term } : undefined;
  };
  for (const [at, e] of list.entries()) {
    const status = plainOf(e, own);
    if (status) return { at, status: { ...status, ...(strike ? { resist: null } : {}) } };
    if (!strike || e.kind !== "check" || !isSave(e.check) || e.check.half || !("fixed" in e.check.dc)) continue;
    const { fail = [], ...others } = e.outcome, then = fail.length === 1 && !Object.keys(others).length ? plainOf(fail[0]!, e.check) : undefined;
    if (then) return { at, status: { ...then, resist: e.check.ability }, check: e.check };
  }
  return undefined;
}

// ── Числа ──
const ruleOf = (r: MobRecipe, ability: Ability, dc: boolean) => (dc ? 8 : 0) + masteryOf(r) + mod(r.scores[ability]);
const numberOf = (bonus: unknown): number => (bonus as { fixed?: number } | undefined)?.fixed ?? 0;
const isOwn = (bonus: unknown) => (bonus as { own?: true } | undefined)?.own === true;
const viewed = (bonus: unknown, rule: number): ActNumber => ({ value: numberOf(bonus), ...(isOwn(bonus) ? { rule } : {}) });
/** От чего обычно считают, когда этого никто не назвал: удар от Силы, выстрел от Ловкости, яд и выдох от Телосложения. */
const usual = ({ check }: Mechanic): Ability => check?.kind === "attack" ? check.mode === "ranged" ? "dex" : "str" : "con";
const abilityOf = (plus: Plus | undefined): Ability | undefined => !plus ? undefined : typeof plus === "string" ? plus : plus.of;
/** Характеристика моба, которая стоит за действием. */
const ownOf = ({ act, by, dc, plus }: MobAct): Ability => by ?? plus?.map(abilityOf).find(a => a) ?? dc ?? usual(act);

/** Прибавки держатся за сами кости: порядок частей от правки меняется. */
type Pluses = Map<Amount, Plus>;
const plusesOf = ({ act, plus }: MobAct): Pluses => new Map(damageParts(act).flatMap((dice, i) => plus?.[i] ? [[dice, plus[i]] as const] : []));
function closed(own: Omit<MobAct, "plus">, pluses: Pluses): MobAct {
  const plus = damageParts(own.act).map(dice => pluses.get(dice) ?? null);
  return kept({ ...own, plus: plus.some(Boolean) ? plus : undefined });
}

// ── Слова о том, чего редактор не меняет ──
const short: Readonly<Record<Ability, string>> = { str: "СИЛ", dex: "ЛОВ", con: "ТЕЛ", int: "ИНТ", wis: "МДР", cha: "ХАР" };
const sizeWords: Readonly<Record<Size, string>> = { tiny: "крошечный", small: "маленький", medium: "средний", large: "большой", huge: "огромный", gargantuan: "исполинский" };
const triggers: Readonly<Record<Trigger, string>> = { attackDeclared: "по нему бьют", attackKnown: "по нему попали", damageKnown: "урон уже известен", casting: "рядом колдуют", leavesReach: "враг уходит из досягаемости", turnStart: "начало хода",
  turnEnd: "конец хода", otherTurnEnd: "конец чужого хода", enter: "кто-то подошёл", down: "кто-то упал до 0 хитов", dies: "кто-то погиб", vanish: "исчезает", damaged: "он получил урон", saveFailed: "спасбросок провален", initiative: "бросок инициативы", used: "карточка оплачена", targetedBy: "он стал целью", moves: "цель двинулась", falls: "кто-то падает", ready: "повод называет мастер" };
const upper = (text: string) => text && text[0]!.toUpperCase() + text.slice(1), stop = (text: string) => text.replace(/[^.!?…]$/, "$&.");
const listed = (words: readonly (string | number | false | undefined)[]) => words.filter(Boolean).join(", ");
const timeText = (minutes: number) => minutes === 1 ? "1 минута" : minutes < 60 ? minutes + " мин" : minutes % 1440 === 0 ? minutes / 1440 + " дн." : +(minutes / 60).toFixed(1) + " ч";
function untilText(until: readonly Until[]): string {
  return listed(until.map(u => "edge" in u ? `до ${u.edge.at === "turnEnd" ? "конца" : "начала"} ${"skip" in u && !u.skip ? "" : "следующего "}хода ${u.edge.of === "source" ? "моба" : "цели"}`
    : "minutes" in u ? timeText(u.minutes) : "concentration" in u ? "концентрация" : "rest" in u ? `до ${u.rest === "long" ? "долгого" : "короткого"} отдыха` : "uses" in u ? `на ${u.uses} раз`
    : "leave" in u ? "пока внутри" : "down" in u ? u.down === "source" ? "пока на ногах хозяин" : "до 0 хитов" : "incapacitated" in u ? u.incapacitated === "source" ? "пока дееспособен хозяин" : "пока дееспособен" : "beyond" in u ? `пока не дальше ${u.beyond} фт` : "raging" in u ? "пока длится ярость" : "drained" in u ? "пока есть временные хиты" : "пока не снимут"));
}
const amountText = (dice: Amount): string => "fixed" in dice ? String(dice.fixed) : "n" in dice ? formatDice(diceExpr(dice))
  : ({ spellMod: "модификатор заклинаний", attackMod: "модификатор атаки", hpMax: "максимум хитов", level: "уровень", slot: "круг ячейки", dealt: "сколько нанёс", speed: "скорость" } as const)[dice.of] + (dice.times ? " × " + dice.times : "");
const dcText = (dc: unknown) => "Сл " + numberOf(dc);
const skillText = "Атлетика или Акробатика";
function checkText(check: Check): string {
  if (check.kind === "save") return `спасбросок ${saveWord(check, a => short[a])}, ${dcText(check.dc)}`;
  if (check.kind === "ability") return `проверка ${check.ability === "casting" ? "заклинательной характеристики" : short[check.ability]}${check.skill ? ` (${skillText})` : ""}, ${dcText(check.dc)}`;
  return check.kind === "attack" ? "бросок атаки" : "состязание";
}
function filterText({ foe, type, notType, maxSize, condition: having, grappledByActor, willing, hp, hpUpTo, hurt, inorganic, flying, dim }: Filter): string {
  return listed([type && type.map(t => creatureTypeNames[t]).join(" или "), notType && "не " + notType.map(t => creatureTypeNames[t]).join(" и не "), maxSize && `размер не больше: ${sizeWords[maxSize]}`,
    having && having.map(c => states[c].name.toLowerCase()).join(" или "), grappledByActor && "схваченный этим мобом", foe && "враг", willing && "кто согласен", hp && (hp === "zero" ? "с 0 хитов" : "с хитами"), hpUpTo !== undefined && `не больше ${hpUpTo} хитов`, hurt && "хиты не полные", flying && "летит", dim && "в тусклом свете или темноте", inorganic && "из неорганического"]);
}
function imposedText({ name, until, retry, escape, tick, endsOn, count, onEnd, ...e }: Imposed): string {
  const does = effectLines(e).filter(line => line !== name);
  return listed([`«${name}»${does.length ? ` (${does.join(", ")})` : ""}`, untilText(until), retry && "повторный " + checkText(retry.check), escape && "вырваться" + (escape.check ? ": " + checkText(escape.check) : ""),
    tick && `каждый ход: ${tick.outcome.map(effectText).join(", ")}`, endsOn && "кончается: " + listed(endsOn.map(what => ({ hurt: "урон", shaken: "встряска", attacks: "своя атака", casts: "своё заклинание", harms: "заклинание по врагу", unconscious: "потеря сознания", shaped: "Дикий облик", allies: "нападение союзника", wronged: "вред от хозяина или его союзника" })[what])),
    count && "считает провалы", onEnd?.length && "потом: " + onEnd.map(effectText).join(", ")]);
}
function effectText(e: Effect): string {
  switch (e.kind) {
    case "damage": return `урон ${e.parts.map(({ dice, type }) => `${amountText(dice)} ${typeof type === "string" ? damageName(type).toLowerCase() : "на выбор"}`).join(" и ")}${e.to ? " самому мобу" : ""}`;
    case "lose": return `потеря хитов ${amountText(e.dice)}`;
    case "heal": return `лечение ${amountText(e.dice)}${e.to ? " самому мобу" : ""}`;
    case "temp": return `временные хиты ${amountText(e.dice)}`;
    case "hpMax": return `максимум хитов цели ${e.sign < 0 ? "меньше" : "больше"} на ${amountText(e.dice)}${e.until.length ? ", " + untilText(e.until) : ""}`;
    case "apply": return e.effect.mods.some(m => "immuneTo" in m) ? "второй раз на того же не действует" : imposedText(e.effect);
    case "reveal": return "открывает защиты";
    case "slot": return "возвращает ячейку";
    case "exhaust": return `истощение +${e.levels}`;
    case "end": return e.what === "concentration" ? "обрывает концентрацию" : `снимает ${e.what === "condition" ? `«${states[e.id as Condition]?.name ?? e.id}»` : "наложение"}`;
    case "move": if (e.how === "put") return "ставит цель в названную клетку";
      if (e.how === "in" || e.how === "out") return e.how === "in" ? "затягивает внутрь" : "выталкивает наружу";
      if ("of" in e.feet && e.feet.of === "speed" && e.how !== "push" && e.how !== "pull") return `перемещение: ${e.feet.times === 0.5 ? "половина скорости" : "скорость"}${e.feet.mode === "fly" ? " полёта" : ""}`;
      return e.how === "push" ? `отталкивает на ${amountText(e.feet)} фт` : e.how === "pull" ? `подтягивает на ${amountText(e.feet)} фт` : e.how === "teleport" ? `телепортация на ${amountText(e.feet)} фт` : `перемещение: ${amountText(e.feet)}`;
    case "check": return `${checkText(e.check)}: ${outcomeText(e.outcome)}${"half" in e.check && e.check.half ? ", успех — половина" : ""}`;
    case "use": return e.mechanic === searchAct ? "проверка Внимательности" : basicNames[e.mechanic] ? `даёт «${basicNames[e.mechanic]}»` : "повторяет другое действие этого моба";
    case "ask": return e.text;
    case "place": return `оставляет на поле «${e.what.name}»`;
    case "summon": return "призывает существ";
    case "pool": return `запас ${amountText(e.dice)} хитов: ${imposedText(e.effect)}`;
    case "form": return "меняет облик";
    case "hide": return "Засада";
    case "stabilize": return "стабилизирует";
    case "cancel": return "прерывает чужое действие";
    case "outcome": return e.set === "success" ? "спасбросок становится успешным" : "меняет исход броска";
    case "if": return `если цель ${filterText(e.target) || "подходит"}: ${e.then.map(effectText).join(", ")}${e.else?.length ? "; иначе: " + e.else.map(effectText).join(", ") : ""}`;
    case "around": return `вокруг на ${e.size} фт: ${outcomeText(e.outcome)}`;
    case "table": return `бросок к${e.die} по таблице`;
    case "share": return `${amountText(e.pool)} хитов на всех`;
    case "revive": return "возвращает к жизни";
    case "slay": return "убивает";
    case "leave": return "сам исчезает";
    case "turns": return "даёт ходы подряд";
    case "weapon": return "удар своим оружием";
    case "shots": return `ещё выстрелов: ${e.n}`;
    case "become": return e.name;
  }
}
const sides: Readonly<Record<Side, string>> = { always: "Всегда", hit: "При попадании", miss: "При промахе", crit: "При крите", fail: "При провале", success: "При успехе" };
const outcomeText = (outcome: Outcome) => (Object.entries(outcome) as [Side, Effect[]][]).flatMap(([side, list]) => list.map(e => (side === "fail" || side === "hit" ? "" : sides[side].toLowerCase() + " ") + effectText(e))).join(", ");
const whenText = (w: When) => listed([w.hit && "только если попали", w.hp === "positive" && "пока есть хиты", w.hp === "zero" && "при 0 хитов", w.notTookDamage && "если не задело: " + w.notTookDamage.map(t => damageName(t).toLowerCase()).join(", "), w.target && "цель: " + filterText(w.target)]) || "при условии из описания";
const asksGm = (e: Effect): boolean => e.kind === "ask" || e.kind === "check" && Object.values(e.outcome).flat().some(asksGm) || e.kind === "if" && [...e.then, ...e.else ?? []].some(asksGm);

/** Всё, что в действии есть сверх величин редактора, по строке на каждое. */
function restOf(act: Mechanic, shape: ActShape | undefined, found: Found | undefined): ActRest[] {
  const { manual, when, target, choose = [], alt, upcast, lasts, tags = [], spell, outcome, check } = act, rest: ActRest[] = [], add = (id: string, text: string, gm?: boolean) => { rest.push({ id, text: stop(upper(text)), ...(gm ? { gm: true } : {}) }); };
  if (manual) add("manual", manual.reason, true);
  // Легендарное действие всегда берут в конце чужого хода: это и есть его цена.
  if (when.kind === "event" && when.trigger === "ready") add("when", "Когда ответить, решает мастер: в чужой ход он выбирает моба на карте и нажимает реакцию");
  else if (when.kind === "event" && !(when.trigger === "otherTurnEnd" && costOf(act) === "legendary")) add("when", "Повод: " + triggers[when.trigger], true);
  if (when.kind === "minutes") add("when", "Накладывается " + timeText(when.value), true);
  if (act.if) add("if", "Условие: " + whenText(act.if));
  if (!shape) add("target", target.kind === "cell" ? `Цель — клетка в ${target.reach} фт` : target.kind === "area" ? `Область особой формы, ${target.size} фт` : "Особая цель");
  if ("only" in target && target.only) add("only", "На кого действует: " + filterText(target.only));
  if (target.kind === "creature") {
    if (target.who !== "enemy") add("who", target.who === "ally" ? "Для союзника" : "На любое существо, и на союзника тоже");
    if (target.sight) add("sight", "Цель нужно видеть");
    if (target.split) add("split", "Каждую цель можно назвать несколько раз");
  }
  if (target.kind === "area") {
    if (target.sight) add("sight", "Точку или тех, кого заденет, нужно видеть");
    if (target.exempt) add("exempt", "Задевает только тех, кого выберут");
    if (target.height) add("height", `Высота ${target.height} фт`);
    if (shape && (target.from === "self") !== !target.reach) add("from", target.from === "self" ? "Область идёт от самого моба" : "Точку выбирают вплотную");
  }
  // Себя моб не бьёт и сам от себя не спасается: если в книге иначе, это видно строкой.
  const self = shape === "self";
  if (check && (self || check.kind !== "attack" && check.kind !== "save")) add("check", checkText(check));
  const typed = new Set(mainOf(act).flatMap(e => e.kind === "damage" ? e.parts.flatMap(p => typeof p.type === "string" ? [] : [p.type.choose]) : []));
  for (const { key, from } of choose) if (!typed.has(key) || alt?.[key]) add("choose:" + key, `На выбор ${from.length} варианта: стол спросит`);
  const side = sideOf(act), hurt = hurtOf(mainOf(act));
  for (const [key, list] of Object.entries(outcome) as [Side, Effect[]][]) list.forEach((e, i) => {
    if (key === side && (i === hurt && !self || i === found?.at)) return;
    add(`out:${key}:${i}`, (key === side ? "" : sides[key] + ": ") + effectText(e), asksGm(e));
  });
  if (upcast) add("upcast", "at" in upcast ? "Ячейка выше усиливает" : `Ячейка выше: ${listed([upcast.dice && "+" + amountText(upcast.dice), upcast.count && `целей +${upcast.count}`, upcast.flat && `+${upcast.flat}`, upcast.size && `размер +${upcast.size} фт`])} за ${upcast.per === 1 ? "каждый круг" : "каждые два круга"}`);
  if (lasts) add("lasts", "Держится: " + untilText(lasts));
  for (const tag of tags) if (tag !== "magical" || !spell) add("tag:" + tag, { magical: "Действует как магия", weapon: "Считается оружием", aroundCorners: "Огибает углы", throughWalls: "Проходит сквозь стены", ignoresCover: "Не замечает укрытий", notSingle: "Цель может смениться или быть предметом" }[tag]);
  for (const [i, cost] of act.cost.entries()) if ("feet" in cost || "resource" in cost || "item" in cost || "slot" in cost && !spell) add("cost:" + i, "feet" in cost ? `Стоит ${cost.feet} фт движения` : "Тратит запас");
  return rest;
}

// ── Прочесть ──
const shapeOf = ({ target }: Mechanic): ActShape | undefined => target.kind === "self" ? "self" : target.kind === "creature" ? "one"
  : target.kind === "area" && (["cone", "line", "sphere", "cube", "cylinder"] as const).find(shape => shape === target.shape) || undefined;
const costOf = ({ cost }: Mechanic): ActCost => {
  const economy = cost.find(c => "economy" in c)?.economy;
  return cost.some(c => "legendary" in c) ? "legendary" : economy === "attack" ? "action" : economy === "bonus" || economy === "reaction" || economy === "action" ? economy : "free";
};
function limitOf({ cost, spell }: Mechanic): ActParts["limit"] {
  for (const c of cost) if ("recharge" in c) return { kind: "recharge", count: c.recharge }; else if ("perDay" in c) return { kind: "day", count: c.perDay }; else if ("slot" in c && spell) return { kind: "slot", count: c.slot };
  return { kind: "none", count: 0 };
}
export function readAct(r: MobRecipe, own: MobAct): ActParts {
  const act = builtAct(r, own), { target, check } = act, by = ownOf(own), shape = shapeOf(act), found = statusIn(act), main = mainOf(act), hurt = main[hurtOf(main)] as Hurt | undefined;
  // Кости частей: у собранного действия они новые, прибавки помнят прежние.
  const pluses = plusesOf(own), raw = mainOf(own.act)[hurtOf(mainOf(own.act))] as Hurt | undefined, area = target.kind === "area" ? target : undefined;
  const dcBy = own.dc ?? by, price = act.cost.find(c => "legendary" in c)?.legendary;
  return {
    cost: costOf(act), ...(price === undefined ? {} : { price }), limit: limitOf(act), ...(shape ? { shape } : {}),
    count: target.kind === "creature" ? target.count : 1, reach: "reach" in target ? target.reach : 5, ...(target.kind === "creature" && target.long !== undefined ? { long: target.long } : {}),
    size: area?.size ?? 15, ...(shape === "line" ? { width: area?.width ?? 5 } : {}),
    check: { kind: check?.kind === "attack" || check?.kind === "save" ? check.kind : "auto", mode: check?.kind === "attack" ? check.mode : "melee", own: by,
      number: check?.kind === "attack" ? viewed(check.bonus, ruleOf(r, by, false)) : check?.kind === "save" ? viewed(check.dc, ruleOf(r, by, true)) : { value: 0 },
      versus: check?.kind === "save" ? check.ability : "dex", half: check?.kind === "save" && !!check.half },
    parts: (hurt?.parts ?? []).map(({ dice, type }, i): ActDamage => {
      const plus = pluses.get(raw!.parts[i]!.dice), whole = "n" in dice ? dice.plus ?? 0 : "fixed" in dice ? dice.fixed : 0;
      return { id: "part-" + (i + 1), n: "n" in dice ? dice.n : 0, d: "n" in dice ? dice.d : 6, plus: plus ? typeof plus === "string" ? 0 : plus.more : whole, mod: !!plus, type: typeof type === "string" ? type : "" };
    }),
    ...(found ? { status: { ...found.status, ...(found.check ? { dc: viewed(found.check.dc, ruleOf(r, dcBy, true)), own: dcBy } : {}) } } : {}),
    rest: restOf(act, shape, found),
  };
}

// ── Поправить ──
/** Без костей и без характеристики это просто число. */
const rolled = (n: number, d: number, plus: number, by: Plus): Amount => n || by ? { n, d, ...(plus ? { plus } : {}) } : { fixed: plus };
const inList = (act: Mechanic, list: readonly Effect[], side = sideOf(act)): Mechanic => {
  const { [side]: was, ...rest } = act.outcome;
  return { ...act, outcome: list.length ? { ...act.outcome, [side]: [...list] } : rest };
};
/** Повторный спасбросок у действия со спасброском тот же, что и первый. */
function echoed(act: Mechanic): Mechanic {
  const found = statusIn({ ...act, check: act.check && { ...act.check } as Check }), { check } = act;
  if (check?.kind !== "save") return act;
  return inList(act, mainOf(act).map((e, i) => e.kind === "apply" && e.effect.retry && (found?.at === i || simple(e)) ? { ...e, effect: { ...e.effect, retry: { at: targetTurn, check: { kind: "save", ability: check.ability, dc: check.dc } } } } : e));
}
/** Одно состояние с повторным спасброском, сложность и характеристика которого ещё прежние. */
const simple = ({ effect, to }: Lay) => !to && !!effect.retry && isSave(effect.retry.check) && termOf({ kind: "apply", effect }, effect.retry.check) === "save";

interface Draft { act: Mechanic; by?: Ability; dc?: Ability; heal?: Ability; pluses: Pluses; r: MobRecipe }
const hasSaves = (act: Mechanic) => { let found = false; const look = (v: unknown): void => { if (Array.isArray(v)) v.forEach(look); else if (v && typeof v === "object") { if ("dc" in v) found = true; Object.values(v).forEach(look); } }; look(act.outcome); return found; };

function setCost(d: Draft, cost: ActCost, price = 1): void {
  const rest = d.act.cost.filter(c => !("economy" in c) && !("legendary" in c)), { when } = d.act;
  const paid: Cost[] = cost === "legendary" ? [{ legendary: price }] : cost === "free" ? [] : [{ economy: cost }];
  // Книжный повод остаётся, пока цена та же. У своей реакции повод называет мастер.
  const next: Mechanic["when"] = cost === "legendary" ? { kind: "event", trigger: "otherTurnEnd", ask: true } : cost === "reaction" ? { kind: "event", trigger: "ready", ask: true } : { kind: "turn" };
  d.act = { ...d.act, cost: [...paid, ...rest], when: costOf(d.act) === cost || when.kind === next.kind && next.kind === "turn" || when.kind === "minutes" ? when : next };
}
function setLimit(d: Draft, { kind, count }: ActParts["limit"]): void {
  // Ячейкой платят только за заклинание, и круг её не ниже круга заклинания. Заговору она не нужна. PHB RU, глава 10, «Ячейки заклинаний».
  const circle = d.act.spell?.level ?? 0;
  if (kind === "slot" && !circle) return;
  const rest = d.act.cost.filter(c => !("recharge" in c) && !("perDay" in c) && !("slot" in c && d.act.spell));
  d.act = { ...d.act, cost: [...rest, ...(kind === "recharge" ? [{ recharge: count }] : kind === "day" ? [{ perDay: count }] : kind === "slot" ? [{ slot: Math.max(circle, count) }] : [])] };
}
function setShape(d: Draft, shape: ActShape): void {
  const { target } = d.act, was = shapeOf(d.act), reach = "reach" in target ? target.reach : 0, only = "only" in target && target.only ? { only: target.only } : {};
  if (was === shape) return;
  if (shape === "self") {
    setCheck(d, "auto");
    // Себя моб не бьёт: на нём остаётся только то, что на него ложится.
    d.act = inList({ ...d.act, target: { kind: "self" } }, mainOf(d.act).filter(e => e.kind !== "damage"));
    return;
  }
  if (shape === "one") { d.act = { ...d.act, target: { kind: "creature", count: 1, reach: reach || (d.act.check?.kind === "attack" ? 5 : 30), who: "enemy", sight: false, ...only } }; return; }
  const area = target.kind === "area" ? target : undefined, near = shape === "cone" || shape === "line", away = near ? 0 : area && was !== "cone" && was !== "line" ? area.reach : area ? 60 : reach;
  if (d.act.check?.kind === "attack") setCheck(d, "save");
  d.act = { ...d.act, target: { kind: "area", shape, size: area?.size ?? 15, ...(shape === "line" ? { width: area?.width ?? 5 } : {}), reach: away, from: away ? "point" : "self", ...only, ...(area?.exempt ? { exempt: area.exempt } : {}) } };
}
function setTarget(d: Draft, { count, reach, long, size, width }: ActEdit): void {
  const { target, check } = d.act;
  if (target.kind === "creature") {
    const next: Target = { ...target, ...(count === undefined ? {} : { count }), ...(reach === undefined ? {} : { reach }) }, far = long === undefined ? next.long : long ?? undefined;
    d.act = { ...d.act, target: { ...without(next, "long"), ...(far === undefined ? {} : { long: Math.max(far, next.reach) }) },
      // Вторая дальность бывает только у стрельбы и броска, PHB RU, с. 147.
      ...(check?.kind === "attack" && long ? { check: { ...check, mode: "ranged" } } : {}) };
  } else if (target.kind === "area") d.act = { ...d.act, target: { ...target, ...(size === undefined ? {} : { size }), ...(width === undefined ? {} : { width }), ...(reach === undefined ? {} : { reach, from: reach ? "point" as const : "self" as const }) } };
}
function setCheck(d: Draft, kind: ActParts["check"]["kind"]): void {
  const { act } = d, was = act.check?.kind === "attack" || act.check?.kind === "save" ? act.check.kind : "auto";
  if (was === kind) return;
  const found = statusIn(act), list = [...mainOf(act)], own = d.by ?? [...d.pluses.values()].map(abilityOf).find(a => a) ?? d.dc ?? (kind === "save" ? "con" : "str");
  const { always, [sideOf(act)]: main, ...others } = act.outcome, status = found && { ...found.status };
  if (found) list.splice(found.at, 1);
  const valid = { attack: ["miss", "crit"], save: ["success"], auto: [] as string[] }[kind];
  const left = Object.fromEntries(Object.entries(others).filter(([key]) => valid.includes(key))) as Outcome;
  const { check, ...bare } = act, hurts = hurtOf(list) >= 0, versus = found?.check?.ability ?? "dex";
  const next: Check | undefined = kind === "attack" ? { kind, mode: act.target.kind === "creature" && (act.target.long || act.target.reach > 10) ? "ranged" : "melee", bonus: { fixed: ruleOf(d.r, own, false) } }
    : kind === "save" ? { kind, ability: versus, dc: { fixed: ruleOf(d.r, own, true) }, ...(hurts ? { half: true as const } : {}) } : undefined;
  d.by = next ? own : undefined;
  if (kind === "attack" && act.target.kind === "area") setShape(d, "one");
  const kin = kind === "auto" ? { always: [...always && was !== "auto" ? always : [], ...list] } : { ...(always && was !== "auto" ? { always } : {}), [kind === "attack" ? "hit" : "fail"]: list };
  d.act = { ...bare, target: d.act.target, ...(next ? { check: next } : {}), outcome: Object.fromEntries(Object.entries({ ...left, ...kin }).filter(([, l]) => l?.length)) as Outcome };
  if (!hasSaves(d.act)) d.dc = undefined;
  if (!status) return;
  // Спасбросок у состояния остаётся: при атаке он идёт после попадания, при спасброске он и есть проверка.
  const guard = found?.check?.ability ?? (act.check?.kind === "save" && status.term === "save" ? act.check.ability : null);
  setStatus(d, { id: status.id, ...(kind === "attack" ? { resist: guard } : {}), ...(status.term ? { term: kind === "auto" && status.term === "save" ? "minute" : status.term } : {}) });
}
function setNumber(d: Draft, value: number | null): void {
  const { check } = d.act;
  if (check?.kind !== "attack" && check?.kind !== "save") return;
  const own = d.by ?? ownOf({ act: d.act, dc: d.dc, plus: [...d.pluses.values()] }), rule = ruleOf(d.r, own, check.kind === "save"), next = value === null || value === rule ? { fixed: rule } : { fixed: value, own: true as const };
  d.by = own;
  d.act = echoed({ ...d.act, check: check.kind === "attack" ? { ...check, bonus: next } : { ...check, dc: next } });
  follow(d);
}
/** Повторный спасбросок идёт за первым: когда у того сложность по правилу, обе считает одна характеристика. */
function follow(d: Draft): void {
  const { check } = d.act;
  if (check?.kind === "save" && !isOwn(check.dc) && mainOf(d.act).some(e => e.kind === "apply" && !e.to && e.effect.retry && same(e.effect.retry.check, without(check, "half")))) d.dc = d.by;
}
/** Другая характеристика моба: за ней идут число проверки, сложность и прибавка к урону, которые шли за прежней. */
function setOwn(d: Draft, own: Ability): void {
  const was = d.by ?? ownOf({ act: d.act, dc: d.dc, plus: [...d.pluses.values()] });
  if (d.dc && (d.dc === was || d.act.check?.kind === "save")) d.dc = own;
  for (const [dice, plus] of d.pluses) if (abilityOf(plus) === was) d.pluses.set(dice, typeof plus === "string" ? own : { of: own, more: plus!.more });
  if (d.heal) d.heal = own;
  d.by = own;
  setNumber(d, null);
}
function setParts(d: Draft, now: readonly ActDamage[], next: readonly ActDamage[]): void {
  const list = [...mainOf(d.act)], at = hurtOf(list), old = (list[at] as Hurt | undefined)?.parts ?? [], own = d.by ?? ownOf({ act: d.act, dc: d.dc, plus: [...d.pluses.values()] });
  const parts = next.map((part): Hurt["parts"][number] => {
    const i = now.findIndex(({ id }) => id === part.id), was = now[i], kin = old[i];
    if (was && kin && same(was, part)) return kin;
    const { n, d: sides, plus, mod: from, type } = part, sameDice = was && kin && same({ ...was, type }, part);
    const by: Plus = from ? plus ? { of: abilityOf(kin && d.pluses.get(kin.dice)) ?? own, more: plus } : abilityOf(kin && d.pluses.get(kin.dice)) ?? own : null;
    const dice = sameDice ? kin.dice : rolled(n, sides, by ? plusBy(d.r.scores, by) : plus, by);
    if (!sameDice && by) d.pluses.set(dice, by);
    return { dice, type: type || kin?.type || "bludgeoning" };
  });
  if (at < 0) { if (parts.length) list.unshift({ kind: "damage", parts }); }
  else if (parts.length) list[at] = { ...list[at] as Hurt, parts };
  else list.splice(at, 1);
  const { choose, ...act } = inList(d.act, list), asked = choose?.filter(({ key }) => act.alt?.[key] || !old.some(p => typeof p.type !== "string" && p.type.choose === key) || parts.some(p => typeof p.type !== "string" && p.type.choose === key));
  d.act = asked?.length ? { ...act, choose: asked } : act;
}
function setStatus(d: Draft, status: ActState | null): void {
  const list = [...mainOf(d.act)], found = statusIn(d.act), { check } = d.act, strike = check?.kind === "attack";
  if (!status) {
    if (found) d.act = inList(d.act, list.filter((_, i) => i !== found.at));
    if (!hasSaves(d.act)) d.dc = undefined;
    return;
  }
  const { id } = status, term = status.term ?? found?.status.term ?? "stay";
  // Повторный спасбросок без первого не бывает: после удара это спасбросок Телосложения, пока не назван другой.
  const resist = strike ? status.resist ?? (term === "save" && id !== "exhaustion" ? "con" : null) : null, ability = status.own ?? d.dc ?? (d.act.spell ? d.by : undefined) ?? "con";
  // Напечатанное число держится, пока не тронули ни его, ни характеристику за ним.
  const before = d.dc ?? ownOf({ act: d.act, by: d.by, plus: [...d.pluses.values()] }), untouched = !!found?.check && status.dc?.value === numberOf(found.check.dc) && (status.own ?? before) === before;
  const rule = ruleOf(d.r, ability, true), dc = untouched ? (found.check as SaveCheck).dc : status.dc && status.dc.value !== rule && isOwned(status, found) ? { fixed: status.dc.value, own: true as const } : { fixed: rule };
  const guard: SaveCheck | undefined = resist ? { kind: "save", ability: resist, dc } : check?.kind === "save" ? { kind: "save", ability: check.ability, dc: check.dc } : undefined;
  const plain: ActTerm = term === "save" && !guard ? "minute" : term;
  const laid: Effect = id === "exhaustion" ? { kind: "exhaust", levels: 1 } : { kind: "apply", effect: { ...condition(id, untilOf[plain]), ...(plain === "save" ? { retry: { at: targetTurn, check: guard! } } : {}) } };
  const effect: Effect = resist ? { kind: "check", check: guard!, outcome: { fail: [laid] } } : laid;
  if (found) list[found.at] = effect; else list.push(effect);
  d.act = inList(d.act, list);
  if (resist) { if (!untouched) d.dc = ability; }
  else if (plain === "save") follow(d);
  else if (!hasSaves(d.act)) d.dc = undefined;
}
/** Своё число сложности остаётся, пока мастер не сменил характеристику. */
const isOwned = ({ own, dc }: ActState, found: Found | undefined) => dc?.rule !== undefined || !found?.check || own === undefined || dc!.value !== numberOf(found.check.dc);

function drop(d: Draft, id: string): void {
  const [what, side, i] = id.split(":") as [string, string?, string?], { act } = d, { target } = act;
  switch (what) {
    case "manual": case "if": case "upcast": case "lasts": d.act = without(act, what) as Mechanic; return;
    case "when": d.act = { ...act, when: { kind: "turn" } }; return;
    case "only": case "sight": case "split": case "exempt": case "height":
      d.act = { ...act, target: what === "sight" ? { ...target, sight: false } as Target : without(target as unknown as Record<string, unknown>, what) as unknown as Target }; return;
    // Особый прицел меняют на обычный: одно существо на том же расстоянии.
    case "target": d.act = { ...act, target: { kind: "creature", count: 1, reach: "reach" in target ? target.reach : 5, who: "any", sight: false } }; return;
    case "who": d.act = { ...act, target: { ...target, who: "enemy" } as Target }; return;
    case "from": d.act = { ...act, target: { ...target, from: "reach" in target && target.reach ? "point" : "self" } as Target }; return;
    case "check": d.act = without(act, "check") as Mechanic; return;
    case "choose": {
      const choose = act.choose?.filter(c => c.key !== side), alt = act.alt && without(act.alt, side!);
      d.act = kept({ ...act, choose: choose?.length ? choose : undefined, alt: alt && Object.keys(alt).length ? alt : undefined }); return;
    }
    case "tag": { const tags = act.tags?.filter(t => t !== side); d.act = kept({ ...act, tags: tags?.length ? tags : undefined }); return; }
    case "cost": d.act = { ...act, cost: act.cost.filter((_, n) => n !== Number(side)) }; return;
    case "out": d.act = inList(act, (act.outcome[side as Side] ?? []).filter((_, n) => n !== Number(i)), side as Side); if (!hasSaves(d.act)) d.dc = undefined;
  }
}

/** Одна правка действия. Остальное в нём остаётся как было. */
export function changeAct(r: MobRecipe, own: MobAct, edit: ActEdit): MobAct {
  const { act, by, dc, heal } = own, d: Draft = { act, by, dc, heal, pluses: plusesOf(own), r }, { check } = edit;
  if (edit.name !== undefined) d.act = { ...d.act, name: edit.name };
  if (edit.art !== undefined) d.act = { ...d.act, art: edit.art };
  if (edit.cost !== undefined || edit.price !== undefined) setCost(d, edit.cost ?? costOf(act), edit.price);
  if (edit.limit) setLimit(d, edit.limit);
  if (edit.shape) setShape(d, edit.shape);
  if (edit.reach !== undefined || edit.long !== undefined || edit.size !== undefined || edit.width !== undefined || edit.count !== undefined) setTarget(d, edit);
  if (check?.kind) setCheck(d, check.kind);
  if (check?.mode && d.act.check?.kind === "attack") {
    d.act = { ...d.act, check: { ...d.act.check, mode: check.mode } };
    if (check.mode === "melee" && d.act.target.kind === "creature") d.act = { ...d.act, target: without(d.act.target, "long") as Target };
  }
  if (check?.versus && d.act.check?.kind === "save") d.act = echoed({ ...d.act, check: { ...d.act.check, ability: check.versus } });
  if (check?.half !== undefined && d.act.check?.kind === "save") d.act = { ...d.act, check: { ...without(d.act.check, "half"), ...(check.half ? { half: true } : {}) } as Check };
  if (check?.own) setOwn(d, check.own);
  if (edit.number !== undefined) setNumber(d, edit.number);
  if (edit.parts) setParts(d, readAct(r, own).parts, edit.parts);
  if (edit.status !== undefined) setStatus(d, edit.status);
  if (edit.drop) drop(d, edit.drop);
  return closed({ act: d.act, by: d.by, dc: d.dc, heal: d.heal }, d.pluses);
}

// ── Список действий и мультиатака ──
type Ways = NonNullable<Creature["multi"]>;
const ways = (multi: Ways | undefined, change: (way: Ways[number], i: number) => Ways[number]): Ways | undefined => { const next = multi?.map(change).filter(way => way.length); return next?.length ? next : undefined; };
const putMulti = (r: MobRecipe, multi: Ways | undefined): MobRecipe => multi ? { ...r, multi } : without(r, "multi") as MobRecipe;
/** Больше рецепт не хранит. */
export const mostActs = 64, mostParts = 16;
export const actOf = (r: MobRecipe, id: string): MobAct | undefined => r.acts.find(({ act }) => act.id === id);
export function editAct(r: MobRecipe, id: string, edit: ActEdit): MobRecipe {
  // У действия, которое бьёт этим же ударом, свои название, цена, условия цели и последствия.
  const { check, number, reach, long, parts } = edit;
  const acts = r.acts.map(own => {
    if (own.act.id === id) return changeAct(r, own, edit);
    if (own.act.blow !== id || !(check || number !== undefined || reach !== undefined || long !== undefined || parts)) return own;
    return changeAct(r, own, { check, number, reach, long, parts });
  });
  const changed = { ...r, acts }, next = edit.limit ? settled(changed, id) : changed;
  // Мультиатака — это удары за действие.
  return edit.cost && edit.cost !== "action" ? putMulti(next, ways(next.multi, way => way.filter(v => v.id !== id))) : next;
}
/** Номер нового действия. Двоеточия в нём нет: действия с общим началом до двоеточия делят один запас. */
const freshId = ({ acts }: MobRecipe, stem: string) => { let n = 1; const taken = new Set(acts.map(({ act }) => act.id)), base = stem.replace(/:/g, "-").replace(/-\d+$/, ""); while (taken.has(`${base}-${n}`)) n++; return `${base}-${n}`; };
export function addAct(r: MobRecipe, own: MobAct): { recipe: MobRecipe; id: string } {
  const id = actOf(r, own.act.id) || !own.act.spell ? freshId(r, own.act.id) : own.act.id;
  return { recipe: { ...r, acts: [...r.acts, { ...own, act: { ...own.act, id } }] }, id };
}
/** Копия встаёт следом. art — рисунок, который экран подобрал оригиналу по его номеру. */
export function copyAct(r: MobRecipe, id: string, art?: string): { recipe: MobRecipe; id: string } {
  const own = actOf(r, id);
  if (!own) return { recipe: r, id };
  const next = freshId(r, id), names = new Set(r.acts.map(({ act }) => act.name)), stem = own.act.name.replace(/ \d+$/, "");
  let n = 2;
  while (names.has(`${stem} ${n}`)) n++;
  const copy: MobAct = { ...own, act: { ...own.act, id: next, name: `${stem} ${n}`, ...(art && !own.act.art ? { art } : {}) } };
  return { recipe: { ...r, acts: r.acts.flatMap(a => a === own ? [a, copy] : [a]) }, id: next };
}
export function dropAct(r: MobRecipe, id: string): MobRecipe {
  const gone = new Set([id, ...r.acts.flatMap(({ act }) => act.blow === id ? [act.id] : [])]);
  const forms = r.forms?.map(form => ({ ...form, acts: form.acts.filter(a => !gone.has(a)) }));
  return putMulti(settled({ ...r, acts: r.acts.filter(({ act }) => !gone.has(act.id)), ...(forms ? { forms } : {}) }), ways(r.multi, way => way.filter(v => !gone.has(v.id))));
}
/** Сколько таких ударов в наборе. way — номер набора, следующий за последним начинает новый. */
export function setStrikes(r: MobRecipe, way: number, id: string, n: number): MobRecipe {
  const multi: Ways = [...r.multi ?? []], set = multi[way] ?? [], has = set.some(v => v.id === id);
  multi[Math.min(way, multi.length)] = n ? has ? set.map(v => v.id === id ? { id, n } : v) : [...set, { id, n }] : set.filter(v => v.id !== id);
  return putMulti(r, ways(multi, v => v));
}
export const dropWay = (r: MobRecipe, way: number): MobRecipe => putMulti(r, ways(r.multi, (v, i) => i === way ? [] : v));

// ── Заготовки ──
const kitBase = (id: string, name: string, art: string, more: Partial<Mechanic>): Mechanic => ({ id, name, art, source: ownSource, when: { kind: "turn" }, cost: [{ economy: "action" }], target: { kind: "creature", count: 1, reach: 5, who: "enemy", sight: false }, outcome: {}, ...more });
const hurt = (...parts: [n: number, d: number, type: DamageType][]): Hurt => ({ kind: "damage", parts: parts.map(([n, d, type]) => ({ dice: { n, d }, type })) });
const swing = (mode: "melee" | "ranged"): Check => ({ kind: "attack", mode, bonus: { fixed: 0 } }), saves = (ability: Ability, half?: true): Check => ({ kind: "save", ability, dc: { fixed: 0 }, ...(half ? { half } : {}) });
const kits: readonly { id: string; name: string; make: MobAct }[] = [
  { id: "strike", name: "Удар", make: { act: kitBase("claws", "Когти", "beastact:claws", { check: swing("melee"), outcome: { hit: [hurt([1, 6, "slashing"])] } }), by: "str", plus: ["str"] } },
  { id: "shot", name: "Выстрел", make: { act: kitBase("bow", "Лук", "item:longbow", { target: { kind: "creature", count: 1, reach: 80, long: 320, who: "enemy", sight: false }, check: swing("ranged"), outcome: { hit: [hurt([1, 8, "piercing"])] } }), by: "dex", plus: ["dex"] } },
  { id: "dagger", name: "Зачарованный кинжал", make: { act: kitBase("cursed-dagger", "Проклятый кинжал", "item:dagger", { check: swing("melee"), outcome: { hit: [hurt([1, 4, "piercing"], [3, 6, "necrotic"])] } }), by: "dex", plus: ["dex", null] } },
  { id: "breath", name: "Дыхание", make: { act: kitBase("breath", "Дыхание", "feature:trait:breath-weapon/cold/cone", { cost: [{ economy: "action" }, { recharge: 5 }], target: { kind: "area", shape: "cone", size: 15, reach: 0, from: "self" }, check: saves("dex", true), outcome: { fail: [hurt([4, 6, "cold"])] } }), by: "con" } },
  { id: "burst", name: "Взрыв", make: { act: kitBase("burst", "Взрыв", "spell:fireball", { cost: [{ economy: "action" }, { perDay: 1 }], target: { kind: "area", shape: "sphere", size: 15, reach: 60, from: "point" }, check: saves("dex", true), outcome: { fail: [hurt([4, 6, "fire"])] } }), by: "cha" } },
  { id: "curse", name: "Проклятие", make: { act: kitBase("curse", "Проклятие", "spell:hold-person", { cost: [{ economy: "action" }, { perDay: 2 }], target: { kind: "creature", count: 1, reach: 30, who: "enemy", sight: false }, check: saves("wis"),
    outcome: { fail: [{ kind: "apply", effect: { ...condition("frightened", untilOf.save), retry: { at: targetTurn, check: saves("wis") } } }] } }), by: "wis", dc: "wis" } },
];
/** Готовые действия. Дальше меняется любая часть. */
export const actKits: readonly { id: string; name: string; art: string }[] = kits.map(({ id, name, make }) => ({ id, name, art: make.act.art! }));
export const addKit = (r: MobRecipe, kit: string): { recipe: MobRecipe; id: string } | undefined => { const found = kits.find(({ id }) => id === kit); return found && addAct(r, found.make); };

// ── Заклинания ──
const casters: readonly Ability[] = ["int", "wis", "cha"];
/** Чем моб колдует. Пока не назвал мастер — самая сильная из трёх. */
export const casterOf = (r: Pick<MobRecipe, "magic" | "scores">): Ability => r.magic?.ability ?? casters.reduce((best, a) => r.scores[a] > r.scores[best] ? a : best);
/** Уровень заклинателя у своего моба не назван: берётся наименьший, у которого такое мастерство. PHB RU, с. 15. */
const casterLevel = (r: MobRecipe) => Math.min(20, Math.max(1, 4 * (masteryOf(r) - 2) + 1));
const putSlots = (r: MobRecipe, slots: readonly number[]): MobRecipe => { const list = [...slots]; while (list.length && !list.at(-1)) list.pop(); return list.length ? { ...r, slots: list } : without(r, "slots") as MobRecipe; };
/** Число назвал мастер: эта ячейка сама больше не уйдёт. */
export const setSlots = (r: MobRecipe, level: number, n: number): MobRecipe => putSlots(putAuto(r, (r.autoSlots ?? []).filter(circle => circle !== level)), Array.from({ length: Math.max(level, r.slots?.length ?? 0) }, (_, i) => i === level - 1 ? n : r.slots?.[i] ?? 0));
const putAuto = (r: MobRecipe, circles: number[]): MobRecipe => circles.length ? { ...r, autoSlots: circles } : without(r, "autoSlots") as MobRecipe;
const slotOf = (act: Mechanic | undefined): number | undefined => act?.cost.find(c => "slot" in c)?.slot;
/** Ячейки после смены запаса. Заклинание за ячейку без единой ячейки не наложить: одна появляется сама. Появившаяся сама уходит, когда не нужна ни одному заклинанию. */
function settled(r: MobRecipe, id?: string): MobRecipe {
  const needed = new Set(r.acts.map(({ act }) => slotOf(act))), next = (r.autoSlots ?? []).filter(circle => !needed.has(circle)).reduce((now, circle) => setSlots(now, circle, 0), r);
  const circle = id === undefined ? undefined : slotOf(actOf(r, id)?.act);
  return circle === undefined || next.slots?.[circle - 1] ? next : putAuto(setSlots(next, circle, 1), [...next.autoSlots ?? [], circle]);
}
/** Заклинание каталога становится действием моба: его числа считаются от характеристики моба, дальше оно правится как любое.
 *  Внутри места остаются правила: сложность и бонус подставит стол в миг наложения. */
export function addSpell(r: MobRecipe, spell: SpellAct, limit: ActParts["limit"]): { recipe: MobRecipe; id: string } {
  const ability = casterOf(r), magic = r.magic ?? { ability, dc:true as const, attack:true as const };
  const act = creatureSpell(spell, { dc:0,attack:0,mod:0,level:casterLevel(r) });
  const d: Draft = { act, by:act.check ? ability : undefined, dc:hasSaves(act) ? ability : undefined,
    heal:spellModifier(act.id,"heal") ? ability : undefined, pluses:new Map(), r };
  if (spellModifier(act.id,"damage")) for (const dice of damageParts(act)) d.pluses.set(dice,ability);
  setLimit(d, limit);
  // У копии книги сложность и бонус заклинаний бывают напечатаны числом: новое заклинание берёт их же.
  const printed = d.act.check?.kind === "attack" ? magic.attack : magic.dc;
  if (printed && printed !== true) setNumber(d, printed.fixed);
  const added = addAct({ ...r, magic }, closed({ act: d.act, by: d.by, dc: d.dc, heal: d.heal }, d.pluses));
  return { ...added, recipe: settled(added.recipe, added.id) };
}
/** Другая заклинательная характеристика: за ней идут все заклинания, которые считались от прежней. */
export function setCaster(r: MobRecipe, ability: Ability): MobRecipe {
  const was = casterOf(r), swap = (a: Ability | undefined) => a === was ? ability : a;
  return { ...r, magic: { ...r.magic ?? { dc: true, attack: true }, ability }, acts: r.acts.map(own => own.act.spell ? kept({ ...own, by: swap(own.by), dc: swap(own.dc), heal: swap(own.heal), plus: own.plus?.map(p => abilityOf(p) !== was ? p : typeof p === "string" ? ability : { of: ability, more: p!.more }) }) : own) };
}

// ── Проба ──
type Rolled = { d: number; v: number };
export interface ActTrial { d20?: Rolled; total?: number; crit?: true; dice: (Rolled & { type?: string })[]; sums: { amount: number; type?: string; /** Не урон: хиты вернутся или станут временными. */ kind?: "heal" | "temp" }[] }
/** Урон действия, который стол бросает сразу: удар и то, что идёт за проваленным спасброском после него. */
function blows(act: Mechanic): { parts: Hurt["parts"]; /** Кости самого удара: крит удваивает только их. */ main: boolean }[] {
  const list = mainOf(act), plain = (e: Effect): e is Hurt => e.kind === "damage" && !e.to && e.parts.every(p => countable(p.dice));
  return list.flatMap((e): { parts: Hurt["parts"]; main: boolean }[] => plain(e) ? [{ parts: e.parts, main: true }] : e.kind === "check" ? (e.outcome.fail ?? []).filter(plain).map(({ parts }) => ({ parts, main: false })) : []);
}
const asked = (dice: Amount) => "n" in dice ? dice : { n: 0, d: 6, plus: "fixed" in dice ? dice.fixed : 0 };
/** Средний урон действия, если всё вышло: попал, спасбросок провален. DMG RU, с. 278. */
export const meanOf = (act: Mechanic): number => Math.floor(blows(act).flatMap(b => b.parts).reduce((sum, { dice }) => sum + Math.max(0, average(diceExpr(asked(dice)))), 0));
/** Пробный бросок. Кости бросает тот, кто дал face. */
export function tryAct(act: Mechanic, face: Face): ActTrial {
  const strike = act.check?.kind === "attack" ? planD20({ kind: "attack", label: act.name, bonus: numberOf(act.check.bonus) }) : undefined, thrown = strike && rollFaces(strike, face), v = thrown?.[0], crit = v === 20;
  const out: ActTrial = { ...(strike && v !== undefined ? { d20: { d: 20, v }, total: v + numberOf(act.check && "bonus" in act.check ? act.check.bonus : undefined) } : {}), ...(crit ? { crit: true } : {}), dice: [], sums: [] };
  for (const { parts, main } of blows(act)) {
    const plan: RollPlan = planDamage(act.name, parts.map(({ dice, type }) => ({ label: "", dice: asked(dice), ...(typeof type === "string" ? { type } : {}) })), crit && main), faces = rollFaces(plan, face), done = resolveRoll(plan, { by: "table", faces });
    const dice = plan.groups.flatMap(({ type, dice }) => dice.map(({ d }) => ({ d, type })));
    out.dice.push(...faces.map((v, i) => ({ d: dice[i]!.d, v, ...(dice[i]!.type ? { type: dice[i]!.type } : {}) })));
    if (done.ok) out.sums.push(...plan.groups.map(({ type }, i) => ({ amount: Math.max(0, done.result.groups[i]!), ...(type ? { type } : {}) })));
  }
  // Лечение за бросок попадания не зависит и на крите не удваивается.
  for (const e of mainOf(act)) if ((e.kind === "heal" || e.kind === "temp") && countable(e.dice)) {
    const plan = planDamage(act.name, [{ label: "", dice: asked(e.dice) }]), faces = rollFaces(plan, face), done = resolveRoll(plan, { by: "table", faces });
    out.dice.push(...faces.map((v, i) => ({ d: plan.groups[0]!.dice[i]!.d, v, type: "healing" })));
    if (done.ok) out.sums.push({ amount: Math.max(0, done.result.total), kind: e.kind });
  }
  return out;
}
/** Состояния, которые накладывает действие: четырнадцать и истощение на ступень. PHB RU, с. 290–292. */
export const actStatuses: readonly { id: ActStatus; name: string; art: string }[] = [...(Object.entries(states) as [Condition, { name: string }][]).map(([id, { name }]) => ({ id, name, art: "condition:" + id })), { id: "exhaustion", name: "Истощение, +1 ступень", art: exhaustion(1).art }];
