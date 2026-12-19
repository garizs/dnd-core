import { effectRoll } from "./dice.js";
// SRD 5.1 pp. 25, 94, 358–359. Automatic critical effects require a hit.
export function attackOutcome(natural, total, ac, critFrom = 20, criticalOnHit = false) {
    const critical = natural >= critFrom;
    const hit = natural !== 1 && (critical || total >= ac);
    return { hit, critical: hit && (critical || criticalOnHit) };
}
// PHB 2014 pp. 7, 196–197. Apply resistance once, then vulnerability.
export function adjustedDamage(amount, flags) {
    if (flags.immune)
        return 0;
    const reduced = flags.resistant ? Math.floor(amount / 2) : amount;
    return Math.max(0, flags.vulnerable ? 2 * reduced : reduced);
}
/** Resolve one hit. The base expression already includes the ability modifier.
 * Never combine distinct types before defences or round same-type dice separately. */
export function rollWeaponDamage(weapon, face, critical = false) {
    const parts = [];
    for (const { type, dice } of [{ type: weapon.damageType, dice: weapon.damage }, ...weapon.extraDamage ?? []]) {
        const roll = effectRoll(dice, face, critical);
        if (!roll)
            return;
        parts.push({ type, roll });
    }
    return parts;
}
export function applyDamageTypes(parts, defenses) {
    const byType = new Map();
    for (const { type, roll } of parts)
        byType.set(type, (byType.get(type) ?? 0) + roll.total);
    const amounts = Array.from(byType, ([type, raw]) => ({ type, raw, amount: adjustedDamage(raw, defenses.get(type) ?? {}) }));
    return { amounts, total: amounts.reduce((sum, row) => sum + row.amount, 0) };
}
/** Preserve individual groups for a client that animates a single damage roll. */
export function combinedRoll(parts) {
    if (parts.length === 1)
        return parts[0].roll;
    const total = parts.reduce((n, p) => n + p.roll.total, 0);
    if (parts.every(p => p.roll.kind === "fixed"))
        return { kind: "fixed", total };
    const groups = [];
    const formulas = [];
    for (const { roll } of parts) {
        if (roll.kind === "digital") {
            groups.push(...roll.groups);
            formulas.push(roll.formula);
        }
        else {
            groups.push({ sign: roll.total < 0 ? -1 : 1, values: [Math.abs(roll.total)] });
            formulas.push(String(roll.total));
        }
    }
    return { kind: "digital", mode: "normal", total, groups, formula: formulas.join("+").replaceAll("+-", "-") };
}
