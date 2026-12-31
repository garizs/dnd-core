import type { ActiveEffect } from "../mechanic.js";
import { type Book } from "./book.js";
import { type State } from "./world.js";
/** Лист хранит наложения героя своими строками. Здесь они входят в мир Core, когда героя приносят
 * файлом или считают дома. Прежние бои и их места на карте не переводятся. */
export interface Former {
    character?: string;
    round: number;
    effects: readonly ActiveEffect[];
}
export declare function importEffects(book: Book, before: State, old: Former): {
    state: State;
    missing: string[];
};
