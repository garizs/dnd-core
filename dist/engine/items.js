import { ref } from "./book.js";
import { attach, bind, remove } from "./life.js";
import { gearOf } from "./gear.js";
import { issuedWeapons } from "./gearBlow.js";
import { fire, via } from "./events.js";
import { role, selected } from "./frame.js";
import { amount } from "./numbers.js";
import { requireThat } from "./runtime.js";
import { area, pointFor } from "./targets.js";
import { straight } from "./arena.js";
import { check } from "./checks.js";
import { execute } from "./steps.js";
import { banned, pointDistance, together } from "./sources.js";
import { actor, never, own } from "./world.js";
function supplies(f, m, who, count) {
    const { r, spell } = f;
    const u = r.actor(who);
    const linked = (i) => i.materials?.includes(ref(spell)) || i.materials?.includes(spell.id);
    const weaponRequired = f.part?.check?.check === "attack" && f.part.check.withComponent;
    const fits = (i) => i.count >= count && (!weaponRequired || i.held) && (!m.worn || i.worn) && (i.gold ?? 0) >= (m.gold ?? 0) &&
        (m.what ? [m.what].flat().some(w => w.kind === "blow" ? i.weapon?.tags.includes(w.id) :
            i.ref === ref(w) || i.id === w.id || linked(i)) : linked(i));
    return u.items.filter(fits);
}
/** Что положить за это заклинание. Многоразовое умение иногда разрешает не доставать. */
function needed(f) {
    if (!f.spell?.material || f.noMaterials || f.casting?.tweaks.some(t => t.noMaterials))
        return [];
    const via = f.casting?.magic?.via, skill = via && f.r.book.of("skill", via);
    const reusable = skill && !("variants" in skill) && skill.parts[0]?.do?.some(d => d.do === "spell" && d.noReusableMaterials);
    const all = (m) => [...(reusable && !m.used ? [] : [m]), ...(m.also ?? []).flatMap(all)];
    return all(f.spell.material);
}
const nothing = (m) => m.gold && m.gold >= 1 ? "Нет компонента за " + m.gold + " зм" : "Нет материального компонента";
/** Чего не хватит, словами. Опись неизвестна — спросят при исполнении.
 * Пока цели не названы, считаем по одной и смотрим только на вещи заклинателя. */
export function lacksComponent(f, ids) {
    const { r, by } = f;
    const short = needed(f).find(m => {
        const holders = !m.worn ? [by] : ids?.length ? m.worn.map(w => role({ ...f, target: ids[0] }, w)) : m.worn.some(w => w.id === "me") ? [by] : [];
        return holders.some(id => r.has(id) && r.actor(id).inventoryKnown && !supplies(f, m, id, m.count === "targets" ? Math.max(1, ids?.length ?? 1) : m.count ?? 1).length);
    });
    return short && nothing(short);
}
function component(f, m, who, count) {
    const { r, by, spell } = f;
    const u = r.actor(who);
    const suitable = supplies(f, m, who, count);
    if (u.inventoryKnown || suitable.length) {
        requireThat(suitable.length, nothing(m));
        const [uid] = r.choose(by, "Материал", suitable.map(i => ({ id: i.id, name: i.name })));
        const item = suitable.find(i => i.id === uid);
        if (m.used) {
            item.count -= count;
            u.items = u.items.filter(i => i.count);
            r.notices.push({ kind: "cost", actor: who, amount: count, name: item.name });
        }
        if (item.weapon)
            f.item = item.id;
        if (!m.used && m.gold && who === by)
            f.component ??= item.id;
    }
    else {
        // Лист с неучтёнными вещами. Цена подтверждается игроком, золотом материал не заменяем.
        const name = (m.used ? "Потратить" : "Материал") + (m.gold ? " · " + m.gold + " зм" : "") + (count === 1 ? "" : " × " + count);
        requireThat(r.choose(who, spell.name, [{ id: "has", name }], { min: 0 })[0], nothing(m));
    }
}
export function materials(f, ids) {
    for (const m of needed(f)) {
        const n = m.count === "targets" ? ids.length : m.count ?? 1;
        if (m.worn)
            for (const w of m.worn)
                component(f, m, role(f, w), n);
        else
            component(f, m, f.by, n);
    }
}
function combustible(f, a) {
    if (!a.object || !a.flags?.includes("flammable") || f.r.actors().some(u => u.items.some(i => i.id === a.id)))
        return false;
    const at = f.part?.at;
    if (at?.a === "area" && f.aim.point)
        return f.r.map.contains(area(f, at.shape), f.aim.point, a.position);
    return a.id === f.target;
}
/** Вещь и её возможности имеют один uid. Источник задаёт числа,
 * применяет предмет тот, у кого он находится в этот момент. */
