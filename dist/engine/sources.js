import { barrier } from "./barriers.js";
import { withinAura } from "./arena.js";
import { exhaustionSource, isExhaustion } from "./exhaustion.js";
import { always, roles, sides, sizes, skills } from "../skills/kit/index.js";
import { ref, same, tuneKey } from "./book.js";
import { alongside, frame, linkedStep, matches, role, selected, unitSource } from "./frame.js";
import { holds, testAll } from "./conditions.js";
import { conditions } from "../skills/kit/index.js";
import { amount, sizeIndex, watchful } from "./numbers.js";
import { own } from "./world.js";
export const center = (r, a) => a.follows && r.has(a.follows) ? r.actor(a.follows).position : a.at;
/** Круг вокруг существа меряют от занятых им клеток, а не от угла сетки (PHB 204). */
export const bodyWidth = (r, a) => a.area.cells || a.area.ring !== undefined ? undefined :
    a.follows && r.has(a.follows) ? a.area.s === "sphere" ? wide(r, r.actor(a.follows)) : undefined : a.body;
export const widthOf = (size) => ({ large: 2, huge: 3, gargantuan: 4 }[size] ?? 1);
export const resizes = (def) => def.mods.some(m => m.m === "num" && m.what.id === "size");
/** Размер сейчас: своё тело и всё наложенное на него по порядку (PHB 191, 284). Это единственный расчёт, стол показывает его ответ.
 * Одинаковые эффекты не складываются (PHB 205), а тому, кому при наложении не хватило места, размер не меняется. */
export function sizeOf(r, u) {
    const own = sizeIndex(u.size), met = new Set();
    let step = own;
    for (const a of r.state.active) {
        if (a.bearer !== u.id || a.kind !== "effect" || a.cramped || met.has(a.ref))
            continue;
        const def = r.book.of("effect", a.ref), guard = "size:" + a.key;
        if (!def || !resizes(def) || r.guard.has(guard))
            continue;
        // Условие наложения и подавляющее его место сами спрашивают, где стоит фигура.
        r.guard.add(guard);
        try {
            if (paused(r, a))
                continue;
            met.add(a.ref);
            const f = frame(r, unitSource(r, u, def, a), undefined, 0);
            for (const m of def.mods) {
                if (m.m !== "num" || m.what.id !== "size" || !testAll(f, m.if))
                    continue;
                const n = amount(f, m.n);
                step = m.by === "add" ? step + n : m.by === "set" ? n : m.by === "min" ? Math.max(step, n) : m.by === "max" ? Math.min(step, n) : step * n;
            }
        }
        finally {
            r.guard.delete(guard);
        }
    }
    const last = sizes.gargantuan.step;
    return step === own ? u.size : Object.values(sizes).find(s => s.step === Math.max(0, Math.min(last, step))).id;
}
/** Сколько клеток по стороне занимает сейчас. */
export const wide = (r, u) => widthOf(sizeOf(r, u));
/** PHB 245. Заклинание не выше предела, наложенное снаружи, внутри преграды
 * не действует. Смотрим собственный круг заклинания, а не потраченную ячейку. */
