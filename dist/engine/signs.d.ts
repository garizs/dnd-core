import type { Sign } from "../influence.js";
import { type Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { Run } from "./runtime.js";
import type { Active } from "./world.js";
/** Одна часть числа, как её рисует компонент урона и лечения. */
export interface Sum {
    formula: string;
    kind: "damage" | "heal" | "temp";
    type?: string;
    label?: string;
    additive?: boolean;
}
/** Факт карточки. Те же виды, что у подсказок действий: экран передаёт их дальше как есть. */
export type Give = {
    kind: "attack";
    bonus: number;
    dice?: string;
} | {
    kind: "save";
    ability: string;
    dc: number;
} | {
    kind: "effects";
    parts: Sum[];
} | {
    kind: "sign";
    sign: Sign;
};
/** Знаки действующего наложения для хозяина и мастера. */
export declare function signsOf(r: Run, a: Active): Sign[];
/** Что даёт карточка до выбора цели. Здесь нет ничего о противнике: только свои числа и имена механик. */
export declare function gives(issued: Frame): Give[];
/** Что прибавят к урону этого удара уже действующие умения и наложения: ярость, «Метка охотника», «Скрытая атака».
 * Цель названа, условия проверяет та же запись, что и при броске. О закрытом для зрителя прибавка молчит. */
export declare function strikeExtras(issued: Frame): Sum[];
/** То же одними знаками: рядом с ответом на вопрос. Мир не меняется и кости не падают. */
export declare function answerSigns(f: Frame): Sign[];
/** Чем рисовать вариант выбора внутри умения: тем, что он делает с целью. «Сбить с ног», «Оттолкнуть» и «Лишить реакций» различимы без слов. */
export declare function branchLook(f: Frame, steps: readonly Step[]): {
    signs?: Sign[];
    art?: string;
};
