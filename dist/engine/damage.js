import { allDamage, conditions, d as dice, stats, sum } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { specialSave } from "./checks.js";
import { fire, via } from "./events.js";
import { hitZone } from "./sites.js";
import { seed, noticeSite, noticeTarget, role, selected, sourceOf } from "./frame.js";
import { applyEffect, attach, bind, dropFocus, remove } from "./life.js";
import { amount, total } from "./numbers.js";
import { reroll } from "./reroll.js";
import { mark } from "./price.js";
import { banned, liveOn, matchesStat, mods, skips } from "./sources.js";
import { numeric } from "./value.js";
import { reject, requireThat } from "./runtime.js";
function kindOf(f, t, base = f.signal?.hit?.pieces[0]?.type) {
    if (t === "loss")
        return t;
    if (!t || t === "blow")
        return base ?? f.blow?.weapon?.damage ?? f.blowType ?? "bludgeoning";
    const what = t.kind === "choice" ? selected(f, t) : t;
    requireThat(what, "Не выбран вид урона");
    return what.id;
}
/** Какой урон объявлен за попадание. Свойства удара спрашивают о виде до броска костей (TCE 80, 81). */
export const plannedTypes = (f) => (f.part?.do ?? []).flatMap(d => d.do !== "damage" || d.type === "loss" ||
    typeof d.type === "object" && d.type.kind === "choice" && !selected(f, d.type) ? [] : [kindOf(f, d.type)]);
function packet(f, n, type, key, flat, magic) {
    const faces = [], groups = [];
    const replacement = f.casting?.retype ?? f.live?.retype;
    if (replacement?.from === "damage:" + type)
        type = replacement.to.slice("damage:".length);
    const magical = magic ?? !!(f.spell || f.live?.origin.startsWith("spell:") || f.blow?.tags.includes("magical"));
    const value = amount(f, n, { purpose: "damage", who: f.site ? "gm" : sourceOf(f), type, faces, groups, crit: !flat && f.crit, key,
        max: f.live?.maxDamage || f.casting?.tweaks.some(x => x.max) });
    return { amount: value, type, magical, faces, groups };
}
export function bendDamage(f, d) {
    const e = f.signal, h = e?.hit;
    if (d.reroll)
        reroll(f, d);
    if (e?.at === "beforeHeal" || e?.at === "healRolled") {
        if (d.most)
            e.maxHealing = true;
        e.n = (e.n ?? 0) + amount(f, d.healMore ?? d.add ?? 0) - amount(f, d.less ?? 0);
        return;
    }
    requireThat(h && e, "Нет урона");
    if (d.none && d.add !== undefined)
        h.pieces.length = 0;
    if (d.add !== undefined)
        h.pieces.push(packet(f, d.add, kindOf(f, d.type)));
    if (d.retype)
        for (const p of h.pieces)
            p.type = kindOf(f, d.retype);
    if (d.weak)
        h.weak = true;
    if (d.resist)
        h.resist = true;
    if (d.less !== undefined)
        h.less += amount(f, d.less, { purpose: "damage" });
    if (d.half)
        h.scale *= 0.5;
    if (d.none && d.add === undefined)
        h.scale = 0;
    if (d.twice)
        h.scale *= 2;
    if (d.ignoreResist)
        h.ignoreResist = true;
    if (d.leaveHp !== undefined)
        h.minHp = amount(f, d.leaveHp);
    if (d.share !== undefined) {
        if (!h.shared)
            h.split = { to: d.to ? role(f, d.to) : f.by, share: amount(f, d.share), ...(d.up && { up: true }) };
    }
    else if (d.toMe || d.to)
        h.transfer = d.to ? role(f, d.to) : f.by;
    if (d.ignores)
        for (const x of h.pieces)
            x.ignore = d.ignores;
    if (d.diceMore !== undefined) {
        // Ещё одна кость того же броска. Удвоение крита к ней не относится (PHB 41, TCE 80).
        const rolled = h.pieces.flatMap(p => p.groups?.map(g => ({ p, g })) ?? []);
        const pick = rolled.find(x => x.g.weapon) ?? (d.only === "weapon" ? undefined : rolled[0]);
        if (pick)
            h.pieces.push({ ...packet({ ...f, crit: false }, dice(d.diceMore, pick.g.sides), pick.p.type, undefined, true), magical: pick.p.magical });
    }
    if (d.atLeastDie !== undefined)
        for (const x of h.pieces) {
            const min = amount(f, d.atLeastDie);
            const raised = x.faces.map(v => Math.max(v, min));
            x.amount += total(raised) - total(x.faces);
            x.faces = raised;
        }
    // Сколько останется после уже принятых ответов, до сопротивлений цели.
    e.n = Math.max(0, Math.floor(total(h.pieces.map(p => p.amount)) * h.scale) - h.less);
}
/** PHB 197. После вычитаний сначала сопротивление, затем уязвимость. */
export function afterDefence(n, immune = false, resistant = false, weak = false) {
    if (immune)
        return 0;
    return (resistant ? Math.floor(n / 2) : n) * (weak ? 2 : 1);
}
const against = (guards, type) => {
    const defences = guards.filter(({ mod, f }) => {
        const types = mod.to;
        if (types === "all")
            return true;
        if ("kind" in types)
            return selected(f, types)?.id === type;
        return types.some(t => t.id === type);
    });
    return (how) => defences.some(g => g.mod.how === how);
};
/** Как существо примет урон каждого вида, который назовёт мастер: ровно так его потом и уменьшит take. */
export function defencesOf(r, id) {
    const guards = mods(r, id, "guard", { key: "", at: "damageRolled", actor: id, victim: id, hit: { pieces: [], scale: 1, less: 0 } });
    return Object.fromEntries(allDamage.flatMap(({ id: type }) => {
        const has = against(guards, type), immune = has("immune"), resistant = has("resist"), vulnerable = has("weak");
        return immune || resistant || vulnerable ? [[type, { ...(immune && { immune }), ...(resistant && { resistant }), ...(vulnerable && { vulnerable }) }]] : [];
    }));
}
function reduce(f, e, hit) {
    const { r, target } = f;
    const totals = new Map();
    for (const p of hit.pieces)
        totals.set(p.type, (totals.get(p.type) ?? 0) + p.amount);
    let left = hit.less + total(mods(r, target, "soak", e).map(m => amount(m.f, m.mod.n)));
    const dealt = {};
    const guards = mods(r, target, "guard", e);
    for (const [type, sum] of totals) {
        const first = hit.pieces.find(p => p.type === type);
        let n = Math.max(0, Math.floor(sum * hit.scale));
        if (type !== "loss" && first.ignore !== "share") {
            if (first.ignore !== "reductions") {
                const sub = Math.min(n, Math.max(0, left));
                n -= sub;
                left -= sub;
            }
            const has = against(guards, type);
            n = afterDefence(n, has("immune"), first.ignore !== "resist" && first.ignore !== "reductions" &&
                !hit.ignoreResist && (hit.resist || has("resist")), hit.weak || has("weak"));
        }
        if (n > 0)
            dealt[type] = n;
    }
    return dealt;
}
/** PHB 197–198. Срок назначается один раз при стабилизации, не при
 * выходе из боя, смене ведущего или открытии сохранённой кампании. */
