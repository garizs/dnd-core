import { forged, metalOf, wearsMetal } from "../data/armor.js";
import { landing } from "./bodies.js";
import { roles, sides } from "../skills/kit/index.js";
import { barrier } from "./barriers.js";
import { weaponBlow } from "./use.js";
import { footprint, straight, validPoint } from "./arena.js";
import { allowedSize } from "../geometry/areas.js";
import { samePoint } from "../geometry/grid.js";
import { ref, same } from "./book.js";
import { evident, spellMatches, testAll } from "./conditions.js";
import { pack, matches, picks, role } from "./frame.js";
import { amount, sizeIndex } from "./numbers.js";
import { apart, banned, together, canSee, sheltered, center, inside, pointDistance, sizeOf, tuning, wide, flownOver } from "./sources.js";
import { placeCells } from "./sites.js";
import { actor, never, own } from "./world.js";
import { requireThat, reject } from "./runtime.js";
export function range(f, d) {
    if (d === "any" || d === "sight")
        return Infinity;
    if (d === "weapon")
        return f.blow?.weapon?.long ?? f.blow?.range ?? 5;
    let feet = d === "touch" ? 5 : amount(f, d);
    for (const far of tuning(f, [f.part, f.entry], "range"))
        feet = Math.max(feet, amount(f, far));
    for (const t of f.casting?.tweaks ?? []) {
        if (t.range !== undefined)
            feet = amount(f, t.range);
        if (t.rangeTimes !== undefined)
            feet *= amount(f, t.rangeTimes);
    }
    return feet;
}
function bookShape(f, s) {
    const a = plainShape(f, s);
    return s.least === undefined ? a : { ...a, least: amount(f, s.least) };
}
function plainShape(f, s) {
    const size = amount(f, s.size), heading = f.aim.direction ? { direction: f.aim.direction } : {};
    switch (s.s) {
        case "sphere":
        case "cube":
        case "cone": return { s: s.s, size, ...heading, ...(s.reach && { reach: true }) };
        case "square": return { s: s.s, size, ...heading, ...(s.depth === undefined ? {} : { depth: amount(f, s.depth) }) };
        case "hemisphere": return { s: s.s, size, thick: amount(f, s.thick) };
        case "line": return { s: s.s, size, ...heading, width: amount(f, s.width) };
        case "cylinder": return { s: s.s, size, height: amount(f, s.height), ...(s.bottomRadius === undefined ? {} : { bottomRadius: amount(f, s.bottomRadius) }) };
        case "wall": return { s: s.s, size, ...heading, height: amount(f, s.height), thick: amount(f, s.thick), ...(s.ring ? { maxRing: amount(f, s.ring) } : {}) };
        // Названа одна точка — с неё место и начинается.
        case "cells": return { s: s.s, size, count: amount(f, s.count), ...(s.height !== undefined && { height: amount(f, s.height) }),
            cells: f.aim.cells?.slice() ?? (f.aim.point ? [{ x: f.aim.point.x, y: f.aim.point.y }] : []) };
        default: return never(s);
    }
}
export function zoneForStep(f, d) {
    const z = f.r.state.active.find(v => v.kind === "zone" && (d.what === "this" ?
        (f.live ? v.key === f.live.key : v.cast === f.cast) : v.ref === ref(d.what) && v.source === f.source));
    return z?.kind === "zone" ? z : undefined;
}
/** «Это место»: то, чья часть исполняется, либо только что поставленное этим же заклинанием. */
export const thisZone = (f) => f.live ? f.live.kind === "zone" ? f.live : undefined
    : f.r.state.active.find((v) => v.kind === "zone" && v.cast === f.cast);
/** Для самостоятельного перемещения места отсчёт идёт от его текущей клетки. */
export function shiftAim(f) {
    const d = f.part?.do?.find(step => step.do === "shift");
    if (!d || d.do !== "shift")
        return;
    const z = zoneForStep(f, d);
    if (z)
        return { origin: center(f.r, z), range: amount(f, d.feet), sees: d.sees };
}
/** Если выбор формы уже сделан на поле, повторять его после оплаты
 * не нужно. У вариантов могут различаться не только длина, но и высота. */
