import { cubeMiddle } from "../geometry/areas.js";
import { disturbances } from "./disturbance.js";
import { samePoint } from "../geometry/grid.js";
import { encounter, placeCells, reveal, withinSite } from "./sites.js";
import { apply, reaction, sides, conditions, damage, sum, times } from "../skills/kit/index.js";
import { chosenSide, compass, nearCells, straight, validPoint } from "./arena.js";
import { ref } from "./book.js";
import { letsThrough, planeLocked } from "./barriers.js";
import { freeSpot } from "./bodies.js";
import { testAll } from "./conditions.js";
import { strongest } from "./again.js";
import { askGuards, emit, fire, signal, via } from "./events.js";
import { frame, matches, seed, unitSource, role } from "./frame.js";
import { applyEffect, remove, sustain } from "./life.js";
import { amount } from "./numbers.js";
import { isTime, mark, prices } from "./price.js";
import { requireThat } from "./runtime.js";
import { apart, together, canSee, banned, center, inside, liveOn, mods, mustStay, spentOther, nearestCell, planeOf, pointDistance, skips, sources, wide } from "./sources.js";
import { perform } from "./steps.js";
import { candidates, leaps, pointFor, resolveAt, thisZone } from "./targets.js";
import { fall } from "./turns-manual.js";
import { attacks } from "./use.js";
import { allowance, numeric, statSpeed } from "./value.js";
import { never, own } from "./world.js";
function reach(r, who) {
    return r.actor(who).reachOverride ?? Math.max(5, ...attacks(r, who, "melee").map(a => a.blow?.range ?? (a.part?.at?.a === "creature" && typeof a.part.at.range === "number" ? a.part.at.range : 5)));
}
/** Игрок может задать привычку. Иначе бережём реакцию для
 * доступного заклинания. Та же функция определяет метку в личном виде. */