export function stabilize(f) {
    const { r, target } = f, u = r.actor(target);
    if (u.dead || u.hp || u.noHp || u.stable)
        return;
    u.failed = u.success = 0;
    u.stable = true;
    u.stableUntil = r.state.clock.elapsed + r.die("gm", 4, "other", "Восстановление, ч") * 3600;
    fire(r, "stabilized", target, target, via(f));
}
export function recover(r) {
    for (const u of r.actors())
        if (u.stableUntil !== undefined && u.stableUntil <= r.state.clock.elapsed) {
            delete u.stableUntil;
            if (u.stable && !u.dead && u.hp === 0)
                heal(seed(r, u.id), { do: "heal", n: 1 });
        }
}
export function die(f, how = "dead") {
    const { r, target } = f;
    if (!r.has(target))
        return;
    const u = r.actor(target);
    if (u.dead || u.external)
        return;
    u.hp = 0;
    u.dead = true;
    u.stable = false;
    u.diedAt = r.state.clock.elapsed;
    delete u.stableUntil;
    if (!u.npc && !u.object)
        u.failed = 3;
    dropFocus(r, target);
    r.notices.push({ kind: "death", actor: target, to: sourceOf(f) });
    mark(r, "died", sourceOf(f), target);
    fire(r, how === "dead" ? "died" : "destroyed", target, sourceOf(f), via(f, { cause: sourceOf(f) }));
    // Правило стола 5.11. С трупа снимаем отдельные состояния, заданные
    // мастером. Наложения со своим источником и сроком живут по своей записи.
    if (u.dead)
        for (const a of r.state.active.slice()) {
            if (a.bearer === target && (a.ref === a.origin || a.ref === ref(conditions.unconscious) || a.ref === ref(conditions.prone)) && !a.expiry.length &&
                Object.values(conditions).some(c => ref(c) === a.ref))
                remove(r, a);
        }
    // TCE 108–114. Уничтоженный призванный исчезает, тела не остаётся, и держать его больше незачем.
    const summoned = how === "destroyed" && r.state.active.find(a => a.kind === "being" && a.bearer === target);
    if (summoned)
        remove(r, summoned);
}
export function zero(f, excess, was, fatal = false, context) {
    const { r, target } = f;
    const u = r.actor(target);
    const old = r.state.active.find(v => v.kind === "form" && v.bearer === target);
    f.overkill = excess;
    if (was) {
        const e = fire(r, "dropped", target, sourceOf(f), via(f, { cause: sourceOf(f), ...context }));
        if (e.hit?.minHp && r.has(target))
            u.hp = Math.max(u.hp, e.hit.minHp);
    }
    if (!r.has(target))
        return;
    if (old && !r.alive(old.key) && u.hp > 0) {
        if (excess) {
            const original = u.hp;
            u.hp = Math.max(0, u.hp - excess);
            if (!u.hp)
                zero(f, excess - original, original, fatal);
        }
        return;
    }
    if (u.hp > 0 || u.dead)
        return;
    const instant = excess >= numeric(r, stats.maxHp, target, f.signal);
    if (instant && fire(r, "instantDeath", target, target, via(f)).stopped)
        return;
    const guard = (u.species && r.book.creatures.get(u.species)?.card?.stats.onZero) || undefined;
    const falls = u.npc && guard !== "falls" && !skips(r, target, "deathAtZero");
    // PHB 2014, с. 198. Решение принимает ударивший. Ноль после спасения,
    // урон по уже упавшему и гибель вместо падения этой развилки не дают.
    const spare = !f.cell?.blind && was > 0 && falls && !fatal && !u.object && !u.external && f.blow?.mode === "melee" &&
        r.has(f.by) && r.actor(f.by).player && !skips(r, target, "unconsciousAtZero") &&
        r.choose(f.by, "Удар", [{ id: "kill", name: "Добить" }, { id: "spare", name: "Оглушить" }], { knockout: target })[0] === "spare";
    if (!spare && (instant || fatal || falls)) {
        die(f);
        return;
    }
    u.stable = false;
    delete u.stableUntil;
    if (spare) {
        stabilize(f);
        const last = r.notices.findLast(n => n.kind === "damage" && n.to === target);
        if (last)
            last.spared = true;
    }
    if (!was) {
        u.failed = Math.min(3, u.failed + (f.crit ? 2 : 1));
        if (u.failed >= 3) {
            die(f);
            return;
        }
    }
    if (!skips(r, target, "unconsciousAtZero") && !liveOn(r, target, conditions.unconscious))
        applyEffect({ ...f, focus: undefined, cast: r.serial("zero") }, { do: "apply", what: conditions.unconscious });
}
export function take(f, hit, fatal = false) {
    const { r } = f, who = sourceOf(f), n = total(hit.pieces.map(p => p.amount));
    if (!r.has(f.target) || r.actor(f.target).dead)
        return;
    const e = fire(r, "damageRolled", who, f.target, via(f, { n, hit, cause: who }));
    if (e.stopped)
        return;
    if (hit.transfer)
        f = { ...f, target: hit.transfer };
    const id = f.target;
    if (!r.has(id) || r.actor(id).dead)
        return;
    const u = r.actor(id), was = u.hp;
    const dealt = reduce(f, { ...e, victim: id }, hit), split = hit.split;
    // SRD, «Перенос урона» и «Привязка». Связанный забирает свою половину того, что дошло. Доля дальше не делится.
    if (split && split.to !== id && r.has(split.to) && !r.actor(split.to).dead) {
        const all = total(Object.values(dealt)) * split.share, given = {};
        let left = split.up ? Math.ceil(all) : Math.floor(all);
        for (const [type, amount] of Object.entries(dealt)) {
            const part = Math.min(left, Math.ceil(amount * split.share));
            left -= part;
            if (part)
                given[type] = part;
            if (!(dealt[type] = amount - part))
                delete dealt[type];
        }
        take({ ...seed(r, split.to), by: who, cast: r.serial("share") }, { less: 0, scale: 1, shared: true, pieces: Object.entries(given).map(([type, amount]) => ({ amount, type, magical: true, faces: [], groups: [], ignore: "share" })) });
        if (!r.has(id))
            return;
    }
    if (id === r.marker?.id) {
        const c = f.cell;
        if (!c?.place)
            return;
        for (const [damageType, raw] of Object.entries(dealt)) {
            const z = r.alive(c.place);
            if (z?.kind !== "zone" || z.gaps?.some(p => p.x === c.at.x && p.y === c.at.y))
                break;
            const amount = hitZone(r, z, { at: c.at, damageType, amount: raw });
            r.notices.push({ kind: "damage", actor: who, ...noticeSite(f), ...noticeTarget(f), amount, damageType });
            f.dealt += amount;
        }
        return;
    }
    const hurt = total(Object.values(dealt));
    f.dealt = hurt;
    f.dealtOf = dealt;
    r.tally.set(f.cast, (r.tally.get(f.cast) ?? 0) + hurt);
    const temp = u.noHp ? 0 : Math.min(u.temp, hurt);
    // В разборе удара остаются и нулевые части. Для меток и последствий
    // учитываем лишь то, что дошло до цели после всех защит.
    const hp = was - (hurt - temp);
    if (hurt && !u.noHp && !u.external) {
        u.temp -= temp;
        const floor = Math.max(0, hit.minHp ?? 0, ...mods(r, id, "keepsHp", e).map(x => x.mod.at));
        u.hp = Math.max(Math.min(was, floor), hp);
        // PHB 261. Урон, который не добивает, больше оставшихся хитов и не нанёс.
        if (hit.minHp !== undefined)
            f.dealt = temp + was - u.hp;
    }
    // Смешанный удар снимает временные хиты один раз на все типы по порядку удара.
    let shield = temp, loss = was - u.hp;
    for (const damageType of new Set(hit.pieces.map(p => p.type))) {
        const amount = dealt[damageType] ?? 0, absorbed = Math.min(shield, amount), applied = Math.min(loss, amount - absorbed);
        shield -= absorbed;
        loss -= applied;
        r.notices.push({ kind: "damage", actor: who, ...noticeTarget(f), ...noticeSite(f), amount, damageType, ...(!u.noHp && !u.external && { absorbed, applied }) });
    }
    const taken = () => { if (r.has(id) && !u.dead)
        fire(r, "taken", who, id, via(f, { n: hurt, hit, cause: who })); };
    if (!hurt)
        return taken();
    u.turn.hurt += hurt;
    for (const [damageType, amount] of Object.entries(dealt))
        mark(r, "damage", who, id, damageType, amount);
    const received = { ...hit, pieces: hit.pieces.filter(p => dealt[p.type]) };
    const context = via(f, { n: hurt, hit: received, dealt, cause: who });
    fire(r, "hurt", id, id, context);
    if (r.has(id) && r.has(who))
        fire(r, "hurtBy", who, id, context);
    // PHB 287. Связанный получает столько же, сколько дошло до цели. Доля сама связь не вызывает.
    if (!hit.shared)
        for (const { mod, f: bond } of mods(r, id, "share", e)) {
            const other = role(bond, mod.with);
            if (other !== id && r.has(other) && !r.actor(other).dead)
                take({ ...seed(r, other), by: bond.source, cast: r.serial("share") }, { less: 0, scale: 1, shared: true, pieces: Object.entries(dealt).map(([type, amount]) => ({ amount, type, magical: true, faces: [], groups: [], ignore: "share" })) });
        }
    if (!r.has(id))
        return;
    // PHB 197. Лежащего на нуле убивает удар не меньше его максимума. Меряют весь полученный урон, вместе с временными хитами.
    if (!u.noHp && u.hp === 0)
        zero(f, was ? Math.max(0, -hp) : hurt, was, fatal, context);
    if (r.has(id) && u.focus)
        keepFocus(f, id, hurt);
    taken();
}
/** PHB 2014, с. 203. Урон или сильная помеха извне. */
export const environmentalConcentration = 10;
export function keepFocus(f, id, hurt = 0) {
    const dc = Math.max(environmentalConcentration, Math.floor(hurt / 2));
    if (banned(f.r, id, "concentrate") || !specialSave(f, stats.concentration, id, dc).pass)
        dropFocus(f.r, id);
}
/** PHB 196. Бросок мгновенной области не выдаёт присутствия скрытых
 * целей и не пропадает, если область пуста. Изменять в этом случае нечего. */
