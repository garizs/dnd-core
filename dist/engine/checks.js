import { planD20 } from "../plan.js";
import { abilityModifier } from "../character.js";
import { attackFace } from "../dice.js";
import { abilities, stats } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { testAll } from "./conditions.js";
import { emit, fire, foreseen, signal, via } from "./events.js";
import { plannedTypes } from "./damage.js";
import { ability, noticeSite, noticeTarget, seed, siteOf, role, sourceOf } from "./frame.js";
import { focusOf, remove } from "./life.js";
import { amount, rollTerm } from "./numbers.js";
import { mark } from "./price.js";
import { equip, fits } from "./gearBlow.js";
import { apart, center, loudArmor, untrainedArmor, banned, canSee, matchesStat, mods, skips } from "./sources.js";
import { renew } from "./turns.js";
import { range } from "./targets.js";
import { zoneCover } from "./barriers.js";
import { numeric, rollBonus } from "./value.js";
import { requireThat } from "./runtime.js";
import { never } from "./world.js";
export const roll = (kind, stat, by, dc, extra = {}) => ({ kind, stat, by, dc, bonus: 0, faces: [], die: 0, total: 0, pass: false, crit: false, adv: false, dis: false, ...extra });
function score(c, f) {
    if (!c.fixed)
        c.total = c.die + c.bonus;
    c.pass = same(c.stat, stats.death) && c.die === 1 ? false : c.total >= c.dc;
    if (c.kind === "attack") {
        const outcome = attackFace(c.die, c.total, c.dc, c.critFrom);
        c.crit = outcome.critical;
        c.pass = outcome.hit;
        const target = f.signal?.check === c ? f.signal.victim : f.target;
        // PHB с. 194, 75. Личный лист не знает КД цели. При промахе на единице
        // или критическом попадании отвечать за мастера не требуется.
        if (!c.decoy && f.r.has(target) && f.r.actor(target).external && c.die !== 1 && !outcome.critical) {
            c.pass = f.r.choose(c.by, "Атака · " + c.total, [{ id: "hit", name: "Попадание" }, { id: "miss", name: "Промах" }])[0] === "hit";
        }
        if (c.pass && c.closeCrit)
            c.crit = true;
    }
}
function contestChoice(f, who, list) {
    const [key] = f.r.choose(who, "Характеристика", list.map(v => ({ id: v.id, name: v.name })));
    return list.find(v => v.id === key);
}
const reason = (c, why) => { if (!c.why?.includes(why))
    (c.why ??= []).push(why); };
