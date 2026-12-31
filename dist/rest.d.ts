import { type CreatureSpent } from "./creatureTurn.js";
import { type Counter, type Rest } from "./resources.js";
export declare const restMinutes: Record<Rest, number>;
export declare const dayMinutes: number;
export declare function restSchedule(traits: readonly {
    id: string;
}[], kind: Rest): {
    minutes: number;
    sleep: number;
};
export declare const longRestWaitSeconds: (last: number | undefined, now: number, minutes: number) => number;
/** PHB, с. 68, 115. Предел зависит от уровня именно того класса, который даёт восстановление. */
export declare const recoveredSlot = 5;
export declare const slotsCost: (slots: readonly number[]) => number;
export declare const recoveryLimit: (level: number) => number;
export declare function recoveryFor(id: string, classes: readonly {
    classId: string;
    level: number;
}[]): number | undefined;
/** The roll and the actual HP change differ at zero and at the body's HP cap.
 * An ally's Song of Rest adds healing after applying the Hit Die minimum. */
export declare function hitDieRoll(face: number, con: number, song?: number): {
    raw: number;
    total: number;
    healing: number;
};
/** Минуты до нового долгого отдыха, 0 — можно. last — раунд, в котором закончился прошлый, now — нынешний.
 *  Считается от конца прошлого до конца нового: в сутки попадает один. */
export declare function longRestWait(last: number | undefined, now: number): number;
export interface RestBody {
    level: number;
    hp: {
        current: number;
        max: number;
        temp: number;
    };
    slots: {
        max: number[];
        used: number[];
    };
    pact: {
        max: number;
        used: number;
    } | null;
    resources: readonly (Counter & {
        id: string;
        reset: Rest;
        recovery?: number;
    })[];
    exhaustion: number;
}
type Row = RestBody["resources"][number];
/** Уточнения к обычному сбросу. На столе долгий отдых завершает игровой день.
 * Дома игрок подтверждает смену дня отдельно. Если уточнения нет, остаётся итог afterRest. */
export declare function restUsage(row: Row, level: number, kind: Rest, home?: {
    meditation: number;
}): number | undefined;
/** Что отдых даёт сам, без выбора игрока. healed — лечение брошенных костей. */
export declare function baseRest(body: RestBody, kind: Rest, healed?: number): RestBody;
/** Чем итог лучше возможного. undefined — в пределах. healed — сколько могли дать брошенные кости.
 *  Итог хуже прежнего ошибкой не считается: игрок вправе снять предмет или не взять своё. */
export declare function restExcess(before: RestBody, after: RestBody, kind: Rest, healed: number): "hp" | "slots" | "resources" | "exhaustion" | undefined;
/** Перезарядка возвращается после любого отдыха, «в день» — после долгого, начатая мультиатака кончилась. SRD 5.1, Limited Usage.
 *  undefined — у моба снова всё. */
export declare function creatureRest(spent: CreatureSpent | undefined, kind: Rest): CreatureSpent | undefined;
export {};
