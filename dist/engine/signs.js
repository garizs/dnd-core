import { formatDice } from "../notation.js";
import { action, auto, bonus, conditions, reaction, sizes, stats } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { check } from "./checks.js";
import { testAll } from "./conditions.js";
import { numbers, role, selected, unitSource, frame } from "./frame.js";
import { amount, levels, threshold } from "./numbers.js";
import { isTime } from "./price.js";
import { Invalid, Pause, Run } from "./runtime.js";
import { sources, tunes } from "./sources.js";
import { triggers } from "./events.js";
import { numeric, Unknown } from "./value.js";
/** Собирает число с костями, ничего не бросая. false — заранее его не назвать. */
function pile(f, n, into, sign = 1) {
    const add = (count, sides) => {
        if (count)
            into.dice.set(sides, (into.dice.get(sides) ?? 0) + count * sign);
        return true;
    };
    if (typeof n === "number") {
        into.flat += n * sign;
        return true;
    }
    switch (n.n) {
        case "sum": return n.of.every(x => pile(f, x, into, sign));
        case "times": return n.by === -1 ? pile(f, n.of, into, -sign) : still(f, n, into, sign);
        case "dice": return add(amount(f, n.count), amount(f, n.sides));
        case "byLevel": return pile(f, threshold(n.steps, levels(numbers(f), n.cls)) ?? 0, into, sign);
        case "above": {
            const steps = Math.max(0, Math.floor((f.slot - n.base) / n.per));
            for (let i = 0; i < steps; i++)
                if (!pile(f, n.add, into, sign))
                    return false;
            return true;
        }
        case "named": {
            const all = tunes(f, n);
            if (all.some(t => t.times !== undefined))
                return still(f, n, into, sign);
            return pile(f, all.findLast(t => t.set !== undefined)?.set ?? n.value, into, sign) &&
                all.every(t => t.add === undefined || pile(f, t.add, into, sign));
        }
        case "of": {
            const w = f.blow?.weapon;
            if (n.what === "weaponDie" && w) {
                into.flat += ((w.plus ?? 0) + (w.flat ?? 0)) * sign;
                return add(...w.dice);
            }
            if (n.what === "spentDie")
                return !!f.die && add(1, f.die);
            return still(f, n, into, sign);
        }
        default: return still(f, n, into, sign);
    }
}
const rolls = (n) => typeof n !== "number" && (n.n === "dice" || n.n === "gm" || n.n === "of" && later.has(n.what) ||
    Object.values(n).some(v => Array.isArray(v) ? v.some(x => rolls(x)) : !!v && typeof v === "object" && "n" in v && rolls(v)));