function make(f, d, count) {
    const { r, by } = f, owner = r.actor(by);
    const what = typeof d.what === "object" ? d.what : f.entry;
    requireThat(what, "Предмет не определён");
    const serial = r.serial("item");
    const id = d.body && f.aim.point ? r.map.actorId?.(serial) ?? serial : serial;
    requireThat(id && !r.has(id) && !(id in Object.prototype), "Номер занят");
    const like = d.like && selected(f, d.like);
    const base = like && gearOf([{ uid: id, baseId: like.id, qty: count, equipped: true, attuned: false, magicId: null }], by, owner.scores, owner.trained)[0];
    const item = { ...base, id, ref: ref(what), name: base?.name ?? what.name, count, kind: what.kind, maker: by };
    if (base?.weapon)
        base.weapon.tags.push(what.id);
    if (d.oneHanded) {
        item.held = true;
        item.handed = 1;
    }
    const def = r.book.product(d);
    let bearer = owner;
    if (d.body && f.aim.point) {
        // Самостоятельное тело занимает указанную клетку, ход ему не нужен.
        const b = d.body;
        bearer = actor(id, { name: item.name, type: "object", object: true, controller: by, side: owner.side,
            hp: amount(f, b.hp), ac: amount(f, b.ac), size: b.size?.id ?? "tiny", position: { ...f.aim.point }, speed: {} });
        if (b.scores)
            for (const [i, stat] of ["str", "dex", "con", "int", "wis", "cha"].entries())
                bearer.scores[stat] = amount(f, b.scores[i]);
        r.state.actors[id] = bearer;
    }
    bearer.items.push(item);
    if (!def)
        return;
    const live = { ...bind({ ...f, item: id }, def, bearer.id, d.lasts, d), kind: "effect" };
    if (!attach(f, live)) {
        bearer.items = bearer.items.filter(i => i.id !== id);
        if (bearer !== owner)
            delete r.state.actors[id];
    }
    else if (!item.weapon && what.kind === "weapon") {
        const arm = issuedWeapons(r, bearer, undefined, id).find(w => w.id === what.id);
        if (arm)
            item.weapon = { ...arm, id, tags: [...arm.tags, what.id] };
    }
}
/** Метательное оружие покидает руку и при промахе. Сохраняем ссылку
 * на предмет до конца события, чтобы его свойство могло вернуть его. */
