import { type Effects } from "./influence.js";
import { type DamagePart } from "./combat.js";
import { type FieldView } from "./field.js";
import { type Board, type Point, type Space } from "./geometry/grid.js";
import { type Occupant } from "./geometry/path.js";
import type { Carry, DamageType, OnField, Placed } from "./mechanic.js";
/** Место предмета. У зоны это одна клетка: точка, от которой она поставлена. */
export declare const thingSpace: (one: Pick<OnField, "what" | "at">) => Space;
/** Откуда считаем: от хозяина при наложении или от самого предмета при приказе. */
export type From = {
    owner: Space;
    reach: number;
} | {
    thing: OnField;
    feet: number;
};
/** Проверка одного места. Путь по приказу ищется один раз на все места. */
export declare function spotJudge(v: FieldView, what: Placed, from: From): (to: Point) => string | undefined;
/** Кандидаты для телепортации и переноса. Занятость и стены проверяют по доступной карте. */
export declare function landings(beside: readonly Space[], own: number, feet: number, allowed: (p: Point) => boolean): Point[];
/** PHB RU, с. 223. Расстояние считают между деревьями. Два одинаковых шага — внутрь и наружу.
 *  Если на выход не хватает, существо оказывается снаружи у первого дерева. */
export declare function throughPair(v: Pick<FieldView, "board" | "alternating" | "walls">, owner: Space, jump: {
    reach: number;
    strides?: number;
}, via: readonly Point[], to: Point, available: number): "blocked" | "invalid" | "range" | {
    feet: number;
    beside: {
        x: number;
        y: number;
        width: number;
    }[];
    reach: number;
    sight: boolean;
};
/** PHB RU, с. 269. Растение выхода может стоять где угодно на карте. Обратно связи нет. */
export declare function linkedExit(board: Board, what: Placed, at: Point, spots: readonly Point[]): Point | undefined;
/** Телепортация. Видимость проверяем до занятости, чтобы не выдавать, что за закрытой дверью.
 * Путь до клетки не нужен. Сквозь окно видно, а встать поперёк него большой фигурой нельзя. */
export declare function jumpRefusal(v: FieldView, actor: string, from: Space, to: Point, jump: {
    reach: number;
    sight: boolean; /** Идёт или летит. Преграды проверяются по маршруту до клетки. */
    flown?: true; /** Со своим можно поменяться местами. */
    swap?: true;
    /** Дальность считают от любого из этих мест, а не от себя. */ beside?: readonly Space[];
}, visible: (point: Point) => boolean): "invalid" | "range" | "unseen" | "occupied" | "blocked" | undefined;
/** XGE RU, с. 153. Одна опора на клетку, даже если цели сошлись уже после выбора. Явная точка земли остаётся на месте. */
export declare function groundMarks(figures: readonly (Point & {
    id: string;
})[], targets: readonly string[], spots?: readonly Point[]): {
    targets: string[];
    spots: Point[];
};
/** XGE RU, с. 153. Существа на точке не препятствуют выбору земли под ними. */
export declare function groundRefusal(v: FieldView, by: Space, to: Point, reach: number, visible: () => boolean): "blocked" | "invalid" | "range" | "unseen" | undefined;
/** PHB RU, с. 281, XGE RU, с. 163. Клетка, в которую хозяин ставит чужую фигуру. step — её несут, и стена на пути мешает, без него она телепортируется. */
/** PHB RU, с. 281. Вещь не занимает клетку фигуры. Первую точку надо видеть, для несомой вещи виден её носитель. */
export declare function itemRefusal(v: FieldView, by: Space, carrier: Space | undefined, points: readonly Point[], rule: Carry, visible: (p: Point) => boolean): "blocked" | "invalid" | "range" | "unseen" | undefined;
export declare function carryRefusal(v: FieldView, by: Space, who: {
    id: string;
} & Space, to: Point, { reach, step, fromTarget, called, blind }: Carry, visible: (point: Point) => boolean): "invalid" | "range" | "unseen" | "occupied" | "blocked" | undefined;
/** Где встанет спутник: в 5 футах от прыгуна, с той же стороны, что и был, иначе в ближайшей к ней клетке. undefined — места нет, он остаётся. PHB RU, с. 255. */
export declare function landsBeside(v: FieldView, actor: {
    id: string;
    from: Space;
    to: Point;
}, friend: {
    id: string;
} & Space): Point | undefined;
/** Куда предмет подтянется за хозяином, см. Placed.trails: самое близкое место, до которого он долетит и откуда до хозяина не дальше положенного. undefined — стоит. */
export declare function trailed(v: FieldView, one: OnField): Point | undefined;
/** Хозяин отошёл дальше, чем место ещё слушается: «Рассвет», XGE RU, с. 163. Считают до ближайшей клетки места. */
export declare function tooFar(v: FieldView, one: OnField): boolean;
/** Почему сюда нельзя, словами. undefined — можно. */
export declare function spotRefusal(v: FieldView, what: Placed, to: Point, from: From): string | undefined;
/** Все допустимые места, по строкам. У луча это точки, поэтому перебор идёт до дальних краёв включительно. */
export declare function spots(v: FieldView, what: Placed, from: From): Point[];
/** Достаёт ли предмет из клетки at до цели: не дальше reach футов и есть свободная линия от него. Где стоит хозяин, неважно. */
export declare function canStrike(v: FieldView, what: Placed, at: Point, target: Space, reach: number): boolean;
/** Куда встанет, если выбрали цель: не дальше reach футов от неё и не за преградой, ближе всего к месту отсчёта,
 *  при равенстве выше и левее. */
