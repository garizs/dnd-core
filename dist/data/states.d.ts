import type { Condition, Imposed, Mod } from "../mechanic.js";
export interface State {
    name: string;
    /** Как его называют, когда снимают: «Можно снять: отравление». Есть у тех, которые снимают умения героев. */
    noun?: string;
    /** Печатная страница PHB RU. */
    page: number;
    mods: Mod[];
    /** Состояния, которые входят в это целиком. */
    also?: Condition[];
    /** Падает ничком и роняет то, что держит. Лежать остаётся и после того, как очнётся. */
    falls?: true;
    /** Кончается, когда источник недееспособен. */
    needsAbleSource?: true;
}
export declare const unseenAttacker: Mod;
export declare const states: Record<Condition, State>;
export declare const conditions: Condition[];
/** Незнакомое состояние из старого сохранения влияния не имеет, но и не ломает расчёт. */
export declare const stateOf: (id: string) => State | undefined;
/** Общая часть беспомощных состояний: нет действий и реакций, концентрация обрывается (PHB RU, с. 203 и 290). */
export declare const incapable: Condition;
/** Состояние, в котором остаётся упавший. */
export declare const lying: Condition;
/** Состояние на нуле хитов (PHB RU, с. 197). */
export declare const senseless: Condition;
/** Состояние вместе с теми, что входят в него. */
export declare const wholeState: (id: Condition) => Condition[];
/** Состояние ничего не значит без источника: «Схваченный», «Испуганный», «Очарованный». Следует из данных выше. */
export declare const needsSource: (id: Condition) => boolean;
/** Истощение, PHB RU, с. 291. Действует ступень и все прежние. Шестая — смерть, влияния у неё нет. */
export declare const exhaustionSteps: readonly Mod[];
export declare const exhaustionDeath = 6;
export declare const exhaustionMods: (level: number) => Mod[];
export declare const exhaustion: (level: number) => Imposed & {
    power: number;
};
export declare const isExhaustion: (e: {
    key: string;
}) => boolean;
