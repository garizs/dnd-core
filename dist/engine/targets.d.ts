import { type At, type Choice, type Range, type Role, type Shape, type Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Area, type Id, type Place, type Point } from "./world.js";
export declare function range(f: Frame, d: Range): number;
export declare function zoneForStep(f: Frame, d: Extract<Step, {
    do: "clear" | "shift";
}>): Place | undefined;
/** «Это место»: то, чья часть исполняется, либо только что поставленное этим же заклинанием. */
export declare const thisZone: (f: Frame) => Place | undefined;
/** Для самостоятельного перемещения места отсчёт идёт от его текущей клетки. */
export declare function shiftAim(f: Frame): {
    origin: Point;
    range: number;
    sees: true | undefined;
} | undefined;
/** Если выбор формы уже сделан на поле, повторять его после оплаты
 * не нужно. У вариантов могут различаться не только длина, но и высота. */
export declare function wallChoice(f: Frame, step: Extract<Step, {
    do: "pick";
}>): {
    what: import("../skills/kit/effect.js").Zone;
    shape: {
        least?: import("../skills/kit/numbers.js").Num;
    } & {
        s: "wall";
        size: import("../skills/kit/numbers.js").Num;
        height: import("../skills/kit/numbers.js").Num;
        thick: import("../skills/kit/numbers.js").Num;
        bends?: true;
        ring?: import("../skills/kit/numbers.js").Num;
    };
    option: import("../skills/kit/part.js").Option;
    maxRing: import("../skills/kit/numbers.js").Num;
} | undefined;
/** Одна запись даёт и немедленную область, и остающееся место. */
export declare function placedShape(f: Frame): import("../skills/kit/effect.js").Zone | undefined;
export declare function area(f: Frame, s: Shape): Area;
/** Есть ли из чего выбрать. Ответ, в котором выбирать нечего, не предлагается. */
export declare const canChoose: (f: Frame, c: Choice) => boolean;
/** anew — действие, которое само предлагает выбор, спрашивает его каждый раз (PHB 272: новый взгляд, PHB 211: новый облик). */
export declare function choose(f: Frame, c: Choice, anew?: boolean): void;
export declare const whoFor: (f: Frame, of?: Role | "this") => string;
export declare const origin: (f: Frame, of?: Role | "this") => Point;
export declare function assertInRange(f: Frame, a: Extract<At, {
    a: "creature" | "object";
}>, id: Id): void;
/** Пока цели не названы, «выбранные» — запрос, а не фильтр по пустому набору. */
export declare function picking(f: Frame, a: At): boolean;
export declare function candidates(f: Frame, a: At, point?: Point): Id[];
export declare function countTargets(f: Frame, count?: import("../skills/kit/index.js").Num): number;
/** Вопрос имеет смысл лишь при хотя бы одной допустимой цели.
 * У точки, площадной формы и «либо точка, либо существо» может не быть живой цели. */
export declare function hasTarget(f: Frame, at?: At | undefined): boolean;
/** Перенос в видимое место свободного пути не требует: цель его — сам переносящийся (PHB 2014, с. 204). */
export declare const leaps: (f: Frame, sees?: boolean) => boolean;
export declare function pointFor(f: Frame, from: Point, radius: number, free?: boolean, sees?: boolean, supplied?: Point | undefined, through?: boolean, corner?: boolean): Point;
export declare function spare(f: Frame, options: Id[], count: number | "chosen", supplied?: readonly string[] | undefined): Id[];
export declare function resolveAt(f: Frame, a?: At): Id[];