export function struck(f, at) {
    const { r, by, blow } = f;
    const owner = r.actor(by);
    const item = blow?.mode === "ranged" && blow.props.includes("thrown") ?
        owner.items.find(i => i.held && i.weapon?.id === blow.weapon?.id) : undefined;
    if (item) {
        item.held = false;
        fire(r, "released", by, by, via(f, { blow }));
    }
    fire(r, "struck", by, f.target, via(f, { n: f.dealt }));
    if (!item || item.held || !owner.items.includes(item))
        return;
    let landed = item;
    if (item.count === 1)
        owner.items = owner.items.filter(i => i !== item);
    else {
        // Один дротик из связки. Следующий ещё предстоит достать.
        item.count--;
        const id = r.serial("item");
        landed = { ...item, count: 1, id, weapon: { ...item.weapon, id } };
    }
    (r.state.ground ??= []).push({ at: { ...at }, item: landed });
}
/** XGE 150. Вещь летит по прямой и останавливается у первого, кто не увернулся. Одни и те же кости достаются обоим. */
function fling(f, d) {
    const { r, target } = f, thing = r.has(target) ? r.actor(target) : undefined;
    if (!thing)
        return;
    const at = { ...thing.position }, to = pointFor(f, at, amount(f, d.range ?? 0)), key = r.serial("shared");
    let rest = at;
    for (const next of straight(at, to) ?? []) {
        const hit = r.actors().find(u => u.id !== target && !u.dead && !u.flags?.includes("bodiless") && (!u.object || u.hp > 0) && together(r, f.by, u.id) && pointDistance(r, u, next) < 5);
        if (hit) {
            const struck = { ...f, target: hit.id, origin: target };
            if (hit.object || !d.check || !check(struck, d.check).pass) {
                execute(struck, d.hit, key);
                if (thing.hp > 0)
                    execute({ ...f, target }, d.hit, key);
                break;
            }
        }
        rest = next;
    }
    if (r.has(target))
        thing.position = { ...rest };
    const item = thing.items.find(i => i.id === target);
    if (item && !own(r.state.actors, target)) {
        for (const a of r.actors())
            a.items = a.items.filter(i => i.id !== target);
        (r.state.ground ??= []).push({ at: { ...rest }, item: { ...item, held: false, worn: false } });
    }
}
export function interact(f, d) {
    if (d.how === "throw" && d.hit)
        return fling(f, d);
    const { r, by, target } = f;
    const u = r.actor(by);
    const carried = r.actors().flatMap(a => a.items);
    if (d.how === "call" || d.how === "destroy")
        for (const { item } of r.state.ground ?? []) {
            if (item.id === target || item.id === f.item || item.id === f.live?.item)
                carried.push(item);
        }
    const items = d.allCarried ? u.items : carried.filter(i => {
        if (d.what === "this")
            return i.id === (f.live?.item ?? f.item);
        if (d.what === "held")
            return i.held && u.items.includes(i);
        if (d.what && typeof d.what !== "string")
            return i.ref === ref(d.what) && (i.maker ? i.maker === by : u.items.includes(i) || i.id === target);
        return i.id === f.item || i.id === target || i.weapon && i.weapon.id === f.aim.weapon;
    });
    const take = (item) => {
        if (r.state.ground)
            r.state.ground = r.state.ground.filter(v => v.item.id !== item.id);
        for (const a of r.actors())
            a.items = a.items.filter(i => i.id !== item.id);
    };
    const n = amount(f, d.count ?? 1);
    switch (d.how) {
        case "ignite":
        case "douse":
            for (const a of r.actors())
                if (a.object && (d.how === "ignite" ? combustible(f, a) : a.id === target)) {
                    a.flags = a.flags?.filter(k => k !== "burning") ?? [];
                    if (d.how === "ignite")
                        a.flags.push("burning");
                    else
                        fire(r, "doused", a.id, a.id, via(f));
                }
            break;
        case "make":
            make(f, d, n);
            break;
        case "wear":
        case "takeOff":
        case "draw":
        case "stow":
        case "unattune":
            for (const item of items) {
                if (d.how === "wear" || d.how === "takeOff")
                    item.worn = d.how === "wear";
                if (d.how === "draw" || d.how === "stow")
                    item.held = d.how === "draw";
                if (d.how === "unattune")
                    item.attuned = false;
                if (item.worn)
                    fire(r, "worn", by, by, via(f, { ref: item.ref }));
            }
            break;
        case "drop":
        case "throw":
        case "give":
        case "catch":
        case "take":
        case "call":
            for (const item of items) {
                // PHB 244. Облако вещей не роняет, и выбить их из него нельзя.
                const lets = d.how === "drop" || d.how === "throw" || d.how === "give", keeper = lets && r.actors().find(a => a.items.includes(item));
                if (keeper && banned(r, keeper.id, "dropItem", f.signal))
                    continue;
                if (item.held && lets) {
                    fire(r, "released", by, by, via(f, { released: item.id }));
                }
                take(item);
                if (d.how === "drop" || d.how === "throw") {
                    item.held = item.worn = false;
                    (r.state.ground ??= []).push({ at: r.actor(target).position, item });
                }
                else {
                    const owner = d.how === "give" || d.how === "call" && d.to ? target : by;
                    item.held = d.how === "catch" || d.how === "call";
                    r.actor(owner).items.push(item);
                }
            }
            break;
        case "drink":
        case "use":
        case "fire":
        case "destroy":
            for (const item of items) {
                if (d.how === "drink")
                    fire(r, "drunk", target, target, via(f, { ref: item.ref }));
                if (d.how === "destroy" && d.what !== "this" || (item.count -= n) <= 0) {
                    take(item);
                    for (const a of r.state.active.slice())
                        if (a.item === item.id && r.book.isProduct(a.ref))
                            remove(r, a);
                }
            }
            break;
        case "enchant":
        case "stick":
            for (const item of items)
                item.magic = true;
            break;
        case "repair": {
            const object = r.actor(target);
            if (!object.flags?.includes("broken"))
                break;
            // Размер повреждения и размер вещи — разные величины. Магия
            // вещи, КД и прежние потери от коррозии при починке не меняются.
            if (d.limit !== undefined && !r.choose(by, "Разрыв до " + amount(f, d.limit) + " фута", [{ id: "yes", name: "Починить" }], { min: 0 }).length)
                break;
            object.flags.splice(object.flags.indexOf("broken"), 1);
            break;
        }
        case "corrode": {
            const penalty = -amount(f, d.penalty ?? 1);
            for (const item of items) {
                if (item.weapon)
                    item.weapon.plus = (item.weapon.plus ?? 0) + penalty;
                else if (item.armor)
                    item.armor.base += penalty;
            }
            break;
        }
        case "unlock":
        case "tunnel":
        case "pierce":
        case "reshape":
        case "capsize": {
            const a = r.actor(target);
            a.flags = [...new Set([...a.flags ?? [], d.how])].filter(x => !(x === "closed" && d.how === "unlock"));
            break;
        }
        default: never(d.how);
    }
}
