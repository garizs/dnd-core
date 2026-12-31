import { areaCells } from "../geometry/areas.js";
import { feetPerCell, samePoint } from "../geometry/grid.js";
import { fire } from "./events.js";
import { afterDefence } from "./damage.js";
import { amount } from "./numbers.js";
import { ref } from "./book.js";
import { footprint, validPoint } from "./arena.js";
import { importHazard } from "./customAction.js";
import { frame, seed, unitSource } from "./frame.js";
import { attach, place, remove } from "./life.js";
import { requireThat } from "./runtime.js";
import { flownOver, widthOf } from "./sources.js";
import { perform } from "./steps.js";
const moments = ["step", "turnStart", "turnEnd"];
/** Правила 14.1 и 14.6. Ловушке без turnStart не приписываем второй удар.
 * При повторном открытии пересобираем те же ключи наложений из записи сцены. */
export function withSites(world, field) {
    const sites = [], indexed = [];
    for (const one of field) {
        const { what, uid: key, at } = one;
        const cells = one.cells ?? [at];
        if (!cells.length)
            continue;
        const height = "height" in what.cells ? what.cells.height : undefined;
        const area = { s: "cells", cells, size: cells.length, ...(height !== undefined && { height }) };
        const site = { key, at, area, exempt: one.exempt, rough: what.inside?.terrain === "difficult",
            wall: !!what.blocks?.includes("move"), hidden: !!(what.disguised || one.secret), parts: {} };
        for (const edge of moments) {
            const hazard = what.inside?.[edge];
            if (!hazard)
                continue;
            const part = importHazard(world.book, hazard, "site/" + key, what.name);
            if (part) {
                site.parts[edge] = part;
                indexed.push(part);
            }
        }
        const enter = what.inside?.enter;
        if (enter?.manual) {
            site.manual = importHazard(world.book, { ...enter, manual: undefined }, "site/" + key + "/manual", what.name);
            if (site.manual)
                indexed.push(site.manual);
        }
        sites.push(site);
    }
    return { ...world, book: world.book.extend([], indexed), sites };
}
export function withinSite(r, site, who, at) {
    const u = r.actor(who), p = at ?? u.position;
    if (flownOver(r, site.area, who, p))
        return false;
    return !site.exempt?.includes(who) && r.map.contains(site.area, site.at, p, widthOf(u.size));
}
export function remainsInside(r, key, who) {
    return !!r.sites?.some(site => site.key === key && withinSite(r, site, who));
}
function applySite(r, site, who, part) {
    const frame = { ...seed(r, who), key: site.key, cast: "site:" + site.key, part, site: site.key };
    // М-27. Пока наложенное участком состояние не снято, этот же участок
    // не даёт нового спасброска при переходе из одной его клетки в другую.
    if (r.state.active.some(a => a.cast === frame.cast && a.bearer === who && a.kind === "effect" &&
        a.expiry.some(t => t.site === site.key)))
        return;
    r.episode("place", who, () => perform(frame, [who], part));
}
// В-58. За столом место становится известно после первого шага героя.
export function reveal(r, who, site) {
    const u = r.actor(who);
    if (!site.hidden || u.npc || u.object || r.notices.some(n => n.kind === "reveal" && n.site === site.key))
        return false;
    r.notices.push({ kind: "reveal", actor: who, site: site.key });
    return true;
}
export function encounter(r, who, edge) {
    let found = false;
    for (const site of r.sites ?? []) {
        if (!r.has(who) || r.actor(who).dead)
            break;
        const part = site.parts[edge];
        if (!withinSite(r, site, who))
            continue;
        if (part)
            applySite(r, site, who, part);
        if (edge === "step" && r.has(who) && reveal(r, who, site))
            found = true;
    }
    return found;
}
export function trigger(r, who, key) {
    const a = r.alive(key);
    if (a) {
        requireThat(a.kind === "zone" || a.bearer === who, "Другой носитель");
        const n = r.notices.length;
        fire(r, "triggered", who, who, { active: a, ref: a.ref });
        requireThat(r.notices.length > n, "Знак не сработал");
        return;
    }
    const site = r.sites?.find(s => s.key === key);
    if (site?.manual)
        return applySite(r, site, who, site.manual);
    requireThat(site && site.parts.step && withinSite(r, site, who), "Здесь нет такой опасности");
    applySite(r, site, who, site.parts.step);
}
export function editZone(r, d) {
    const zone = r.alive(d.key);
    requireThat(zone?.kind === "zone", "Нет такой области");
    if (d.hidden !== undefined)
        zone.hidden = d.hidden;
    if (d.dc !== undefined) {
        requireThat(Number.isSafeInteger(d.dc) && d.dc >= 0, "Неверная сложность");
        zone.dc = d.dc;
    }
    if (d.at !== undefined) {
        requireThat(!zone.follows && validPoint(d.at), "Нельзя передвинуть область");
        shiftTo(zone, { ...d.at });
    }
    if (d.cells) {
        requireThat(!zone.follows && d.cells.every(validPoint), "Неверные клетки области");
        if (!d.cells.length)
            return remove(r, zone);
        zone.area = { s: "cells", size: d.cells.length, cells: d.cells.map(p => ({ ...p })), ...(zone.area.height !== undefined && { height: zone.area.height }) };
        delete zone.gaps;
        if (zone.pieces)
            zone.pieces = zone.pieces.map(p => ({ ...p, cells: p.cells.filter(c => d.cells.some(q => samePoint(q, c))) })).filter(p => p.cells.length);
    }
    if (d.ignite) {
        const spot = d.ignite, def = r.book.of("zone", zone.ref);
        const step = def?.parts.flatMap(p => p.do ?? []).find(s => s.do === "clear" && s.burns);
        requireThat(def && step?.do === "clear" && step.leaves && placeCells(zone).some(c => samePoint(c, spot)) &&
            !r.state.active.some(b => b.kind === "zone" && b.burns === zone.key && b.area.cells?.some(c => samePoint(c, spot))), "Здесь нечему гореть");
        const f = frame(r, unitSource(r, r.actor(zone.source), def, zone), undefined, 0);
        place({ ...f, aim: { point: spot } }, { do: "place", what: step.leaves, lasts: step.lasts }, [{ ...spot }], zone.key);
        return;
    }
    if (d.hit) {
        hitZone(r, zone, d.hit);
        return;
    }
    if (d.hp !== undefined) {
        requireThat(Number.isSafeInteger(d.hp) && d.hp >= 0 && zone.hp !== undefined, "Нет таких хитов");
        if (d.hp === 0)
            return remove(r, zone);
        zone.hp = d.hp;
    }
}
/** Место, нарисованное по клеткам, переезжает вместе с ними. */
export function shiftTo(zone, at) {
    const dx = at.x - zone.at.x, dy = at.y - zone.at.y, move = (p) => ({ ...p, x: p.x + dx, y: p.y + dy });
    zone.at = at;
    if (zone.area.cells)
        zone.area.cells = zone.area.cells.map(move);
    if (zone.area.direction)
        zone.area.direction = move(zone.area.direction);
    if (zone.area.cells && zone.gaps)
        zone.gaps = zone.gaps.map(move);
    if (zone.pieces)
        zone.pieces = zone.pieces.map(p => ({ ...p, cells: p.cells.map(move) }));
}
/** У длинной стены каждая секция имеет собственные хиты. После правки
 * клеток сохраняется порядок, в котором мастер их нарисовал. */
