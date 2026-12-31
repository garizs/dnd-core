import { samePoint } from "../geometry/grid.js";
import { validPoint } from "./arena.js";
import { seed } from "./frame.js";
import { amount } from "./numbers.js";
import { requireThat } from "./runtime.js";
import { canSee, center, pierces, pointDistance } from "./sources.js";
import { candidates, range } from "./targets.js";
import { actor } from "./world.js";
function strikeAt(f) {
    const a = f.part?.at;
    return a?.a === "either" ? a.of.find(one => one.a === "creature") : a;
}
export function canStrikePoint(f) {
    const a = strikeAt(f);
    return f.part?.check?.check === "attack" && a?.a === "creature" && !a.of && !a.sees && a.range !== "sight";
}
const persists = (steps) => !!steps?.some(s => s.do === "apply" && !s.to ||
    s.do === "when" && (persists(s.then) || persists(s.otherwise)) || s.do === "pick" && s.from.some(v => persists(v.do)));
/** Стол не ведёт каждый факел и булыжник. Указать клетку вместо фигуры можно там, где на самой вещи ничего не остаётся. */
export function looseObject(f) {
    const at = f.part?.at, a = at?.a === "either" ? at.of.find(one => one.a === "object") : at;
    return a?.a === "object" && !a.equipment && !a.minGold && !a.count && (a.what === undefined || typeof a.what === "string" && a.what !== "corpse") &&
        f.part?.check?.check !== "attack" && !persists(f.part?.do) && !persists(f.part?.anyway) ? a : undefined;
}
const matter = { metal: "металл", plant: "растение", water: "вода", earth: "земля", stone: "камень", wood: "дерево" };
export function objectPoint(f) {
    const { r, by, aim: { point, targets } } = f, a = looseObject(f);
    if (!a || !point || targets?.length || f.part?.at?.a === "either" && f.part.at.of.some(one => one.a === "point"))
        return f;
    const u = r.actor(by), at = { x: point.x, y: point.y, ...(point.z !== undefined && { z: point.z }) };
    requireThat(validPoint(point) && Number.isSafeInteger(point.x) && Number.isSafeInteger(point.y) &&
        pointDistance(r, u, at) <= range(f, a.range) && r.map.cover(u.position, at) !== "total" &&
        (!a.sees || r.map.sees(u.position, at, by)), "Место недоступно", "range");
    // PHB 272, 276. Невидимое силовое поле в этой клетке сперва надо увидеть.
    const here = r.state.active.flatMap(z => z.kind === "zone" && r.map.contains(z.area, center(r, z), at) ? [r.book.of("zone", z.ref)] : []);
    requireThat(!a.sees || pierces(r, by, r.map.distance(u.position, at)) || !here.some(z => z?.invisible), "Не видит эту цель");
    const states = ["empty", "open", "closed", "burning"].filter(k => a[k]);
    const flags = [...states, ...(a.material ? [a.material] : []), ...(a.what && a.what !== "any" ? [a.what] : [])];
    if (flags.length && !r.preview) {
        const names = { empty: "пустой предмет", open: "открытый предмет", closed: "закрытый предмет", burning: "открытый огонь",
            container: "сосуд", lock: "замок", rope: "верёвка", ...matter };
        requireThat(r.choose("gm", f.entry?.name ?? f.part.name, [{ id: "yes", name: "Здесь есть " + flags.map(k => names[k] ?? k).join(", ") },
            { id: "no", name: "Нет" }])[0] === "yes", "Там этого нет");
    }
    let id = "@object";
    while (r.has(id))
        id += "-";
    r.marker = actor(id, { name: "Предмет", position: at, object: true, type: "object", size: "tiny", noHp: true,
        flags: [...flags, ...(here.some(z => z?.madeOfForce) ? ["madeOfForce"] : [])] });
    f.target = id;
    f.aim = { ...f.aim, point: undefined, targets: [id] };
    return f;
}
/** PHB 194–195, В-55. Пока не бросили, ни прицел, ни цена не различают
 * пустую клетку и невидимую цель. Участок стены использует ту же атаку. */
export function strikePoint(f) {
    const { r, by, aim: { point, place, targets } } = f, a = strikeAt(f);
    if (place === undefined && (!point || a?.a !== "creature" || f.part?.check?.check !== "attack"))
        return f;
    // У явно указанной видимой цели точка не подменяет начало или конец
    // атаки. На столе протокол допускает либо клетку, либо имя.
    if (place === undefined && targets?.length && targets.every(t => canSee(r, by, t)))
        return f;
    requireThat(canStrikePoint(f) && a?.a === "creature" && !targets?.length && point && validPoint(point) &&
        Number.isSafeInteger(point.x) && Number.isSafeInteger(point.y), "Нужна одна клетка");
    const u = r.actor(by), distance = pointDistance(r, u, point);
    requireThat(distance > 0, "Выберите другую клетку");
    requireThat(distance <= (a.long ?? range(f, a.range)) &&
        r.map.cover(u.position, point) !== "total", "Место недоступно", "range");
    const at = { x: point.x, y: point.y, ...(point.z !== undefined && { z: point.z }) };
    let ac = 0;
    if (place !== undefined) {
        const z = r.alive(place);
        requireThat(z?.kind === "zone" && z.hp && r.map.contains(z.area, z.at, at) &&
            !z.gaps?.some(p => samePoint(p, at)) && (!z.pieces || z.pieces.some(p => p.cells.some(c => samePoint(c, at)))), "Нет целого участка");
        const body = r.book.of("zone", z.ref)?.body;
        requireThat(body, "Нет цели для удара");
        ac = amount({ ...seed(r, z.source), live: z, slot: z.slot }, body.ac);
    }
    else {
        const here = r.actors().filter(a => !a.dead && !a.object && pointDistance(r, a, at) === 0);
        requireThat(!here.some(a => canSee(r, by, a.id)), "Выберите видимую цель");
        if (!r.preview && here.length) {
            const possible = candidates(f, a);
            const who = here.find(a => possible.includes(a.id));
            if (who) {
                f.target = who.id;
                f.cell = { at, target: f.target, blind: true };
                return f;
            }
        }
    }
    // Объект нужен только расчёту атаки. Его нет ни в очереди, ни в сохранении.
    let id = "@aim";
    while (r.has(id))
        id += "-";
    r.marker = actor(id, { position: at, object: true, type: "object", ac, noHp: true });
    f.target = id;
    f.cell = { at, target: id, ...(place !== undefined ? { place } : { empty: true, blind: true }) };
    return f;
}
