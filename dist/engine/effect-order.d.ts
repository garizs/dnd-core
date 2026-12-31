import type { Book } from "./book.js";
import type { Id, State } from "./world.js";
export interface EffectGroup {
    at: "turnStart" | "turnEnd";
    act: "tick" | "retry" | "end";
    uids: Id[];
}
/** В очереди те же ключи и тот же порядок, что у живых частей. Клиент получает только видимые. */
export declare function effectGroups(book: Book, state: State, id: Id): EffectGroup[];
