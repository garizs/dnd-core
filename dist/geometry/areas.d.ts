import { type Board, type Point, type Space } from "./grid.js";
import { type Wall } from "./walls.js";
/** Область: origin — пересечение линий сетки, размеры в футах, угол по часовой стрелке от востока. */
export interface Area {
    kind: "cone" | "cube" | "sphere" | "cylinder" | "line";
    origin: Point;
    size: number;
    width: number;
    angle: number;
    /** Огибает углы: «Огненный шар», «Тьма». */
    aroundCorners?: boolean;
    /** Стены не помеха: область их пробивает. */
    through?: true;
    /** Только край круга толщиной в клетку: стена кольцом или куполом. PHB RU, с. 246, 276. */
    hollow?: true;
    /** Точка лежит на преграде: клетка у этой точки со стороны заклинателя. В тесном углу это ближайшая, откуда точка видна. */
    near?: Point;
    /** Откуда куб или линия расходится на самом деле, если не из точки: ставит только aimArea, см. faceSource. */
    from?: Point;
}
/** Вершины фигуры, у круга пусто. Ширина конуса равна расстоянию от точки. У куба и линии точка лежит где угодно на ближней стороне,
 *  поэтому они ложатся по клеткам. Куб стоит вдоль сетки, а при нечётной стороне сдвинут на полклетки туда, куда клонится угол.
 *  Линия в нечётное число рядов идёт через середину своей первой клетки: той из четырёх у точки, куда смотрит угол, а при угле
 *  ровно вдоль сетки — следующей по часовой стрелке. В чётное — прямо от точки. PHB RU, с. 204. */
export declare function areaPolygon({ kind, origin, angle, size, width }: Area): Point[];
/** Размеры на сетке в футах, в том числе область меньшего размера по выбору героя. */
export declare const allowedSize: (size: number, max: number, variable?: boolean, min?: number) => boolean;
/** PHB RU, с. 81. Вся выбранная местность должна быть в пределах досягаемости. */
export declare const withinReach: (from: Space, area: Area, reach: number, alternating?: boolean) => boolean;
/** PHB RU, с. 81. Сторона области и наибольшее изменение рельефа, оба в футах. */
export declare const terrainChange: (size: number, terrain: {
    change: number;
}) => number;
/** Середина куба от его точки. */
export declare function cubeMiddle(size: number, angle: number): Point;
/** Угол того же куба от точки к его середине: разные углы одного куба сходятся в один. */
export declare function cubeAngle(size: number, angle: number): number;
type Laid = Pick<Area, "origin" | "angle">;
/** Поле, где целятся. Без него преграды не учтены. */
export interface AimField {
    walls: readonly Wall[];
    board: Board;
}
/** Куб от существа: точка на пересечении сетки у его края, самого существа внутри нет. Куб стоит с той стороны, где to, а вдоль неё
 *  его середина ближе всего к лучу на to. Закрыла преграда клетку под to — берётся ближайшее положение, откуда она открыта. PHB RU, с. 204. */
export declare function cubeFrom({ x, y, width }: Space, size: number, to: Point, field?: AimField): Laid;
/** Тот же куб в одной записи на всех: по ней не узнать, с какой стороны его ставили. */
export declare function plainCube<T extends Area>(area: T): T;
/** Куб на расстоянии: его середина ближе всего к to, а если до клетки под to оттуда не достать, он сдвинут, пока она не откроется.
 *  Записан от той стороны, что ближе к существу: от неё и считают дальность. */
export declare function cubeAt(space: Space, size: number, to: Point, field?: AimField, reach?: number): Laid;
/** Линия, которая начинается под from и идёт на to, от клетки к клетке. Показали одну и ту же — остаётся угол angle. */
export declare function lineBetween(width: number, from: Point, to: Point, angle: number): Laid;
/** Стена на расстоянии: середина под to, сама поперёк взгляда существа, вдоль сетки или по диагонали. turn — на сколько восьмых повернули.
 *  Не помещается у края доски — съезжает вдоль себя. */
export declare function wallAcross({ x, y, width: side }: Space, { size, width }: Pick<Area, "size" | "width">, to: Point, turn?: number, board?: Board): Laid;
/** Футы до ближайшей клетки стены: в пределах дистанции должна быть хоть одна её точка, PHB RU, с. 246. */
export declare const feetToWall: (from: Space, area: Area, board: Board, alternating?: boolean) => number;
/** Линия на расстоянии от существа: начинается под to и смотрит от него. */
export declare function lineAway({ x, y, width: side }: Space, width: number, to: Point, angle: number): Laid;
/** Линия от существа: точка на пересечении сетки у его края, самого существа внутри нет. Середина линии проходит через клетку под to
 *  и ближе всего к середине существа. Закрыла преграда эту клетку — берётся ближайшая линия, откуда она открыта. PHB RU, с. 204. */
export declare function lineFrom(space: Space, { size, width }: Pick<Area, "size" | "width">, to: Point, field?: AimField): Laid;
/** Клетки области по строкам, преграды не учтены. */
export declare function areaCells(area: Area, { cols, rows }: Board): Point[];
/** Клетки, до которых область доходит. Нет свободной линии от точки — клетка не задета, стекло тоже преграда. PHB RU, с. 204. */
export declare function effectCells(walls: readonly Wall[], area: Area, board: Board): Point[];
/** Клетки фигуры, до которых от её начала from есть прямая, а огибающая углы дотекает и дальше. PHB, с. 204. */
export declare function spreadCells(walls: readonly Wall[], cells: Point[], from: Point, board: Board, aroundCorners?: boolean): Point[];
/** Клетка заклинателя со свободной линией до точки, ближайшая к ней; нет такой — undefined. Стекло преграждает. PHB RU, с. 204. */
export declare function sourceCell(walls: readonly Wall[], caster: Space, origin: Point): Point | undefined;
/** Область от заклинателя с учётом преград: у куба и линии выбрана точка на грани, у прочих на преграде поставлена near.
 *  Нет свободной линии до точки — undefined. Без board клетки за дальним краем поля считаются открытыми. */
export declare function aimArea(walls: readonly Wall[], caster: Space, area: Area, board?: Board): Area | undefined;
/** То же, что aimArea, но точка за преградой переносится перед неё. PHB RU, с. 204. */
export declare function placeArea(walls: readonly Wall[], caster: Space, area: Area, board: Board): {
    area: Area;
    moved: boolean;
};
export {};
