import { type Moment } from "./active.js";
import { type Area } from "./geometry/areas.js";
import { type Board, type Point, type Space } from "./geometry/grid.js";
import { type Relief } from "./geometry/relief.js";
import { type Occupant, type Ground, type Side } from "./geometry/path.js";
import { type Wall } from "./geometry/walls.js";
import type { Effects, Facts } from "./influence.js";
import type { ActiveEffect, Trait, Hazard, Mechanic, OnField, Placed, Stamp } from "./mechanic.js";
/** up — футы над землёй. */
export interface Walker extends Space {
    id: string;
    side?: Side;
    up?: number;
    ethereal?: true; /** Крошечный. */
    tiny?: true; /** Прицел видит только запрет. */
    noTeleport?: true;
}
/** Погибших в creatures нет. */
export interface FieldView {
    board: Board;
    walls: readonly Wall[];
    field: readonly OnField[];
    creatures: readonly Walker[];
    now: Stamp;
    effects: Effects;
    facts?: Facts;
    alternating?: boolean;
}
type Layout = Omit<FieldView, "effects"> & {
    effects?: Effects;
    lightPower?: (cell: Point) => {
        bright: number;
        dim: number;
    };
};
/** PHB RU, с. 235. Проходят вещи, уже находившиеся под куполом. Позднее полученное оружие,
 * заклинания и временные удары из карточек не дают права стрелять сквозь него. */
export declare function shotsInside(weapons: readonly {
    id: string;
    range?: unknown;
    spell?: boolean;
    card?: string;
    during?: string;
}[], acts?: readonly Mechanic[]): string[];
export declare const passesShot: (one: Pick<OnField, "shots">, who: string, weapon?: string) => boolean;
/** Зоны одного вида, наложенные друг на друга, бьют один раз. */
export declare const kindOf: (one: Pick<OnField, "rule" | "what" | "section">) => string;
/** 7.24. Точка области на пересечении линий видна, если видна хоть одна примыкающая клетка этой области. */
export declare const atOrigin: (at: Point, cells: readonly Point[]) => Point[];
/** Клетки при установке: area — готовая область прицела, cells — нарисованное или линия стены, иначе форма от at.
 *  undefined — своих клеток нет: аура идёт за хозяином, предмет стоит на at. То же, если форма не выбрана или ей нужна область
 *  прицела: конус, линия. Кольцо и стена точки возникновения не имеют, поэтому преграды их не режут. */
export declare function placeCells(what: Placed, q: {
    at: Point;
    area?: Area;
    cells?: readonly Point[];
    chosen?: Record<string, string>;
}, board: Board, walls: readonly Wall[]): Point[] | undefined;
/** Клетки near с той стороны стены, где лежит towards. */
export declare function sideCells(cells: readonly Point[], feet: number, towards: Point, board: Board): Point[];
/** Клетки стены по порядку: прямой — от её начала, кольца — по кругу. */
export declare function alongWall(cells: readonly Point[], { hollow, origin, angle }: Pick<Area, "hollow" | "origin" | "angle">): Point[];
/** Полоса у стены с названной стороны: «Огненная стена», PHB RU, с. 246. undefined — сторону не выбирают или её назвали клетками. */
export declare function facedCells(v: Layout, one: OnField): Point[] | undefined;
/** PHB RU, с. 232. Пустая полоса за краем карты не даёт принять этот край за твёрдую поверхность.
 * Учитываем только замкнувшиеся при установке стены клетки. На саму стену действует вытеснение. */
export declare function enclosure(v: Layout, cells: readonly Point[]): {
    caught: Walker[];
    out: (who: string, at: Space) => boolean;
};
/** Кого стена рассекла и куда вытеснила: ближайшее свободное место, своих на сторону хозяина, чужих на другую. Свободного нет — остаётся.
 *  Середина кольца, в котором стоит хозяин, — его сторона. PHB RU, с. 232, 234, 276. */
export declare function displaced(v: Layout, one: OnField): {
    who: string;
    to: Point;
}[];
/** TCE RU, с. 112. Выталкивает из предмета в ближайшее свободное место. Длина пути, а не цена движения.
 * Преграды заклинаний остаются. Ни само существо, ни предметы не обязаны быть открыты игрокам. */