export function edges(f, e, c, extra, bare = false) {
    const { r } = f;
    const apply = (id, s) => {
        for (const { mod, f: source, from } of mods(r, id, "adv", e, f.target, s)) {
            if (!matchesStat(source, mod.what, s))
                continue;
            // Скрытое мастером наложение действует, но причиной не называется.
            if (!source.live?.hidden)
                reason(c, (mod.mode === "advantage" ? "Преимущество: " : "Помеха: ") + from);
            if (mod.mode === "advantage")
                c.adv = true;
            else
                c.dis = true;
        }
    };
    if (!bare)
        apply(c.by, c.stat);
    if (c.ability?.id === abilities.str.id || c.ability?.id === abilities.dex.id)
        for (const gear of untrainedArmor(r, r.actor(c.by), e)) {
            c.dis = true;
            reason(c, "Помеха: " + gear.name);
        }
    for (const gear of loudArmor(r, r.actor(c.by), c.stat, e)) {
        c.dis = true;
        reason(c, "Помеха: " + gear.name);
    }
    if (same(c.stat, stats.concentration))
        apply(c.by, stats.save(abilities.con));
    for (const edge of extra ?? [])
        if (testAll({ ...f, roll: c, signal: e }, edge.if)) {
            switch (edge.mode) {
                case "advantage":
                    c.adv = true;
                    break;
                case "disadvantage":
                    c.dis = true;
                    break;
                case "add":
                    c.bonus += amount(f, edge.n ?? 0);
                    break;
                default: never(edge.mode);
            }
        }
    if (c.kind !== "attack")
        return;
    const a = c.by, b = f.target, target = r.actor(b);
    apply(b, stats.incoming);
    const seen = canSee(r, b, a, e), visible = canSee(r, a, b, e);
    // В прицеле названа и причина из общих правил, PHB RU, с. 194–196.
    const tip = (mode, why) => {
        if (r.preview && !c[mode])
            (c.why ??= []).push((mode === "adv" ? "Преимущество: " : "Помеха: ") + why);
        c[mode] = true;
    };
    if (target.turn.dodging && seen && !banned(r, b, "action", e))
        tip("dis", "Цель уклоняется");
    if (!seen && !skips(r, b, "hiddenAttacker", e))
        tip("adv", "Вас не видно");
    if (e.blow?.mode === "ranged") {
        if (apart(r, a, b) > e.blow.range && !skips(r, a, "longRange", e))
            tip("dis", "Дальняя дистанция");
        if (!skips(r, a, "closeRanged", e) && r.actors().some(u => u.side !== r.actor(a).side && !u.dead && !u.object &&
            apart(r, a, u.id) <= 5 && !banned(r, u.id, "action", e) && canSee(r, u.id, a, e)))
            tip("dis", "Враг рядом");
    }
    // Домашнее правило: вслепую всегда с помехой, даже при взаимной невидимости (по PHB 194–195 они гасят друг друга).
    if (!visible || f.cell?.blind) {
        tip("dis", "Цели не видно");
        c.adv = false;
    }
}
function d20(f, c, extra, fixed, magic) {
    const { r } = f, id = c.by;
    const kind = c.kind === "attack" ? "attack" : c.kind === "save" ? "save" : "check";
    let to = kind === "attack" ? f.target : id;
    const manual = kind === "save" && r.actor(id).manualSaves && !same(c.stat, stats.death);
    f.roll = c;
    // Ответ увёл удар в другую цель: дальше бросок решается по ней.
    const moved = () => {
        if (!c.aside || c.aside === f.target)
            return false;
        to = e.victim = f.target = c.aside;
        delete f.cell;
        return true;
    };
    const cause = sourceOf(f);
    const e = signal(r, kind, id, to, via(f, { check: c, cause, ...(magic ? { magic } : {}) }));
    if (fixed !== undefined) {
        c.automatic = c.pass = fixed;
    }
    else {
        const start = { ...c, faces: [], why: undefined };
        const tally = (into) => {
            const base = rollBonus(r, c.stat, id, e);
            into.bonus += base.bonus;
            into.dice = base.dice;
            edges(f, e, into, extra);
            return { adv: into.adv, dis: into.dis, bonus: into.bonus };
        };
        const first = tally(c), standing = new Set(r.state.active.map(a => a.key));
        const autos = mods(r, id, ["autoFail", "autoSucceed"], e, id, c.stat).find(x => matchesStat(x.f, x.mod.what, c.stat));
        if (autos)
            c.automatic = c.pass = autos.mod.m === "autoSucceed";
        else if (kind === "save" && (manual || r.actor(id).external)) {
            if (r.preview)
                return c;
            c.pass = r.choose(manual ? "gm" : f.by, (c.ability?.name ?? c.stat.name) + " · Сл " + c.dc, [{ id: "saved", name: "Успех" }, { id: "failed", name: "Провал" }])[0] === "saved";
        }
        else {
            if (r.preview) {
                for (const { mode, from } of foreseen(r, e)) {
                    c[mode === "advantage" ? "adv" : "dis"] = true;
                    (c.why ??= []).push((mode === "advantage" ? "Преимущество: " : "Помеха: ") + from);
                }
                return c;
            }
            if (emit(r, e).stopped || !r.has(to) || !r.has(id)) {
                c.cancelled = true;
                return c;
            }
            // Наложенное ответом на сам этот бросок действует уже на него: «Безрассудная атака», PHB 48.
            if (r.state.active.some(a => !standing.has(a.key))) {
                const again = tally(start);
                c.adv ||= again.adv && !first.adv;
                c.dis ||= again.dis && !first.dis;
                c.bonus += again.bonus - first.bonus;
                c.dice = start.dice;
            }
            if (!c.die && !c.fixed) {
                const label = kind === "check" && c.stat.of ? c.stat.of.name :
                    id === f.by ? f.part?.name ?? c.stat.name : c.stat.name;
                const plan = planD20({ kind, label, bonus: c.bonus, dice: c.dice, advantage: c.adv, disadvantage: c.dis, critFrom: c.critFrom });
                const held = same(c.stat, stats.concentration) && focusOf(r.state, id);
                const rolled = r.toss(id, plan.mode === "normal" ? 1 : 2, 20, kind, label, undefined, undefined, plan, {
                    ...(c.ability && { ability: c.ability.id }),
                    ...(kind === "check" && c.dc > 0 && { dc: c.dc }),
                    ...(kind === "save" && { dc: c.dc, ...(f.live && { effect: f.live.key }) }),
                    ...(same(c.stat, stats.death) && { deathSave: true }),
                    ...(held && { focus: held.origin ?? held.ref }),
                    ...(siteOf(f) && f.part && { cause: { actor: f.live?.source ?? id,
                            name: f.live && r.book.action(f.live.origin)?.name || f.part.name, site: siteOf(f), ...(f.live && { source: f.live.origin }) } }),
                    ...(kind === "save" && id !== f.by && f.part && !f.live && !f.site &&
                        { cause: { actor: f.by, name: f.entry?.name ?? f.part.name, ...(f.entry && { source: ref(f.entry) }) } }),
                });
                c.faces = [...rolled.faces ?? []];
                c.die = rolled.natural ?? rolled.total - c.bonus;
                // «Свой итог» уже включает все кости плана. Если затем меняется
                // только к20, остальные слагаемые остаются на месте.
                c.bonus = rolled.total - c.die;
            }
            score(c, f);
            if (kind === "attack" && f.cell?.empty)
                c.pass = c.crit = false;
            fire(r, kind === "attack" ? "attackRolled" : kind === "save" ? "saveRolled" : "checkRolled", id, to, via(f, { check: c, cause, magic: e.magic }));
            if (kind === "attack")
                moved();
        }
    }
    if (r.preview)
        return c;
    if (c.decoy) {
        // Попадание в двойника не является ни попаданием по носителю,
        // ни промахом по нему. Урон и его последствия до него не доходят.
        const lost = kind === "attack" ? c.pass : !c.pass && c.decoy.loseOnDamageFail &&
            f.part?.do?.some(s => s.do === "damage");
        const live = lost && c.decoy.stack && r.state.active.find(a => a.key === c.decoy?.stack);
        if (live && --live.stacks <= 0)
            remove(r, live);
        c.cancelled = true;
    }
    else if (kind === "attack") {
        if (f.cell?.empty)
            c.pass = c.crit = false;
        const near = () => { if (c.pass && mods(r, to, "weapon", e).some(x => x.mod.critFrom === 0))
            c.closeCrit = c.crit = true; };
        near();
        if (banned(r, id, "crit", e) || mods(r, to, "immune", e).some(m => m.mod.to === "crit"))
            c.crit = false;
        const first = c.pass;
        // Приёмы добавляют кости уже на попадании. Они войдут в один пакет с ещё не брошенным уроном.
        const pending = c.pending = { pieces: [], types: plannedTypes(f), less: 0, scale: 1 };
        const outcome = () => {
            if (f.blow)
                f.blow.crit = c.pass && c.crit;
            return fire(r, c.pass ? "hit" : "miss", id, to, via(f, { check: c, hit: pending }));
        };
        let event = outcome();
        if (moved()) {
            // Довески прошлой цели новой не достаются.
            Object.assign(pending, { pieces: [], less: 0, scale: 1 });
            near();
            event = outcome();
        }
        if (event.stopped || f.cell?.empty)
            c.pass = false;
        const last = first !== c.pass ? outcome() : event;
        const at = f.part?.at;
        // Общий ключ события не даёт одному свойству дважды обжечь атакующего
        // за одно попадание кулаком или заклинанием касания.
        const touching = (at?.a === "creature" || at?.a === "object") && at.range === "touch" && range(f, "touch") === 5;
        if (c.pass && (touching || f.blow?.tags.includes("unarmed")) && !f.cell?.empty && r.has(id) && r.has(to))
            emit(r, { ...last, at: "touched" });
        if (!c.pass || banned(r, id, "crit", e) || mods(r, to, "immune", e).some(m => m.mod.to === "crit"))
            c.crit = false;
        if (f.blow)
            f.blow.crit = f.crit = c.crit;
    }
    else if (kind === "save") {
        fire(r, c.pass ? "saveMade" : "saveFailed", id, to, via(f, { check: c, cause, magic: e.magic }));
    }
    else if (!c.pass)
        fire(r, "checkFailed", id, id, via(f, { check: c, cause }));
    r.notices.push({ kind: kind === "attack" ? c.pass ? "hit" : "miss" : kind, actor: id, ...(!c.decoy && (kind === "attack" ? noticeTarget(f) : { to })), faces: c.faces, ...(c.die !== undefined && { die: c.die }),
        ...(same(c.stat, stats.death) && { deathSave: true }),
        ...(same(c.stat, stats.concentration) && { focus: true }),
        ...(!c.decoy && (kind === "check" && c.dc > 0 || kind === "save") && { dc: c.dc }),
        ...(kind === "check" && { name: c.stat.of?.name ?? c.stat.name }),
        ...(c.why?.length && { why: c.why }),
        ...noticeSite(f),
        ...(!manual && !(r.has(id) && r.actor(id).external) && { total: c.total }), pass: c.pass, ...(c.crit ? { crit: true } : {}) });
    return c;
}
/** PHB 196. Что закрывает цель на глазах у стреляющего: 2 или 5. Само КД цели при этом не называется. */
export function shelter(f, spec) {
    if (spec.check !== "attack" && !(spec.check === "save" && !spec.noCover && "id" in spec.ability && spec.ability.id === "dex"))
        return;
    const c = cover(f, signal(f.r, "targeted", f.by, f.target, via(f)));
    return c === 2 || c === 5 ? c : undefined;
}
function cover(f, e) {
    const { r, by, target } = f;
    if (skips(r, by, "cover", e))
        return 0;
    const from = (f.part?.at?.a === "area" || f.part?.at?.a === "point") && f.aim.point ||
        f.live?.kind === "zone" && center(r, f.live) || r.actor(by).position;
    const scenery = r.map.cover(from, r.actor(target).position);
    const c = Math.max(scenery === "total" ? 0 : scenery, zoneCover(r, by, from, r.actor(target).position), r.actor(target).unknown ? 0 : numeric(r, stats.cover, target, e));
    return c === 2 && skips(r, by, "halfCover", e) ? 0 : c;
}
/** MM 11. В блоке стоит готовое попадание: мастерство и Сила, а у дальнобойного и фехтовального оружия Ловкость.
 * Подходит та характеристика, с которой сходится число. */
