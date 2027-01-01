import type { Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Id, type Point } from "./world.js";
/** Чего не хватит, словами. Опись неизвестна — спросят при исполнении.
 * Пока цели не названы, считаем по одной и смотрим только на вещи заклинателя. */
export declare function lacksComponent(f: Frame, ids?: readonly Id[]): string | undefined;
export declare function materials(f: Frame, ids: Id[]): void;
type Treatment = Extract<Step, {
    do: "item";
}>;
/** Метательное оружие покидает руку и при промахе. Сохраняем ссылку
 * на предмет до конца события, чтобы его свойство могло вернуть его. */
export declare function struck(f: Frame, at: Point): void;
export declare function interact(f: Frame, d: Treatment): void;
export {};