export declare function insideObject(v: FieldView, mover: Occupant, others: Occupant[], hit: NonNullable<Trait["inObject"]>, relief?: Relief): "blocked" | {
    path: import("./geometry/path.js").Spot[];
    dice: string;
} | undefined;
/** Куда вытолкнет место того, кто в нём стоит: ближайшая свободная клетка снаружи. Снаружи и так — undefined. «Водяная сфера», XGE RU, с. 148. */
export declare function expelled(v: FieldView, uid: string, who: string): Point | undefined;
/** Куда встанет внутри тот, кого место схватило: его же клетка, если он весь внутри и никого там не держат, иначе ближайшая такая. undefined — тесно. */
export declare function enclosed(v: FieldView, uid: string, who: string): Point | undefined;
/** На кого место наехало, пока летело по прямой из before в after. Кого оно уже держит, те едут с ним. */
export declare function rammed(v: FieldView, before: OnField, after: OnField): Touch[];
/** Куски стены по порядку и хиты каждого: «Каменная стена», «Ледяная стена», PHB RU, с. 232, 234. Хвост короче куска — тоже кусок. */
export declare function piecesOf({ what: { panels, hp }, cells }: Pick<OnField, "what" | "cells">): OnField["pieces"];
/** Приказ укоротил стену с дальнего конца, см. Placed.frays. */
export declare function frayed(one: OnField): OnField | "gone";
/** Глухая стена для взгляда, области и удара: наружные стороны её клеток. Прозрачная закрывает всё, кроме взгляда. PHB RU, с. 276. */
export declare function shell(cells: readonly Point[], opaque: boolean): Wall[];
/** Стены без кусков, на месте которых пробит проход. Кусок пропадает, если проход по обе его стороны: по бокам прохода стена цела. */
export declare function pierced<W extends Wall>(walls: readonly W[], holes: readonly (readonly Point[])[], beside?: boolean): readonly W[];
/** PHB RU, с. 280. Проём хранится по концам отрезка. Индекс меняется при каждой правке стены. */
export declare const doorKey: ({ from, to }: Wall) => string;
/** PHB RU, с. 280. Рассеивание маскировки двери не снимает замок. */
export declare const locksDoor: (one: OnField, walls: readonly Wall[]) => boolean;
/** У выбранной клетки ровно одна закрытая дверь. Весь проём должен примыкать к области. */
export declare function doorIn(walls: readonly Wall[], area: readonly Point[], at: Point): string | undefined;
/** PHB RU, с. 236. Угол направлен от центра к активной стороне. У прежних врат стороны не выбирали. */
export declare function gateAngle({ what, chosen }: OnField): number | undefined;
/** Для входа нужно приближаться с активной стороны, для обзора достаточно быть с неё. */
export declare function facesGate(one: OnField, from: Space, to?: Space): boolean;
export declare function onFace(at: Point, angle: number | undefined, from: Space, to?: Space): boolean;
/** Выход должен зацепить проём любой клеткой фигуры. Для прежней записи без сторон сохраняем старые позиции. */
export declare function gateExits(one: OnField, width: number): Point[];
/** Непрозрачен сам проём со стороны входа. Стеной для движения он не становится. */
export declare function gateMist(field: readonly OnField[] | undefined, eye: Space): Wall[];
export declare const pairedGate: (one: OnField, field: readonly OnField[]) => OnField | undefined;
/** Один приказ меняет активную сторону обоих колец. */
export declare function turnGates(one: OnField, field: readonly OnField[]): {
    section?: {
        area: string;
        order: string;
        layer?: string;
        exclusive?: string;
        guards?: string[];
        door?: string;
    };
    uid: string;
    what: Placed;
    from?: string;
    rule?: string;
    since: Stamp;
    power: number;
    concentration?: string;
    firstBond?: string;
    firstDamage?: import("./mechanic.js").DamageBonus & {
        key: string;
    };
    dc?: number;
    at: Point;
    exit?: Point;
    cells?: Point[];
    cube?: {
        size: number;
        angle: number;
    };
    side?: Point[];
    loose?: true;
    burning?: {
        at: Point;
        since: Stamp;
    }[];
    missing?: {
        at: Point;
        round: number;
    }[];
    hp?: number;
    pieces?: {
        cells: Point[];
        hp: number;
    }[];
    budget?: number;
    on?: string;
    shots?: Record<string, string[]>;
    repels?: string[];
    exempt?: string[];
    known?: string[];
    secret?: true;
    ordered?: {
        turn: string;
        acts: string[];
    };
    entered?: {
        turn: string;
        who: string[];
    };
    chosen: {
        facing: string;
    };
}[] | undefined;
/** Стены карты вместе с теми, что поставили на поле, и без тех, что пробили. */
export declare const standingWalls: (walls: readonly Wall[], field: readonly OnField[] | undefined) => readonly Wall[];
/** Места, сквозь которые идёт линия между двумя существами: ни одна прямая от клетки к клетке их не минует. Стоящий внутри бьёт сквозь край.
 *  Оба внутри — нет. */
