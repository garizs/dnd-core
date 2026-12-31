import { abilities, roles, sides, type Ability, type Act, type Check, type Choice, type Cond, type Effect, type Event, type How, type Lasts, type Mod, type Moment, type Part, type Role, type SkillRef, type Spell, type Stat, type Step, type Thing, type Who } from "../skills/kit/index.js";
import { ref, same, type Action } from "./book.js";
import { own, type Active, type Actor, type Aim, type Id, type Picked, type Point, type Ref, type Weapon } from "./world.js";
import { reject, type Run } from "./runtime.js";

/** Цель существует до исхода одной атаки либо спасброска. */
export interface Decoy { ac: number; stack?: Id; saveAs?: Id; loseOnDamageFail?: true }
export interface Roll {
  why?: string[];
  dice?: import("../mechanic.js").PlanDie[];
  decoy?: Decoy;
  kind: Check["check"]; stat: Stat; by: Id; faces: number[]; bonus: number; dc: number;
  /** Две кости преимущества или помехи после переброса одной из них. */
  pair?: number[];
  /** Кость до чужой удачи: вторая такая же трата возвращает её (PHB 167). */
  luck?: { by: Ref; die: number; faces: number[]; pair?: number[] };
  die: number; total: number; pass: boolean; crit: boolean; adv: boolean; dis: boolean;
  pending?: Hit; automatic?: boolean; sense?: "sight" | "hearing" | "smell"; ability?: Ability; fixed?: boolean; cancelled?: boolean; critFrom?: number; ac?: number; closeCrit?: boolean; /** Новая цель удара, который увели ответом. */ aside?: Id; against?: Extract<Check, { check: "save" }>["against"];
}
export interface Blow { item?: Id; adjusted?: true; critDice?: number; mode: "melee" | "ranged"; tags: string[]; props: string[]; ability?: Ability; /** Чем бьёт существо, чьё попадание готовым числом стоит в блоке. */ arm?: Ability; weapon?: Weapon; range: number; crit?: boolean }
export interface Portion { groups?:import("./reroll.js").Group[]; amount: number; type: string; magical: boolean; faces: number[]; ignore?: Extract<Step, { do: "damage" }>["ignores"] | "share" }
export interface Hit {
  pieces: Portion[]; /** Виды урона, который попадание ещё только нанесёт. */ types?: string[]; scale: number; less: number; minHp?: number; ignoreResist?: boolean; weak?: boolean; resist?: boolean; transfer?: Id; /** Какую долю дошедшего урона забирает связанный. */ split?: { to: Id; share: number; up?: true }; shared?: true;
}
export interface Casting {
  /** Наложено вовсе без составляющих. */ mute?: true;
  menu?: boolean; metamagic?: boolean; noMetamagic?: true; firstSave?: Id[];
  retype?: { from:string; to:string };
  part?: number; choices?: Picked;
  magic?: import("./world.js").MagicSource; spell: Spell; slot: number; by: Id; tweaks: Extract<Step, { do: "spell" }>[];
  spare: Id[]; noHalf?: Id[]; stopped?: boolean; origin?: Point;
  /** Где прошло заклинание: накрытые области и отрезки до целей. */
  swept?: Swept[];
  /** Кому ещё досталось заклинание «на себя» (PHB 240). */
  also?: Id[];
}
export interface Swept { at: Point; to?: Point; area?: import("./world.js").Area; feet?: number; width?: number }
export interface Signal {
  released?: Id;
  /** Уходит, не вызывая обычного удара вслед. */
  spared?: true;
  automatic?: true;
  intercept?: { weapon: string; decided?: boolean };
  maxHealing?: boolean; healing?: Portion;
  key: string; at: Moment; actor: Id; victim: Id; ref?: Ref; through?: Ref; via?: Thing; how?: How;
  check?: Roll; blow?: Blow; hit?: Hit; casting?: Casting; stopped?: boolean; redirect?: Id; decoy?: Decoy;
  repeatEntry?: true; distance?: number; after?: number; cast?: Id; cause?: Id; active?: Active; n?: number; movement?: "own" | "force" | "teleport"; from?: Point; to?: Point;
  dealt?: Record<string, number>; slot?: number; magic?: boolean; prior?: Signal;
  /** Сколько целей у действия. Это видит и защита того, кто бросает против него. */
  aimed?: number;
}
export interface Source {
  entry?: Action; live?: Active; item?: Id; owner: Id; source: Id; bearer: Id; key: string;
  parts: readonly Part[]; mods: readonly Mod[];
}
export interface Frame extends Source {
  change?: Frame; noMetamagic?: true;
  spot?: Point;
  /** Клетка, о которой спрашивают условие местности, если это не место самого участника. */
  ground?: Point;
  stored?: import("./world.js").Stored; release?: import("./world.js").Stored;
  site?: Id;
  /** Компонент может остаться привязкой эффекта, но не источником действия. */
  component?: Id;
  /** Выбран предмет на видимой фигуре. Номер остаётся внутри Core. */
  equipment?: { holder: Id; item?: Id; bundle?: Id[] };
  cell?: { at: Point; target: Id; blind?: true; empty?: true; place?: Id };
  share?: number;
  r: Run; by: Id; target: Id; part?: Part; index: number; aim: Aim; picks: Picked; slot: number;
  /** Внешняя цена прямой выдачи заклинания у существа. */
  grant?: Part;
  cast: string; signal?: Signal; action?: Act | SkillRef; spell?: Spell; casting?: Casting;
  /** Вид урона исходного удара, когда его последствие достаётся другой цели. */
  blowType?: string;
  /** Что дошло до цели от шага урона, по видам. */
  dealtOf?: Record<string, number>;
  blow?: Blow; roll?: Roll; dealt: number; healed: number; spent: number; rolled: number; hitDice?: number;
  available?: number; power?: number; overkill?: number; die?: number; chosen?: Id[]; /** Следующий удар серии можно отложить и сперва пройти. */ wait?: true; leap?: true; /** Сколько футов сдвинул последний шаг. */ feet?: number; count?: number; origin?: Id; /** Кого уже били удары этой серии. */ struck?: Id[]; /** Кого этим ударом бить нельзя. */ except?: readonly Id[];
  summoned?: Id; item?: Id; focus?: Id; area?: string; half?: boolean; crit?: boolean;
  itemSpell?: Ref; noMaterials?: boolean; noComponents?: boolean; noConcentration?: boolean;
  before?: Frame; skip?: Set<string>; shared?: Map<string, number[]>; block?: number;
}
export const ability = (id: string | undefined): Ability | undefined =>
  id === undefined ? undefined : own(abilities, id);