/** Эти числа появятся только по ходу исполнения. */
const later = new Set(["dealt", "totalDealt", "damageTotal", "healed", "rolled", "spent", "power", "weaponDamage", "count"]);
function still(f, n, into, sign) {
    if (rolls(n))
        return false;
    into.flat += amount(f, n) * sign;
    return true;
}
/** «2к6 + 3». Нет ответа, если число зависит от того, чего ещё не случилось. */
function formula(f, n, plus = 0) {
    return safe(() => {
        const into = { dice: new Map(), flat: plus };
        return pile(f, n, into) ? formatDice({ dice: [...into.dice].map(([d, n]) => ({ n, d })), flat: into.flat }) : undefined;
    });
}
function safe(read) {
    try {
        return read();
    }
    catch (e) {
        if (e instanceof Invalid || e instanceof Pause || e instanceof Unknown)
            return;
        throw e;
    }
}
const signed = (text) => /^[−-]/.test(text) ? text.replace("-", "−") : "+" + text;
const stateId = (e) => Object.entries(conditions).find(([, c]) => c === e)?.[0];
const word = (say) => ({ kind: "word", say });
const say = (sign, text) => ({ ...sign, say: text });
const shortNames = { str: "СИЛ", dex: "ЛОВ", con: "ТЕЛ", int: "ИНТ", wis: "МДР", cha: "ХАР" };
/** Слово рядом с к20. Удар слова не требует: так его рисует и сама атака. */
function rollName(f, what) {
    const chosen = what.of?.kind === "choice" ? safe(() => selected(f, what.of)) : what.of;
    const of = chosen && (shortNames[chosen.id] ?? chosen.name);
    switch (what.id) {
        case "attack": return "";
        case "incoming": return f.target === f.by ? "по себе" : "по нему";
        case "save": return of ? "спас " + of : "один спасбросок";
        case "check": return of ?? "одна проверка";
        case "saves": return "спасброски";
        case "checks": return "проверки";
        case "initiative": return "инициатива";
        case "concentration": return "концентрация";
        case "death": return "спас от смерти";
        case "spell-attack": return "магией";
    }
}
function statName(f, what) {
    const of = what.of?.kind === "choice" ? safe(() => selected(f, what.of)) : what.of;
    return what.name + (of ? " " + of.name : "");
}
const deeds = {
    bonus: "без бонусного действия", speak: "молчит", cast: "без заклинаний", verbal: "без слов", somatic: "без жестов", stand: "не встать",
    teleport: "не телепортируется", heal: "не лечится", opportunity: "без удара вслед", attack: "не бьёт", conceal: "не спрятаться",
    leave: "не выйти", enter: "не войти", concentrate: "без концентрации", invisible: "не станет невидимым", approach: "не подойти",
    useItems: "без предметов", see: "не видит", hear: "не слышит", senses: "без чувств", rest: "без отдыха", crit: "без крита по нему",
    breathe: "не дышит", changeForm: "облик не сменить",
};
const orders = { attackSource: "бьёт только его", flee: "бежит прочь", approach: "идёт к нему", stay: "стоит на месте", obey: "выполняет приказ", attackNearest: "бьёт ближайшего" };
const rulers = { gm: "ходит ГМ", player: "ходит наложивший", rule: "ходит не сам", random: "ходит наугад" };
const turns = { action: "действие", bonus: "бонусное действие", move: "движение" };
const immunities = { disease: "болезни", magicSleep: "магический сон", crit: "крит", surprise: "внезапность", moveByForce: "сдвиг",
    readMind: "чтение мыслей", exhaustion: "истощение", maxHpLoss: "потеря максимума хитов", sleep: "сон", possession: "вселение", divination: "прорицание" };
const ignored = { difficult: "труднопроходимое нипочём", opportunity: "уходит без удара вслед",
    cover: "укрытие не мешает", longRange: "дальность не мешает", closeRanged: "стреляет вплотную", resist: "сквозь сопротивление", creatures: "проходит сквозь существ", walls: "проходит сквозь стены", halfCover: "укрытие ½ не мешает" };
