import { type At } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Give, type Sum } from "./signs.js";
import { type Area, type Command, type Id, type Price, type Use, type World } from "./world.js";
export interface Targeting {
    kind: "self" | "target" | "point" | "area" | "cells" | "path" | "object" | "either";
    min?: number;
    max?: number;
    repeat?: boolean;
    range?: number;
    long?: number;
    strike?: true;
    /** Предмета нет на карте фигурой, можно указать его клетку. */
    loose?: true;
    touch?: true;
    shares?: number;
    origin?: import("./world.js").Point;
    shape?: Area;
    targets?: Id[];
    spare?: boolean | number;
    direction?: boolean;
    fromSelf?: boolean;
    free?: boolean;
}
export interface Card {
    help?: true;
    id: string;
    actor: Id;
    by: Id;
    command: Use;
    name: string;
    part?: string;
    art?: string;
    weapon?: string;
    icon?: {
        baseId?: string;
        magicId?: string;
        damage?: string;
    };
    category: "attack" | "skill" | "spell" | "item" | "common" | "effect" | "creature";
    level?: number;
    costs: Price[];
    aim: Targeting;
    reason?: string;
    /** «Засада»: места на карте, где можно спрятаться, кстати. */
    hides?: true;
    /** Что даёт: удар, спасбросок, урон, знаки наложения. */ gives?: Give[];
}
export interface Outlook {
    id: Id;
    chance: number | null;
    bonus: number | null;
    dc: number | null;
    adv?: boolean;
    dis?: boolean;
    /** Почему кость такая: только то, что смотрящему и так известно. */ why?: string[];
    /** Укрытие цели: прибавка к КД и спасброску Ловкости. */ cover?: 2 | 5;
}
export interface Forecast {
    legal: boolean;
    reason?: string;
    costs: Price[];
    targets: Outlook[]; /** Удар по клетке вслепую: есть ли там кто, не сказано. */
    dis?: true;
    why?: string[]; /** Прибавки к урону по единственной цели. */
    extra?: Sum[];
}
export declare function targeting(f: Frame, at?: At | undefined): Targeting;
/** Одна карточка на назначаемое действие и ступень ячейки. Размер расхода может уточняться вопросом. */
export declare function cards(world: World, id: Id, outside?: boolean | "scene"): Card[];
export declare function forecast(scene: World, command: Extract<Command, {
    type: "attack" | "use";
}>): Forecast;
