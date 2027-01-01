import { addSlot, expireSlots } from "./heroSlots.js";
import { encounter } from "./sites.js";
import { openInitiative } from "./initiative.js";
import { conditions, stats } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { specialSave } from "./checks.js";
import { clone } from "./changes.js";
import { die, heal, recover, stabilize } from "./damage.js";
import { fire } from "./events.js";
import { ability, linkedStep, seed } from "./frame.js";
import { dropFocus, elapse, expireEdge, remove, sustain } from "./life.js";
import { changeHitDice, spendHitDice } from "./heroDice.js";
import { amount } from "./numbers.js";
import { mark, resource } from "./price.js";
import { banned, liveOn } from "./sources.js";
import { numeric, statSpeed } from "./value.js";
import { requireThat } from "./runtime.js";
import { freshTurn, never, own } from "./world.js";
export function renew(u, kinds) {
    // MM 11. Перезарядка по к6 также восстанавливается после любого отдыха.
    for (const [key, row] of Object.entries(u.stock))
        if (kinds.includes(row.renew) || row.recharge && kinds.includes("short")) {
            if (key.startsWith("uses:"))
                delete u.stock[key];
            else
                row.used = 0;
        }
}
function retry(r, id, edge) {
    for (const a of r.state.active.slice()) {
        if (!r.has(id) || a.bearer !== id || a.retry?.edge !== edge || !r.alive(a.key))
            continue;
        const stat = ability(a.retry.ability);
        if (!stat)
            continue;
        const { dc } = a.retry, name = r.book.of("effect", a.ref)?.name;
        r.trait(() => {
            if (name)
                r.notices.push({ kind: "use", actor: id, name, source: a.ref, ...(a.hidden && { gm: true }) });
            if (specialSave({ ...seed(r, id), live: a }, stats.save(stat), id, dc).pass)
                remove(r, a);
        });
    }
}
/** PHB 2014, с. 197. Успех от итога, крайние значения от самой кости. */
const deathDc = 10;
export function deathResult(face, total = face, passes = total >= deathDc) {
    return face === 20 ? "revive" : face === 1 ? "double" : passes ? "success" : "failure";
}
export function saveDeath(r, id) {
    const u = r.actor(id), f = seed(r, id);
    if (u.noHp || u.hp > 0 || u.dead || u.stable || u.object)
        return;
    if (r.state.clock.order.length) {
        requireThat(r.state.clock.current === id && !u.turn.deathSave, "Спасбросок от смерти уже сделан или сейчас чужой ход");
        u.turn.deathSave = true;
    }
    const roll = specialSave(f, stats.death, id, deathDc);
    const result = deathResult(roll.die ?? 0, roll.total, roll.pass);
    if (result === "revive") {
        const before = r.notices.length;
        heal(f, { do: "heal", n: 1 });
        const gained = r.notices.slice(before).find(n => n.kind === "heal" && n.actor === id && n.to === id);
        if (gained)
            gained.deathSave = true;
        return;
    }
    if (result === "success")
        u.success++;
    else
        u.failed = Math.min(3, u.failed + (result === "double" ? 2 : 1));
    if (u.failed >= 3)
        die(f);
    else if (u.success >= 3)
        stabilize(f);
}
export function start(r, id) {
    const u = r.actor(id);
    const card = u.species ? r.book.creatures.get(u.species)?.card : undefined;
    const c = r.state.clock;
    c.current = id;
    retry(r, id, "start");
    expireEdge(r, "start", id);
    if (!r.has(id))
        return;
    const a = r.state.active.find(x => x.kind === "being" && x.bearer === id);
    const ordered = !!a && u.turn.ordered === true;
    u.lastSpells = u.turn.spells;
    u.turn = freshTurn({ reaction: numeric(r, stats.reactions, id), legendary: card?.legendary?.max ?? 0, ...(ordered ? { ordered } : {}) });
    renew(u, ["ownTurn"]);
    mark(r, "start", id);
    // TCE 19, 40, 61. Без хозяина такой спутник сам выбирает действие, остальные ждут приказа и дальше.
    const alone = a && (!r.has(a.source) || banned(r, a.source, "action")) && linkedStep(r, a)?.freeWhenMasterUnable;
    if (a?.kind === "being" && a.idle && !ordered && !alone) {
        if (a.idle === "dodge" || a.idle === "defend")
            u.turn.dodging = true;
        if (u.turn.dodging || a.idle === "nothing")
            u.turn.action = 0;
    }
    for (const [name, pool] of Object.entries(u.stock))
        if (pool.recharge && pool.used > 0) {
            const die = r.die(id, 6, "other", "Перезарядка");
            if (die >= pool.recharge)
                pool.used = 0;
        }
    r.notices.push({ kind: "turn", actor: id, amount: c.round });
    // XGE 77. Одновременное в начале хода упорядочивает тот, чей ход: сначала то, что может поднять.
    fire(r, "turnStart", id);
    if (r.has(id) && !u.dead)
        saveDeath(r, id);
    encounter(r, id, "turnStart");
    sustain(r);
}
function end(r, id) {
    if (!r.has(id))
        return;
    const unit = r.actor(id);
    fire(r, "turnEnd", id);
    encounter(r, id, "turnEnd");
    if (!r.has(id))
        return;
    retry(r, id, "end");
    expireEdge(r, "end", id);
    unit.turn.ordered = false;
    unit.orders = [];
}
function boundary(r) {
    r.state.clock.turn++;
    for (const u of r.actors())
        renew(u, ["turn", "action", "attack"]);
}
/** Начало инициативы не зависит от того, сколько применений и сколько отдыха было до боя. */
export function startBattle(r, id, existing, rolls) {
    const c = r.state.clock;
    requireThat(c.order.includes(id), "Нет в очереди");
    if (existing) {
        end(r, c.current);
        boundary(r);
    }
    else {
        c.current = id;
        id = c.current = openInitiative(r, id, rolls);
        fire(r, "roundStart", id);
    }
    start(r, id);
}
/** Домашнее правило. Смотрим на
 * первоначальный срок. Последняя минута часового эффекта остаётся. */
