const written = ({ left, recharging, perDay, legendary, lair }) => ({ ...(left ? { left } : {}), ...(recharging?.length ? { recharging } : {}), ...(perDay && Object.keys(perDay).length ? { perDay } : {}),
    ...(legendary ? { legendary } : {}), ...(lair ? { lair } : {}) });
export const lairCount = 20;
/** Перед каким местом очереди действует логово: на счёте 20, при ничьей последним (правило 9.6). У кого итога нет, тот ниже любого. */
export const lairPlace = (order, scores) => {
    const i = order.findIndex(id => !(scores[id] >= lairCount));
    return i < 0 ? order.length : i;
};
/** В каком раунде между двумя ходами прошёл счёт 20. undefined — не прошёл. from — место, чей ход кончился, null — бой начинается,
 *  to и round — чей ход начался и в каком раунде. */
export function lairRound(place, from, to, round, wrapped) {
    if (from === null)
        return place <= to ? round : undefined;
    if (!wrapped)
        return from < place && place <= to ? round : undefined;
    return place > from ? round - 1 : place <= to ? round : undefined;
}
export const spendLair = (spent, round, id) => written({ ...spent, lair: { round, id } });
/** Это же логово уже сделало в прошлом раунде. */
export const lairTired = (spent, round, id) => spent?.lair?.id === id && spent.lair.round === round - 1;
/** ready — строки rechargeRolls, которым выпало достаточно. Короткий и долгий отдых перезаряжают всё. */
export const recharged = (spent, ready) => written({ ...spent, recharging: spent?.recharging?.filter(id => !ready.includes(id)) });
/** Начало хода: остаток мультиатаки сгорает, легендарные действия возвращаются. */
export const newCreatureTurn = (spent) => written({ ...spent, left: undefined, legendary: undefined });
/** Бой кончен: счёт хода и раунда больше ничего не значит. */
export const calmed = (spent) => written({ ...spent, left: undefined, legendary: undefined, lair: undefined });
