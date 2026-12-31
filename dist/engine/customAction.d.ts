import type { Hazard, Mechanic } from "../mechanic.js";
import * as k from "../skills/kit/index.js";
import type { Book } from "./book.js";
export interface Import {
    book: Book;
    hazard?: true;
    id: string;
    warn: (name: string) => void;
    choices: Map<string, k.Choice>;
    actions: ReadonlyMap<string, k.SkillRef>;
}
/** Правленое действие книжного существа. Устройство остаётся книжным, а числа, кости, вид урона и досягаемость берём из правки. */
export declare function retune(part: k.Part, was: Mechanic, now: Mechanic): k.Part | undefined;
export declare function importPart(ctx: Import, act: Mechanic): k.Part | undefined;
/** Опасность из сохранённого места. Вызывающий передаёт ключ места,
 * общая очередь события выбирает пострадавшего. Уход из места снимает
 * только эффекты с меткой leave, в том числе у разных одинаковых мест. */
export declare function importHazard(book: Book, h: Hazard, id: string, name: string): k.Part | undefined;