export function wallChoice(f, step) {
    if (step.by || step.from.length !== 2)
        return;
    const choices = step.from.flatMap(v => {
        const placed = v.do[0];
        return v.do.length === 1 && placed?.do === "place" && placed.what.shape.s === "wall"
            ? [{ what: placed.what, shape: placed.what.shape, option: v.option }] : [];
    });
    const line = choices.find(v => v.shape.ring === undefined), ring = choices.find(v => v.shape.ring !== undefined);
    if (!line || !ring)
        return;
    return { ...((f.aim.area?.hollow || f.aim.ring) ? ring : line), maxRing: ring.shape.ring };
}
/** Одна запись даёт и немедленную область, и остающееся место. */
export function placedShape(f) {
    for (const step of [...f.part?.do ?? [], ...f.part?.anyway ?? []]) {
        if (step.do === "place" && !step.around && !step.what.follows)
            return step.what;
        if (step.do === "pick") {
            const choice = wallChoice(f, step);
            if (choice)
                return { ...choice.what, shape: { ...choice.shape, ring: choice.maxRing } };
        }
    }
    return undefined;
}
export function area(f, s) {
    const shape = bookShape(f, s), { area: drawn, side, cells, point, direction } = f.aim;
    const wall = s.s === "wall";
    if (shape.least !== undefined) {
        // Замена того же места другим сохраняет выбранный размер.
        const size = f.aim.size ?? (f.live?.kind === "zone" && f.live.area.least !== undefined ? f.live.area.size : undefined);
        if (size !== undefined) {
            requireThat(allowedSize(size, shape.size, true, shape.least), "Неверный размер области");
            if (shape.height === shape.size)
                shape.height = size;
            shape.size = size;
        }
    }
    const ring = drawn?.hollow ? drawn.size * 2 : wall ? f.aim.ring : undefined;
    if (drawn) {
        const expected = footprint(shape, drawn.origin);
        requireThat(!direction && !cells && !f.aim.ring && validPoint(drawn.origin) && Number.isSafeInteger(drawn.origin.x) &&
            Number.isSafeInteger(drawn.origin.y) && drawn.angle >= 0 && drawn.angle < 360, "Неверная точка области");
        if (drawn.hollow)
            requireThat(wall && drawn.kind === "cylinder" && drawn.width === 5, "Неверное кольцо");
        else
            requireThat(drawn.kind === expected.kind &&
                (drawn.width === expected.width || expected.kind !== "line" && drawn.width === drawn.size) &&
                allowedSize(drawn.size, shape.size, wall), "Неверная форма или размер области");
        if (!drawn.hollow)
            shape.size = drawn.size;
        shape.angle = drawn.angle;
        shape.crossing = true;
    }
    if (ring !== undefined) {
        requireThat(wall && shape.maxRing !== undefined && allowedSize(ring, shape.maxRing, true) &&
            !direction && !cells, "Неверный диаметр кольца");
        shape.ring = ring;
    }
    if (wall && side) {
        requireThat(ring === undefined ? side === "left" || side === "right" : side === "inside" || side === "outside", "Неверная сторона стены");
        shape.side = side;
    }
    if ((wall || s.s === "cells") && cells) {
        const limit = wall ? Math.floor(shape.size / 5) : shape.count;
        const unique = new Set(cells.map(c => c.x + "," + c.y));
        requireThat(!direction && cells.length && cells.length <= limit && cells.length === unique.size &&
            (!point || samePoint(point, cells[0])) && cells.every((p, i) => Number.isSafeInteger(p.x) && Number.isSafeInteger(p.y) &&
            (p.z ?? 0) === (cells[0].z ?? 0) && (!i || (wall ? f.r.map.distance(cells[i - 1], p) <= 5 :
            cells.slice(0, i).some(q => f.r.map.distance(q, p) <= shape.size)))), "Клетки должны идти подряд");
        if (wall && !s.bends) {
            const line = straight(cells[0], cells.at(-1));
            requireThat(line && line.length === cells.length - 1 && line.every((p, i) => samePoint(cells[i + 1], p)), "Стена должна быть прямой");
        }
        shape.cells = cells.slice();
    }
    return shape;
}
function pointShape(f, a) {
    const z = placedShape(f);
    if (!z)
        return;
    const shape = area(f, z.shape), p = f.aim.point, from = origin(f, a.of);
    // PHB 226. Касаются одной точки, а участок тянется от неё.
    if (shape.cells)
        for (const c of a.range === "touch" ? shape.cells.slice(0, 1) : shape.cells) {
            requireThat(f.r.map.distance(from, c) <= range(f, a.range) && f.r.map.cover(from, c) !== "total" &&
                testAll({ ...f, spot: c }, a.if), "Место недоступно", "range");
        }
    if (a.free && (shape.s === "square" || shape.s === "cube")) {
        const width = Math.ceil(shape.size / 5);
        for (let dx = 0; dx < width; ++dx)
            for (let dy = 0; dy < width; ++dy) {
                const c = { ...p, x: p.x + dx, y: p.y + dy };
                requireThat(f.r.map.walkable(c, f.by) && !f.r.actors().some(u => !u.object && together(f.r, f.by, u.id) && pointDistance(f.r, u, c) < 5), "Место занято", "blocked");
            }
    }
}
function variants(f, c) {
    const members = c.direction ? ["Север", "Восток", "Юг", "Запад"].map((name, i) => ({ name, id: String(i), kind: "direction" })) :
        c.spells || c.inBook ? f.r.book.entries.filter(s => s.kind === "spell" && spellMatches(f, s, c.spells ?? c.inBook ?? {}) &&
            (!c.inBook || f.r.actor(f.source).build?.spellbook?.some(k => k === s.id || k === ref(s)))) : [...c.from, ...tuning(f, [c], "options").flat()];
    const denied = c.except?.flatMap(other => [...picks(f, other)]) ?? [];
    const options = members.filter(m => !denied.includes(ref(m))).map(o => ({ id: ref(o), name: o.name }));
    return { options, count: amount(f, c.count ?? 1) };
}
/** Есть ли из чего выбрать. Ответ, в котором выбирать нечего, не предлагается. */
export const canChoose = (f, c) => {
    if (c.kept || c.byDie || own(f.aim.picks ?? {}, ref(c)) || picks(f, c).length)
        return true;
    const { options, count } = variants(f, c);
    return options.length >= (c.atLeast ?? count);
};
/** anew — действие, которое само предлагает выбор, спрашивает его каждый раз (PHB 272: новый взгляд, PHB 211: новый облик). */
export function choose(f, c, anew = false) {
    const id = ref(c);
    // Вид назовут выпавшие кости урона, до броска выбирать нечего.
    if (c.byDie)
        return;
    if (c.kept === "level") {
        requireThat(!own(f.aim.picks ?? {}, id), "Выбор задаётся в листе");
        if (picks(f, c).length || amount(f, c.count ?? 1) === 0)
            return;
    }
    const atRest = c.kept && f.signal && (f.signal.at === c.kept || f.signal.at === "longRest" && c.kept === "shortRest");
    // В листе не выбрали: спрашиваем один раз, а не срываем удар.
    const first = c.kept === "first" || c.kept === "level";
    if (first && picks(f, c).length) {
        requireThat(!own(f.aim.picks ?? {}, id), "Выбор уже сделан");
        return;
    }
    if (c.kept && !first && !atRest) {
        requireThat(!own(f.aim.picks ?? {}, id) && picks(f, c).length, "Выбор после отдыха");
        return;
    }
    if (!atRest && picks(f, c).length && !own(f.aim.picks ?? {}, id) && !(anew && own(f.live?.choices ?? {}, id) && own(f.live.choices, id) === own(f.picks, id)))
        return;
    const { options, count } = variants(f, c), least = Math.min(count, c.atLeast ?? count);
    const by = c.who ? role(f, c.who) : f.by;
    let values = own(f.aim.picks ?? {}, id);
    if (!values)
        values = atRest
            ? f.r.choose(by, f.entry?.name ?? c.name, options, { min: 0, max: count, source: f.entry && ref(f.entry) })
            : f.r.choose(by, c.name, options, { min: least, max: count, ...(by === f.by && { source: f.entry && ref(f.entry) }) });
    if (atRest && !values.length)
        return;
    requireThat(Array.isArray(values) && new Set(values).size === values.length && (values.length === count || c.atLeast !== undefined && values.length >= least && values.length < count) &&
        values.every(k => options.some(o => o.id === k)), "Вариант недоступен");
    f.picks[id] = [...values];
    if ((atRest || first) && !f.r.preview && !f.r.proposing)
        (f.r.actor(f.owner).restChoices ??= {})[id] = [...values];
}
export const whoFor = (f, of) => of && of !== "this" ? role(f, of) : f.by;
// Вложенный выбор у точки отсчитывается от указанной клетки. Номер
// исполняющего остаётся прежним для броска и расхода ресурсов.
const atTargetPoint = (f, of) => of && of !== "this" && same(of, roles.target) && f.part?.at?.a === "point" && !f.before && f.aim.point;
export const origin = (f, of) => atTargetPoint(f, of) || (f.live?.kind === "zone" &&
    (of === "this" || !of && f.signal?.active === f.live && (f.signal.at === "triggered" || f.signal.at === "entered")) ? center(f.r, f.live) :
    of === "this" && !f.live && thisZone(f) ? center(f.r, thisZone(f)) :
        f.casting?.origin ?? f.r.actor(whoFor(f, of)).position);