const names = (types) => types.map(t => t.name).join(", ");
function change(f, by, n) {
    const text = formula(f, n);
    if (text === undefined)
        return;
    if (by === "add")
        return text === "0" ? undefined : signed(text);
    if (by === "times")
        return text === "0.5" ? "½" : "×" + text;
    return by === "set" ? (text === "0" ? "0" : "= " + text) : by === "min" ? "≥ " + text : "≤ " + text;
}
/** Одно влияние. Число считает та же запись, что и бросок. Чему нет знака, тому два-три слова. */
function influence(f, m) {
    // Запрет с оговоркой показываем, только пока оговорка верна. Прибавку и помеху видно всегда: повод стоит в самой записи.
    if (m.if?.length && !["num", "adv", "guard", "weapon"].includes(m.m) && !safe(() => testAll(f, m.if)))
        return [];
    switch (m.m) {
        case "num": {
            const add = change(f, m.by, m.n);
            if (!add)
                return [];
            const text = statName(f, m.what) + " " + add, w = rollName(f, m.what);
            if (w !== undefined)
                return [{ kind: "roll", add, say: text, ...(w && { word: w }) }];
            switch (m.what.id) {
                case "damage": return [{ kind: "damage", add, say: text }];
                case "ac": return [{ kind: "armor", add, say: text }];
                case "hp": return [];
                case "size": {
                    if (f.live?.cramped)
                        return [word("не хватило места, размер прежний")];
                    const n = safe(() => amount(f, m.n)) ?? 0, to = Object.values(sizes).find(s => s.step === n);
                    return [word(m.by === "add" ? n < 0 ? "на размер меньше" : "на размер больше" : "размер: " + (to?.name.toLowerCase() ?? text))];
                }
                case "max-hp": return [{ kind: "hits", add, say: text }];
                default: return [word(text)];
            }
        }
        case "adv": {
            const w = rollName(f, m.what), text = (m.mode === "advantage" ? "Преимущество: " : "Помеха: ") + statName(f, m.what);
            return [{ kind: "roll", mode: m.mode, say: text, ...(w === "" ? {} : { word: w ?? m.what.name }) }];
        }
        case "autoFail":
        case "autoSucceed":
            return [word((rollName(f, m.what) || m.what.name) + (m.m === "autoFail" ? ": провал" : ": успех"))];
        case "guard": {
            const list = m.to === "all" ? [] : "kind" in m.to ? [safe(() => selected(f, m.to))].flatMap(t => t ? [t] : []) : m.to;
            const how = { resist: "Сопротивление", immune: "Не действует", weak: "Уязвимость" }[m.how];
            return [{ kind: "ward", how: m.how, types: list.map(t => t.id), say: how + ": " + (names(list) || "урон"), ...(list.length ? {} : { word: "урон" }) }];
        }
        case "immune": {
            if (typeof m.to === "string")
                return immunities[m.to] ? [word("не действует: " + immunities[m.to])] : [];
            return m.to.map((e) => { const id = stateId(e); return id ? { kind: "state", id, off: true, say: "Не действует: " + e.name } : word("не действует: " + e.name); });
        }
        case "has": {
            const id = stateId(m.what);
            return id ? [{ kind: "state", id, say: m.what.name }] : [word(m.what.name)];
        }
        case "soak": {
            const n = formula(f, m.n);
            return n ? [word("−" + n + " урона")] : [];
        }
        case "evade": return [word("спасся — без урона")];
        case "attacksHalf": return [word("удары ½")];
        case "share": return [word("урон и хозяину")];
        case "healMax": return [word("макс. лечение")];
        case "speed": {
            const add = m.n === "walk" ? "= шаг" : change(f, m.by, m.n);
            return add ? [{ kind: "move", way: m.way === "all" || m.way === "hover" ? "walk" : m.way, add, say: "Скорость " + add }] : [];
        }
        case "acBase": {
            const n = formula(f, m.n);
            return n ? [{ kind: "armor", add: "= " + n, say: "КД " + n }] : [];
        }
        case "attacks": {
            const n = formula(f, m.n);
            return n ? [word("ударов: " + n)] : [];
        }
        case "extraReaction": return [{ kind: "turn", of: "reaction", say: "Лишняя реакция" }];
        case "control": return [word(rulers[m.by])];
        case "must": return [word(orders[m.do])];
        case "oneOf": return [word("одно: " + m.what.map(w => turns[w]).join(" или "))];
        case "only": return [word("только " + names(m.acts))];
        case "ban": return m.what.flatMap((d) => {
            if (d === "action" || d === "reaction")
                return [{ kind: "turn", of: d, off: true, say: d === "action" ? "Без действий" : "Без реакций" }];
            if (d === "move")
                return [{ kind: "move", way: "walk", add: "0", say: "Не двигается" }];
            return deeds[d] ? [word(deeds[d])] : [];
        });
        case "weapon": {
            const dmg = m.damage !== undefined && change(f, "add", m.damage), hit = m.attack !== undefined && change(f, "add", m.attack), die = m.die !== undefined && formula(f, m.die);
            return [...(hit ? [{ kind: "roll", add: hit, say: "Удар " + hit }] : []), ...(dmg ? [{ kind: "damage", add: dmg, say: "Урон оружия " + dmg }] : []),
                ...(die ? [{ kind: "damage", add: die.replace(/^1(?=к)/, ""), ...(m.type && { type: m.type.id }), say: "Кость оружия " + die }] : []),
                ...(m.critFrom ? [word("крит с " + m.critFrom)] : [])];
        }
        case "light": {
            const a = formula(f, m.bright), b = formula(f, m.dim);
            return a && b ? [{ kind: "light", add: a + "/" + b, say: "Свет " + a + "/" + b + " фт" }] : [];
        }
        case "sense": {
            const n = m.feet === Infinity ? "" : formula(f, m.feet), what = { darkvision: "тёмное зрение", blindsight: "слепое зрение", truesight: "истинное зрение", tremorsense: "чувство вибрации", seeInvisible: "видит невидимое" };
            return n !== undefined && what[m.is] ? [{ kind: "sight", add: n, word: what[m.is], say: what[m.is] + (n && " " + n + " фт") }] : [];
        }
        case "unseen": return [word("не виден")];
        case "revealed": return [word("не спрятаться")];
        case "silence": return [word("тишина")];
        case "totalCover": return [word("полное укрытие")];
        case "difficult": return [word("труднопроходимо")];
        case "obscured": return [word(m.how === "heavy" ? "ничего не видно" : "плохо видно")];
        case "dark": return [word("тьма")];
        case "away": return [word("не здесь")];
        case "ghost": return [word("бесплотен")];
        case "waterWalk": return [word("ходит по воде")];
        case "breathing": return m.medium === "both" || m.medium === "water" ? [word("дышит под водой")] : [];
        case "jump": {
            const n = change(f, m.by, m.n);
            return n ? [word("прыжок " + n)] : [];
        }
        case "ignore": return ignored[m.what] ? [word(ignored[m.what])] : [];
        case "aura": {
            const n = formula(f, m.feet);
            return m.mods.flatMap(x => influence(f, x)).map(s => say(s, "В " + (n ?? "?") + " фт: " + s.say));
        }
        default: return [];
    }
}
const moments = { turnStart: "в начале хода", turnEnd: "в конце хода", hit: "за удар", struck: "за удар", damageRolled: "за удар",
    entered: "при входе", hurt: "после урона", moved: "за шаги", ended: "в конце", attackRolled: "ударившему" };
