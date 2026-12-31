import { type Point, type Space } from "./geometry/grid.js";
import { type Effects, type Facts, type Reason, type RollMods } from "./influence.js";
import type { Ability, CheckEdge } from "./mechanic.js";
/** Футы: ближняя досягаемость, обычная и дальняя дистанция. */
export interface Reach {
    reach?: number;
    normal?: number;
    long?: number;
}
export type InRange = {
    ok: false;
    max: number;
} | {
    ok: true;
    melee: boolean; /** Дальше обычной дистанции. */
    long: boolean;
};
/** В пределах досягаемости атака ближняя, даже за 15 футов. Дальше обычной дистанции — помеха, дальше максимальной нельзя.
 *  Дистанция одна — нельзя дальше неё. PHB RU, с. 195. */
export declare function inRange(feet: number, { reach, normal, long }: Reach): InRange;
export interface Threat {
    id: string;
    feet: number;
    able: boolean;
    /** Видит стрелка. */
    sees: boolean;
    name?: string;
}
export interface AttackPosition {
    /** Удар вслед. */ chase?: boolean;
    alertTarget?: boolean;
    pointBlank?: boolean;
    longAim?: boolean;
    melee: boolean;
    long?: boolean;
    /** Атакующий видит цель. */
    sees: boolean;
    /** Цель видит атакующего. */
    seen: boolean;
    attackerSqueezed?: boolean;
    targetSqueezed?: boolean;
    /** Враги атакующего на поле. Для ближней атаки не нужны. */
    threats?: readonly Threat[];
}
/** Стрелку мешает любой дееспособный враг в 5 футах, который его видит, а не только цель. Несколько врагов — одна причина.
 *  PHB RU, с. 192 (протискивание), 194–195 (невидимая цель, дистанция, враг вплотную). */
export declare function positionMods(p: AttackPosition): {
    advantage: Reason[];
    disadvantage: Reason[];
};
/** PHB RU, с. 289. Материал надетого доспеха известен столу. */
export declare function armorEdge(mods: RollMods, edges: readonly CheckEdge[] | undefined, worn?: boolean): void;
/** Все причины одной атаки: наложения обеих сторон, затем место на поле. Без target бьют по клетке наугад.
 *  Режим броска из них складывает combineRollMode: преимущество и помеха вместе — одна к20. PHB RU, с. 173. */
export declare function attackMods(effects: Effects, { who, target, weapon, arms, ability, place }: {
    who: string;
    target?: string;
    weapon?: boolean; /** Каким оружием. */
    arms?: string; /** От какой характеристики бросок: «Страж природы», XGE RU, с. 166, помогает не всякому. */
    ability?: Ability;
    place: AttackPosition;
}, facts?: Facts): RollMods;
/** Протискивается: помеха спасброскам Ловкости. PHB RU, с. 192. */
export declare const squeezedSave: (ability: Ability, isSqueezed?: boolean) => Reason | undefined;
/** Атаковал клетку наугад: цели там нет — промах. PHB RU, с. 194. */
export declare const guessedRight: (guess: Point, target: Space) => boolean;
/** Цель стоит внутри места, из которого бьют: «Сфера бури», XGE RU, с. 166. */
export declare function insideEdge(mods: Pick<RollMods, "advantage" | "disadvantage">, edges: readonly CheckEdge[] | undefined, inside: boolean): void;