function dTo(f, id, of) {
    const point = atTargetPoint(f, of);
    if (point)
        return pointDistance(f.r, f.r.actor(id), point);
    // От руки, лозы или иного тела считаем от края, от сферы — от её середины.
    const body = of === "this" && thisZone(f);
    if (body && (body.area.s === "square" || body.area.s === "cube"))
        return Math.min(...placeCells(body).map(c => pointDistance(f.r, f.r.actor(id), c)));
    return of === "this" || f.casting?.origin ? f.r.map.distance(origin(f, of), f.r.actor(id).position) : apart(f.r, whoFor(f, of), id);
}
export function assertInRange(f, a, id) {
    if (dTo(f, id, a.of) > (a.long ?? range({ ...f, target: id }, a.range)) ||
        a.range !== "any" && f.r.map.cover(origin(f, a.of), f.r.actor(id).position) === "total")
        reject("Цель недоступна", "range");
}
function magicItem(f, item, holder = f.by) {
    return item.magic || item.enchantments?.length || f.r.state.active.some(v => v.bearer === holder && v.item === item.id &&
        f.r.book.of("effect", v.ref)?.nature === "magic");
}
/** На карте выбирают видимого носителя. Ни чужие номера вещей, ни названия
 * из описи не участвуют в выдаче. На одной фигуре уточняем видимый предмет. */