const stopped = { attack: "мимо", spell: "сорвать заклинание", damage: "без урона", move: "остановить", act: "сорвать действие", effect: "не действует", fall: "без падения" };
const first = (p) => Array.isArray(p.on) ? p.on[0] : p.on;
/** Что приносит эффект, пока висит: влияния и урон по поводу. */
function carries(f, e, seen = new Set()) {
    if (seen.has(e))
        return [];
    seen.add(e);
    const id = stateId(e);
    if (id)
        return [{ kind: "state", id, say: e.name }];
    const own = e.mods.flatMap(m => influence(f, m));
    const ticks = e.parts.flatMap((p) => {
        const at = first(p), when = at && moments[at.at];
        const way = at ? "" : isTime(p.how, bonus) ? "бонусным: " : isTime(p.how, reaction) ? "реакцией: " : isTime(p.how, action) ? "действием: " : "";
        if (way && !(p.do ?? []).every(d => d.do === "end"))
            return [word(way + p.name)];
        if (!when)
            return [];
        const inner = { ...f, part: p };
        return (p.do ?? []).flatMap((d) => {
            const n = d.do === "damage" ? d.n : d.do === "harm" ? d.add : undefined;
            if (n !== undefined && (d.do === "damage" || d.do === "harm")) {
                const add = formula(inner, n), type = typeof d.type === "object" ? d.type.kind === "choice" ? safe(() => selected(f, d.type))?.id : d.type.id : undefined;
                return add && add !== "0" ? [{ kind: "damage", add, word: when, ...(type && { type: type }), say: "Урон " + add + " " + when }] : [];
            }
            if (d.do === "heal") {
                const add = formula(inner, d.n);
                return add && add !== "0" ? [{ kind: d.temp ? "temp" : "hits", add, word: when, say: (d.temp ? "Временные хиты " : "Лечение ") + add + " " + when }] : [];
            }
            return d.do === "roll" ? bent(inner, d) : [];
        });
    });
    return [...own, ...ticks, ...[...e.with, ...e.also ?? []].flatMap(x => carries(f, x, seen))];
}
function bent(f, d) {
    if (d.reroll)
        return [word("переброс")];
    if (d.setTotal !== undefined || d.setDie !== undefined) {
        const n = formula(f, (d.setDie ?? d.setTotal));
        return n ? [word((d.setDie !== undefined ? "на к20 " : "итог ") + n)] : [];
    }
    if (d.mode === "advantage" || d.mode === "disadvantage")
        return [{ kind: "roll", mode: d.mode, say: d.mode === "advantage" ? "Преимущество" : "Помеха" }];
    const n = d.dice ?? d.add, less = d.sub, add = n !== undefined ? change(f, "add", n) : undefined, sub = less !== undefined ? formula(f, less) : undefined;
    return [...(add ? [{ kind: "roll", add, say: "К броску " + add }] : []), ...(sub ? [{ kind: "roll", add: "−" + sub, say: "К броску −" + sub }] : [])];
}
const unique = (list) => [...new Map(list.map(s => [s.kind + "/" + s.say, s])).values()];
/** Знаки действующего наложения для хозяина и мастера. */
export function signsOf(r, a) {
    if (!r.has(a.source) || !r.has(a.bearer))
        return [];
    const e = a.kind === "effect" ? r.book.of("effect", a.ref) : a.kind === "zone" ? r.book.of("zone", a.ref) : undefined;
    if (!e)
        return [];
    const f = frame(r, unitSource(r, r.actor(a.bearer), e, a, a.bearer), undefined, 0);
    return safe(() => unique(e.kind === "effect" ? carries(f, e) : e.mods.flatMap(m => influence(f, m)))) ?? [];
}
function rollFact(f, spec) {
    if (spec.check === "save") {
        const list = Array.isArray(spec.ability) ? spec.ability : [spec.ability], dc = safe(() => rolls(spec.dc) ? undefined : amount(f, spec.dc));
        return dc === undefined ? [] : [{ kind: "save", ability: list.map(a => a.id)[0], dc }];
    }
    // Оружие для такого удара выбирают уже после карточки.
    if (spec.check !== "attack" || spec.with === "weapon" && spec.total === undefined && !f.blow?.weapon)
        return [];
    const c = safe(() => check(f, spec));
    if (!c)
        return [];
    const dice = new Map();
    for (const d of c.dice ?? [])
        dice.set(d.d, (dice.get(d.d) ?? 0) + (d.negative ? -1 : 1));
    // «Благословение» и «Порча» вместе не дают ни одной кости.
    for (const [d, n] of dice)
        if (!n)
            dice.delete(d);
    return [{ kind: "attack", bonus: c.bonus, ...(dice.size && { dice: formatDice({ dice: [...dice].map(([d, n]) => ({ n, d })), flat: 0 }) }) }];
}
/** Числа единственного умения, которым отвечают или бьют ещё раз. */
function named(f, what) {
    const [one, ...rest] = [what].flat();
    if (!one || rest.length || !("kind" in one) || one.kind !== "skill")
        return;
    return safe(() => {
        const src = sources(f.r, f.r.actor(f.by), undefined, true).find(s => s.entry && ref(s.entry) === ref(one));
        const i = src?.parts.findIndex(p => p.check || p.do?.some(d => d.do === "damage")) ?? -1;
        if (!src || i < 0)
            return;
        const list = gives(frame(f.r, src, src.parts[i], i));
        return list.length ? list : undefined;
    });
}
/** Что даёт карточка до выбора цели. Здесь нет ничего о противнике: только свои числа и имена механик. */
export function gives(issued) {
    const f = { ...issued }, p = f.part;
    if (!p)
        return [];
    const out = p.check ? rollFact(f, p.check) : [], sums = [], signs = [];
    const w = f.blow?.weapon;
    /** Место бьёт теми же числами, что и само действие: «Божественное оружие» сказало бы один урон дважды. Свои числа идут первыми. */
    const places = [];
    function walk(steps, at, deep = false) {
        for (const d of steps ?? [])
            switch (d.do) {
                case "damage": {
                    if (d.type === "loss" || d.to && !deep && ref(d.to) !== "role:target")
                        break;
                    if (d.type === "blow" && !w)
                        break;
                    const blow = d.type === "blow", type = blow ? w?.damage : typeof d.type === "object" ? d.type.kind === "choice" ? safe(() => selected(at, d.type))?.id : d.type.id : undefined;
                    const bonus = blow && !sums.length ? safe(() => numeric(at.r, stats.damage, at.by, { key: "", at: "damageRolled", victim: at.target, actor: at.by, blow: at.blow })) ?? 0 : 0;
                    const text = formula(at, d.n, bonus);
                    if (text && text !== "0")
                        sums.push({ formula: text, kind: "damage", ...(type && { type }) });
                    break;
                }
                case "end":
                    if (Array.isArray(d.what))
                        for (const e of d.what) {
                            const id = typeof e === "object" && e.kind === "effect" && stateId(e);
                            if (id)
                                signs.push({ kind: "state", id, off: true, say: "Снимает: " + e.name });
                        }
                    break;
                case "move": {
                    const feet = d.how === "push" || d.how === "pull" ? typeof d.feet === "object" || typeof d.feet === "number" ? formula(at, d.feet) : undefined : undefined;
                    if (feet)
                        signs.push(word((d.how === "push" ? "отталкивает на " : "тянет на ") + feet + " фт"));
                    break;
                }
                case "heal": {
                    if (d.stabilize) {
                        signs.push(word("стабилен"));
                        break;
                    }
                    const text = d.max ? undefined : formula(at, d.n);
                    if (text && text !== "0")
                        sums.push({ formula: text, kind: d.temp ? "temp" : "heal" });
                    break;
                }
                case "again": {
                    const list = [d.what].flat().flatMap(x => "name" in x ? [x.name] : []), n = d.count === undefined ? "1" : formula(at, d.count);
                    // Одно названное умение говорит своими числами: «Атака хвостом» это +14 и 2к8+8.
                    const same = deep || n !== "1" || out.length ? undefined : named(at, d.what);
                    if (same) {
                        out.push(...same);
                        break;
                    }
                    if (list.length && n && !list.includes(f.entry && "name" in f.entry ? f.entry.name : ""))
                        signs.push(word((n === "1" ? "" : n + "× ") + list.join(" или ")));
                    break;
                }
                case "apply":
                    if (d.what.kind === "effect")
                        signs.push(...carries(d.to ? { ...at, target: safe(() => role(at, d.to)) ?? at.target } : at, d.what));
                    break;
                case "roll":
                    signs.push(...bent(at, d));
                    break;
                case "harm": {
                    const add = d.add !== undefined && formula(at, d.add), more = d.healMore !== undefined && formula(at, d.healMore), less = d.less !== undefined && formula(at, d.less);
                    const type = typeof d.type === "object" ? d.type.kind === "choice" ? safe(() => selected(at, d.type))?.id : d.type.id : undefined;
                    if (add && add !== "0")
                        sums.push({ formula: add, kind: "damage", additive: true, ...(type && { type }) });
                    if (more && more !== "0")
                        sums.push({ formula: more, kind: "heal", additive: true });
                    signs.push(...[less && "−" + less + " урона", d.none && "без урона", d.half && "урон ½", d.resist && "урон ½", d.twice && "урон ×2", d.most && "наибольший урон", d.reroll && "переброс урона"]
                        .flatMap(text => text ? [word(text)] : []));
                    break;
                }
                case "stop":
                    signs.push(word(stopped[d.what]));
                    break;
                case "place": {
                    for (const m of d.what.mods)
                        signs.push(...influence(at, m));
                    places.push(() => {
                        for (const part of d.what.parts) {
                            if (part.check && !out.length)
                                out.push(...rollFact({ ...at, part }, part.check));
                            if (!sums.length)
                                walk(part.do, { ...at, part }, true);
                        }
                    });
                    break;
                }
                case "each":
                    walk(d.then, at, deep);
                    break;
                case "when":
                    walk(safe(() => testAll(at, d.if)) ? d.then : d.otherwise, at, deep);
                    break;
                case "try":
                    if (!out.length)
                        out.push(...rollFact(at, d.check));
                    walk(d.then, at, deep);
                    break;
                default: break;
            }
    }
    walk(p.do, f);
    for (const say of places)
        say();
    for (const x of w && p.check?.check === "attack" ? w.extra ?? [] : [])
        sums.push({ formula: formatDice({ dice: x.dice[0] ? [{ n: x.dice[0], d: x.dice[1] }] : [], flat: x.flat ?? 0 }), kind: "damage", type: x.type, additive: true });
    if (sums.length)
        out.push({ kind: "effects", parts: sums });
    out.push(...unique(signs).map((sign) => ({ kind: "sign", sign })));
    return out;
}
/** Что прибавят к урону этого удара уже действующие умения и наложения: ярость, «Метка охотника», «Скрытая атака».
 * Цель названа, условия проверяет та же запись, что и при броске. О закрытом для зрителя прибавка молчит. */
