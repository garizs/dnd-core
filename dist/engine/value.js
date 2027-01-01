import { abilities, dex, stats } from "../skills/kit/index.js";
import { ability, seed } from "./frame.js";
import { amount, modifier, rollTerm, sizeIndex } from "./numbers.js";
import { skips, matchesStat, mods, sizeOf } from "./sources.js";
import { Run, Pause, reject } from "./runtime.js";
import { own } from "./world.js";
export const statSpeed = (way) => ({ kind: "stat", id: "speed:" + way, name: "Скорость" });
export class Unknown {
}
/** Чтение листа вне броска. Не подменяет неизвестные цели нулём и не отвечает
 * за игрока. У случайной прибавки видна только постоянная часть. */
export class FixedRead extends Run {
    constructor(world) { super(world, {}, true); }
}
// PHB 24, 291. Полученная скорость — основание для прибавок и уменьшений.
// Прибавка к характеристике ложится поверх заданной предметом: пояс 21, молот грома +4 (DMG 185).
const earlyFloor = ["base", "set", "min", "add", "times", "max"];
const modes = ["base", "set", "add", "times", "min", "max"];
/** dice: величину считают для броска, и кости слагаемых уходят в него же. Иначе кость «Благословения» спросили бы отдельно от к20 концентрации. */
function base(r, u, stat, e, dice) {
    const id = u.id, f = { ...seed(r, id), signal: e };
    const mod = (ab) => modifier(f, id, ab);
    const n = (what) => compute(r, what, id, e, undefined, false, dice);
    const magic = e?.casting?.by === id ? e.casting.magic : undefined;
    const cast = () => mod(magic?.ability ?? u.casting ?? "int");
    const gear = (field) => u.items.reduce((sum, x) => sum + (x.stats && (x.held || x.worn || x.active) ? field(x.stats) ?? 0 : 0), 0);
    if (stat.id.startsWith("speed:"))
        return u.speed[stat.id.slice(6)] ?? 0;
    switch (stat.id) {
        case "hp": return u.hp;
        case "max-hp": return u.hpOverride ?? u.maxHp;
        case "size": return sizeIndex(sizeOf(r, u));
        case "prof": return u.prof ?? Math.floor((Math.max(1, u.level) - 1) / 4) + 2;
        // PHB 173. Предел любой характеристики 30.
        case "score": return Math.min(30, (own(u.scores, stat.of?.id ?? "") ?? reject("У участника нет характеристики")) + gear(s => s.abilityBonuses?.[stat.of.id]));
        case "ac": {
            if (u.ac !== undefined)
                return u.ac + gear(s => s.acBonus);
            const armor = u.items.find(i => i.worn && i.armor && i.armor.cat !== "shield")?.armor;
            const shield = u.items.find(i => i.worn && i.armor?.cat === "shield")?.armor;
            const dx = mod(dex.id);
            const cap = armor?.max ?? dx;
            return (armor?.base ?? 10) + (armor?.dex === false ? 0 : Math.min(dx, cap)) + (shield?.base ?? 0) + gear(s => s.acBonus);
        }
        case "spell-dc": return magic?.dc ?? (magic ? undefined : u.spellDc) ?? 8 + n(stats.prof) + cast();
        case "spell-attack": return magic?.hit ?? (magic ? undefined : u.spellAttack) ?? n(stats.prof) + cast();
        case "initiative": return u.initiativeBonus ?? mod(dex.id);
        case "death": return u.saves.death ?? 0;
        case "concentration": return n(stats.save(abilities.con));
        case "passive": {
            if (!stat.of || !("ability" in stat.of))
                return reject("Навык не указан");
            const which = stats.check(stat.of);
            const edges = mods(r, id, "adv", e, id, which).filter(m => matchesStat(m.f, m.mod.what, which));
            return 10 + n(which) + 5 * (Number(edges.some(m => m.mod.mode === "advantage")) - Number(edges.some(m => m.mod.mode === "disadvantage")));
        }
        case "save":
        case "check": {
            const what = stat.of, isSave = stat.id === "save";
            if (!what)
                return 0;
            if (!isSave && magic && e?.casting && what.id === magic.ability && !("ability" in what)) {
                const key = "cast:" + e.casting.spell.id + ":" + (magic.cls ?? magic.id);
                const check = own(u.skills, key), boost = own(u.skills, key + ":" + e.casting.slot);
                if (check !== undefined || boost !== undefined)
                    return (check ?? mod(what.id)) + (boost ?? 0);
            }
            const fixed = own(isSave ? u.saves : u.skills, what.id);
            if (fixed !== undefined)
                return fixed;
            const a = "ability" in what ? what.ability : ability(what.id);
            const proficiency = mods(r, id, ["expert", "proficient"], e, id, stat).filter(x => matchesStat(x.f, x.mod.what, stat));
            const tier = u.expertise.includes(what.id) || proficiency.some(x => x.mod.m === "expert") ? 2 :
                u.trained.includes(what.id) || u.trained.includes(stat.id + ":" + what.id) || proficiency.length ? 1 : 0;
            return (a ? mod(a.id) : 0) + tier * n(stats.prof);
        }
        case "reach": return e?.blow?.range ?? 5;
        case "reactions": return 1;
        case "carry": return n(stats.score(abilities.str)) * 15;
        case "weight": return u.items.reduce((s, i) => s + (i.weight ?? 0) * i.count, 0);
        case "attack": {
            const blow = e?.blow, w = blow?.weapon;
            if (blow?.tags.includes("spell"))
                return n(stats.spellAttack);
            return (w?.hit ?? 0) + (blow?.ability ? mod(blow.ability.id) : 0) + (w?.proficient ? n(stats.prof) : 0);
        }
        // Прибавки к числам, уже заданным проверкой, предметом или шагом.
        case "damage":
        case "healing":
        case "cast-range":
        case "cover":
        case "incoming":
        case "checks":
        case "saves":
        case "lock-dc":
        case "break-dc": return 0;
        default: return reject("Неизвестная величина");
    }
}
// PHB 2014 с. 14, 20, 144–145. Требование силы доспеха и исключение расы.
export function armorSlows(r, u, e) {
    const minimum = u.items.find(i => i.worn && i.armor && i.armor.cat !== "shield")?.armor?.str;
    return !!minimum && !u.traits?.armorStride && !skips(r, u.id, "armorStrength", e) && numeric(r, stats.score(abilities.str), u.id, e) < minimum;
}
function previewCheck(what, id) {
    if (what.id !== "check" && what.id !== "save")
        return;
    const save = what.id === "save";
    const a = what.of && ("ability" in what.of ? what.of.ability : ability(what.of.id));
    return { key: "preview", actor: id, victim: id, at: save ? "save" : "check",
        check: { kind: save ? "save" : "ability", stat: what, by: id, ability: a, faces: [], bonus: 0, dc: 0, die: 0,
            total: 0, pass: false, crit: false, adv: false, dis: false } };
}
/** PHB 190–192. Запас передвижения за ход: действующая скорость, а с Рывком ещё столько же.
 * PHB 182. Без своей скорости лазают и плавают за счёт ходьбы, фут стоит на фут дороже. */