function equipment(f, u, a) {
    if (!a.equipment || u.object || u.dead)
        return [];
    const out = [];
    if (a.material && typeof a.what === "object" && a.what.kind === "item") {
        // XGE 148. Трогаем несколько мелких предметов у одного держателя.
        // Простой лист без описи получает только материал без цены.
        const what = a.what, limit = amount(f, a.count ?? 1);
        for (const item of u.items) {
            if (item.ref !== ref(what) || (a.minGold && (item.gold ?? 0) < a.minGold))
                continue;
            for (let n = 0; n < item.count && out.length < limit; n++)
                out.push({ id: n ? item.id + "/" + n : item.id, name: what.name });
        }
        if (!out.length && !u.inventoryKnown && !a.minGold && f.by === u.id)
            for (let n = 0; n < limit; n++)
                out.push({ id: ref(what) + "/" + n, name: what.name });
        return out;
    }
    if (a.material === "metal" && metalOf(u.species && f.r.book.creatures.get(u.species)?.card?.creature.id))
        out.push({ name: "Доспех" });
    for (const item of u.items) {
        if (!item.count || !(item.held || item.worn) || item.weapon?.tags.includes("unarmed"))
            continue;
        const weapon = item.kind === "weapon" || !!item.weapon;
        if (a.what !== "any" && a.what !== (weapon ? "weapon" : item.kind))
            continue;
        if (a.material && !item.tags?.includes(a.material) && !item.weapon?.tags.includes(a.material) &&
            !(a.material === "metal" && weapon && forged(item.baseId ?? item.ref?.replace(/^weapon:/, ""))) &&
            !(a.material === "metal" && wearsMetal([{ equipped: true, baseId: item.baseId ?? null }])))
            continue;
        if (a.mundane && magicItem(f, item, u.id))
            continue;
        out.push({ id: item.id, name: u.id === f.by ? item.name : weapon ? "Оружие" : item.armor?.cat === "shield" ? "Щит" :
                item.armor ? "Доспех" : "Предмет" });
    }
    // Простому листу без описи достаточно указать саму одежду.
    if (!out.length && !u.inventoryKnown && !a.material && a.what === "any")
        out.push({ name: "Одежда" });
    return out;
}
function objects(f, a, units) {
    const { r, by } = f;
    if (a.equipment || typeof a.what === "string" && !["weapon", "shield", "armor", "ammo", "focus"].includes(a.what))
        return r.marker?.id.startsWith("@object") ? [...units, r.marker] : units;
    const out = units.slice();
    if (r.marker?.id.startsWith("@object"))
        out.push(r.marker);
    const add = (item, position) => {
        if (!item.count || own(r.state.actors, item.id) || r.marker?.id === item.id)
            return;
        const kind = item.armor?.cat === "shield" ? "shield" : item.weapon ? "weapon" : item.kind;
        if (typeof a.what === "string" ? kind !== a.what : !a.what || item.ref !== ref(a.what))
            return;
        const model = actor(item.id, { name: item.name, position: { ...position }, object: true, type: "object",
            size: "tiny", items: [item], flags: magicItem(f, item) ? [kind, "magical"] : [kind] });
        r.implements.set(item.id, model);
        out.push(model);
    };
    // Только собственная опись. Свои брошенные вещи по-прежнему можно
    // призвать по связи, не раскрывая содержимое чужого рюкзака.
    const owner = r.actor(by);
    for (const item of owner.items)
        add(item, owner.position);
    if (f.part?.do?.some(d => d.do === "item" && d.how === "call"))
        for (const { item, at } of r.state.ground ?? [])
            if (item.owner === by || item.maker === by)
                add(item, at);
    return out;
}
function scopedTarget(f, id, object) {
    if (!object)
        return { ...f, target: id };
    const item = f.r.implements.get(id)?.items[0] ?? f.r.actor(f.by).items.find(i => i.id === id);
    return { ...f, target: id, ...(item ? { item: id, blow: item.weapon && weaponBlow(item.weapon) } : {}) };
}
function objectAllowed(f, u, a) {
    const item = f.r.implements.get(u.id)?.items[0] ?? f.r.actors().flatMap(a => a.items).find(i => i.id === u.id);
    const w = a.what;
    if (w === "corpse")
        return u.dead;
    if (!u.object)
        return equipment(f, u, a).length > 0;
    if (u.dead)
        return false;
    if (w && w !== "any" && (typeof w === "string" ? !u.flags?.includes(w) && item?.kind !== w : item?.ref !== ref(w) && item?.id !== w.id))
        return false;
    if (a.mundane && (item && magicItem(f, item) || u.flags?.includes("magical")))
        return false;
    if (a.material && !u.flags?.includes(a.material))
        return false;
    if (a.minGold && (item?.gold ?? 0) < a.minGold)
        return false;
    const weight = item?.weight ?? u.weight ?? 0;
    if (a.minWeight !== undefined && weight < amount(f, a.minWeight) || a.maxWeight !== undefined && weight > amount(f, a.maxWeight))
        return false;
    if (a.maxSize !== undefined && wide(f.r, u) * 5 > amount(f, a.maxSize))
        return false;
    return ["empty", "open", "closed", "burning"].every(k => !a[k] || !!u.flags?.includes(k));
}
function explicitDead(list = []) {
    return list.some(c => c.if === "dead" || c.if === "diedWithin" || (c.if === "any" || c.if === "all") && explicitDead(c.of));
}
/** Пока цели не названы, «выбранные» — запрос, а не фильтр по пустому набору. */
export function picking(f, a) {
    return "who" in a && !f.chosen && same(a.who, sides.chosen);
}
export function candidates(f, a, point) {
    const { r } = f;
    if (a.a === "point")
        return [];
    if (a.a === "either")
        return Array.from(new Set(a.of.flatMap(x => candidates(f, x, point))));
    // Стая слушает один общий приказ (PHB 264).
    if (a.a === "role" && same(a.who, roles.summoned) && pack(f).length > 1)
        return pack(f).filter(id => r.has(id) && !r.actor(id).dead);
    if (a.a === "role")
        return r.has(role(f, a.who)) ? [role(f, a.who)] : [];
    const ids = [];
    const zone = a.a === "inside" ? r.state.active.find(v => v.kind === "zone" && (a.zone === "this" ? f.live?.key === v.key : v.ref === ref(a.zone))) : undefined;
    const shape = a.a === "area" ? area(f, a.shape) : undefined;
    // PHB 204. Без прямой от начала области место в неё не входит. Центр на перекрестье у стены бьёт только в свою сторону.
    const spill = a.a === "area" && point && shape && a.from !== "self" && !a.through && r.map.opens?.(shape, point, { near: r.map.crossing?.(origin(f), point)?.near, corners: a.corners });
    const shaded = (at, w) => spill ? !Array.from({ length: w * w }, (_, i) => ({ x: at.x + i % w, y: at.y + Math.floor(i / w) })).some(spill) :
        a.a === "area" && !a.corners && r.map.cover(point, at) === "total";
    const minion = r.actor(f.by).summonedBy && r.state.active.find(x => x.kind === "being" && x.bearer === f.by);
    const quarry = minion && minion.kind === "being" && minion.quarry;
    const units = r.actors();
    for (const u of a.a === "object" ? objects(f, a, units) : units) {
        const id = u.id, scoped = scopedTarget(f, id, a.a === "object");
        if (a === f.part?.at && f.except?.includes(id))
            continue;
        // PHB 204. Точка исхода конуса, куба и линии от самого существа в область не входит.
        if (a.a === "area" && a.from === "self" && id === f.by && shape?.s !== "sphere" && shape?.s !== "hemisphere" && shape?.s !== "cylinder")
            continue;
        if (a.a === "object" ? !objectAllowed(f, u, a) :
            (u.dead && !(a.a === "creature" && explicitDead(a.if))) || (u.object && !(a.a === "area" && a.objects)) || !picking(f, a) && !matches(scoped, a.who, id))
            continue;
        if (!((a.a === "creature" || a.a === "object") && a.range === "any") && !together(r, f.by, id))
            continue;
        switch (a.a) {
            case "object":
            case "creature": {
                if (quarry && id !== quarry)
                    continue;
                const dist = dTo(f, id, a.of);
                if (dist > (a.long ?? range(scoped, a.range)))
                    continue;
                if ((a.sees || a.range === "sight") && !(f.release && dist === 0) && !canSee(r, whoFor(f, a.of), id, f.signal))
                    continue;
                if ((u.id !== f.by || atTargetPoint(f, a.of)) && a.range !== "any") {
                    const from = origin(f, a.of);
                    if (sheltered(r, from, u.position) || barrier(r, f.spell ? "magic" : "shots", f.by, from, u.position, f.signal))
                        continue;
                }
                break;
            }
            case "inside":
                if (!zone || zone.kind !== "zone" || !inside(r, zone, id))
                    continue;
                break;
            case "around":
                if (a.excludeCenter && id === whoFor(f, a.of) || dTo(f, id, a.of) > amount(f, a.feet))
                    continue;
                if (a.sees && !canSee(r, f.by, id, f.signal))
                    continue;
                break;
            case "area": {
                if (a.sees && !canSee(r, f.by, id, f.signal))
                    continue;
                // PHB 256. Следующей цели достаточно оказаться в пределах
                // дальности от первой. Это не площадь покрытия её клетки кругом.
                const linked = f.part?.at?.a === "either" && a === f.part.at.next && shape?.s === "sphere";
                if (point && (flownOver(r, shape, id, u.position) || (linked ? apart(r, f.target, id) > shape.size : !r.map.contains(shape, point, u.position, wide(r, u))) ||
                    !a.through && shaded(u.position, wide(r, u))))
                    continue;
                break;
            }
            default: never(a);
        }
        const known = u.unknown && u.looks ? a.if?.filter(evident) : undefined;
        if (u.unknown ? !known?.length || r.probe(() => testAll(scoped, known)) : (u.secretType && f.spell && u.side !== r.actor(f.by).side) || r.probe(() => testAll(scoped, a.if)))
            ids.push(id);
    }
    if ((a.a === "creature" || a.a === "object") && a.nearest && ids.length > 1) {
        const min = Math.min(...ids.map(id => dTo(f, id, a.of)));
        return ids.filter(id => dTo(f, id, a.of) === min);
    }
    if ((a.a === "creature" || a.a === "object") && a.preferSmaller) {
        const small = ids.filter(id => r.has(id) && sizeIndex(sizeOf(r, r.actor(id))) < sizeIndex(sizeOf(r, r.actor(f.by))));
        if (small.length)
            return small;
    }
    return ids;
}
export function countTargets(f, count) {
    let max = amount(f, count ?? 1);
    for (const t of f.casting?.tweaks ?? [])
        if (t.targets)
            max += amount(f, t.targets);
    return max;
}
/** Вопрос имеет смысл лишь при хотя бы одной допустимой цели.
 * У точки, площадной формы и «либо точка, либо существо» может не быть живой цели. */