export function strikeExtras(issued) {
    const f = { ...issued }, { r } = f, spec = f.part?.check;
    if (spec?.check !== "attack" || !r.has(f.target))
        return [];
    const out = [];
    safe(() => {
        const type = f.blow?.weapon?.damage ?? "bludgeoning", roll = check(f, spec);
        const e = { key: "", at: "damageRolled", actor: f.by, victim: f.target, check: roll, casting: f.casting, n: 1,
            hit: { pieces: [{ amount: 1, type, magical: false, faces: [] }], scale: 1, less: 0 }, ...(f.blow && { blow: f.blow }) };
        for (const id of new Set([f.by, f.target]))
            for (const src of sources(r, r.actor(id), e, true))
                for (const [i, p] of src.parts.entries()) {
                    if (!isTime(p.how, auto) || !p.on || !(p.do ?? []).some(d => d.do === "harm" && d.add !== undefined))
                        continue;
                    safe(() => {
                        const at = frame(r, src, p, i, e);
                        if (!r.probe(() => [p.on].flat().some(h => triggers(at, h, e)) && testAll(at, p.needs)))
                            return;
                        for (const d of p.do)
                            if (d.do === "harm" && d.add !== undefined) {
                                const add = formula(at, d.add), own = typeof d.type === "object" ? d.type.kind === "choice" ? selected(at, d.type)?.id : d.type.id : undefined;
                                if (add && add !== "0")
                                    out.push({ formula: add, kind: "damage", additive: true, type: own ?? type });
                            }
                    });
                }
    });
    return out;
}
/** То же одними знаками: рядом с ответом на вопрос. Мир не меняется и кости не падают. */
export function answerSigns(f) {
    return gives({ ...f, r: new Run(f.r, {}, true) }).flatMap((g) => {
        if (g.kind === "sign")
            return [g.sign];
        if (g.kind !== "effects")
            return [];
        return g.parts.map((p) => p.kind === "damage" ? { kind: "damage", add: (p.additive ? "+" : "") + p.formula, ...(p.type && { type: p.type }), say: "Урон " + p.formula } :
            { kind: p.kind === "temp" ? "temp" : "hits", add: "+" + p.formula, say: (p.kind === "temp" ? "Временные хиты " : "Лечение ") + p.formula });
    });
}
/** Чем рисовать вариант выбора внутри умения: тем, что он делает с целью. «Сбить с ног», «Оттолкнуть» и «Лишить реакций» различимы без слов. */
export function branchLook(f, steps) {
    const signs = f.part ? answerSigns({ ...f, part: { name: f.part.name, how: f.part.how, do: steps } }) : [];
    const shoves = (list) => list.some(d => d.do === "move" ? d.how === "push" || d.how === "pull" : d.do === "try" && shoves(d.then ?? []));
    const drawn = signs.flatMap(s => s.kind === "state" && !s.off ? ["condition:" + s.id] : s.kind === "damage" && s.type ? ["damage:" + s.type] :
        s.kind === "turn" && s.off ? ["feature:base:opportunity-attack"] : s.kind === "hits" || s.kind === "temp" ? ["feature:base:first-aid"] : []);
    const art = shoves(steps) ? "feature:base:shove" : drawn[0];
    return { ...(signs.length && { signs }), ...(art && { art }) };
}
