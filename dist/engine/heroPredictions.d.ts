import { type Omen } from "../data/portent.js";
import type { Active, Actor, State } from "./world.js";
interface Pool {
    id: string;
    used: number;
    max: number;
    unlimited?: boolean;
    portents?: Omen[];
    foretold?: true;
}
export declare const isPrediction: (a: Active) => boolean;
/** PHB 119. У прежнего профиля Знамение хранится отдельным запасом.
 * Один и тот же объект по правилам имеет либо неснятую метку, либо
 * потраченную строку профиля. Равные грани различаются порядковым номером. */
export declare function heroPredictions(state: State, id: string, rows: Pool[]): void;
export declare function predicted(pool: Pool, a: Actor, active: readonly Active[]): {
    id: string;
    max: number;
    unlimited?: boolean;
    used: number;
    portents: {
        face: number;
        spent: boolean;
    }[];
    foretold?: true | undefined;
} | undefined;
export {};
