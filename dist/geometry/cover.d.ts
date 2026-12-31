import type { Ability, RollPart } from "../mechanic.js";
import { type Point, type Space } from "./grid.js";
import { type Wall } from "./walls.js";
/** Нет, половина, три четверти. Полного здесь нет: можно ли выбрать цель, решает lineOfSight. */
export type Cover = 0 | 2 | 5;
export interface Barrier extends Space {
    id?: string;
    /** Что даёт. По умолчанию 2, как существо. */
    cover?: 2 | 5;
}
export interface CoverQuery {
    walls: readonly Wall[];
    /** Пространство атакующего либо исходная точка области, пересечение сетки. */
    from: Space | {
        point: Point;
    };
    to: Space;
    /** Существа и предметы на поле, кроме атакующего и цели. */
    between?: readonly Barrier[];
}
/** Угол и клетку цели выбирает атакующий, поэтому берётся лучшая для него пара. Закрыты 1–2 линии — половина, 3–4 — три четверти.
 *  Существо — пример половины, поэтому три четверти дают только стены и предметы с cover: 5. PHB RU, с. 196; DMG RU, с. 251. */
export declare function coverOf({ walls, from, to, between }: CoverQuery): Cover;
/** Степени не складываются, действует сильнейшая. PHB RU, с. 196. */
export declare const strongestCover: (...list: readonly Cover[]) => Cover;
/** Слагаемое к КД или спасброску. Укрытия нет — пустой список. PHB RU, с. 196. */
export declare const coverParts: (cover: Cover) => RollPart[];
/** Помогает ли укрытие: КД против атаки и спасбросок Ловкости, если заклинание его не отменяет. PHB RU, с. 196. */
export declare const coverHelps: (roll: "attack" | {
    save: Ability;
}, ignoresCover?: boolean) => boolean;