export declare function between(v: Pick<Layout, "board">, places: readonly {
    cells: readonly Point[]; /** Не стена, а ветер вокруг: мешает и тем, кто оба внутри. */
    around?: boolean;
}[], from: Space, to: Space): number[];
/** XGE RU, с. 147. Область меняет накрытые клетки, направленный луч — только пройденные.
 * Для больших фигур считаем так же, как для укрытия: есть свободная линия — луч стену минует. */
export type SpellPath = {
    area: readonly Point[];
} | {
    from: Space;
    to: Space;
};
export declare function crossedPart(board: Board, one: OnField, change: {
    type: import("./mechanic.js").DamageType;
    name: string;
    ac: number;
    hp: number;
    size: number;
    blocks: Placed["blocks"];
} | undefined, types: readonly string[], path: SpellPath): {
    left: Point[];
    part: {
        what: Placed;
        at: Point;
        cells: Point[];
        pieces: {
            cells: Point[];
            hp: number;
        }[] | undefined;
    };
} | undefined;
/** Что даёт цели стена между ней и тем, кто бьёт. Временные наложения, как insideEffects. */
export declare function behindEffects(v: Layout, from: Space, target: string): ActiveEffect[];
/** Стена, которая сносит стрелы на этом пути. PHB RU, с. 280. */
export declare const deflected: (v: Layout, from: Space, to: Space) => boolean;
/** PHB RU, с. 215. Расстояние проверяют после каждого шага хозяина и после перемещения самого предмета. */
export declare function outOfReach(v: Layout, one: OnField): boolean;
/** PHB RU, с. 280, XGE RU, с. 163. Части выбирают при наложении. Постановка не даёт новых
 *  ячеек и не продлевает исходный срок. Старые области без приказов остаются как есть. */
export declare const placedPart: (order: Mechanic) => {
    limit?: number;
    layer?: string;
    exclusive?: string;
    extend?: number;
    what: Placed;
} | undefined;
export declare function mayAddPart({ field, now }: Pick<Layout, "field" | "now">, one: OnField, order: Mechanic): boolean;
type Section = Pick<NonNullable<OnField["section"]>, "area" | "order" | "layer">;
/** Участки составной области считают дальность от ближайшей клетки, даже за поворотом.
 *  Продление начинается у заклинателя, который должен подойти сам. */
export declare const sectionRim: (what: Placed, cells: readonly Point[]) => readonly Point[] | undefined;
export declare function sectionOrigin({ at, cells }: Pick<Whence, "at" | "cells">, to: Point): Point;
export interface PartLimit {
    extend?: number;
    area: readonly Point[];
    taken: Point[];
    old: readonly Point[];
    origins?: Point[];
    floor?: true;
}
/** Для экрана учитываются только части, которые уже видны владельцу. */
export declare function partLimit(uid: string, area: readonly Point[], field: readonly {
    section?: Section;
    at: Point;
    cells?: readonly Point[];
}[], order: Mechanic): PartLimit | undefined;
/** Сплошной участок можно набрать из нескольких квадратов. Повтор старой клетки не касается
 *  стоящих в ней второй раз. У эффекта в точке центр внутри, сам эффект обрезается границей. */
export declare function partCells(limit: PartLimit, at: Point, cells: readonly Point[]): Point[];
export declare function addPart(v: Layout, one: OnField, order: Mechanic, at: Point, cells: readonly Point[]): {
    what: Placed;
    section: {
        area: string;
        order: string;
        layer?: string | undefined;
        exclusive?: string | undefined;
    };
    current: OnField | undefined;
    added: Point[];
    cells: Point[];
} | undefined;
/** На приказ остаются прежние срок, хозяин, Сл и клетки. Внутренняя область может не поместиться. */
export declare function switchedPlace(v: Layout, one: OnField, order: Mechanic, orders?: Mechanic[]): OnField | false | undefined;
/** Клетки места на доске: у сдвинутой к краю области часть клеток за ней. Аура — все клетки не дальше её размера от хозяина, до которых от него есть свободная линия (PHB RU,
 *  с. 204). Хозяина на сцене нет — пусто. */
