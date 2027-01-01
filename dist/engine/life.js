import { planeLocked } from "./barriers.js";
import { samePoint } from "../geometry/grid.js";
import { compass, openField, validPoint, wallFrom } from "./arena.js";
import { library } from "./library.js";
import { placeCells, remainsInside } from "./sites.js";
import { conditions, roles, spellDc, stats } from "../skills/kit/index.js";
import { hpAdjustment, numeric } from "./value.js";
import { exhaustionOf, isExhaustion } from "./exhaustion.js";
import { die, recover, zero } from "./damage.js";
import { ref, same } from "./book.js";
import { clone } from "./changes.js";
import { testAll } from "./conditions.js";
import { fire, signal, triggers, via } from "./events.js";
import { check } from "./checks.js";
import { alongside, frame, linkedStep, role, seed, selected, unitSource } from "./frame.js";
import { amount, threshold } from "./numbers.js";
import { crowded, spread } from "./motion.js";
import { banned, canSee, center as zoneCenter, liveOn, mods, planeOf, resizes, tuning, wide } from "./sources.js";
import { area, pointFor, range, spare, origin } from "./targets.js";
import { actor, never } from "./world.js";
import { requireThat, Run } from "./runtime.js";
import { bound, execute } from "./steps.js";
import { restore } from "./bodies.js";
/** Путь до уточнения шага внутри записи. Сами условия и поводы в сохранение не попадают. */
function address(root, which, seen = new Set()) {
    if (root === which)
        return [];
    if (!root || typeof root !== "object" || seen.has(root) || seen.size > 20000)
        return;
    seen.add(root);
    for (const [key, v] of Object.entries(root)) {
        if (!v || typeof v !== "object" || ("kind" in v && "id" in v && v !== which))
            continue;
        const rest = address(v, which, seen);
        if (rest)
            return [Array.isArray(root) ? Number(key) : key, ...rest];
    }
    return;
}
// Ссылка на носителя и обычный срок действуют вместе, в том числе внутри either и bySlot.
export function span(f, t, options = [], links = {}) {
    f.r.observe("lasts", t, f.by);
    const turn = f.r.state.clock.turn;
    const rounds = (n, owner = f.source) => [{ rounds: Math.max(1, Math.ceil(n)), ...(n > 10 && { long: true }), owner, edge: "start", fromTurn: turn }];
    switch (t.t) {
        case "turn": return [{ owner: role(f, t.of), edge: t.edge, fromTurn: turn + t.skip }];
        case "turns": return rounds(amount(f, t.n), role(f, t.of));
        case "rounds":
        case "minutes":
        case "hours":
        case "days":
            return rounds(amount(f, t.n) * ({ rounds: 1, minutes: 10, hours: 600, days: 14400 })[t.t]);
        case "concentration":
            links.focus = true;
            return span(f, t.upTo, options, links);
        case "rest": return [{ rest: t.kind }];
        case "dawn": return [{ rest: "dawn" }];
        case "forever": return [];
        case "leave":
            requireThat(f.site, "Не указано место");
            return [{ site: f.site }];
        case "while":
            options.push(t.if);
            return [{ condition: options.length - 1 }];
        case "either": return t.of.flatMap(x => span(f, x, options, links));
        case "moving": return [{ moving: role(f, t.of) }];
        case "spell":
            links.spell = true;
            return clone(f.live?.expiry.filter(t => t.timer === undefined) ?? []);
        case "action": return [{ action: f.cast }];
        case "bySlot": {
            const val = threshold(t.steps, f.slot);
            return val ? span(f, val, options, links) : [];
        }
        default: return never(t);
    }
}
export function bind(f, what, bearer, t, step) {
    const { r, source } = f, cast = f.cast || r.serial("mark");
    const summoned = f.summoned ?? f.live?.summoned;
    const links = { focus: false, spell: false };
    let expiry = t ? span(f, tuning(f, [f.entry], "lasts").at(-1) ?? t, [], links) : [];
    // Продление касается общего срока заклинания, но не его периодов,
    // длительности отдельного оглушения и уже продлённого родителя.
    const tweaks = f.casting?.tweaks ?? [];
    const lasting = f.spell && !links.spell && expiry.some(e => e.rounds !== undefined) && tweaks.find(t => typeof t.lasts === "object")?.lasts;
    if (typeof lasting === "object")
        expiry = span(f, lasting);
    const extend = f.spell && !links.spell && tweaks.find(t => t.lasts === "double");
    if (extend) {
        const cap = extend.limit && span(f, extend.limit).find(e => e.rounds)?.rounds;
        for (const e of expiry)
            if (e.rounds !== undefined && e.rounds >= 10) {
                e.rounds = Math.max(e.rounds, Math.min(e.rounds * 2, cap ?? Infinity));
                if (e.rounds > 10)
                    e.long = true;
            }
    }
    const parent = links.spell ? f.live ?? r.state.active.find(a => a.cast === cast && !a.parent && a.expiry.length) : undefined;
    if (parent && !f.live)
        expiry = clone(parent.expiry.filter(t => t.timer === undefined));
    // concentration(whileSpell) оставляет самостоятельную цель того же
    // заклинания на оставшийся срок, когда исходное наложение уже снято.
    const continued = links.focus && parent;
    if (f.release && r.actor(source).detached && !r.actor(f.target).detached)
        for (const when of expiry)
            if (when.owner === source)
                when.owner = f.target;
    // В старом листе одно и то же заклинание могло иметь несколько источников.
    // Последующие спасброски и попытки вырваться используют Сл выбранного.
    const dc = f.release?.dc ?? (f.casting?.magic && f.spell ? amount(f, spellDc) : f.live?.dc);
    const path = step && ("ends" in step || "on" in step || "also" in step || "staysIf" in step || "idle" in step || expiry.some(x => x.condition !== undefined)) ? address(f.entry, step) : undefined;
    return { key: r.serial("effect"), ref: ref(what), origin: continued ? continued.origin : f.entry ? ref(f.entry) : f.live?.origin ?? ref(what),
        ...((tweaks.some(t => t.saves === "disadvantage") || f.live?.saveDis) && { saveDis: true }),
        ...((tweaks.some(t => t.max) || f.live?.maxDamage) && { maxDamage: true }),
        ...((f.casting?.retype ?? f.live?.retype) && { retype: f.casting?.retype ?? f.live?.retype }),
        cast, bearer, source, slot: f.slot, choices: clone(f.picks), created: r.state.clock.turn, stacks: 1, expiry,
        ...(f.focus && (links.focus || links.spell || !f.live) ? { focus: f.focus } : {}),
        ...(parent && !continued ? { parent: parent.key } : {}),
        ...(f.stored ? { stored: clone(f.stored) } : {}), ...(dc === undefined ? {} : { dc }),
        ...(summoned ? { summoned } : {}), ...(f.item ? { item: f.item } : {}),
        ...(f.spent ? { spent: f.spent } : {}), ...(path ? { path } : {}) };
}
/** Снижает предел или характеристику. Прибавка «Подмоги» сюда не входит. */
const lowers = (def, stat) => def.sort === "debuff" && def.mods.some(m => m.m === "num" && m.what.id === stat);
/** Чем накладывают: защита бывает лишь от магии (PHB 274). */
const cause = (f, to) => ({ ...(f.signal ?? { key: "", at: "applying", actor: f.by, victim: to }),
    magic: !!(f.signal?.magic || f.spell || f.live?.origin.startsWith("spell:")) });
