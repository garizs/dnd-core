import type { Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Id, type Point } from "./world.js";
/** До выбора целей достаточно проверить нижнюю границу цены. Целевые
 * компоненты проверяются при исполнении, когда уже известен носитель. */
export declare function canSupply(f: Frame): boolean;
export declare function materials(f: Frame, ids: Id[]): void;
type Treatment = Extract<Step, {
    do: "item";
}>;
/** Метательное оружие покидает руку и при промахе. Сохраняем ссылку
 * на предмет до конца события, чтобы его свойство могло вернуть его. */
export declare function struck(f: Frame, at: Point): void;
export declare function interact(f: Frame, d: Treatment): void;
export {};
