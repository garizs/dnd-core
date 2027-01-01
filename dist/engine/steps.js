import { acts, roles, sides } from "../skills/kit/index.js";
import { capture, reserve, savedPick } from "./stored.js";
import { ref, same } from "./book.js";
import { order, summon, transform } from "./bodies.js";
import { bendRoll, check, strikeAside } from "./checks.js";
import { testAll } from "./conditions.js";
import { bendDamage, damage, die, emptyDamage, heal, zero } from "./damage.js";
import { fire, via } from "./events.js";
import { matches, role, selected } from "./frame.js";
import { applyEffect, attach, bind, finish, forgetActor, place, remove } from "./life.js";
import { carry, move, step } from "./motion.js";
import { amount } from "./numbers.js";
import { shiftTo } from "./sites.js";
import { requireThat, reject } from "./runtime.js";
import { canSee, center, mods, pointDistance, repelled, together } from "./sources.js";
import { candidates, hasTarget, pointFor, range, resolveAt, spare, wallChoice, zoneForStep } from "./targets.js";
import { changeResource } from "./turns.js";
import { again, series } from "./again.js";
import { seriesLeft } from "./price.js";
import { straight, wallFrom } from "./arena.js";
import { samePoint } from "../geometry/grid.js";
import { sweptCells } from "./barriers.js";
import { never } from "./world.js";
import { allocate, sharePool } from "./shares.js";
import { interact, struck } from "./items.js";
import { branchLook } from "./signs.js";
/** XGE 170. Кого держит само место, того оно везёт с собой, даже если внутри тесно. */
function bring(r, z, from) {
    const held = r.book.of("zone", z.ref)?.carries;
    if (!held)
        return;
    const dx = z.at.x - from.x, dy = z.at.y - from.y, turn = (id) => dx * r.actor(id).position.x + dy * r.actor(id).position.y;
    const riders = r.state.active.flatMap(a => a.kind === "effect" && a.ref === ref(held) && a.source === z.source && r.has(a.bearer) ? [a.bearer] : []);
    for (const id of riders.sort((a, b) => turn(b) - turn(a))) {
        const u = r.actor(id), to = { ...u.position, x: u.position.x + dx, y: u.position.y + dy };
        if (!step(r, u, to, "force", "walk", true) && r.has(id) && !u.dead)
            u.position = to;
    }
}
/** PHB 242. Место катится по прямой и останавливается у первого, в кого врезалось. */
function roll(f, z, to) {
    const { r } = f;
    for (const next of straight(z.at, to) ?? []) {
        const hit = r.actors().find(u => !u.object && !u.dead && together(r, f.by, u.id) && !z.spare.includes(u.id) && pointDistance(r, u, next) < 5);
        if (hit) {
            fire(r, "contact", hit.id, hit.id, via(f, { active: z, ref: z.ref }));
            return;
        }
        z.at = next;
    }
}
function perAction(s) {
    return s.do === "pick" && s.afterAction || s.do === "place" || s.do === "gain" || s.do === "shift" || s.do === "clear" ||
        // Призыв и связь на самом заклинателе не зависят от того, стоял ли кто в области.
        s.do === "summon" || s.do === "apply" && !!s.to && same(s.to, roles.me) ||
        s.do === "end" && typeof s.what !== "string" && s.what.includes("this") ||
        s.do === "item" && s.how === "ignite" && s.what === "any";
}
function displacement(steps) {
    for (const d of steps ?? []) {
        if (d.do === "move" && (d.how === "push" || d.how === "pull"))
            return d;
        if (d.do === "when" || d.do === "try" && !d.at) {
            const effect = displacement(d.then) ?? displacement(d.otherwise);
            if (effect)
                return effect;
        }
    }
}
// У предмета и существа в одной волне могут быть разные исходы.
// Вытаскиваем единственный вложенный спасбросок до раздачи последствий.
function waveOperation(f, op) {
    if (op.check || op.do?.length !== 1 || op.anyway?.length)
        return op;
    const d = op.do[0];
    if (d.do === "when") {
        f.r.observe("step", d, f.by);
        return waveOperation(f, { do: testAll(f, d.if) ? d.then : d.otherwise });
    }
    if (d.do === "try" && !d.at && d.check.check === "save" && !d.anyway?.length) {
        f.r.observe("step", d, f.by);
        return { check: d.check, do: d.then, orElse: d.otherwise };
    }
    return op;
}
/** Назначенные одновременно спасброски собираются до первого изменения хитов. */
export function perform(f, ids, op, decoys) {
    const { r } = f;
    if (f.spell && !f.live)
        ids = ids.filter(id => !repelled(r, ref(f.spell), f.by, id));
    // Вложенная общая проверка имеет ту же очередь спасбросков, что и
    // записанная у самой области. Независимые атаки по-прежнему бросаем отдельно.
    const one = !op.check && op.do?.length === 1 && op.do[0];
    if (one && one.do === "try" && !one.at && one.check.check === "save" && !op.anyway?.length) {
        r.observe("step", one, f.by);
        op = { ...op, check: one.check, do: one.then, orElse: one.otherwise, anyway: one.anyway };
    }
    const spec = op.check;
    if (!ids.length && op.at?.a === "area" && spec?.check !== "attack" && f.spell) {
        for (const step of op.do ?? [])
            if (step.do === "damage")
                emptyDamage(f, step);
    }
    const shared = spec?.check !== "attack" && ids.length > 1 ? r.serial("shared") : undefined;
    const force = ids.length > 1 && (!spec || spec.check === "save") && displacement(op.do);
    const wave = force ? new Map(ids.map(id => [id, waveOperation({ ...f, target: id }, op)])) : undefined;
    const saves = wave ? ids.filter(id => wave.get(id)?.check?.check === "save") : spec?.check === "save" ? ids : [];
    // Построение (PHB, с. 115) и Аккуратное заклинание (с. 102) меняют
    // исход спасброска. Защищённые остаются целями заклинания.
    if (f.casting && saves.length) {
        const casting = f.casting;
        const first = casting.tweaks.find(t => t.firstSave);
        if (first && !casting.firstSave) {
            const options = [...new Set(saves)].map(id => ({ id, name: r.actor(id).name }));
            const n = Math.min(options.length, amount(f, first.affects ?? 1));
            casting.firstSave = r.choose(f.by, "Первый спасбросок", options, { kind: "target", min: n, max: n });
        }
        for (const t of casting.tweaks)
            if (t.spare !== undefined) {
                // Пощадить можно любого из накрытых, и врага тоже (PHB 102, 115). Если под огнём одни враги, стол не спрашивает: их называют при прицеле.
                const candidates = saves.filter(target => r.has(target) && testAll({ ...f, target }, t.spareIf));
                const asked = f.aim.spare || candidates.some(target => !matches(f, sides.foe, target)) ? candidates : [];
                const chosen = spare(f, asked, t.spare === "all" ? "chosen" : amount(f, t.spare));
                casting.spare.push(...chosen);
                if (t.spareNoDamage)
                    (casting.noHalf ??= []).push(...chosen);
            }
    }
    const pool = sharePool(op.do);
    const shares = pool !== undefined && ids.length ? allocate(f, ids, pool) : undefined;
    const aim = (target) => ({ ...f, target, count: ids.length, chosen: ids,
        ...(shares && { share: shares[ids.indexOf(target)] }) });
    const attempt = (target) => {
        const a = aim(target);
        if (spec && r.has(target))
            a.roll = check(a, spec, decoys?.get(target));
        return a;
    };
    function outcome(a, index, branch = op) {
        const spec = branch.check;
        if (a.roll?.cancelled || !r.has(a.target))
            return;
        const passed = !!a.roll?.pass;
        if (!passed && spec?.check === "ability")
            for (const d of branch.do ?? []) {
                if (d.do === "heal" && d.stabilize)
                    r.notices.push({ kind: "heal", actor: a.by,
                        to: a.target, amount: 0, applied: 0, stable: false, ...(d.name && { name: d.name }) });
            }
        // Провал проверки помощи не отменяет касания. Попадание атакой
        // разбирается вместе с её броском, включая двойников.
        const touches = (op.at?.a === "creature" || op.at?.a === "object") && op.at.range === "touch" && range(a, "touch") === 5;
        const held = passed && a.entry && "act" in a.entry && same(a.entry.act, acts.grapple);
        if (!r.preview && spec?.check !== "attack" && (touches || held) && a.by !== a.target && r.has(a.by)) {
            fire(r, "touched", a.by, a.target, via(a));
            if (!r.has(a.target) || !r.has(a.by))
                return;
        }
        let yes = !spec || (spec.check === "save" ? !passed : passed);
        const soft = spec?.check === "save" && !spec.half && a.casting?.tweaks.some(t => t.halfOnSave);
        if (spec?.check === "save" && (spec.half || soft)) {
            const evade = mods(r, a.target, "evade", a.signal).find(({ mod }) => mod.ability === "any" || mod.ability.id === a.roll?.ability?.id);
            a.half = passed || !!evade && !evade.mod.onlySuccess;
            if (passed) {
                if (!evade && !a.casting?.noHalf?.includes(a.target))
                    execute(a, branch.do, shared, true);
                yes = false;
            }
        }
        else if (spec?.check === "save" && passed && a.casting?.tweaks.some(t => t.halfOnSave) &&
            !mods(r, a.target, "evade", a.signal).some(({ mod }) => mod.ability === "any" || mod.ability.id === a.roll?.ability?.id)) {
            // PHB 118. Половина урона заговора без остальных последствий.
            a.half = true;
            execute(a, branch.do, shared, true);
            a.half = false;
        }
        if (spec?.check === "attack" && !yes && spec.half) {
            a.half = true;
            execute(a, branch.do, shared, true);
        }
        execute(a, yes ? branch.do : branch.orElse, shared);
        if (spec?.check === "attack" && r.has(a.by) && r.has(a.target))
            struck(a, a.cell?.at ?? r.actor(a.target).position);
        execute(a, op.anyway?.filter(s => !perAction(s)), shared);
        const chain = a.leap && a.part?.chain;
        if (chain && r.has(f.by)) {
            // XGE 165. Скачок — новая атака по тому, кого заряд ещё не касался.
            const past = new Set([...a.chosen ?? [], a.target]);
            const options = candidates(a, chain.at).filter(id => !(chain.unique && past.has(id)) && canSee(r, f.by, id));
            const next = options.length && r.choose(f.by, "Куда дальше?", options.map(id => ({ id, name: r.actor(id).name })), { kind: "target" })[0];
            if (next) {
                const b = { ...f, target: next, chosen: [...past, next], count: 1, leap: undefined };
                if (spec)
                    b.roll = check(b, spec);
                outcome(b, 1, branch);
            }
        }
        if (!index) {
            f.roll = a.roll;
            f.blow = a.blow;
            f.crit = a.crit;
            f.summoned = a.summoned;
            f.dealt = a.dealt;
            f.healed = a.healed;
            f.rolled = a.rolled;
        }
    }
    if (force) {
        // Порядок объявленных спасбросков не меняется. Для толчка первым
        // освобождает клетку дальний, для притяжения — ближний.
        const at = force.of === "this" && f.live?.kind === "zone" ? center(r, f.live)
            : r.actor(force.of && typeof force.of !== "string" && force.of.kind === "role" ? role(f, force.of) : f.by).position;
        const resolved = r.batch(ids.filter(id => r.has(id)), id => {
            const a = aim(id), branch = wave.get(id);
            const distance = r.map.distance(at, r.actor(id).position);
            if (branch.check)
                a.roll = check(a, branch.check, decoys?.get(id));
            return { a, branch, distance };
        });
        resolved.sort((x, y) => force.how === "push" ? y.distance - x.distance : x.distance - y.distance);
        for (const { a, branch } of resolved)
            outcome(a, ids.indexOf(a.target), branch);
    }
    else if (spec?.check === "save" && ids.length > 1)
        r.batch(ids, attempt).forEach((a, i) => outcome(a, i));
    else
        ids.forEach((id, i) => {
            if (!r.has(id) || spec?.check === "attack" && (r.actor(id).dead || !r.has(f.by)))
                return;
            outcome(attempt(id), i);
        });
    execute(f, op.anyway?.filter(perAction), shared);
}
/** Отложенный шаг кончает само место, из которого он назначен. */
/** Отложенный шаг живёт вместе с наложением, которое его отложило: считает его время, снимает его или продолжает то же заклинание. */
export const bound = (d) => d.on.at === "time" || endsSelf(d.then) || d.then.some(s => s.do === "apply" && s.lasts?.t === "spell");
export const endsSelf = (steps) => !!steps?.some(s => s.do === "end" && typeof s.what !== "string" && s.what.includes("this"));
/** Место поставлено или сдвинуто, а рядом с ним никого: вложенный удар пропускаем, само умение действует. */
const nobody = (f, at) => !!at && (f.live?.kind === "zone" || f.part?.at?.a === "point") && !f.aim.targets?.length && !hasTarget(f, at);
/** Шанс для вещей, которых рядом нет, не бросаем. */
function idle(f, d) {
    return d.check.check === "roll" && !!d.then?.length && !d.otherwise?.length && !d.anyway?.length &&
        d.then.every(s => s.do === "item" && (s.how === "douse" || s.how === "ignite")) &&
        !f.r.actors().some(a => a.object && a.flags?.some(k => k === "burning" || k === "flammable"));
}
export function execute(f, steps, key, onlyDamage = false) {
    if (!steps?.length)
        return;
    const left = steps === f.part?.do && !f.before ? seriesLeft(f, true) : undefined;
    if (left)
        return series(f, steps, left);
    let i = 0;
    while (i < steps.length) {
        const d = steps[i], r = f.r, throwKey = key && key + "/" + i;
        ++i;
        if (onlyDamage && d.do !== "damage" && d.do !== "when")
            continue;
        // Ответ без своей цели пополняет и тратит запас того, кто отвечает, а не жертвы события.
        const own = (d.do === "gain" || d.do === "lose") && f.part?.on && !f.part.at;
        const target = "to" in d && d.to ? role(f, d.to) : own ? f.by : f.target;
        const a = f.target === target ? f : { ...f, target };
        if (!r.has(a.target) && d.do !== "end" && d.do !== "stop")
            continue;
        r.observe("step", d, f.by);
        switch (d.do) {
            case "damage": {
                if (f.release && r.actor(target).detached) {
                    r.notices.push({ kind: "tell", actor: f.target, name: f.spell.name, gm: true });
                    return;
                }
                const parts = [d];
                while (i < steps.length) {
                    const next = steps[i];
                    if (next.do !== "damage" || d.to !== next.to)
                        break;
                    r.observe("step", next, f.by);
                    parts.push(next);
                    i++;
                }
                // Ответный урон по нападающему не наследует его критическое
                // попадание, оружие и бонусы. Добавка к самому удару сохраняет их.
                const reply = a.blow && a.blow === a.signal?.blow && a.target !== a.signal.victim
                    ? { ...a, blow: undefined, crit: false, blowType: a.blow.weapon?.damage } : a;
                damage(reply, parts, throwKey);
                a.dealt = reply.dealt;
                a.dealtOf = reply.dealtOf;
                if (a.live?.kind === "zone")
                    a.live.total = (a.live.total ?? 0) + a.dealt;
                f.dealt = a.dealt;
                break;
            }
            case "kill": {
                if (d.how === "zero") {
                    const u = r.actor(target), was = u.hp;
                    u.hp = 0;
                    zero(a, 0, was);
                }
                else
                    die(a, d.how);
                break;
            }
            case "heal":
                heal(a, d, throwKey && throwKey + '/' + a.target);
                f.healed = a.healed;
                break;
            case "apply":
                applyEffect(a, d, f);
                break;
            case "end":
                finish(a, d);
                break;
            case "move": {
                const from = { ...r.actor(target).position };
                move(a, d, f);
                f.feet = r.map.distance(from, r.actor(target).position);
                break;
            }
            case "place":
                place(a, d);
                break;
            case "shift":
            case "clear": {
                const z = zoneForStep(f, d);
                if (!z)
                    break;
                if (d.do === "shift") {
                    const at = center(r, z), feet = amount(f, d.feet);
                    if (d.awayFrom) {
                        const from = r.actor(role(f, d.awayFrom)).position;
                        const dx = at.x - from.x, dy = at.y - from.y, span = Math.max(Math.abs(dx), Math.abs(dy));
                        if (!span)
                            break;
                        const cells = Math.floor(feet / 5);
                        shiftTo(z, { ...at, x: Math.round(at.x + cells * dx / span), y: Math.round(at.y + cells * dy / span) });
                    }
                    else if (d.rotate) {
                        const direction = f.aim.direction ?? r.point(f.by, f.part?.name ?? "Направление", at);
                        requireThat(direction.x !== at.x || direction.y !== at.y, "Нужно направление");
                        if (z.area.s === "wall" && z.area.cells)
                            z.area.cells = wallFrom(at, z.area.size, direction);
                        else {
                            z.area.direction = direction;
                            delete z.area.angle;
                        }
                    }
                    else if (d.between || d.beside) {
                        // PHB 222. Место само встаёт вплотную к цели: со стороны соперника или оттуда, где стояло.
                        const near = r.actor(role(f, d.between?.[1] ?? d.beside)).position, from = d.between ? r.actor(role(f, d.between[0])).position : at;
                        const spot = straight(near, from)?.[0];
                        if (spot && r.map.distance(at, spot) <= feet)
                            shiftTo(z, { ...at, x: spot.x, y: spot.y });
                    }
                    else {
                        const to = pointFor(f, at, feet, false, d.sees);
                        if (d.stopOnContact)
                            roll(f, z, to);
                        else if (z.follows && z.follows === f.by)
                            carry(r, r.actor(z.follows), to);
                        else {
                            shiftTo(z, { ...to });
                            bring(r, z, at);
                        }
                    }
                    fire(r, "shifted", f.by, z.bearer, via(f, { active: z, ref: z.ref }));
                }
                else if (d.fromEnd) {
                    // XGE 166. С одного и того же конца после любого исхода броска.
                    const left = z.area.size - amount(f, d.square);
                    if (left <= 0)
                        remove(r, z);
                    else
                        z.area.size = left;
                }
                else if (d.crossed) {
                    const lit = d.burns ? r.state.active.flatMap(b => b.kind === "zone" && b.burns === z.key ? b.area.cells ?? [] : []) : [];
                    const cells = sweptCells(r, z, f.signal?.casting).filter(p => !lit.some(c => samePoint(c, p)));
                    if (!cells.length)
                        break;
                    if (!d.burns)
                        (z.gaps ??= []).push(...cells);
                    if (d.leaves)
                        place({ ...f, aim: { ...f.aim, point: cells[0], area: undefined, direction: undefined } }, { do: "place", what: d.leaves, lasts: d.lasts }, cells, d.burns ? z.key : undefined);
                }
                else {
                    const p = pointFor(f, center(r, z), z.area.size), n = Math.max(1, Math.floor(amount(f, d.square) / 5));
                    for (let x = 0; x < n; x++)
                        for (let y = 0; y < n; y++)
                            (z.gaps ??= []).push({ x: p.x + x, y: p.y + y });
                }
                break;
            }
            case "summon":
                summon(a, d);
                break;
            case "order":
                order(a, d);
                break;
            case "dismiss":
                // Распавшееся существо мастера призвано не было: снимать нечего, с поля уходит оно само.
                if (d.what === "self" && r.has(f.bearer) && !r.state.active.some(b => b.kind === "being" && b.bearer === f.bearer)) {
                    forgetActor(r, f.bearer);
                    break;
                }
                for (const b of [...r.state.active])
                    if (b.kind === "being" && (d.what === "self" ? b.bearer === f.bearer :
                        d.what.kind === "role" ? b.bearer === role(f, d.what) : b.ref === ref(d.what) && b.source === f.source))
                        remove(r, b);
                break;
            case "form":
                transform(a, d);
                break;
            case "record": {
                const value = amount(a, d.n);
                const traits = r.actor(target).traits ??= {};
                const delta = d.oddNegative && value % 2 ? -value : value;
                const previous = traits[d.what];
                traits[d.what] = typeof previous === "number" ? Math.max(1, previous + delta) : delta;
                r.notices.push({ kind: "tell", actor: a.by, to: target, amount: delta, name: a.part?.name, gm: true });
                break;
            }
            case "roll":
                bendRoll(a, d);
                break;
            case "harm":
                bendDamage(a, d);
                break;
            case "stop": {
                const e = f.signal;
                requireThat(e, "Нет события");
                if (d.decoyAc !== undefined)
                    e.decoy = {
                        ac: amount(a, d.decoyAc),
                        stack: d.loseStackOnHit || d.loseStackOnDamageFail ? a.live?.key : undefined,
                        saveAs: d.useSavesOf && role(a, d.useSavesOf), loseOnDamageFail: d.loseStackOnDamageFail,
                    };
                if (d.what === "spell" && e.casting) {
                    e.casting.stopped = true;
                    fire(r, "undone", f.by, f.by, via(f));
                }
                if (d.redirect && d.redirect !== "another") {
                    const to = resolveAt(f, d.redirect)[0];
                    if (e.check?.kind === "attack") {
                        if (to)
                            strikeAside(r, e, to);
                    }
                    else
                        e.redirect = to;
                }
                else
                    e.stopped = true;
                break;
            }
            case "gain":
            case "lose":
                r.observe(d.do, d, target);
                changeResource(a, d);
                break;
            case "again": {
                const next = steps[i];
                if (d.asPartOf && next?.do === "spell" && next.store)
                    reserve(a, d);
                else
                    again(a, d);
                break;
            }
            case "spell": {
                if (d.store) {
                    if (!f.stored)
                        capture(f);
                    break;
                }
                const c = f.signal?.casting ?? f.casting;
                requireThat(c, "Нет заклинания");
                if (f.part?.metamagic)
                    c.metamagic = true;
                if (d.retypeFrom && d.retype) {
                    const from = d.retypeFrom.kind === "choice" ? selected(f, d.retypeFrom) : d.retypeFrom;
                    const to = d.retype.kind === "choice" ? selected(f, d.retype) : d.retype;
                    requireThat(from && to && from.id !== to.id, "Нужен другой вид урона");
                    c.retype = { from: ref(from), to: ref(to) };
                }
                if (d.levelUp !== undefined)
                    c.slot += amount(a, d.levelUp);
                if (d.alsoTo)
                    (c.also ??= []).push(role(a, d.alsoTo));
                c.tweaks.push(d);
                break;
            }
            case "item":
                interact(a, d);
                break;
            case "table": {
                for (let j = 0; j < 100; j++) {
                    const n = amount(a, d.die);
                    const row = d.rows.find(v => n <= v.to);
                    requireThat(row, "Нет строки для грани");
                    r.notices.push({ kind: "tell", actor: f.by, name: row.name });
                    const selected = { ...a, rolled: n };
                    const targets = resolveAt(selected, row.at);
                    perform(selected, targets, row);
                    if (!row.repeat)
                        break;
                    if (j === 99)
                        reject("Таблица повторяется без конца");
                }
                break;
            }
            case "when":
                execute(a, testAll(a, d.if) ? d.then : d.otherwise, throwKey, onlyDamage);
                break;
            case "try":
                if (idle(f, d) || nobody(a, d.at))
                    break;
                perform({ ...a, before: f }, resolveAt(a, d.at), { check: d.check, do: d.then, orElse: d.otherwise, anyway: d.anyway });
                break;
            case "later": {
                requireThat(a.entry, "Некому отложить действие");
                const item = bind(a, a.entry, target, d.on.after, d);
                if (bound(d) && a.live)
                    item.parent = a.live.key;
                attach(a, { ...item, kind: "spell" });
                break;
            }
            case "each": {
                const child = { ...a, origin: a.target };
                // SCAG 143. После попадания выбор от поражённой цели делается
                // заново. При исходном выборе точки имена в замысле принадлежат вложенному шагу.
                const from = d.at.a === "either" ? d.at.of.find(x => x.a === "creature" || x.a === "object") : d.at;
                // Вторая точка или вторая вещь — уже другая: первую занял сам приём.
                if (a.part?.at && d.at.a === a.part.at.a && (d.at.a === "point" || d.at.a === "object" && d.at.count === undefined)) {
                    child.aim = { ...a.aim, targets: undefined, point: undefined, area: undefined, cells: undefined };
                    child.chosen = undefined;
                }
                else if (from && (from.a === "creature" || from.a === "object") && from.of !== "this" && same(from.of, roles.target) && a.part?.at?.a === "creature") {
                    child.aim = { ...a.aim, targets: undefined };
                    child.chosen = undefined;
                }
                // Сначала выбираем у исходной точки. Ссылка на предыдущую цель
                // возникает вместе с исполнением выбранной ветки, не раньше.
                const targets = resolveAt(child, d.at);
                perform({ ...child, before: a }, targets, { do: d.then });
                break;
            }
            case "pick": {
                const who = d.by === "gm" ? "gm" : d.by ? role(a, d.by) : f.by;
                const wall = (f.aim.area || f.aim.direction || f.aim.cells || f.aim.ring) && wallChoice(f, d);
                const [id] = wall ? [ref(wall.option)] : savedPick(f, d) ?? r.choose(who, f.part?.name ?? "Выбор", d.from.map(v => ({ id: ref(v.option), name: v.option.name, ...branchLook(a, v.do) })), who === f.by ? { source: f.entry && ref(f.entry) } : {});
                execute(a, d.from.find(x => ref(x.option) === id).do, throwKey);
                break;
            }
            case "learn":
            case "tell":
                r.notices.push({ kind: "tell", actor: a.by, to: a.target, name: d.do === "learn" ? d.what : d.text, gm: true });
                break;
            default: never(d);
        }
    }
}