export declare function fieldCells(v: Layout, one: OnField): Point[];
/** PHB RU, с. 226, 275. Смотрим на реальные клетки, в том числе у прежних мест без separate. */
export declare function sharesArea(v: Layout, rule: string, cells: readonly Point[]): boolean;
/** Полоса вокруг места или с выбранной стороны стены. Сквозь преграду она не достаёт, как и аура. Клетки самого места в неё входят. */
export declare function nearCells(v: Layout, one: OnField): Point[];
/** При постановке стена вытесняет всех на линии. Остальных касается только доступная высота. */
export declare function placementReaches(what: Placed, up: number): boolean;
/** Внутри ли: хоть одна клетка существа и высота. */
export declare function covers(v: Layout, one: OnField, who: Walker): boolean;
/** Касается ли место этого существа вообще. */
export declare function concerns(v: Layout, { what, exempt, from }: OnField, who: Walker): boolean;
/** PHB RU, с. 255. ГМ указывает, на что опирается область. На полу она тоньше, в воздухе без опоры опадёт. */
export type Support = "flat" | "anchored" | "loose";
export declare function supportOf({ what, loose }: OnField): Support | undefined;
export declare function supported(one: OnField, by: Support): OnField | undefined;
/** PHB RU, с. 255. У каждой горящей клетки свой срок. Повторное пламя не продлевает его. */
export declare function ignited(one: OnField, at: Point, now: Stamp): OnField | undefined;
/** PHB RU, с. 280. Разорванный или выгоревший участок восстанавливается отдельно.
 *  Рассеивание снимает место целиком, там восстанавливать уже нечего. */
export declare function redraw(one: OnField, cells: Point[], round: number, ended?: ReadonlyMap<string, number>): OnField;
export declare function weathered(one: OnField, m: Moment, skipTime?: boolean): OnField | "gone";
/** Откуда место действует по приказу. width 0 — точка на пересечении клеток. cells — считать от края этих клеток: см. Target.around. */
export interface Whence {
    part?: PartLimit;
    at: Point;
    width: number;
    cells?: readonly Point[];
    above?: true;
}
export declare function whence({ what: { cells: form, kind, above }, at }: Pick<OnField, "what" | "at">, cells: readonly Point[], around?: boolean): Whence;
/** Футы от места до существа и до точки области. */
export declare const feetFrom: ({ at, width, cells }: Whence, to: Space, alternating?: boolean) => number;
export declare const feetToPoint: ({ at, width }: Whence, to: Point, alternating?: boolean) => number;
/** Не закрыта ли цель стеной. Сверху и внутри самой области преграды не мешают. */
export declare function clearFrom({ at, width, cells, above }: Whence, to: Space, walls: readonly Wall[]): boolean;
/** Середина места: от неё и к ней сдвигает само место, а не хозяин. Точка области лежит на пересечении линий, вокруг неё четыре клетки. */
export declare function centreOf({ what, at, cells }: Pick<OnField, "what" | "at" | "cells">): Space;
/** PHB RU, с. 244. В начале хода хозяина место отходит от него по прямой. Кого оно накрыло, тот в него не входил.
 *  Стоит прямо на хозяине — направления нет, и оно остаётся на месте. */
export declare function drifted(v: Layout, one: OnField, aroundCorners?: boolean): OnField;
/** near — задела полоса вокруг места, а не оно само. */
export interface Touch {
    zone: string;
    who: string;
    by: "appear" | "step" | "enter" | "turnStart" | "turnEnd";
    near?: true;
    hazard: Hazard;
}
/** Шаг на 5 футов или телепортация закончились: v.creatures уже с новым местом, from — прежнее, up в нём — прежняя высота, если она
 *  менялась. started — где существо начало свой ход: за эту клетку уже ответило начало хода. Наезд ауры на существо сюда не попадает:
 *  считаются только касания того, кто сдвинулся, а своя аура идёт вместе с ним. field — поле с отметками входа. */
export declare function stepped(v: FieldView, who: string, from: Point & {
    up?: number;
}, how: "own" | "forced" | "teleport" | "gm", started?: Point): {
    touches: Touch[];
    field: OnField[];
};
/** Начало или конец хода того, кто стоит в месте. */
export declare function boundary(v: FieldView, who: string, at: "turnStart" | "turnEnd"): Touch[];
/** TCE RU, с. 24. Взрыв в конце того хода, на котором поставили фигуру, в том числе чужого. */
export declare const burstsAt: (v: Layout, who: string) => {
    uid: string;
    from: string | undefined;
    hazard: Hazard;
    targets: string[];
}[];
/** PHB RU, с. 252. При входе срабатывает вся область вокруг самого места. Включая тех, кто не может запустить её. */
export declare function burstOnEntry(v: FieldView, one: OnField, touch: Touch, tags?: Mechanic["tags"]): {
    targets: string[];
    hazard: {
        check: import("./mechanic.js").Check | undefined;
        outcome: Partial<Record<"always" | "crit" | "fail" | "hit" | "miss" | "success", import("./mechanic.js").Effect[]>>;
    };
} | undefined;
/** Место появилось на существах. Срабатывает, только если так написано: «Огненная стена». */
export declare function appeared(v: FieldView, zone: string): Touch[];
/** Наложения с leave, чьё условие кончилось: вышел из зоны, отошёл от предмета дальше 5 футов или от схватившего дальше его
 *  досягаемости. Существа или места нет — тоже кончилось. */