function monsterArm(f, mode, total) {
    if (typeof total !== "number")
        return;
    const { str, dex } = abilities, order = mode === "melee" ? [str, dex] : [dex, str], left = total - numeric(f.r, stats.prof, f.by);
    return order.find(a => abilityModifier(f.r.actor(f.by).scores[a.id] ?? 10) === left) ?? order[0];
}
function attack(f, check) {
    const { by, r } = f, u = r.actor(by);
    let target = f.target;
    const stat = check.ability ?? (typeof check.with === "object" ? check.with : undefined);
    if (!f.blow || (f.signal && f.blow === f.signal.blow)) {
        const tags = [check.mode, check.with === "spell" ? "spell" : "weapon"];
        if (check.with === "unarmed")
            tags.push("unarmed");
        else if (check.with !== "spell")
            tags.push("armed", check.mode + "Weapon");
        const item = f.entry && u.items.find(i => i.held && i.skill === ref(f.entry));
        if (item?.tags)
            tags.push(...item.tags);
        const a = f.part?.at;
        f.blow = { ...(item && { item: item.id }), mode: check.mode, range: a?.a === "creature" && typeof a.range === "number" ? a.range : check.mode === "melee" ? 5 : Infinity,
            props: [], tags, ability: stat ?? (check.with === "spell" ? ability(f.casting?.magic?.ability ?? u.casting) : undefined),
            ...(check.with === "weapon" && { arm: monsterArm(f, check.mode, check.total) }) };
    }
    if (check.tags?.length)
        f.blow = { ...f.blow, tags: [...f.blow.tags, ...check.tags.map(tag => tag.id)] };
    equip(f);
    if (!r.preview)
        for (const unit of r.actors())
            renew(unit, ["attack"]);
    const e = signal(r, "attackNext", by, target, via(f));
    const dc = 0;
    const c = roll("attack", stats.attack, by, dc, { ability: f.blow.ability,
        adv: f.aim.mode === "advantage", dis: f.aim.mode === "disadvantage" });
    if (!r.preview) {
        const aimed = fire(r, "targeted", by, target, via(f));
        if (aimed.stopped && !aimed.decoy || !r.has(by) || !r.has(target)) {
            c.cancelled = true;
            return c;
        }
        c.decoy = aimed.decoy;
        if (aimed.redirect && r.has(aimed.redirect)) {
            e.victim = f.target = target = aimed.redirect;
            delete f.cell;
        }
    }
    if ((!r.preview && emit(r, e).stopped) || !r.has(target) || r.actor(target).dead) {
        c.cancelled = true;
        return c;
    }
    // Прицел по незнакомцу: КД не называем, а помеху и преимущество игрок знает.
    if (!r.preview || !r.actor(target).unknown) {
        c.ac = c.decoy?.ac ?? numeric(r, stats.ac, target, e);
        c.dc = c.ac + cover(f, e);
    }
    if (!r.preview) {
        if (r.marker?.id === target)
            mark(r, "attack", by);
        else {
            mark(r, "attack", by, target);
            u.turn.attacked.push(target);
        }
    }
    if (check.total !== undefined)
        c.bonus = check.total;
    else if (check.with === "spell") {
        const caster = check.castingBy ? role(f, check.castingBy) : f.live?.kind === "being" ? f.source : by;
        if (caster !== by)
            c.bonus = numeric(r, stats.spellAttack, caster, e) - numeric(r, stats.spellAttack, by, e);
    }
    else if (!f.blow.weapon && stat)
        c.bonus += numeric(r, stats.prof, by, e);
    c.bonus += amount(f, check.bonus ?? 0);
    for (const { mod, f: source } of mods(r, by, "weapon", e)) {
        if (!fits(source, f.blow, mod.which))
            continue;
        if (mod.critFrom && mod.critFrom > 0)
            c.critFrom = Math.min(c.critFrom ?? 20, mod.critFrom);
        c.bonus += amount(source, mod.attack ?? 0);
        if (mod.magical)
            f.blow.tags.push("magical");
    }
    return d20(f, c, check.edges, check.hits?.length && testAll(f, check.hits) ? true : undefined);
}
export function specialSave(f, stat, id, dc) {
    return d20({ ...f, target: id, blow: undefined }, roll("save", stat, id, dc, { ability: same(stat, stats.concentration) ? abilities.con : undefined }));
}
function thing(f, by, bonus, dc, extra) {
    const { r } = f, c = roll("contest", stats.checks, by, dc, { bonus });
    edges(f, signal(r, "check", by, by, via(f, { check: c })), c, extra, true);
    if (r.preview)
        return c;
    const label = f.part?.name ?? c.stat.name;
    const plan = planD20({ kind: "check", label, bonus, advantage: c.adv, disadvantage: c.dis });
    const rolled = r.toss(by, plan.mode === "normal" ? 1 : 2, 20, "check", label, undefined, undefined, plan);
    c.faces = [...rolled.faces ?? []];
    c.die = rolled.natural ?? rolled.total - bonus;
    c.total = rolled.total;
    c.pass = c.total >= dc;
    return c;
}
function side(f, who, what, dc, extra) {
    // PHB 222. Рука бросает сама, со своей прибавкой: состояния и бонусы заклинателя её не касаются.
    if (typeof what === "number" || typeof what === "object" && "n" in what)
        return thing(f, who, amount(f, what), dc, extra);
    const chosen = what === "casting" ? ability(f.r.actor(who).casting) ?? abilities.int :
        "kind" in what ? what : contestChoice(f, who, what);
    return d20({ ...f, target: who }, roll("contest", stats.check(chosen), who, dc, { ability: "ability" in chosen ? chosen.ability : chosen }), extra);
}
export function check(f, spec, decoy) {
    const { r, by, target } = f;
    r.observe("check", spec, by);
    switch (spec.check) {
        case "attack": return attack(f, spec);
        case "save": {
            const a = "id" in spec.ability ? spec.ability : contestChoice(f, target, spec.ability);
            const c = roll("save", stats.save(a), decoy?.saveAs ?? target, amount(f, spec.dc), { ability: a, against: spec.against, decoy });
            if (a.id === "dex" && !spec.noCover)
                c.bonus += cover(f, signal(r, "targeted", by, target, via(f)));
            const first = f.casting?.firstSave;
            if (f.live?.saveDis || f.casting?.tweaks.some(t => t.saves === "disadvantage") || first?.includes(target))
                c.dis = true;
            if (first?.includes(target))
                first.splice(first.indexOf(target), 1);
            const allowed = f.casting?.spare.includes(target) || spec.passes?.length && testAll(f, spec.passes);
            const refused = spec.fails?.length && testAll(f, spec.fails);
            const accepts = spec.mayAccept && !allowed && !refused &&
                r.choose(target, f.entry?.name ?? "Спасбросок", [{ id: "accept", name: "Согласиться" }, { id: "save", name: "Спасбросок" }])[0] === "accept";
            return d20(f, c, spec.edges, allowed ? true : accepts || refused ? false : undefined, spec.magic);
        }
        case "ability": {
            const what = spec.of === "casting" ? ability(f.casting?.magic?.ability ?? r.actor(by).casting) ?? abilities.int :
                "kind" in spec.of ? spec.of : contestChoice(f, by, spec.of);
            const c = roll("ability", stats.check(what), by, amount(f, spec.dc), { ability: "ability" in what ? what.ability : what });
            c.bonus = amount(f, spec.bonus ?? 0);
            if (spec.prof && !r.actor(by).trained.includes(what.id))
                c.bonus += numeric(r, stats.prof, by, f.signal);
            return d20(f, c, spec.edges);
        }
        case "contest": {
            if (r.actor(target).external && (typeof spec.theirs !== "number" && !(typeof spec.theirs === "object" && "n" in spec.theirs))) {
                const mine = side(f, by, spec.mine, 0, spec.edges);
                if (!r.preview)
                    mine.pass = r.choose(by, "Состязание · " + mine.total, [{ id: "win", name: "Успех" }, { id: "lose", name: "Провал" }])[0] === "win";
                return mine;
            }
            const other = side(f, target, spec.theirs, 0);
            const mine = side(f, by, spec.mine, other.total + 1, spec.edges);
            mine.pass = mine.total > other.total;
            return mine;
        }
        case "roll": {
            f.rolled = amount(f, spec.dice);
            const min = spec.min === undefined ? -Infinity : amount(f, spec.min);
            const max = spec.max === undefined ? Infinity : amount(f, spec.max);
            return roll("roll", stats.checks, by, Number.isFinite(min) ? min : 0, { total: f.rolled, pass: f.rolled >= min && f.rolled <= max });
        }
        default: return never(spec);
    }
}
/** Тот же бросок атаки по другой цели: её КД и её укрытие. */
export function strikeAside(r, e, id) {
    const c = e.check;
    e.victim = c.aside = id;
    c.closeCrit = false;
    c.ac = numeric(r, stats.ac, id, e);
    c.dc = c.ac + cover({ ...seed(r, e.actor), target: id }, e);
    score(c, { ...seed(r, e.actor, id), signal: e });
}
export function bendRoll(f, d) {
    const c = f.signal?.check ?? f.roll;
    requireThat(c, "Нет броска");
    const n = (v) => amount(f, v, { purpose: "check" });
    switch (d.mode) {
        case "advantage":
            c.adv = true;
            break;
        case "disadvantage":
            c.dis = true;
            break;
        case "cancelAdvantage":
            c.adv = false;
            break;
        case "cancelBoth":
            c.adv = c.dis = false;
            break;
        case undefined: break;
        default: never(d.mode);
    }
    const luck = d.cancelsWith && ref(d.cancelsWith), spent = c.luck;
    if (luck && spent?.by === luck) {
        // PHB 167. Две удачи на один бросок гасят друг друга, новой кости нет.
        Object.assign(c, { die: spent.die, faces: spent.faces, pair: spent.pair });
        delete c.luck;
    }
    else if (d.reroll) {
        if (luck)
            c.luck = { by: luck, die: c.die, faces: [...c.faces], pair: c.pair };
        // Свою к20 вместо чужой бросает и выбирает тот, кто ответил (PHB 165).
        const either = d.reroll === "takeEither", foreign = f.r.actor(f.by).side !== f.r.actor(c.by).side;
        const die = f.r.die(either ? f.by : c.by, 20, c.kind === "save" ? "save" : c.kind === "attack" ? "attack" : "check", f.part.name);
        // PHB 173. При преимуществе и помехе перебрасывают одну кость из двух,
        // затем бросок сравнивают заново. Вторая остаётся на столе.
        const pair = c.pair ?? (c.adv !== c.dis && c.faces.length === 2 ? c.faces : [c.die]);
        if (either) {
            const own = foreign ? [c.die] : [...new Set(pair)].sort((a, b) => a - b);
            const [pick] = f.r.choose(f.by, f.part.name, [...own.map((n, i) => ({ id: i ? "old" + i : "old", name: foreign ? "Чужой бросок" : String(n) })),
                { id: "new", name: String(die) }]);
            c.die = pick === "new" ? die : own[Number(pick.slice(3) || 0)];
        }
        else if (d.reroll === "takeNew" || d.reroll === "takeBetter" && c.die < die || d.reroll === "takeWorse" && c.die > die) {
            const k = pair.indexOf(foreign ? Math.max(...pair) : Math.min(...pair));
            c.pair = pair.with(k, die);
            c.die = c.adv ? Math.max(...c.pair) : Math.min(...c.pair);
        }
        c.faces = [...c.faces, die];
    }
    if (d.setDie !== undefined)
        c.die = n(d.setDie);
    if (d.setTotal !== undefined) {
        c.fixed = true;
        c.total = n(d.setTotal);
    }
    if (d.atLeastDie !== undefined)
        c.die = Math.max(c.die, n(d.atLeastDie));
    if (d.vsAc !== undefined) {
        const ac = n(d.vsAc);
        c.dc += ac - (c.ac ?? c.dc);
        c.ac = ac;
    }
    if (d.addAc !== undefined)
        c.dc += n(d.addAc);
    if (d.plusOrMinus !== undefined) {
        const [dir] = f.r.choose(f.by, f.part.name, [{ id: "+", name: "Прибавить" }, { id: "-", name: "Вычесть" }]);
        c.bonus += n(d.plusOrMinus) * (dir === "+" ? 1 : -1);
    }
    if (!c.die && !c.fixed && c.dice && !f.r.preview) {
        const from = f.entry?.name ?? f.part?.name ?? c.stat.name;
        c.bonus += rollTerm(f, d.add ?? 0, c.dice, from) + rollTerm(f, d.sub ?? 0, c.dice, from, -1);
    }
    else
        c.bonus += n(d.add ?? 0) - n(d.sub ?? 0);
    if (d.proficient)
        c.bonus += numeric(f.r, stats.prof, c.by, f.signal);
    if (c.die || c.fixed)
        score(c, f);
    switch (d.becomes) {
        case "success":
        case "hit":
            c.pass = true;
            break;
        case "failure":
        case "miss":
            c.pass = c.crit = false;
            break;
        case "crit":
            c.pass = c.crit = true;
            break;
        case "notCrit":
            c.crit = false;
            break;
        case undefined: break;
        default: never(d.becomes);
    }
}