export function chaseHabit(r, u) {
    const choice = r.opportunities && own(r.opportunities.habits, u.id);
    if (choice)
        return choice;
    if (u.npc)
        return "auto";
    const other = sources(r, u).some(s => s.entry?.kind === "spell" && isTime(s.entry.cast, reaction) &&
        s.parts.some((p, i) => isTime(p.how, reaction) && prices(frame(r, s, p, i)).length > 0));
    return other ? "ask" : "auto";
}
function leaving(r, mover, other, event) {
    const mode = r.opportunities, guard = r.actor(other);
    if (!mode)
        return signal(r, "leavesReach", mover.id, other, event);
    if (mode.by !== "table" || mode.hidden.includes(other) || mode.hidden.includes(mover.id) ||
        !matches(seed(r, other), sides.foe, mover.id) || !guard.turn.reaction ||
        banned(r, other, "reaction") || !canSee(r, other, mover.id))
        return;
    const arms = attacks(r, other, "melee", mover.id);
    if (!mover.npc && !canSee(r, mover.id, other) || !arms.length) {
        r.notices.push({ kind: "tell", actor: other, to: mover.id, gm: true, name: guard.name + ": удар вслед вручную" });
        return;
    }
    const best = arms[Number(strongest(arms))];
    const weapon = best.blow?.weapon?.name ?? best.part.name;
    return signal(r, "leavesReach", mover.id, other, { ...event, intercept: { weapon },
        ...(chaseHabit(r, guard) === "auto" && { automatic: true }),
    });
}
/** PHB 236, 269. Вошедший с рабочей стороны выходит у другого конца, на ближайшей к нему свободной клетке. */
function passage(r, u, from, entered) {
    const board = { cols: 4096, rows: 4096 };
    for (const a of entered) {
        const z = r.has(u.id) && r.alive(a.key) && r.book.of("zone", a.ref);
        if (!z || !z.portalTo && !z.paired)
            continue;
        const exit = r.state.active.find((v) => v.kind === "zone" && v.key !== a.key && v.cast === a.cast &&
            (z.portalTo ? v.ref === ref(z.portalTo) : !!r.book.of("zone", v.ref)?.paired));
        const cells = placeCells(a);
        if (!exit || a.area.side && !chosenSide(a.area, center(r, a), from, cells))
            continue;
        const way = Math.max(0, cells.findIndex(c => samePoint(c, u.position))), out = placeCells(exit), at = out[Math.min(way, out.length - 1)] ?? center(r, exit);
        const spot = nearCells(exit.area, center(r, exit), 5, board).filter(p => freeSpot(r, p, u, false)).sort((p, q) => r.map.distance(at, p) - r.map.distance(at, q) ||
            Math.hypot(p.x - at.x, p.y - at.y) - Math.hypot(q.x - at.x, q.y - at.y))[0];
        if (spot && step(r, u, spot, "teleport", "walk", true))
            return;
    }
}
/** Землю вокруг себя портит само существо, пока держится его облик. */
function spoiled(r, u, at) {
    if (!r.state.active.some(a => a.kind === "effect" && r.book.of("effect", a.ref)?.mods.some(m => m.m === "aura" && m.mods.some(v => v.m === "difficult"))))
        return false;
    const here = u.position;
    u.position = at;
    try {
        return mods(r, u.id, "difficult").some(({ f }) => f.live?.kind !== "zone");
    }
    finally {
        u.position = here;
    }
}
function stepCost(r, id, at, way, occupied) {
    const u = r.actor(id);
    const terrain = way === "fly" ? [] : r.map.terrain(at, u.position, id);
    // PHB 274, MM. Свободный от магических пут не замечает и земли, испорченной магией.
    const free = (a) => a.origin.startsWith("spell:") && skips(r, id, "magicDifficult");
    const rough = occupied || spoiled(r, u, at) || r.sites?.some(s => s.rough && withinSite(r, s, id, at)) || terrain.includes("difficult") || r.state.active.some(a => {
        if (a.kind !== "zone" || !inside(r, a, id, at) || free(a))
            return false;
        const z = r.book.of("zone", a.ref);
        return z?.mods.some(m => m.m === "difficult" && (!m.if?.length || testAll({ ...frame(r, unitSource(r, u, z, a), undefined, 0), ground: at }, m.if)));
    });
    let multiplier = rough && !skips(r, id, "difficult") ? 2 : 1;
    for (const a of r.state.active) {
        if (a.kind !== "zone" || !inside(r, a, id, at))
            continue;
        const z = r.book.of("zone", a.ref);
        if (!z)
            continue;
        for (const mod of z.mods)
            if (mod.m === "costly" && (!mod.if?.length ||
                testAll({ ...frame(r, unitSource(r, u, z, a), undefined, 0), ground: at }, mod.if)))
                multiplier = Math.max(multiplier, mod.times);
    }
    const cost = multiplier + Number(!!mods(r, id, "crawl").length) + allowance(r, id, way).extra;
    const stride = r.map.stepDistance?.(!!u.turn.odd, u.position, at, id);
    return { cost: Math.ceil((stride?.feet ?? r.map.distance(u.position, at)) * cost), odd: stride?.odd };
}
/** PHB 226, 232. Запрет не пускает перенестись внутрь, Кабинет закрыт в обе стороны. */
function warded(r, a, id, p) {
    const z = r.book.of("zone", a.ref);
    if (!z?.blocks?.includes("teleport") || letsThrough(r, a, z, id, "teleport"))
        return false;
    const old = inside(r, a, id), now = inside(r, a, id, p);
    return now !== old && (now || !z.enterOnly);
}
function blocks(r, u, p, known = false, how = "own") {
    if (r.sites?.some(s => s.wall && !(known && s.hidden) && withinSite(r, s, u.id, p) && !withinSite(r, s, u.id)))
        return true;
    for (const a of r.state.active) {
        if (a.kind !== "zone")
            continue;
        const z = r.book.of("zone", a.ref);
        // PHB 236. Запертый внутри круга ходит по нему, но наружу не выйдет.
        if (z?.mods.some(m => m.m === "ban" && m.what.includes("leave")) && inside(r, a, u.id) && !inside(r, a, u.id, p)) {
            const f = frame(r, unitSource(r, u, z, a), undefined, 0, { key: "", at: "moved", actor: u.id, victim: u.id, movement: how });
            if (z.mods.some(m => m.m === "ban" && m.what.includes("leave") && testAll(f, m.if ?? [])))
                return true;
        }
        if (how === "teleport" && warded(r, a, u.id, p))
            return true;
        if (!z?.blocks?.includes("move") || letsThrough(r, a, z, u.id, "move", how))
            continue;
        const old = inside(r, a, u.id), now = inside(r, a, u.id, p);
        if (now && !old || z.shell && now !== old)
            return true;
    }
    return false;
}
/** Кого это существо несёт на себе или в себе: проглоченного, присосавшегося, взятое в руку. */
function aboard(r, id) {
    if (!r.state.active.some(a => a.kind === "effect" && r.book.of("effect", a.ref)?.mods.some(m => m.m === "carried")))
        return [];
    return r.actors().filter(v => v.id !== id && !v.dead && mods(r, v.id, "carried").some(({ mod, f }) => role(f, mod.by) === id));
}
/** Несут ли это существо. Само оно в это время никуда не идёт. */
const borne = (r, id) => mods(r, id, "carried").some(({ mod, f }) => role(f, mod.by) !== id);
/** Взятого в руку держат на своей клетке. */
const atCarrier = (r, id, to) => mods(r, id, "carried").some(({ mod, f }) => {
    const by = role(f, mod.by);
    return !!by && by !== id && r.has(by) && r.map.distance(r.actor(by).position, to) === 0;
});
/** Вредит ли клетка тому, кто в неё ступит: лава, яма, огонь. Скрытое место себя не выдаёт. */
function perilous(r, id, to) {
    const hurts = (steps) => !!steps?.some(s => s.do === "damage" || s.do === "try" && (hurts(s.then) || hurts(s.otherwise)) || s.do === "when" && (hurts(s.then) || hurts(s.otherwise)));
    if (!r.state.active.some(a => a.bearer === id && r.book.of("effect", a.ref)?.parts.some(p => [p.on ?? []].flat().some(h => h.at === "beforeDanger"))))
        return false;
    return !!r.sites?.some(s => !s.hidden && withinSite(r, s, id, to) && !withinSite(r, s, id) && hurts([...s.parts.step?.do ?? [], ...s.parts.turnStart?.do ?? [], ...s.parts.turnEnd?.do ?? []])) ||
        r.state.active.some(a => {
            const z = a.kind === "zone" && !a.hidden && r.book.of("zone", a.ref);
            return a.kind === "zone" && z && !z.hidden && inside(r, a, id, to) && !inside(r, a, id) &&
                z.parts.some(p => p.on && !p.by && [p.on].flat().some(h => ["entered", "turnStart", "turnEnd", "moved"].includes(h.at)) && hurts([...p.do ?? [], ...p.anyway ?? []]));
        });
}
export function step(r, u, to, how, way, mayStop, quiet = false, extra, passing = false) {
    const from = u.position, id = u.id;
    for (const s of r.sites ?? [])
        if (s.wall && s.hidden && withinSite(r, s, id, to) && !withinSite(r, s, id)) {
            reveal(r, id, s);
            return false;
        }
    if (!freeSpot(r, to, u, passing) && !atCarrier(r, id, to) || blocks(r, u, to, false, how) || how !== "teleport" && !r.map.path(from, to, id)?.length) {
        requireThat(mayStop || how !== "own", "Путь занят", "blocked");
        return false;
    }
    const occupied = passing && !freeSpot(r, to, u);
    const { cost, odd } = stepCost(r, id, to, way, occupied);
    const budget = () => extra ? cost <= extra.left : u.turn.moved + cost <= allowance(r, id, way).feet;
    const event = { from, to, movement: how, n: cost };
    const before = r.actors().filter(v => !v.object && !v.dead && v.id !== id).map(v => {
        const next = { ...u, position: to };
        return { other: v.id, distance: apart(r, id, v.id), after: r.map.distance(nearestCell(r, v, to), nearestCell(r, next, v.position)) };
    });
    if (how === "own" && perilous(r, id, to)) {
        // MM 181. Зачарованный бросает ещё до шага: устояв, он больше не обязан идти.
        fire(r, "beforeDanger", id, id, event);
        if (!r.has(id) || u.position !== from || !perilous(r, id, to))
            return false;
    }
    if (how === "own") {
        requireThat(mayStop || budget(), "Не хватает движения", "range");
        if (!budget() || banned(r, id, "move") || mustStay(r, id) || borne(r, id) || !extra && spentOther(r, id, "move"))
            return false;
        // PHB 2014, с. 290. Нельзя добровольно приблизиться к источнику страха.
        // Повторяем на каждой клетке: между двумя шагами возможна реакция.
        if (before.some(({ other, distance, after }) => after < distance && banned(r, id, "approach", undefined, other) && canSee(r, id, other))) {
            requireThat(mayStop, "Нельзя приблизиться", "blocked");
            return false;
        }
        if (!quiet) {
            // PHB 170. После Отхода обычного удара вслед нет, но «Страж» его не замечает.
            const spared = u.turn.disengaged || skips(r, id, "opportunity") ? true : undefined;
            const exits = [];
            for (const { other, distance, after } of before) {
                if (!r.has(other) || distance >= after)
                    continue;
                const feet = reach(r, other);
                if (distance <= feet && after > feet) {
                    const e = spared ? signal(r, "leavesReach", id, other, { ...event, spared }) : leaving(r, u, other, event);
                    if (e)
                        exits.push(e);
                }
            }
            if (r.opportunities && exits.length && !spared)
                askGuards(r, exits);
            const crawling = mods(r, id, "crawl").length;
            for (const exit of exits) {
                if (r.has(exit.victim) && emit(r, exit).stopped)
                    return false;
                if (!r.has(id) || u.dead || u.position !== from || banned(r, id, "move") || !budget() ||
                    !freeSpot(r, to, u, passing) || !crawling && mods(r, id, "crawl").length)
                    return false;
            }
        }
        if (!extra?.explore) {
            if (!u.turn.trail.length || r.map.distance(u.turn.trail.at(-1), from))
                u.turn.trail = [from];
            u.turn.trail.push(to);
            if (odd)
                u.turn.odd = true;
            else if (odd === false)
                delete u.turn.odd;
        }
        if (extra)
            extra.left -= cost;
        if (!extra || extra.debit)
            u.turn.moved += cost;
    }
    else
        u.turn.trail = [];
    const zones = r.state.active.filter((a) => a.kind === "zone" && a.follows !== id)
        .map(a => ({ a, was: inside(r, a, id), now: inside(r, a, id, to) })).filter(z => z.was !== z.now);
    const shells = r.state.active.flatMap(a => {
        const z = a.kind === "zone" && a.follows === id && r.book.of("zone", a.ref);
        return a.kind === "zone" && z && z.shell && z.blocks?.includes("move")
            ? [{ a, z, was: r.actors().filter(v => !v.object && !v.dead && v.id !== id).map(v => ({ id: v.id, inside: inside(r, a, v.id) })) }] : [];
    });
    const riders = how === "teleport" ? [] : aboard(r, id);
    u.position = to;
    // PHB 283. Диск стоит, пока хозяин рядом, а дальше держится на пределе позади него.
    for (const a of r.state.active)
        if (a.kind === "zone" && a.source === id && !a.follows) {
            const z = r.book.of("zone", a.ref);
            if (z?.followAt === undefined)
                continue;
            const reach = amount(frame(r, unitSource(r, u, z, a), undefined, 0), z.followAt);
            if (r.map.distance(a.at, to) <= reach || z.stepLimit !== undefined && Math.abs((to.z ?? 0) - (a.at.z ?? 0)) > amount(frame(r, unitSource(r, u, z, a), undefined, 0), z.stepLimit))
                continue;
            a.at = straight(a.at, to)?.find(p => r.map.distance(p, to) <= reach) ?? a.at;
        }
    for (const v of riders)
        if (r.has(v.id)) {
            const next = { ...v.position, x: v.position.x + to.x - from.x, y: v.position.y + to.y - from.y };
            if (!freeSpot(r, next, v, true) || !step(r, v, next, "force", "walk", true, true, undefined, true))
                v.position = { ...to };
        }
    disturbances(r);
    r.notices.push({ kind: "move", actor: id, amount: r.map.distance(from, to) });
    for (const { a, now } of zones.sort((a, b) => Number(a.now) - Number(b.now))) {
        if (!r.has(id) || !r.alive(a.key))
            continue;
        const c = r.state.clock;
        const repeat = now && c.marks.some(m => m.kind === "enter" && m.turn === c.turn && m.by === id && m.ref === a.key);
        if (now && !repeat)
            mark(r, "enter", id, undefined, a.key);
        fire(r, now ? "entered" : "left", id, id, { ...event, active: a, ref: a.ref, ...(repeat && { repeatEntry: true }) });
    }
    if (how !== "teleport")
        passage(r, u, from, zones.filter(z => z.now).map(z => z.a));
    // PHB 263. Хозяин сам провёл преграду сквозь существо, которого она не пропускает.
    for (const { a, z, was } of shells)
        for (const v of was)
            if (r.alive(a.key) && r.has(v.id)) {
                const now = inside(r, a, v.id);
                if (now !== v.inside && !letsThrough(r, a, z, v.id, "move"))
                    fire(r, now ? "entered" : "left", v.id, v.id, { movement: "force", active: a, ref: a.ref });
            }
    let found = false;
    if (r.sites?.length) {
        sustain(r);
        found = encounter(r, id, "step");
    }
    if (!r.has(id) || u.dead)
        return false;
    for (const { other, distance, after } of before) {
        if (!r.has(other) || !r.has(id) || after === distance)
            continue;
        if (after < distance) {
            const feet = reach(r, other);
            if (!extra?.explore && how === "own" && distance > feet && after <= feet)
                fire(r, "entersReach", id, other, event);
            fire(r, "near", id, other, { ...event, distance, after });
        }
        else
            fire(r, "leavesRadius", id, other, { ...event, distance, after });
    }
    if (r.has(id))
        fire(r, "moved", id, id, event);
    sustain(r);
    return !found && r.has(id) && !u.dead && u.position === to;
}
export function walk(r, id, p, way = "walk", quiet = false, path, extra) {
    const u = r.actor(id);
    requireThat(validPoint(p) && Number.isSafeInteger(p.x) && Number.isSafeInteger(p.y), "Нужна клетка");
    requireThat(!banned(r, id, "move") && !mustStay(r, id) && !borne(r, id) && (extra || !spentOther(r, id, "move")), "Не может двигаться", "blocked");
    const route = path ?? r.map.path(u.position, p, id);
    requireThat(route?.length && route.length <= 4096 && r.map.distance(route.at(-1), p) === 0, "Нет пути", "blocked");
    let prev = u.position, distance = 0;
    for (const [i, cell] of route.entries()) {
        const gap = r.map.distance(prev, cell);
        requireThat(Number.isSafeInteger(cell.x) && Number.isSafeInteger(cell.y) && validPoint(cell) && gap > 0 && gap <= 5 &&
            !!r.map.path(prev, cell, id)?.length && freeSpot(r, cell, u, i < route.length - 1) && !blocks(r, u, cell, true), "Нет пути", "blocked");
        distance += gap;
        prev = cell;
    }
    const own = allowance(r, id, way), price = distance * (1 + own.extra + Number(!!mods(r, id, "crawl").length));
    requireThat(extra ? distance <= extra.left : u.turn.moved + price <= own.feet, "Не хватает движения", "range");
    follow(r, u, p, route, way, quiet, extra);
}
function follow(r, u, p, route, way, quiet, extra, stopAtObstacle = false) {
    const id = u.id, start = u.position;
    if (fire(r, "moveStart", id, id, { movement: "own", from: u.position, to: p }).stopped)
        return;
    for (const [i, next] of route.entries()) {
        requireThat(r.map.distance(u.position, next) <= 5, "Разрыв пути");
        if (!step(r, u, next, "own", way, stopAtObstacle || i > 0, quiet, extra, !stopAtObstacle && i < route.length - 1))
            break;
    }
    if (r.has(id) && start !== u.position) {
        fire(r, "moveEnd", id, id, { movement: "own", to: u.position });
        for (const a of r.state.active.slice())
            if (a.expiry.some(t => t.moving === id))
                remove(r, a);
    }
}
/** Ближайшая к точке свободная клетка. */
function clearing(r, u, at) {
    for (let k = 0; k <= 64; k++)
        for (let y = -k; y <= k; y++)
            for (let x = -k; x <= k; x++) {
                const to = { ...at, x: at.x + x, y: at.y + y };
                if (Math.max(Math.abs(x), Math.abs(y)) === k && freeSpot(r, to, u))
                    return to;
            }
    return at;
}
/** Есть ли куда вернуться: свободная клетка в пределах дальности, которая подходит и не за преградой. */
function roomWithin(r, u, at, feet, suits) {
    const k = Math.floor(feet / 5);
    for (let y = -k; y <= k; y++)
        for (let x = -k; x <= k; x++) {
            const to = { ...at, x: at.x + x, y: at.y + y };
            if (r.map.distance(at, to) <= feet && freeSpot(r, to, u) && r.map.cover(at, to) !== "total" && suits(to))
                return true;
        }
    return false;
}
function collision(f, spec, feet, obstacle) {
    const count = Math.min(4096, Math.floor(feet / Math.max(1, amount(f, spec.per))));
    const dice = spec.dice;
    const hurt = count ? [damage(typeof dice === "object" && dice.n === "dice" ? { ...dice, count: times(dice.count, count) } :
            sum(...Array(count).fill(dice)), spec.type)] : [];
    // В стену ударяется только брошенный. Для другого существа
    // собственный спасбросок определяет и урон, и падение ничком.
    const frame = { ...f, roll: undefined, crit: undefined, half: undefined, blow: undefined };
    if (obstacle && !obstacle.object)
        perform(frame, [obstacle.id], {
            check: spec.save, do: spec.prone ? [...hurt, apply(conditions.prone)] : hurt,
        });
    else if (hurt.length)
        perform(frame, [f.target], { do: hurt });
}
/** PHB 251. Оболочку катят вместе с тем, кто внутри: прямо к точке и до первой преграды. */
export function carry(r, u, to) {
    for (const next of straight(u.position, to) ?? [])
        if (r.map.distance(u.position, next)) {
            if (!r.map.path(u.position, next, u.id)?.length || !freeSpot(r, next, u) || !step(r, u, next, "force", "walk", true))
                break;
        }
}
/** Раздаётся на новый размер туда, где есть место: новый квадрат накрывает прежний, ни на кого не ложится и не режется стеной (PHB 191).
 * was — прежняя ширина. Ответ «нет» оставляет фигуру где была, что с этим делать, решает позвавший. */
