import { type Form, type FromBook, type Step } from "../skills/kit/index.js";
import { type Template } from "./book.js";
import { type Frame } from "./frame.js";
import { type World, type Actor, type Body, type Id, type Life, type Point, type Shapechange } from "./world.js";
import { Run } from "./runtime.js";
type Filter = NonNullable<Form["from"]> & Partial<FromBook>;
export declare function forms(f: Frame, filter: Filter): Template[];
/** У смены внешности нет второго запаса хитов. При обратной смене сохраняются
 * полученные раны и результат спасбросков, включая смерть в этом облике. */
export declare function restore(r: Run, a: Shapechange): void;
export declare function transform(f: Frame, d: Extract<Step, {
    do: "form";
}>): void;
/** PHB 191. Пройти сквозь дружественное существо можно. Закончить
 * на нём путь по своей воле нельзя. Реакция или ловушка может прервать шаг. */
/** Входит ли в чужое место своим умением: рой и стихия в нём и остаются, полурослик и призрак только проходят (SRD 5.1, с. 5, 305–307, 308, 337, 389). */
export declare const entering: (r: Run, id: Id, other: Id, passing?: boolean) => boolean;
export declare function freeSpot(r: Run, p: Point, u: Actor, passing?: boolean): boolean;
/** Какого размера тела встают на названное место: призванный или сам переносящийся. Выбор существа ещё впереди — размеров несколько. */
export declare function landing(f: Frame, steps?: readonly Step[] | undefined): number[];
/** Помещается ли тело такой стороны, начиная с этой клетки. Тот, кто переносится сам, себе не мешает. */
export declare function roomAt(f: Frame, p: Point, width: number): boolean;
export declare function summon(f: Frame, d: Extract<Step, {
    do: "summon";
}>): void;
/** Кто сейчас отдаёт распоряжения фигуре. Управление, данное эффектом,
 * пропадает вместе с этим эффектом. Возвращаем одно звено цепочки. */
export declare function controllerOf(world: World, id: Id): string | undefined;
export declare function order(f: Frame, d: Extract<Step, {
    do: "order";
}>): void;
/** В снимке раздельно лежали обычные хиты и запас облика. Само превращение повторно не применяем. */
export declare function importForm(who: Actor, t: import("./book.js").Template, def: Form, hp: number, maxHp: number): {
    into: string;
    before: Body & Life;
};
export {};
