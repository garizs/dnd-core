import { type Part, type Step } from "../skills/kit/index.js";
import { type Decoy, type Frame } from "./frame.js";
import { type Id } from "./world.js";
type Operation = Pick<Part, "do" | "orElse" | "check" | "anyway" | "at">;
/** Назначенные одновременно спасброски собираются до первого изменения хитов. */
export declare function perform(f: Frame, ids: Id[], op: Operation, decoys?: ReadonlyMap<Id, Decoy>): void;
/** Отложенный шаг кончает само место, из которого он назначен. */
/** Отложенный шаг живёт вместе с наложением, которое его отложило: считает его время, снимает его или продолжает то же заклинание. */
export declare const bound: (d: {
    on: {
        at: string;
    };
    then: readonly Step[];
}) => boolean;
export declare const endsSelf: (steps?: readonly Step[]) => boolean;
export declare function execute(f: Frame, steps?: readonly Step[], key?: string, onlyDamage?: boolean): void;
export {};
