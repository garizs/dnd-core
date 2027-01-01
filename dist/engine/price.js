import { action, acts, asSpell, auto, bonus, free, reaction } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { role } from "./frame.js";
import { amount } from "./numbers.js";
import { priceChange } from "./metamagic.js";
import { spendSlot } from "./heroSlots.js";
import { changeHitDice } from "./heroDice.js";
import { ammoFor } from "./gear.js";
import { banned, liveOn, mods, skips, spentOther, tunes } from "./sources.js";
import { allowance, numeric, statSpeed } from "./value.js";
import { never } from "./world.js";
import { requireThat } from "./runtime.js";
export const costName = (c) => c.name ?? ({
    interaction: "Взаимодействие", action: "Действие", bonus: "Бонусное действие", reaction: "Реакция", slot: "Ячейка " + c.level,
    hitDice: "Кость хитов", feet: "Передвижение", item: "Предмет", pool: "Применение", hp: "Хиты",
    legendary: "Легендарное действие", attack: "Удар", exhaustion: "Истощение", effect: "Завершить",
})[c.kind];
export const displayCosts = (p) => p.costs.map(({ kind, count, ref, name, level, payer, pact }) => ({ kind, count, ...(ref ? { ref } : {}), ...(name ? { name } : {}), ...(level ? { level } : {}), ...(payer ? { payer } : {}), ...(pact ? { pact } : {}) }));
const spentTime = { action: "Нет действия", interaction: "Нет действия", attack: "Нет действия",
    bonus: "Нет бонусного действия", reaction: "Нет реакции", legendary: "Нет легендарных действий" };
