import { nextDie, resolveRoll, rollBounds } from "../plan.js";
import { changes, clone } from "./changes.js";
import { validPoint } from "./arena.js";
import { never, own } from "./world.js";
export class Invalid extends Error {
    code;
    constructor(message, code) {
        super(message);
        this.code = code;
    }
}
export class Pause {
    questions;
    constructor(questions) { this.questions = questions; }
}
export const reject = (message, code) => { throw new Invalid(message, code); };
export function requireThat(ok, message, code) { if (!ok)
    reject(message, code); }
const choice = (a) => Array.isArray(a) ? a : [a];
function inputOf(a) {
    if (typeof a === "number")
        return { by: "table", faces: [a] };
    if (Array.isArray(a) && a.every(x => typeof x === "number"))
        return { by: "table", faces: a };
    if (!a || typeof a !== "object" || !("by" in a))
        return;
    if (a.by === "self")
        return Array.isArray(a.totals) ? { by: "self", totals: a.totals, natural: a.natural } : undefined;
    if (a.by === "hand" && "sums" in a && Array.isArray(a.sums))
        return { by: "hand", sums: a.sums };
    if ((a.by === "hand" || a.by === "table") && "faces" in a && Array.isArray(a.faces))
        return { by: a.by, faces: a.faces };
}
export function normalizeRoll(q, input) {
    const clean = inputOf(input);
    if (!clean)
        return { bad: {} };
    const plan = q.plan ?? plainPlan(q.count, q.sides, q.title);
    const answer = resolveRoll(plan, clean);
    if (answer.ok)
        return { answer: clean };
    switch (answer.error) {
        case "range": return { bad: { min: answer.min, max: answer.max } };
        case "natural": return { bad: { faces: answer.faces } };
        case "count":
        case "face": {
            const die = answer.error === "count" ? answer.next?.die :
                "faces" in clean ? nextDie(plan, clean.faces.slice(0, answer.at))?.die : undefined;
            if (die)
                return { bad: { min: 1, max: die.d } };
            const [min, max] = rollBounds(plan).total;
            return { bad: { min, max } };
        }
        default: return never(answer);
    }
}
export function plainPlan(count, sides, label, flat = 0) {
    return { kind: "damage", label, mode: "normal", critFrom: 20,
        groups: [{ label, flat, dice: Array.from({ length: count }, () => ({ d: sides })) }] };
}
export function validAnswer(q, a) {
    switch (q.kind) {
        case "roll": {
            const input = inputOf(a);
            return !!input && "answer" in normalizeRoll(q, input);
        }
        case "number": return typeof a === "number" && Number.isSafeInteger(a) && a >= q.min && a <= q.max;
        case "point": return !!a && typeof a === "object" && "x" in a && "y" in a && validPoint(a) && Number.isInteger(a.x) && Number.isInteger(a.y) &&
            Object.keys(a).every(k => k === "x" || k === "y" || k === "z");
        case "target":
        case "reaction":
        case "choose": {
            const ids = choice(a);
            return ids.length >= q.min && ids.length <= q.max && (q.repeat || new Set(ids).size === ids.length) &&
                ids.every(id => q.options.some(option => option.id === id));
        }
        default: return never(q);
    }
}
/** Один рабочий экземпляр на попытку. Любую паузу разрешает вызов с изначальным снимком. */
export class Run {
    state;
    book;
    map;
    secret;
    previous;
    fragment = false;
    cursor = 0;
    episodes = [];
    // Один и тот же список изменений ведёт как общую, так и отдельную отмену.
    // Участок пути без помех не копируем на каждой клетке.
    close(kind, actor) {
        if (!this.previous)
            return;
        const first = this.cursor, end = this.notices.length;
        const part = this.notices.slice(first, end);
        const moved = part.find(n => n.kind === "move");
        const patch = changes(this.previous, this.state);
        if (!patch.length && !part.length)
            return;
        const last = this.episodes.at(-1);
        if (!kind && first === end && last && patch.every(d => d.kind === "clock")) {
            last.changes.push(...patch);
            this.previous = clone(this.state);
            return;
        }
        if (!kind)
            kind = moved && !part.some(n => n.kind === "use") ? "move" : "action";
        this.episodes.push({ kind, actor: actor ?? moved?.actor ?? part[0]?.actor ?? this.state.clock.current,
            first, end, changes: patch });
        this.previous = clone(this.state);
        this.cursor = end;
    }
    episode(kind, actor, run) {
        if (!this.previous || this.fragment)
            return run();
        this.close();
        this.fragment = true;
        try {
            run();
            this.close(kind, actor);
        }
        finally {
            this.fragment = false;
        }
    }
    reportSteps(finished) {
        if (!this.episodes.length)
            return {};
        if (finished)
            this.close();
        return { episodes: this.episodes };
    }
    opportunities;
    sites;
    watch;
    observe(kind, entry, by) {
        if (!this.proposing && !this.preview)
            this.watch?.(kind, entry, by);
    }
    notices = [];
    secretFrom;
    seal() {
        if (this.secretFrom !== undefined) {
            for (let n = this.secretFrom; n < this.notices.length; n++)
                this.notices[n].gm = true;
        }
    }
    /** Скрытое наложение относится к своему срабатыванию. Реакция другой
     * фигуры на этот урон и собственный ответ игрока имеют свою видимость. */
    visibility(hidden, run) {
        const previous = this.secretFrom !== undefined;
        if (hidden === previous)
            return run();
        this.seal();
        this.secretFrom = hidden ? this.notices.length : undefined;
        try {
            return run();
        }
        finally {
            this.seal();
            this.secretFrom = previous ? this.notices.length : undefined;
        }
    }
    traits = 0;
    inTrait = false;
    /** Всё, что сказано за время срабатывания, помечено одним номером. Вопрос посреди него метку не снимает. */
    trait(run) {
        if (this.inTrait)
            return run();
        const from = this.notices.length, trait = ++this.traits;
        this.inTrait = true;
        try {
            run();
        }
        finally {
            this.inTrait = false;
            for (const n of this.notices.slice(from))
                n.trait = trait;
        }
    }
    /** Удаление фигур редактором не открывает вопросов боя. */
    editing = false;
    used = new Set();
    guard = new Set();
    /** Мастер закончил бой: последствия конца хода случаются, а отвечать на него уже незачем. */
    closing = false;
    /** Поправки, выданные только на время вложенного действия (приём даёт ответному удару кость). */
    borrowed = [];
    lend(row, action) {
        if (!row.mods.length)
            return action();
        this.borrowed.push(row);
        try {
            return action();
        }
        finally {
            this.borrowed.pop();
        }
    }
    declined = new Set();
    seen = new Set();
    rolled = new Map();
    tally = new Map();
    nextIds = new Map();
    path = "";
    events = 0;
    proposing = false;
    probe(action) {
        const prev = this.proposing;
        this.proposing = true;
        try {
            return action();
        }
        finally {
            this.proposing = prev;
        }
    }
    answers;
    preview;
    owned = new Map();
    records(u) {
        const prev = this.owned.get(u.id);
        if (prev && prev.build === u.build && prev.known === u.known && prev.count === u.known.length)
            return prev.refs;
        const refs = this.book.ownedBy(u);
        this.owned.set(u.id, { build: u.build, known: u.known, count: u.known.length, refs });
        return refs;
    }
    constructor(world, answers = {}, preview = false) {
        this.answers = answers;
        this.preview = preview;
        this.watch = world.trace;
        this.book = world.book;
        this.map = world.map;
        this.sites = world.sites;
        this.opportunities = world.opportunities;
        this.secret = world.secret;
        if (world.history && !preview)
            this.previous = world.state;
        this.state = preview ? world.state : clone(world.state);
        this.path = String(this.state.clock.sequence + 1);
    }
    // Предметы из описи доступны только при явном выборе предмета.
    // Они не занимают место, не получают ход и не входят в снимок.
    implements = new Map();
    marker;
    actor(id) { return this.marker?.id === id ? this.marker : own(this.state.actors, id) ?? this.implements.get(id) ?? reject("Нет участника"); }
    /** Все участники одного списка карточек: поле за это время не меняется, а спрашивают о нём тысячи раз. */
    units;
    actors() {
        if (this.units)
            return this.units;
        const ids = new Set(this.state.clock.order);
        for (const id of Object.keys(this.state.actors).sort())
            ids.add(id);
        return [...ids].flatMap(id => this.has(id) && !this.actor(id).detached ? [this.actor(id)] : []);
    }
    has(id) { return this.marker?.id === id || !!own(this.state.actors, id) || this.implements.has(id); }
    alive(key) { return this.state.active.find(a => a.key === key); }
    serial(prefix) {
        const k = this.path + "/" + prefix, n = (this.nextIds.get(k) ?? 0) + 1;
        this.nextIds.set(k, n);
        return k + "/" + n;
    }
    scope(key, action) {
        const parent = this.path;
        this.path = key;
        try {
            return action();
        }
        finally {
            this.path = parent;
        }
    }
    event() {
        if (++this.events > 16384)
            reject("Действия вызывают друг друга без конца");
        return this.serial("e");
    }
    /** Независимые спасброски имеют свои ключи. Порядок прихода ответов ничего не определяет. */
    batch(ids, f) {
        const values = [], questions = [];
        for (const id of ids) {
            try {
                values.push(this.scope(this.serial("t:" + encodeURIComponent(id)), () => f(id)));
            }
            catch (e) {
                if (!(e instanceof Pause))
                    throw e;
                questions.push(...e.questions);
            }
        }
        if (questions.length)
            throw new Pause(questions);
        return values;
    }
    ask(request, key = this.serial(request.kind + ":" + encodeURIComponent(request.who))) {
        const q = { ...request, key, ...(this.secretFrom !== undefined && { gm: true }) };
        const answer = own(this.answers, key);
        if (answer === undefined)
            throw new Pause([q]);
        requireThat(validAnswer(q, answer), "Ответ не подходит к вопросу");
        this.used.add(key);
        return answer;
    }
    toss(who, count, sides, purpose, title, damageType, key, spec, context) {
        requireThat(Number.isSafeInteger(count) && count >= 0 && count <= 1000 && Number.isSafeInteger(sides) && sides >= 1 && sides <= 10000, "Недопустимые кости");
        const cached = key && this.rolled.get(key);
        if (cached)
            return cached;
        const plan = spec ?? plainPlan(count, sides, title);
        const input = !count || sides === 1 ? { by: "table", faces: Array(count).fill(1) } :
            inputOf(this.ask({ kind: "roll", plan, title, who, purpose, count, sides, ...context, ...(damageType ? { damageType } : {}) }, key));
        requireThat(input, "Неверные кости");
        const answer = resolveRoll(plan, input);
        requireThat(answer.ok, "Неверный результат броска");
        const { result } = answer;
        if (key)
            this.rolled.set(key, result);
        if (count && sides > 1)
            this.notices.push({ kind: "roll", actor: who, name: title, purpose, plan, result, ...(result.faces && { faces: result.faces }),
                total: result.total, ...(context?.dc !== undefined && { dc: context.dc }), ...(context?.deathSave && { deathSave: true }), ...(damageType ? { damageType } : {}) });
        return result;
    }
    /** Выбор одного случайного номера. У одной кости без прибавок итог однозначно задаёт грань. */
    die(who, sides, purpose, title) {
        return this.toss(who, 1, sides, purpose, title).total;
    }
    choose(who, title, options, opts = {}) {
        const min = opts.min ?? 1, max = Math.min(opts.max ?? 1, opts.repeat ? Infinity : options.length);
        requireThat(min >= 0 && max >= min && max <= 1000, "Нет доступного выбора");
        if (!max)
            return [];
        if (!opts.repeat && options.length === min && (min === 1 || opts.kind !== "target"))
            return options.map(o => o.id);
        const value = this.ask({ who, title, options, ...opts, kind: opts.kind ?? "choose", min, max });
        return typeof value === "string" ? [value] : [...value];
    }
    point(who, title, from, range, width = 1) {
        const point = this.ask({ kind: "point", title, who, from, ...(range === undefined ? {} : { range }), ...(width > 1 && { width }) });
        requireThat(range === undefined || this.map.distance(from, point) <= range, "Слишком далеко");
        return point;
    }
}