export function spread(r, u, was) {
    const now = wide(r, u), extra = now - was;
    if (extra <= 0 || planeOf(r, u.id) !== "material")
        return true;
    for (let y = 0; y <= extra; y++)
        for (let x = 0; x <= extra; x++) {
            const at = { ...u.position, x: u.position.x - x, y: u.position.y - y };
            if (!freeSpot(r, at, u) || r.map.holds?.(at, now) === false || blocks(r, u, at))
                continue;
            if (x || y)
                u.position = at;
            return true;
        }
    return false;
}
/** Стена, предмет или другое существо на клетках фигуры. */
export function crowded(r, u, at) {
    const w = wide(r, u), taken = r.actors().filter(a => a.id !== u.id && !a.dead && together(r, u.id, a.id));
    if (r.map.holds?.(at, w) === false)
        return true;
    for (let x = 0; x < w; x++)
        for (let y = 0; y < w; y++) {
            const cell = { ...at, x: at.x + x, y: at.y + y };
            if (!r.map.walkable(cell, u.id) || taken.some(a => pointDistance(r, a, cell) < 5))
                return true;
        }
    return false;
}
function obstacle(r, u, next) {
    if (blocks(r, u, next) || !r.map.path(u.position, next, u.id)?.length)
        return "wall";
    const actors = r.actors().filter(a => together(r, u.id, a.id));
    let hit;
    const w = wide(r, u);
    for (let x = 0; x < w; x++)
        for (let y = 0; y < w; y++) {
            const cell = { ...next, x: next.x + x, y: next.y + y };
            if (!r.map.walkable(cell, u.id))
                return "wall";
            hit ??= actors.find(a => a.id !== u.id && pointDistance(r, a, cell) < 5);
        }
    return hit;
}
/** Движение вдоль прямой. Карта проверяет только очередную клетку:
 * стена в конце линии не отменяет уже доступную часть пути. */