export function isImmune(r, id, def, e) {
    const chain = alongside(def);
    return mods(r, id, "immune", e).some(({ mod }) => typeof mod.to === "string" ?
        mod.to === def.nature || mod.to === "maxHpLoss" && lowers(def, "max-hp") : mod.to.some(v => chain.some(x => same(v, x))));
}
// PHB 197, 211. Снижение предела обрезает лишнее. Если меняется ещё и текущее
// число хитов, переносим лишь разницу действующих прибавок, в том числе при смене
// более сильного наложения на слабое. Это не лечение и не урон.
function adjustHealth(r, a, change) {
    const id = a.bearer, def = r.book.of("effect", a.ref);
    if (!def?.mods.some(m => m.m === "num" && (m.what.id === "max-hp" || m.what.id === "hp")) ||
        !r.has(id) || r.actor(id).unknown)
        return change();
    const u = r.actor(id), was = u.hp, before = hpAdjustment(r, id);
    change();
    if (u.dead)
        return;
    u.hp = Math.max(0, Math.min(numeric(r, stats.maxHp, id), was + hpAdjustment(r, id) - before));
    if (!was && u.hp > 0) {
        u.success = u.failed = 0;
        u.stable = false;
        delete u.stableUntil;
        for (const effect of [...r.state.active])
            if (effect.ref === ref(conditions.unconscious) && effect.bearer === id)
                remove(r, effect);
    }
    if (was && !u.hp)
        zero(seed(r, id), 0, was);
}
function timers(r, a, index) {
    if (a.kind === "spell")
        return;
    const def = r.book.action(a.ref);
    if (!def || !r.has(a.bearer))
        return;
    const source = unitSource(r, r.actor(a.bearer), def, a);
    source.parts.forEach((p, i) => {
        if (!p.on || index !== undefined && i !== index)
            return;
        for (const h of [p.on].flat()) {
            if (h.at !== "time" || !h.after || index !== undefined && !h.repeats)
                continue;
            const f = frame(r, source, p, i);
            for (const t of span(f, h.after))
                a.expiry.push({ ...t, timer: i });
        }
    });
}
export function attach(f, a) {
    const { r } = f;
    if (a.focus && r.actor(a.source).focus !== a.focus)
        return false;
    const def = r.book.action(a.ref);
    const e = via(f, { active: a, ref: a.ref, via: def });
    if (fire(r, "applying", a.bearer, a.bearer, e).stopped)
        return false;
    if (def && "single" in def && def.single) {
        const older = r.state.active.filter(b => b.source === a.source && b.ref === a.ref && b.cast !== a.cast);
        const count = typeof def.single === "number" || typeof def.single === "object" ? amount(f, def.single) : 1;
        for (const b of older.slice(0, Math.max(0, older.length + 1 - count)))
            remove(r, b);
    }
    if (def?.kind === "effect" && def.limit) {
        const limit = def.limit;
        const occupied = r.state.active.filter(b => b.source === a.source && r.book.of("effect", b.ref)?.limit === limit);
        const max = amount(f, limit.max);
        requireThat(max > 0, "Нет свободных мест");
        for (const old of occupied.slice(0, Math.max(0, occupied.length + 1 - max)))
            remove(r, old);
    }
    timers(r, a);
    const grows = def?.kind === "effect" && resizes(def) && r.has(a.bearer) ? r.actor(a.bearer) : undefined, was = grows && wide(r, grows);
    adjustHealth(r, a, () => { r.state.active.push(a); });
    // Тот, кому некуда вырасти, остаётся прежним, и место снаружи этого уже не меняет (PHB 284, TCE 45).
    if (grows && !spread(r, grows, was))
        a.cramped = true;
    r.notices.push({ kind: "apply", actor: a.source, to: a.bearer, source: a.ref, name: def?.name });
    if (def?.kind === "effect") {
        const chain = alongside(def);
        // XGE 161. Вырвавшийся из-под власти призвавшему больше не свой.
        if (r.has(a.bearer) && r.actor(a.bearer).summonedBy && def.mods.some(m => m.m === "control" && m.by === "rule" && !m.of && !m.steps)) {
            const u = r.actor(a.bearer);
            u.side = "hostile:" + u.summonedBy;
            delete u.controller;
        }
        // PHB 292. Потеряв сознание, падаешь ничком. Пробуждение и конец заклинания
        // сами по себе не поднимают, поэтому это отдельное состояние без срока.
        if (chain.some(v => same(v, conditions.unconscious)) && r.has(a.bearer) && !liveOn(r, a.bearer, conditions.prone))
            applyEffect(seed(r, a.bearer), { do: "apply", what: conditions.prone });
        for (const v of chain)
            fire(r, "applied", a.bearer, a.bearer, { ...e, ref: ref(v), via: v });
        // Отдельные состояния получают свой иммунитет и завершаются вместе
        // с причиной. Обратная связь не нужна: снять оцепенение можно отдельно.
        for (const child of def.also ?? []) {
            if (!r.alive(a.key) || !r.has(a.bearer))
                break;
            if (isImmune(r, a.bearer, child, cause(f, a.bearer)))
                continue;
            attach(f, { ...bind(f, child, a.bearer), kind: "effect", parent: a.key,
                source: a.source, origin: a.origin, cast: a.cast, ...(a.item && { item: a.item }) });
        }
    }
    else
        fire(r, "applied", a.bearer, a.bearer, e);
    if (r.has(a.bearer) && r.actor(a.bearer).focus && banned(r, a.bearer, "concentrate"))
        dropFocus(r, a.bearer);
    return true;
}
/** named: в чьих глазах названы роли шага. «На себя, источник — цель» говорит о прежней цели, а не о новом носителе. */
export function applyEffect(f, d, named = f) {
    const { r, target } = f;
    if (target === r.marker?.id)
        return;
    if (f.equipment?.holder === target && f.equipment.bundle) {
        for (const item of f.equipment.bundle)
            applyEffect({ ...f, equipment: { holder: target, item } }, d, named);
        return;
    }
    const what = d.what.kind === "choice" ? selected(f, d.what) : d.what;
    const def = what && r.book.of("effect", ref(what));
    requireThat(def, "Нет эффекта");
    if (isImmune(r, target, def, cause(f, target)) || def.mods.some(m => m.m === "away") && planeLocked(r, target))
        return;
    const carrier = r.implements.has(target) || r.actor(target).object ?
        r.actors().find(v => v.items.some(i => i.id === target && v.id !== target)) : undefined;
    const base = bind(f, def, carrier?.id ?? target, d.lasts, d);
    if (carrier)
        base.item = target;
    if (f.equipment?.holder === target && f.equipment.item)
        base.item = f.equipment.item;
    if (f.component && !base.item &&
        [def.needs, ...def.parts.map(p => p.needs)].some(list => list?.some(c => c.if === "carriesAt" && same(c.who, roles.container))))
        base.item = f.component;
    if (d.source)
        base.source = role(named, d.source);
    if (d.power !== undefined)
        base.power = amount(f, d.power);
    if (d.stacks !== undefined)
        base.stacks = amount(f, d.stacks);
    if (base.stacks <= 0)
        return;
    const existing = r.state.active.find(v => v.bearer === base.bearer && v.item === base.item && v.ref === base.ref && v.source === base.source &&
        // Копящийся счёт у цели один: следующее применение поднимает его, а не заводит второй (PHB 49, 211).
        (v.cast === base.cast || def.stacks === Infinity && v.kind === "effect" && !v.focus && !base.focus && JSON.stringify(v.expiry) === JSON.stringify(base.expiry)));
    if (existing) {
        if (d.stacks !== undefined || def.stacks !== undefined)
            adjustHealth(r, existing, () => { existing.stacks += base.stacks; });
        return;
    }
    attach(f, { ...base, kind: "effect" });
}
/** Место внутри другого: точку и направление называют заново, дальность и след самого заклинания не считаются. */
function within(f, host, z) {
    const { r, by } = f, a = r.state.active.find((v) => v.kind === "zone" && v.ref === ref(host) && v.cast === f.cast);
    requireThat(a, "Нет такого места");
    const at = zoneCenter(r, a), point = r.point(by, z.name, at);
    requireThat(validPoint(point) && r.map.contains(a.area, at, point) && !a.gaps?.some(g => samePoint(g, point)), "Точка вне этого места", "range");
    const direction = z.shape.s === "line" || z.shape.s === "wall" ? r.point(by, z.name + ": направление", point) : undefined;
    requireThat(!direction || !samePoint(direction, point), "Нужно направление");
    return { ...f, aim: { point, direction } };
}
/** Есть ли у мест общая клетка. Идущее за кем-то считаем от него. */
const meets = (r, a, b) => {
    const [mine, other] = [a, b].map(z => placeCells({ ...z, at: zoneCenter(r, z) }));
    return mine.some(p => other.some(q => samePoint(p, q)));
};
export function place(outer, d, cells, burns) {
    const f = d.inZone ? within(outer, d.inZone, d.what) : outer, { r, by } = f, z = d.what;
    // При выборе между точкой и предметом только предмет ведёт область за собой.
    const around = f.aim.point && (f.part?.at?.a === "point" || f.part?.at?.a === "either") && d.around && same(d.around, roles.target) ? undefined : d.around;
    const center = around ? role(f, around) : z.follows && !f.aim.point ? role(f, z.follows) : by;
    const at = f.release && f.casting?.origin && !z.follows ? f.aim.point ?? f.casting.origin :
        // Точка самого действия уже потрачена (переход феи, TCE 114): место рядом называют отдельно.
        d.range !== undefined ? pointFor(f.part?.at?.a === "point" ? { ...f, aim: { ...f.aim, point: undefined } } : f, r.actor(around ? center : by).position, range(f, d.range)) :
            // Начало у точки, а не у существа: первый конец пары стоит там, куда указал сам приём.
            around && same(around, roles.origin) && f.before?.part?.at?.a === "point" && f.before.aim.point ? f.before.aim.point :
                around ? r.actor(center).position : f.aim.point ?? r.actor(center).position;
    const near = !cells && !around && f.aim.point ? r.map.crossing?.(origin(f), at)?.near : undefined;
    const zone = { ...bind(f, z, center, d.lasts, d), at, kind: "zone", ...(near && { near }), area: cells ? { s: "cells", size: cells.length, cells, height: z.shape.s === "wall" ? amount(f, z.shape.height ?? 5) : undefined } : area(f, z.shape), spare: [], ...(burns && { burns }) };
    if (zone.area.s === "wall" && !zone.area.cells && zone.area.ring === undefined && !zone.area.crossing && !zone.area.direction && zone.area.angle === undefined)
        zone.area.cells = wallFrom(at, zone.area.size, { ...at, x: at.x + 1 });
    if (z.side && !zone.area.side) {
        const sides = zone.area.ring ? [{ id: "inside", name: "Внутрь" }, { id: "outside", name: "Наружу" }]
            : [{ id: "left", name: "Слева" }, { id: "right", name: "Справа" }];
        zone.area.side = r.choose(by, z.name, sides)[0];
    }
    if (z.current === "chosen")
        zone.flow = Number(r.choose(by, z.name, compass.map((name, i) => ({ id: String(i), name })))[0]);
    if (z.follows && (around || !f.aim.point))
        zone.follows = role(f, z.follows);
    if (around && !zone.follows && !cells && (z.shape.s === "sphere" || z.shape.s === "cylinder") && r.has(center) && r.map.distance(at, r.actor(center).position) === 0)
        zone.body = wide(r, r.actor(center));
    const whole = r.state.active.find((a) => a.kind === "zone" && a.cast === zone.cast && !!r.book.of("zone", a.ref)?.perEffect);
    if (whole)
        zone.spare = [...whole.spare];
    else if (z.spare === "chosen")
        zone.spare = spare(f, r.actors().filter(a => !a.dead && !a.object && a.id !== by && canSee(r, by, a.id)).map(a => a.id), z.spare);
    else if (z.spare)
        zone.spare = r.actors().filter(a => testAll({ ...f, target: a.id }, z.spare)).map(a => a.id);
    if (z.hidden) {
        zone.hidden = true;
        // PHB 277. Кто видел появление замаскированного участка, узнаёт его.
        if (typeof z.hidden === "object" && "check" in z.hidden)
            zone.known = r.actors().filter(u => u.id === by || !u.dead && !u.object &&
                !banned(r, u.id, "see") && !banned(r, u.id, "senses") && r.map.sees(u.position, at, u.id)).map(u => u.id);
        if ("dc" in z.hidden && z.hidden.dc !== undefined)
            zone.dc = amount(f, z.hidden.dc);
        else
            zone.dc = amount(f, spellDc);
    }
    if (z.invisible || tuning(f, [f.entry, z], "also").flat().some(m => m.m === "unseen"))
        zone.unseen = true;
    if (z.visibleOnlyTo)
        zone.known = [role(f, z.visibleOnlyTo)];
    requireThat(!z.noOverlap || !r.state.active.some(a => a.kind === "zone" && a.ref === zone.ref && meets(r, a, zone)), "Здесь уже стоит такое же место", "blocked");
    if (z.body)
        zone.hp = amount(f, z.body.hp);
    if (attach(f, zone))
        fire(r, "overlaps", by, center, via(f, { active: zone, ref: zone.ref }));
}
/** PHB 229. Вернувшийся встаёт туда же, а если место заняли — на ближайшее свободное. */
export function comeBack(r, u) {
    if (planeOf(r, u.id) !== "material" || !crowded(r, u, u.position))
        return;
    for (let n = 1; n <= 20; n++)
        for (let y = -n; y <= n; y++)
            for (let x = -n; x <= n; x++) {
                const at = { ...u.position, x: u.position.x + x, y: u.position.y + y };
                if (Math.max(Math.abs(x), Math.abs(y)) === n && !crowded(r, u, at)) {
                    u.position = at;
                    return;
                }
            }
}
/** Призванное существо переживает оборванную концентрацию: выходит из-под
 * власти и живёт свой остаток срока (PHB 266, XGE 151, 161). */
