import type { Creature } from "../mechanic.js";
import { type Book, type Template } from "./book.js";
export declare const customId: (token: string) => string;
export declare const unconverted: (t?: Template) => string[];
/** Кому подражает свой моб: книжная карта боя и её же запись, собранная тем же редактором. */
export interface Kin {
    template: Template;
    record: Creature;
}
export declare const sameRules: (a: unknown, b: unknown) => boolean;
export declare function customTemplate(book: Book, token: string, c: Creature, kin?: Kin): Template;
