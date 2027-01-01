import { sunlit } from "./disturbance.js";
import { span } from "./life.js";
import { understandsSpeech } from "./speech.js";
import { metalOf, wearsMetal } from "../data/armor.js";
import { armorKinds, conditions, roles, stats, types } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { matches, picked, picks, role, selected } from "./frame.js";
import { amount, levels, sizeIndex } from "./numbers.js";
import { barrier, crossesZone, sweptCells } from "./barriers.js";
import { nearArea } from "./arena.js";
import { aloft, apart, planeOf, together, banned, canSee, center, inPlainSight, inside, bathed, liveOn, mods, pointDistance, sizeOf, tunes, wide } from "./sources.js";
import { allowance, numeric, statSpeed } from "./value.js";
import { never, own } from "./world.js";
/** Это о чужом видно без его листа: жив ли, лежит ли, когда умер. */
export const evident = (c) => c.if === "dead" || c.if === "diedWithin" || c.if === "hp" && (c.at === "zero" || c.at === "dying" || c.at === "positive") ||
    c.if === "not" && evident(c.of) || (c.if === "any" || c.if === "all") && c.of.every(evident);
export const testAll = (f, list) => !list || list.every(c => condition(f, c));
const one = (f, x) => x.kind === "choice" && "from" in x ? selected(f, x)?.id : x.id;
export const holds = (f, i, what) => !what.length || what.some(t => {
    const x = one(f, t);
    return !!x && (x === i.id || x === i.baseId || x === i.kind || x === i.armor?.cat || x === i.weapon?.id || i.tags?.includes(x) ||
        i.weapon?.props.includes(x) || i.weapon?.tags.includes(x) || i.ref === ref(t) || (x === "any" && !!i.armor && i.armor.cat !== "shield"));
});
const zoneOf = (f, item) => f.r.state.active.find((a) => a.kind === "zone" && (item === "this" ? (f.live?.kind === "zone" ? a.key === f.live.key : a.cast === f.cast) : a.ref === ref(item) && a.source === f.source));
const compare = (a, min, max) => (min === undefined || a >= min) && (max === undefined || a <= max);
const able = (f, u) => !u.dead && !banned(f.r, u.id, "action", f.signal);
import { spellLists } from "./heroData.js";
/** Шаги вместе с вложенными: взрыв после промаха, вторая цель, выбранный вариант. */
const nested = (steps) => steps.flatMap(s => [s, ...nested(s.do === "each" || s.do === "later" ? s.then : s.do === "when" || s.do === "try" ? [...s.then ?? [], ...s.otherwise ?? [], ..."anyway" in s && s.anyway || []] :
        s.do === "pick" ? s.from.flatMap(v => v.do) : [])]);
export function spellMatches(f, spell, is, slot) {
    if (!spell)
        return false;
    const caster = f.r.actor(f.by), classes = own(spellLists, spell.id) ?? [];
    if (is.classList && !classes.some(id => (caster.build?.classes?.[id] ?? 0) > 0))
        return false;
    if (is.cls && !classes.some(id => is.cls.kind === "class" ? id === is.cls.id :
        picks(f, is.cls).some(p => p === "class:" + id || p === id)))
        return false;
    const lv = slot ?? spell.level, num = (v) => v === undefined ? undefined : amount(f, v);
    if (!compare(lv, num(is.minLevel), num(is.maxLevel)))
        return false;
    if ((is.cantrip && spell.level !== 0) || (is.ritual && !spell.ritual) || (is.concentration && !spell.concentration) ||
        (is.slot && !(slot && slot > 0)) || (is.time && (spell.cast.kind !== "how" || (spell.cast.id !== is.time && !(is.time === "reaction" && spell.cast.id === "react")))))
        return false;
    if (is.school && ![is.school].flat().some(s => same(s, spell.school)))
        return false;
    if ((is.one && !is.one.some(v => same(v, spell))) || (is.picked && !picked(f, is.picked, spell)))
        return false;
    const set = spell.parts, ats = set.flatMap(p => p.at ? [p.at] : []);
    if (is.minMinutes !== undefined) {
        const rounds = amount(f, is.minMinutes) * 10;
        const context = { ...f, slot: lv };
        if (!set.some(p => [...p.do ?? [], ...p.anyway ?? [], ...p.orElse ?? []].some(s => "lasts" in s && s.lasts && s.lasts !== "double" && span(context, s.lasts).some(e => (e.rounds ?? 0) >= rounds))))
            return false;
    }
    // PHB 203. Слова заклинания слышны, если их не убрали.
    const cast = f.signal?.casting ?? f.casting;
    if (is.aloud && (!spell.components.includes("v") || cast?.mute || cast?.tweaks.some(t => t.silent)))
        return false;
    if (is.save && !set.some(p => p.check?.check === "save"))
        return false;
    if ((is.attack || is.rangedAttack) && !set.some(p => p.check?.check === "attack" && (!is.rangedAttack || p.check.mode === "ranged")))
        return false;
    if ((is.shape || is.area) && !ats.some(a => a.a === "area" && (!is.shape || a.shape.s === is.shape)))
        return false;
    if (is.range && !ats.some(a => is.range === "self" ? a.a === "role" && a.who.id === "me" :
        "range" in a && (is.range === "touch" ? a.range === "touch" : typeof a.range === "number")))
        return false;
    if (is.minRange !== undefined && !ats.some(a => "range" in a && typeof a.range === "number" && a.range >= amount(f, is.minRange)))
        return false;
    if ((is.single || is.maxTargets !== undefined) && !ats.some(a => a.a === "creature" &&
        amount({ ...f, slot: lv }, a.count ?? 1) <= amount(f, is.maxTargets ?? 1)))
        return false;
    if (is.damage || is.heals || is.harmful) {
        const steps = nested(set.flatMap(p => [...p.do ?? [], ...p.anyway ?? [], ...p.orElse ?? []]));
        if (is.heals && !steps.some(s => s.do === "heal" && !s.temp))
            return false;
        if (is.harmful && !steps.some(s => s.do === "damage" || s.do === "kill" || s.do === "apply" && s.what.kind === "effect" && s.what.sort === "debuff") &&
            !set.some(p => p.check?.check === "attack" || p.check?.check === "save"))
            return false;
        const kinds = is.damage;
        if (kinds && !steps.some(s => {
            if (s.do !== "damage")
                return false;
            if (kinds === "any")
                return true;
            const type = s.type;
            if (typeof type === "string")
                return false;
            if (type.kind !== "choice")
                return kinds.some(k => same(k, type));
            const chosen = f.signal?.casting?.choices?.[ref(type)] ?? picks(f, type);
            return kinds.some(k => chosen.includes(ref(k)) || chosen.includes(k.id));
        }))
            return false;
    }
    return true;
}
/** «С прошлого хода». В свой ход это всё, что было после конца предыдущего своего,
 * в чужой — весь последний свой ход и то, что после него. PHB 48. */
