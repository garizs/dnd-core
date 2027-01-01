import { answerSigns } from "./signs.js";
import { worthAsking } from "./sense.js";
import { action, acts, roles, always, auto, bonus, reaction, stats } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { testAll } from "./conditions.js";
import { canHearEvent, frame, role, unitSource } from "./frame.js";
import { amount } from "./numbers.js";
import { displayCosts, isTime, partKey, prices } from "./price.js";
import { mods, sources } from "./sources.js";
import { canChoose, hasTarget } from "./targets.js";
import { canFollow } from "./again.js";
import { activate, allows, givenSpell } from "./use.js";
import { onReady } from "./ready.js";
import { value } from "./value.js";
import { bind, onSignal } from "./life.js";
import { Run } from "./runtime.js";
import { canReroll } from "./reroll.js";
import { beforeCast, preparations } from "./metamagic.js";
export function signal(r, at, actor, victim = actor, more = {}) {
    return { ...more, key: r.event(), at, actor, victim };
}
export function via(f, more = {}) {
    // У отдельного удара сохраняется источник. Техника может требовать
    // именно действие Атака либо именно серию, в которую он входит.
    const through = f.before?.entry ? ref(f.before.entry) :
        !f.before && f.part?.cost?.some(c => c.c === "attack" && !c.of) ? ref(acts.attack) : undefined;
    return { through, ref: f.entry ? ref(f.entry) : f.live?.origin, via: f.entry && "act" in f.entry ? f.entry.act : undefined, active: f.live,
        casting: f.casting, cast: f.cast, magic: !!(f.spell || f.live?.origin.startsWith("spell:")), slot: f.slot, how: f.part?.how,
        check: f.roll, blow: f.blow, prior: f.signal, aimed: f.count ?? f.chosen?.length, ...more };
}
export function triggers(f, hook, e) {
    if (!canHearEvent(f, hook, e))
        return false;
    if (e.at === "cast" && f.by !== e.actor && e.casting) {
        const { spell, tweaks } = e.casting;
        if (!spell.components.some(part => !tweaks.some(t => part === "v" ? t.silent : part === "s" ? t.still : t.noMaterials)))
            return false;
    }
    if (e.at === "triggered" && e.active && f.live?.key !== e.active.key)
        return false;
    if (e.at === "time" && (e.active?.key !== f.live?.key || e.n !== undefined && e.n !== f.index))
        return false;
    if (e.at === "entered" && e.repeatEntry && !hook.repeats)
        return false;
    if (e.spared && !hook.if?.some(c => c.if === "did"))
        return false;
    if (hook.disturbance && hook.feet !== undefined && e.distance !== amount(f, hook.feet))
        return false;
    if (e.at === "wind" && (e.active?.key !== f.live?.key || (e.n ?? 0) < amount(f, hook.feet)))
        return false;
    if (f.live && !hook.what && (e.at === "applied" || e.at === "ending" || e.at === "ended") && e.active?.key !== f.live.key)
        return false;
    if (f.live?.kind === "zone" && (e.at === "entered" || e.at === "left" || e.at === "contact") && f.live.key !== e.active?.key)
        return false;
    if (hook.feet !== undefined && e.distance !== undefined && e.after !== undefined) {
        const d = amount(f, hook.feet);
        if ((e.distance <= d) === (e.after <= d))
            return false;
    }
    const ok = testAll(f, hook.if);
    if (ok)
        f.r.observe("event", hook, f.by);
    return ok;
}
export const continuation = (p) => p.on && [p.on].flat().some(h => h.at === "used") &&
    (isTime(p.how, action) || isTime(p.how, bonus) || p.cost?.some(c => c.c === "attack"));
