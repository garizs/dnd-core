import { samePoint } from "../geometry/grid.js";
import { straight, withinAura } from "./arena.js";
import { testAll } from "./conditions.js";
import { frame, unitSource } from "./frame.js";
import { placeCells } from "./sites.js";
import { amount } from "./numbers.js";
import { bodyWidth, center, inside, mods } from "./sources.js";
/** Сечение пути или луча с местом. Учитываем и промежуточные клетки:
 * если оба конца снаружи, между ними всё ещё может стоять преграда. */
export function crossesZone(r, a, from, to) {
    const at = center(r, a);
    // Сферу вокруг идущего меряем так же, как её жителей: от занятых им клеток.
    const own = bodyWidth(r, a);
    const hit = (p) => (own === undefined ? r.map.contains(a.area, at, p) : withinAura(at, own, p, 1, a.area.size, r.map.distance)) && !a.gaps?.some(c => samePoint(c, p));
    if (!a.area.size && !a.area.cells)
        return false;
    const inside = hit(from);
    if (r.book.of("zone", a.ref)?.shell)
        return (straight(from, to) ?? []).some(p => hit(p) !== inside);
    return inside || (straight(from, to) ?? []).some(hit);
}
/** Клетки места, по которым прошло заклинание: луч берёт первую на пути, взрыв все накрытые. */
export function sweptCells(r, a, casting) {
    const cells = placeCells(a), out = new Set();
    for (const s of casting?.swept ?? []) {
        if (s.to) {
            const p = straight(s.at, s.to)?.find(p => cells.some(c => samePoint(c, p)));
            if (p)
                out.add(cells.find(c => samePoint(c, p)));
        }
        else
            for (const c of cells)
                if (s.area ? r.map.contains(s.area, s.at, c) : withinAura(s.at, s.width ?? 1, c, 1, s.feet ?? 0, r.map.distance))
                    out.add(c);
    }
    return [...out];
}
function source(r, a, z, who) {
    const f = frame(r, unitSource(r, r.actor(who), z, a), undefined, 0);
    f.target = who;
    return f;
}
export function letsThrough(r, a, z, who, how, movement) {
    if (!z.lets || !r.has(who))
        return false;
    const list = "length" in z.lets ? z.lets : z.lets[how];
    const f = source(r, a, z, who);
    if (movement)
        f.signal = { key: "", at: "moved", actor: who, victim: who, movement };
    return !!list && r.probe(() => testAll(f, list));
}
/** PHB 226, 232. Отсюда не уйти на другой план. Запрет лишь не пускает внутрь. */
export function planeLocked(r, who) {
    return r.has(who) && r.state.active.some(a => {
        const z = a.kind === "zone" && r.book.of("zone", a.ref);
        return a.kind === "zone" && z && !z.enterOnly && z.blocks?.includes("plane") && inside(r, a, who) && !letsThrough(r, a, z, who, "plane");
    });
}
/** PHB 230, 243, 249. Волшебную тьму перебивает волшебный свет не ниже её круга, прочий в ней гаснет. */
export const shines = (light, dark) => light.origin.startsWith("spell:") && light.slot >= dark.slot;
const outshone = (r, dark, at) => r.state.active.some(a => {
    const def = a.kind === "zone" && shines(a, dark) && r.book.of("zone", a.ref);
    if (a.kind !== "zone" || !def)
        return false;
    const f = frame(r, unitSource(r, r.actor(a.source), def, a), undefined, 0);
    return def.mods.some(m => m.m === "light" && testAll(f, m.if) && r.map.distance(center(r, a), at) <= amount(f, m.bright) + amount(f, m.dim));
});
export function barrier(r, how, who, from, to, signal) {
    for (const a of r.state.active) {
        if (a.kind !== "zone" || a.key === signal?.active?.key && signal.at === "ended")
            continue;
        // Указана сама преграда или вещь в её клетке, а не то, что за ней.
        if (r.marker && samePoint(r.marker.position, to) && r.map.contains(a.area, center(r, a), to))
            continue;
        const z = r.book.of("zone", a.ref);
        if (!z)
            continue;
        const solid = z.blocks?.includes(how), dusk = z.mods.some(m => m.m === "dark");
        const obscured = how === "sight" && z.mods.some(m => m.m === "obscured" && m.how === "heavy") || how === "sight" && dusk && !outshone(r, a, to);
        if (!(solid || obscured) || !crossesZone(r, a, from, to))
            continue;
        if (how === "sight") {
            if (z.seeThrough && r.map.contains(a.area, center(r, a), from) === (z.seeThrough === "inside"))
                continue;
            if (!solid) {
                const d = r.map.distance(from, to);
                const sense = (id) => (r.actor(who).senses[id] ?? 0) >= d && (r.actor(who).senses[id] ?? 0) > 0 ||
                    mods(r, who, "sense", signal).some(({ mod, f }) => mod.is === id && amount(f, mod.feet) >= d);
                if (sense("blindsight") || dusk && (sense("throughMagicDark") || sense("truesight")))
                    continue;
            }
        }
        if (!letsThrough(r, a, z, who, how))
            return true;
    }
    return false;
}
export function zoneCover(r, who, from, to) {
    let best = 0;
    for (const a of r.state.active) {
        if (a.kind !== "zone")
            continue;
        const z = r.book.of("zone", a.ref);
        if (z?.cover !== undefined && crossesZone(r, a, from, to))
            best = Math.max(best, amount(source(r, a, z, who), z.cover));
    }
    return best;
}
