import { type Event, type Moment } from "../skills/kit/index.js";
import { type Frame, type Signal } from "./frame.js";
import { type Plan } from "./price.js";
import { Run } from "./runtime.js";
import type { Id } from "./world.js";
export declare function signal(r: Run, at: Moment, actor: Id, victim?: string, more?: Partial<Signal>): Signal;
export declare function via(f: Frame, more?: Partial<Signal>): Partial<Signal>;
export declare function triggers(f: Frame, hook: Event, e: Signal): boolean;
export declare const continuation: (p: import("../skills/kit/index.js").Part) => boolean | undefined;
export declare function fits(f: Frame): Plan[];
/** Все, кого покидают на одном шаге, дают решение одновременно. Разрешаем
 * их последовательно уже после сбора ответов, заново проверяя цену и цель. */
export declare function askGuards(r: Run, exits: Signal[]): void;
/** Если до проверки неизбежно меняется цель, срабатывает иммунитет или
 * будет отдельный ответ, число над первой целью вводило бы в заблуждение. */
export declare function uncertainTarget(f: Frame): boolean;
/** Что изменит этот бросок без вопросов: «Помощь» удару, стена ветра на пути стрелы. Прицел говорит о преимуществе и помехе заранее. */
export declare function foreseen(r: Run, e: Signal): {
    mode: "advantage" | "disadvantage";
    from: string;
}[];
export declare function emit(r: Run, e: Signal): Signal;
export declare const fire: (r: Run, at: Moment, actor: Id, victim?: string, more?: Partial<Signal>) => Signal;