export function allowance(r, id, way = "walk", e) {
    const speed = numeric(r, statSpeed(way), id, e), dashes = 1 + mods(r, id, ["dash"], e).length;
    if (speed > 0 || way !== "climb" && way !== "swim")
        return { feet: speed * dashes, extra: 0 };
    return { feet: numeric(r, statSpeed("walk"), id, e) * dashes, extra: way === "climb" && skips(r, id, "climbCost") ? 0 : 1 };
}
function compute(r, what, id, e, terms, adjustingHp = false, dice) {
    const u = r.actor(id);
    if (u.unknown)
        throw new Unknown();
    if (what.id === "hp" && !adjustingHp)
        return u.hp;
    // Размер со всеми наложениями считает sizeOf: от него же зависит, где фигура стоит.
    if (what.id === "size")
        return base(r, u, what, e);
    e ??= previewCheck(what, id);
    const key = "value:" + id + ":" + what.id + ":" + (what.of?.id ?? "");
    if (r.guard.has(key))
        return base(r, u, what, e, dice);
    r.guard.add(key);
    try {
        const way = what.id.startsWith("speed:") ? what.id.slice(6) : undefined;
        const active = mods(r, id, ["num", "speed", "acBase", "retainStats"], e, e?.victim ?? id, what);
        const list = [];
        let initial = base(r, u, what, e, dice);
        let origin = what.name;
        const guard = what.id === "ac" ? u.items.find(i => i.worn && i.armor?.cat === "shield") : undefined;
        let includedShield = u.ac === undefined ? guard?.armor?.base ?? 0 : 0;
        if (way === "walk" && armorSlows(r, u, e))
            list.push({ name: "Тяжёлый доспех", op: "add", n: -10 });
        for (const { mod: m, f, from } of active) {
            // Заданный максимум заменяет рост за уровни, но не временные влияния.
            if (what.id === "max-hp" && u.hpOverride !== undefined && !f.live)
                continue;
            if (m.m === "retainStats") {
                if (what.id === "score" && m.which.some(a => a.id === what.of?.id)) {
                    const other = r.actor(f.source);
                    initial = own(other.scores, what.of.id) ?? initial;
                    origin = from;
                }
            }
            else if (m.m === "acBase") {
                if (what.id !== "ac")
                    continue;
                // В профиле v1 bare — остаток КД после замены основы. У доспеха его нет.
                if (u.traits?.fixedArmor && u.traits.bare === undefined)
                    continue;
                const shield = m.noShield ? 0 : (u.traits?.bare ?? guard?.armor?.base ?? 0);
                const alternative = amount(f, m.n) + shield;
                if (alternative > initial) {
                    initial = alternative;
                    origin = from;
                    includedShield = guard ? shield : 0;
                }
            }
            else if (m.m === "speed") {
                if (!way || (m.way !== "all" && m.way !== way))
                    continue;
                const n = m.n === "walk" ? numeric(r, statSpeed("walk"), id, e) : amount(f, m.n);
                // PHB 274. Магия не снижает скорость того, кому дана свобода перемещения.
                if ((m.by === "times" ? n < 1 : m.by === "set" ? n < initial : n < 0) && f.live?.origin.startsWith("spell:") && f.live.source !== id && skips(r, id, "magicSlow", e))
                    continue;
                list.push({ name: from, op: m.by, n });
            }
            else if (matchesStat(f, m.what, what)) {
                const half = typeof m.n !== "number" && m.n.n === "half" && typeof m.n.of !== "number" && m.n.of.n === "prof";
                const n = dice && m.by === "add" ? rollTerm(f, m.n, dice, from) :
                    amount(f, m.n, { purpose: "other", fixedOnly: r instanceof FixedRead });
                list.push({ name: from, op: m.by, n, ...(half && { halfProf: true }), ...(f.item && { item: f.item }) });
            }
        }
        terms?.push({ name: origin, op: "base", n: initial - includedShield });
        if (guard && includedShield)
            terms?.push({ name: guard.name, item: guard.id, op: "add", n: includedShield, delta: includedShield });
        let value = initial;
        for (const op of way || what.id === "score" ? earlyFloor : modes)
            for (const term of list) {
                if (term.op !== op)
                    continue;
                const before = value;
                switch (op) {
                    case "set":
                        value = term.n;
                        break;
                    case "add":
                        value += term.n;
                        break;
                    case "times":
                        value = Math.floor(value * term.n);
                        break;
                    case "min":
                        value = Math.max(value, term.n);
                        break;
                    case "max":
                        value = Math.min(value, term.n);
                        break;
                    case "base": break;
                }
                terms?.push({ ...term, delta: value - before });
            }
        if (!Number.isFinite(value))
            return reject("Число не определено");
        if (way && list.some(t => t.op === "set" && t.n === 0))
            return 0;
        // PHB 190. Прибавка растит лишь ту скорость, что есть. Полёт или плавание с нуля даёт только своё слово.
        if (way && way !== "walk" && !initial && !list.some(t => (t.op === "set" || t.op === "min") && t.n > 0))
            return 0;
        return way || what.id === "max-hp" ? Math.max(0, value) : value;
    }
    finally {
        r.guard.delete(key);
    }
}
// Постоянное изменение уже отражено в u.hp, повторно не прибавляем.
export const hpAdjustment = (r, id) => compute(r, stats.hp, id, undefined, undefined, true) - r.actor(id).hp;
export function rollBonus(r, what, id, e) {
    const dice = [];
    return { bonus: compute(r, what, id, e, undefined, false, dice), dice };
}
export const numeric = (r, what, id, e) => compute(r, what, id, e);
/** Единый расчёт для броска, прицела, карточки героя и мастера. Неизвестны даже слагаемые закрытой величины. */
export function value(world, what, id, context, options) {
    const terms = [];
    try {
        return { value: compute(options?.fixedOnly ? new FixedRead(world) : world instanceof Run && world.preview ? world : new Run(world, {}, true), what, id, context, terms), terms };
    }
    catch (e) {
        if (e instanceof Unknown || e instanceof Pause)
            return { value: null, terms: [] };
        throw e;
    }
}