export const numbers = (f: Frame) => f.r.actor(f.source);
/** Все призванные этим же заклинанием: событие стаи касается того, с кем случилось. */
export const pack = (f: Frame): Id[] => f.r.state.active.flatMap(a => a.kind === "being" && a.source === f.source && !!a.cast && a.cast === (f.live?.cast ?? f.cast) ? [a.bearer] : []);
export function role(f: Frame, who: Role): Id {
  const e = f.signal;
  if (same(who, roles.me)) return f.owner;
  if (same(who, roles.target)) return f.target;
  if (same(who, roles.actor)) return e?.actor ?? f.by;
  if (same(who, roles.victim)) return e?.victim ?? f.target;
  if (same(who, roles.source)) return f.source;
  if (same(who, roles.bearer)) return f.bearer;
  if (same(who, roles.cause)) return e?.cause ?? e?.casting?.by ?? e?.actor ?? f.source;
  if (same(who, roles.origin)) return f.origin ?? f.before?.target ?? f.target;
  if (same(who, roles.summoned)) return e && pack(f).find(id => id === e.actor || id === e.victim) || (f.summoned ?? f.live?.summoned ?? ownBeing(f) ?? "");
  if (same(who, roles.master)) return own(f.r.state.actors, f.bearer)?.summonedBy ?? f.source;
  if (same(who, roles.helper)) return f.by;
  if (same(who, roles.holder)) {
    if (f.equipment) return f.equipment.holder;
    const item = f.live?.item ?? f.item;
    if (f.r.has(f.bearer) && f.r.actor(f.bearer).items.some(i => i.id === item)) return f.bearer;
    return f.r.actors().find(a => a.items.some(i => i.id === item))?.id ?? f.bearer;
  }
  if (same(who, roles.container)) return f.live?.item ?? f.item ?? "";
  return reject("Неизвестная роль");
}
export function matches(f: Frame, who: Who, id: Id): boolean {
  if (who.kind === "role") return role(f, who) === id;
  const unit = own(f.r.state.actors, id), owner = own(f.r.state.actors, f.owner);
  // Предмет завершает бросок и при выборе клетки без видимого существа.
  // У служебной цели нет стороны, тела или последующих собственных ходов.
  if (f.r.marker?.id === id) return f.signal?.at === "struck" && same(who,sides.anyone);
  if (!unit || !owner) return false;
  if (same(who, sides.anyone)) return true;
  if (same(who, sides.other)) return id !== f.owner;
  if (same(who, sides.ally)) return unit.side === owner.side && id !== f.owner;
  if (same(who, sides.friends)) return unit.side === owner.side;
  if (same(who, sides.foe)) return unit.side !== owner.side && owner.side !== "neutral" && unit.side !== "neutral";
  if (same(who, sides.chosen)) return !!f.chosen?.includes(id);
  if (same(who, sides.spirit)) return unit.summonedBy === f.owner;
  return reject("Неизвестный круг целей");
}
/** Спутник от самого умения: приказы стоят отдельными карточками и знают только хозяина. */
const sources = (c: Cond): string[] => c.if === "running" ? [ref(c.what)] : c.if === "any" || c.if === "all" ? c.of.flatMap(sources) : [];
function ownBeing(f: Frame): Id | undefined {
  // Договор и воззвание говорят о чужом призыве: «пока действует Поиск фамильяра» и называет, чей это призванный.
  const keys = [...f.entry ? [ref(f.entry)] : [], ...(f.part?.needs ?? []).flatMap(sources)];
  for (const key of keys) {
    const being = f.r.state.active.find(a => a.kind === "being" && a.source === f.owner && a.origin === key);
    if (being) return being.bearer;
  }
}
export function picks(f: Frame, c: Choice): readonly string[] {
  const k = ref(c), u = f.r.actor(f.owner), sheet = own(u.build?.choices ?? {}, k);
  return own(f.picks, k) ?? own(f.live?.choices ?? {}, k) ?? (c.kept === "level" && sheet?.length ? sheet : undefined) ?? own(u.restChoices ?? {}, k) ?? sheet ?? [];
}
export function picked(f: Frame, c: Choice, v: Thing): boolean { return picks(f, c).some(s => s === ref(v) || s === v.id); }
export function selected(f: Frame, c: Choice): Thing | undefined {
  const k = picks(f, c)[0];
  return k ? c.from.find(o => ref(o) === k || o.id === k) ?? f.r.book.get(k) : undefined;
}
export function seed(r: Run, owner: Id, target = owner): Frame {
  return { r, by: owner, owner, source: owner, bearer: owner, target, key: owner, parts: [], mods: [], index: 0, aim: {},
    picks: {}, slot: 0, cast: "", spent: 0, rolled: 0, dealt: 0, healed: 0 };
}
export function frame(r: Run, s: Source, part: Part | undefined, index: number, signal?: Signal, aim: Aim = {}): Frame {
  const f: Frame = { ...seed(r, s.owner, signal?.victim ?? s.bearer), ...s, signal, part, index, aim, picks: { ...s.live?.choices },
    by: s.bearer, slot: s.live?.slot ?? 0, cast: s.live?.cast ?? "", power: s.live?.power, focus: s.live?.focus, item: s.live?.item ?? s.item,
    summoned: s.live?.kind === "being" ? s.bearer : undefined, blow: signal?.blow, crit: signal?.blow?.crit };
  if (s.entry?.kind === "spell") f.spell = s.entry;
  if (s.entry?.kind === "spell" || s.entry?.kind === "skill") f.action = s.entry;
  if (part?.by) f.by = role(f, part.by);
  return f;
}
export function unitSource(r: Run, unit: Actor, entry: Action, live?: Active, bearer = unit.id): Source {
  const source = live?.source ?? unit.id;
  const shape = r.state.active.find(a => a.kind === "form" && a.bearer === unit.id);
  const owner = live && (entry.kind === "effect" || entry.kind === "zone") ? source : unit.id;
  const parts = r.book.partsFor(entry, unit.species, shape?.kind === "form" ? shape : undefined);
  // Добавленные действия идут после своих, поэтому номера прежних не сдвигаются.
  const extra = live && entry.kind === "effect" && r.has(source) ? r.book.additions(ref(entry)) : [];
  const more = extra.length ? extra.filter(x => r.records(r.actor(source)).includes(x.owner)).flatMap(x => x.parts) : [];
  return { owner, source, bearer, entry, live,
    key: (live?.key ?? unit.id) + "/" + ref(entry),
    mods: "mods" in entry ? entry.mods ?? [] : [], parts: more.length ? [...parts, ...more] : parts };
}
export function alongside(effect: Effect): Effect[] {
  const out = new Set<Effect>();
  function add(e: Effect) { if (!out.has(e)) { out.add(e); e.with.forEach(add); } }
  add(effect);
  return [...out];
}
export function canHearEvent(f: Frame, hook: Event, e: Signal): boolean {
  const trigger = hook.what;
  // Каждый вложенный удар относится к действию Атака, но не
  // повторяет событие применения самого породившего его умения.
  return hook.at === e.at && matches(f, hook.by, e.actor) && (!hook.to || matches(f, hook.to, e.victim)) &&
    (!trigger || (typeof trigger === "string" ? e.ref === trigger : ref(trigger) === e.ref ||
      (e.at !== "used" || trigger.kind === "act") && ref(trigger) === e.through || same(trigger, e.via))) &&
    (!hook.how?.length || !!e.how && e.how.kind === "how" && hook.how.some(h => h.kind === "how" && e.how?.kind === "how" && same(h, e.how)));
}

