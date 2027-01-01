import { abilities, sizes, stats, skills } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { ability, matches, numbers, role } from "./frame.js";
import { testAll } from "./conditions.js";
import { mods, sizeOf, tunes, wide } from "./sources.js";
import { numeric, statSpeed } from "./value.js";
import { never, own } from "./world.js";
import { plainPlan, reject } from "./runtime.js";
export const threshold = (table, n) => {
    let min = -Infinity, found;
    for (const k of Object.keys(table).map(Number))
        if (k > min && n >= k) {
            min = k;
            found = table[k];
        }
    return found;
};
export function levels(unit, cls) {
    if (!cls)
        return unit.level;
    if (cls.kind === "subclass" && !unit.build?.subclasses?.includes(cls.id))
        return 0;
    const id = cls.kind === "subclass" ? cls.of.id : cls.id;
    return unit.build?.classes?.[id] ?? unit.build?.classFloor?.[id] ?? 0;
}
export const sizeIndex = (id) => own(sizes, id)?.step ?? sizes.medium.step;
export const total = (ns) => ns.reduce((n, x) => n + x, 0);
function fixed(n) {
    return typeof n === "number" || n.n === "mod" || n.n === "castMod" || n.n === "blowMod" || n.n === "prof" ||
        (n.n === "min" || n.n === "max" || n.n === "sum") && n.of.every(fixed);
}
/** Только слагаемые исходного броска. Нелинейные выражения по-прежнему
 * вычисляет amount. Одну и ту же грань вводить второй раз не нужно. */
