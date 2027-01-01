import type { RollInput, RollPlan, RollResult } from "../mechanic.js";
import { nextDie, resolveRoll, rollBounds } from "../plan.js";
import { changes, clone, type Change } from "./changes.js";
import { validPoint } from "./arena.js";
import { never, own, type Active, type Actor, type Alternative, type Answer, type Answers, type Id, type Notice, type Point, type Question, type Ref, type World } from "./world.js";

/** Самостоятельное последствие в общем изменении стола. В состояние боя и
 * в историю кампании эти границы не входят, они нужны при записи в журнал. */
export type Episode = {
  kind: "move" | "place" | "chase" | "action"; actor: Id; first: number; end: number; changes: Change[];
};

/** Состояние до ответа видит только сервер. Это проекция для ожидания,
 * при повторе берём исходный мир и накопленные ответы. */
export type Result = { kind: "invalid"; reason: string; code?: Invalid["code"] } |
  { kind: "ask"; questions: Question[]; notices: Notice[]; snapshot: World["state"]; episodes?: Episode[] } | { kind: "done"; changes: Change[]; notices: Notice[]; episodes?: Episode[] };
export class Invalid extends Error {
  constructor(message: string, readonly code?: "range" | "unseen" | "blocked" | "dead" | "stale") { super(message); }
}
export class Pause {
  readonly questions: Question[];
  constructor(questions: Question[]) { this.questions = questions; }
}
export const reject = (message: string, code?: Invalid["code"]): never => { throw new Invalid(message, code); };
export function requireThat(ok: unknown, message: string, code?: Invalid["code"]): asserts ok { if (!ok) reject(message, code); }
const choice = (a: Answer): unknown[] => Array.isArray(a) ? a : [a];
type RollQ = Extract<Question, { kind: "roll" }>;
function inputOf(a: Answer): RollInput | undefined {
  if (typeof a === "number") return { by: "table", faces: [a] };
  if (Array.isArray(a) && a.every(x => typeof x === "number")) return { by: "table", faces: a };
  if (!a || typeof a !== "object" || !("by" in a)) return;
  if (a.by === "self") return Array.isArray(a.totals) ? { by: "self", totals: a.totals, natural: a.natural } : undefined;
  if (a.by === "hand" && "sums" in a && Array.isArray(a.sums)) return { by: "hand", sums: a.sums };
  if ((a.by === "hand" || a.by === "table") && "faces" in a && Array.isArray(a.faces)) return { by: a.by, faces: a.faces };
}
type Bad = { min?: number; max?: number; faces?: number[] };
export function normalizeRoll(q: RollQ, input: RollInput): { answer: Answer } | { bad: Bad } {
  const clean = inputOf(input);
  if (!clean) return { bad: {} };
  const plan = q.plan ?? plainPlan(q.count, q.sides, q.title);
  const answer = resolveRoll(plan, clean);
  if (answer.ok) return { answer: clean };
  switch (answer.error) {
    case "range": return { bad: { min: answer.min, max: answer.max } };
    case "natural": return { bad: { faces: answer.faces } };
    case "count": case "face": {
      const die = answer.error === "count" ? answer.next?.die :
        "faces" in clean ? nextDie(plan, clean.faces.slice(0, answer.at))?.die : undefined;
      if (die) return { bad: { min: 1, max: die.d } };
      const [min, max] = rollBounds(plan).total;
      return { bad: { min, max } };
    }
    default: return never(answer);
  }
}
export function plainPlan(count: number, sides: number, label: string, flat = 0): RollPlan {
  return { kind: "damage", label, mode: "normal", critFrom: 20,
    groups: [{ label, flat, dice: Array.from({ length: count }, () => ({ d: sides })) }] };
}
export function validAnswer(q: Question, a: Answer): boolean {
  switch (q.kind) {
    case "roll": {
      const input = inputOf(a);
      return !!input && "answer" in normalizeRoll(q, input);
    }
    case "number": return typeof a === "number" && Number.isSafeInteger(a) && a >= q.min && a <= q.max;
    case "point": return !!a && typeof a === "object" && "x" in a && "y" in a && validPoint(a) && Number.isInteger(a.x) && Number.isInteger(a.y) &&
      Object.keys(a).every(k => k === "x" || k === "y" || k === "z");
    case "target": case "reaction": case "choose": {
      const ids = choice(a);
      return ids.length >= q.min && ids.length <= q.max && (q.repeat || new Set(ids).size === ids.length) &&
        ids.every(id => q.options.some(option => option.id === id));
    }
    default: return never(q);
  }
}

