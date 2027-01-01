import { type How, type Pool, type Step } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Shot } from "./gear.js";
import { type Id, type Price, type Resource } from "./world.js";
import { type Run } from "./runtime.js";
export interface Debit extends Price {
    created?: boolean;
    key?: string;
    resource?: Resource;
    from?: Pool;
    recharge?: number;
    discard?: boolean;
}
export interface Plan {
    time?: "action" | "bonus" | "reaction";
    extra?: Plan;
    adds?: readonly Step[];
    shot?: Shot;
    slot: number;
    spent: number;
    die?: number;
    costs: Debit[];
}
export declare const costName: (c: Price) => string;
export declare const displayCosts: (p: Plan) => Price[];
/** Почему платить нечем: чего именно не хватает, а не «чего-то». */
export declare function shortage(f: Frame): string;
export declare function pickPrice(f: Frame, plans: Plan[], wanted?: number | undefined): Plan;
export declare const isTime: (how: How | undefined, time: How) => boolean;
export declare function attackCount(f: Frame, who: Id): number;
export declare const partKey: (f: Frame) => string;
export declare const stockKey: (f: Frame, p: Pool) => string;
export declare function resource(f: Frame, p: Pool, who?: string): Resource;
/** Цена требует вещь, которой в описи нет вовсе. */
export declare const lacksItem: (f: Frame) => boolean;
/** Доступность кнопки и ручной траты, в том числе для героя без листа. */
export declare function timeLeft(kind: "action" | "bonus" | "reaction", left: number, outsideTurn: boolean): "available" | "outside" | "spent";
export declare function affordable(f: Frame, p: Plan): boolean;
/** У карточки и действия длиннее хода нет цены текущего хода. */
/** В сцене без инициативы нет цены хода. Предмет, заряд, ячейка и концентрация остаются. */
export declare const beforeInitiative: (r: Run) => boolean;
export declare const outsideOnly: (entry: Frame["entry"], part: Frame["part"]) => boolean;
/** Сколько ударов каждого шага серии ещё впереди. Число по кости бросают лишь при самом действии. Начатая в этот ход серия продолжается с остатка. */
export declare function seriesLeft(f: Frame, play?: true): number[] | undefined;
export declare function begunSeries(f: Frame): {
    key: string;
    part: number;
    left: number[];
} | undefined;
export declare function timePrice(f: Frame, how?: How | undefined): Debit[];
export declare function prices(f: Frame, opts?: {
    noTime?: boolean;
    free?: boolean;
    slot?: number;
}): Plan[];
/** Списание не вызывает новые ответы, пока не применена вся цена. Движок потом рассылает spent. */
export declare function pay(f: Frame, p: Plan): void;
export declare function mark(r: Run, kind: string, by: Id, to?: Id, ref?: string, n?: number): void;
