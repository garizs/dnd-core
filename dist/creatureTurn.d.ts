export type Strikes = readonly {
    id: string;
    n: number;
}[];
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
    lair?: {
        round: number;
        id: string;
    };
}
export declare const lairCount = 20;
/** Перед каким местом очереди действует логово: на счёте 20, при ничьей последним (правило 9.6). У кого итога нет, тот ниже любого. */
export declare const lairPlace: (order: readonly string[], scores: Readonly<Record<string, number>>) => number;
/** В каком раунде между двумя ходами прошёл счёт 20. undefined — не прошёл. from — место, чей ход кончился, null — бой начинается,
 *  to и round — чей ход начался и в каком раунде. */
export declare function lairRound(place: number, from: number | null, to: number, round: number, wrapped: boolean): number | undefined;
export declare const spendLair: (spent: CreatureSpent | undefined, round: number, id: string) => CreatureSpent;
/** Это же логово уже сделало в прошлом раунде. */
export declare const lairTired: (spent: CreatureSpent | undefined, round: number, id: string) => boolean;
/** ready — строки rechargeRolls, которым выпало достаточно. Короткий и долгий отдых перезаряжают всё. */
export declare const recharged: (spent: CreatureSpent | undefined, ready: readonly string[]) => CreatureSpent;
/** Начало хода: остаток мультиатаки сгорает, легендарные действия возвращаются. */
export declare const newCreatureTurn: (spent: CreatureSpent | undefined) => CreatureSpent;
/** Бой кончен: счёт хода и раунда больше ничего не значит. */
export declare const calmed: (spent: CreatureSpent | undefined) => CreatureSpent;