function nearHere(c) {
    return c.if === "nearZone" || c.if === "crosses" ? c.zone === "this" : (c.if === "any" || c.if === "all") && c.of.some(nearHere);
}
function listening(r, e) {
    const list = [], units = r.actors(), start = Math.max(0, units.findIndex(a => a.id === r.state.clock.current));
    for (const u of [...units.slice(start), ...units.slice(0, start)]) {
        let active = sources(r, u, e, true);
        // Названный знак читают и издали. В одной клетке могут лежать одинаковые знаки.
        if ((e.at === "triggered" || e.at === "entered" || e.at === "contact") && u.id === e.actor && e.active &&
            !active.some(s => s.live?.key === e.active.key) && r.has(e.active.source)) {
            const def = r.book.action(e.active.ref);
            if (def)
                active = [...active, unitSource(r, u, def, e.active)];
        }
        if ((e.at === "ended" || (e.at === "wind" || e.at === "shifted") && !active.some(s => s.live?.key === e.active?.key) || e.at === "time" && e.active?.kind === "zone" && !active.some(s => s.live?.key === e.active?.key))
            && e.active && u.id === e.active.bearer && r.has(e.active.source)) {
            const def = r.book.action(e.active.ref);
            if (def)
                active = [...active, unitSource(r, u, def, e.active)];
        }
        // События у границы области слышны и снаружи. Подключаем только
        // части с собственным условием расстояния, сохраняя исходный индекс.
        if (u.id === e.actor)
            for (const a of r.state.active) {
                if (a.kind !== "zone" || !r.has(a.source) || active.some(s => s.live?.key === a.key))
                    continue;
                const z = r.book.of("zone", a.ref);
                if (!z)
                    continue;
                const parts = z.parts.slice();
                let found = false;
                parts.forEach((p, i) => {
                    if (p.on && [p.on].flat().some(h => h.at === e.at && (p.needs?.some(nearHere) || h.if?.some(nearHere) ||
                        a.source === u.id && same(h.by, roles.source))))
                        found = true;
                    else
                        delete parts[i];
                });
                if (found)
                    active = [...active, { ...unitSource(r, u, z, a), parts }];
            }
        for (const s of active)
            s.parts.forEach((outer, i) => {
                if (isTime(outer.how, always) || (!outer.on && (s.entry || !isTime(outer.how, reaction))))
                    return;
                if (outer.on && ![outer.on].flat().some(h => h.at === e.at))
                    return;
                const f = givenSpell(frame(r, s, outer, i, e)), part = f.part;
                if (!part.on)
                    return;
                // Кого мастер ещё не показал, тот сам себя аурой не выдаёт. Ответы за него мастер решает сам.
                if (s.entry && r.map.offstage?.(u.id) && e.actor !== u.id && e.victim !== u.id && isTime(part.how, auto))
                    return;
                if (part.metamagic && e.casting?.noMetamagic)
                    return;
                // При объявлении этот способ уже был среди вариантов самой карты.
                if (e.at === "cast" && e.casting?.menu && e.actor === f.by && beforeCast(part))
                    return;
                const hooks = [part.on].flat();
                if (!hooks.some(h => h.at === e.at))
                    return;
                // После действия доступен следующий ход игрока, вопросы о нём не прерывают удар.
                if (e.at === "used" && continuation(part))
                    return;
                const key = e.key + ":" + partKey(f);
                if (!r.guard.has(partKey(f)) && !r.seen.has(key) && r.probe(() => hooks.some(h => triggers(f, h, e))))
                    list.push({ f, key, required: isTime(part.how, auto) });
            });
    }
    return list.sort((a, b) => Number(b.required) - Number(a.required));
}
export function fits(f) {
    const { r, part } = f;
    if (!part || !r.has(f.by))
        return [];
    if (f.live && !r.alive(f.live.key) && !(f.signal?.at === "ended" && f.signal.active?.key === f.live.key)) {
        // Свойство на вещи в старом листе хранится на экземпляре, без второго
        // постоянного наложения. Снова проверяем наличие после каждого ответа.
        if (!f.live.item || !r.has(f.bearer) || !sources(r, r.actor(f.bearer), f.signal, true)
            .some(s => s.live?.key === f.live?.key && s.parts.includes(part)))
            return [];
    }
    return r.probe(() => {
        if (!testAll(f, part.needs) || !allows(f))
            return [];
        // Порядок мастер выставил без броска: добавлять кость не к чему.
        if (f.signal && !f.signal.check?.die && f.signal.at === "initiative" && part.do?.some(d => d.do === "roll"))
            return [];
        if (part.choose?.some(c => !canChoose(f, c)))
            return [];
        if (part.do?.some(d => d.do === "harm" && d.reroll && !canReroll(f, d)))
            return [];
        return prices(f).filter(p => {
            const paid = { ...f, slot: p.slot, spent: p.spent, die: p.die };
            return hasTarget(paid) && canFollow(paid);
        });
    });
}
function replies(f) {
    const spell = f.spell;
    const entries = spell && !f.grant && f.r.actor(f.by).magic?.[ref(spell)];
    if (!spell || !entries || !entries.length)
        return fits(f).map(plan => ({ f, plan }));
    return entries.filter(m => m.prepared !== false).flatMap(magic => {
        const branch = { ...f, casting: { spell, slot: magic.fixedSlot ?? spell.level, by: f.by, tweaks: [], spare: [], magic } };
        return preparations(branch).flatMap(option => fits(option).map(plan => ({ f: option, plan })));
    });
}
/** Для того, кто защищается, показываем КД с уже известным прямым
 * наложением. Вынесенные вперёд ответы, новые выборы и броски тут недопустимы. */