export function hasTarget(f, at = f.part?.at) {
    // В густом тумане и тьме не видно ни соседних клеток, ни дальних: переноситься некуда.
    if (at?.a === "point" && at.sees && f.by && !lookout(f, at.range))
        return false;
    // Ослеплённому не из чего выбирать место, которое нужно видеть.
    if (at?.a === "point" && at.sees && blinded(f))
        return false;
    if (!at || at.a === "point" || at.a === "either" && at.of.some(a => a.a === "point"))
        return true;
    if ((at.a === "area" || at.a === "around" || at.a === "inside") && !picking(f, at) &&
        (at.a === "inside" || at.count === undefined))
        return true;
    const options = candidates(f, at);
    return !!options.length && (!f.aim.targets?.length || at.a === "role" || f.aim.targets.every(id => options.includes(id)));
}
function lookout(f, reach) {
    const { r } = f, from = r.actor(f.by).position, far = Math.floor(range(f, reach) / 5);
    const open = (p) => r.map.sees(from, p, f.by) && !barrier(r, "sight", f.by, from, p, f.signal);
    for (const n of [1, 2, 4, 8, 16])
        if (n === 1 || n <= far)
            for (const x of [-n, 0, n])
                for (const y of [-n, 0, n])
                    if ((x || y) && open({ ...from, x: from.x + x, y: from.y + y }))
                        return true;
    return r.actors().some(a => a.id !== f.by && open(a.position));
}
const blinded = (f) => banned(f.r, f.by, "see", f.signal) || banned(f.r, f.by, "senses", f.signal);
/** Перенос в видимое место свободного пути не требует: цель его — сам переносящийся (PHB 2014, с. 204). */
export const leaps = (f, sees) => !!sees && !!f.part?.do?.some(d => d.do === "move" && d.how === "teleport");
/** Размер один у всех, кого сюда могут поставить. Разный станет известен только с выбором существа. */
function oneWidth(f) {
    const widths = new Set(landing(f));
    return widths.size === 1 ? [...widths][0] : undefined;
}
export function pointFor(f, from, radius, free, sees, supplied = f.aim.point, through = false, corner = false) {
    const p = supplied ?? f.r.point(f.by, f.part?.name ?? "Место", from, Number.isFinite(radius) ? radius : undefined, free ? oneWidth(f) : undefined);
    requireThat(validPoint(p) && Number.isSafeInteger(p.x) && Number.isSafeInteger(p.y) && f.r.map.distance(from, p) <= radius, "Место недоступно", "range");
    // Перекрестье на самой стене видно, если видна хоть одна клетка возле него.
    const spots = corner ? [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([x, y]) => ({ ...p, x: p.x + x, y: p.y + y })) : [p];
    requireThat(!sees || (!blinded(f) && spots.some(at => f.r.map.sees(from, at, f.by) && !barrier(f.r, "sight", f.by, from, at, f.signal))), "Места не видно", "unseen");
    // Перекрестье у стены достижимо, если до него есть путь хотя бы с одной её стороны.
    requireThat(through || (corner && f.r.map.crossing ? f.r.map.crossing(from, p) : f.r.map.cover(from, p) !== "total"), "Место за укрытием", "blocked");
    if (free)
        requireThat(f.r.map.walkable(p, f.by) && !f.r.actors().some(a => !a.object && together(f.r, f.by, a.id) && pointDistance(f.r, a, p) < 5), "Место занято", "blocked");
    return { x: p.x, y: p.y, ...(p.z === undefined ? {} : { z: p.z }) };
}
function selectIds(f, options, min, max, supplied, repeat, title = f.part?.name ?? "Цели") {
    const chosen = supplied ?? f.r.choose(f.by, title, options.map(id => ({ id, name: f.r.actor(id).name })), { kind: "target", min, max, repeat, source: f.entry && ref(f.entry) });
    requireThat(Array.isArray(chosen) && chosen.length >= min && chosen.length <= max && (repeat || new Set(chosen).size === chosen.length) &&
        chosen.every(id => options.includes(id)), "Недоступная цель");
    return [...chosen];
}
export function spare(f, options, count, supplied = f.aim.spare) {
    const max = count === "chosen" ? options.length : count;
    if (!options.length)
        return [];
    // Названы те, кого чары обойдут, а не те, по кому бьют: вопрос говорит это сам.
    return selectIds(f, options, 0, max, supplied ?? (f.r.preview ? [] : undefined), false, "Кого не задеть");
}
const spoken = (c) => c.if === "understands" || c.if === "say" ||
    (c.if === "any" || c.if === "all") && c.of.some(spoken) || c.if === "not" && spoken(c.of);
