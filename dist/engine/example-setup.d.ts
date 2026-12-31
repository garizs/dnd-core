import type { CastCase } from "../data/examples.js";
import type { Book } from "./book.js";
import { type Actor, type Answer, type Question, type Use } from "./world.js";
export declare const withinExampleLimit: ({ by, slot }: CastCase) => boolean;
export declare function castScene(book: Book, one: CastCase, fromSheet?: Actor): {
    option: import("./forecast.js").Card;
    start: Use;
    units: Actor[];
    ids: string[];
    caster: Actor;
    w: import("./world.js").World;
    pick: (q: Question) => Answer;
};