/** Почему платить нечем: чего именно не хватает, а не «чего-то». */
export function shortage(f) {
    const { r, by, part, spell } = f, u = r.actor(by), none = { slot: f.slot, spent: 0, costs: [] };
    if (f.blow?.weapon && ammoFor(u, f.blow.weapon)?.length === 0)
        return "Нет боеприпасов";
    const time = timePrice(f).find(d => limit(f, u, d) < d.count), said = time && spentTime[time.kind];
    if (said)
        return said;
    if (spell && !f.grant && spell.level > 0 && !f.casting?.magic?.stock && !debit(f, { c: "slot", min: spell.level }, none).length)
        return "Нет ячеек";
    for (const c of (f.grant ?? part)?.cost ?? []) {
        if (c.c === "slot" && !debit(f, c, none).length)
            return "Нет ячеек";
        if (c.c === "spend" && !debit(f, c, none).length)
            return "Не хватает: " + c.from.name;
        if ((c.c === "uses" || c.c === "recharge") && debit(f, c, none).every(row => row.some(d => limit(f, u, d) < d.count)))
            return "Уже использовано";
    }
    return "Нет действия или ресурса";
}
export function pickPrice(f, plans, wanted = f.aim.slot) {
    const available = plans.filter(p => (wanted === undefined || p.slot === wanted) &&
        (f.aim.pact === undefined || f.aim.pact === p.costs.some(c => c.pact)));
    requireThat(available.length, shortage(f));
    if (available.length === 1)
        return available[0];
    const options = available.map((p, i) => ({ id: String(i), name: p.costs.map(c => costName(c) + (c.count !== 1 ? " × " + c.count : "")).join(", ") || "Без затрат",
        costs: displayCosts(p) }));
    const pick = f.r.choose(f.by, f.entry?.name ?? f.part?.name ?? "Цена", options);
    return available[Number(pick[0])];
}
export const isTime = (how, time) => how?.kind === "how" && time.kind === "how" && same(how, time);
export function attackCount(f, who) {
    return Math.max(1, f.r.actor(who).traits?.attacksPerAction ?? 0, ...mods(f.r, who, "attacks", f.signal).map(m => amount(m.f, m.mod.n)));
}
export const partKey = (f) => f.key + "/" + f.index;
export const stockKey = (f, p) => (f.item && f.entry && "from" in f.entry && f.entry.from && "item" in f.entry.from ? f.item + "/" : "") + ref(p.sharedWith ?? p);
export function resource(f, p, who = f.by) {
    const key = stockKey(f, p);
    const u = f.r.actor(who), existing = u.stock[key];
    // Запас без предела хранится большим числом: бесконечность не переживает сохранения боя.
    const max = Math.min(9999, Math.max(0, amount(f, p.max), p.sharedWith ? amount(f, p.sharedWith.max) : 0));
    const used = existing?.used ?? (p.starts === undefined ? 0 : max - amount(f, p.starts));
    return { max: Math.max(max, existing?.max ?? 0), used: Math.max(0, used), renew: p.renew, ...(p.die ? { die: amount(f, p.die, { purpose: "other", max: true }) } : {}) };
}
function integerRange(from, to, step = 1) {
    const out = [];
    if (step > 0 && Number.isFinite(to) && Number.isInteger(from))
        for (let i = from; i <= to && out.length < 1000; i += step)
            out.push(i);
    return out;
}
function debit(f, c, plan) {
    const { r, by } = f, u = r.actor(by), n = (v) => amount(f, v);
    const one = (x) => [[x]], token = (kind, count, payer = by) => one({ kind, count, payer });
    switch (c.c) {
        case "slot": {
            const max = Math.min(c.max ?? 9, u.npc ? 9 : 6);
            const slots = c.cls?.id === "warlock" ? [] :
                Object.keys(u.slots).map(Number).sort((a, b) => a - b)
                    .filter(lv => lv >= c.min && lv <= max && (u.slots[lv] ?? 0) > 0)
                    .flatMap((level) => {
                    const extra = u.createdSlots?.[level] ?? 0;
                    const row = { kind: "slot", level, count: 1, payer: by };
                    return [
                        ...((u.slots[level] ?? 0) > extra ? [[row]] : []),
                        ...(extra ? [[{ ...row, name: "Созданная ячейка " + level, created: true }]] : []),
                    ];
                });
            if ((!c.cls || c.cls.id === "warlock") && u.pact?.left && u.pact.level >= c.min && u.pact.level <= max)
                slots.push([{ kind: "slot", level: u.pact.level, count: 1, payer: by, name: "Ячейка договора", pact: true }]);
            return slots;
        }
        case "spend": {
            const p = c.from, key = stockKey(f, p), row = resource(f, p), left = row.max - row.used;
            const min = amount({ ...f, available: left }, c.n);
            const max = Math.min(c.upTo === undefined ? min : amount({ ...f, available: left }, c.upTo), left);
            return integerRange(min, max, c.step).map(count => [{ kind: "pool", key, ref: ref(p), from: p,
                    name: p.name, count, resource: row, payer: by }]);
        }
        case "uses": {
            const suffix = c.per === "target" ? f.target : c.per === "option" ? Object.values(f.picks).flat().join("/") :
                c.per === "cast" ? f.signal?.cast ?? f.cast : c.per === "effect" ? f.live?.key : undefined;
            const key = "uses:" + partKey(f) + (suffix ? "/" + suffix : "");
            return one({ kind: "pool", count: 1, key, payer: by, name: f.entry?.name ?? f.part?.name,
                resource: u.stock[key] ?? { used: 0, max: n(c.n), renew: c.renew } });
        }
        case "recharge": {
            const key = c.group ? ref(c.group) : "charge:" + partKey(f);
            return one({ kind: "pool", count: 1, payer: by, key, recharge: c.from, name: f.part?.name,
                resource: u.stock[key] ?? { used: 0, max: 1, renew: "never", recharge: c.from } });
        }
        case "interaction": return beforeInitiative(r) ? [[]] : token(u.turn.interaction ? "action" : "interaction", 1);
        case "attack": return c.of ? one({ kind: "attack", count: 1, key: ref(c.of), payer: by }) : token("attack", 1);
        case "actionOf": return token("action", 1, role(f, c.who));
        case "reactionOf": return token("reaction", 1, role(f, c.who));
        case "bonusOf": return token("bonus", 1, role(f, c.who));
        case "feet": {
            const speed = numeric(r, statSpeed("walk"), by, f.signal);
            return token("feet", c.n === "all" ? Math.max(0, allowance(r, by, "walk", f.signal).feet - u.turn.moved) : c.n === "half" ? Math.floor(speed / 2) : n(c.n));
        }
        case "hitDice": return integerRange(n(c.n), Math.min(u.diceLeft, n(c.upTo ?? c.n))).map(count => [{ kind: "hitDice", payer: by, count }]);
        case "hp": return token("hp", n(c.n));
        case "exhaustion": return token("exhaustion", n(c.n));
        case "legendary": return token("legendary", c.n);
        case "consume": {
            const item = f.item && u.items.find(i => i.id === f.item);
            return item ? one({ kind: "item", key: item.id, name: item.name, ref: item.ref, payer: by, count: n(c.n ?? 1) }) : [];
        }
        case "item": {
            const item = u.items.find(i => (!f.item || f.item === i.id) && (i.ref === ref(c.what) || i.id === c.what.id));
            if (item && c.uses)
                return one({ kind: "pool", key: item.id + "/uses", name: c.what.name, payer: by, count: n(c.n),
                    resource: { used: u.stock[item.id + "/uses"]?.used ?? 0, max: c.uses * item.count, renew: "never" } });
            return item ? one({ kind: "item", key: item.id, name: item.name, ref: ref(c.what), payer: by, count: n(c.n) }) : [];
        }
        case "end": {
            const a = c.what === "this" ? f.live : liveOn(r, f.bearer, c.what, f);
            return a ? one({ kind: "effect", key: a.key, ref: a.ref, payer: by, count: 1 }) : [];
        }
        case "either": return c.of.flatMap(variant => expand(f, variant, [{ ...plan, costs: [] }]).map(p => p.costs));
        default: return never(c);
    }
}
function expand(f, costs, list) {
    for (const cost of costs) {
        list = list.flatMap(p => debit({ ...f, slot: p.slot, spent: p.spent }, cost, p).map(row => {
            const slot = row.find(c => c.kind === "slot")?.level ?? p.slot;
            const pool = row.find(c => c.kind === "pool" || c.kind === "hitDice" || c.kind === "hp");
            return { slot, costs: [...p.costs, ...row], spent: pool?.count ?? p.spent, die: pool?.resource?.die ?? p.die };
        }));
    }
    return list;
}
/** Цена требует вещь, которой в описи нет вовсе. */
export const lacksItem = (f) => !!f.part?.cost?.some(c => c.c === "item" &&
    !f.r.actor(f.by).items.some(i => i.count > 0 && (i.ref === ref(c.what) || i.id === c.what.id)));