function armorAfter({ f, plan }, current) {
    const d = f.part?.do?.find(s => s.do === "apply" && s.to && role(f, s.to) === f.by);
    if (d?.do !== "apply" || d.what.kind !== "effect" || !d.what.mods.some(m => m.m === "acBase" ||
        m.m === "num" && m.what.id === stats.ac.id))
        return;
    const world = { ...f.r, state: { ...f.r.state, active: [...f.r.state.active] } };
    const r = new Run(world, {}, true);
    const effect = bind({ ...f, r, slot: plan.slot }, d.what, f.by);
    r.state.active.push({ ...effect, kind: "effect" });
    const next = value(r, stats.ac, f.by, f.signal, { fixedOnly: true }).value;
    return next !== null && next !== current ? next : undefined;
}
const regularStrike = (f) => f.signal?.at === "leavesReach" && f.entry && "act" in f.entry && same(f.entry.act, acts.opportunity);
/** Все, кого покидают на одном шаге, дают решение одновременно. Разрешаем
 * их последовательно уже после сбора ответов, заново проверяя цену и цель. */
export function askGuards(r, exits) {
    r.batch(exits.filter(e => e.intercept && !e.automatic).map(e => e.victim), id => {
        const e = exits.find(s => s.victim === id);
        const f = listening(r, e).find(l => regularStrike(l.f))?.f;
        const plans = f && replies(f);
        if (!plans?.length) {
            e.intercept.decided = false;
            return;
        }
        const [choice] = r.choose(id, e.intercept.weapon, [{ id: "strike", name: "Ударить", costs: displayCosts(plans[0].plan) }], { kind: "reaction", min: 0, attacker: e.actor, source: f?.entry && ref(f.entry) });
        e.intercept.decided = !!choice;
        if (choice)
            e.automatic = true;
    });
}
/** Легендарное действие в конце чужого хода одно (MM 11): все, на которые хватает очков, стоят в одном вопросе. */
const legendary = (f) => !!f.part.cost?.some(c => c.c === "legendary");
function offer(f, plans, title) {
    const e = f.signal, roll = e?.check;
    if (regularStrike(f) && e?.intercept)
        return e.automatic ? plans[0] : undefined;
    if (f.r.secret && f.r.secret !== f.by && !(f.r.secret === "gm" && f.r.actor(f.by).npc))
        return;
    const strike = e && e.at === "hit" && e.victim === f.by && roll?.kind === "attack" && roll.ac !== undefined &&
        { armor: roll.ac, ...(roll.crit ? { critical: true } : { total: roll.total }) };
    const label = title ?? f.entry?.name ?? (f.live && f.r.book.action(f.live.origin)?.name) ?? f.part.name;
    const options = plans.map((item, i) => {
        const armor = strike ? armorAfter(item, strike.armor) : undefined;
        const stored = f.part.do?.some(d => d.do === "roll" && d.setDie && typeof d.setDie === "object" &&
            "n" in d.setDie && d.setDie.n === "of" && d.setDie.what === "power");
        const face = stored ? f.power ?? f.live?.power : undefined;
        const name = title ? item.f.entry?.name ?? item.f.part.name : item.f.change?.part?.name ?? (face === undefined ? f.part.name : f.part.name + " · " + face);
        const signs = answerSigns({ ...item.f, slot: item.plan.slot ?? item.f.slot, spent: item.plan.spent, die: item.plan.die });
        return { id: String(i), name, costs: displayCosts(item.plan), ...(signs.length && { signs }), ...(armor !== undefined && { armor }) };
    });
    // Чей конец хода, надо сказать прямо: мастер мог отдать ход не по очереди, и команда стола уже о другом.
    const ended = e?.at === "turnEnd" && e.actor !== f.by;
    const [selected] = f.r.choose(f.by, label, options, { kind: "reaction", min: 0,
        source: !title && f.entry && ref(f.entry) || f.live?.origin, ...(strike && { strike }), ...((strike || ended) && { attacker: e.actor }) });
    return selected === undefined ? undefined : plans[Number(selected)];
}
function spellWard(r, e) {
    return e.at === "targeted" && !!e.casting && mods(r, e.victim, "immune", e).some(x => x.mod.to === "spell");
}
/** Если до проверки неизбежно меняется цель, срабатывает иммунитет или
 * будет отдельный ответ, число над первой целью вводило бы в заблуждение. */