export function repelled(r, spell, from, id, at) {
    let level;
    for (const z of r.state.active) {
        if (z.kind !== "zone")
            continue;
        const def = r.book.of("zone", z.ref);
        if (def?.blocksOutsideBelow === undefined || z.origin === spell)
            continue;
        level ??= r.book.of("spell", spell)?.level;
        if (level === undefined)
            return false;
        if (level <= amount(frame(r, unitSource(r, r.actor(z.source), def, z), undefined, 0), def.blocksOutsideBelow) &&
            inside(r, z, id, at) && r.has(from) && !inside(r, z, from))
            return true;
    }
    return false;
}
const cellsUnder = (at, w) => Array.from({ length: w * w }, (_, i) => ({ ...at, x: at.x + i % w, y: at.y + Math.floor(i / w) }));
/** Стены карты режут область: без прямой от её начала место в неё не входит, а «огибает углы» её обтекает (PHB, с. 204). */
export function openings(r, a) {
    if (!r.map.opens || a.area.cells)
        return;
    return r.map.opens(a.area, center(r, a), { near: a.near, body: bodyWidth(r, a) ?? (a.area.reach ? 1 : undefined), corners: r.book.of("zone", a.ref)?.corners });
}
/** Высота полёта у стола одна, без футов: над местом не выше 5 футов летящий проходит. */
export const flownOver = (r, area, id, at) => (area.height ?? area.depth ?? Infinity) <= 5 && !at.z && aloft(r, id);
export function inside(r, a, id, p, whole = false) {
    const body = own(r.state.actors, id);
    if (!body || a.spare.includes(id) || planeOf(r, id) !== "material")
        return false;
    if (a.origin.startsWith("spell:") && repelled(r, a.origin, a.source, id, p))
        return false;
    const at = p ?? body.position, c = center(r, a), w = wide(r, body), reaches = openings(r, a);
    if (flownOver(r, a.area, id, at))
        return false;
    if (reaches && !whole && !a.gaps?.length && !cellsUnder(at, w).some(reaches))
        return false;
    if (!whole && !a.gaps?.length) {
        const body = bodyWidth(r, a);
        if (body !== undefined)
            return withinAura(c, body, at, w, a.area.size, r.map.distance);
        if (a.area.reach)
            return withinAura(c, 1, at, w, a.area.size, r.map.distance);
        return r.map.contains(a.area, c, at, w);
    }
    for (let x = 0; x < w; ++x)
        for (let y = 0; y < w; ++y) {
            const p = { ...at, x: at.x + x, y: at.y + y };
            const covers = (!reaches || reaches(p)) && !a.gaps?.some(g => r.map.distance(g, p) === 0) && r.map.contains(a.area, c, p);
            if (whole !== covers)
                return !whole;
        }
    return whole;
}
/** Расстояние от ближайших занятых клеток. Размер не меняет цену шага самой фигуры. */
/** Где существо сейчас. PHB 229, 238: ушедшее с поля не занимает клетку, его не выбрать целью и не задеть областью. */
export function planeOf(r, id) {
    const u = r.has(id) ? r.actor(id) : undefined;
    if (!u)
        return "material";
    if (u.plane)
        return u.plane;
    // Уводит только наложение на самом существе. Ауры соседей здесь не спрашиваем:
    // они сами зависят от плана, и двое изгнанных искали бы друг друга без конца.
    for (const a of r.state.active.toReversed()) {
        const def = a.bearer === id && a.kind === "effect" && r.book.of("effect", a.ref);
        if (def)
            for (const m of def.mods) {
                if (m.m !== "away" || r.guard.has(m))
                    continue;
                r.guard.add(m);
                try {
                    if (testAll(frame(r, unitSource(r, u, def, a), undefined, 0), m.if))
                        return m.to;
                }
                finally {
                    r.guard.delete(m);
                }
            }
    }
    return "material";
}
export const together = (r, a, b) => a === b || planeOf(r, a) === planeOf(r, b);
export function apart(r, a, b) {
    if (!r.has(a) || !r.has(b))
        return Infinity;
    const left = r.actor(a), right = r.actor(b);
    return r.map.distance(nearestCell(r, left, right.position), nearestCell(r, right, left.position));
}
export function nearestCell(r, u, p) {
    const span = wide(r, u) - 1;
    return { ...u.position, x: Math.max(u.position.x, Math.min(u.position.x + span, p.x)),
        y: Math.max(u.position.y, Math.min(u.position.y + span, p.y)) };
}
export const pointDistance = (r, u, p) => r.map.distance(p, nearestCell(r, u, p));
export function liveOn(r, id, what, f, mine = false) {
    if (what === "this" && f?.live && f.live.bearer === id && (!mine || f.live.source === f.owner) && f.live.key === id + "/" + f.live.ref)
        return f.live;
    return r.state.active.find(a => {
        if ((a.bearer !== id && a.item !== id) || (mine && a.source !== f?.owner))
            return false;
        if (what === "this")
            return a.key === f?.live?.key;
        if (ref(what) !== a.ref) {
            const def = r.book.of("effect", a.ref);
            if (!def || !alongside(def).some(e => same(e, what)))
                return false;
        }
        return !paused(r, a);
    });
}
/** Состояние держит само место или аура: отдельной записи на участнике нет. */
export const bathed = (r, id, what) => mods(r, id, "has").some(({ mod }) => alongside(mod.what).some(v => same(v, what)));
const strong = (a) => a.power ?? (a.stacks > 1 ? a.stacks : a.slot);
export function strongest(list) {
    const top = new Map();
    for (const a of list) {
        const key = a.item ? a.ref + "/" + a.item : a.ref;
        const prev = top.get(key);
        if (!prev || strong(a) >= strong(prev))
            top.set(key, a);
    }
    return Array.from(top.values());
}
function mounted(r, a, id, e) {
    if (a.kind !== "zone")
        return a.bearer === id;
    if (e?.at === "left" && e.actor === id && e.from)
        return inside(r, a, id, e.from);
    return inside(r, a, id);
}
// Индекс неизменных частей одной сборки. Условия и значения проверяем при каждом обращении.
// Смена облика или состава умений меняет список записей. Предметы и наложения в индекс не входят.
const indexed = new WeakMap();
// Вопрос и ответ приходят в разных Run с теми же умениями. Сохраняем
// статические ссылки на записи, но никогда актёра, обстановку или численные
// результаты. Для разных вариантов одного вида учитываем прежнее тело.
const shared = new WeakMap();
function lookup(r, u) {
    const keys = r.records(u);
    const cached = indexed.get(keys);
    if (cached && cached.species === u.species)
        return cached;
    let memo = shared.get(r.book);
    if (!memo)
        shared.set(r.book, memo = new Map());
    const shape = r.state.active.find(a => a.kind === "form" && a.bearer === u.id);
    const signature = JSON.stringify([u.id, u.species, shape?.ref, shape?.kind === "form" && shape.before.species, keys]);
    const existing = memo.get(signature);
    if (existing) {
        indexed.set(keys, existing);
        return existing;
    }
    const index = { all: [], passive: [], aura: [], byTime: new Map(), species: u.species };
    for (const key of keys) {
        const entry = r.book.action(key);
        if (!entry)
            continue;
        const s = unitSource(r, u, entry);
        index.all.push(s);
        const ms = [...s.mods];
        const times = new Set();
        for (const part of s.parts) {
            if (part.how === always && part.mods)
                ms.push(...part.mods);
            if (part.on)
                for (const h of [part.on].flat())
                    times.add(h.at);
        }
        for (const t of times) {
            const list = index.byTime.get(t);
            if (list)
                list.push(s);
            else
                index.byTime.set(t, [s]);
        }
        if (ms.length)
            index.passive.push(s);
        if (ms.some(v => v.m === "pause"))
            index.pauses = true;
        if (ms.some(v => v.m === "aura"))
            index.aura.push(s);
    }
    if (memo.size >= 512)
        memo.clear();
    memo.set(signature, index);
    indexed.set(keys, index);
    return index;
}
// Только при выдаче и прогнозе, на неизменном снимке одного запроса.
// Условия, значения, выбранные цели и результаты проверок сюда не входят.
const snapshot = new WeakMap();
export function indexPreview(r) {
    if (!r.preview)
        return;
    snapshot.set(r, { own: new Map(), other: new Map(), sight: new Map(), cover: new Map() });
    r.units = r.actors();
}
const withAura = new WeakMap();
function hasAura(entry) {
    const prev = withAura.get(entry);
    if (prev !== undefined)
        return prev;
    const emits = (m) => m.m === "aura";
    const result = (entry.kind === "effect" ? alongside(entry) : [entry]).some(s => "variants" in s || ("mods" in s && s.mods?.some(emits)) || s.parts?.some(p => p.how === always && p.mods?.some(emits)));
    withAura.set(entry, result);
    return result;
}
// PHB 49, 221–222. На время подавления запись и срок остаются на месте,
// не применяются её модификаторы, команды, реакции или состояние.
function suppressors(r, u) {
    if (!r.state.active.length)
        return [];
    const id = u.id, guard = "/pause";
    if (r.guard.has(guard))
        return [];
    if (!lookup(r, u).pauses && !r.state.active.some(a => a.bearer === id && r.book.of("effect", a.ref)?.mods.some(m => m.m === "pause")))
        return [];
    r.guard.add(guard);
    try {
        return mods(r, id, "pause");
    }
    finally {
        r.guard.delete(guard);
    }
}
function stops(r, list, entry, a) {
    return list.some(({ mod, f }) => mod.what.some(w => {
        if (w === "this")
            return !!a && a.key === f.live?.key;
        if (typeof w === "string")
            return entry?.kind === "effect" && entry.nature === w;
        if (entry && same(entry, w))
            return true;
        if (!a)
            return false;
        const def = r.book.of("effect", a.ref);
        return !!def && alongside(def).some(e => same(e, w));
    }));
}
export function paused(r, a) {
    return r.has(a.bearer) && stops(r, suppressors(r, r.actor(a.bearer)), r.book.action(a.ref), a);
}
function filtered(r, u, list) {
    if (!list.length)
        return list;
    const muted = suppressors(r, u);
    return muted.length ? list.filter(s => !stops(r, muted, s.entry, s.live)) : list;
}
export function sources(r, u, e, events = false, forId) {
    const index = r.preview && !events && forId !== undefined && e?.at !== "left" ? snapshot.get(r) : undefined;
    if (!index)
        return filtered(r, u, collect(r, u, e, events, forId));
    const cache = forId === u.id ? index.own : index.other;
    const cached = cache.get(u);
    if (cached)
        return filtered(r, u, cached);
    const list = collect(r, u, e, events, forId);
    cache.set(u, list);
    return filtered(r, u, list);
}
function emitsAura(r, a) {
    const entry = r.book.action(a.ref);
    return !!entry && hasAura(entry);
}
function collect(r, u, e, events, forId) {
    const index = lookup(r, u);
    const base = events && e ? index.byTime.get(e.at) ?? [] : forId === undefined ? index.all : u.id === forId ? index.passive : index.aura;
    const onlyAura = !events && forId !== undefined && forId !== u.id;
    if (onlyAura && !r.state.active.length && !u.species && !u.items.some(i => i.skill || i.enchantments?.length))
        return base;
    if (!u.items.length && !u.species && !u.exhaustion && !r.state.active.length)
        return base;
    const out = base.slice();
    for (const item of u.items)
        if (item.skill && item.count > 0) {
            const record = r.book.action(item.skill);
            if (!record || !("from" in record) || !record.from || !("item" in record.from))
                continue;
            const s = unitSource(r, u, record);
            out.push({ ...s, item: item.id, key: s.key + "/" + item.id });
        }
    const card = u.species && r.book.creatures.get(u.species);
    if (card && (!onlyAura || card.guards.some(m => m.m === "aura") || card.parts.some(p => p.mods?.some(m => m.m === "aura")))) {
        const shape = r.state.active.find(a => a.kind === "form" && a.bearer === u.id);
        const form = shape?.kind === "form" ? r.book.mobForm(shape) : undefined;
        // Пустая мультиатака в новом облике отменяет обычную. Дополнительные
        // действия облика приходят через его собственный активный источник.
        const parts = !form ? card.parts : card.parts.filter(p => !(form.multiattack && card.card?.multiattack?.includes(p)) &&
            !(form.legendary === false && card.card?.legendary?.parts.includes(p)));
        out.push({ owner: u.id, source: u.id, bearer: u.id, key: card.species, parts, mods: card.guards });
    }
    // В старых личных файлах помета находится на вещи. При переносе со
    // стола срок и источник уже есть в active — повторно её не прибавляем.
    for (const item of u.items) {
        if (item.count < 1 || !item.enchantments?.length)
            continue;
        for (const id of new Set(item.enchantments)) {
            const spell = r.book.of("effect", id);
            if (!spell || spell.attune && !item.attuned || r.state.active.some(a => a.bearer === u.id && a.item === item.id && a.ref === id))
                continue;
            const key = JSON.stringify([u.id, item.id, id]);
            const live = { kind: "effect", key, item: item.id, source: u.id, bearer: u.id, slot: 0,
                origin: id, ref: id, cast: key, created: 0, stacks: 1, expiry: [], choices: {} };
            for (const part of alongside(spell))
                out.push({ ...unitSource(r, u, part, live), item: item.id });
        }
    }
    const exhaustion = exhaustionSource(r, u);
    if (exhaustion)
        out.push(exhaustion);
    if (!r.state.active.length)
        return out;
    const active = strongest(r.state.active.filter(a => a.kind !== "spell" && !isExhaustion(a) &&
        (a.kind === "zone" || a.bearer === u.id) && (!onlyAura || emitsAura(r, a)) && mounted(r, a, u.id, e) &&
        (!events || a.kind !== "zone" || !e || u.id === e.actor)));
    // Назначаемые команды исходят от создателя и за пределами зоны.
    // Влияния и события по-прежнему действуют лишь в занятой области.
    if (!events && !e && forId === undefined)
        for (const a of r.state.active) {
            if (a.kind === "zone" && a.source === u.id && !active.includes(a) &&
                r.book.of("zone", a.ref)?.parts?.some(p => same(p.by, roles.source)))
                active.push(a);
        }
    for (const a of active) {
        const entry = r.book.action(a.ref);
        if (!entry || !r.has(a.source))
            continue;
        if (a.item && entry.kind === "effect" && entry.attune && !u.items.some(i => i.id === a.item && i.attuned))
            continue;
        const records = entry.kind === "effect" ? alongside(entry) : [entry];
        for (const record of records) {
            const s = unitSource(r, u, record, a, u.id);
            if (a.item)
                s.item = a.item;
            out.push(s);
        }
    }
    return out;
}
/** about: о каком броске или числе речь. Условия поправок к чему-то другому не проверяем: среди них бывают вопросы игроку. */
export function mods(r, id, kinds, e, target = id, about) {
    if (!r.has(id))
        return [];
    const out = [], wanted = new Set(Array.isArray(kinds) ? kinds : [kinds]);
    const auras = new Map();
    function numericAura(ms, f) {
        return Math.max(0, ...ms.flatMap(m => m.m === "num" && wanted.has(m.m) ? [amount(f, m.n)] : []));
    }
    const relevant = (m) => m.m === "aura" || m.m === "has" || wanted.has(m.m);
    const touches = (f, m) => !about || !relevant(m) ? relevant(m) : m.m === "aura" ? m.mods.some(x => touches(f, x))
        : m.m === "has" ? wanted.has("has") || alongside(m.what).some(v => v.mods.some(x => touches(f, x)))
            : !("what" in m && typeof m.what === "object" && "kind" in m.what && m.what.kind === "stat") || matchesStat(f, m.what, about);
    function apply(f, list, aura) {
        for (const m of list) {
            if ((aura && m.m !== "aura") || (!wanted.has(m.m) && m.m !== "aura" && m.m !== "has") || r.guard.has(m) || !touches(f, m))
                continue;
            r.guard.add(m);
            try {
                if (r.borrowed.some(b => b.who === id && b.mods.some(x => x.m === "tune" && x.to.drop === m)) || !testAll(f, m.if))
                    continue;
                r.observe("mod", m, f.by);
                if (m.m === "aura") {
                    // Для постоянной ауры без назначенных получателей стол по умолчанию
                    // берёт свою сторону. Явный выбор, в том числе пустой, имеет приоритет.
                    const who = same(m.who, sides.chosen) && f.chosen === undefined ? sides.friends : m.who;
                    if (!(f.owner === id && m.includeMe) && !matches(f, who, id))
                        continue;
                    if (apart(r, id, f.bearer) > amount(f, m.feet))
                        continue;
                    const from = f.entry && ref(f.entry);
                    if (from && auras.has(from)) {
                        const before = auras.get(from);
                        if (numericAura(m.mods, f) < before.power)
                            continue;
                        for (let i = out.length - 1; i >= 0; --i)
                            if (out[i].f === before.frame)
                                out.splice(i, 1);
                    }
                    const receives = { ...f, target: id, bearer: id };
                    if (from)
                        auras.set(from, { frame: receives, power: numericAura(m.mods, f) });
                    apply(receives, m.mods, false);
                }
                else if (m.m === "has") {
                    // Место или аура держит состояние, пока участник внутри (PHB 251, 276).
                    if (wanted.has("has"))
                        out.push({ mod: m, f, from: f.entry?.name ?? "" });
                    const chain = alongside(m.what).filter(v => v.mods.some(relevant));
                    if (chain.length && (wanted.has("immune") || !mods(r, id, "immune", e).some(({ mod }) => typeof mod.to !== "string" && mod.to.some(v => same(v, m.what)))))
                        for (const v of chain)
                            apply(f, v.mods, false);
                }
                else
                    out.push({ mod: m, f, from: f.entry?.name ?? f.part?.name ?? "" });
            }
            finally {
                r.guard.delete(m);
            }
        }
    }
    for (const u of r.actors())
        for (const s of sources(r, u, e, false, id)) {
            const aura = id !== u.id;
            if (aura && !together(r, id, u.id))
                break;
            if (s.mods.some(m => aura ? m.m === "aura" : relevant(m))) {
                const f = { ...frame(r, s, undefined, 0, e), target };
                const def = s.entry;
                if (about && !s.mods.some(m => touches(f, m))) { /* Здесь ничего к этому броску. */ }
                else if (def?.kind !== "effect" || !def.needs)
                    apply(f, s.mods, aura);
                else if (s.live && !r.guard.has(s.live.key + "/needs")) {
                    r.guard.add(s.live.key + "/needs");
                    try {
                        if (testAll(f, def.needs))
                            apply(f, s.mods, aura);
                    }
                    finally {
                        r.guard.delete(s.live.key + "/needs");
                    }
                }
            }
            for (const [i, p] of s.parts.entries()) {
                if (p.how !== always || !p.mods?.some(m => aura ? m.m === "aura" : relevant(m)) || r.guard.has(p))
                    continue;
                r.guard.add(p);
                try {
                    const f = { ...frame(r, s, p, i, e), target };
                    if (p.mods.some(m => touches(f, m)) && testAll(f, p.needs))
                        apply(f, p.mods, aura);
                }
                finally {
                    r.guard.delete(p);
                }
            }
        }
    // Поправки, которые заклинание даёт призванному, считает его создатель.
    for (const a of r.state.active) {
        if (a.kind !== "being" || a.bearer !== id || !r.has(a.source))
            continue;
        const also = linkedStep(r, a)?.also, entry = also?.some(relevant) && r.book.action(a.origin);
        if (also && entry)
            apply({ ...frame(r, unitSource(r, r.actor(a.source), entry, a, a.source), undefined, 0, e), by: a.source, summoned: id, target }, also, false);
    }
    // Заранее решённый исход относится к цели вложенного действия, остальное — к тому, кто действует.
    for (const b of r.borrowed) {
        const fate = (m) => m.m === "autoFail" || m.m === "autoSucceed";
        const list = b.mods.filter(m => fate(m) ? b.at.includes(id) : b.who === id);
        if (list.some(relevant))
            apply({ ...b.f, signal: e, target }, list, false);
    }
    return out;
}
/** Кого этот участник находит чувством или меткой, даже не видя. typed: вместе с местом он узнаёт и вид. */
export function locates(r, who) {
    const byType = (list = []) => list.some(c => c.if === "type" || c.if === "all" && byType(c.of));
    return r.actors().filter(u => u.id !== who && !u.dead && !u.object).flatMap(u => {
        const own = mods(r, u.id, "located").find(m => role(m.f, m.mod.to) === who);
        return own ? [{ id: u.id, from: own.from, ...(own.f.live && { by: own.f.live.origin }), typed: byType(own.mod.if) }] : [];
    });
}
/** PHB RU, с. 144. Доспех с отметкой «Помеха» мешает проверкам Скрытности и тому, кто им владеет. */
export function loudArmor(r, u, what, e) {
    return what.id === "check" && same(what.of, skills.stealth) && !skips(r, u.id, "armorStealth", e) ?
        u.items.filter(i => i.worn && i.armor?.stealth) : [];
}
/** PHB RU, с. 144. Щит требует отдельного владения. У монстров и старых
 * фигур без исходного листа перечня владений может не быть. */