export function emptyDamage(f, d) {
    packet(f, d.n, kindOf(f, d.type), undefined, d.flat, d.magic);
}
/** Числа сохранённого профиля без книги роста. Прибавка ко всему
 * броску применяется один раз и не удваивается вместе с костями. */
function sheetDamage(f, type, first, firstType) {
    const c = f.casting, from = c?.magic;
    if (!c || !from || !f.spell || f.spell !== c.spell)
        return 0;
    const sheet = f.r.actor(c.by).skills;
    const base = "cast:" + c.spell.id + ":" + (from.cls ?? from.id) + ":" + c.slot + ":damage:";
    const read = (tag) => {
        const key = base + tag;
        const once = sheet[key + ":once"], used = key + ":" + f.cast;
        const flat = sheet[key] ?? 0;
        if (!once || f.r.tally.has(used))
            return flat;
        f.r.tally.set(used, 1);
        return flat + once;
    };
    return (first ? read("") : 0) + (firstType ? read(type) : 0);
}
/** XGE 165. Вид урона называет одна из выпавших костей, повтор грани даёт скачок. */
function typedByDie(f, d, c, first) {
    const { r } = f, p = packet(f, d.n, "", undefined, d.flat, d.magic);
    const faces = p.groups?.filter(g => g.sides === c.byDie).flatMap(g => p.faces.slice(g.first, g.first + g.count)) ?? [];
    const seen = [...new Set(faces)], options = seen.flatMap(n => c.from[n - 1] ?? []).map(o => ({ id: ref(o), name: o.name }));
    const id = r.choose(f.by, c.name, options)[0];
    f.picks[ref(c)] = [id];
    p.type = kindOf(f, c);
    const more = sheetDamage(f, p.type, first, true);
    if (more)
        p.amount += amount(f, more, { purpose: "damage" });
    if (seen.length < faces.length)
        f.leap = true;
    return p;
}
/** Кости прибавки входят в бросок урона, на крите их тоже вдвое больше (PHB 196). */
function raise(f, e, pieces) {
    const main = pieces[0];
    let floor = 0;
    for (const { mod, f: from, from: title } of mods(f.r, f.by, "num", e, f.by, stats.damage)) {
        if (!matchesStat(from, mod.what, stats.damage))
            continue;
        const faces = [], groups = [];
        const n = amount(from, mod.n, { purpose: "damage", who: f.by, title, type: main.type, faces, groups, crit: f.crit,
            max: f.live?.maxDamage || f.casting?.tweaks.some(x => x.max) });
        if (mod.by === "min")
            floor = Math.max(floor, n);
        else if (mod.by !== "add")
            reject("Урон удара меняют только прибавкой и нижней границей");
        else if (faces.length && n > 0)
            pieces.push({ amount: n, type: main.type, magical: main.magical, faces, groups });
        else
            main.amount += n;
    }
    main.amount = Math.max(main.amount, floor);
}
export function damage(f, ds, key) {
    const { r } = f;
    const pieces = ds.map((d, i) => {
        if (typeof d.type === "object" && d.type.kind === "choice" && d.type.byDie)
            return typedByDie(f, d, d.type, i === 0);
        const t = kindOf(f, d.type);
        const more = sheetDamage(f, t, i === 0, !ds.slice(0, i).some(prev => kindOf(f, prev.type) === t));
        const p = packet(f, more ? sum(d.n, more) : d.n, t, key && key + "/" + i, d.flat, d.magic);
        p.ignore = d.ignores;
        if (d.divide)
            p.amount = Math.floor(p.amount / (f.chosen?.length || 1));
        return p;
    });
    if (!pieces.length)
        return;
    const prior = f.roll?.pending;
    if (f.roll)
        delete f.roll.pending;
    for (const x of prior && f.blow?.weapon?.extra || []) {
        const p = packet(f, { n: "dice", count: x.dice[0], sides: x.dice[1] }, x.type, undefined, false, true);
        p.amount += x.flat ?? 0;
        pieces.push(p);
    }
    const context = via(f, { hit: { pieces, scale: 1, less: 0 } });
    // Прибавки «к урону удара» получает сам удар, а не отдельный урон,
    // которым на него ответили в том же событии.
    if (f.blow && f.blow !== f.signal?.blow || f.spell) {
        const e = { ...context, at: "damageRolled", key: r.event(), actor: f.by, victim: f.target };
        raise(f, e, pieces);
    }
    const halved = !!f.blow && mods(r, f.by, "attacksHalf", { ...context, at: "damageRolled", key: "", actor: f.by, victim: f.target }).length > 0;
    const minHp = ds.find(d => d.leaveHp !== undefined)?.leaveHp;
    const hit = { less: 0, ...prior, pieces: prior ? [...pieces, ...prior.pieces] : pieces,
        scale: (prior?.scale ?? 1) * (f.half ? 0.5 : 1) * (halved ? 0.5 : 1), minHp: minHp === undefined ? prior?.minHp : amount(f, minHp) };
    take(f, hit, ds.some(d => d.kills));
}
export function heal(f, d, key) {
    const { r, target } = f;
    const u = r.actor(target);
    if (u.dead && !d.revives || !d.revives && banned(r, target, d.temp ? "tempHp" : "heal", f.signal))
        return;
    if (d.revives) {
        delete u.dead;
        delete u.diedAt;
    }
    const max = numeric(r, stats.maxHp, target);
    if (d.divide)
        requireThat(f.share !== undefined, "Нет доли лечения");
    // PHB 60. Известная прибавка входит и в границы ответа «свой итог».
    // Добровольные добавки после броска остаются на событии healRolled.
    const pre = fire(r, "beforeHeal", sourceOf(f), target, via(f, { n: 0 }));
    const bonus = pre.n ?? 0;
    const formula = bonus ? { n: "sum", of: [...(typeof d.n !== "number" && d.n.n === "sum" ? d.n.of : [d.n]), bonus] } : d.n;
    const faces = [], groups = [];
    const base = d.max ? max : d.divide ? f.share + bonus :
        amount(f, formula, { purpose: "heal", key, faces, groups, max: pre.maxHealing || !!mods(r, target, "healMax").length });
    const healing = { amount: base, type: "heal", magical: !!f.spell, faces, groups };
    const e = fire(r, "healRolled", sourceOf(f), target, via(f, { n: base, healing }));
    const n = Math.max(0, (e.n ?? 0) + numeric(r, stats.healing, target, e));
    if (u.external || u.noHp) {
        f.healed = n;
        r.notices.push({ kind: "heal", ...noticeSite(f), actor: sourceOf(f), to: target, amount: n });
        return;
    }
    if (d.temp) {
        if (n <= 0)
            return;
        // PHB 198. Два одинаковых запаса могут иметь разные источники и сроки.
        const existing = d.lasts?.t === "spell" ? f.live ?? r.state.active.find(a => a.cast === f.cast && a.bearer === target && a.source === f.source) : undefined;
        if (u.temp > 0 && (n !== u.temp || !existing || existing.key !== u.tempSource) && r.choose(target, "Временные хиты", [{ id: "keep", name: String(u.temp) }, { id: "take", name: String(n) }])[0] !== "take")
            return;
        // У временных хитов со своим сроком нет собственных действий. Они
        // завершаются как прочие сроки, в том числе при перемотке времени.
        let source = existing?.key;
        if (!source && d.lasts && f.entry) {
            const timed = { ...bind(f, f.entry, target, d.lasts, d), kind: "spell" };
            if (!attach(f, timed))
                return;
            source = timed.key;
        }
        u.temp = n;
        u.tempSource = source ?? (f.cast || (f.entry && ref(f.entry)));
        return;
    }
    const before = u.hp;
    u.hp = Math.min(max, u.hp + n, d.upTo === undefined ? max : Math.max(u.hp, amount(f, d.upTo)));
    f.healed = u.hp - before;
    if (u.hp > 0) {
        u.success = u.failed = 0;
        u.stable = false;
        delete u.stableUntil;
    }
    if (u.hp > 0)
        for (const a of [...r.state.active])
            if (a.ref === ref(conditions.unconscious) && a.bearer === target)
                remove(r, a);
    if (d.stabilize)
        stabilize(f);
    r.notices.push({ kind: "heal", ...noticeSite(f), actor: sourceOf(f), to: target, amount: n, applied: f.healed, ...(d.stabilize && { stable: true }), ...(d.name && { name: d.name }) });
    fire(r, "healed", sourceOf(f), target, via(f, { n: f.healed }));
}
