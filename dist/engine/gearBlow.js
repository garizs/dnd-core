import { acts, props, blows } from "../skills/kit/index.js";
import { ability, numbers, picks } from "./frame.js";
import { amount, levels, modifier, threshold } from "./numbers.js";
import { mods, tunes } from "./sources.js";
/** Оружие даёт сама способность. У него нет строки описи, и оно исчезает,
 * как только исчезает соответствующий модификатор или занята нужная рука. */
export function issuedWeapons(r, u, follow, created) {
    const out = [];
    const e = { key: "", actor: u.id, victim: u.id, at: "attackNext", via: acts.attack };
    for (const { mod: m, f } of mods(r, u.id, "weapon", e)) {
        if (m.which === "any" || !m.die || !m.type)
            continue;
        // У созданной вещи есть собственная строка в описи. Не выдаём
        // вторую копию с теми же свойствами после метания или передачи.
        if (created ? f.item !== created : f.live?.item && r.book.isProduct(f.live.ref))
            continue;
        for (const arm of m.which) {
            if (arm.kind !== "weapon" || !arm.issued || arm.issued === "follow" && !follow?.includes(arm.id))
                continue;
            const dice = die(f, m.die);
            if (!dice || out.some(w => w.id === arm.id) || u.items.some(i => i.weapon?.id === arm.id))
                continue;
            const tags = m.as?.map(a => a.id) ?? [];
            const ranged = tags.includes(blows.rangedWeapon.id);
            const dex = m.props?.includes(props.finesse) && modifier(f, u.id, "dex") > modifier(f, u.id, "str");
            const range = m.range && { normal: amount(f, m.range[0]), long: amount(f, m.range[1]) };
            out.push({ id: arm.id, name: arm.name, tags, props: m.props?.map(p => p.id) ?? [],
                mode: ranged ? "ranged" : "melee", ability: dex || ranged ? "dex" : "str", dice, damage: m.type.id,
                range: ranged && range ? range.normal : m.reach ? amount(f, m.reach) : m.props?.includes(props.reach) ? 10 : 5,
                ...(ranged && range && { long: range.long }), ...(!ranged && range && m.props?.includes(props.thrown) && { thrown: range }),
                proficient: !!m.proficient });
        }
    }
    return out;
}
export function fits(f, b, which) {
    const is = (id) => b.tags.includes(id) || b.props.includes(id) || id === b.weapon?.id;
    return which === "any" || which.some(t => t.kind === "choice" ? picks(f, t).some(k => is(k.slice(k.indexOf(":") + 1))) : is(t.id));
}
/** Замена кости не бросает её до попадания. У именованной кости сначала
 * учитывается изменение от других умений, затем ступень по уровню. */
function die(f, n) {
    if (typeof n === "number")
        return [1, n];
    if (n.n === "dice")
        return [amount(f, n.count), amount(f, n.sides)];
    if (n.n === "named") {
        let current = n.value;
        for (const { set } of tunes(f, n))
            if (set !== undefined)
                current = set;
        return die(f, current);
    }
    if (n.n === "byLevel") {
        const current = threshold(n.steps, levels(numbers(f), n.cls));
        return current === undefined ? undefined : die(f, current);
    }
}
/** Новая копия на каждый удар. Основание оружия не меняется при просмотре,
 * временные свойства снимаются вместе с их источниками. */
export function equip(f) {
    const { by, r, blow } = f;
    if (!blow?.weapon || blow.adjusted)
        return;
    const w = { ...blow.weapon };
    const b = f.blow = { ...blow, adjusted: true, weapon: w, tags: [...blow.tags], props: [...blow.props] };
    const event = { at: "attackNext", key: "", actor: by, victim: f.target, blow: b };
    // Сначала признаки. Например, посвящённое оружие получает кость монаха.
    const gather = () => mods(r, by, "weapon", event, f.target).filter(m => fits(m.f, b, m.mod.which));
    let rows = gather();
    const add = (to, id) => { if (!to.includes(id))
        to.push(id); };
    for (const { mod } of rows) {
        for (const t of mod.as ?? [])
            add(b.tags, t.id);
        for (const p of mod.props ?? [])
            add(b.props, p.id);
        if (mod.magical)
            add(b.tags, "magical");
    }
    if (b.tags.length !== blow.tags.length || b.props.length !== blow.props.length)
        rows = gather();
    for (const { mod: m, f: src } of rows) {
        if (m.proficient)
            w.proficient = true;
        if (m.ability) {
            const a = m.ability === "casting" ? ability(src.r.actor(src.source).casting) : m.ability;
            if (a && (!m.optionalAbility || modifier(f, by, a.id) > modifier(f, by, w.ability))) {
                w.ability = a.id;
                b.ability = a;
            }
        }
        if (m.type)
            w.damage = m.type.id;
        if (m.damage !== undefined)
            w.plus = (w.plus ?? 0) + amount(src, m.damage);
        if (m.die !== undefined) {
            const d = die(src, m.die);
            if (d && d[0] * d[1] >= w.dice[0] * w.dice[1]) {
                if (!w.dice[0] && b.tags.includes("unarmed"))
                    delete w.flat;
                w.dice = d;
            }
        }
        if (m.minDie && w.dice[1] < m.minDie)
            w.dice = [w.dice[0], m.minDie];
        if (m.reach !== undefined)
            b.range = w.range = amount(src, m.reach);
        if (m.range && b.mode === "ranged") {
            b.range = w.range = amount(src, m.range[0]);
            w.long = amount(src, m.range[1]);
        }
        if (m.critDice)
            b.critDice = (b.critDice ?? 0) + amount(src, m.critDice);
    }
}
