export function bonusSpellConflict(previous, next) {
    const allowed = (s) => s.economy === "action" && s.level === 0;
    if (next.economy === "bonus")
        return previous.some(s => !allowed(s));
    return previous.some(s => s.economy === "bonus") && !allowed(next);
}
export const concentrationDC = (damage) => Math.max(10, Math.floor(damage / 2));
// SRD 5.1 pp. 114, 124, 144, 169, 174, 176. For cantrips with standard scaling.
export const cantripCount = (level) => level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
export function slotRemaining(pool, minimum) {
    return pool.level >= minimum ? Math.max(0, pool.max - pool.used) : 0;
}
export function spellSlots(max, used, pact, minimum = 1) {
    const result = [];
    max.forEach((count, index) => {
        const level = index + 1;
        if (count && level >= minimum)
            result.push({ source: "spell", level,
                left: slotRemaining({ level, max: count, used: used[index] ?? 0 }, minimum) });
    });
    if (pact && pact.level >= minimum)
        result.push({ source: "pact", level: pact.level, left: slotRemaining(pact, minimum) });
    return result;
}
// PHB 2014 pp. 115, 201–202. The host resolves eligibility and owns live
// counters. Never charge a different source if the selected one is stale.
export const ordinarySource = /^spellcasting:([1-9])$/;
export function spellPayment(spell, ritual, source, pay) {
    if (ritual || spell.resourceId || !spell.level) {
        if (source !== null)
            return "invalid";
        if (ritual || !spell.resourceId)
            return spell.level;
        return pay.resource(spell.resourceId, false) ? spell.fixedSlot ?? spell.level : "access";
    }
    if (!source)
        return "invalid";
    if (source === "pact")
        return pay.slot(spell.level, source);
    const ordinary = ordinarySource.exec(source);
    if (ordinary)
        return pay.slot(spell.level, Number(ordinary[1]));
    if (source === "mastery")
        return spell.feature === "mastery" ? spell.level : "access";
    if (source !== "signature-spell:" + spell.id || spell.feature !== "signature")
        return "access";
    return pay.resource(source, true) ? spell.level : "access";
}
