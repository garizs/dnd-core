// Подготовка, PHB 2014 с. 193. На первом шаге ещё нет цели. В памяти
// остаётся ссылка на действие, не копия его правил или результата.
import { action } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { testAll } from "./conditions.js";
import { fire, via } from "./events.js";
import { cards } from "./forecast.js";
import { materials } from "./items.js";
import { dropFocus, remove } from "./life.js";
import { affordable, displayCosts, isTime, pay, pickPrice, prices } from "./price.js";
import { Invalid, requireThat } from "./runtime.js";
import { apart, banned, canSee, pointDistance } from "./sources.js";
import { hasTarget } from "./targets.js";
import { activate, request } from "./use.js";
const triggers = {
    seen: ["Увижу", "feature:base:search"], nearer: ["Подойдёт ближе", "feature:base:dash"], step: ["Двинется", "feature:base:disengage"],
    attack: ["Атакует", "feature:base:opportunity-attack"], cast: ["Начнёт колдовать", "condition:concentration"], manual: ["Скажу сам", "feature:base:ready"],
};
function visible(r, by) {
    return r.actors().filter(a => a.id !== by && !a.dead && !a.object && canSee(r, by, a.id));
}
function watch(r, held) {
    const by = held.command.actor;
    return visible(r, by).filter(a => held.watch ? a.id === held.watch : a.side !== r.actor(by).side).map(a => a.id);
}
function original(r, cmd) {
    const f = request(r, cmd);
    if (!isTime(f.part?.how, action) || f.part?.ready || f.by !== f.bearer || !f.spell && f.part?.check?.check !== "attack")
        return;
    f.slot = cmd.slot ?? (f.grant ? f.slot : f.spell?.level ?? 0);
    return f;
}
export function hold(f) {
    const { r, by } = f;
    const valid = cards(r, by).flatMap(c => {
        if (c.reason || c.actor !== by)
            return [];
        const use = original(r, c.command);
        if (!use || use.spell && banned(r, by, "concentrate"))
            return [];
        return [{ c, armed: use }];
    });
    requireThat(valid.length, "Нет удара или заклинания");
    const [pick] = r.choose(by, "Подготовить", valid.map(({ c }, i) => ({
        id: String(i), name: c.name, costs: c.costs, card: { category: c.category, ...(c.art && { art: c.art }), ...(c.icon && { icon: c.icon }) }, ...(c.part && { note: c.part }),
    })));
    const { c, armed } = valid[Number(pick)];
    const [when] = r.choose(by, "Повод", Object.entries(triggers).map(([id, [name, art]]) => ({ id, name, art })));
    const held = { command: c.command, when: when };
    if (held.when !== "manual") {
        const options = visible(r, by);
        const art = triggers[held.when][1];
        const [target] = r.choose(by, "Следить", [{ id: "any", name: "Любой враг", art },
            ...options.map((a, i) => ({ id: String(i), name: a.name, art }))]);
        if (target !== "any")
            held.watch = options[Number(target)].id;
        if (held.when === "seen")
            held.seen = watch(r, held);
    }
    if (!armed.spell)
        return held;
    const p = pickPrice(armed, prices(armed, { noTime: true }));
    if (!armed.noMaterials)
        materials(armed, [by]);
    pay(armed, p);
    for (const d of p.costs)
        if (d.ref)
            fire(r, "spent", by, by, via(armed, { ref: d.ref, n: d.count }));
    const u = r.actor(by);
    u.turn.spells.push({ ref: ref(armed.spell), level: armed.spell.level, bonus: false });
    dropFocus(r, by);
    f.focus = u.focus = armed.cast = f.cast;
    if (fire(r, "cast", by, by, via(armed)).stopped) {
        if (u.focus === f.focus)
            dropFocus(r, by);
        return;
    }
    return held;
}
function releasePlan(r, a) {
    const held = a.ready;
    if (!held || !r.has(a.bearer) || a.bearer !== held.command.actor || !r.alive(a.key))
        return;
    const u = r.actor(a.bearer);
    const kind = held.slowed ? "action" : "reaction";
    if (u.dead || u.turn[kind] < 1 || banned(r, u.id, kind) || (a.focus && a.focus !== u.focus))
        return;
    try {
        const f = original(r, held.command);
        if (!f || !r.probe(() => testAll(f, f.part?.needs)))
            return;
        if (!hasTarget(f))
            return;
        // Ячейку, в том числе договорную, потратили при подготовке. Второй раз её не ищем.
        if (f.spell)
            f.aim = { ...f.aim, pact: undefined };
        const plans = f.spell ? [{ costs: [], slot: f.slot, spent: 0 }] : prices(f, { noTime: true });
        const usable = plans.map(p => ({ ...p, costs: [...p.costs, { kind, count: 1, payer: u.id }] }))
            .filter(p => affordable(f, p));
        if (usable.length)
            return { f, plans: usable };
    }
    catch (e) {
        // Оружие могло покинуть руку, а временная способность — закончиться.
        if (!(e instanceof Invalid))
            throw e;
    }
}
export function canRelease(f) {
    const a = f.live;
    return a?.kind === "effect" && a.ready?.when === "manual" && !!releasePlan(f.r, a);
}
/** Заклинание вязнет: держим его до следующего хода на том наложении, которое его задержало. */
export function suspend(f) {
    const { r, by } = f;
    if (f.focus)
        dropFocus(r, by);
    const hold = r.state.active.findLast(a => a.kind === "effect" && a.bearer === by && !a.ready &&
        r.book.of("effect", a.ref)?.parts.some(p => p.ready === "release"));
    // Цель, как у любой подготовки, называют при завершении.
    const { magic, weapon, item, form, prepare, picks, place, mode } = f.aim;
    const kept = JSON.parse(JSON.stringify({ magic, weapon, item, form, prepare, picks, place, mode }));
    if (hold?.kind === "effect")
        hold.ready = { when: "manual", slowed: true,
            command: { ...kept, type: "use", actor: by, skill: ref(f.spell), part: f.index, slot: f.slot } };
}
export function release(r, a) {
    const ready = releasePlan(r, a);
    requireThat(ready, "Нельзя выпустить подготовленное действие");
    const { f, plans } = ready;
    const price = pickPrice(f, plans);
    remove(r, a);
    f.noMaterials = true;
    activate(f, price, true);
}
export function onReady(r, e) {
    if (e && !["cast", "moved", "attack", "ended", "applied"].includes(e.at))
        return;
    for (const a of r.state.active.slice()) {
        if (a.kind !== "effect" || !a.ready || !r.has(a.bearer))
            continue;
        const held = a.ready;
        if (held.watch && !r.has(held.watch)) {
            remove(r, a);
            continue;
        }
        if (held.when === "manual")
            continue;
        if (held.when === "seen") {
            const now = watch(r, held), was = held.seen;
            held.seen = now;
            if (!now.some(id => !was?.includes(id)))
                continue;
        }
        else {
            const moved = held.when === "nearer" || held.when === "step";
            if (!e || e.at !== (moved ? "moved" : held.when) || !watch(r, held).includes(e.actor))
                continue;
            if (held.when === "nearer" && (!e.from || pointDistance(r, r.actor(a.bearer), e.from) <= apart(r, a.bearer, e.actor)))
                continue;
        }
        const key = "ready/" + a.key;
        if (r.seen.has(key))
            continue;
        const offer = releasePlan(r, a);
        if (!offer)
            continue;
        r.seen.add(key);
        const name = offer.f.blow?.weapon?.name ?? offer.f.entry?.name ?? offer.f.part.name;
        const [yes] = r.choose(a.bearer, name, [{ id: "release", name, costs: displayCosts(offer.plans[0]) }], { kind: "reaction", min: 0, source: a.origin });
        if (yes)
            release(r, a);
    }
}