export declare function landing(v: FieldView, what: Placed, target: Space, reach: number, from: From): Point | undefined;
/** Переставить. Луч на новом месте складывается заново, как при наложении: режут его здешние стены и край поля, а не прежние.
 *  Мастер носит его и туда, куда не долететь, тогда сторона та, что ближе к прежнему месту. У прочих зон сдвигаются клетки. */
export declare function movedTo(v: FieldView, one: OnField, to: Point): OnField;
/** Что займёт путь: через такой предмет не пройти и на него не встать никому. */
export declare function blockers(field: readonly OnField[]): Occupant[];
/** Прежние наложения того же правила того же хозяина, если what.replaces. Поставленное мастером хозяина не имеет и ничего не убирает. */
export declare function replacedBy(field: readonly OnField[], draft: Pick<OnField, "rule" | "from" | "what">): string[];
/** Ударили по предмету: нет хитов — undefined, на нуле — "gone". */
export declare function struck(one: OnField, amount: number): OnField | "gone" | undefined;
export declare function objectDamage({ what, uid }: Pick<OnField, "what" | "uid">, parts: readonly DamagePart[], half?: boolean, walls?: Effects): {
    amounts: {
        type: string;
        raw: number;
        amount: number;
    }[];
    total: number;
};
/** Из уже видимых клеток подходят только те, у которых есть КД и запас хитов. */
export declare const breakable: (one: OnField, at: Point) => boolean;
export declare const strikesObject: (attack: {
    spell?: unknown;
    damage?: string;
    damageType?: string;
}) => boolean;
/** Ударили по стене или предмету. У стены из кусков достаётся куску под at. cells — клетки сломанного куска. undefined — хитов нет или под at пусто. */
export declare function battered(one: OnField, { amount, type, at }: {
    amount: number;
    type?: DamageType;
    at?: Point;
}): {
    left: OnField | "gone";
    dealt: number;
    cells?: Point[];
} | undefined;
/** Место нанесло урон: budget уменьшился, на нуле — "gone". Без budget — тот же предмет. */
export declare function dealtBy(one: OnField, amount: number): OnField | "gone";