export function forceAlong(r, u, to, impact) {
    const from = u.position, line = straight(from, to);
    if (!line?.length || mods(r, u.id, "immune").some(x => x.mod.to === "moveByForce"))
        return false;
    for (const next of line) {
        if (!r.has(u.id))
            break;
        if (impact) {
            const hit = obstacle(r, u, next);
            if (hit) {
                if (hit === "wall")
                    for (const site of r.sites ?? []) {
                        if (site.wall && site.hidden && withinSite(r, site, u.id, next) && !withinSite(r, site, u.id))
                            reveal(r, u.id, site);
                    }
                collision(impact.f, impact.spec, r.map.distance(from, next), hit === "wall" ? undefined : hit);
                break;
            }
        }
        if (!step(r, u, next, "force", "walk", true))
            break;
    }
    return u.position !== from;
}
/** PHB 255. Сначала выбираем спутников и все места, затем совершаем
 * перенос. При неудаче одна и та же порция урона достаётся всей группе. */
function travelTogether(f, u, to, d) {
    const { r, by } = f, companions = d.companions, group = [u];
    if (companions) {
        const ids = candidates(f, companions).filter(id => id !== u.id && (canSee(r, by, id) || r.actor(id).side === u.side));
        const max = companions.a === "creature" ? amount(f, companions.count ?? 1) : ids.length;
        const asked = r.choose(by, f.part?.name ?? "Спутники", ids.map(id => ({ id, name: r.actor(id).name })), { kind: "target", min: 0, max });
        for (const id of asked) {
            const subject = r.actor(id);
            if (banned(r, id, "teleport") || companions.a === "creature" && !testAll({ ...f, target: id }, companions.if))
                continue;
            group.push(subject);
        }
    }
    const spots = [];
    const fits = (v, p) => freeSpot(r, p, v) && !blocks(r, v, p) &&
        spots.every(({ unit, dest }) => p.x + wide(r, v) <= dest.x || p.x >= dest.x + wide(r, unit) ||
            p.y + wide(r, v) <= dest.y || p.y >= dest.y + wide(r, unit));
    for (const v of group) {
        let dest;
        if (v === u) {
            if (fits(v, to))
                dest = to;
        }
        else {
            const w = wide(r, v), edge = wide(r, u);
            for (let dy = -w; dy <= edge && !dest; dy++)
                for (let dx = -w; dx <= edge && !dest; dx++) {
                    const p = { ...to, x: to.x + dx, y: to.y + dy };
                    if (fits(v, p))
                        dest = p;
                }
        }
        if (!dest) {
            if (d.blocked)
                perform({ ...f, roll: undefined, blow: undefined }, group.map(v => v.id), { do: d.blocked });
            else
                requireThat(false, "Место занято", "blocked");
            return;
        }
        spots.push({ unit: v, dest });
    }
    // XGE 149. До самого прыжка очертание области строим от исходного
    // места группы. Спасброски отдельные, а урон один на всю область.
    if (d.departure) {
        const source = { ...f, aim: {}, target: u.id, origin: u.id };
        const targets = resolveAt(source, d.departure.at).filter(id => !group.some(v => v.id === id));
        perform(source, targets, d.departure);
    }
    for (const { unit, dest } of spots)
        if (r.has(unit.id))
            step(r, unit, dest, "teleport", "walk", true);
}
/** Выйти или быть вытесненным из места. Без указанной дальности — на ближайшую свободную
 * клетку снаружи, а из нескольких сторон выбирает тот, кому это отдано правилом (PHB 232, 234, 276). */
