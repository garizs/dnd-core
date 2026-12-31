import { never, own } from "./world.js";
const groups = {
    hp: ["hp", "temp", "dead", "stable", "success", "failed", "diedAt"],
    stock: ["stock", "pact", "slots", "slotMax", "createdSlots", "diceLeft", "focus"],
    position: ["position", "plane", "hiddenFrom"],
    turn: ["turn", "orders", "lastSpells"],
    items: ["items"],
};
// Снимок содержит только данные JSON. Не создаём промежуточный текст на
// каждом вопросе. Отсутствующие поля и пропуски массива трактуются, как при
// сохранении. Номер актёра «__proto__» тоже является обычным ключом.
function copyData(value) {
    if (value === null || typeof value !== "object") {
        if (typeof value === "number")
            return Number.isFinite(value) ? value || 0 : null;
        if (typeof value === "function" || typeof value === "symbol")
            return null;
        return value;
    }
    if (Array.isArray(value)) {
        const result = new Array(value.length);
        for (let i = 0; i < value.length; ++i)
            result[i] = copyData(value[i] ?? null);
        return result;
    }
    const data = value, result = {};
    for (const k of Object.keys(data)) {
        const v = data[k];
        if (v === undefined || typeof v === "function" || typeof v === "symbol")
            continue;
        if (k === "__proto__")
            Object.defineProperty(result, k, { value: copyData(v), enumerable: true, writable: true, configurable: true });
        else
            result[k] = copyData(v);
    }
    return result;
}
export const clone = (v) => copyData(v);
const equal = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const groupFor = new Map(Object.entries(groups).flatMap(([group, keys]) => keys.map(k => [k, group])));
/** Сравниваем только два снимка. События, открытые вопросы и промежуточные результаты в журнал отмены не попадают. */
export function changes(before, after) {
    const out = [];
    for (const id of new Set([...Object.keys(before.actors), ...Object.keys(after.actors)])) {
        const a = own(before.actors, id), b = own(after.actors, id);
        if (!a || !b) {
            out.push({ kind: "actor", id, before: a ?? null, after: b ?? null });
            continue;
        }
        const deltas = new Map();
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
            if (equal(a[k], b[k]))
                continue;
            const group = groupFor.get(k) ?? "form";
            const pair = deltas.get(group) ?? { before: {}, after: {} };
            if (a[k] !== undefined)
                Object.assign(pair.before, { [k]: a[k] });
            if (b[k] !== undefined)
                Object.assign(pair.after, { [k]: b[k] });
            deltas.set(group, pair);
        }
        for (const [kind, pair] of deltas)
            out.push({ kind, id, ...pair });
    }
    const oldOrder = new Set(before.active.map(a => a.key));
    const newOrder = new Set(after.active.map(a => a.key));
    // Если мастер переставил эффекты или вставил новый в середину, важен даже порядок равных усилений.
    const reorder = !equal([...oldOrder].filter(key => newOrder.has(key)), [...newOrder].filter(key => oldOrder.has(key))) ||
        after.active.some((a, i) => !oldOrder.has(a.key) && after.active.slice(i + 1).some(b => oldOrder.has(b.key)));
    const live = new Map(after.active.map(a => [a.key, a]));
    // Сначала снимаем с конца. При обратном применении все индексы снова правильные.
    for (let i = before.active.length - 1; i >= 0; --i) {
        const a = before.active[i], b = reorder ? undefined : live.get(a.key);
        if (!equal(a, b))
            out.push({ kind: a.kind === "zone" ? "place" : "effect", id: a.key, before: a, after: b ?? null, index: i });
        if (!reorder)
            live.delete(a.key);
    }
    for (const [index, a] of after.active.entries())
        if (live.has(a.key))
            out.push({ kind: a.kind === "zone" ? "place" : "effect", id: a.key, before: null, after: a, index });
    if (!equal(before.ground, after.ground))
        out.push({ kind: "ground", id: "", before: before.ground ?? null, after: after.ground ?? null });
    if (!equal(before.clock, after.clock))
        out.push({ kind: "clock", id: "", before: before.clock, after: after.clock });
    return clone(out);
}
export function applyChanges(base, diff, undo = false) {
    const result = clone(base), dir = undo ? "before" : "after", entries = clone([...diff]);
    for (const c of undo ? entries.reverse() : entries) {
        switch (c.kind) {
            case "ground":
                if (c[dir])
                    result.ground = c[dir];
                else
                    delete result.ground;
                break;
            case "actor": {
                const unit = c[dir];
                if (unit)
                    Object.defineProperty(result.actors, c.id, { value: unit, configurable: true, enumerable: true, writable: true });
                else
                    delete result.actors[c.id];
                break;
            }
            case "clock":
                result.clock = c[dir];
                break;
            case "effect":
            case "place": {
                const at = result.active.findIndex(a => a.key === c.id);
                const item = c[dir];
                if (at >= 0)
                    result.active.splice(at, 1);
                if (item)
                    result.active.splice(at < 0 ? c.index : at, 0, item);
                break;
            }
            case "hp":
            case "stock":
            case "position":
            case "turn":
            case "items":
            case "form": {
                const actor = own(result.actors, c.id);
                if (!actor)
                    throw new Error("Нет участника для изменения");
                for (const key of Object.keys(c[undo ? "after" : "before"]))
                    delete actor[key];
                Object.assign(actor, c[dir]);
                break;
            }
            default: never(c);
        }
    }
    return result;
}
