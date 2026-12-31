import type { Book } from "./book.js";
import { type Actor } from "./world.js";
export declare function companionMax(book: Book, owner: Actor, id: string, beastMax?: number): number | undefined;
export declare const wolf: {
    name: string;
    attackName: string;
    ac: number;
    max: number;
    bonus: number;
    damage: string;
};
