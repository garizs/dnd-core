import { weaponRows } from "./data/weaponForms.js";
import { improvedPactWeapon, pactOfTheBlade } from "./skills/heroes/warlock.js";
// Совместимость описи v1. PHB RU, с. 107 и TCE RU, с. 62.
// Эти префиксы помечали созданные вещи. Присвоить их самому при правке описи нельзя.
export const conjured = { prefix: "pact:", name: "Оружие договора", ranged: improvedPactWeapon.id };
export const madeWeapon = (item) => item.uid.startsWith(conjured.prefix) && item.qty === 1 &&
    weaponRows.some(([id]) => id === item.baseId) && !item.magicId && !item.stats;
const token = "phantom-tokens-of-the-departed:";
const plain = (item) => !item.baseId && !item.magicId && !item.stats && item.qty > 0;
export function keepsIssued(before, after) {
    return !after || after.every(next => {
        const blade = next.uid.startsWith(conjured.prefix);
        if (!blade && !next.uid.startsWith(token))
            return true;
        return before?.some(old => old.uid === next.uid && old.qty >= next.qty &&
            (blade ? old.baseId === next.baseId && old.magicId === next.magicId && madeWeapon(old) === madeWeapon(next)
                : plain(old) === plain(next)));
    });
}
export const weaponForms = weaponRows.map(([id, name, cat, range, dice, type, props, twoHanded = null, distance]) => {
    const [normal, long] = range === "ranged" ? distance : [5, null];
    const thrown = range === "melee" && distance ? { normal: distance[0], long: distance[1] } : null;
    return { id, name, weapon: { cat, range, dice, type, props, twoHanded, normal, long, thrown } };
});
export function formsFor(rule, known = [], hands = 2) {
    const ranged = rule.ranged && known.includes(rule.ranged);
    return weaponForms.filter(({ weapon }) => (ranged || weapon.range === "melee") && hands >= (weapon.props.includes("two-handed") ? 2 : 1));
}
const featureKey = (card) => card.replace(/#\d+$/, "");
const keys = (cards) => new Set(cards.map(c => featureKey(c.id)));
/** PHB RU, с. 107. Магической должна быть сама вещь до привязки. Удар уже учитывает дар договора. */
export function bindableWeapon(item) {
    if (madeWeapon(item))
        return true;
    const stats = item.stats;
    return stats?.magical ?? !!item.magicId;
}
/** PHB RU, с. 107. Номер из описи или из прежнего личного выбора. В старом бою метки у удара ещё не было. */
export function bladeOf({ inventory = [], attacks, abilities }, personal) {
    const made = inventory.filter(madeWeapon);
    if (made.length > 1 || !keys(abilities).has(pactOfTheBlade.id))
        return;
    const item = made[0] ?? inventory.find(i => i.uid === personal);
    if (!item?.equipped || !(item.baseId || item.magicId) || !bindableWeapon(item))
        return;
    const arm = attacks.find(a => a.id === item.uid);
    if (arm?.magical && !arm.unarmed && !arm.spell && !arm.card && (!item.baseId || arm.base === item.baseId))
        return arm.id;
}
export function validBlade(owner) {
    const marks = owner.attacks.filter(a => a.pactWeapon);
    const made = owner.inventory?.filter(madeWeapon) ?? [];
    if (marks.length > 1 || made.length > 1)
        return false;
    const uid = marks[0]?.id;
    if (uid)
        return uid === bladeOf(owner, uid);
    return !made.length || !owner.attacks.some(arm => arm.id === made[0].uid);
}
