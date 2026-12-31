import type { MobCard } from "../skills/kit/index.js";
import { Book, type Template } from "./book.js";
import { type Actor, type Body, type Item, type Id, type Point } from "./world.js";
export declare function template(card: MobCard): Template;
/** Для малой арены можно передать подмножество тех же объектов. */
export declare function library(): Book;
export declare function body(t: Template): Body;
export declare function loadout(card: MobCard, owner: Id, set?: number): Item[];
export declare function monster(t: Template, id: Id, side: string, position: Point): Actor;