export function uncertainTarget(f) {
    if (!f.spell)
        return false;
    const r = f.r, e = signal(r, "targeted", f.by, f.target, via(f));
    if (spellWard(r, e))
        return true;
    const changes = (list) => !!list?.some(d => d.do === "stop" || d.do === "table" && d.rows.some(row => changes(row.do)) ||
        d.do === "when" && (changes(d.then) || changes(d.otherwise)));
    return listening(r, e).some(({ f: reply, required }) => required && changes(reply.part?.do) && replies(reply).length);
}
/** Что изменит этот бросок без вопросов: «Помощь» удару, стена ветра на пути стрелы. Прицел говорит о преимуществе и помехе заранее. */
export function foreseen(r, e) {
    return listening(r, e).flatMap(({ f, required }) => {
        const bends = required ? (f.part.do ?? []).flatMap(d => d.do === "roll" && (d.mode === "advantage" || d.mode === "disadvantage") ? [d.mode] : []) : [];
        const from = (f.live && r.book.action(f.live.origin)?.name) ?? f.entry?.name ?? f.part.name;
        return bends.length && replies(f).length ? bends.map(mode => ({ mode, from })) : [];
    });
}
export function emit(r, e) {
    if (spellWard(r, e)) {
        e.stopped = true;
        return e;
    }
    const waiting = listening(r, e);
    for (const { f, key, required } of waiting) {
        if (e.stopped || e.casting?.stopped || !r.has(e.actor) || !r.has(e.victim) ||
            (e.at === "hit" && !e.check?.pass) || (e.at === "miss" && e.check?.pass) ||
            (e.at === "saveFailed" && e.check?.pass) || (e.at === "saveMade" && !e.check?.pass))
            break;
        if (r.seen.has(key) || !r.has(f.owner) || !r.has(f.bearer) || !required && r.closing)
            continue;
        r.seen.add(key);
        // PHB 285. Когда одну и ту же кость можно добавить по обе стороны
        // броска, оставляем игроку последнее окно до объявления исхода.
        if (!required && e.check && (e.at === "check" || e.at === "save" || e.at === "attack")) {
            const later = { ...e, at: e.at === "check" ? "checkRolled" :
                    e.at === "save" ? "saveRolled" : "attackRolled" };
            if (r.probe(() => [f.part.on].flat().some(h => triggers(f, h, later))))
                continue;
        }
        const rivals = !required && legendary(f) ? waiting.filter(x => x.f !== f && x.f.bearer === f.bearer && legendary(x.f) && !r.seen.has(x.key)) : [];
        for (const x of rivals)
            r.seen.add(x.key);
        const plans = [f, ...rivals.map(x => x.f)].filter(one => required || worthAsking(one)).flatMap(replies);
        if (!plans.length || !r.probe(() => [f.part.on].flat().some(h => triggers(f, h, e))))
            continue;
        const hidden = !!f.live?.hidden;
        const chosen = required ? plans[0] : r.visibility(hidden, () => offer(f, plans, legendary(f) ? "Легендарное действие" : undefined));
        if (chosen && [f.part.on].flat().some(h => triggers(f, h, e))) {
            // Последствие не вызывает собственный ответ, соседние цели и другие экземпляры по-прежнему срабатывают.
            const active = partKey(chosen.f);
            r.guard.add(active);
            const apply = () => r.visibility(hidden, () => activate(chosen.f, chosen.plan));
            try {
                if (e.at === "leavesReach")
                    r.episode("chase", f.by, apply);
                else if (required && f.live?.kind === "zone" && (e.at === "entered" || e.at === "moved" || e.at === "turnStart" || e.at === "turnEnd")) {
                    const site = f.live, open = !r.actor(e.actor).npc;
                    r.episode("place", e.actor, apply);
                    // Как и нарисованная ловушка: задев героя, скрытое место себя выдало.
                    if (open && (site.hidden ?? r.book.of("zone", site.ref)?.hidden))
                        site.hidden = false;
                }
                else if (e.at === "turnStart" || e.at === "turnEnd")
                    r.trait(apply);
                else
                    apply();
            }
            finally {
                r.guard.delete(active);
            }
        }
    }
    onSignal(r, e);
    if (!e.stopped && !r.closing)
        onReady(r, e);
    return e;
}
export const fire = (r, at, actor, victim = actor, more = {}) => emit(r, signal(r, at, actor, victim, more));
