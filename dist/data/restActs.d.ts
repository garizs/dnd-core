export interface RestAct {
    source: {
        book: string;
        page: number;
    };
}
export declare const restActs: Readonly<Record<string, RestAct>>;
export declare const restAct: (card: string) => RestAct | undefined;
export declare const sings: (cards: readonly {
    id: string;
}[], die: number) => boolean;
/** Условия восстановления расходуемых запасов. Ключ — номер запаса, не номер карточки. */
export interface RecoveryRule {
    slotsOf?: string;
    perDay?: true;
    meditation?: number;
    partial?: {
        short: number;
        full?: number;
        long?: number;
        empty?: true;
    };
}
export declare const meditationMinutes = 30;
export declare const recoveryRules: Readonly<Record<string, RecoveryRule>>;
export declare const recoveryRule: (id: string) => RecoveryRule | undefined;
/** Транс сокращает отдых, отсутствие потребности во сне само по себе его не сокращает. */
export declare const sleepTraits: Readonly<Record<string, {
    minutes: number;
    sleep: number;
}>>;