export function noticeTarget(f: Frame) {
  const c = f.cell?.target === f.target ? f.cell : undefined;
  return { ...(f.r.marker?.id !== f.target && { to:f.target }),
    ...(c && { at:c.at, ...(c.place !== undefined && { place:c.place }) }) };
}

/** Одна ссылка в журнале для нарисованного места и действующей области. */
export function siteOf(f: Frame) {
  return f.site ?? (f.live?.kind === "zone" ? f.live.key : undefined);
}
export function noticeSite(f: Frame) {
  const site = siteOf(f);
  return site ? { site } : {};
}
/** Кто вызвал урон или бросок. За место и наложение отвечает тот, кто их создал. */
export const sourceOf = (f: Frame) => f.live?.kind === "zone" || f.live?.kind === "effect" ? f.source : f.by;

/** Шаг записи, который повесил это наложение или призвал существо. */
export function linkedStep(r: Run, a: Active) {
  let node: unknown = r.book.action(a.origin);
  if (!a.path) return;
  for (const k of a.path) {
    if (!node || typeof node !== "object" || !Object.hasOwn(node, k)) return;
    node = (node as Record<string, unknown>)[k];
  }
  return node as { ends?: Event[]; lasts?: Lasts; on?: Event; then?: Step[]; also?: readonly Mod[]; staysIf?: readonly Cond[]; extra?: Lasts; freeWhenMasterUnable?: true } | undefined;
}
