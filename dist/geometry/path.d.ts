import type { Size } from "../mechanic.js";
import { type Board, type Point, type Space } from "./grid.js";
import { type Relief } from "./relief.js";
export type Side = "party" | "enemy" | "neutral";
export interface Occupant extends Space {
    id: string;
    size: Size;
    side: Side;
    hidden?: boolean;
    /** Тело убитого: ни пройти, ни встать никому. Тот, под кем он погиб, с него сходит. */
    corpse?: boolean;
    /** Рой: встаёт в чужое место, и к нему встают. Чужое место всё равно вдвое дороже. SRD 5.1, с. 389–391. */
    shares?: boolean;
    /** Идущий проходит через него своим умением, но встать на его место не может. */
    open?: boolean;
}
/** Номер клетки = y * cols + x. */
/** XGE RU, с. 147. Проекция шага против потока. Это добавочная цена сверх цены поверхности.
 * Встреча двух одинаковых потоков не удваивает одно и то же заклинание. */
export interface Flow extends Point {
    cells: readonly Point[];
}
export declare function counterflow(flows: readonly Flow[], cols: number): Ground["against"];
export interface Ground {
    against?: (from: Point, to: Point, width: number) => boolean;
    blocked?: string;
    difficult?: ReadonlySet<number>;
    relief?: Relief;
    /** Разметка на земле. Области, достающие до идущего, считаются отдельно в difficult. */
    painted?: ReadonlySet<number>;
    /** Клетки дороже трудной: сколько футов прибавить к каждому. С трудной местностью не складывается. */ dear?: ReadonlyMap<number, number>;
}
export interface Spot extends Point {
    squeezed?: true;
}
export interface Path {
    readonly at: Spot;
    readonly cost: number;
    readonly diagonals: number;
    /** Соседние клетки отличаются не больше чем на 1 по каждой оси. */
    readonly cells: Spot[];
    readonly previous?: Path;
}
export interface PathInput {
    /** width — обычное место существа, даже если оно сейчас протиснулось: тогда x и y указывают на узкий квадрат. */
    mover: Occupant & {
        squeezed?: true;
    };
    /** Уже отобраны: кого не видно, тех здесь нет. */
    others: readonly Occupant[];
    board: Board;
    ground?: Ground;
    /** Способ движения на данном участке. Бестелесность не переносит на иной план. */
    passage?: {
        incorporeal?: boolean;
        airborne?: boolean;
    };
    /** Известные клетки; нет поля — все. */
    open?: ReadonlySet<number>;
    /** Цена фута, 1 по умолчанию, см. moveRate. */
    rate?: number;
    /** В этот ход уже нечётное число диагоналей. */
    odd?: boolean;
    alternating?: boolean;
    /** Вне хода: чужие клетки не мешают идти и не дороже. Тело не пускает и тогда. */
    free?: boolean;
    /** false — учёт движения выключен. Стены, трудная местность, враги и испуг не считаются, рельеф считается. */
    checked?: boolean;
    waypoints?: readonly Point[];
    /** XGE RU, с. 59. В свой ход преследователь может идти только кратчайшим путём к цели. */
    pursue?: Space;
    /** На узком шаге обе клетки приходят с squeezed. */
    allowStep?: (from: Point, to: Point) => boolean;
    /** Разрешить протискивание. По умолчанию нет. */
    squeeze?: boolean;
    /** Чем плох шаг, если цена пути та же: удары по дороге. Складывается по шагам, сравнивается сразу после цены. Не меньше 0, нет — 0. */
    penalty?: (from: Point, to: Point) => number;
}
export interface PathPlan {
    /** Начало и точки маршрута допустимы. */
    readonly valid: boolean;
    /** Куда можно встать не дороже limit. Ключ coord(at). */
    within(limit: number): Map<string, Path>;
    /** Обычное положение, если достижимо, иначе узкое. Встать нельзя — undefined. */
    to(dest: Point): Path | undefined;
    canEnter(at: Point): boolean;
    /** Встать нельзя: место занято. */
    full(at: Point): boolean;
}
export declare const hostileSides: (a: Side, b: Side) => boolean;
/** Фигура не стоит поперёк стены, даже если внутренняя диагональ лишь касается её кончика. PHB RU, с. 192. */
export declare function spansWall(body: Space, board: Board, blocked?: string, relief?: Relief): boolean;
export declare function planPaths(input: PathInput): PathPlan;
/** Грань к4: север, юг, восток, запад. «Нашествие», XGE RU, с. 156. */
export declare const compass: readonly (readonly [number, number])[];
/** Проскочил бы наискось между двумя закрытыми клетками: стена стоит и по диагонали. */
export declare const slips: (closed: ReadonlySet<number>, { cols }: Pick<Board, "cols">, from: Point, to: Point) => boolean;
/** Прямая толчка (away) или притягивания: от середины from через середину me. Клетки после начальной, по 5 футов.
 *  Останавливается перед стеной, краем доски, занятой клеткой и closed. from при притягивании тоже занята. */
export declare function pushPath({ me, from, feet, away, board, blocked, busy, closed }: {
    me: Space;
    from: Space;
    feet: number;
    away: boolean;
    board: Board;
    blocked?: string;
    busy: readonly Space[];
    closed?: ReadonlySet<number>;
}): Point[];
/** Кого из сдвинутых разом двигать раньше: у кого передний край дальше по ходу. Толкают с дальнего, притягивают с ближнего,
 *  иначе следующий на той же прямой упрётся в того, кто ещё не ушёл. Путь каждого считают после того, как встал предыдущий. */
export declare function pushOrder<T>(list: readonly T[], spaceOf: (one: T) => Space, from: Space, away: boolean): T[];
