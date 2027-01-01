import { auto, stats, abilities, sizes, roles } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { clone } from "./changes.js";
import { fire, via } from "./events.js";
import { role, selected } from "./frame.js";
import { numeric } from "./value.js";
import { attach, bind, comeBack, forgetActor, isImmune, remove } from "./life.js";
import { spread } from "./motion.js";
import { body, monster } from "./library.js";
import { amount, sizeIndex } from "./numbers.js";
import { banned, mods, pointDistance, sizeOf, together, tuning, wide, widthOf } from "./sources.js";
import { pointFor, range } from "./targets.js";
import { actor } from "./world.js";
import { requireThat, Run } from "./runtime.js";
import { reborn } from "./heroBuild.js";
import { joinInitiative } from "./initiative.js";
import { beforeInitiative } from "./price.js";
export function forms(f, filter) {
    const max = Math.min(filter.maxCr === undefined ? Infinity : amount(f, filter.maxCr), ...tuning(f, [f.entry], "maxCr").map(n => amount(f, n)));
    const min = filter.minCr === undefined ? 0 : amount(f, filter.minCr);
    return [...f.r.book.creatures.values()].filter(t => (!filter.one || filter.one.some(s => ref(s) === t.species))
        && (!filter.types || filter.types.some(u => u.id === t.type))
        && (!filter.kinds || filter.kinds.some(v => t.kinds.includes(v.id)))
        && !filter.notKinds?.some(v => t.kinds.includes(v.id))
        && (!filter.maxSize || sizeIndex(t.size) <= filter.maxSize.step)
        && (!filter.noFly || !t.speed.fly) && (!filter.noSwim || !t.speed.swim) && (t.cr ?? 0) <= max && (t.cr ?? 0) >= min);
}
function selectForm(f, list, gm = false) {
    const options = list.map(t => ({ id: t.species, name: t.name }));
    const key = f.aim.form ?? f.r.choose(gm ? "gm" : f.by, f.part?.name ?? "Существо", options, gm ? {} : { source: f.entry && ref(f.entry) })[0];
    const t = list.find(t => t.species === key);
    requireThat(t, "Этот облик недоступен");
    return t;
}
const fields = ["magic", "name", "species", "type", "kinds", "size", "alignment", "cr", "level", "prof", "scores", "saves", "skills", "trained",
    "expertise", "casting", "spellAttack", "spellDc", "ac", "speed", "senses", "hitDie", "maxHp", "hpOverride", "known", "build", "hp", "temp", "dead",
    "stable", "success", "failed", "diedAt"];
function snapshot(u) {
    return clone(Object.fromEntries(fields.filter(k => Object.hasOwn(u, k)).map(k => [k, u[k]])));
}
function replace(u, after) {
    for (const key of fields)
        Reflect.deleteProperty(u, key);
    Object.assign(u, clone(after));
}
/** У смены внешности нет второго запаса хитов. При обратной смене сохраняются
 * полученные раны и результат спасбросков, включая смерть в этом облике. */