function sinceTurn(clock, id) {
    const own = clock.marks.filter(m => m.by === id && m.kind === "start"), last = own.at(-1);
    return last?.turn === clock.turn ? (own.at(-2)?.turn ?? -1) + 1 : last?.turn ?? 0;
}
export function straightRun(u, target) {
    const path = u.turn.trail;
    let dx, dy, n = 0;
    for (let i = path.length - 1; i > 0; i--) {
        const a = path[i - 1], b = path[i], x = b.x - a.x, y = b.y - a.y;
        if (dx !== undefined && (dx !== x || dy !== y))
            break;
        if (target && (x * (target.position.x - a.x) + y * (target.position.y - a.y) <= 0))
            break;
        dx = x;
        dy = y;
        n += Math.max(Math.abs(x), Math.abs(y)) * 5;
    }
    return n;
}
/** MM RU, с. 6–7. Исчадия, небожители, феи и элементали родом с других планов. */
/** Одно вместо другого: то, на чём стоят. */
const floors = new Set(["water", "runningWater", "ice", "mud", "sand", "stone", "earth", "snow"]);
const elsewhere = new Set([types.celestial.id, types.elemental.id, types.fey.id, types.fiend.id]);
function condition(f, c) {
    f.r.observe("cond", c, f.by);
    const yes = evaluate(f, c);
    f.r.observe(yes ? "passed" : "failed", c, f.by);
    return yes;
}
function evaluate(f, c) {
    const { r, signal: e, blow: b } = f, clock = r.state.clock;
    const who = (v) => role(f, v), n = (v) => amount(f, v);
    const id = "who" in c && c.who?.kind === "role" ? who(c.who) : f.owner;
    // Носимый предмет имеет свой номер в инвентаре, но не обязан занимать клетку.
    if (c.if === "carriesAt") {
        const owner = r.actor(who(c.by));
        return id ? owner.items.some(i => i.id === id && i.count > 0) :
            !owner.inventoryKnown && same(c.who, roles.container) && !!f.live;
    }
    const u = own(r.state.actors, id) ?? r.implements.get(id) ?? (r.marker?.id === id ? r.marker : undefined);
    if (!u)
        return false;
    const flag = (name) => !!u.flags?.includes(name);
    const spot = "who" in c && c.who?.kind === "role" && same(c.who, roles.target) ? f.spot : f.ground;
    const terrain = (t) => {
        const laid = r.state.active.flatMap(a => {
            const g = a.kind === "zone" && r.book.of("zone", a.ref)?.ground;
            return g && inside(r, a, id, spot) ? [g] : [];
        });
        if (!floors.has(t))
            return laid.includes(t) || r.map.terrain(spot ?? u.position).includes(t);
        // Летящий под ногами ничего не имеет. Последнее место меняет то, что было на карте: лёд вместо воды, сухое дно.
        if (!spot && aloft(r, id) && !u.object)
            return false;
        const now = laid.findLast(g => floors.has(g));
        return now ? now === t : r.map.terrain(spot ?? u.position).includes(t);
    };
    const dist = (a, other) => together(r, a, other) ? apart(r, a, other) : Infinity;
    const speed = () => numeric(r, statSpeed("walk"), id, e);
    const rec = f.roll ?? e?.check;
    const spell = e?.casting?.spell ?? f.spell;
    switch (c.if) {
        case "not": return !condition(f, c.of);
        case "any": return c.of.some(v => condition(f, v));
        case "all": return testAll(f, c.of);
        case "same": return who(c.a) === who(c.b);
        case "side": return matches(f, c.is, id);
        case "type": return "kind" in c.of ? picks(f, c.of).some(x => x === u.type || x === "type:" + u.type) : c.of.some(t => t.id === u.type);
        case "kind": return c.of.some(t => u.kinds.includes(t.id));
        case "isOne": {
            const kin = u.species && r.book.creatures.get(u.species)?.kin;
            return c.of.some(t => u.species === ref(t) || kin === ref(t));
        }
        case "size": return compare(sizeIndex(sizeOf(r, u)), c.min?.step, c.max?.step);
        case "sizeVs": return sizeIndex(sizeOf(r, u)) <= sizeIndex(sizeOf(r, r.actor(who(c.than)))) + c.over;
        case "hp": {
            if (u.looks && evident(c))
                return c.at === "positive" ? u.looks === "up" : c.at === "zero" ? u.looks !== "up" : u.looks === "down" && !u.dead;
            const hp = u.hp, max = numeric(r, stats.maxHp, id, e);
            switch (c.at) {
                case "full": return hp >= max;
                case "hurt": return hp < max;
                case "belowHalf": return hp * 2 < max;
                case "atMostHalf": return hp * 2 <= max;
                case "positive": return hp > 0;
                case "dying": return !u.noHp && hp === 0 && !u.dead && !u.stable;
                case "zero": return hp === 0;
                default: return never(c.at);
            }
        }
        case "score": return compare(numeric(r, stats.score(c.ability), id, e), c.min, c.max);
        case "level": return levels(u, c.cls) >= c.min;
        case "hpUpTo": return u.hp <= n(c.n);
        case "maxHpUpTo": return numeric(r, stats.maxHp, id, e) <= n(c.n);
        case "levelUpTo": return u.level <= n(c.n);
        case "crUpTo": return (u.cr ?? u.level) <= n(c.n);
        case "hpFrom": return u.hp >= n(c.n);
        case "crFrom": return (u.cr ?? u.level) >= n(c.n);
        case "speedFrom": return speed() >= n(c.n);
        case "speedZero": return speed() <= 0;
        case "turnOf": return clock.current === id;
        case "round": return clock.round === c.n;
        case "numberFrom": return n(c.n) >= n(c.min);
        case "wears": {
            if (c.what.some(w => same(w, armorKinds.metal)) &&
                (metalOf(u.species && r.book.creatures.get(u.species)?.card?.creature.id) ||
                    wearsMetal(u.items.map(i => ({ equipped: !!i.worn, baseId: i.baseId ?? null })))))
                return true;
            return u.items.some(i => i.worn && holds(f, i, c.what));
        }
        case "carries": return u.items.some(i => holds(f, i, c.what));
        case "onlyHolds": return u.items.filter(i => i.held).every(i => holds(f, i, c.what));
        case "holds": return u.items.some(i => i.held && (!c.as || i.weapon?.tags.includes(c.as.id) || i.tags?.includes(c.as.id)) &&
            (!c.proficient || i.weapon?.proficient) && holds(f, i, c.what));
        case "attuned": return u.items.some(i => i.attuned && holds(f, i, [c.what]));
        case "soleWeapon": return u.items.filter(i => i.held && i.weapon).length === 1 && !u.items.some(i => i.held && i.handed === 2);
        case "hands": return 2 - u.items.reduce((s, i) => s + (i.held ? i.handed ?? 1 : 0), 0) >= c.free;
        case "arm": return !!b && c.has.some(h => { const k = one(f, h); return !!k && (b.props.includes(k) || b.tags.includes(k) || b.weapon?.id === k); });
        case "blow": return !!b && c.is.every(x => b.tags.includes(x.id));
        case "uses": return same(b?.ability ?? b?.arm ?? rec?.ability, c.ability);
        case "distance": return !!b && (dist(e?.actor ?? f.by, f.target) > b.range ? !!c.long : !!c.short);
        case "knowsSlot": return (u.pact?.level ?? 0) >= c.level ||
            Object.entries(u.slotMax).some(([l, max]) => +l >= c.level && max > 0);
        case "spell": {
            // При проверке самого применения важен выбранный источник мультикласса.
            // В каталоге и при подготовке выбор по-прежнему идёт по спискам.
            const magic = e?.casting?.magic;
            if (c.is.own && (!f.entry || magic?.via !== ref(f.entry)))
                return false;
            if (magic?.cls && c.is.cls?.kind === "class") {
                if (magic.cls !== c.is.cls.id)
                    return false;
                return spellMatches(f, spell, { ...c.is, cls: undefined }, e?.casting?.slot ?? f.slot);
            }
            return spellMatches(f, spell, c.is, e?.casting?.slot ?? f.slot);
        }
        case "damage": return c.is.some(t => e?.hit?.pieces.some(p => p.type === one(f, t)) || e?.at === "hit" && !!e.hit?.types?.includes(one(f, t) ?? "") || !!e?.dealt?.[one(f, t) ?? ""]);
        case "from": return c.what.some(w => typeof w === "string" ? w === "this" ? !!f.live && (f.live.key === e?.active?.key ||
            !e?.active && e?.at === "acted" && !!f.live.cast && f.live.cast === e.cast) : e?.at === "used" :
            ref(w) === e?.ref || ref(w) === e?.through || same(w, e?.via) || ref(w) === e?.active?.ref || e?.at === "applied" && ref(w) === e.active?.origin || same(w, spell));
        case "within": return dist(id, who(c.of)) <= n(c.feet);
        case "beyond": return dist(id, who(c.of)) > n(c.feet);
        case "atDistance": return dist(id, who(c.of)) === n(c.feet);
        case "sees": {
            if (c.what !== "this" && c.what.kind === "role") {
                const own = c.ignoreThis && f.live ? r.book.of("effect", f.live.ref)?.mods ?? [] : [];
                for (const m of own)
                    r.guard.add(m);
                try {
                    return canSee(r, id, who(c.what), e);
                }
                finally {
                    for (const m of own)
                        r.guard.delete(m);
                }
            }
            const a = zoneOf(f, c.what);
            return !!a && r.map.sees(u.position, center(r, a));
        }
        case "hears": return !banned(r, id, "hear", e) && !banned(r, id, "senses", e) &&
            !mods(r, id, "silence", e).length && !mods(r, who(c.what), "silence", e).length &&
            !(r.has(who(c.what)) && barrier(r, "sound", id, r.actor(who(c.what)).position, u.position, e));
        case "touches": return dist(id, who(c.what)) <= 5;
        case "hidden": return !!u.hiddenFrom?.includes(who(c.from));
        case "able": return able(f, u);
        case "conscious": return !u.dead && !liveOn(r, id, conditions.unconscious) && !bathed(r, id, conditions.unconscious);
        case "isObject": return !!u.object;
        case "dead": return !!u.dead;
        case "surprised": return !!u.turn.surprised || !!liveOn(r, id, conditions.surprised);
        case "outOfSight": return !r.actors().some(v => v.side !== u.side && !v.dead && !v.object && canSee(r, v.id, id, e) && inPlainSight(r, v.id, id, e));
        case "notActed": return !clock.marks.some(m => m.by === id && m.kind === "start");
        case "airborne": return aloft(r, id);
        case "inWater": return terrain("water") || flag("underwater");
        case "willing": {
            if (e?.at === "targeted" && e.casting && id === f.owner && id === e.victim && id !== e.casting.by) {
                if (flag("unwilling") || r.preview || r.proposing)
                    return false;
                return r.choose(id, f.entry?.name ?? "Согласие", [{ id: "yes", name: "Принять" }, { id: "no", name: "Отказаться" }])[0] === "yes";
            }
            if (id === f.owner || u.side === r.actor(f.owner).side && !flag("unwilling"))
                return true;
            if (flag("unwilling"))
                return false;
            return r.preview || r.proposing || r.choose(id, f.entry?.name ?? "Согласие", [{ id: "yes", name: "Да" }, { id: "no", name: "Нет" }])[0] === "yes";
        }
        case "spellTarget": return !!spell && (e?.victim === id || f.chosen?.includes(id) === true);
        case "changedForm": return r.state.active.some(a => a.kind === "form" && a.bearer === id);
        case "summonedOne": return !!u.summonedBy;
        case "canSee": return !banned(r, id, "senses", e) && !banned(r, id, "see", e);
        case "hasMouth":
        case "canSmell": return !flag("no:" + c.if) && !u.object;
        case "canSpeak": return !banned(r, id, "speak", e) && !mods(r, id, "silence", e).length;
        case "plane": return planeOf(r, id) === c.is || (c.is === "native" && !flag("visitor") && (flag("native") || !elsewhere.has(u.type)));
        case "samePlane": return together(r, id, who(c.with));
        case "summonedBy": return u.summonedBy === who(c.with);
        case "linked": return r.state.active.some(a => a.bearer === id && r.state.active.some(b => b.bearer === who(c.with) && b.cast === a.cast));
        // Помета из файла лежит на самой вещи, а не среди начатого за столом.
        case "active": return !!liveOn(r, id, c.what, f, c.mine) || !!u?.items?.some(i => (i.worn || i.held) && i.enchantments?.includes(ref(c.what))) || !c.mine && Object.values(conditions).some(v => same(v, c.what)) && bathed(r, id, c.what);
        case "stacks": return (liveOn(r, f.bearer, c.of, f)?.stacks ?? 0) >= c.min;
        case "under": return r.state.active.some(a => a.origin === ref(c.what) && a.bearer === id && (!c.mine || a.source === f.owner));
        case "maintains": return r.state.active.some(a => a.source === f.owner && a.ref === ref(c.what));
        case "inside": {
            const a = zoneOf(f, c.zone);
            return !!a && inside(r, a, id, undefined, c.whole);
        }
        case "placed": return !!zoneOf(f, c.zone);
        case "nearZone": {
            const a = zoneOf(f, c.zone);
            return !!a && planeOf(r, id) === "material" && nearArea(a.area, center(r, a), n(c.feet), u.position, wide(r, u), r.map.distance);
        }
        case "concentrating": return !!u.focus && (!c.is || r.state.active.some(a => a.focus === u.focus && spellMatches(f, r.book.of("spell", a.origin), c.is, a.slot)));
        case "mode": return c.is === "advantage" ? !!rec?.adv && !rec.dis || !!f.entry && tunes(f, f.entry).some(t => t.drop === "advantage") : c.is === "disadvantage" ? !!rec?.dis && !rec.adv : !rec?.dis || rec.adv;
        case "natural": return !!rec && compare(rec.die, c.from, c.to);
        case "total": return !!rec && compare(rec.total, c.min === undefined ? undefined : n(c.min), c.max === undefined ? undefined : n(c.max));
        case "crit": return !!rec?.crit;
        case "success": return !!rec?.pass;
        case "failure": return !!rec && !rec.pass;
        case "test": return !!rec && (c.is === "save" ? rec.kind === "save" : rec.kind === "ability" || rec.kind === "contest") &&
            (!c.of?.length || c.of.some(x => same(x, rec.ability) || same(x, rec.stat.of))) &&
            (!c.against || c.against.some(x => rec.against?.some(y => typeof x === "string" || typeof y === "string" ? x === y : same(x, y)))) &&
            (!c.death || same(rec.stat, stats.death)) && (!c.concentration || same(rec.stat, stats.concentration)) &&
            (!c.proficient || u.trained.includes(rec.stat.of?.id ?? "")) && (!c.magic || !!spell || !!e?.magic);
        case "did": return clock.marks.some(m => m.by === id && m.ref === ref(c.what) && (c.when === "rest" ? m.kind === "rest" : m.turn === clock.turn - (c.when === "lastTurn" ? 1 : 0)));
        case "tookDamage": return clock.marks.some(m => m.kind === "damage" && m.to === id &&
            (c.when === "turn" ? m.turn === clock.turn : m.turn >= sinceTurn(clock, id)) &&
            (!c.by || m.by === who(c.by)) && (!c.types || c.types.some(t => t.id === m.ref)));
        case "attacked": return clock.marks.filter(m => (c.when === "turn" ? m.turn === clock.turn : m.turn >= sinceTurn(clock, id)) && m.by === id && m.kind === "attack").map(m => m.to).some(t => matches(f, c.whom, t));
        case "moved": return compare(c.straight ? straightRun(u, c.toward ? r.actor(who(c.toward)) : undefined) : u.turn.moved, c.min === undefined ? undefined : n(c.min), c.max === undefined ? undefined : n(c.max)) && (!c.inReachOf || dist(id, who(c.inReachOf)) <= 5);
        case "movedBy": return e?.movement === c.way;
        case "picked": return c.option.some(o => picked(f, c.choice, o));
        case "knows": {
            const k = c.what === "this" ? f.live?.origin : ref(c.what);
            return !!k && (c.before ? u.known.includes(k) || u.build?.learned?.includes(k) === true : r.book.ownedBy(u).includes(k));
        }
        case "pool": {
            const stock = u.stock[ref(c.of.sharedWith ?? c.of)], left = stock ? stock.max - stock.used : n(c.of.starts ?? c.of.max);
            return c.is === "left" ? left > 0 : c.is === "empty" ? !left : left < Math.max(stock?.max ?? 0, n(c.of.max));
        }
        case "beside":
        case "nobody": {
            const anchor = who(c.to), range = c.feet === "weapon" ? b?.range ?? 5 : c.feet === "any" ? Infinity : n(c.feet);
            const candidates = r.actors().filter(a => !a.dead && !a.object && (a.id !== anchor || f.spot && same(c.to, roles.target)) && matches(f, c.who, a.id) &&
                (f.spot && same(c.to, roles.target) ? pointDistance(r, a, f.spot) : dist(a.id, anchor)) <= range && !c.except?.some(x => who(x) === a.id) && (c.if === "nobody" ||
                ((!c.able || able(f, a)) && testAll({ ...f, target: a.id }, c.which))));
            return c.if === "nobody" ? candidates.length === 0 : candidates.length >= (c.min ?? 1);
        }
        case "terrain": {
            if (terrain(c.is))
                return true;
            const title = r.map.unknownTerrain?.[c.is];
            if (!title || !spot)
                return false;
            if (r.preview || r.proposing)
                return true;
            return r.choose("gm", f.part?.name ?? "Место", [{ id: "yes", name: title }, { id: "no", name: "Нет" }])[0] === "yes";
        }
        case "insideGround": return c.of.every(terrain);
        case "terrainCause": return terrain(c.is) && (c.magic === undefined || c.magic === !!e?.magic) &&
            (!c.impedes || terrain("difficult") || !!mods(r, id, "difficult", e).length);
        case "sameGround": return terrain(c.is) && r.map.terrain(r.actor(who(c.with)).position).includes(c.is);
        case "nearGround": return nearby(r, spot ?? u.position, n(c.feet), p => r.map.terrain(p).includes(c.is));
        case "light": {
            const sun = flag("sun") || r.map.lighting?.(u.position) === "sun" || sunlit(r, u);
            const lit = sun ? "sun" : r.map.lighting?.(u.position) ?? (flag("dark") ? "dark" : flag("dim") ? "dim" : "bright");
            return c.is.includes(lit) || sun && c.is.includes("bright");
        }
        case "againstWind": {
            const flow = f.live?.kind === "zone" ? f.live.flow : undefined, to = f.ground ?? e?.to, from = f.ground ? u.position : e?.from;
            if (flow === undefined || !to || !from)
                return false;
            const turn = flow * Math.PI / 4;
            return (to.x - from.x) * Math.sin(turn) - (to.y - from.y) * Math.cos(turn) < -1e-6;
        }
        case "crosses": {
            const a = zoneOf(f, c.zone);
            if (!a || !e)
                return false;
            if (e.at === "casted")
                return sweptCells(r, a, e.casting).length > 0;
            if (e.movement && e.from && e.to)
                return inside(r, a, e.actor, e.from) !== inside(r, a, e.actor, e.to);
            const start = e.from ?? e.casting?.origin ?? (r.has(e.actor) ? r.actor(e.actor).position : undefined);
            const end = e.to ?? (r.has(e.victim) ? r.actor(e.victim).position : undefined);
            return !!start && !!end && crossesZone(r, a, start, end);
        }
        case "noFreeSpace": return !nearby(r, u.position, n(c.n), p => r.map.walkable(p, id) && !r.actors().some(a => r.map.distance(a.position, p) === 0));
        case "cornered": return !nearby(r, u.position, 5, p => r.map.distance(u.position, p) > 0 &&
            r.map.walkable(p, id) && !r.actors().some(a => distTo(a, p)));
        case "covered": {
            const cover = r.map.cover(r.actor(who(c.from)).position, u.position);
            return c.is === "total" ? cover === "total" : cover !== 0;
        }
        case "inReach": return dist(id, who(c.of)) <= numeric(r, stats.reach, who(c.of), e);
        case "inRange": return !!b && dist(id, e?.actor ?? f.by) <= (b.weapon?.long ?? b.range);
        case "remainingMovement": return allowance(r, id, "walk", e).feet - u.turn.moved >= n(c.feet);
        case "everyFeet": return u.turn.moved > 0 && u.turn.moved % n(c.n) === 0;
        case "jumpedAtLeast": return (e?.n ?? 0) >= n(c.n) && !!e?.movement;
        case "fallUpTo": return (e?.n ?? 0) <= n(c.n);
        case "weightUpTo": return (u.weight ?? numeric(r, stats.weight, id, e)) <= n(c.n);
        case "grapples": return r.state.active.some(a => a.bearer === who(c.with) && a.source === id && liveOn(r, a.bearer, conditions.grappled, f, true));
        case "mounted": return !!u.mount;
        case "riding": return u.mount === who(c.with);
        case "seesCause": return canSee(r, id, e?.casting?.by ?? e?.actor ?? f.source, e);
        case "hasReaction": return u.turn.reaction > 0 && !banned(r, id, "reaction", e);
        case "hasBonus": return u.turn.bonus > 0 && !banned(r, id, "bonus", e);
        case "proficientArm": return !!b?.weapon?.proficient || !!b?.tags.includes("natural");
        case "magicDamage": return !!e?.hit?.pieces.some(p => p.magical) || !!e?.magic;
        case "magicHealing": return !!spell || !!e?.magic;
        case "magicEffect": return !!spell || !!e?.magic || !!e?.active?.origin.startsWith("spell:");
        case "singleTarget": return (f.count ?? f.chosen?.length ?? e?.aimed ?? 1) === 1;
        case "dealtUpTo": return (e?.n ?? f.dealt) <= n(c.n);
        case "droppedBy": return !!e?.dealt?.[c.type.id] && (e.at === "dropped" || u.hp === 0);
        case "madeDuring": return (e?.active?.created ?? clock.sequence + 1) >= (liveOn(r, f.bearer, c.what, f)?.created ?? Infinity);
        case "diedWithin": {
            if (u.diedAt === undefined)
                return false;
            const t = c.time;
            const seconds = t.t === "days" ? 86400 : t.t === "hours" ? 3600 : t.t === "minutes" ? 60 : 6;
            return t.t === "forever" || ("n" in t && clock.elapsed - u.diedAt <= n(t.n) * seconds);
        }
        case "immuneTo": return mods(r, id, ["guard", "immune"], e).some(({ mod, f: source }) => {
            if (mod.m === "immune")
                return typeof mod.to === "string" ? mod.to === c.what : mod.to.some(x => typeof c.what === "object" && same(x, c.what));
            if (mod.how !== "immune" || typeof c.what === "string" || c.what.kind !== "damage")
                return false;
            const type = c.what;
            return mod.to === "all" || ("kind" in mod.to ? picked(source, mod.to, type) : mod.to.some(t => same(t, type)));
        });
        case "running": return r.state.active.some(a => a.source === f.owner && a.origin === ref(c.what));
        case "exists": return r.state.active.some(a => a.source === f.owner && a.ref === ref(c.what)) ||
            r.actors().some(a => a.items.some(i => i.ref === ref(c.what) && i.maker === f.owner));
        case "withThis": return !!(f.item ?? f.live?.item) && (f.item ?? f.live?.item) === (e?.released ?? e?.blow?.item ?? e?.blow?.weapon?.id ?? f.aim.weapon)
            && (!e?.blow || !e.actor || e.actor === role(f, roles.holder));
        case "spentThisTurn": return clock.marks.some(m => m.turn === clock.turn && m.kind === "spent" && m.by === f.owner && m.ref === ref(c.pool));
        case "firstTime": {
            if (c.per === "effect")
                return !f.live?.activeWhile?.includes(f.index);
            const target = c.per === "cast" ? e?.cast ?? f.cast : f.live?.kind === "zone" ? f.bearer : undefined;
            return !clock.marks.some(m => m.by === f.owner && m.kind === "part" && m.ref === f.key + "/" + f.index &&
                m.to === target && (c.per === "turn" ? m.turn === clock.turn : c.per === "round" ? m.round === clock.round : true));
        }
        case "causedBy": return matches(f, c.who, e?.cause ?? e?.casting?.by ?? (e?.at === "applied" ? e.active?.source : undefined) ?? e?.actor ?? f.by);
        case "castBefore": return (c.when === "turn" ? u.turn.spells : u.lastSpells ?? []).some(x => spellMatches(f, r.book.of("spell", x.ref), c.is, x.level));
        case "wasSurprised": return u.turn.surprised === true || clock.marks.some(m => m.kind === "surprised" && m.by === id);
        case "breathes": return !banned(r, id, "breathe", e) && !mods(r, id, "breathing", e).some(x => x.mod.medium === "none");
        case "breathesIn": {
            const modes = mods(r, id, "breathing", e);
            return !banned(r, id, "breathe", e) && (modes.length ? modes.some(x => x.mod.medium === c.medium || x.mod.medium === "both") : c.medium === "air");
        }
        case "awareOf": return canSee(r, id, who(c.of), e) || (!banned(r, id, "hear", e) && !r.actor(who(c.of)).hiddenFrom?.includes(id));
        case "senseReaches":
        case "sense": {
            let max = u.senses[c.is] ?? 0, add = 0;
            if (c.if === "sense" && c.from === "race")
                return (u.racialSenses?.[c.is] ?? 0) > 0;
            for (const v of mods(r, id, "sense", e))
                if (v.mod.is === c.is) {
                    const value = amount(v.f, v.mod.feet);
                    if (v.mod.add)
                        add += value;
                    else
                        max = Math.max(value, max);
                }
            return max + add > 0 && (c.if === "sense" || max + add >= dist(id, who(c.to)));
        }
        case "understands": {
            if (mods(r, id, "commonLanguage", e).length || mods(r, f.owner, "commonLanguage", e).length)
                return true;
            return understandsSpeech(u, r.actor(f.owner)) ?? (r.preview || r.proposing ||
                r.choose("gm", "Понимает речь", [{ id: "yes", name: "Да" }, { id: "no", name: "Нет" }])[0] === "yes");
        }
        case "hasLanguage": return !!u.languages?.length;
        case "canChangeForm": return !banned(r, id, "changeForm", e);
        case "sameSpecies": {
            const other = r.actor(who(c.other));
            return u.species ? u.species === other.species : !!u.build?.race && u.build.race === other.build?.race;
        }
        case "isGood": return !!u.alignment?.includes("good");
        case "isEvil": return !!u.alignment?.includes("evil");
        case "isFlesh": return !u.object && !flag("inorganic") && u.type !== "construct";
        case "intact": return !flag("destroyed");
        // Время суток знает мастер.
        case "atNight": return clock.night ?? (e?.key === "preview" ? false : r.preview || r.proposing || r.choose("gm", "Сейчас ночь?", [{ id: "yes", name: "Да" }, { id: "no", name: "Нет" }])[0] === "yes");
        case "isWeapon": return !!u.items.some(i => i.weapon && i.id === f.target) || flag("weapon");
        case "isArmor": return flag("armor") || flag("shield");
        case "isShield": return flag("shield");
        case "skillTraining": {
            const k = one(f, c.what);
            return !!k && (u.expertise.includes(k) || (c.how === "proficient" && u.trained.includes(k)));
        }
        case "usingFocus": return (c.what === "this" ? f.live?.item === f.item : !!f.item && u.items.some(i => i.id === f.item && i.ref === ref(c.what)));
        case "attunedBy":
        case "wornBy": return u.items.some(i => i.id === f.item && (c.if === "attunedBy" ? i.attuned : i.worn));
        case "heldInHandBy": return u.items.some(i => i.id === (f.live?.item ?? f.item ?? f.target) && i.held);
        case "carriedBy": return u.items.some(i => i.id === f.target);
        case "heldBy": return u.items.some(i => i.held && i.id === (f.live?.item ?? f.item ?? f.target));
        case "madeBy": return u.summonedBy === who(c.by) || r.actors().some(a => a.items.some(i => i.id === id && i.maker === who(c.by)));
        case "lost": return !r.actors().some(a => a.items.some(i => i.ref === ref(c.item) && i.maker === f.owner));
        case "nearItem": return r.actors().some(a => dist(id, a.id) <= n(c.feet) && a.items.some(i => holds(f, i, [c.item])));
        case "armMaterial": return !!b?.tags.includes(c.material);
        case "mundaneAmmo": return u.items.some(i => i.count > 0 && !i.magic && (i.kind === "ammo" || i.weapon?.props.includes("thrown")));
        case "rockLike": return !!b?.tags.includes("rock");
        case "inInventory": return r.actors().some(a => a.items.some(i => i.id === id));
        case "worn":
            if (id === f.equipment?.holder)
                return true;
            if (id === f.live?.bearer && f.live?.item)
                return u.items.some(i => i.id === f.live?.item && (i.worn || i.held));
            // Латы существа без описи: вещи отдельным номером нет, но они на нём.
            if (id === f.live?.bearer && r.has(id) && !r.actor(id).object)
                return true;
            return r.actors().some(a => a.items.some(i => i.id === id && (i.worn || i.held)));
        case "occupied": return r.actors().some(a => a.id !== id && dist(id, a.id) === 0);
        case "visitedThisTurn": return u.turn.trail.some(p => r.map.distance(p, u.position) === 0) || clock.marks.some(m => m.turn === clock.turn && m.to === id && m.kind === "enter");
        case "metamagicUsed": return !!e?.casting?.metamagic;
        case "duringRest": return e?.at === "longRest" || e?.at === "shortRest";
        case "fullTerm": return e?.at === "time" || e?.at === "ending" && (e.n === 0 || !!e.active?.expiry.some(t => t.rounds !== undefined && t.rounds <= 0));
        case "room": {
            const capacity = c.capacity[sizeOf(r, u)];
            if (!capacity)
                return false;
            const taken = r.state.active.filter(a => a.source === f.owner && a.bearer !== id && a.ref === (c.what === "this" ? f.live?.ref : ref(c.what))).reduce((s, a) => s + 1 / (c.capacity[sizeOf(r, r.actor(a.bearer))] ?? 1), 0);
            return taken + 1 / capacity <= 1;
        }
        case "tempHpFrom":
            if (!u.temp || !u.tempSource)
                return false;
            if (c.what === "this")
                return !!f.live && (u.tempSource === f.live.key || u.tempSource === f.live.cast);
            return u.tempSource === ref(c.what) || r.alive(u.tempSource)?.ref === ref(c.what);
        case "penetrates": {
            const barrier = r.map.barrier?.(r.actor(f.owner).position, u.position);
            return barrier ? !barrier.lead && barrier.stone < n(c.barrier.stone) && barrier.metal < n(c.barrier.metal) :
                r.map.cover(r.actor(f.owner).position, u.position) !== "total";
        }
        case "relies": return e?.check?.sense === c.is || flag("uses:" + c.is);
        case "againstRole": return e?.victim === id;
        case "proficientWith": return r.actor(f.by).items.some(i => i.id === id && i.weapon?.proficient);
        case "isTree": return flag("tree") || terrain("tree");
        case "isVehicle": return flag("vehicle");
        case "inorganic":
        case "suppressed":
        case "encumbered":
        case "buried":
        case "approaching":
        case "underwater": return flag(c.if);
        case "coveredObject": return f.live?.kind === "zone" ? !!f.live.follows && !!own(r.state.actors, f.live.follows)?.flags?.includes(c.if) : flag(c.if);
        case "falling":
        case "magical":
        case "bodiless":
        case "madeOfForce":
        case "violentlyKilled":
        case "anchored":
        case "hasLegs":
        case "flammable": return flag(c.if);
        // Для постоянной цифры на листе обстоятельство ещё не подтверждено.
        case "say": return e?.key === "preview" ? false : r.preview || r.proposing || r.choose(f.by, c.text, [{ id: "yes", name: "Да" }, { id: "no", name: "Нет" }])[0] === "yes";
        default: return never(c);
    }
}
function distTo(u, p) { return u.position.x === p.x && u.position.y === p.y && (u.position.z ?? 0) === (p.z ?? 0); }
function nearby(r, p, feet, check) {
    const n = Math.floor(feet / 5);
    for (let i = -n; i <= n; ++i)
        for (let j = -n; j <= n; ++j) {
            const at = { ...p, x: p.x + i, y: p.y + j };
            if (r.map.distance(p, at) <= feet && check(at))
                return true;
        }
    return false;
}
