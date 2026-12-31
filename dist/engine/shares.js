import { amount } from "./numbers.js";
import { requireThat } from "./runtime.js";
export function sharePool(steps) {
    for (const d of steps ?? []) {
        if (d.do === "heal" && d.divide)
            return d.n;
        if (d.do === "when") {
            const inside = sharePool(d.then);
            if (inside !== undefined)
                return inside;
        }
    }
}
/** Доли одного запаса, в порядке выбора целей. Верхний предел лечения
 * применяется позднее и не выдаёт прицелу чужие хиты. */
export function validShares(total, ids, values) {
    return !!values && ids.length > 0 && ids.length === values.length && new Set(ids).size === ids.length &&
        values.every(n => Number.isSafeInteger(n) && n > 0) && values.reduce((sum, n) => sum + n, 0) <= total;
}
export function divideHealing(total, ids, fixed = {}) {
    let left = total, open = 0;
    for (const id of ids) {
        if (Object.hasOwn(fixed, id))
            left -= fixed[id];
        else
            open++;
    }
    const shares = ids.map(id => {
        if (Object.hasOwn(fixed, id))
            return fixed[id];
        const grant = Math.max(0, Math.ceil(left / open--));
        left -= grant;
        return grant;
    });
    return { shares, left };
}
export function divisionOf(total, ids, { current, fixed = {} } = {}) {
    const { shares, left } = divideHealing(total, ids, fixed);
    const index = current && ids.includes(current) ? ids.indexOf(current) : ids.length - 1;
    const id = ids[index], next = ids[index + 1] ?? ids[0];
    let max = total;
    for (const key of ids)
        if (key !== id)
            max -= Object.hasOwn(fixed, key) ? fixed[key] : 1;
    return { shares, left, index, id, next, value: shares[index] ?? 0, max: Math.max(1, max), valid: validShares(total, ids, shares) };
}
export function allocate(f, ids, pool) {
    let left = amount(f, pool, { purpose: "heal" });
    const by = f.aim.shares;
    if (by !== undefined) {
        requireThat(validShares(left, ids, by), "Неверные доли");
        return by;
    }
    // Когда запас определили кости или действие возникло как ответ,
    // распределение следует после броска и не требует нового прицела.
    requireThat(new Set(ids).size === ids.length && ids.length <= left, "Недостаточно хитов");
    return ids.map((target, i) => {
        const max = left - (ids.length - i - 1);
        const n = max === 1 || i === ids.length - 1 ? max : f.r.ask({
            kind: "number", target, who: f.by, title: f.entry?.name ?? f.part?.name ?? "Хиты", min: 1, max,
        });
        left -= n;
        return n;
    });
}
