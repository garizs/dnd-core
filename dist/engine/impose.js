// Исправление мастера: берём из записи только сами наложения. Броска, цены и первого урона нет.
import { endThis, me } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
export function bindings(steps, matches) {
    const out = [];
    for (const step of steps) {
        if (step.do === "apply" && step.what.kind === "effect")
            out.push(step);
        else if (step.do === "when") {
            const on = matches?.(step.if);
            if (on !== false)
                out.push(...bindings(step.then, matches));
            if (on !== true && step.otherwise)
                out.push(...bindings(step.otherwise, matches));
        }
        else if (step.do === "each" || step.do === "try")
            out.push(...bindings(step.then, matches));
    }
    return out;
}
function repeated(what) {
    for (const part of what.parts) {
        const check = part.check;
        if (check?.check !== "save" || !("kind" in check.ability) || !part.on || !part.orElse?.includes(endThis))
            continue;
        const events = Array.isArray(part.on) ? part.on : [part.on];
        const edge = events.find(e => e.at === "turnEnd" || e.at === "turnStart");
        return { ability: check.ability.id, edge: edge?.at === "turnEnd" ? "end" : edge ? "start" : undefined,
            hurt: events.some(e => e.at === "hurt") };
    }
}
function bySlot(node, seen = new Set()) {
    if (!node || typeof node !== "object" || seen.has(node) || "kind" in node)
        return false;
    seen.add(node);
    return ("n" in node && node.n === "above") || ("t" in node && node.t === "bySlot") || Object.values(node).some(child => bySlot(child, seen));
}
const fromCaster = (lasts) => lasts?.t === "turn" ? lasts.of.id !== "target"
    : lasts?.t === "concentration" ? fromCaster(lasts.upTo) : lasts?.t === "either" && lasts.of.some(fromCaster);
const cache = new WeakMap();
export function impositions(spell) {
    const found = cache.get(spell);
    if (found)
        return found;
    const out = [];
    for (const part of spell.parts) {
        const steps = bindings([...part.do ?? [], ...part.anyway ?? []]);
        const main = steps.find(d => !same(d.to, me)) ?? steps[0];
        if (!main)
            continue;
        const options = [...spell.choose ?? [], ...part.choose ?? []];
        if (options.length > 1 || options.some(c => !c.from.length || c.count))
            continue;
        const needsSlot = steps.some(d => bySlot(d.what.mods) || bySlot(d.power));
        out.push({ spell, part, steps, main, select: options[0], retry: repeated(main.what),
            needsSlot, slot: needsSlot || steps.some(d => bySlot(d.lasts)), sourceTurn: steps.some(d => fromCaster(d.lasts)) });
    }
    cache.set(spell, out);
    return out;
}
/** У старой кампании ключ выбора мог быть родом варианта (например, характеристика). */
export function impose(spell, choices, slot) {
    const all = impositions(spell);
    const selected = choices[ref(spell)]?.[0];
    const spec = selected ? all.find(x => x.main.what.id === selected) : all.length === 1 ? all[0] : undefined;
    if (!spec || spec.needsSlot && slot === undefined || slot !== undefined &&
        (!Number.isInteger(slot) || slot < spell.level || slot > 9 || !spell.level && slot !== 0))
        return;
    const picks = {};
    const keys = Object.keys(choices).filter(key => key !== ref(spell));
    const c = spec.select;
    if (c) {
        const key = keys[0];
        if (!key || keys.length !== 1)
            return;
        const ids = choices[key];
        if (ids?.length !== 1)
            return;
        const choice = c.from.find(x => x.id === ids[0] || ref(x) === ids[0]);
        if (!choice || key !== c.id && key !== ref(c) && key !== choice.kind)
            return;
        picks[ref(c)] = [ref(choice)];
    }
    else if (keys.length)
        return;
    return { spec, picks };
}