function breaksLoose(r, a) {
    const step = a.focus && linkedStep(r, a), origin = r.book.action(a.origin);
    if (!step || !step.staysIf || !origin || !r.has(a.source) || !r.has(a.bearer))
        return false;
    const e = { key: "", at: "ending", actor: a.bearer, victim: a.bearer, active: a };
    const f = { ...frame(r, unitSource(r, r.actor(a.source), origin, a, a.source), undefined, 0, e), summoned: a.bearer };
    if (!r.probe(() => testAll(f, step.staysIf)))
        return false;
    delete a.focus;
    if (step.extra)
        a.expiry = span(f, step.extra);
    r.actor(a.bearer).side = "hostile:" + a.source;
    delete r.actor(a.bearer).controller;
    return true;
}
/** PHB 243, 287. Кто удержал заклинание весь срок, оставляет его след навсегда: магии в нём больше нет. */
function settle(r, a) {
    const focus = a.focus;
    a.expiry = [];
    a.origin = a.ref;
    delete a.focus;
    delete a.parent;
    delete a.path;
    if (focus && r.has(a.source) && r.actor(a.source).focus === focus && !r.state.active.some(v => v.focus === focus))
        delete r.actor(a.source).focus;
}
/** full — срок вышел сам, а не прерван. */
export function remove(r, a, full = false) {
    if (!r.alive(a.key) || r.guard.has(a.key))
        return;
    const stays = r.book.action(a.ref);
    if (full && !r.editing && stays && "permanentAtEnd" in stays && stays.permanentAtEnd)
        return settle(r, a);
    r.guard.add(a.key);
    try {
        const def = r.book.action(a.ref);
        const context = { active: a, ref: a.ref, via: def, slot: a.slot, cast: a.cast, ...(full && { n: 0 }) };
        if (a.kind === "being" && !r.editing && breaksLoose(r, a))
            return;
        if (!r.editing && r.has(a.bearer))
            fire(r, "ending", a.bearer, a.bearer, context);
        const shrunk = (a.kind === "form" || def?.kind === "effect" && resizes(def)) && r.has(a.bearer) ? r.actor(a.bearer) : undefined, was = shrunk && wide(r, shrunk);
        adjustHealth(r, a, () => { r.state.active = r.state.active.filter(b => b.key !== a.key); });
        if (r.has(a.bearer)) {
            const bearer = r.actor(a.bearer);
            if (bearer.tempSource === a.key) {
                bearer.temp = 0;
                delete bearer.tempSource;
            }
        }
        if (a.kind === "zone" && a.burns) {
            const whole = r.state.active.find((b) => b.kind === "zone" && b.key === a.burns);
            if (whole && a.area.cells)
                (whole.gaps ??= []).push(...a.area.cells);
        }
        if (a.kind === "form")
            restore(r, a);
        // Уменьшенный возвращает себе прежние клетки, а если их заняли, встаёт рядом.
        if (shrunk && !r.editing && r.has(a.bearer) && !spread(r, shrunk, was))
            comeBack(r, shrunk);
        if (!r.editing && r.has(a.bearer))
            fire(r, "ended", a.bearer, a.bearer, context);
        if (a.kind === "effect" && def?.kind === "effect" && def.mods.some(m => m.m === "away") && r.has(a.bearer))
            comeBack(r, r.actor(a.bearer));
        if (a.kind === "being") {
            const back = a.was && r.has(a.was) ? r.actor(a.was) : undefined;
            if (back && r.has(a.bearer))
                back.position = { ...r.actor(a.bearer).position };
            forgetActor(r, a.bearer);
            if (back?.plane === "aside")
                delete back.plane;
        }
        if (a.item && r.book.isProduct(a.ref)) {
            for (const u of r.actors())
                u.items = u.items.filter(i => i.id !== a.item);
            if (r.state.ground)
                r.state.ground = r.state.ground.filter(v => v.item.id !== a.item);
            if (a.item === a.bearer && r.has(a.item) && r.actor(a.item).object)
                forgetActor(r, a.item);
        }
        r.notices.push({ kind: "remove", actor: a.source, to: a.bearer, source: a.ref, name: def?.name });
        for (const linked of r.state.active.filter(v => v.parent === a.key))
            remove(r, linked, full);
        if (a.focus && r.has(a.source) && r.actor(a.source).focus === a.focus && !r.state.active.some(v => v.focus === a.focus))
            delete r.actor(a.source).focus;
    }
    finally {
        r.guard.delete(a.key);
    }
}
/** Ключ концентрации общий для всех целей, отдельного эффекта у источника может не быть. */
export function focusOf(state, id) {
    const key = state.actors[id]?.focus;
    return key ? state.active.find(a => a.focus === key && a.source === id) : undefined;
}
export function dropFocus(r, who) {
    const u = r.actor(who), key = u.focus;
    if (!key)
        return;
    delete u.focus;
    for (const a of [...r.state.active])
        if (a.focus === key)
            remove(r, a);
}
export function expireAction(r, cast) {
    for (const a of r.state.active.slice())
        if (a.expiry.some(e => e.action === cast))
            remove(r, a);
}
/** Сначала действие по истечении срока, затем снятие. Соседние
 * экземпляры на том же носителе отсчитывают своё время отдельно. */