export function restore(r, a) {
    if (!r.has(a.bearer))
        return;
    const u = r.actor(a.bearer), form = r.book.of("form", a.ref);
    const after = { ...a.before };
    if (u.dead || form && (form.keeps?.includes("hp") || !form.whole && form.hp === undefined && !form.bodyOf)) {
        const life = { hp: u.hp, temp: u.temp, success: u.success, failed: u.failed,
            dead: u.dead, stable: u.stable, stableUntil: u.stableUntil, diedAt: u.diedAt };
        Object.assign(after, life);
    }
    replace(u, after);
}
// У карты два разных выбора. Первый определяет правила смены облика, второй —
// конкретное тело из разрешённой части бестиария. Поданный номер проверяем ровно
// в том списке, которому он принадлежит.
function offeredForm(f, species) {
    const { r } = f, supplied = f.aim.form;
    const choices = species && r.book.creatures.get(species)?.card?.forms;
    requireThat(choices && choices.length, "Нет доступного облика");
    const options = choices.map(form => {
        const bodies = form.from && forms(f, form.from).filter(t => !form.minSize || sizeIndex(t.size) >= form.minSize.step);
        return { form, bodies };
    }).filter(x => !x.bodies || x.bodies.length);
    const given = supplied && r.book.creatures.has(supplied) ? supplied : undefined;
    const fits = given ? options.filter(x => x.bodies?.some(t => t.species === given)) : options;
    const id = (given ? undefined : supplied) ?? r.choose(f.by, "Облик", fits.map(x => ({ id: ref(x.form), name: x.form.name })))[0];
    const option = fits.find(x => ref(x.form) === id);
    requireThat(option, "Нет такого облика");
    const body = option.bodies && selectForm({ ...f, aim: { ...f.aim, form: given } }, option.bodies);
    return { form: option.form, body };
}
export function transform(f, d) {
    const { r, target } = f;
    if (banned(r, target, "changeForm"))
        return;
    const who = r.actor(target);
    const prior = r.state.active.find((a) => a.kind === "form" && a.bearer === target);
    const offer = d.what === "offered" ? offeredForm(f, prior?.before.species ?? who.species) : undefined;
    const choice = d.what === "offered" ? undefined : d.what.kind === "choice" ? selected(f, d.what) : d.what;
    const option = offer?.form;
    const def = option ?? (choice && r.book.of("form", ref(choice)));
    const fixed = choice && r.book.creatures.get(ref(choice));
    if (f.release?.form && def?.from && !forms(f, def.from).some(t => t.species === f.release.form))
        return;
    const t = offer ? offer.body : fixed ?? (def?.from ? selectForm(f, forms(f, def.from)) : undefined);
    requireThat(def || t, "Облик не найден");
    if (prior)
        remove(r, prior);
    const before = snapshot(who), was = wide(r, who);
    // Видимость другого существа не даёт его параметры. Целиком тело заменяют
    // превращение и формы с явно перенесёнными характеристиками.
    const borrowed = t && (!option || option.whole || option.keeps?.length) ? t : undefined;
    const after = borrowed ? { ...clone(body(borrowed)), hp: borrowed.maxHp, temp: 0, success: 0, failed: 0 } :
        def?.bodyOf ? snapshot(r.actor(role(f, def.bodyOf))) : clone(before);
    if (def?.hp !== undefined)
        after.hp = after.maxHp = amount(f, def.hp);
    if (def?.ac !== undefined)
        after.ac = amount(f, def.ac);
    if (def?.size)
        after.size = def.size.id;
    const race = def?.race && (def.race.kind === "choice" ? selected(f, def.race) : def.race);
    if (race) {
        const body = reborn(after.build ?? {}, race.id, def.subrace?.id);
        after.build = body.build;
        if (body.speed)
            after.speed = { ...after.speed, walk: body.speed };
    }
    inherit(before, after, def);
    if (option) {
        const original = before.species && r.book.creatures.get(before.species)?.card;
        const replaced = new Set(original ? original.actions.map(ref) : []);
        const granted = [...option.actions, ...option.keepFeatures ?? []];
        for (const skill of option.ifAvailable ?? [])
            if (borrowed?.card?.actions.includes(skill))
                granted.push(skill);
        const acquired = new Set(borrowed?.known ?? []);
        const keep = after.known.filter(k => acquired.has(k) || !replaced.has(k));
        if (option.legendary === false && borrowed?.card?.legendaryResistance) {
            const index = keep.indexOf(ref(borrowed.card.legendaryResistance.skill));
            if (index >= 0)
                keep.splice(index, 1);
        }
        after.known = Array.from(new Set([...keep, ...granted.map(ref)]));
        if (!borrowed && t && !option.size)
            after.size = t.size;
        if (option.speeds)
            after.speed = { ...option.speeds };
        if (option.keepsSenses || option.senses)
            after.senses = { ...(option.keepsSenses ? before.senses : {}), ...option.senses };
    }
    const a = { ...bind(f, def ?? t.card.creature, target, d.lasts, d), kind: "form", before,
        into: t?.species ?? ref(def) };
    replace(who, after);
    if (!attach(f, a))
        return replace(who, before);
    // Крупному телу нужно своё место (PHB 191). Выбранный облик в тесноте не принимают, а случившийся сам собой сдвигает на ближайшее свободное.
    if (r.has(target) && !spread(r, who, was)) {
        requireThat(f.part?.how === auto, "Облику не хватает места", "blocked");
        comeBack(r, who);
    }
    // Сниженный максимум (истощение, вытянутая жизнь) остаётся на существе и в новом теле.
    if (!who.unknown && !who.noHp && who.scores.con !== undefined)
        who.hp = Math.min(who.hp, numeric(r, stats.maxHp, target));
}
function created(f, what, id, position) {
    const { r, by } = f, master = r.actor(by);
    const base = what.like && r.book.creatures.get(ref(what.like));
    const u = base ? monster(base, id, master.side, position) : actor(id, { side: master.side, position, npc: true });
    u.name = what.name;
    if (what.type)
        u.type = what.type.id;
    if (what.size)
        u.size = what.size.id;
    if (what.scores)
        u.scores = Object.fromEntries(Object.keys(abilities).map((k, i) => [k, amount(f, what.scores[i])]));
    if (what.bodiless) {
        u.object = true;
        u.flags = ["bodiless"];
    }
    else {
        u.ac = amount(f, what.ac);
        u.maxHp = u.hp = amount(f, what.hp);
    }
    if (what.speed)
        u.speed = Object.fromEntries(Object.entries(what.speed).map(([k, n]) => [k, amount(f, n)]));
    return u;
}
/** PHB 191. Пройти сквозь дружественное существо можно. Закончить
 * на нём путь по своей воле нельзя. Реакция или ловушка может прервать шаг. */