function leavePlace(f, d, u, n, named) {
    const { r } = f, p = u.position;
    const places = named?.kind === "zone" ? [named] : f.live?.kind === "zone" && inside(r, f.live, u.id) ? [f.live] :
        r.state.active.filter((a) => a.kind === "zone" && inside(r, a, u.id) && (a.cast === (f.live?.cast ?? f.cast) || a.origin === f.live?.origin));
    const out = (c) => freeSpot(r, c, u) && !places.some(a => inside(r, a, u.id, c));
    if (d.way && d.spendsMovement && banned(r, u.id, "move"))
        return;
    let to;
    if (n > 5) {
        if (!places.length && !freeSpot(r, p, u))
            return;
        to = r.point(u.id, f.part?.name ?? "Выйти", p, n, wide(r, u));
        requireThat(validPoint(to) && out(to), "Место занято", "blocked");
    }
    else {
        if (!places.length && !n && out(p))
            return;
        for (let k = 1; k <= 64 && !to; k++) {
            const cells = [];
            for (let x = -k; x <= k; x++)
                for (let y = -k; y <= k; y++)
                    if (Math.max(Math.abs(x), Math.abs(y)) === k && out({ ...p, x: p.x + x, y: p.y + y }))
                        cells.push({ ...p, x: p.x + x, y: p.y + y });
            if (!cells.length)
                continue;
            const far = (c) => Math.hypot(c.x - p.x, c.y - p.y), near = Math.min(...cells.map(far));
            const list = cells.filter(c => far(c) === near);
            const chooser = d.direction === "chosen" ? f.by : u.id;
            const pick = list.length === 1 ? "0" : r.choose(chooser, d.direction === "chosen" ? f.entry?.name ?? "Вытеснить" : f.part?.name ?? "Выйти", list.map((c, i) => ({ id: String(i), name: compass[Math.round(Math.atan2(c.x - p.x, p.y - c.y) / (Math.PI / 4) + 8) % 8] })), d.direction === "chosen" ? { target: u.id } : {})[0];
            to = list[Number(pick)];
        }
    }
    if (!to)
        return;
    const feet = r.map.distance(p, to) * (d.way === "swim" && !(u.speed.swim) ? 2 : 1);
    if (d.spendsMovement) {
        if (feet > Math.max(0, numeric(r, statSpeed("walk"), u.id) - u.turn.moved))
            return;
        u.turn.moved += feet;
    }
    step(r, u, to, "teleport", "walk", true);
}
export function move(f, d, selection = f) {
    const { r, target } = f, u = r.actor(target);
    const way = d.way ?? "walk";
    const n = d.feet === "any" ? Infinity : d.feet === "speed" ? allowance(r, target, way).feet :
        d.feet === "half" ? Math.floor(numeric(r, statSpeed(way), target) / 2) : amount(f, d.feet);
    const p = u.position;
    const by = d.near && role(selection, d.near), beside = by && by !== target && r.has(by) ? r.actor(by) : undefined;
    const from = d.of && typeof d.of !== "string" && d.of.kind === "role" ? role(selection, d.of) : beside && (d.how === "beside" || d.how === "approach") ? beside.id : f.by;
    const of = d.of;
    const zone = of === "this" ? thisZone(f) : of && typeof of !== "string" && of.kind === "zone"
        ? r.state.active.find(z => z.kind === "zone" && z.ref === ref(of) && z.source === f.source) : undefined;
    const area = of === "area" ? f.aim.area : undefined, half = area?.kind === "cube" ? cubeMiddle(area.size, area.angle) : { x: 0, y: 0 };
    const base = area ? { x: area.origin.x + half.x - .5, y: area.origin.y + half.y - .5 } : zone?.kind === "zone" ? center(r, zone) : r.actor(from).position;
    const impact = d.collision && { f, spec: d.collision };
    // Восемь равновероятных направлений сетки: от севера по часовой стрелке.
    // Кость здесь выбирает соседнюю клетку, как в PHB, с. 224 (Смятение).
    if (d.direction === "random" && (d.how === "walk" || d.how === "push")) {
        const own = d.how === "walk";
        if (n < 5 || (own && banned(r, target, "move")))
            return;
        const who = own ? target : f.by;
        const title = f.part?.name ?? "Направление";
        const face = d.directionDie ? amount(f, d.directionDie, { who, purpose: "other", title }) : r.die(who, 8, "other", title);
        const delta = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][face - 1];
        requireThat(delta, "Нет такого направления");
        const count = Math.min(Math.floor(n / 5), 4096);
        const to = { ...p, x: p.x + delta[0] * count, y: p.y + delta[1] * count };
        if (!own)
            forceAlong(r, u, to, impact);
        else
            follow(r, u, to, straight(p, to), way, d.quiet ?? false, undefined, true);
        return;
    }
    if (d.direction === "chosen" && d.how === "push") {
        // Точка приказа уже ушла на само место: куда толкнуть, спрашиваем отдельно.
        const spent = f.part?.at?.a === "point" || f.part?.do?.some(s => s.do === "shift");
        forceAlong(r, u, pointFor(spent ? { ...f, aim: { ...f.aim, point: undefined } } : f, p, n), impact);
        return;
    }
    // Каким должно быть новое место: проверяем так, будто цель уже стоит там.
    const suits = (to) => {
        if (!d.where)
            return true;
        const was = u.position;
        u.position = to;
        try {
            return testAll({ ...f, spot: to }, d.where);
        }
        finally {
            u.position = was;
        }
    };
    const push = (away) => {
        if (mods(r, target, "immune").some(x => x.mod.to === "moveByForce"))
            return;
        // Направление от ближайшей клетки толкающего к ближайшей клетке цели, а не ближайшая
        // из восьми сторон: стоящего вровень с широким телом сносит прямо, а не за край карты.
        // От места на поле считаем по центрам. При притяжении к точке не проскакиваем сквозь неё.
        const side = wide(r, u), spot = area || zone, sourceWidth = area || zone?.kind === "zone" ? 1 : wide(r, r.actor(from));
        const offset = (side - sourceWidth) / 2;
        const gap = (at, by) => at >= by + sourceWidth ? at - by - sourceWidth + 1 : at + side <= by ? at + side - 1 - by : 0;
        let dx = spot ? p.x - base.x + offset : gap(p.x, base.x), dy = spot ? p.y - base.y + offset : gap(p.y, base.y);
        if (!dx && !dy) {
            dx = p.x - base.x + offset;
            dy = p.y - base.y + offset;
        }
        const span = Math.max(Math.abs(dx), Math.abs(dy));
        if (!span)
            return;
        const steps = Math.min(Math.floor(n / 5), away < 0 ? Math.ceil(span) : 4096, 4096);
        for (let i = 1; i <= steps; i++) {
            const next = { ...p, x: Math.round(p.x + i * away * dx / span), y: Math.round(p.y + i * away * dy / span) };
            if (!(d.spendsMovement ? step(r, u, next, "own", "walk", true, d.quiet) : step(r, u, next, "force", "walk", true)))
                break;
        }
    };
    switch (d.how) {
        case "push":
        case "flee":
            push(1);
            break;
        case "pull":
        case "approach":
            push(-1);
            break;
        case "drop":
            if (!liveOn(r, target, conditions.prone))
                applyEffect({ ...f, focus: undefined }, { do: "apply", what: conditions.prone });
            break;
        case "stand": {
            const prone = liveOn(r, target, conditions.prone);
            if (prone && !banned(r, target, "stand"))
                remove(r, prone);
            break;
        }
        case "fall":
            if (p.z)
                fall(r, target, { feet: p.z });
            break;
        case "up":
        case "down": {
            // Свой подъём и спуск идут из движения хода. Сколько не хватило, столько и не пройдено.
            const own = allowance(r, target, way), left = d.spendsMovement ? Math.floor(Math.max(0, own.feet - u.turn.moved) / (1 + own.extra) / 5) * 5 : Infinity;
            const feet = Math.min(n, left, d.how === "down" ? p.z ?? 0 : Infinity), z = (p.z ?? 0) + feet * (d.how === "up" ? 1 : -1);
            requireThat(suits({ ...p, z }), "Место недоступно", "range");
            if (d.spendsMovement) {
                requireThat(feet > 0, "Не хватает движения", "range");
                u.turn.moved += feet * (1 + own.extra);
            }
            step(r, u, { ...p, z }, "force", "fly", true);
            if (!z)
                fire(r, "landed", target, target, via(f));
            break;
        }
        case "swap": {
            const other = r.actor(from);
            [u.position, other.position] = [other.position, u.position];
            fire(r, "moved", target, target, { movement: "teleport", from: p, to: base });
            fire(r, "moved", from, from, { movement: "teleport", from: base, to: p });
            break;
        }
        case "plane":
            if (!planeLocked(r, target))
                u.plane = "away";
            break;
        case "outside":
            leavePlace(f, d, u, n, zone);
            break;
        case "back":
        case "teleport":
        case "beside":
        case "slide":
        case "between":
        case "across":
        case "walk": {
            if (d.how === "back")
                delete u.plane;
            if (d.how === "teleport" && banned(r, target, "teleport"))
                return;
            if (d.how === "walk" && (n < 5 || banned(r, target, "move")))
                return;
            const origin = d.how === "beside" ? base : p;
            // TCE 112. Выталкивает только того, кто кончил ход внутри предмета или другого существа.
            const own = d.how === "beside" && by === target;
            if (own && !crowded(r, u, p))
                return;
            if (d.how === "slide" && typeof d.direction === "string" && d.direction !== "chosen" && d.direction !== "random") {
                const steps = Math.floor(n / 5);
                const x = d.direction === "east" ? steps : d.direction === "west" ? -steps : 0;
                const y = d.direction === "south" ? steps : d.direction === "north" ? -steps : 0;
                forceAlong(r, u, { ...p, x: p.x + x, y: p.y + y });
                return;
            }
            const home = d.toZone && r.state.active.find((a) => a.kind === "zone" && a.ref === ref(d.toZone) && a.source === f.source);
            // «К нему» — на свободную клетку в 5 футах от названного.
            const close = !home && d.how !== "beside" && beside;
            // PHB RU, с. 238. Вернуться некуда: вокруг тесно или он ослеп и места не видит. Встаёт на ближайшей свободной клетке сам.
            const lost = d.how === "back" && n > 0 && n <= 60 && !home && !close && !f.aim.point && !roomWithin(r, u, origin, n, suits);
            const to = home ? clearing(r, u, center(r, home)) : lost ? clearing(r, u, origin) : close ? pointFor(f, d.how === "teleport" ? close.position : origin, d.how === "teleport" ? 5 * wide(r, close) : n, true, d.sees) : pointFor(f, origin, n, d.free || own, d.sees, f.aim.point, f.part?.at?.a === "point" && (f.part.at.through || leaps(f, f.part.at.sees)));
            requireThat(!close || pointDistance(r, close, to) <= 5 && (d.how !== "teleport" || r.map.distance(p, to) <= n), "Место недоступно", "range");
            if (d.how === "teleport" && r.state.active.some(a => a.kind === "zone" && warded(r, a, target, to))) {
                requireThat(f.signal, "Перенестись туда нельзя", "blocked");
                return;
            }
            requireThat(lost || suits(to), "Место недоступно", "range");
            if (d.how === "teleport" && (d.companions || d.blocked))
                return travelTogether(f, u, to, d);
            if (d.how === "walk") {
                if (r.map.distance(p, to) === 0)
                    return;
                walk(r, target, to, way, d.quiet, undefined, d.spendsMovement ? undefined : { left: n });
            }
            else if (d.how === "slide")
                forceAlong(r, u, to);
            else
                step(r, u, to, "teleport", "walk", true);
            break;
        }
        default: never(d.how);
    }
}
