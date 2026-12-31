import { type Effect } from "../skills/kit/index.js";
import type { Book } from "./book.js";
import type { Active, State } from "./world.js";
import type { ActiveEffect, Condition } from "../mechanic.js";
export declare function states(effect?: Effect): Condition[];
/** В файле v1 максимум включает временные хиты «Подмоги» (PHB RU, с. 257).
 * Сохраняем размер сдвига исходной шкалы в обе стороны. Само заклинание,
 * в том числе повышение от ячейки, определяет число. */
export declare function healthMark(book: Book, e: ActiveEffect): ActiveEffect;
/** Только подписи для отрисовки. Кости, сложность и числовые поправки остаются на сервере. */
export declare function badge(book: Book, a: Active, now: number, turn: number, visible?: ReadonlySet<string>): ActiveEffect;
/** Когда задана видимость, прочие источники можно показать только через
 * предоставленный столом фильтр. По умолчанию такие записи закрыты. */
export declare function heroMarks(book: Book, state: State | undefined, id: string, now: number, visible?: ReadonlySet<string>, masked?: (effect: ActiveEffect) => ActiveEffect | undefined): ActiveEffect[];