export declare function strayed(v: FieldView): string[];
/** Что даёт стояние внутри: while зон. Временные наложения, их не хранят и в журнал не пишут. */
export declare function insideEffects(v: Layout): ActiveEffect[];
/** Место сработало: на одно срабатывание меньше. undefined — это было последнее. «Силок», XGE RU, с. 164. */
export declare const charged: (one: OnField) => OnField | undefined;
/** Знает ли о месте. Незамаскированное видят все. */
export declare const knows: (one: OnField, who: string) => boolean;
/** Скрытое место задело героя или остановило его: теперь это обычное место, его видят все. Решение владельца от 26 декабря. */
export declare function revealed(one: OnField): OnField;
/** Защита призвавшего остаётся на месте призыва. Только призванный отряд не входит и не атакует стоящих внутри. XGE RU, с. 161. */
export type ProtectedSites = readonly Pick<OnField, "repels" | "cells">[];
export declare function repelled(field: ProtectedSites | undefined, by: string, target: Space): boolean;
/** Закрыт ли этому существу проход в место, которое не пускает не всех. Кто уже внутри, того оно не держит. */
export declare const bars: (v: Layout, one: OnField, who: Walker) => boolean;
/** PHB RU, с. 236. «Магический круг» наоборот. XGE RU, с. 163. Хранители не покидают область. */
export declare const keeps: (v: Layout, one: OnField, who: Walker) => boolean;
/** Личный запрет действует и для перемещения внутри области до успешного спасброска. PHB RU, с. 275. */
export declare const boundHere: (one: OnField, who: string, effects?: Effects) => boolean;
/** Телепортацию сюда не пускает место, см. Placed.anchors. На экране источник запрета может быть неизвестен. */
export declare const anchored: (v: Layout, who: string, from: Space, end: Space) => OnField | true | undefined;
/** Хозяин шагнул и накрыл того, кого его место не пускает: оно на этом кончается. */
export declare const overrun: (v: Layout, owner: string, from: Point) => string[];
/** Клетки для пути и взгляда, номер y * cols + x. viewer — без замаскированного, о чём он не знает. Трудная местность и преграда ниже
 *  летящего ему не мешают, а трудная местность — и тому, кого место не касается. */
export declare function groundOf(v: Layout, viewer?: string, /** Кого двигают: ему закрыто и то, о чём он не знает. */ moved?: string | undefined): {
    difficult: Set<number>;
    dear: Map<number, number>;
    dim: Set<number>;
    heavy: Set<number>;
    closed: Set<number>;
    against?: Ground["against"];
};
/** Свет, который дают сами места, и темнота, которую он не берёт. «Дневной свет», «Тьма», PHB RU, с. 222 и 284. */
export declare function lightOf(v: Layout): {
    bright: Set<number>;
    dim: Set<number>;
    dimOnly: Set<number>;
    dark: Set<number>;
};
/** Что светит само, с каждой своей клетки: «Пылающий шар», «Пляшущие огоньки», PHB RU, с. 257 и 269. */
export declare const glows: (v: Layout) => {
    bright: number;
    dim: number;
    at: {
        x: number;
        y: number;
    };
    power: number;
}[];
/** Кого место бьёт само в начале хода хозяина: ближайший враг, до которого оно достаёт, при равенстве первый в списке. «Верный пёс», PHB RU, с. 213. */
export declare function hunted(v: FieldView, one: OnField): string | undefined;
/** Чей свет или чью тьму гасит только что появившееся место: круг не выше названного, области пересекаются. Решает и то, что стояло раньше:
 *  свет заклинания 2 круга не загорится во «Тьме». */
export declare function quelled(v: Layout, fresh: OnField): string[];
/** Чей срок вышел на этой границе хода, по времени, после боя. */
export declare function fieldEnds(field: readonly OnField[], m: Moment): string[];
/** Прошло время без ходов: перемотка, отдых. */
export declare function fieldOutlived(field: readonly OnField[], now: Stamp): string[];
/** Бой кончился: уходит всё со сроком до минуты включительно. */
export declare function fieldAfterFight(field: readonly OnField[]): string[];
/** Держится на этих концентрациях. */
export declare const heldPlaces: (field: readonly OnField[], concentrations: readonly string[]) => string[];
export {};