function tick(r, rounds, now) {
    const due = [];
    for (const a of r.state.active)
        for (const t of a.expiry)
            if (now(t) && (t.rounds === undefined || (t.rounds -= rounds) <= 0))
                due.push([a, t]);
    for (const [a, t] of due) {
        if (!r.alive(a.key) || !r.has(a.source) || !r.has(a.bearer))
            continue;
        if (t.timer !== undefined) {
            a.expiry = a.expiry.filter(x => x !== t);
            fire(r, "time", a.bearer, a.bearer, { active: a, ref: a.ref, n: t.timer });
            if (r.alive(a.key))
                timers(r, a, t.timer);
        }
        else if (a.kind === "spell" && linkedStep(r, a)?.on?.at === "time") {
            fire(r, "time", a.bearer, a.bearer, { active: a, ref: a.ref });
        }
    }
    for (const [a, t] of due)
        if (t.timer === undefined)
            remove(r, a, t.rounds !== undefined);
}
export function expireEdge(r, edge, id) {
    tick(r, 1, t => t.edge === edge && t.owner === id && (t.fromTurn ?? 0) <= r.state.clock.turn);
}
export function elapse(r, rounds) {
    // Отрезок после ближайшего срока относится и к его новым последствиям.
    while (rounds > 0) {
        let step = rounds;
        for (const a of r.state.active)
            for (const t of a.expiry) {
                if (t.rounds !== undefined)
                    step = Math.min(step, Math.max(1, t.rounds));
                else if (t.edge)
                    step = 1;
            }
        for (const u of r.actors())
            if (u.stableUntil !== undefined)
                step = Math.min(step, Math.max(1, Math.ceil((u.stableUntil - r.state.clock.elapsed) / 6)));
        r.state.clock.elapsed += 6 * step;
        rounds -= step;
        tick(r, step, t => t.rounds !== undefined || !!t.edge);
        recover(r);
    }
}
export function onSignal(r, e) {
    for (const a of r.state.active.slice()) {
        if (r.guard.has(a.key) || !r.has(a.source) || !r.has(a.bearer))
            continue;
        const def = r.book.action(a.ref);
        const ends = def && "ends" in def ? def.ends : undefined;
        const step = linkedStep(r, a);
        if (def && a.kind === "spell" && step?.on && step.then && step.on.at === e.at &&
            (e.at !== "time" || e.active?.key === a.key)) {
            const pending = frame(r, unitSource(r, r.actor(a.bearer), def, a), undefined, 0, e);
            if (triggers(pending, step.on, e)) {
                if (!step.on.repeats)
                    remove(r, a);
                if (bound({ on: step.on, then: step.then }) && a.parent)
                    pending.live = r.state.active.find(p => p.key === a.parent);
                const { then } = step;
                // На границе хода отложенное договаривает само за себя: название у него то же, что у наложения.
                if (e.at === "turnStart" || e.at === "turnEnd")
                    r.trait(() => {
                        r.notices.push({ kind: "use", actor: pending.by, name: def.name, source: ref(def), ...(a.hidden && { gm: true }) });
                        execute(pending, then);
                    });
                else
                    execute(pending, then);
            }
        }
        const extra = step?.ends;
        if (!ends?.some(h => h.at === e.at) && !extra?.some(h => h.at === e.at))
            continue;
        const u = r.actor(a.bearer);
        const origin = def ?? r.book.action(a.origin);
        const f = origin ? frame(r, unitSource(r, u, origin, a), undefined, 0, e) : undefined;
        if (f && [...ends ?? [], ...extra ?? []].some(h => triggers(f, h, e)))
            remove(r, a);
    }
}
/** Ветер накрыл газ или туман. Каждое место узнаёт о нём один раз, а о более сильном — снова. */
function blow(r) {
    const winds = r.state.active.flatMap(a => {
        const z = a.kind === "zone" && r.book.of("zone", a.ref);
        return a.kind === "zone" && z && z.wind !== undefined ? [{ a, mph: amount(seed(r, a.source), z.wind) }] : [];
    });
    if (!winds.length)
        return;
    for (const a of r.state.active.slice()) {
        const z = a.kind === "zone" && r.alive(a.key) && r.book.of("zone", a.ref);
        if (a.kind !== "zone" || !z || ![...z.ends, ...z.parts.flatMap(p => p.on ?? [])].some(h => h.at === "wind"))
            continue;
        const mph = Math.max(0, ...winds.filter(w => r.alive(w.a.key) && (w.mph > (a.wind ?? 0)) && meets(r, w.a, a)).map(w => w.mph));
        if (!mph)
            continue;
        a.wind = mph;
        fire(r, "wind", a.bearer, a.bearer, { active: a, ref: a.ref, n: mph });
    }
}
export function sustain(r) {
    for (const a of r.state.active.slice()) {
        if (r.guard.has(a.key))
            continue;
        // Цена useUp и передача через инвентарь могли изменить владельца
        // после того, как была выдана карточка предмета.
        if (a.item && r.book.isProduct(a.ref) && a.item !== a.bearer) {
            const holder = r.actors().find(u => u.items.some(i => i.id === a.item && i.count > 0));
            if (holder)
                a.bearer = holder.id;
            else if (!r.state.ground?.some(v => v.item.id === a.item)) {
                remove(r, a);
                continue;
            }
        }
        if (r.has(a.bearer) && a.expiry.some(t => t.site && !remainsInside(r, t.site, a.bearer))) {
            remove(r, a);
            continue;
        }
        const def = r.book.action(a.ref);
        if (!def || !r.has(a.source) || !r.has(a.bearer))
            continue;
        // В составном захвате запрет на движение и урон висят на общей записи.
        // Проверяем и условие вложенного «Схвачен» при недееспособности источника.
        if (def.kind === "effect" && alongside(def).some(v => same(v, conditions.grappled)) &&
            (r.actor(a.bearer).dead || r.actor(a.source).dead || a.source !== a.bearer && banned(r, a.source, "action"))) {
            remove(r, a);
            continue;
        }
        if (a.kind === "zone" && def.kind === "zone" && def.maxRange !== undefined) {
            const reach = amount(frame(r, unitSource(r, r.actor(a.bearer), def, a), undefined, 0), def.maxRange);
            if (r.map.distance(r.actor(a.source).position, zoneCenter(r, a)) > reach) {
                remove(r, a);
                continue;
            }
        }
        if (a.kind === "zone" && def.kind === "zone" && a.follows && def.maxTravel !== undefined &&
            r.map.distance(a.at, zoneCenter(r, a)) > def.maxTravel) {
            remove(r, a);
            continue;
        }
        if (a.focus && r.actor(a.source).focus !== a.focus) {
            remove(r, a);
            continue;
        }
        if (!("needs" in def && def.needs?.length) && !a.expiry.some(x => x.condition !== undefined))
            continue;
        const f = frame(r, unitSource(r, r.actor(a.bearer), def, a), undefined, 0);
        if ("needs" in def && !testAll(f, def.needs)) {
            remove(r, a);
            continue;
        }
        const lasts = linkedStep(r, a)?.lasts;
        if (lasts) {
            const options = [];
            span(f, lasts, options);
            if (a.expiry.some(x => x.condition !== undefined && !testAll(f, options[x.condition])))
                remove(r, a);
        }
    }
    blow(r);
    for (const u of r.actors())
        if (!u.unknown && !u.dead && !u.object) {
            const tired = exhaustionOf(r.state, u.id);
            if (!tired)
                continue;
            if (tired === 6) {
                die(seed(r, u.id));
                continue;
            }
            u.hp = Math.min(u.hp, numeric(r, stats.maxHp, u.id));
        }
}
/** Условие снятия смотрит на снимаемое: чьё оно, волшебное ли, а у места — где его ближний край. */
function endsUnder(f, a, list) {
    const { r } = f, g = { ...f, spell: undefined, casting: undefined, signal: signal(r, "targeted", a.source, f.target, { cause: a.source, active: a }) };
    if (a.kind !== "zone")
        return testAll(g, list);
    const from = r.actor(f.by).position, near = placeCells(a).sort((p, q) => r.map.distance(from, p) - r.map.distance(from, q))[0];
    if (!near)
        return false;
    const before = r.marker, id = "@place";
    r.marker = actor(id, { position: near, object: true, noHp: true });
    try {
        return testAll({ ...g, target: id }, list);
    }
    finally {
        r.marker = before;
    }
}
/** PHB 79, 84. Одно из нескольких состояний выбирает применивший
 * умение. Секреты чужих источников остаются у ГМа. */
