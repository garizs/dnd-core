import { fire } from "./events.js";
import { testAll } from "./conditions.js";
import { frame, unitSource } from "./frame.js";
import { amount } from "./numbers.js";
import { apart, center, mods, pointDistance, sources, widthOf } from "./sources.js";
// SRD 5.1, с. 309. Сама причина не попадает ни в сигнал, ни в вопрос.
// Учитываем края фигуры и отдельные клетки яркого света на карте.
function brightOrCreature(r, u, feet) {
    if (r.actors().some(a => a.id !== u.id && !a.dead && !a.object && !a.unknown &&
        a.plane === u.plane && apart(r, u.id, a.id) <= feet))
        return true;
    // У зоны может не быть ни одного обитателя. Свет исходит из её
    // центра, у переносимого источника — от вещи или от носителя.
    for (const a of r.state.active) {
        if (a.kind !== "zone" || !r.has(a.source))
            continue;
        const zone = r.book.of("zone", a.ref);
        if (!zone?.mods?.some(m => m.m === "light"))
            continue;
        const f = frame(r, unitSource(r, r.actor(a.source), zone, a), undefined, 0);
        for (const m of zone.mods)
            if (m.m === "light" && testAll(f, m.if)) {
                const bright = amount(f, m.bright);
                if (bright > 0 && pointDistance(r, u, center(r, a)) <= feet + bright)
                    return true;
            }
    }
    for (const a of r.actors()) {
        if (a.unknown || a.plane !== u.plane)
            continue;
        for (const { mod, f } of mods(r, a.id, "light")) {
            if (f.live?.kind === "zone")
                continue;
            const bright = amount(f, mod.bright);
            if (bright > 0 && apart(r, u.id, a.id) <= feet + bright)
                return true;
        }
    }
    if (!r.map.lighting)
        return !u.flags?.some(n => n === "dark" || n === "dim");
    const radius = Math.ceil(feet / 5), end = widthOf(u.size) + radius;
    for (let dx = -radius; dx < end; dx++)
        for (let dy = -radius; dy < end; dy++) {
            const p = { ...u.position, x: u.position.x + dx, y: u.position.y + dy };
            if (!r.map.walkable(p, u.id) || pointDistance(r, u, p) > feet)
                continue;
            const light = r.map.lighting(p);
            if (light === "sun" || light === "bright")
                return true;
        }
    return false;
}
/** PHB 278, XGE 163. Солнечный свет заклинания вредит тем же, кому и настоящее солнце: стоящему в его лучах, ярких или тусклых. */
export function sunlit(r, u) {
    for (const a of r.state.active) {
        const zone = a.kind === "zone" && r.has(a.source) && r.book.of("zone", a.ref);
        if (a.kind !== "zone" || !zone || !zone.mods?.some(m => m.m === "light" && m.sun))
            continue;
        const f = frame(r, unitSource(r, r.actor(a.source), zone, a), undefined, 0);
        if (zone.mods.some(m => m.m === "light" && m.sun && testAll(f, m.if) && pointDistance(r, u, center(r, a)) <= amount(f, m.bright) + amount(f, m.dim)))
            return true;
    }
    return r.state.active.some(a => a.kind === "effect" && r.book.of("effect", a.ref)?.mods.some(m => m.m === "light" && m.sun)) &&
        r.actors().some(a => a.plane === u.plane && mods(r, a.id, "light").some(({ mod, f }) => mod.sun && f.live?.kind !== "zone" &&
            apart(r, u.id, a.id) <= amount(f, mod.bright) + amount(f, mod.dim)));
}
/** Участник помнит границу, даже если отказался тратить реакцию.
 * Вновь предлагаем её после затишья. Чужие номера не сохраняются. */
export function disturbances(r) {
    for (const u of r.actors()) {
        if (u.dead || u.unknown || u.object || !r.has(u.id))
            continue;
        const e = { key: "", at: "disturbed", actor: u.id, victim: u.id };
        const seen = new Set();
        for (const s of sources(r, u, e, true))
            for (const [i, p] of s.parts.entries()) {
                if (!p.on)
                    continue;
                for (const h of [p.on].flat()) {
                    if (h.at !== "disturbed" || h.disturbance !== "brightOrCreature" || h.feet === undefined)
                        continue;
                    const feet = amount(frame(r, s, p, i), h.feet);
                    if (seen.has(feet))
                        continue;
                    seen.add(feet);
                    const key = "disturbed:" + h.disturbance + ":" + feet;
                    const now = brightOrCreature(r, u, feet);
                    if (!!u.flags?.includes(key) === now)
                        continue;
                    if (now)
                        (u.flags ??= []).push(key);
                    else {
                        u.flags = u.flags.filter(n => n !== key);
                        if (!u.flags.length)
                            delete u.flags;
                    }
                    fire(r, now ? "disturbed" : "quiet", u.id, u.id, { distance: feet });
                }
            }
    }
}
