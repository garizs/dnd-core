import { typeKey } from "../mob.js";
import * as k from "../skills/kit/index.js";
class Unmapped extends Error {
}
const unknown = () => { throw new Unmapped(); };
function number(x) {
    if ("fixed" in x)
        return x.fixed;
    if ("n" in x) {
        if (!x.n)
            return x.plus ?? 0;
        const n = x.maximum ? x.n * x.d : k.d(x.n, x.d);
        return x.plus ? k.sum(n, x.plus) : n;
    }
    const who = x.who === "target" ? k.target : k.me;
    const value = x.of === "slot" ? k.slot : x.of === "level" ? k.level() :
        x.of === "hpMax" ? k.of("maxHp", who) : x.of === "dealt" ? k.of("dealt") : unknown();
    const n = x.times === undefined ? value : k.times(value, x.times);
    return x.plus ? k.sum(n, number(x.plus)) : n;
}
function span(u) {
    if ("manual" in u)
        return k.forever;
    if ("minutes" in u)
        return k.minutes(u.minutes);
    if ("rest" in u)
        return u.rest === "short" ? k.untilShortRest : k.untilLongRest;
    if ("edge" in u) {
        const of = u.edge.of === "source" ? k.source : k.target;
        if ("rounds" in u)
            return { t: "turns", n: u.rounds, of };
        return { t: "turn", of, edge: u.edge.at === "turnEnd" ? "end" : "start", skip: u.skip };
    }
    return unknown();
}
function aim(t) {
    if (t.kind === "self")
        return k.at(k.me);
    if (t.kind === "cell")
        return k.point(t.reach, { ...(t.free && { free: true }), ...(t.sight && { sees: true }) });
    // В сохранённом прицеле who только предлагает первую цель.
    const who = t.others ? k.other : k.anyone;
    const needs = [];
    if (t.only) {
        const f = t.only;
        for (const list of [f.type, f.notType, f.condition, f.notCondition])
            if (list !== undefined && !Array.isArray(list))
                unknown();
        if (f.type)
            needs.push(k.isType(k.target, ...f.type.map(id => k.types[id])));
        if (f.notType)
            needs.push(k.not(k.isType(k.target, ...f.notType.map(id => k.types[id]))));
        if (f.maxSize)
            needs.push(k.sizeUpTo(k.target, k.sizes[f.maxSize]));
        if (f.condition)
            needs.push(...f.condition.map(id => k.active(k.conditions[id], k.target)));
        if (f.notCondition)
            needs.push(...f.notCondition.map(id => k.not(k.active(k.conditions[id], k.target))));
        if (Object.keys(f).some(key => !["type", "notType", "maxSize", "condition", "notCondition"].includes(key)))
            unknown();
    }
    const spec = { ...(t.sight && { sees: true }), ...(needs.length && { if: needs }) };
    if (t.kind === "creature")
        return k.creature(t.reach, who, { ...spec, count: t.count, long: t.long, apart: t.gap, repeat: t.split });
    const shape = t.shape === "line" ? { s: "line", size: t.size, width: t.width ?? unknown() } :
        t.shape === "cylinder" ? { s: "cylinder", size: t.size, height: t.height ?? unknown() } :
            t.shape === "sphere" || t.shape === "cone" || t.shape === "cube" ? { s: t.shape, size: t.size } : unknown();
    return k.area(shape, t.from === "self" ? "self" : t.reach, who, { ...spec, count: t.count, spare: t.exempt ?? t.protect });
}
function check(c) {
    if (c.kind === "attack" && c.bonus && "fixed" in c.bonus)
        return k.attack(c.mode, "weapon", { total: c.bonus.fixed, half: c.half });
    if (c.kind === "save" && c.dc && ("fixed" in c.dc || "rule" in c.dc && c.dc.rule === "spellDc"))
        return k.save(c.or ? [k.abilities[c.ability], k.abilities[c.or]] : k.abilities[c.ability], "fixed" in c.dc ? c.dc.fixed : k.spellDc, { half: c.half, magic: c.magical, ...(c.mayFail && { mayAccept: true }) });
    if (c.kind === "ability" && c.dc && "fixed" in c.dc && !c.or && !c.auto) {
        const skill = (id) => Object.values(k.skills).find(s => s.id === id) ?? unknown();
        const of = c.skill ? Array.isArray(c.skill) ? c.skill.map(skill) : skill(c.skill) :
            c.ability === "casting" ? "casting" : k.abilities[c.ability];
        return { check: "ability", of, dc: c.dc.fixed, bonus: c.bonus };
    }
    return unknown();
}
function effects(ctx, act, path, list = []) {
    return list.flatMap((e, i) => {
        const key = path + "/" + i;
        const to = "to" in e && e.to === "actor" ? k.me : undefined;
        switch (e.kind) {
            case "damage":
                if (e.near !== undefined || e.wounded !== undefined)
                    unknown();
                return e.parts.map(p => {
                    const type = p.type;
                    if (typeof type === "string")
                        return k.damage(number(p.dice), k.damages[type], { to });
                    const options = act.choose?.find(c => c.key === type.choose)?.from;
                    const types = Object.values(k.damages).filter(t => options?.includes(t.id));
                    if (!types.length)
                        unknown();
                    const choice = ctx.choices.get(type.choose) ?? k.choice(ctx.id + "/type/" + type.choose, act.name, types, type.choose === typeKey && !ctx.hazard ? { kept: "first" } : {});
                    ctx.choices.set(type.choose, choice);
                    return k.damage(number(p.dice), choice, { to });
                });
            case "heal": return [k.heal(number(e.dice), { to })];
            case "temp": return [k.tempHp(number(e.dice), to)];
            case "lose": return [k.loseHp(number(e.dice))];
            case "exhaust": return e.until ? unknown() : [k.lose("exhaustion", e.levels)];
            case "apply": {
                const b = e.effect, states = b.conditions.map(id => k.conditions[id]);
                if ((!states.length && !b.tick) || b.mods.length || b.onEnd || b.endsOn || b.count)
                    unknown();
                const leave = ctx.hazard && b.until.some(t => "leave" in t);
                const terms = b.until.map(u => leave && "leave" in u ? { t: "leave" } : span(u));
                const lasts = terms.length > 1 ? { t: "either", of: terms } : terms[0] ?? k.forever;
                if (states.length === 1 && !b.retry && !b.tick && !b.escape && !leave)
                    return [k.apply(states[0], lasts, { to })];
                const parts = [];
                if (b.tick) {
                    if (b.tick.if)
                        unknown();
                    const who = b.tick.at.of === "target" ? k.bearer : k.source;
                    const on = b.tick.at.at === "turnEnd" ? k.on.turnEnd(who) : k.on.turnStart(who);
                    parts.push({ name: b.name, how: k.auto, on, at: k.at(k.bearer), do: effects(ctx, act, key + "/tick", b.tick.outcome) });
                }
                if (b.retry) {
                    if (b.retry.if || b.retry.hurt)
                        unknown();
                    const at = b.retry.at ?? unknown(), who = at.of === "target" ? k.bearer : k.source;
                    const on = at.at === "turnEnd" ? k.on.turnEnd(who) : k.on.turnStart(who);
                    const roll = check(b.retry.check);
                    const failed = effects(ctx, act, key + "/retry", b.retry.fail);
                    parts.push({ name: b.name, how: k.auto, on, at: k.at(k.bearer), check: roll,
                        ...(roll.check === "save" ? { do: failed, orElse: [k.endThis] } : { do: [k.endThis], orElse: failed }) });
                }
                if (b.escape) {
                    const roll = b.escape.check && check(b.escape.check);
                    const { how, cost } = price({ when: { kind: "turn" }, cost: b.escape.cost });
                    parts.push({ name: b.escape.label ?? "Вырваться", how, cost, at: k.at(k.bearer), check: roll,
                        ...(roll?.check === "save" ? { orElse: [k.endThis] } : { do: [k.endThis] }) });
                }
                return [k.apply(k.debuff({ id: key, name: b.name, with: states, parts }), lasts, { to })];
            }
            case "check": {
                const roll = check(e.check), nested = branches(ctx, act, key, e.outcome, roll);
                return [k.attempt(roll, nested.do, nested.orElse, { anyway: nested.anyway })];
            }
            case "use": return [k.again(ctx.actions.get(e.mechanic) ?? unknown(), { count: e.n })];
            default: return unknown();
        }
    });
}
function branches(ctx, act, path, o, roll) {
    const read = (side) => effects(ctx, act, path + "/" + side, o[side]);
    const attack = roll?.check === "attack";
    if (!attack && (o.hit?.length || o.miss?.length || o.crit?.length))
        unknown();
    if ((!roll || attack) && (o.success?.length || o.fail?.length))
        unknown();
    const save = roll?.check === "save";
    const yes = read(attack ? "hit" : save ? "fail" : "success");
    if (o.crit?.length)
        yes.push(k.when([k.critical], read("crit")));
    return { do: yes, orElse: read(attack ? "miss" : save ? "success" : "fail"), anyway: read("always") };
}
function price(act) {
    let how = act.when.kind === "minutes" ? k.long(k.minutes(act.when.value)) : k.free;
    const cost = [];
    for (const c of act.cost) {
        if ("economy" in c) {
            switch (c.economy) {
                case "action":
                    how = k.action;
                    break;
                case "reaction":
                    how = k.reaction;
                    break;
                case "bonus":
                    how = k.bonus;
                    break;
                case "attack":
                    cost.push({ c: "attack" });
                    break;
                default: unknown();
            }
        }
        else if ("legendary" in c)
            cost.push(k.legendary(c.legendary));
        else if ("slot" in c)
            cost.push(k.slotFrom(c.slot));
        else if ("recharge" in c)
            cost.push(k.recharge(c.recharge));
        else if ("perDay" in c)
            cost.push(k.uses(c.perDay, "day"));
        else if ("feet" in c)
            cost.push({ c: "feet", n: c.feet });
        else
            unknown();
    }
    return { how, cost };
}
function convert(ctx, act) {
    const { how, cost } = price(act);
    const name = act.name;
    if (act.spell) {
        const key = act.id.replace(/^spell:/, "");
        const spell = ctx.book.of("spell", "spell:" + key) ?? ctx.book.of("spell", "spell:" + key.replace(/-\d+$/, ""));
        if (!spell) {
            if (act.spell.level <= 6)
                unknown();
            ctx.warn(name);
            return { name, how, cost, do: [k.tell(name)] };
        }
        const slot = cost.some(c => c.c === "slot");
        return { name, how, cost, ...(spell.use === "card" && { outside: true }), on: spell.parts[0]?.on, do: [k.again(spell, { free: true, level: slot ? k.slot : spell.level,
                    ...(act.check?.kind === "save" && act.check.dc && "fixed" in act.check.dc && { spellDc: act.check.dc.fixed }),
                    ...(act.check?.kind === "attack" && act.check.bonus && "fixed" in act.check.bonus && { spellHit: act.check.bonus.fixed }) })] };
    }
    // «Если хиты больше нуля»: регенерация, включённая щелчком в мастерской.
    const alive = act.if?.hp === "positive" && Object.keys(act.if).length === 1;
    if (act.manual || act.if && !alive || act.alt || act.ways || act.afterHit || act.nextStrike)
        unknown();
    const cue = act.when.kind === "event" && act.when.trigger === "ready";
    const on = act.when.kind !== "event" ? undefined : act.when.trigger === "otherTurnEnd" ? k.on.turnEnd(k.other) :
        act.when.trigger === "turnStart" ? k.on.turnStart(k.me) : act.when.trigger === "turnEnd" ? k.on.turnEnd(k.me) : cue ? undefined : unknown();
    const at = aim(act.target), roll = act.check && check(act.check);
    const steps = branches(ctx, act, ctx.id, act.outcome, roll);
    const part = { name, how: act.when.kind === "event" && act.when.ask === false ? k.auto : how, cost, on, ...(cue && { ready: "cue" }), at, ...(alive && { needs: [k.hpIs(k.me, "positive")] }), check: roll, choose: [...ctx.choices.values()], ...steps };
    if (roll?.check !== "attack" || at.a !== "creature")
        return part;
    return k.blow(name, roll.mode, roll.total, act.target.kind === "creature" ? act.target.reach : unknown(), [], steps.do, part);
}
/** Правленое действие книжного существа. Устройство остаётся книжным, а числа, кости, вид урона и досягаемость берём из правки. */
export function retune(part, was, now) {
    const dc = (c) => c?.kind === "save" && c.dc && "fixed" in c.dc ? c.dc.fixed : undefined;
    const hurt = (list) => list?.flatMap(e => e.kind === "damage" ? e.parts : []) ?? [];
    const from = [...hurt(was.outcome.hit), ...hurt(was.outcome.fail)], to = [...hurt(now.outcome.hit), ...hurt(now.outcome.fail)];
    // Мастер добавил к удару ещё кости: они уходят туда же, где изменилась строка, остальные строки на своих местах.
    if (to.length < from.length)
        return;
    const alike = (a, b) => JSON.stringify(a) === JSON.stringify(b), more = to.length - from.length;
    let head = 0;
    while (head < from.length && alike(from[head], to[head]))
        head++;
    const grown = Math.min(head, from.length - 1);
    if (more && !from.length)
        return;
    const share = (i) => i < grown ? [to[i]] : i === grown ? to.slice(i, i + more + 1) : [to[i + more]];
    let next = 0;
    const steps = (list) => list?.flatMap(step => {
        if (step.do !== "damage" || next >= from.length)
            return [step];
        return share(next++).map(row => {
            const type = typeof row.type === "string" && Object.hasOwn(k.damages, row.type) ? k.damages[row.type] : step.type;
            try {
                return { ...step, n: number(row.dice), type };
            }
            catch (e) {
                if (e instanceof Unmapped)
                    return step;
                throw e;
            }
        });
    });
    const c = part.check, attack = now.check?.kind === "attack" && now.check.bonus && "fixed" in now.check.bonus ? now.check.bonus.fixed : undefined;
    const check = c?.check === "attack" && attack !== undefined ? { ...c, total: attack } :
        c?.check === "save" && dc(now.check) !== undefined && dc(was.check) === c.dc ? { ...c, dc: dc(now.check) } : c;
    const { at } = part, reach = now.target.kind === "creature" ? now.target : undefined;
    return { ...part, name: part.name === undefined || part.name === was.name ? now.name : part.name, ...(now.art && { art: now.art }), ...(check && { check }), ...(part.do && { do: steps(part.do) }), ...(part.orElse && { orElse: steps(part.orElse) }),
        ...(at?.a === "creature" && reach && typeof at.range === "number" && { at: { ...at, range: reach.reach, ...(reach.long !== undefined && { long: reach.long }) } }) };
}
export function importPart(ctx, act) {
    try {
        const part = convert(ctx, act);
        return part && act.art ? { ...part, art: act.art } : part;
    }
    catch (e) {
        if (!(e instanceof Unmapped))
            throw e;
        ctx.warn(act.name);
        return undefined;
    }
}
/** Опасность из сохранённого места. Вызывающий передаёт ключ места,
 * общая очередь события выбирает пострадавшего. Уход из места снимает
 * только эффекты с меткой leave, в том числе у разных одинаковых мест. */
export function importHazard(book, h, id, name) {
    if (h.store || h.paid || h.manual || h.also || h.only)
        return;
    const ctx = { book, id, hazard: true, warn: () => unknown(), choices: new Map(), actions: new Map() };
    try {
        const roll = h.check && check(h.check);
        const steps = branches(ctx, { name }, id, h.outcome, roll);
        return { name, how: k.auto, at: k.at(k.target), check: roll, ...steps };
    }
    catch (e) {
        if (!(e instanceof Unmapped))
            throw e;
        return undefined;
    }
}
