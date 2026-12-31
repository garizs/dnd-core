import { parseDice } from "./dice.js";
import { cursedItems } from "./skills/itemLabels.js";
export const cursed = (item) => item.attuned && item.qty > 0 && !!item.magicId && Object.hasOwn(cursedItems, item.magicId);
/** PHB RU, с. 278. Носитель выбирает одну из своих копий, связанных с ним в момент наложения. */
export function boundCopies(bag = []) {
    // Нельзя настроиться на два экземпляра одного предмета. В старой неоднозначной записи не выбираем за владельца.
    const bound = bag.filter(cursed), result = {};
    for (const key of Object.keys(cursedItems)) {
        const copies = bound.filter(i => i.magicId === key);
        if (copies.length === 1)
            result[key] = copies[0].uid;
    }
    return result;
}
export function unbinds(effects, on, item) {
    return cursed(item) ? effects?.find(e => e.unbind === "curse" && e.on === on && !e.hide
        && e.chosen?.[item.magicId] === item.uid) : undefined;
}
/** Отсутствие изменения, отказ или номер единственного израсходованного разрешения. */
export function attunementChange(before = [], after = [], effects, on = "") {
    let paid;
    for (const old of before.filter(cursed)) {
        const next = after.find(i => i.uid === old.uid);
        if (!next || next.magicId !== old.magicId || next.baseId !== old.baseId)
            return false;
        if (next.attuned)
            continue;
        const mark = unbinds(effects, on, old);
        if (paid || !mark)
            return false;
        paid = mark.uid;
    }
    return paid;
}
// Bound both the displayed formula and the number of dice before rolling imported items.
export function itemFormula(text) {
    return text.toLowerCase().replaceAll("к", "d").replaceAll("−", "-").replace(/\s/g, "");
}
export function validItemDice(text) {
    const value = itemFormula(text);
    if (text.length > 48 || !/^(?:\d{1,3}|(?:\d{0,2}d\d{1,3})(?:\+\d{0,2}d\d{1,3}){0,4}(?:[+-]\d{1,3})?)$/.test(value))
        return false;
    if (/(?:^|\+)0\d*d/.test(value))
        return false;
    const expr = parseDice(value);
    return expr.dice.every(t => t.d >= 2 && t.d <= 100) && expr.dice.reduce((n, t) => n + t.n, 0) <= 20;
}
export const damageTypes = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing",
    "poison", "psychic", "radiant", "slashing", "thunder"];
export const MAX_EXTRA_DAMAGE = 5;
// PHB 2014 pp. 138, 194–196 and DMG 2014 pp. 136, 213. A magic flag
// alone never grants a numeric bonus. Explicit zero overrides a preset.
export function weaponModifiers(stats, active, magic, preset = 0) {
    return {
        attackBonus: active ? stats?.attackBonus ?? preset : 0,
        damageBonus: active ? stats?.damageBonus ?? preset : 0,
        magical: active && (stats?.magical ?? magic),
        extraDamage: active ? stats?.extraDamage ?? [] : [],
    };
}
// PHB 2014 pp. 78, 147, 195. Only replace the base die, never a rider.
export function weaponDie(base, martialDie, custom = false) {
    return !custom && martialDie && martialDie > (parseDice(base).dice[0]?.d ?? 1) ? "1d" + martialDie : base;
}
export function weaponAbilityDamage(mod, offHand, fightingStyle) {
    return offHand && !fightingStyle ? Math.min(0, mod) : mod;
}
