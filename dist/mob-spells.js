import { entries } from "./skills/index.js";
import { english, references } from "./mob-spell-cards.js";
const known = entries.filter((s) => s.kind === "spell");
const byId = new Map(known.map(s => [s.id, s]));
// Для строки редактора достаточно основной группы костей при выбранном круге.
// Варианты выбора, зоны и дополнительные действия остаются в записи заклинания.
function quote(n, level, by) {
    if (typeof n === "number")
        return { fixed: n };
    switch (n.n) {
        case "castMod": return { fixed: by.mod ?? 0 };
        case "slot": return { fixed: level };
        case "above": return { fixed: 0 };
        case "byLevel": {
            const i = Object.keys(n.steps).map(Number).filter(k => k <= (by.level ?? 1)).sort((a, b) => b - a)[0];
            if (i !== undefined)
                return quote(n.steps[i], level, by);
            break;
        }
        case "dice": {
            const count = quote(n.count, level, by), sides = quote(n.sides, level, by);
            if (count && sides && "fixed" in count && "fixed" in sides)
                return { n: count.fixed, d: sides.fixed };
            break;
        }
        case "sum": {
            let flat = 0, count = 0, sides = 0;
            for (const term of n.of) {
                const value = quote(term, level, by);
                if (!value || "of" in value)
                    return;
                if ("fixed" in value)
                    flat += value.fixed;
                else {
                    if (sides && sides !== value.d)
                        return;
                    count += value.n;
                    sides = value.d;
                    flat += value.plus ?? 0;
                }
            }
            return count ? { n: count, d: sides, ...(flat && { plus: flat }) } : { fixed: flat };
        }
    }
}
function hasModifier(n) {
    return typeof n !== "number" && (n.n === "castMod" || n.n === "sum" && n.of.some(hasModifier));
}
function display(steps, spell, by) {
    const items = [];
    for (const step of steps) {
        if (step.do === "damage" || step.do === "heal") {
            const dice = quote(step.n, spell.level, by);
            if (!dice)
                continue;
            if (step.do === "heal")
                items.push({ kind: step.temp ? "temp" : "heal", dice });
            else if (typeof step.type !== "string" && step.type.kind === "damage")
                items.push({ kind: "damage", parts: [{ dice, type: step.type.id }] });
        }
        if (step.do === "apply" && step.what.kind === "effect" && step.what.with?.length) {
            const e = step.what, end = e.parts?.find(p => p.check?.check === "save" && p.orElse?.some(a => a.do === "end"));
            const check = end?.check, ends = end?.on && !Array.isArray(end.on) && "at" in end.on && end.on.at;
            const ability = check?.check === "save" && "id" in check.ability ? check.ability.id : undefined;
            const until = spell.concentration ? [{ concentration: true }] : [{ manual: true }];
            items.push({ kind: "apply", effect: { key: e.id, name: e.name, art: "spell:" + spell.id, mods: [], until,
                    conditions: e.with.map(c => c.id),
                    ...(ability && { retry: { at: { of: "target", at: ends === "turnStart" ? "turnStart" : "turnEnd" },
                            check: { kind: "save", ability, dc: { fixed: by.dc ?? 0 } } } }) } });
        }
    }
    return items;
}
function targetOf(at) {
    if (at?.a === "either")
        return targetOf(at.of[0]);
    if (at?.a === "creature" || at?.a === "object") {
        const reach = at.range === "touch" ? 5 : typeof at.range === "number" ? at.range : undefined;
        if (reach !== undefined)
            return { kind: "creature", count: typeof at.count === "number" ? at.count : 1,
                reach, who: "any", sight: !!at.sees };
    }
    if (at?.a === "area" && (at.from === "self" || typeof at.from === "number")) {
        const s = at.shape;
        if ((s.s === "sphere" || s.s === "cube" || s.s === "cone" || s.s === "line" || s.s === "cylinder" || s.s === "wall") && typeof s.size === "number")
            return { kind: "area", shape: s.s, size: s.size, from: at.from === "self" ? "self" : "point",
                reach: at.from === "self" ? 0 : at.from, ...(s.s === "line" && typeof s.width === "number" && { width: s.width }),
                ...(s.s === "wall" && typeof s.thick === "number" && { width: s.thick }),
                ...((s.s === "wall" || s.s === "cylinder") && typeof s.height === "number" && { height: s.height }) };
    }
    return { kind: "self" };
}
function minutes(t) {
    if ((t.t === "minutes" || t.t === "hours" || t.t === "days") && typeof t.n === "number")
        return t.n * (t.t === "minutes" ? 1 : t.t === "hours" ? 60 : 1440);
}
// Сл вида «число + круг чужого заклинания» сохраняется формулой.
// Её нельзя заменять обычной Сл заклинателя при пересчёте рецепта.
function spellLevelCheck(steps) {
    for (const d of steps) {
        if (d.do === "when") {
            const c = spellLevelCheck(d.then) ?? spellLevelCheck(d.otherwise ?? []);
            if (c)
                return c;
        }
        const c = d.do === "try" || d.do === "end" ? d.check : undefined;
        if (c?.check !== "ability" || c.of !== "casting" || typeof c.dc === "number" || c.dc.n !== "sum")
            continue;
        const [base, level] = c.dc.of;
        if (c.dc.of.length === 2 && typeof base === "number" && level && typeof level !== "number" &&
            level.n === "of" && level.what === "slotLevel")
            return { kind: "ability", ability: "casting", dc: { base, plus: "spellLevel" }, auto: "slotAtLeastTarget" };
    }
}
function card(s, by = {}) {
    const p = s.parts[0], roll = p?.check;
    const check = roll?.check === "attack" ?
        { kind: "attack", mode: roll.mode, bonus: { fixed: by.attack ?? 0 } } :
        roll?.check === "save" && "id" in roll.ability ?
            { kind: "save", ability: roll.ability.id, dc: { fixed: by.dc ?? 0 }, ...(roll.half && { half: true }) } : spellLevelCheck(p?.do ?? []);
    const action = s.cast.kind === "long" ? minutes(s.cast.lasts) : s.cast.id;
    const effects = display(p?.do ?? [], s, by);
    const side = check?.kind === "attack" ? "hit" : check?.kind === "save" ? "fail" : "always";
    const target = targetOf(p?.at);
    const kind = target.kind === "area" ? "area" : effects.some(e => e.kind === "damage") ? "damage" :
        effects.some(e => e.kind === "heal") ? "heal" : s.use === "card" ? "downtime" : "effect";
    const cost = [];
    if (typeof action === "string")
        cost.push({ economy: action === "react" ? "reaction" : action === "bonus" ? "bonus" : "action" });
    if (s.level)
        cost.push({ slot: s.level });
    return { id: s.id, name: s.name, source: { book: s.source?.book.name ?? "Мастер", page: s.source?.page },
        spell: { level: s.level, school: s.school.id, en: english(s.id), kind, ...(s.ritual && { ritual: true }),
            components: s.components.map(c => ({ v: "В", s: "С", m: "М" })[c]).join("") },
        when: typeof action === "number" ? { kind: "minutes", value: action } :
            action === "react" ? { kind: "event", trigger: "ready", ask: true } : { kind: "turn" },
        cost, target, ...(check && { check }), outcome: effects.length ? { [side]: effects } : {}, tags: ["magical"],
        ...(s.use === "card" && { card: true }) };
}
const other = references.map(([id, name, en, level, school, components, book, page, time, ritual]) => {
    const cost = typeof time === "string" ? [{ economy: time }] : [];
    cost.push({ slot: level });
    return { id, name, source: { book, page }, spell: { en, level, school, components, ...(ritual ? { ritual: true } : {}) },
        when: typeof time === "number" ? { kind: "minutes", value: time } : { kind: "turn" }, target: { kind: "self" },
        manual: { reason: "Мастер" }, cost, outcome: {} };
});
export const spells = Object.fromEntries([...known.map(s => card(s)), ...other].map(s => [s.id, s]));
export const spellAct = (id) => Object.hasOwn(spells, id) ? spells[id] : undefined;
export function spellModifier(id, kind) {
    const steps = byId.get(id)?.parts[0]?.do ?? [];
    return steps.some(s => s.do === kind && hasModifier(s.n));
}
export function creatureSpell(act, by, limit) {
    const s = byId.get(act.id), e = s ? card(s, by) : act;
    const cost = e.cost.filter(c => !limit || !("slot" in c));
    if (typeof limit === "object")
        cost.push(limit);
    return { ...e, cost };
}
