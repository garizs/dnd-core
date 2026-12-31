import { isExhaustion, passingExhaustion } from "./exhaustion.js";
import { spendSlot } from "./heroSlots.js";
import { effectGroups } from "./effect-order.js";
import { editZone, trigger } from "./sites.js";
import { acts, bludgeoning, conditions, save, skills, stats, test } from "../skills/kit/index.js";
import { validPoint } from "./arena.js";
import { testAll } from "./conditions.js";
import { bindings, impose } from "./impose.js";
import { ref, same } from "./book.js";
import { check } from "./checks.js";
import { die, heal, keepFocus, take, zero } from "./damage.js";
import { fire } from "./events.js";
import { ability, seed } from "./frame.js";
import { applyEffect, dropFocus, remove } from "./life.js";
import { forceAlong } from "./motion.js";
import { amount } from "./numbers.js";
import { affordable, pay, resource } from "./price.js";
import { requireThat } from "./runtime.js";
import { banned, liveOn, mods, skips } from "./sources.js";
import { advanceTime, saveDeath } from "./turns.js";
import { activate, request } from "./use.js";
import { allowance, numeric, statSpeed } from "./value.js";
import { never } from "./world.js";
function group(r, ids) {
    requireThat(ids.length && new Set(ids).size === ids.length && ids.every(id => r.has(id)), "Нет такого участника");
    return ids;
}
// PHB 2014, с. 183. Все участники падают одновременно. Реакция может помочь нескольким до броска урона.
export function fall(r, id, d) {
    requireThat(Number.isSafeInteger(d.feet) && d.feet > 0, "Нужна высота");
    const targets = group(r, [id, ...d.others ?? []]);
    const count = Math.min(20, Math.floor(d.feet / 10));
    for (const who of targets) {
        const u = r.actor(who);
        u.flags = [...new Set([...u.flags ?? [], "falling"])];
    }
    for (const who of targets) {
        if (!r.has(who))
            continue;
        const u = r.actor(who), f = seed(r, who);
        f.cast = r.serial("fall");
        const hit = { pieces: [], scale: 1, less: 0 };
        const e = fire(r, "fell", who, who, { n: d.feet, hit });
        if (!r.has(who))
            continue;
        if (count && !e.stopped && !skips(r, who, "fall", e)) {
            for (const row of mods(r, who, "fall", e))
                hit.less += amount(row.f, row.mod.by);
            const result = r.toss(who, count, 6, "damage", "Падение", bludgeoning.id);
            hit.pieces.push({ amount: result.total, type: bludgeoning.id, magical: false, faces: result.faces ?? [] });
            take(f, hit);
            if (r.has(who) && f.dealt > 0 && !u.dead && !liveOn(r, who, conditions.prone))
                applyEffect(f, { do: "apply", what: conditions.prone });
        }
        if (!r.has(who))
            continue;
        u.flags = u.flags?.filter(x => x !== "falling");
        u.position.z = 0;
        fire(r, "landed", who);
    }
}
function visibility(r, key, hidden) {
    const keys = new Set([key]);
    for (const id of keys)
        for (const link of r.state.active) {
            if (link.parent === id)
                keys.add(link.key);
            if (link.key !== id)
                continue;
            if (hidden)
                link.hidden = true;
            else
                delete link.hidden;
        }
}
function effect(r, id, d) {
    const what = r.book.of("effect", d.ref);
    const spell = r.book.of("spell", d.ref);
    const rule = spell && impose(spell, d.choices ?? {}, d.slot);
    requireThat(what || rule, "Нет такого состояния или неверные параметры");
    const targets = group(r, d.targets ?? [id]);
    const held = d.focus ?? (d.expiry === undefined && spell?.concentration);
    if (d.rounds !== undefined)
        requireThat(Number.isSafeInteger(d.rounds) && d.rounds > 0, "Недопустимый срок");
    if (d.retry)
        requireThat(ability(d.retry.ability) && Number.isInteger(d.retry.dc) && d.retry.dc > 0, "Неверный спасбросок");
    const f = seed(r, id);
    f.cast = r.serial("gm");
    f.slot = d.slot ?? spell?.level ?? 0;
    f.picks = rule?.picks ?? d.choices ?? {};
    if (rule) {
        f.action = f.entry = f.spell = rule.spec.spell;
        f.part = rule.spec.part;
    }
    let joined = false;
    if (held) {
        requireThat(!banned(r, id, "concentrate"), "Нет концентрации");
        // На том же заклинании он уже сосредоточен: мастер добавляет ему цель, а не начинает заново.
        const now = r.actor(id).focus;
        joined = !!spell && !!now && r.state.active.some(a => a.focus === now && a.origin === d.ref);
        if (!joined)
            dropFocus(r, id);
        f.focus = r.actor(id).focus = joined ? now : f.cast;
    }
    const steps = rule?.spec.steps ?? [{ do: "apply", what: what }];
    for (const step of steps) {
        const onSource = step.to?.id === "me" && steps.length > 1;
        for (const target of onSource ? [id] : targets) {
            const here = { ...f, target };
            if (joined && r.state.active.some(a => a.focus === f.focus && a.bearer === target && a.ref === ref(step.what)))
                continue;
            if (rule) {
                const { part } = rule.spec;
                const allowed = bindings([...part.do ?? [], ...part.anyway ?? []], tests => testAll(here, tests));
                if (!allowed.some(s => s === step))
                    continue;
            }
            const op = d.rounds === undefined ? step : { ...step, lasts: { t: "rounds", n: d.rounds } };
            applyEffect(here, op);
            const a = r.state.active.find(a => a.cast === f.cast && a.bearer === target && a.ref === ref(step.what));
            if (!a)
                continue;
            if (d.expiry)
                a.expiry = [...a.expiry.filter(t => t.timer !== undefined),
                    ...d.expiry.map(t => t.edge && !t.owner ? { ...t, owner: target } : { ...t })];
            if (d.hidden)
                visibility(r, a.key, true);
            if (d.retry && !onSource) {
                if (rule?.spec.retry)
                    a.dc = d.retry.dc;
                else
                    a.retry = { ...d.retry };
            }
        }
    }
    if (held && r.has(id) && !r.state.active.some(a => a.focus === f.focus))
        dropFocus(r, id);
}
function effects(r, key) {
    const group = r.state.active.filter(a => a.focus === key);
    const one = r.alive(key);
    requireThat(group.length || one, "Нет такого эффекта");
    return group.length ? group : [one];
}
// PHB 2014, с. 189–190, 196–198, 203, 291. Исправление числа мастером отдельно от лечения и урона.
export function manual(r, id, d) {
    const f = seed(r, id), u = r.actor(id);
    f.cast = r.serial("gm");
    if ("n" in d)
        requireThat(Number.isSafeInteger(d.n) && d.n >= 0 && (d.n > 0 || d.op !== "heal"), "Неверное число");
    if ("left" in d)
        requireThat(Number.isSafeInteger(d.left) && d.left >= 0, "Недопустимый остаток");
    switch (d.op) {
        case "shake":
            requireThat(u.focus, "Нет концентрации");
            keepFocus(f, id);
            break;
        case "damage":
            f.crit = d.critical;
            take(f, { pieces: [{ type: d.damageType ?? "loss", faces: [], magical: false, amount: d.n }], scale: 1, less: 0 });
            break;
        case "heal":
            heal(f, { do: "heal", n: d.n, ...(u.dead && { revives: true }) });
            break;
        case "temp":
            requireThat(!u.noHp, "Хиты не заданы");
            u.temp = d.n;
            delete u.tempSource;
            break;
        case "clearHealth":
            u.noHp = true;
            u.success = u.failed = u.temp = 0;
            delete u.tempSource;
            delete u.stable;
            delete u.stableUntil;
            delete u.hpOverride;
            break;
        case "apply":
            effect(r, id, d);
            break;
        case "health": {
            delete u.noHp;
            const { current, max, temp, success = 0, failed = 0, stable = false } = d;
            requireThat([current, max, temp, success, failed].every(n => Number.isSafeInteger(n) && n >= 0)
                && current <= max && success <= 3 && failed <= 3 && !(current && (success || failed || stable)), "Неверные хиты");
            if (max !== numeric(r, stats.maxHp, id))
                u.hpOverride = max;
            const was = u.hp;
            u.hp = current;
            if (u.temp !== temp)
                delete u.tempSource;
            u.temp = temp;
            if (!current && was)
                zero(f, 0, was);
            if (current) {
                delete u.dead;
                delete u.diedAt;
                for (const a of r.state.active.slice())
                    if (a.bearer === id && a.ref === ref(conditions.unconscious) && a.source === id)
                        remove(r, a);
            }
            u.success = success;
            u.failed = failed;
            u.stable = stable;
            if (!stable)
                delete u.stableUntil;
            if (failed === 3)
                die(f);
            break;
        }
        case "conditions": {
            if (d.speeds) {
                for (const way of ["fly", "swim", "climb", "burrow"]) {
                    const speed = d.speeds[way];
                    if (speed === undefined)
                        delete u.speed[way];
                    else {
                        requireThat(Number.isSafeInteger(speed) && speed >= 0, "Неверная скорость");
                        u.speed[way] = speed;
                    }
                }
            }
            if (d.fear)
                requireThat(r.has(d.fear), "Нет источника страха");
            const list = [...d.states, { ref: ref(conditions.frightened), active: !!d.fear, from: d.fear }];
            for (const entry of list) {
                const e = r.book.of("effect", entry.ref);
                requireThat(e, "Нет такого состояния");
                const current = r.state.active.filter(a => a.bearer === id && a.ref === entry.ref);
                for (const a of current)
                    if (!entry.active || entry.from && a.source !== entry.from)
                        remove(r, a);
                if (entry.active && !liveOn(r, id, e))
                    effect(r, entry.from ?? id, { op: "apply", ref: entry.ref, targets: [id] });
            }
            manual(r, id, { op: "exhaustion", level: d.exhaustion });
            break;
        }
        case "stand": {
            const prone = liveOn(r, id, conditions.prone), speed = numeric(r, statSpeed("walk"), id);
            // PHB 7, 190. Половина скорости вниз, Рывок саму скорость не меняет.
            const price = skips(r, id, "standCost") ? 5 : Math.floor(speed / 2);
            requireThat(prone && (d.force || !banned(r, id, "stand") && !banned(r, id, "move")), "Нельзя встать");
            requireThat(d.force || speed > 0 && u.turn.moved + price <= allowance(r, id).feet, "Не хватает движения", "range");
            if (!d.force)
                u.turn.moved += price;
            remove(r, prone);
            break;
        }
        case "pay": {
            const p = { slot: 0, spent: 0, costs: [{ kind: d.what, count: 1, payer: id }] };
            requireThat(affordable(f, p), "Уже потрачено");
            if (d.use)
                activate(request(r, { type: "use", actor: id, skill: d.use }), p);
            else
                pay(f, p);
            break;
        }
        case "slots": {
            if (d.limits) {
                const max = {}, slots = {};
                for (const [i, n] of d.limits.entries()) {
                    requireThat(Number.isInteger(n) && n >= 0 && (!n || i < (u.npc ? 9 : 6)), "Нет такого круга");
                    if (n) {
                        max[i + 1] = n;
                        slots[i + 1] = Math.min(n, Math.max(0, n - (u.slotMax[i + 1] ?? 0) + (u.slots[i + 1] ?? 0)));
                    }
                }
                if (u.createdSlots) {
                    for (const [k, n] of Object.entries(u.createdSlots))
                        requireThat((slots[+k] ?? 0) >= n, "Сначала потратьте созданную ячейку");
                }
                u.slotMax = max;
                u.slots = slots;
            }
            else
                u.slots = { ...u.slotMax };
            break;
        }
        case "check": {
            const skill = Object.values(skills).find(s => s.id === d.skill), ab = ability(d.save);
            requireThat(!!skill !== !!ab && (d.dc === undefined || Number.isInteger(d.dc)), "Неверная проверка");
            if (d.action) {
                requireThat(r.state.clock.current === id && !banned(r, id, "action"), "Нет действия");
                manual(r, id, { op: "pay", what: "action" });
            }
            const dc = d.dc ?? 0;
            r.batch(group(r, d.targets), who => {
                const result = check(seed(r, who), skill ? test(skill, dc) : save(ab, dc, { noCover: true }));
                const notice = r.notices.findLast(n => (n.kind === "check" || n.kind === "save") && n.actor === who);
                if (notice) {
                    if (d.dc === undefined)
                        delete notice.pass;
                    if (d.secret)
                        notice.gm = true;
                    notice.name = skill?.name ?? ab?.name;
                }
                return result;
            });
            break;
        }
        case "deathSave":
            requireThat(!u.noHp && !u.hp && !u.dead && !u.stable, "Спасбросок не нужен");
            saveDeath(r, id);
            break;
        case "fall":
            fall(r, id, d);
            break;
        case "exhaustion":
            requireThat(Number.isInteger(d.level) && d.level >= 0 && d.level <= 6, "Неверная ступень истощения");
            for (const target of group(r, d.targets ?? [id])) {
                const passing = passingExhaustion(r.state, target);
                if (passing > d.level)
                    for (const a of [...r.state.active])
                        if (a.bearer === target && isExhaustion(a))
                            remove(r, a);
                r.actor(target).exhaustion = passing > d.level ? d.level : d.level - passing;
                if (d.level === 6)
                    die({ ...f, target });
            }
            break;
        case "earlier": {
            const { active } = r.state, i = active.findIndex(a => a.key === d.key), j = active.findIndex(a => a.key === d.previous);
            requireThat(j >= 0 && j < i && effectGroups(r.book, r.state, id).some(g => g.uids.includes(d.key) && g.uids.includes(d.previous)), "Нет общей очереди");
            [active[i], active[j]] = [active[j], active[i]];
            break;
        }
        case "end": {
            requireThat(d.keys.length, "Нет такого эффекта");
            for (const a of new Set(d.keys.flatMap(k => effects(r, k))))
                remove(r, a);
            break;
        }
        case "hide": {
            for (const a of effects(r, d.key)) {
                visibility(r, a.key, d.hidden);
            }
            break;
        }
        case "push": {
            requireThat(forceAlong(r, u, d.at), "Нет пути", "blocked");
            break;
        }
        case "budget":
            if (d.what === "interaction")
                u.turn.interaction = d.left === 0;
            else {
                u.turn[d.what] = d.left;
                if (d.what === "action")
                    u.turn.attacks = 0;
                // Возвращено всё, чем платят за «Отход» и «Рывок»: они ещё не сделаны.
                if (d.left && u.turn.action && u.turn.bonus) {
                    delete u.turn.disengaged;
                    for (const a of [...r.state.active]) {
                        const entry = a.bearer === id && a.source === id && r.book.action(a.origin);
                        if (entry && "act" in entry && (same(entry.act, acts.disengage) || same(entry.act, acts.dash)))
                            remove(r, a);
                    }
                }
            }
            break;
        case "trigger":
            trigger(r, id, d.key);
            break;
        case "zone":
            editZone(r, d);
            break;
        case "time":
            advanceTime(r, d.minutes);
            break;
        case "remove": {
            const a = r.alive(d.key);
            requireThat(a && (a.source === id || a.bearer === id), "Нет такого эффекта");
            remove(r, a);
            break;
        }
        case "position":
            requireThat(validPoint(d.at), "Нужна точка");
            u.position = { ...d.at };
            u.turn.trail = [];
            break;
        case "slot": {
            requireThat(Number.isInteger(d.level) && d.level >= 1 && d.level <= (u.npc ? 9 : 6) &&
                Number.isSafeInteger(d.left) && d.left >= 0 && d.left <= (u.slotMax[d.level] ?? 0), "Нет такой ячейки");
            // При ручной правке остаток включает созданные ячейки. Ниже
            // этого числа могли потратить только их (PHB 101).
            const temporary = (u.createdSlots?.[d.level] ?? 0) - d.left;
            if (temporary > 0)
                spendSlot(u, d.level, temporary, true);
            u.slots[d.level] = d.left;
            break;
        }
        case "resource": {
            const pool = r.book.of("pool", d.ref);
            const row = pool ? resource(f, pool) : u.stock[d.ref];
            requireThat(row && row.max >= d.left, "Нет такого запаса");
            u.stock[pool ? ref(pool.sharedWith ?? pool) : d.ref] = { ...row, used: row.max - d.left };
            break;
        }
        default: never(d);
    }
}