function piecesOf(zone, width) {
    const pos = zone.at, a = zone.area, across = Math.ceil(a.size / feetPerCell) + 1;
    const direction = a.direction && { x: a.direction.x - pos.x + across, y: a.direction.y - pos.y + across };
    const cells = a.cells ?? areaCells(footprint({ ...a, direction }, { x: across, y: across }), { cols: across * 2 + 1, rows: across * 2 + 1 })
        .map(p => ({ x: p.x - across + pos.x, y: p.y - across + pos.y }))
        .sort((p, q) => Math.hypot(p.x - pos.x, p.y - pos.y) - Math.hypot(q.x - pos.x, q.y - pos.y));
    const size = Math.max(1, Math.ceil(width / feetPerCell));
    const pieces = [];
    for (let i = 0; i < cells.length; i += size)
        pieces.push({ cells: cells.slice(i, i + size).filter(p => !zone.gaps?.some(q => samePoint(p, q))), hp: zone.hp });
    return pieces.filter(p => p.cells.length);
}
export const placeCells = (zone) => piecesOf({ ...zone, hp: 0 }, feetPerCell).flatMap(p => p.cells);
export function hitZone(r, zone, hit) {
    const what = r.book.of("zone", zone.ref), body = what?.body;
    requireThat(what && body && zone.hp !== undefined && Number.isSafeInteger(hit.amount) && hit.amount >= 0, "Нет таких хитов");
    const here = hit.at ?? zone.at;
    requireThat(validPoint(here) && !zone.gaps?.some(p => samePoint(here, p)) && (!hit.at || r.map.contains(zone.area, zone.at, here)), "Участок вне области");
    const n = afterDefence(hit.amount, body.immune?.some(t => t.id === hit.damageType), false, body.weak?.some(t => t.id === hit.damageType));
    if (!n)
        return 0;
    if (what.panel && !zone.pieces) {
        const f = { ...seed(r, zone.source), live: zone, slot: zone.slot };
        zone.pieces = piecesOf(zone, amount(f, what.panel.width));
    }
    const piece = zone.pieces?.find(p => p.cells.some(c => samePoint(c, here)));
    requireThat(!zone.pieces || piece, "Нет целого участка");
    if (piece) {
        piece.hp = Math.max(0, piece.hp - n);
        if (piece.hp)
            return n;
        zone.gaps = [...zone.gaps ?? [], ...piece.cells];
        zone.pieces = zone.pieces.filter(p => p !== piece);
    }
    else {
        zone.hp = Math.max(0, zone.hp - n);
        if (zone.hp)
            return n;
    }
    if (what.onBreak) {
        const { hp, pieces, gaps, ...base } = zone;
        const changed = { ...base, key: r.serial("effect"), ref: ref(what.onBreak), at: piece?.cells[0] ?? here,
            area: piece ? { s: "cells", size: piece.cells.length, cells: piece.cells } : zone.area };
        attach(seed(r, zone.source), changed);
    }
    if (!zone.pieces?.length)
        remove(r, zone);
    return n;
}
