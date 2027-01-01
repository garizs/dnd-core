import { conditions } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { alongside } from "./frame.js";
import { actor } from "./world.js";
/** Снимок лишь для расчёта. В сеть уходит результат cards или forecast, никогда сам мир. */
export function openWorld(world, own, visible = Object.keys(world.state.actors)) {
    const mine = new Set(own), shown = new Set([...own, ...visible]);
    const { actors, active, clock } = world.state;
    const seen = (id) => shown.has(id) && !actors[id]?.detached;
    // На своём герое открыто само состояние. Метка подходит для
    // проверки доступности без источника, причины, силы и срока.
    const publicActive = active.filter(a => !a.hidden && mine.has(a.source) && seen(a.bearer));
    const statuses = new Set(publicActive.map(a => a.bearer + "/" + a.ref));
    const visibleConditions = new Set(Object.values(conditions).map(ref));
    for (const a of active) {
        if (a.hidden || mine.has(a.source) || !mine.has(a.bearer))
            continue;
        const effect = world.book.of("effect", a.ref);
        if (!effect)
            continue;
        for (const part of alongside(effect)) {
            const id = ref(part), identity = a.bearer + "/" + id;
            if (!visibleConditions.has(id) || statuses.has(identity))
                continue;
            statuses.add(identity);
            const key = "status/" + identity;
            publicActive.push({ kind: "effect", ref: id, origin: id, key, cast: key, source: a.bearer, bearer: a.bearer,
                expiry: [], slot: 0, stacks: 1, created: 0, choices: {} });
        }
    }
    return {
        map: world.map, book: world.book, sites: world.sites?.filter(s => !s.hidden), state: {
            actors: Object.fromEntries(Object.values(actors).filter(a => seen(a.id)).map(a => {
                if (mine.has(a.id))
                    return [a.id, a];
                const { id, position, side, size, name, object, npc, dead, diedAt } = a;
                return [id, actor(id, { position, side, size, name, object, npc, dead, diedAt, unknown: true, secretType: true,
                        ...(!a.noHp && { looks: a.hp > 0 ? "up" : a.stable ? "stable" : "down" }),
                        scores: {}, speed: {}, level: 0, hp: 0, maxHp: 0, type: "" })];
            })),
            active: publicActive,
            clock: { ...clock, order: clock.order.filter(seen), current: seen(clock.current) ? clock.current : "",
                marks: clock.marks.filter(m => mine.has(m.by) && (!m.to || seen(m.to))),
                resume: clock.resume && seen(clock.resume) ? clock.resume : undefined, extra: clock.extra?.filter(seen) },
        }
    };
}
/** Белый список для зрителей. Враг не выдаёт название наложения, даже когда цель принадлежит игроку. */
export function redact(notices, own, visible) {
    const mine = new Set(own), shown = new Set([...own, ...visible]);
    const out = [];
    for (const n of notices) {
        if (n.kind === "reveal" || n.gm || !shown.has(n.actor) || (n.to && !shown.has(n.to)))
            continue;
        if (mine.has(n.actor)) {
            if ((n.kind === "damage" || n.kind === "heal") && n.to && !mine.has(n.to)) {
                const { kind, actor, to, damageType } = n;
                out.push({ kind, actor, to, ...(n.stable !== undefined && { stable: n.stable, ...(n.name && { name: n.name }) }), ...(damageType && { damageType }), ...(n.spared && { spared: true }) });
            }
            else {
                const { applied, absorbed, why, site, dc, dispelled, ...visible } = n;
                out.push(visible);
            }
            continue;
        }
        const { kind, actor, to, pass, crit } = n;
        switch (kind) {
            case "roll":
            case "cost":
            case "tell":
            case "apply":
            case "remove": break;
            case "use":
            case "move":
            case "fall":
            case "death":
            case "turn":
            case "summon":
            case "save":
            case "check":
            case "hit":
            case "miss":
            case "damage":
            case "heal":
                out.push({ kind, actor, ...(to && { to }), ...(pass !== undefined && { pass }), ...(crit && { crit }), ...(n.focus && { focus: true }), ...(n.spared && { spared: true }),
                    ...((kind === "damage" || kind === "heal") && to && mine.has(to) && { amount: n.amount, damageType: n.damageType }) });
                break;
        }
    }
    return out;
}
