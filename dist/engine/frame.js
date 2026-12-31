import { abilities, roles, sides } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { own } from "./world.js";
import { reject } from "./runtime.js";
export const ability = (id) => id === undefined ? undefined : own(abilities, id);
export const numbers = (f) => f.r.actor(f.source);
/** Все призванные этим же заклинанием: событие стаи касается того, с кем случилось. */
export const pack = (f) => f.r.state.active.flatMap(a => a.kind === "being" && a.source === f.source && !!a.cast && a.cast === (f.live?.cast ?? f.cast) ? [a.bearer] : []);
export function role(f, who) {
    const e = f.signal;
    if (same(who, roles.me))
        return f.owner;
    if (same(who, roles.target))
        return f.target;
    if (same(who, roles.actor))
        return e?.actor ?? f.by;
    if (same(who, roles.victim))
        return e?.victim ?? f.target;
    if (same(who, roles.source))
        return f.source;
    if (same(who, roles.bearer))
        return f.bearer;
    if (same(who, roles.cause))
        return e?.cause ?? e?.casting?.by ?? e?.actor ?? f.source;
    if (same(who, roles.origin))
        return f.origin ?? f.before?.target ?? f.target;
    if (same(who, roles.summoned))
        return e && pack(f).find(id => id === e.actor || id === e.victim) || (f.summoned ?? f.live?.summoned ?? ownBeing(f) ?? "");
    if (same(who, roles.master))
        return own(f.r.state.actors, f.bearer)?.summonedBy ?? f.source;
    if (same(who, roles.helper))
        return f.by;
    if (same(who, roles.holder)) {
        if (f.equipment)
            return f.equipment.holder;
        const item = f.live?.item ?? f.item;
        if (f.r.has(f.bearer) && f.r.actor(f.bearer).items.some(i => i.id === item))
            return f.bearer;
        return f.r.actors().find(a => a.items.some(i => i.id === item))?.id ?? f.bearer;
    }
    if (same(who, roles.container))
        return f.live?.item ?? f.item ?? "";
    return reject("Неизвестная роль");
}
export function matches(f, who, id) {
    if (who.kind === "role")
        return role(f, who) === id;
    const unit = own(f.r.state.actors, id), owner = own(f.r.state.actors, f.owner);
    // Предмет завершает бросок и при выборе клетки без видимого существа.
    // У служебной цели нет стороны, тела или последующих собственных ходов.
    if (f.r.marker?.id === id)
        return f.signal?.at === "struck" && same(who, sides.anyone);
    if (!unit || !owner)
        return false;
    if (same(who, sides.anyone))
        return true;
    if (same(who, sides.other))
        return id !== f.owner;
    if (same(who, sides.ally))
        return unit.side === owner.side && id !== f.owner;
    if (same(who, sides.friends))
        return unit.side === owner.side;
    if (same(who, sides.foe))
        return unit.side !== owner.side && owner.side !== "neutral" && unit.side !== "neutral";
    if (same(who, sides.chosen))
        return !!f.chosen?.includes(id);
    if (same(who, sides.spirit))
        return unit.summonedBy === f.owner;
    return reject("Неизвестный круг целей");
}
/** Спутник от самого умения: приказы стоят отдельными карточками и знают только хозяина. */
const sources = (c) => c.if === "running" ? [ref(c.what)] : c.if === "any" || c.if === "all" ? c.of.flatMap(sources) : [];
function ownBeing(f) {
    // Договор и воззвание говорят о чужом призыве: «пока действует Поиск фамильяра» и называет, чей это призванный.
    const keys = [...f.entry ? [ref(f.entry)] : [], ...(f.part?.needs ?? []).flatMap(sources)];
    for (const key of keys) {
        const being = f.r.state.active.find(a => a.kind === "being" && a.source === f.owner && a.origin === key);
        if (being)
            return being.bearer;
    }
}
export function picks(f, c) {
    const k = ref(c), u = f.r.actor(f.owner), sheet = own(u.build?.choices ?? {}, k);
    return own(f.picks, k) ?? own(f.live?.choices ?? {}, k) ?? (c.kept === "level" && sheet?.length ? sheet : undefined) ?? own(u.restChoices ?? {}, k) ?? sheet ?? [];
}
export function picked(f, c, v) { return picks(f, c).some(s => s === ref(v) || s === v.id); }
export function selected(f, c) {
    const k = picks(f, c)[0];
    return k ? c.from.find(o => ref(o) === k || o.id === k) ?? f.r.book.get(k) : undefined;
}
export function seed(r, owner, target = owner) {
    return { r, by: owner, owner, source: owner, bearer: owner, target, key: owner, parts: [], mods: [], index: 0, aim: {},
        picks: {}, slot: 0, cast: "", spent: 0, rolled: 0, dealt: 0, healed: 0 };
}
export function frame(r, s, part, index, signal, aim = {}) {
    const f = { ...seed(r, s.owner, signal?.victim ?? s.bearer), ...s, signal, part, index, aim, picks: { ...s.live?.choices },
        by: s.bearer, slot: s.live?.slot ?? 0, cast: s.live?.cast ?? "", power: s.live?.power, focus: s.live?.focus, item: s.live?.item ?? s.item,
        summoned: s.live?.kind === "being" ? s.bearer : undefined, blow: signal?.blow, crit: signal?.blow?.crit };
    if (s.entry?.kind === "spell")
        f.spell = s.entry;
    if (s.entry?.kind === "spell" || s.entry?.kind === "skill")
        f.action = s.entry;
    if (part?.by)
        f.by = role(f, part.by);
    return f;
}
export function unitSource(r, unit, entry, live, bearer = unit.id) {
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
export function alongside(effect) {
    const out = new Set();
    function add(e) { if (!out.has(e)) {
        out.add(e);
        e.with.forEach(add);
    } }
    add(effect);
    return [...out];
}
export function canHearEvent(f, hook, e) {
    const trigger = hook.what;
    // Каждый вложенный удар относится к действию Атака, но не
    // повторяет событие применения самого породившего его умения.
    return hook.at === e.at && matches(f, hook.by, e.actor) && (!hook.to || matches(f, hook.to, e.victim)) &&
        (!trigger || (typeof trigger === "string" ? e.ref === trigger : ref(trigger) === e.ref ||
            (e.at !== "used" || trigger.kind === "act") && ref(trigger) === e.through || same(trigger, e.via))) &&
        (!hook.how?.length || !!e.how && e.how.kind === "how" && hook.how.some(h => h.kind === "how" && e.how?.kind === "how" && same(h, e.how)));
}
export function noticeTarget(f) {
    const c = f.cell?.target === f.target ? f.cell : undefined;
    return { ...(f.r.marker?.id !== f.target && { to: f.target }),
        ...(c && { at: c.at, ...(c.place !== undefined && { place: c.place }) }) };
}
/** Одна ссылка в журнале для нарисованного места и действующей области. */
export function siteOf(f) {
    return f.site ?? (f.live?.kind === "zone" ? f.live.key : undefined);
}
export function noticeSite(f) {
    const site = siteOf(f);
    return site ? { site } : {};
}
/** Кто вызвал урон или бросок. За место и наложение отвечает тот, кто их создал. */
export const sourceOf = (f) => f.live?.kind === "zone" || f.live?.kind === "effect" ? f.source : f.by;
/** Шаг записи, который повесил это наложение или призвал существо. */
export function linkedStep(r, a) {
    let node = r.book.action(a.origin);
    if (!a.path)
        return;
    for (const k of a.path) {
        if (!node || typeof node !== "object" || !Object.hasOwn(node, k))
            return;
        node = node[k];
    }
    return node;
}
