import type { At } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
export declare function canStrikePoint(f: Frame): boolean;
type Loose = Extract<At, {
    a: "object";
}>;
/** Стол не ведёт каждый факел и булыжник. Указать клетку вместо фигуры можно там, где на самой вещи ничего не остаётся. */
export declare function looseObject(f: Frame): Loose | undefined;
export declare function objectPoint(f: Frame): Frame;
/** PHB 194–195, В-55. Пока не бросили, ни прицел, ни цена не различают
 * пустую клетку и невидимую цель. Участок стены использует ту же атаку. */
export declare function strikePoint(f: Frame): Frame;
export {};