type Request = Question extends infer Q ? Q extends Question ? Omit<Q, "key"> : never : never;
type DieUse = Extract<Question, { kind: "roll" }>["purpose"];
/** Один рабочий экземпляр на попытку. Любую паузу разрешает вызов с изначальным снимком. */
export class Run implements World {
  readonly state;
  readonly book;
  readonly map;
  readonly secret: World["secret"];
  private previous?: World["state"];
  private fragment = false;
  private cursor = 0;
  private readonly episodes: Episode[] = [];
  // Один и тот же список изменений ведёт как общую, так и отдельную отмену.
  // Участок пути без помех не копируем на каждой клетке.
  private close(kind?: Episode["kind"], actor?: Id) {
    if (!this.previous) return;
    const first = this.cursor, end = this.notices.length;
    const part = this.notices.slice(first,end);
    const moved = part.find(n => n.kind === "move");
    const patch = changes(this.previous,this.state);
    if (!patch.length && !part.length) return;
    const last = this.episodes.at(-1);
    if (!kind && first === end && last && patch.every(d=>d.kind === "clock")) {
      last.changes.push(...patch);
      this.previous = clone(this.state);
      return;
    }
    if (!kind) kind = moved && !part.some(n=>n.kind === "use") ? "move" : "action";
    this.episodes.push({ kind, actor:actor ?? moved?.actor ?? part[0]?.actor ?? this.state.clock.current,
      first, end, changes:patch });
    this.previous = clone(this.state);
    this.cursor = end;
  }
  episode(kind: "place" | "chase", actor: Id, run: () => void) {
    if (!this.previous || this.fragment) return run();
    this.close();
    this.fragment = true;
    try { run(); this.close(kind,actor); }
    finally { this.fragment = false; }
  }
  reportSteps(finished: boolean) {
    if (!this.episodes.length) return {};
    if (finished) this.close();
    return { episodes:this.episodes };
  }
  readonly opportunities: World["opportunities"];
  readonly sites: World["sites"];
  private readonly watch?: World["trace"];
  observe(kind: string, entry: object, by: Id) {
    if (!this.proposing && !this.preview) this.watch?.(kind, entry, by);
  }
  readonly notices: Notice[] = [];
  private secretFrom?: number;
  private seal() {
    if (this.secretFrom !== undefined) {
      for (let n = this.secretFrom; n < this.notices.length; n++) this.notices[n]!.gm = true;
    }
  }
  /** Скрытое наложение относится к своему срабатыванию. Реакция другой
   * фигуры на этот урон и собственный ответ игрока имеют свою видимость. */
  visibility<T>(hidden: boolean, run: () => T): T {
    const previous = this.secretFrom !== undefined;
    if (hidden === previous) return run();
    this.seal();
    this.secretFrom = hidden ? this.notices.length : undefined;
    try { return run(); }
    finally {
      this.seal();
      this.secretFrom = previous ? this.notices.length : undefined;
    }
  }
  private traits = 0;
  private inTrait = false;
  /** Всё, что сказано за время срабатывания, помечено одним номером. Вопрос посреди него метку не снимает. */
  trait(run: () => void) {
    if (this.inTrait) return run();
    const from = this.notices.length, trait = ++this.traits;
    this.inTrait = true;
    try { run(); }
    finally {
      this.inTrait = false;
      for (const n of this.notices.slice(from)) n.trait = trait;
    }
  }
  /** Удаление фигур редактором не открывает вопросов боя. */
  editing = false;
  readonly used = new Set<string>();
  readonly guard = new Set<unknown>();
  /** Мастер закончил бой: последствия конца хода случаются, а отвечать на него уже незачем. */
  closing = false;
  /** Поправки, выданные только на время вложенного действия (приём даёт ответному удару кость). */
  readonly borrowed: { who: Id; at: readonly Id[]; f: import("./frame.js").Frame; mods: readonly import("../skills/kit/index.js").Mod[] }[] = [];
  lend<T>(row: Run["borrowed"][number], action: () => T): T {
    if (!row.mods.length) return action();
    this.borrowed.push(row);
    try { return action(); } finally { this.borrowed.pop(); }
  }
  readonly declined = new Set<string>();
  readonly seen = new Set<string>();
  readonly rolled = new Map<string, RollResult>();
  readonly tally = new Map<string, number>();
  private nextIds = new Map<string, number>();
  private path = "";
  private events = 0;
  proposing = false;
  probe<T>(action: () => T): T {
    const prev = this.proposing;
    this.proposing = true;
    try { return action(); } finally { this.proposing = prev; }
  }
  readonly answers: Answers;
  readonly preview: boolean;
  private readonly owned = new Map<Id, { build: Actor["build"]; known: string[]; count: number; refs: string[] }>();
  records(u: Actor): string[] {
    const prev = this.owned.get(u.id);
    if (prev && prev.build === u.build && prev.known === u.known && prev.count === u.known.length) return prev.refs;
    const refs = this.book.ownedBy(u);
    this.owned.set(u.id, { build: u.build, known: u.known, count: u.known.length, refs });
    return refs;
  }
  constructor(world: World, answers: Answers = {}, preview = false) {
    this.answers = answers;
    this.preview = preview;
    this.watch = world.trace;
    this.book = world.book;
    this.map = world.map;
    this.sites = world.sites;
    this.opportunities = world.opportunities;
    this.secret = world.secret;
    if (world.history && !preview) this.previous = world.state;
    this.state = preview ? world.state : clone(world.state);
    this.path = String(this.state.clock.sequence + 1);
  }
  // Предметы из описи доступны только при явном выборе предмета.
  // Они не занимают место, не получают ход и не входят в снимок.
  readonly implements = new Map<Id, Actor>();
  marker?: Actor;
  actor(id: Id): Actor { return this.marker?.id === id ? this.marker : own(this.state.actors, id) ?? this.implements.get(id) ?? reject("Нет участника"); }
  /** Все участники одного списка карточек: поле за это время не меняется, а спрашивают о нём тысячи раз. */
  units?: readonly Actor[];
  actors(): readonly Actor[] {
    if (this.units) return this.units;
    const ids = new Set(this.state.clock.order);
    for (const id of Object.keys(this.state.actors).sort()) ids.add(id);
    return [...ids].flatMap(id => this.has(id) && !this.actor(id).detached ? [this.actor(id)] : []);
  }
  has(id: Id): boolean { return this.marker?.id === id || !!own(this.state.actors, id) || this.implements.has(id); }
  alive(key: string): Active | undefined { return this.state.active.find(a => a.key === key); }
  serial(prefix: string): string {
    const k = this.path + "/" + prefix, n = (this.nextIds.get(k) ?? 0) + 1;
    this.nextIds.set(k, n);
    return k + "/" + n;
  }
  scope<T>(key: string, action: () => T): T {
    const parent = this.path;
    this.path = key;
    try { return action(); } finally { this.path = parent; }
  }
  event(): string {
    if (++this.events > 16384) reject("Действия вызывают друг друга без конца");
    return this.serial("e");
  }
  /** Независимые спасброски имеют свои ключи. Порядок прихода ответов ничего не определяет. */
  batch<T>(ids: readonly Id[], f: (id: Id) => T): T[] {
    const values: T[] = [], questions: Question[] = [];
    for (const id of ids) {
      try { values.push(this.scope(this.serial("t:" + encodeURIComponent(id)), () => f(id))); }
      catch (e) {
        if (!(e instanceof Pause)) throw e;
        questions.push(...e.questions);
      }
    }
    if (questions.length) throw new Pause(questions);
    return values;
  }
  ask(request: Request, key = this.serial(request.kind + ":" + encodeURIComponent(request.who))): Answer {
    const q: Question = { ...request, key, ...(this.secretFrom !== undefined && { gm: true }) };
    const answer = own(this.answers, key);
    if (answer === undefined) throw new Pause([q]);
    requireThat(validAnswer(q, answer), "Ответ не подходит к вопросу");
    this.used.add(key);
    return answer;
  }
  toss(who: Id, count: number, sides: number, purpose: DieUse, title: string, damageType?: string, key?: string, spec?: RollPlan,
      context?: Pick<RollQ, "effect" | "dc" | "cause" | "ability" | "deathSave" | "focus">): RollResult {
    requireThat(Number.isSafeInteger(count) && count >= 0 && count <= 1000 && Number.isSafeInteger(sides) && sides >= 1 && sides <= 10000, "Недопустимые кости");
    const cached = key && this.rolled.get(key);
    if (cached) return cached;
    const plan = spec ?? plainPlan(count, sides, title);
    const input = !count || sides === 1 ? { by: "table" as const, faces: Array<number>(count).fill(1) } :
      inputOf(this.ask({ kind: "roll", plan, title, who, purpose, count, sides, ...context, ...(damageType ? { damageType } : {}) }, key));
    requireThat(input, "Неверные кости");
    const answer = resolveRoll(plan, input);
    requireThat(answer.ok, "Неверный результат броска");
    const { result } = answer;
    if (key) this.rolled.set(key, result);
    if (count && sides > 1) this.notices.push({ kind: "roll", actor: who, name: title, purpose, plan, result, ...(result.faces && { faces: result.faces }),
      total: result.total, ...(context?.dc !== undefined && { dc: context.dc }), ...(context?.deathSave && { deathSave: true }), ...(damageType ? { damageType } : {}) });
    return result;
  }
  /** Выбор одного случайного номера. У одной кости без прибавок итог однозначно задаёт грань. */
  die(who: Id, sides: number, purpose: DieUse, title: string): number {
    return this.toss(who, 1, sides, purpose, title).total;
  }
  choose(who: Id, title: string, options: Alternative[], opts: Pick<Question,"attacker"|"strike"> & { knockout?: Id; target?: Id; kind?: "target" | "choose" | "reaction"; min?: number; max?: number; repeat?: boolean; source?: Ref } = {}): string[] {
    const min = opts.min ?? 1, max = Math.min(opts.max ?? 1, opts.repeat ? Infinity : options.length);
    requireThat(min >= 0 && max >= min && max <= 1000, "Нет доступного выбора");
    if (!max) return [];
    if (!opts.repeat && options.length === min && (min === 1 || opts.kind !== "target")) return options.map(o => o.id);
    const value = this.ask({ who, title, options, ...opts, kind: opts.kind ?? "choose", min, max });
    return typeof value === "string" ? [value] : [...value as readonly string[]];
  }
  point(who: Id, title: string, from: Point, range?: number, width = 1): Point {
    const point = this.ask({ kind: "point", title, who, from, ...(range === undefined ? {} : { range }), ...(width > 1 && { width }) }) as Point;
    requireThat(range === undefined || this.map.distance(from, point) <= range, "Слишком далеко");
    return point;
  }
}