/** Доступность кнопки и ручной траты, в том числе для героя без листа. */
export function timeLeft(kind, left, outsideTurn) {
    return kind !== "reaction" && outsideTurn ? "outside" : left > 0 ? "available" : "spent";
}
function limit(f, u, d) {
    const t = u.turn, k = d.kind;
    switch (k) {
        case "action":
        case "bonus":
        case "reaction":
            if (timeLeft(k, t[k], f.r.state.clock.current !== u.id && !f.signal) !== "available")
                return 0;
            if (banned(f.r, u.id, k, f.signal, f.target) || k !== "reaction" && spentOther(f.r, u.id, k, f.signal))
                return 0;
            return t[k];
        case "interaction":
            return t.interaction || f.r.state.clock.current !== u.id || banned(f.r, u.id, "action", f.signal, f.target) ? 0 : 1;
        case "attack":
            if (d.key || f.signal?.at === "attackNext") {
                const e = f.signal;
                return e?.at === "attackNext" && !e.stopped && e.actor === u.id && e.through === (d.key ?? ref(acts.attack)) ? 1 : 0;
            }
            if ((!f.signal && f.r.state.clock.current !== u.id) || banned(f.r, u.id, "attack", f.signal, f.target))
                return 0;
            return t.attacks || (t.action && !banned(f.r, u.id, "action", f.signal) && !spentOther(f.r, u.id, "action", f.signal) ? attackCount(f, u.id) : 0);
        case "slot": {
            if (d.pact)
                return u.pact?.left ?? 0;
            const extra = u.createdSlots?.[d.level] ?? 0;
            return d.created ? extra : (u.slots[d.level] ?? 0) - extra;
        }
        case "feet": return allowance(f.r, u.id, "walk", f.signal).feet - t.moved;
        case "hitDice": return u.diceLeft;
        case "pool": return Math.max(u.stock[d.key]?.max ?? 0, d.resource.max) - (u.stock[d.key]?.used ?? d.resource.used);
        case "hp": return u.hp;
        case "exhaustion": return 6;
        case "item": return u.items.find(i => i.id === d.key)?.count ?? 0;
        case "legendary": return f.r.state.clock.marks.some(m => m.kind === "legendary" && m.by === u.id && m.turn === f.r.state.clock.turn) ? 0 : t.legendary;
        case "effect": return f.r.alive(d.key) ? 1 : 0;
        default: return never(k);
    }
}
export function affordable(f, p) {
    const used = new Map();
    for (const c of p.costs) {
        if (!Number.isSafeInteger(c.count) || c.count < 0 || !c.payer || !f.r.has(c.payer))
            return false;
        const k = JSON.stringify([c.payer, c.kind, c.key, c.level, c.pact, c.created]), cost = (used.get(k) ?? 0) + c.count;
        if (limit(f, f.r.actor(c.payer), c) < cost)
            return false;
        used.set(k, cost);
    }
    return true;
}
/** У карточки и действия длиннее хода нет цены текущего хода. */
/** В сцене без инициативы нет цены хода. Предмет, заряд, ячейка и концентрация остаются. */
export const beforeInitiative = (r) => !r.state.clock.current && !r.state.clock.order.length;
export const outsideOnly = (entry, part) => !!(entry && "use" in entry && entry.use === "card") || part?.how.kind === "long" || !!part?.outside;
/** У существ без точной описи оружие уже учтено в блоке действий.
 * При полной описи находим предмет по связи с ударом в одном из наборов.
 * Серия требует оружие обязательных ударов и при объявлении, и в момент удара. */