export function endsWithBattle(a) {
    return a.expiry.some(e => e.timer === undefined &&
        (e.action || e.edge && e.rounds === undefined || e.rounds !== undefined && !e.long && e.rounds <= 10));
}
export function stopBattle(r, id) {
    const c = r.state.clock;
    requireThat(c.current === id, "Не его ход");
    r.closing = true;
    end(r, id);
    boundary(r);
    c.current = "";
    c.marks = c.marks.filter(m => m.kind === "rest");
    delete c.extra;
    delete c.resume;
    for (const a of r.state.active.slice())
        if (endsWithBattle(a))
            remove(r, a);
    for (const u of r.actors()) {
        renew(u, ["round", "ownTurn"]);
        u.turn = freshTurn();
        delete u.lastSpells;
        delete u.orders;
    }
    sustain(r);
}
export function next(r, id) {
    const c = r.state.clock;
    requireThat(c.current === id && c.order.includes(id), "Не его ход");
    const was = c.order.slice();
    end(r, id);
    const list = c.order.filter(x => r.has(x) && !r.actor(x).dead && !r.actor(x).object);
    requireThat(list.length, "Очередь пуста");
    const anchor = c.resume ?? id;
    const count = c.order.includes(anchor) ? c.order.indexOf(anchor) : was.indexOf(anchor) - 1;
    const following = list.find(x => c.order.indexOf(x) > count);
    const bonus = c.extra?.shift();
    if (bonus)
        c.resume = anchor;
    else
        delete c.resume;
    if (!c.extra?.length)
        delete c.extra;
    const next = bonus ?? following ?? list[0];
    boundary(r);
    if (!bonus && !following) {
        c.round++;
        c.elapsed += 6;
        recover(r);
        for (const u of r.actors())
            renew(u, ["round"]);
        c.marks = c.marks.filter(m => m.round >= c.round - 2 || m.kind === "rest");
        fire(r, "roundStart", next);
    }
    start(r, next);
}
export function advanceTime(r, minutes) {
    const passed = Math.ceil(10 * minutes);
    requireThat(Number.isSafeInteger(passed) && passed > 0, "Неверное время");
    elapse(r, passed);
}
export function rest(r, id, kind, opts = {}, alreadyElapsed = false) {
    const ids = opts.all ? r.actors().map(u => u.id) : opts.targets ?? [id];
    const group = new Set(ids);
    requireThat(ids.length && group.size === ids.length && ids.every(who => r.has(who)) &&
        !(opts.targets && opts.all), "Неверный состав отдыхающих");
    const stockOnly = new Set(opts.stockOnly);
    requireThat([...stockOnly].every(who => group.has(who)) &&
        [...Object.keys(opts.dice ?? {}), ...opts.focus ?? [], ...opts.getUp ?? []].every(who => group.has(who) && !stockOnly.has(who)), "Участник не отдыхает");
    if (kind !== "dawn" && !alreadyElapsed)
        advanceTime(r, opts.minutes ?? (kind === "long" ? 480 : 60));
    for (const who of ids) {
        if (!r.has(who))
            continue;
        const u = r.actor(who);
        if (u.dead || u.object || banned(r, u.id, "rest"))
            continue;
        const dice = opts.dice && own(opts.dice, who);
        if (dice?.length) {
            requireThat(kind === "short", "Кости тратят на коротком отдыхе");
            spendHitDice(u, dice);
        }
        if (opts.focus?.includes(who))
            dropFocus(r, who);
        if (opts.getUp?.includes(who)) {
            const prone = liveOn(r, who, conditions.prone);
            if (prone && !banned(r, who, "stand") && numeric(r, statSpeed("walk"), who) > 0)
                remove(r, prone);
        }
        const periods = kind === "long" ? ["long", "short", "day"] : [kind];
        renew(u, periods);
        if (kind !== "dawn" && u.pact)
            u.pact.left = u.pact.max;
        if (kind === "long") {
            expireSlots(u);
            u.slots = clone(u.slotMax);
        }
        if (stockOnly.has(u.id))
            continue;
        for (const a of r.state.active.slice())
            if ((a.source === u.id || a.bearer === u.id) && a.expiry.some(e => e.rest && periods.includes(e.rest)))
                remove(r, a);
        if (!r.has(u.id))
            continue;
        if (kind === "long") {
            u.temp = 0;
            delete u.tempSource;
            changeHitDice(r, u, Math.max(0, Math.min(u.level - u.diceLeft, Math.max(1, Math.floor(u.level / 2)))));
            if (u.hp > 0)
                u.hp = numeric(r, stats.maxHp, u.id);
            if (u.exhaustion)
                u.exhaustion--;
        }
        fire(r, kind === "long" ? "longRest" : kind === "short" ? "shortRest" : "dawn", u.id);
    }
    // Ночь проходит за долгим отдыхом. Мёртвые не отдыхают, но она наступает и для них.
    if (kind === "long")
        for (const u of r.actors())
            if (r.has(u.id))
                fire(r, "night", u.id);
}
export function changeResource(f, d) {
    const { r, target } = f, u = r.actor(target);
    const sign = d.do === "gain" ? 1 : -1, n = d.n === "all" ? Number.MAX_SAFE_INTEGER : amount(f, d.n);
    const add = (initial, max) => Math.min(max, Math.max(0, initial + sign * n));
    const what = d.what;
    if (typeof what !== "string") {
        if (what.kind === "pool") {
            const key = ref(what.sharedWith ?? what);
            const v = resource(f, what, target);
            u.stock[key] = { ...v, used: Math.max(0, Math.min(v.max, v.used - sign * n)) };
        }
        else if (!u.known.includes(ref(what)))
            u.known.push(ref(what));
        return;
    }
    switch (what) {
        case "action":
        case "bonus":
        case "reaction": {
            const before = u.turn[what];
            u.turn[what] = add(before, Math.max(1, before + (d.n === "all" ? 0 : n)));
            if (what === "action" && u.turn.action > before)
                mark(r, "extraAction", u.id, f.by, f.entry && ref(f.entry), u.turn.action - before);
            break;
        }
        case "hitDice":
            changeHitDice(r, u, add(u.diceLeft, u.level) - u.diceLeft);
            break;
        case "exhaustion":
            u.exhaustion = Math.min(6, (u.exhaustion ?? 0) + n);
            break;
        case "shortRest":
            rest(r, target, "short", {}, true);
            break;
        case "turn":
            (r.state.clock.extra ??= []).unshift(target);
            break;
        case "inspiration":
            u.flags = [...new Set([...u.flags ?? [], "inspiration"])];
            break;
        case "newSlot":
            addSlot(u, n);
            break;
        case "slot":
        case "lowestSlot": {
            const cap = d.do === "gain" && d.upTo !== undefined ? amount(f, d.upTo) : 9;
            const keys = Object.keys(u.slotMax).map(Number).sort((a, b) => a - b)
                .filter(k => k <= cap && (sign < 0 ? u.slots[k] : (u.slots[k] ?? 0) < u.slotMax[k]));
            // PHB 164–165, TCE 30, 53. При одинаковом круге это разные
            // источники: обычная ячейка и ячейка магии договора.
            const slots = keys.map(k => ({ id: String(k), name: String(k), level: k }));
            if (u.pact && u.pact.level <= cap && (sign < 0 ? u.pact.left : u.pact.left < u.pact.max))
                slots.push({ id: "pact", name: "Договор · " + u.pact.level, level: u.pact.level });
            if (!slots.length)
                break;
            const key = what === "lowestSlot" ? slots.reduce((best, slot) => slot.level < best.level ? slot : best).id
                : r.choose(f.by, "Ячейка", slots)[0];
            if (key === "pact" && u.pact) {
                u.pact.left = add(u.pact.left, u.pact.max);
                break;
            }
            const k = Number(key);
            u.slots[k] = add(u.slots[k] ?? 0, u.slotMax[k]);
            break;
        }
        default: never(what);
    }
}
