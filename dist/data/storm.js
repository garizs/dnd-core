// XGE RU, с. 14–15. Среда одна у «Ауры бури», «Души бури» и «Ограждающей бури».
export const terrain = { sea: "Море", desert: "Пустыня", tundra: "Тундра" };
export const stormPath = (subclass) => subclass === "storm-herald";
export const resistance = { desert: "fire", sea: "lightning", tundra: "cold" };
export const canChangeTerrain = (level, selected) => !selected || selected < level;
const ids = { desert: "storm-herald-storm-aura#0", sea: "storm-herald-storm-aura#1", tundra: "storm-herald-storm-aura#2" };
export const stormVariant = (id) => ids[id];
const choices = Object.keys(ids);
/** Без записи в листе выбирают в редакторе. Остальные умения остаются на месте. */
export function inTerrain(cards, selected) {
    return cards.filter(card => !choices.some(t => ids[t] === card.id) || !!selected && ids[selected] === card.id);
}
/** У прежнего героя с тремя карточками среда неизвестна. Сопротивление от другой черты её не выдаёт. */
export function shieldingStorm(cards) {
    if (!cards.some(card => card.id === "storm-herald-shielding-storm#0"))
        return;
    const one = choices.filter(t => cards.some(card => card.id === ids[t]));
    return one.length === 1 ? resistance[one[0]] : undefined;
}
