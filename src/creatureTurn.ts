// Архив потраченных действий и вставка логова в очередь, правило 9.6.
export type Strikes = readonly { id: string; n: number }[];
/** Что моб уже потратил. Хранит стол, пустые поля не пишутся. */
export interface CreatureSpent {
  /** Начатая мультиатака. Нули остаются: по ним видно, что удары этого вида кончились, а не что набор ещё не начат. */
  left?: Strikes;
  recharging?: readonly string[];
  /** Сколько раз потрачено, а не сколько осталось. */
  perDay?: Readonly<Record<string, number>>;
  /** Сколько легендарных действий потрачено с начала своего хода, правило 9.4. */
  legendary?: number;
  /** Последнее действие логова и его раунд: одно и то же два раунда подряд нельзя, правило 9.6. */
  lair?: { round: number; id: string };
}
const written = ({ left, recharging, perDay, legendary, lair }: CreatureSpent): CreatureSpent => ({ ...(left ? { left } : {}), ...(recharging?.length ? { recharging } : {}), ...(perDay && Object.keys(perDay).length ? { perDay } : {}),
  ...(legendary ? { legendary } : {}), ...(lair ? { lair } : {}) });
export const lairCount = 20;
/** Перед каким местом очереди действует логово: на счёте 20, при ничьей последним (правило 9.6). У кого итога нет, тот ниже любого. */
export const lairPlace = (order: readonly string[], scores: Readonly<Record<string, number>>): number => {
  const i = order.findIndex(id => !(scores[id]! >= lairCount));
  return i < 0 ? order.length : i;
};
/** В каком раунде между двумя ходами прошёл счёт 20. undefined — не прошёл. from — место, чей ход кончился, null — бой начинается,
 *  to и round — чей ход начался и в каком раунде. */
export function lairRound(place: number, from: number | null, to: number, round: number, wrapped: boolean): number | undefined {
  if (from === null) return place <= to ? round : undefined;
  if (!wrapped) return from < place && place <= to ? round : undefined;
  return place > from ? round - 1 : place <= to ? round : undefined;
}
export const spendLair = (spent: CreatureSpent | undefined, round: number, id: string): CreatureSpent => written({ ...spent, lair: { round, id } });
/** Это же логово уже сделало в прошлом раунде. */
export const lairTired = (spent: CreatureSpent | undefined, round: number, id: string): boolean => spent?.lair?.id === id && spent.lair.round === round - 1;
/** ready — строки rechargeRolls, которым выпало достаточно. Короткий и долгий отдых перезаряжают всё. */
export const recharged = (spent: CreatureSpent | undefined, ready: readonly string[]): CreatureSpent => written({ ...spent, recharging: spent?.recharging?.filter(id => !ready.includes(id)) });
/** Начало хода: остаток мультиатаки сгорает, легендарные действия возвращаются. */
export const newCreatureTurn = (spent: CreatureSpent | undefined): CreatureSpent => written({ ...spent, left: undefined, legendary: undefined });
/** Бой кончен: счёт хода и раунда больше ничего не значит. */
export const calmed = (spent: CreatureSpent | undefined): CreatureSpent => written({ ...spent, left: undefined, legendary: undefined, lair: undefined });