export function rollTerm(f, n, dice, source, sign = 1) {
    if (typeof n === "number")
        return n * sign;
    if (n.n === "times" && n.by === -1)
        return rollTerm(f, n.of, dice, source, -sign);
    if (n.n === "sum")
        return total(n.of.map(v => rollTerm(f, v, dice, source, sign)));
    if (n.n !== "dice")
        return sign * amount(f, n);
    const count = amount(f, n.count), d = amount(f, n.sides);
    if (!Number.isSafeInteger(count) || count > 1000 || !Number.isSafeInteger(d) || d < 1 || d > 10000)
        return reject("Недопустимые кости");
    f.r.observe("dice", n, f.by);
    for (let i = 0; i < count; i++)
        dice.push({ d, source, ...(sign < 0 && { negative: true }) });
    return 0;
}
export function amount(f, n, dice = { purpose: "other" }) {
    const a = (v) => amount(f, v, dice);
    if (typeof n === "number")
        return n;
    const u = numbers(f), r = f.r;
    function roll(n, flat = 0, extra = 0, weapon = false) {
        // MM 55. Меч балора при крите бросает кости урона трижды, а не дважды.
        const blow = f.part?.check;
        const count = a(n.count) * (dice.crit ? blow?.check === "attack" && blow.critDice || 2 : 1) + extra, sides = a(n.sides);
        if (count <= 0 || dice.fixedOnly)
            return flat;
        if (dice.mean)
            return flat + count * (sides + 1) / 2;
        r.observe("dice", n, f.by);
        const key = dice.key ? dice.key + "/" + (dice.index = (dice.index ?? 0) + 1) + "/" + count + "d" + sides : undefined;
        if (dice.max) {
            dice.faces?.push(...Array(count).fill(sides));
            return count * sides + flat;
        }
        const label = dice.title ?? f.entry?.name ?? f.part?.name ?? "Бросок";
        const plan = plainPlan(count, sides, label, flat);
        if (dice.type && dice.type !== "loss")
            plan.groups[0].type = dice.type;
        if (dice.crit)
            plan.crit = true;
        const result = r.toss(dice.who ?? f.by, count, sides, dice.purpose, label, dice.type, key, plan);
        if (result.faces) {
            dice.groups?.push({ sides, count, first: dice.faces?.length ?? 0, weapon, key });
            dice.faces?.push(...result.faces);
        }
        return result.total;
    }
    function weapon(flat = 0) {
        const w = f.blow.weapon;
        return roll({ n: "dice", count: w.dice[0], sides: w.dice[1] }, flat + (w.plus ?? 0) + (w.flat ?? 0), dice.crit ? f.blow?.critDice ?? 0 : 0, true);
    }
    switch (n.n) {
        case "sum": {
            // PHB 196. В плане одна сумма костей с известной прибавкой.
            // В режиме «свой итог» игрок уже включил её, на крите она не удваивается.
            const [first, ...tail] = n.of;
            if (first && typeof first !== "number" && tail.length && tail.every(fixed)) {
                if (first.n === "dice")
                    return roll(first, total(tail.map(a)));
                if (first.n === "of" && first.what === "weaponDie" && f.blow?.weapon)
                    return weapon(total(tail.map(a)));
            }
            // PHB 201. Кости за высокий круг входят в тот же бросок.
            if (first && typeof first !== "number" && first.n === "dice" && typeof first.sides === "number" &&
                tail.length && tail.every(v => fixed(v) || typeof v !== "number" && v.n === "above" &&
                typeof v.add !== "number" && v.add.n === "dice" && v.add.sides === first.sides)) {
                let count = a(first.count), flat = 0;
                for (const v of tail) {
                    if (typeof v !== "number" && v.n === "above" && typeof v.add !== "number" && v.add.n === "dice") {
                        const steps = Math.max(0, Math.floor((f.slot - v.base) / v.per));
                        count += a(v.add.count) * steps;
                        if (steps)
                            r.observe("dice", v.add, f.by);
                    }
                    else
                        flat += a(v);
                }
                return roll({ ...first, count }, flat);
            }
            return total(n.of.map(a));
        }
        case "times": return a(n.of) * a(n.by);
        case "half": return (n.up ? Math.ceil : Math.floor)(a(n.of) / 2);
        case "max": return Math.max(...n.of.map(a));
        case "min": return Math.min(...n.of.map(a));
        case "dice": return roll(n);
        case "level": return levels(u, n.cls);
        case "byLevel": return a(threshold(n.steps, levels(u, n.cls)) ?? 0);
        case "slot": return f.slot;
        case "above": {
            const steps = Math.max(0, Math.floor((f.slot - n.base) / n.per));
            if (!steps)
                return 0;
            if (typeof n.add !== "number" && n.add.n === "dice")
                return a({ ...n.add, count: a(n.add.count) * steps });
            return total(Array.from({ length: steps }, () => a(n.add)));
        }
        case "mod": return modifier(f, n.who ? role(f, n.who) : u.id, n.ability.id);
        case "castMod": return f.casting?.magic?.mod ?? modifier(f, u.id, f.casting?.magic?.ability ?? u.casting ?? "int");
        case "blowMod": return modifier(f, f.blow?.weapon ? f.by : u.id, f.blow?.ability?.id ?? "str");
        case "prof": return numeric(r, stats.prof, u.id, f.signal);
        case "spellDc": return f.live?.dc ?? numeric(r, stats.spellDc, u.id, !f.casting ? f.signal : {
            key: f.cast, at: "cast", actor: f.by, victim: f.target, casting: f.casting,
        });
        case "of": {
            if (n.what === "spentDie")
                return f.die ? a({ n: "dice", count: 1, sides: f.die }) : 0;
            if (n.what === "weaponDie" && f.blow?.weapon)
                return weapon();
            return known(f, n.what, n.who ? role(f, n.who) : u.id);
        }
        case "dealtType": return f.dealtOf ? f.dealtOf[n.type.id] ?? 0 : f.signal?.dealt?.[n.type.id] ?? total(f.signal?.hit?.pieces.filter(p => p.type === n.type.id).map(p => p.amount) ?? []);
        case "dealtThisTurn": return total(r.state.clock.marks.filter(m => m.kind === "damage" && m.turn === r.state.clock.turn &&
            m.by === role(f, n.by) && m.to === role(f, n.to)).map(m => m.n ?? 0));
        case "poolLeft": {
            const row = u.stock[ref(n.pool.sharedWith ?? n.pool)];
            return row ? row.max - row.used : a(n.pool.starts ?? n.pool.max);
        }
        case "named": {
            let sum = a(n.value);
            for (const t of tunes(f, n)) {
                if (t.set !== undefined)
                    sum = a(t.set);
                if (t.add !== undefined)
                    sum += a(t.add);
                if (t.times !== undefined)
                    sum = Math.floor(sum * a(t.times));
            }
            return sum;
        }
        case "gm": return r.ask({ kind: "number", title: f.part?.name ?? "Число", who: "gm", min: 0, max: 1000000 });
        case "countOf": {
            const center = r.actor(role(f, n.of)), radius = a(n.feet);
            return r.actors().filter(x => !x.dead && matches(f, n.who, x.id) && r.map.distance(center.position, x.position) <= radius &&
                testAll({ ...f, target: x.id }, n.if)).length;
        }
        default: return never(n);
    }
}
export const modifier = (f, who, id) => Math.floor((numeric(f.r, stats.score(ability(id) ?? abilities.str), who, f.signal) - 10) / 2);
function known(f, what, id) {
    const r = f.r, u = r.actor(id), e = f.signal;
    const val = (stat) => numeric(r, stat, id, e);
    switch (what) {
        case "prof": return val(stats.prof);
        case "hp": return u.hp;
        case "maxHp": return val(stats.maxHp);
        case "tempHp": return u.temp;
        case "missingHp": return Math.max(0, val(stats.maxHp) - u.hp);
        case "ac": return val(stats.ac);
        case "speed": return val(statSpeed("walk"));
        case "size": return sizeIndex(sizeOf(r, u));
        case "sizeFeet": return f.live?.kind === "zone" ? f.live.area.size : wide(r, u) * 5;
        case "cr": return u.cr ?? u.level;
        case "slotLevel": return e?.casting?.slot ?? e?.slot ?? f.slot;
        case "spellDc": return val(stats.spellDc);
        case "hitDie": return u.hitDie ?? reject("Нет кости хитов");
        case "hitDice": return u.diceLeft;
        case "spentHitDice": return f.hitDice ?? 0;
        case "stacks": return f.live?.stacks ?? 0;
        case "power": return f.power ?? f.live?.power ?? 0;
        case "dealt": return e?.n ?? f.dealt;
        case "totalDealt": return r.tally.get(f.cast) ?? 0;
        case "damageTotal": return f.live?.total ?? 0;
        case "healed": return f.healed;
        case "spent": return f.spent;
        case "spentDie": return f.die ?? 0;
        case "rolled": return f.rolled;
        case "checkTotal": return f.roll?.total ?? e?.check?.total ?? 0;
        case "count": return f.count ?? f.chosen?.length ?? 0;
        case "shieldAc": return u.items.find(i => i.worn && i.armor?.cat === "shield")?.armor?.base ?? 0;
        case "feetMoved": return f.feet ?? u.turn.moved;
        case "overkill": return f.overkill ?? 0;
        case "reach": return val(stats.reach);
        case "damageThisTurn": return total(r.state.clock.marks.filter(m => m.kind === "damage" && m.turn === r.state.clock.turn && m.to === id).map(m => m.n ?? 0));
        case "attackBonus": return e?.check?.bonus ?? f.roll?.bonus ?? val(stats.attack);
        case "weaponDie": return f.blow?.weapon?.dice[1] ?? 1;
        case "weaponDamage": return e?.hit?.pieces[0]?.amount ?? f.dealt;
        case "maxDie": return e?.check ? 20 : f.blow?.weapon?.dice[1] ?? 1;
        case "darkvision": return Math.max(u.senses.darkvision ?? 0, ...mods(r, id, "sense", e).filter(m => m.mod.is === "darkvision").map(m => amount(m.f, m.mod.feet)));
        case "score": return val(stats.score(e?.check?.ability ?? abilities.str));
        case "leastWatchful": {
            const foes = r.actors().filter(v => v.side !== u.side && !v.dead && !v.object && !v.unknown && !v.external);
            return foes.length ? Math.min(...foes.map(v => watchful(r, v.id))) : 0;
        }
        case "passive": return val(stats.passive(skills.perception));
        case "pool": return f.available ?? f.live?.power ?? f.power ?? 0;
        default: return never(what);
    }
}
/** Пассивная Внимательность наблюдателя. У фигуры без числа Мудрости берём обычные десять. */
export function watchful(r, id) {
    if (r.actor(id).scores.wis === undefined)
        return 10;
    const passive = stats.passive(skills.perception), key = "watchful:" + id;
    if (r.guard.has(key))
        return numeric(r, passive, id);
    r.guard.add(key);
    try {
        // Прячущегося и высматривают, и слушают. Острый слух помогает только второму, поэтому берём лучшее чувство.
        return Math.max(...["sight", "hearing"].map(sense => numeric(r, passive, id, { key, at: "check", actor: id, victim: id,
            check: { kind: "ability", by: id, stat: stats.check(skills.perception), sense, ability: abilities.wis, dc: 0, bonus: 0, faces: [],
                die: 0, total: 0, pass: false, crit: false, adv: false, dis: false } })));
    }
    finally {
        r.guard.delete(key);
    }
}