function pickOf(f, list, count) {
    const { r } = f;
    const options = list.map((a, i) => {
        const def = r.book.action(a.ref);
        const state = def?.kind === "effect" && alongside(def).find(v => Object.values(conditions).some(c => same(c, v)));
        const open = state || a.source === f.by || a.kind === "zone" && !(def?.kind === "zone" && (a.unseen || def.visibleOnlyTo));
        return { id: String(i), name: (state && state.name || def?.name || "Эффект"), public: !a.hidden && open };
    });
    const gm = options.some(o => !o.public);
    const names = options.map(({ id, name }) => ({ id, name: options.filter(other => other.name === name).length > 1 ? name + " · " + (Number(id) + 1) : name }));
    return r.choose(gm ? "gm" : f.by, f.part?.name ?? "Снять", names, { min: count, max: count }).map(Number);
}
export function finish(f, d) {
    const { r, target } = f, who = d.source && role(f, d.source);
    if (d.what === "concentration") {
        dropFocus(r, target);
        return;
    }
    if (d.what === "exhaustion") {
        const u = r.actor(target), n = amount(f, d.count ?? 1), own = Math.min(n, u.exhaustion ?? 0);
        if (own)
            u.exhaustion = u.exhaustion - own;
        let rest = n - own;
        for (const a of [...r.state.active])
            if (rest > 0 && a.bearer === target && isExhaustion(a)) {
                const taken = Math.min(rest, a.stacks);
                rest -= taken;
                if ((a.stacks -= taken) <= 0)
                    remove(r, a);
            }
        return;
    }
    const found = r.state.active.filter(a => {
        if (who && a.source !== who || !d.check && d.maxLevel !== undefined && a.slot > amount(f, d.maxLevel))
            return false;
        const what = d.what, def = r.book.action(a.ref);
        if (typeof what !== "string" && what.includes("this") && f.live?.key === a.key)
            return true;
        if (what === "spells" && def?.kind === "zone" && def.perEffect && r.state.active.some(b => b.kind === "zone" && b.parent === a.key))
            return false;
        const spot = f.aim.point ?? (r.marker?.id === target ? r.marker.position : undefined);
        const pointed = a.kind === "zone" && spot && r.map.contains(a.area, zoneCenter(r, a), spot);
        // За указанной точкой стоит место, не все заклинания его создателя.
        const ground = a.kind === "zone" && (what === "magicDark" || what === "magicLight") && !!d.if;
        if (what === "spells" && f.aim.point ? !pointed : a.bearer !== target && !pointed && !ground)
            return false;
        if (d.if && !endsUnder(f, a, d.if))
            return false;
        // MM 13. Такую болезнь снимает только заклинание не ниже указанного круга.
        if (def?.kind === "effect" && def.minCureLevel !== undefined && (f.spell ? f.slot : 0) < def.minCureLevel)
            return false;
        if (typeof what !== "string")
            return what.some(w => w !== "this" && (ref(w) === a.ref || ref(w) === a.origin ||
                w.kind === "effect" && def?.kind === "effect" && alongside(def).some(v => same(v, w))));
        switch (what) {
            case "spells": return a.origin.startsWith("spell:") && !(def && "noDispel" in def && def.noDispel);
            case "form": return a.kind === "form";
            case "poison":
            case "curse":
            case "disease":
            case "possession": return def?.kind === "effect" && def.nature === what;
            case "magicEffect": return !!a.focus || a.origin.startsWith("spell:") || def?.kind === "effect" && def.nature === "magic";
            case "magicDark":
            case "magicLight": return def?.kind === "zone" && def.mods.some(m => m.m === (what === "magicDark" ? "dark" : "light"));
            case "madeOfForce": return def?.kind === "zone" && def.madeOfForce;
            case "fog": return def?.kind === "zone" && def.fog;
            case "afflictions": return def?.kind === "effect" && (def.nature === "poison" || def.nature === "disease" ||
                alongside(def).some(v => same(v, conditions.poisoned)));
            case "restraints": return def?.kind === "effect" && def.mods.some(m => m.m === "ban" && m.what.includes("move"));
            case "scoreLoss":
            case "maxHpLoss": return def?.kind === "effect" && lowers(def, what === "scoreLoss" ? "score" : "max-hp");
            case "exhaustion":
            case "concentration": return false;
            default: return never(what);
        }
    });
    // PHB 234. В точке рассеивают один магический эффект, а не всё, что её накрыло.
    const one = (a) => { const p = a.parent && r.alive(a.parent), z = p && r.book.of("zone", p.ref); return z && z.perEffect ? a.key : a.cast || a.key; };
    const effects = [...new Set(found.map(one))];
    const list = d.what === "spells" && f.aim.point && effects.length > 1
        ? found.filter(a => one(a) === effects[pickOf(f, effects.map(k => found.find(a => one(a) === k)), 1)[0]]) : found;
    const verdicts = new Map();
    let dispelled = false;
    const count = d.count === undefined ? list.length : Math.min(list.length, amount(f, d.count));
    let chosen = list;
    if (count < list.length) {
        chosen = pickOf(f, list, count).map(i => list[i]);
    }
    for (const a of chosen) {
        if (!r.alive(a.key))
            continue;
        if (d.check && d.maxLevel !== undefined && a.slot > amount(f, d.maxLevel)) {
            // PHB 273. По одной проверке на наложение старшего круга.
            const cast = a.cast || a.key;
            if (!verdicts.has(cast)) {
                const against = signal(r, "targeted", f.by, target, { slot: a.slot, active: a });
                verdicts.set(cast, check({ ...f, signal: against }, d.check).pass);
            }
            if (!verdicts.get(cast))
                continue;
        }
        remove(r, a);
        dispelled = true;
    }
    if (d.what === "spells" && dispelled && r.has(f.by))
        fire(r, "undone", f.by, f.by, via(f));
    if (d.what === "spells")
        r.notices.push({ kind: "tell", actor: f.by, to: target, gm: true, dispelled });
}
// Удаление фигуры и конец призыва идёт тем же путём. Страх, захват и
// очарование привязаны к существу, отравление доживает свой срок (PHB 290–292).
function tiedToSource(r, a) {
    if (a.focus || a.kind !== "effect")
        return true;
    const def = r.book.of("effect", a.ref);
    return !!def && alongside(def).some(e => same(e, conditions.charmed) || same(e, conditions.frightened) ||
        same(e, conditions.grappled) || e.mods.some(m => m.m === "ban" && same(m.to, roles.source)));
}
// Постоянный знак не требует присутствия автора. От автора остаются только
// числа и сторона. Снимок не участвует в инициативе и выборе целей.
function preserveSites(r, id) {
    const u = r.actor(id);
    if (u.detached)
        return;
    let ghost;
    for (const a of r.state.active) {
        if (a.kind !== "zone" || a.source !== id || a.expiry.length || a.focus || a.follows === id ||
            !r.book.of("zone", a.ref)?.parts.some(p => p.on && [p.on].flat().some(h => h.at === "triggered")))
            continue;
        if (!ghost) {
            const key = r.serial("author/" + id);
            ghost = r.map.actorId?.(key) ?? key;
            requireThat(ghost && !r.has(ghost) && !(ghost in Object.prototype), "Номер занят");
            r.state.actors[ghost] = clone(actor(ghost, { name: u.name, detached: true, object: true, noHp: true, position: { ...u.position },
                side: u.side, casting: u.casting, spellDc: u.spellDc, spellAttack: u.spellAttack, scores: { ...u.scores }, prof: u.prof, level: u.level }));
        }
        a.provenance ??= id;
        a.source = ghost;
        if (a.bearer === id)
            a.bearer = ghost;
    }
}
export function forgetActor(r, id) {
    const c = r.state.clock;
    if (r.has(id)) {
        dropFocus(r, id);
        preserveSites(r, id);
    }
    // Конец связи может повесить новое состояние, например при исчезновении верхового животного.
    for (;;) {
        const a = r.state.active.find(v => !r.guard.has(v.key) &&
            (v.bearer === id || v.source === id || v.kind === "zone" && v.follows === id));
        if (!a)
            break;
        if (a.bearer === id || a.source !== id || tiedToSource(r, a))
            remove(r, a);
        else {
            a.provenance ??= id;
            a.source = a.bearer;
        }
    }
    // Срок в раундах продолжаем отсчитывать на ходе носителя.
    for (const a of r.state.active)
        for (const when of a.expiry)
            if (when.owner === id)
                when.owner = a.bearer;
    if (c.current === id)
        c.current = c.order[(c.order.indexOf(id) + 1) % c.order.length] ?? "";
    c.order = c.order.filter(w => w !== id);
    if (c.current === id)
        c.current = "";
    if (c.extra)
        c.extra = c.extra.filter(w => w !== id);
    if (c.resume === id)
        delete c.resume;
    c.marks = c.marks.filter(m => m.by !== id && m.to !== id);
    delete r.state.actors[id];
}
/** Окончательное удаление. Временно ушедшие герои остаются носителями до истечения срока. */
export function detachSource(state, id, book = library(), actorId) {
    const r = new Run({ state, book, map: { ...openField, actorId } });
    r.editing = true;
    forgetActor(r, id);
    return r.state;
}