/** Входит ли в чужое место своим умением: рой и стихия в нём и остаются, полурослик и призрак только проходят (SRD 5.1, с. 5, 305–307, 308, 337, 389). */
export const entering = (r, id, other, passing = false) => mods(r, id, ["ignore", "ghost"], undefined, other).some(({ mod }) => mod.m === "ghost" ? passing : mod.what === "creatures" || passing && mod.what === "passing");
export function freeSpot(r, p, u, passing = false) {
    const w = wide(r, u);
    for (let x = 0; x < w; x++)
        for (let y = 0; y < w; y++) {
            const cell = { ...p, x: p.x + x, y: p.y + y };
            if (!r.map.walkable(cell, u.id) || r.actors().some(v => !v.object && v.id !== u.id && together(r, u.id, v.id) && !!r.map.offstage?.(v.id) === !!r.map.offstage?.(u.id) &&
                pointDistance(r, v, cell) < 5 && !(!v.dead && entering(r, u.id, v.id, passing)) && !(passing && (v.dead || v.side === u.side ||
                Math.abs(sizeIndex(sizeOf(r, v)) - sizeIndex(sizeOf(r, u))) >= 2))))
                return false;
        }
    return true;
}
/** Какого размера тела встают на названное место: призванный или сам переносящийся. Выбор существа ещё впереди — размеров несколько. */
export function landing(f, steps = f.part?.do) {
    const { r } = f, size = (x) => r.book.creatures.get(ref(x))?.size ?? r.book.of("being", ref(x))?.size?.id ?? "medium";
    return (steps ?? []).flatMap((d) => {
        switch (d.do) {
            case "summon": {
                if (d.fromTarget || d.instead)
                    return [];
                if (d.size && d.size !== "smaller")
                    return [widthOf(d.size.id)];
                const { what } = d, one = what.kind === "choice" && selected(f, what);
                const sizes = what.kind === "fromBook" ? forms(f, what).map(t => t.size) : (what.kind !== "choice" ? [what] : one ? [one] : what.from).map(size);
                return [...new Set(sizes.map(widthOf))];
            }
            case "move": {
                const id = ["teleport", "slide"].includes(d.how) && !d.near ? d.to ? role(f, d.to) : f.target : "";
                return r.has(id) ? [wide(r, r.actor(id))] : [];
            }
            case "when":
            case "try": return landing(f, [...d.then, ...d.otherwise ?? []]);
            case "pick": return d.from.flatMap(x => landing(f, x.do));
            default: return [];
        }
    });
}
/** Помещается ли тело такой стороны, начиная с этой клетки. Тот, кто переносится сам, себе не мешает. */
export function roomAt(f, p, width) {
    const { r, by } = f, moved = new Set(f.part?.do?.flatMap(d => d.do === "move" ? [d.to ? role(f, d.to) : f.target] : []));
    for (let x = 0; x < width; x++)
        for (let y = 0; y < width; y++) {
            const cell = { ...p, x: p.x + x, y: p.y + y };
            if (!r.map.walkable(cell, by) || r.actors().some(a => !a.object && !moved.has(a.id) && together(r, by, a.id) && pointDistance(r, a, cell) < 5))
                return false;
        }
    return true;
}
export function summon(f, d) {
    const { r, by } = f, owner = r.actor(by), order = r.state.clock.order;
    const count = amount(f, d.count ?? 1);
    requireThat(count <= 100, "Слишком много существ");
    if (d.single)
        for (const old of r.state.active.slice())
            if (old.kind === "being" && old.source === by && old.origin === (f.entry && ref(f.entry)))
                remove(r, old);
    const anchor = f.release && f.casting?.origin;
    const quarry = anchor ? f.target : d.quarry && role(f, d.quarry);
    // PHB 264. Стая зовётся одним видом, выбирают его один раз.
    const group = d.what.kind === "fromBook" ? selectForm(f, forms(f, d.what), d.what.by === "gm") : undefined;
    const shrunk = d.size === "smaller" ? Object.values(sizes).find(s => s.step === Math.max(0, sizeIndex(sizeOf(r, owner)) - 1)).id : d.size?.id;
    if (d.instead)
        owner.plane = "aside";
    let first;
    const joins = [], rolls = d.turn === "own" && !beforeInitiative(r) && f.part?.how.kind !== "long";
    for (let i = 0; i < count; i++) {
        const chosen = d.what.kind === "choice" ? selected(f, d.what) : d.what;
        requireThat(chosen, "Нужен выбор существа");
        const t = group ?? ("id" in chosen ? r.book.creatures.get(ref(chosen)) : selectForm(f, forms(f, chosen), chosen.by === "gm"));
        const being = "id" in chosen ? r.book.of("being", ref(chosen)) : undefined;
        const serial = r.serial("summon"), id = r.map.actorId?.(serial) ?? serial;
        requireThat(id && !r.has(id) && !(id in Object.prototype), "Номер занят");
        const base = anchor ?? (f.part?.at?.a === "area" && f.aim.point ? f.aim.point : d.near ? r.actor(role(f, d.near)).position : owner.position);
        const at = f.part?.at;
        let radius = anchor ? 5 : d.range !== undefined ? range(f, d.range) : at?.a === "point" ? range(f, at.range) : 5;
        if (count === 1)
            requireThat(!f.aim.cells?.length, "Достаточно одной точки");
        const size = shrunk ?? t?.size ?? being?.size?.id ?? "medium";
        // Дальность в книге не названа: встаёт рядом, а если вокруг тесно, на ближайшем свободном месте. Иначе на вопрос «куда» нет ответа.
        if (!anchor && d.range === undefined && at?.a !== "point")
            while (radius < 60 && !nearest(r, base, size, base, radius))
                radius += 5;
        // Место называют первому, остальные встают вокруг него сами.
        const own = d.instead ? inside(r, owner, size) : undefined;
        const beside = own ?? (i && !anchor && !f.aim.cells?.[i] && first ? nearest(r, first, size, base, radius) : undefined);
        // Оживший предмет или труп встаёт на своём же месте, а сам уходит с поля, пока чары держатся.
        const was = d.fromTarget && r.has(f.target) && (r.actor(f.target).object || r.actor(f.target).dead) ? r.actor(f.target) : undefined;
        if (was)
            was.plane = "aside";
        // PHB 286. Бесплотный двойник появляется там же, где стоит хозяин.
        const same = d.range === 0 && !!d.near && being?.bodiless;
        const p = was ? { ...was.position } : same ? { ...base } : beside ?? (anchor || d.under === "gm" ? pointFor(f, base, radius, true, false, r.point("gm", "Место призыва", base, radius, widthOf(size))) :
            pointFor(f, base, radius, true, at?.a === "point" && at.sees, (i ? f.aim.cells?.[i] : f.aim.point) ?? r.point(by, f.part?.name ?? "Место", base, radius, widthOf(size))));
        first ??= p;
        const blank = "id" in chosen && "custom" in chosen && chosen.custom ? chosen : undefined;
        const template = being ?? t?.card?.creature ?? blank;
        requireThat(template, "Нет карточки призыва");
        // В книге есть имя и срок, но нет карточки. До решения мастера
        // у фигуры нет чисел, собственного листа и автоматических бросков.
        const u = t ? monster(t, id, owner.side, p) : being ? created(f, being, id, p) :
            actor(id, { name: template.name, side: owner.side, position: p, type: "", noHp: true, external: true,
                hp: 0, maxHp: 0, scores: {}, speed: {}, level: 0, secretType: true });
        // Половина разделившегося сама по себе: хозяина у неё нет и срока тоже.
        if (!d.instead)
            u.summonedBy = by;
        if (!anchor && d.under === "me")
            u.controller = by;
        if (shrunk)
            u.size = shrunk;
        // PHB 240. Дух в облике зверя сам уже не зверь.
        const nature = d.asType && (d.asType.kind === "choice" ? selected(f, d.asType) : d.asType);
        if (nature)
            u.type = nature.id;
        requireThat(u.object || same || freeSpot(r, p, u), "Существу не хватает места", "blocked");
        if (anchor || d.hostile)
            u.side = "hostile:" + by;
        u.initiative = owner.initiative;
        r.state.actors[id] = u;
        f.summoned = id;
        for (const v of r.state.active)
            if (v.cast === f.cast && v.source === by && v.kind === "effect" && v.bearer === by)
                v.summoned ??= id;
        // Прибавка бывает к его собственным хитам, поэтому он уже должен стоять на поле.
        if (d.hp !== undefined)
            u.maxHp = u.hp = amount(f, d.hp);
        if (d.instead) {
            if (rolls)
                joins.push(id);
            r.notices.push({ kind: "summon", actor: by, to: id, name: u.name });
            continue;
        }
        const a = { ...bind(f, template, id, d.lasts, d), kind: "being", ...(quarry && { quarry }), ...(was && { was: was.id }), idle: anchor ? undefined : d.idle, order: d.turn, under: anchor ? "gm" : d.under };
        if (rolls)
            joins.push(id);
        else if (d.turn !== "none")
            order.splice(d.turn === "own" ? order.length : order.indexOf(by) + i + 1, 0, id);
        if (!attach(f, a)) {
            forgetActor(r, a.bearer);
            continue;
        }
        for (const mod of d.also ?? [])
            if (mod.m === "has" && !isImmune(r, id, mod.what)) {
                attach(f, { ...bind(f, mod.what, id), kind: "effect", parent: a.key, cast: a.cast });
            }
        r.notices.push({ kind: "summon", actor: by, to: id, source: a.ref, name: u.name });
        fire(r, "summoned", by, id, via(f, { active: a }));
    }
    // Поднятые одним заклинанием с разных тел ходят вместе, кость уже брошена.
    const pal = r.state.active.find(a => a.kind === "being" && a.cast === f.cast && a.source === by && !joins.includes(a.bearer) && r.has(a.bearer) && order.includes(a.bearer));
    if (joins.length && pal && r.actor(joins[0]).scores.dex === r.actor(pal.bearer).scores.dex) {
        for (const id of joins) {
            r.actor(id).initiative = r.actor(pal.bearer).initiative;
            order.splice(order.indexOf(pal.bearer) + 1, 0, id);
        }
    }
    else
        joinInitiative(r, joins);
}
/** Свободная клетка на месте самого хозяина: он распался и место уступил. */
function inside(r, owner, size) {
    const probe = actor("", { size }), w = wide(r, owner);
    for (let i = 0; i < w * w; i++) {
        const p = { ...owner.position, x: owner.position.x + i % w, y: owner.position.y + Math.floor(i / w) };
        if (freeSpot(r, p, probe))
            return p;
    }
}
/** Ближайшая к первому свободная клетка в той же дальности. */
function nearest(r, first, size, from, radius) {
    const probe = actor("", { size });
    for (let n = 1; n <= 20; n++)
        for (let y = -n; y <= n; y++)
            for (let x = -n; x <= n; x++) {
                if (Math.max(Math.abs(x), Math.abs(y)) !== n)
                    continue;
                const p = { ...first, x: first.x + x, y: first.y + y };
                if (r.map.distance(from, p) <= radius && freeSpot(r, p, probe) && r.map.cover(first, p) !== "total")
                    return p;
            }
}
function controller(r, id) {
    if (!r.has(id))
        return;
    const effect = mods(r, id, "control").at(-1);
    const by = effect ? (effect.mod.by === "player" || effect.mod.by === "rule" && !effect.mod.steps) && effect.mod.of ? role(effect.f, effect.mod.of) : undefined :
        r.actor(id).controller;
    return by && by !== id && r.has(by) ? by : undefined;
}
/** Кто сейчас отдаёт распоряжения фигуре. Управление, данное эффектом,
 * пропадает вместе с этим эффектом. Возвращаем одно звено цепочки. */
