import type { ActiveEffect } from "../mechanic.js";
import type { Book } from "./book.js";
import type { Actor, State } from "./world.js";
export interface Previous {
    state?: State;
    effects?: ActiveEffect[];
    round?: number;
}
/** На домашнем листе используется один устойчивый идентификатор при копировании героя.
 * Импорт наложений старого файла нужен только до первой команды в новой системе. */
export declare function personalWorld(book: Book, hero: Actor, old?: Previous): import("./world.js").World;