export function resolveAt(f, a) {
    const ids = settle(f, a), { r, casting } = f;
    // Стена и туман узнают о заклинании и там, где не оказалось ни одной цели.
    if (casting && a && !r.preview) {
        const swept = casting.swept ??= [];
        if (a.a === "area" && f.aim.point)
            swept.push({ at: f.aim.point, area: area(f, a.shape) });
        else if (a.a === "around") {
            const id = a.of ? role(f, a.of) : f.by;
            if (r.has(id))
                swept.push({ at: { ...r.actor(id).position }, width: wide(r, r.actor(id)), feet: amount(f, a.feet) });
        }
        else if (a.a === "creature" || a.a === "object")
            for (const id of ids)
                if (r.has(id))
                    swept.push({ at: origin(f), to: { ...r.actor(id).position } });
    }
    return ids;
}
function settle(f, a) {
    const { r } = f;
    if (!a)
        return [f.target];
    if (f.cell && a === f.part?.at && f.part.check?.check === "attack")
        return [f.cell.target];
    switch (a.a) {
        case "role": return candidates(f, a);
        case "point": {
            if (a.count !== undefined && f.aim.cells?.length) {
                const spots = f.aim.cells;
                requireThat(spots.length <= amount(f, a.count), "Лишние места");
                requireThat(!spots.some((p, i) => spots.slice(0, i).some(q => samePoint(p, q))), "Место названо дважды");
                for (const p of spots)
                    requireThat(testAll({ ...f, spot: pointFor(f, origin(f, a.of), range(f, a.range), a.free, a.sees, p, a.through) }, a.if), "Место недоступно", "range");
                f.aim = { ...f.aim, point: { ...spots[0] } };
                return [f.target];
            }
            f.aim = { ...f.aim, point: pointFor(f, origin(f, a.of), range(f, a.range), a.free, a.sees, f.aim.area?.origin ?? f.aim.point ?? f.aim.cells?.[0], a.through || leaps(f, a.sees), !!f.aim.area) };
            pointShape(f, a);
            if (a.through && f.part?.do?.some(d => d.do === "move" && d.blocked)) {
                // Не объявляем заведомо невозможное место. Невидимая преграда
                // разрешается только самим действием после оплаты.
                requireThat(!r.actors().some(v => v.id !== f.by && !v.object &&
                    pointDistance(r, v, f.aim.point) < 5 && canSee(r, f.by, v.id)), "Место занято", "blocked");
            }
            requireThat(testAll({ ...f, spot: f.aim.point }, a.if), "Место недоступно", "range");
            return [f.target];
        }
        case "either": {
            if (a.next) {
                // PHB 256. Проверяем весь список до оплаты и разрешаем одновременно
                // (один бросок урона по всем поражённым целям, PHB 196).
                const given = f.aim.targets;
                const [first] = resolveAt({ ...f, aim: { ...f.aim, targets: given?.slice(0, 1) } }, { ...a, next: undefined });
                requireThat(first, "Нет первой цели");
                const rest = given?.slice(1);
                requireThat(!rest?.includes(first), "Повторная цель");
                if (a.next.a === "area" && a.next.shape.s === "sphere") {
                    const radius = amount(f, a.next.shape.size);
                    for (const id of rest ?? [])
                        requireThat(r.has(id) && apart(r, first, id) <= radius, "Цели слишком далеко друг от друга", "range");
                }
                const child = { ...f, origin: first, target: first, before: f, chosen: undefined, aim: { ...f.aim, targets: rest } };
                return [first, ...resolveAt(child, a.next)];
            }
            const usable = a.of.filter(x => x.a === "point" || candidates(f, x).length > 0);
            if (f.aim.point && !f.aim.targets?.length) {
                const point = usable.find(x => x.a === "point");
                if (point)
                    return resolveAt(f, point);
            }
            if (f.aim.targets?.length) {
                const option = usable.find(x => f.aim.targets.every(id => candidates(f, x).includes(id)));
                requireThat(option, "Цель не подходит");
                return resolveAt(f, option);
            }
            if (f.release && f.casting?.origin && !usable.some(x => x.a === "point")) {
                const option = usable.find(x => candidates(f, x).includes(f.target));
                return option ? resolveAt(f, option) : [];
            }
            if (usable.every(x => x.a === "creature" || x.a === "object" || x.a === "role")) {
                const ids = [...new Set(usable.flatMap(x => candidates(f, x)))];
                const targets = selectIds(f, ids, 1, 1);
                return resolveAt({ ...f, aim: { ...f.aim, targets } }, usable.find(x => candidates(f, x).includes(targets[0])));
            }
            const menu = usable.map((opt, i) => ({ id: String(i), name: opt.a === "point" ? "Место" : opt.a === "object" ? "Предмет" : "Существо" }));
            const ix = r.choose(f.by, f.part?.name ?? "Цель", menu, { source: f.entry && ref(f.entry) })[0];
            return resolveAt(f, usable[Number(ix)]);
        }
        case "creature":
        case "object": {
            const ids = candidates(f, a);
            if (!a.random)
                for (const id of f.aim.targets ?? []) {
                    // Причина видна только для предъявленной столом фигуры. Не различаем
                    // сопротивление, тайный тип и прочие скрытые условия.
                    if (ids.includes(id) || !r.has(id))
                        continue;
                    const u = r.actor(id);
                    if (u.dead && a.a === "creature" && !explicitDead(a.if))
                        reject("Цель мертва", "dead");
                    assertInRange(f, a, id);
                }
            const max = countTargets(f, a.count);
            if (f.release && f.casting?.origin && !f.aim.targets?.length)
                return ids.includes(f.target) ? [f.target] : [];
            const chosen = a.random && ids.length ? [ids[r.die(f.by, ids.length, "other", "Цель") - 1]] :
                selectIds(f, ids, f.change?.part?.metamagic && f.casting?.tweaks.some(t => t.targets) ? max : f.wait && ids.length > 1 ? 0 : a.min ?? 1, max, f.aim.targets, a.repeat);
            if (a.a === "object" && a.equipment && a.material && typeof a.what === "object" && a.what.kind === "item") {
                requireThat(chosen.length === 1, "Нужен один держатель");
                const holder = chosen[0];
                const bundle = equipment(f, r.actor(holder), a).flatMap(x => x.id ? [x.id] : []);
                requireThat(bundle.length, "Нет подходящего предмета");
                f.equipment = { holder, bundle };
            }
            else if (a.a === "object" && a.equipment && chosen.length === 1 && !r.actor(chosen[0]).object) {
                const holder = chosen[0], all = equipment(f, r.actor(holder), a);
                const labels = all.map(({ name }, i) => ({ id: String(i), name: all.filter(o => o.name === name).length > 1 ?
                        name + " " + (1 + all.slice(0, i).filter(o => o.name === name).length) : name }));
                const index = r.preview ? 0 : Number(r.choose(f.by, "Предмет", labels)[0]);
                f.equipment = { holder, item: all[index].id };
            }
            if (a.apart !== undefined)
                requireThat(chosen.every(id => chosen.every(v => apart(r, id, v) <= amount(f, a.apart))), "Цели слишком далеко друг от друга", "range");
            if (a.sizeCost)
                requireThat(chosen.reduce((s, id) => s + (a.sizeCost?.[sizeOf(r, r.actor(id))] ?? 1), 0) <= max, "Слишком много целей");
            let told = false;
            return chosen.filter(id => {
                if (r.actor(id).unknown)
                    return true;
                const scope = scopedTarget(f, id, a.a === "object");
                const failed = a.if?.find(c => {
                    const before = r.used.size;
                    if (testAll(scope, [c]))
                        return false;
                    // Мастер ответил уже после объявления, что слова не поняты или не годятся.
                    const asked = [...r.used].slice(before);
                    // Отказ самой цели в ответе или легендарном действии: ход уже идёт, отменять из-за него всю команду нельзя.
                    told = asked.some(key => key.includes("choose:gm/")) && !!f.spell && spoken(c) ||
                        !!(f.signal || f.before) && asked.some(key => key.includes("choose:" + id + "/"));
                    return true;
                });
                if (!failed)
                    return true;
                // XGE 86. Заклинание на неподходящую цель сотворено, ячейка потрачена, цель не затронута.
                if (told) {
                    r.notices.push({ kind: "tell", actor: f.by, to: id, name: "Цель не подходит" });
                    return false;
                }
                // Одно и то же объявление не должно служить проверкой тайного типа цели.
                if (r.actor(id).secretType && f.spell) {
                    if (f.part?.check?.check === "save" && a.if?.some(c => c.if === "type"))
                        r.notices.push({ kind: "save", actor: id, pass: true });
                    r.notices.push({ kind: "tell", actor: f.by, to: id, gm: true, name: "Цель не подходит" });
                    return false;
                }
                return reject("Цель не подходит");
            });
        }
        case "area":
        case "around":
        case "inside": {
            let p;
            if (a.a === "area") {
                // Часть нацелена на точку: область ложится на неё, а не на самого заклинателя.
                const aimed = a !== f.part?.at && f.part?.at?.a === "point" && f.target === f.by && typeof a.from === "object" && "kind" in a.from &&
                    same(a.from, roles.target) ? f.aim.area?.origin ?? f.spot ?? f.aim.point : undefined;
                p = aimed ?? (a.from === "self" ? origin(f) : typeof a.from === "object" && "kind" in a.from ?
                    r.actor(role(f, a.from)).position : pointFor(f, origin(f), range(f, a.from), false, false, f.aim.area?.origin ?? f.aim.point ?? f.aim.cells?.[0], false, !!f.aim.area));
                if (a === f.part?.at && (a.from === "self" || typeof a.from === "object" && "kind" in a.from)) {
                    if (f.aim.point)
                        requireThat(r.map.distance(f.aim.point, p) === 0, "Источник области перемещён", "range");
                    if (f.aim.area) {
                        const edge = f.aim.area.origin, size = wide(r, r.actor(a.from === "self" ? f.by : role(f, a.from)));
                        requireThat(edge.x >= p.x && edge.y >= p.y && edge.x <= p.x + size && edge.y <= p.y + size, "Источник области перемещён", "range");
                        p = edge;
                    }
                }
                f.aim = { ...f.aim, point: p };
                const shape = area(f, a.shape);
                if (shape.cells && a.from !== "self" && !(typeof a.from === "object" && "kind" in a.from)) {
                    const reach = range(f, a.from);
                    for (const cell of shape.cells)
                        requireThat(r.map.distance(origin(f), cell) <= reach && r.map.cover(origin(f), cell) !== "total", "Место недоступно", "range");
                }
            }
            let ids = candidates(f, a, p).filter(id => testAll({ ...f, target: id }, a.if));
            if (a.a !== "inside" && a.spare) {
                const spared = spare(f, ids, a.spare === "chosen" ? a.spare : amount(f, a.spare));
                ids = ids.filter(id => !spared.includes(id));
            }
            if (a.a === "area" && a.hpPool !== undefined) {
                // PHB 222 и 276. Запас бросается один на всю область, даже если в ней никого нет.
                let left = amount(f, a.hpPool);
                ids.sort((x, y) => r.actor(x).hp - r.actor(y).hp);
                ids = ids.filter(id => (left -= r.actor(id).hp) >= 0);
            }
            const limit = a.a !== "inside" && a.count !== undefined ? amount(f, a.count) : undefined;
            if (limit !== undefined || picking(f, a))
                ids = selectIds(f, ids, f.part?.at?.a === "either" && a === f.part.at.next ? 0 : 1, limit ?? ids.length, f.aim.targets);
            return ids;
        }
        default: return never(a);
    }
}
