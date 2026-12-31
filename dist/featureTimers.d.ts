import { intervention, type FeatureTimer, type TimerOwner } from "./data/featureTimers.js";
import type { Resource } from "./resources.js";
import type { Sheet } from "./derive.js";
import type { ActiveEffect, Effect, Imposed } from "./mechanic.js";
export { intervention };
type Table = Extract<Effect, {
    kind: "table";
}>;
/** Общая граница строки таблицы для листа, действия и повторного броска. */
export declare function rolledRow({ die, rows }: Table, face: number): {
    upTo: number;
    name: string;
    effects: Effect[];
    table?: string;
    surge?: true;
} | undefined;
export declare function levelTable(rule: typeof intervention, level: number): Table;
/** Старый лист указывает уровень класса только у связанного канала. Не заменяем его уровнем героя. */
export declare function rollLevel(card: {
    id: string;
    made?: {
        level: number;
    };
}, cards?: readonly {
    id: string;
    channel?: number;
}[]): number | undefined;
export declare const levelRoll: (id: string) => {
    key: string;
    name: string;
    source: {
        book: string;
        page: number;
    };
    cooldown: string;
    minutes: number;
    mods: () => never[];
    die: number;
    first: number;
    automatic: number;
    channel: string;
    success: string;
    failure: string;
} | undefined;
/** Проверяем и старую карточку: уровень, действие и ровно одну единицу её запаса. */
export declare function validLevelRoll(card: {
    id: string;
    made?: {
        level: number;
    };
    economy: string;
    cost: {
        res: string;
        n: number;
        most?: number;
        pact?: number;
    } | {
        slot: number;
    } | null;
}, owner: {
    level: number;
    abilities: readonly {
        id: string;
        channel?: number;
    }[];
    resources: readonly Omit<Resource, "name">[];
}): boolean;
export declare const timerLeft: (rule: FeatureTimer, until: number | undefined, elapsed?: number) => number;
/** Собственные сроки. Чужое одноимённое наложение не меняет запас героя. */
export declare function heldPools(effects?: readonly ActiveEffect[], at?: {
    round: number;
    minutes: number;
}): Set<string>;
/** До окончания срока и правка листа, и отдых должны сохранить потраченный запас. */
export declare function restoredEarly(held: ReadonlySet<string>, resources: readonly Pick<Resource, "id" | "used" | "max" | "unlimited">[]): boolean;
export declare const featureTimer: (key: string) => FeatureTimer | undefined;
export declare const timedSwitches: {
    key: string;
    toggle: string;
}[];
/** seconds — сколько осталось на часах листа. Если лист сохранил только переключатель, берём обычный срок. */
export declare function timedFeature(key: string, owner: TimerOwner, seconds?: number): Imposed | undefined;
/** Ограничение проверяется на надетом снаряжении, без оглядки на навык владения доспехом. */
export declare function incompatibleGear(key: string | undefined, items: Sheet["items"]): boolean;
export declare const twoHandedAttack: (uid: string, items: Sheet["items"]) => boolean;
/** TCE RU, с. 14. Сверяем расход одной склянки, включая несколько одинаковых в стопке.
 * Телефон сообщает только о том, что выпил сам герой. Числа и срок ставит стол. */
export declare function drunkElixir(before: unknown, after: unknown, inventory: readonly {
    uid: string;
}[]): {
    key: string;
} | undefined;