export function untrainedArmor(r, u, e) {
    if (u.npc || !u.build?.classes)
        return [];
    return u.items.filter(i => {
        if (!i.worn || !i.armor || i.tags?.includes("trained"))
            return false;
        const category = i.armor.cat;
        if (category === "shield" ? u.trained.includes("shields") :
            (u.trained.includes("all-armor") || u.trained.includes(category + "-armor")))
            return false;
        return !mods(r, u.id, "proficientArmor", e).some(({ mod, f }) => holds(f, i, mod.what));
    });
}
/** Высота есть у поднятого правилом. Кто летит сам, знает карта: стол хранит способ движения, а не футы.
 * Сбитый с ног летун падает, PHB 2014, с. 191. */
export function aloft(r, id) {
    return (r.actor(id).position.z ?? 0) > 0 || !!r.map.aloft?.(id) && !liveOn(r, id, conditions.prone);
}
export function banned(r, id, deed, e, target = id) {
    if (deed === "cast" && r.has(id) && untrainedArmor(r, r.actor(id), e).length)
        return true;
    if (deed === "cast" && r.state.active.some(a => a.kind === "form" && a.bearer === id && r.book.of("form", a.ref)?.cast === false))
        return true;
    return !r.has(id) || r.actor(id).dead === true || mods(r, id, "ban", e, target).some(({ mod, f }) => mod.what.includes(deed) && (!mod.to || role(f, mod.to) === target));
}
/** Из нескольких видов действия за ход доступен один (PHB 225, TCE 114). */
export function spentOther(r, id, what, e) {
    const t = r.actor(id).turn;
    const used = { action: t.action < 1 || t.attacks > 0, bonus: t.bonus < 1, move: t.moved > 0 };
    return mods(r, id, "oneOf", e).some(({ mod }) => mod.what.includes(what) && mod.what.some(k => k !== what && used[k]));
}
/** PHB 251. Внутри чужой оболочки не ходят: её катят действием. */
const enclosed = (r, id) => r.state.active.some(a => {
    const z = a.kind === "zone" && a.follows === id && r.book.of("zone", a.ref);
    return z && z.fit && z.portable && z.blocks?.includes("move");
});
export const mustStay = (r, id, e) => enclosed(r, id) || mods(r, id, "must", e).some(({ mod }) => mod.do === "stay");
export function skips(r, id, what, e) {
    return mods(r, id, "ignore", e).some(({ mod }) => mod.what === what);
}
/** Уже наложенные открытые метки карты. Условия самого броска требуют Run. */
export function limitSight(book, effects = []) {
    let feet = Infinity;
    for (const { key } of effects) {
        const e = book.of("effect", "effect:" + key) ?? book.of("effect", key);
        if (!e)
            continue;
        for (const m of e.mods ?? [])
            if (m.m === "sightUpTo" && typeof m.feet === "number" && !m.if?.length)
                feet = Math.min(feet, m.feet);
    }
    return feet;
}
/** PHB 177. От того, кто видит ясно, не спрячешься. Место называет карта, свойства разрешают прятаться и там, где другие не могут. */
export function inPlainSight(r, from, id, e) {
    const u = r.actor(id), eye = r.actor(from), at = u.position;
    if (!r.map.hides || r.map.hides(at, id))
        return false;
    const veiled = () => r.map.lighting?.(at) === "dim" || r.state.active.some(z => z.kind === "zone" &&
        r.book.of("zone", z.ref)?.mods.some(m => m.m === "obscured") && r.map.contains(z.area, center(r, z), at, 1));
    const behind = (ally) => r.actors().some(o => o.id !== id && o.id !== from && !o.dead && (ally ? o.side === u.side :
        sizeIndex(sizeOf(r, o)) > sizeIndex(sizeOf(r, u))) && apart(r, o.id, id) <= 5 && r.map.distance(eye.position, o.position) < r.map.distance(eye.position, at));
    return !mods(r, id, "hideIn", e).some(({ mod: { where } }) => where === "sight" || where === "dim" && r.map.lighting?.(at) === "dim" ||
        where === "lightObscured" && veiled() || where === "behindAlly" && behind(true) || where === "behindCreature" && behind(false) ||
        where === "naturalCover" && (veiled() && r.map.lighting?.(at) !== "dim" || r.map.terrain(at).some(g => ["plants", "forest", "rain", "snow", "storm"].includes(g))));
}
/** PHB 180. С Эфирного плана видно Материальный, обратно — только особым чувством. */
function seesAcross(r, id, own, other, e) {
    if (own === "ethereal" && other === "material")
        return true;
    return other === "ethereal" && own === "material" && ((r.actor(id).senses.ethereal ?? 0) > 0 || mods(r, id, "sense", e).some(({ mod }) => mod.is === "ethereal")) ||
        mods(r, id, "acrossPlanes", e).some(({ mod }) => [mod.a, mod.b].includes(own) && [mod.a, mod.b].includes(other));
}
export function canSee(r, from, to, e) {
    const known = e || r.marker ? undefined : snapshot.get(r)?.sight, key = from + ">" + to, prev = known?.get(key);
    if (prev !== undefined)
        return prev;
    const result = sees(r, from, to, e);
    known?.set(key, result);
    return result;
}
/** Полностью ли укрыта точка. В списке карточек одну пару точек спрашивают для каждого удара и заклинания. */
export function sheltered(r, from, to) {
    const known = snapshot.get(r)?.cover, key = [from.x, from.y, from.z ?? 0, to.x, to.y, to.z ?? 0].join();
    const prev = known?.get(key);
    if (prev !== undefined)
        return prev;
    const result = r.map.cover(from, to) === "total";
    known?.set(key, result);
    return result;
}
function sees(r, from, to, e) {
    if (!r.has(from) || !r.has(to) || banned(r, from, "senses", e) || banned(r, from, "see", e))
        return false;
    const a = r.actor(from), b = r.actor(to);
    if (from === to)
        return true;
    if (!together(r, from, to) && !seesAcross(r, from, planeOf(r, from), planeOf(r, to), e))
        return false;
    if (mods(r, from, "sightUpTo", e).some(v => amount(v.f, v.mod.feet) < apart(r, from, to)))
        return false;
    if (b.hiddenFrom?.includes(from) || !r.map.sees(a.position, b.position, from, to) || barrier(r, "sight", from, a.position, b.position, e))
        return false;
    const veiled = mods(r, to, "unseen", e).some(({ mod, f }) => mod.beats === undefined || watchful(r, from) <= amount(f, mod.beats) && !inPlainSight(r, from, to, e));
    if (veiled && !mods(r, to, "revealed", e).length) {
        return pierces(r, from, r.map.distance(a.position, b.position), e);
    }
    return true;
}
/** Чувство, которому невидимость не помеха, на таком расстоянии. */
export const pierces = (r, from, feet, e) => ["blindsight", "truesight", "seeInvisible"].some(k => (r.actor(from).senses[k] ?? 0) >= feet || mods(r, from, "sense", e).some(({ mod, f }) => mod.is === k && amount(f, mod.feet) >= feet));
export function matchesStat(f, m, stat) {
    if ((stat.id === "save" || stat.id === "death") && m.id === "saves")
        return true;
    if ((stat.id === "check" || stat.id === "initiative") && m.id === "checks")
        return true;
    if (m.id !== stat.id)
        return false;
    const a = m.of?.kind === "choice" ? selected(f, m.of) : m.of, b = stat.of;
    // Поправка «ко всем» пишется без of. Выбор, которого ещё нет, не подходит ни к чему.
    if (m.of && !a)
        return false;
    return !a || same(a, b) || (!!b && "ability" in b && same(a, b.ability));
}
export function tunes(f, what) {
    return mods(f.r, f.owner, "tune", f.signal, f.target).filter(({ mod }) => mod.what === what ||
        ("kind" in mod.what && "kind" in what && same(mod.what, what)) ||
        ("n" in mod.what && "n" in what && mod.what.id === what.id)).map(x => x.mod.to);
}
/** Настройки одного поля для действия, умения или выбора: дальность, срок, лишние варианты. */
export function tuning(f, what, field) {
    const known = f.r.book.tuned(field);
    return known.size ? what.flatMap(w => w && known.has(tuneKey(w)) ? tunes(f, w).flatMap(t => t[field] === undefined ? [] : [t[field]]) : []) : [];
}
