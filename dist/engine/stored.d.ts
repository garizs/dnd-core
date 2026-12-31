import { type Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import type { Id } from "./world.js";
type Repeat = Extract<Step, {
    do: "again";
}>;
type Pick = Extract<Step, {
    do: "pick";
}>;
/** Входящее заклинание уже оплачено. Носитель получает его вместо обычного исхода. */
export declare function capture(f: Frame): void;
export declare function savedPick(f: Frame, d: Pick): readonly string[] | undefined;
/** Второе заклинание расходует свою ячейку и компоненты сейчас.
 * Целей и спасбросков ещё нет. Не добавляем второе действие и концентрацию. */
export declare function reserve(f: Frame, d: Repeat): void;
/** При выпуске обращаемся к выбранной части той же книги. У знака центр
 * вложенного заклинания — нарушитель, у заклинания носителя цель выбирается заново. */
export declare function unleash(f: Frame, who: Id, ids: Id[] | undefined, d: Repeat): void;
export {};