export function controllerOf(world, id) {
    return controller(new Run(world, {}, true), id);
}
export function order(f, d) {
    const { r } = f;
    // Приказ без названной цели отдают своему призванному.
    const id = f.summoned ?? (f.target === f.by ? role(f, roles.summoned) || undefined : undefined) ?? f.target;
    const u = r.actor(id);
    // У превращённого и очарованного цель приказа — носитель.
    // Источник может давать указания, но это не передаёт ему лист навсегда.
    const issued = f.live?.bearer === id && f.live.source === f.by && f.part?.by && role(f, f.part.by) === f.by;
    requireThat(u.summonedBy === f.by || controller(r, id) === f.by || issued, "Это не ваш спутник");
    u.turn.ordered = true;
    u.turn.dodging = false;
    u.orders = d.what.flatMap(w => "kind" in w ? [ref(w)] : []);
}
function inherit(before, after, def) {
    for (const keep of def?.keeps ?? []) {
        if (typeof keep !== "string") {
            after.scores[keep.id] = before.scores[keep.id];
            continue;
        }
        if (keep === "mind")
            for (const id of ["int", "wis", "cha"])
                after.scores[id] = before.scores[id];
        if (keep === "hp") {
            after.maxHp = before.maxHp;
            after.hp = before.hp;
            after.temp = before.temp;
        }
        if (keep === "features") {
            after.known = [...after.known, ...before.known];
            after.build = before.build;
        }
        if (keep === "skills")
            for (const [k, v] of Object.entries(before.skills))
                after.skills[k] = Math.max(v, after.skills[k] ?? v);
        if (keep === "hitDice")
            after.hitDie = before.hitDie;
    }
}
/** В снимке раздельно лежали обычные хиты и запас облика. Само превращение повторно не применяем. */
export function importForm(who, t, def, hp, maxHp) {
    const before = snapshot(who);
    const after = { ...clone(body(t)), maxHp, hp, temp: 0, success: 0, failed: 0 };
    inherit(before, after, def);
    replace(who, after);
    return { into: t.species, before };
}