function hasArms(f, u) {
    if (!u.inventoryKnown || !u.npc || !u.species)
        return true;
    const sets = f.r.book.creatures.get(u.species)?.card?.loadouts;
    if (!sets?.length)
        return true;
    const available = (id) => {
        let required = false;
        for (const set of sets)
            for (const { use, item } of set) {
                if (!use || ref(use) !== id)
                    continue;
                required = true;
                if (u.items.some(i => i.held && i.count > 0 &&
                    (i.skill === id || i.ref === ref(item) || i.baseId === item.id)))
                    return true;
            }
        return !required;
    };
    if (f.entry && !available(ref(f.entry)))
        return false;
    return !f.part?.do?.some(step => step.do === "again" && !step.optional && !step.ifAvailable && !step.who &&
        step.what.length && step.what.every(w => "kind" in w && !available(ref(w))));
}
/** Показываем цену времени и у погашенной карточки. Возможность оплаты
 * и дополнительные расходы по-прежнему определяет план. */
/** Серия существа: одно действие из нескольких ударов. */
const isSeries = (f) => !f.entry && isTime(f.part?.how, action) && !!f.part?.do?.length && f.part.do.every(d => d.do === "again");
/** Сколько ударов каждого шага серии ещё впереди. Число по кости бросают лишь при самом действии. Начатая в этот ход серия продолжается с остатка. */
export function seriesLeft(f, play) {
    if (!isSeries(f))
        return;
    const begun = begunSeries(f);
    return begun ? [...begun.left] : f.part.do.map(d => d.do !== "again" ? 0 : typeof d.count === "number" ? d.count : play && d.count ? amount(f, d.count) : 1);
}
export function begunSeries(f) {
    const s = f.r.has(f.by) ? f.r.actor(f.by).turn.series : undefined;
    return s && s.key === f.key && s.part === f.index && f.r.state.clock.current === f.by ? s : undefined;
}
export function timePrice(f, how = f.part?.how) {
    const { entry: ent, by } = f;
    if (!how || outsideOnly(ent, f.part) || beforeInitiative(f.r) || isSeries(f) && begunSeries(f))
        return [];
    if (isTime(how, action) || how.kind === "long") {
        const attack = ent && "act" in ent && same(ent.act, acts.attack);
        return [{ kind: attack ? "attack" : "action", count: 1, payer: by }];
    }
    if (isTime(how, bonus))
        return [{ kind: "bonus", count: 1, payer: by }];
    if (isTime(how, reaction)) {
        // PHB 235. Реакция подчинённого стоит реакции и тому, кто им управляет.
        const ruled = mods(f.r, by, "control").find(x => x.mod.reactionBy);
        return [by, ...ruled ? [role(ruled.f, ruled.mod.reactionBy)] : []].map(payer => ({ kind: "reaction", count: 1, payer }));
    }
    return [];
}
export function prices(f, opts = {}) {
    const { r, by, part, spell } = f;
    if (!r.has(by) || !part)
        return [];
    let how = part.how;
    const u = r.actor(by), ent = f.entry;
    const passive = isTime(how, auto), outside = outsideOnly(ent, part) || beforeInitiative(r);
    if (!passive && (u.dead || !hasArms(f, u)))
        return [];
    // Пока цель не названа, запрет бить кого-то одного не гасит саму карту.
    if (part.check?.check === "attack" && banned(r, by, "attack", f.signal, f.target) && (f.target !== by ||
        r.actors().every(t => t.id === by || t.dead || banned(r, by, "attack", f.signal, t.id))))
        return [];
    if (spell) {
        if (!u.npc && spell.level > 6)
            return [];
        const alternateTime = f.casting?.tweaks.findLast(t => t.time)?.time;
        if (alternateTime)
            how = { action, bonus }[alternateTime];
        const t = outside ? [] : u.turn.spells;
        if (banned(r, by, "cast", f.signal) || (spell.concentration && banned(r, by, "concentrate", f.signal)))
            return [];
        if (!f.noComponents && !f.casting?.tweaks.some(t => t.silent) && spell.components.includes("v") && (banned(r, by, "speak", f.signal) || mods(r, by, "silence", f.signal).length))
            return [];
        if (isTime(how, bonus) && t.some(s => s.level > 0 || s.bonus) || t.some(s => s.bonus) && (spell.level > 0 || !isTime(how, action)))
            return [];
    }
    const tuned = [...tunes(f, part), ...ent ? tunes(f, ent) : []];
    if (isTime(how, asSpell)) {
        const what = u.items.find(i => i.id === f.item)?.spell;
        how = what && r.book.of("spell", what)?.cast || action;
    }
    const replacement = tuned.findLast(t => t.how)?.how;
    if (replacement)
        how = { action, bonus, free, reaction }[replacement];
    const initial = opts.noTime ? [] : timePrice(f, how);
    const costs = [];
    const source = spell && !f.grant ? f.casting?.magic : undefined;
    if (source?.ritual && !beforeInitiative(r))
        return [];
    if (!opts.free && !f.casting?.magic?.free && !tuned.some(t => t.free)) {
        const alternate = source?.via && r.book.of("skill", source.via);
        if (alternate && !("variants" in alternate)) {
            costs.push(...alternate.parts[0].cost ?? []);
        }
        else if (source?.stock) {
            const resource = u.stock[source.stock];
            if (!resource)
                return [];
            initial.push({ kind: "pool", key: source.stock, resource, count: 1, payer: by, name: spell?.name });
        }
        else if (spell && !f.grant && spell.level > 0 && !f.casting?.tweaks.some(t => t.free))
            costs.push({ c: "slot", min: spell.level });
        // За источник уже заплатили при выборе цены заклинания.
        const paid = f.signal?.at === "cast" && ent && f.signal.casting?.magic?.via === ref(ent);
        if (!paid)
            costs.push(...(f.grant ?? part).cost ?? []);
    }
    const plans = expand(f, costs, [{ costs: initial, slot: opts.slot ?? source?.fixedSlot ?? (f.grant ? f.slot : spell?.level || f.slot), spent: 0 }]);
    const valid = (f.change ? plans.flatMap(p => priceChange(f, p)) : plans).filter(p => affordable(f, p));
    const time = beforeInitiative(r) && ["action", "bonus", "reaction"].find(one => isTime(how, { action, bonus, reaction }[one]));
    if (time)
        for (const plan of valid)
            plan.time = time;
    if (tuned.some(t => t.adds?.length)) {
        const adds = tuned.flatMap(t => t.adds ?? []);
        for (const plan of valid)
            plan.adds = adds;
    }
    if (part.check?.check !== "attack" || !f.blow?.weapon || !valid.length)
        return valid;
    const shots = ammoFor(u, f.blow.weapon);
    if (!shots)
        return valid;
    const created = skips(r, by, "ammo", { key: f.key, at: "attack", actor: by, victim: f.target, blow: f.blow });
    return valid.flatMap(p => [
        ...(created ? [p] : []),
        ...shots.map(shot => ({ ...p, shot, costs: [...p.costs, {
                    kind: "item", payer: by, key: shot.id, ref: shot.ref, count: 1, name: shot.name,
                }] })),
    ]).filter(p => affordable(f, p));
}
/** Списание не вызывает новые ответы, пока не применена вся цена. Движок потом рассылает spent. */
export function pay(f, p) {
    requireThat(affordable(f, p), "Цена уже недоступна");
    for (const cost of f.part?.cost ?? [])
        f.r.observe("cost", cost, f.by);
    f.slot = p.slot;
    f.spent = p.spent;
    f.die = p.die;
    const r = f.r;
    for (const d of p.costs) {
        const u = r.actor(d.payer), t = u.turn, k = d.kind, key = d.key, n = d.count;
        r.observe("debit", d, u.id);
        switch (k) {
            case "action":
            case "bonus":
            case "reaction":
                t[k] -= n;
                break;
            case "interaction":
                t.interaction = true;
                break;
            case "attack": {
                // Удар уже оплачен исходным действием. Его заменяет ответ.
                if (f.signal?.at === "attackNext") {
                    f.signal.stopped = true;
                    break;
                }
                if (!t.attacks) {
                    --t.action;
                    t.attacks = attackCount(f, u.id);
                }
                t.attacks -= n;
                break;
            }
            case "slot":
                if (d.pact)
                    u.pact.left -= n;
                else
                    spendSlot(u, d.level, n, !!d.created);
                break;
            case "feet":
                t.moved += n;
                break;
            case "hitDice": {
                const groups = changeHitDice(r, u, -n);
                requireThat(groups.length, "Нет кости хитов");
                for (const g of groups)
                    f.hitDice = (f.hitDice ?? 0) + r.toss(u.id, g.n, g.die, "other", "Кости хитов").total;
                break;
            }
            case "hp":
                u.hp -= n;
                break;
            case "item": {
                const item = u.items.find(i => i.id === key);
                item.count -= n;
                u.items = u.items.filter(i => i.count > 0);
                break;
            }
            case "pool": {
                const row = u.stock[key] ?? d.resource;
                u.stock[key] = { ...row, max: Math.max(row.max, d.resource.max), used: row.used + n };
                mark(r, "spent", u.id, undefined, d.ref ?? key, n);
                break;
            }
            case "legendary":
                t.legendary -= n;
                mark(r, "legendary", u.id);
                break;
            case "effect":
                r.state.active = r.state.active.filter(a => a.key !== key);
                break;
            case "exhaustion":
                u.exhaustion = Math.min(6, (u.exhaustion ?? 0) + n);
                break;
            default: never(k);
        }
        r.notices.push({ kind: "cost", actor: u.id, amount: n, name: costName(d), source: d.ref });
    }
}
export function mark(r, kind, by, to, ref, n) {
    const { marks, turn, round } = r.state.clock;
    marks.push({ kind, by, turn, round, ...(to === undefined || to === r.marker?.id ? {} : { to }), ...(ref ? { ref } : {}), ...(n === undefined ? {} : { n }) });
}
