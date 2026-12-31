import type { OnField } from "../mechanic.js";
import type { Part } from "../skills/kit/index.js";
import { type Run } from "./runtime.js";
import type { Area, Id, Manual, Place, Point, World } from "./world.js";
type Moment = "step" | "turnStart" | "turnEnd";
export interface Site {
    key: Id;
    at: Point;
    area: Area;
    exempt?: readonly Id[];
    rough: boolean;
    wall: boolean;
    hidden: boolean;
    parts: Partial<Record<Moment, Part>>;
    manual?: Part;
}
/** Правила 14.1 и 14.6. Ловушке без turnStart не приписываем второй удар.
 * При повторном открытии пересобираем те же ключи наложений из записи сцены. */
export declare function withSites(world: World, field: readonly OnField[]): World;
export declare function withinSite(r: Run, site: Site, who: Id, at?: Point): boolean;
export declare function remainsInside(r: Run, key: Id, who: Id): boolean;
export declare function reveal(r: Run, who: Id, site: Site): boolean;
export declare function encounter(r: Run, who: Id, edge: Moment): boolean;
export declare function trigger(r: Run, who: Id, key: Id): void;
export declare function editZone(r: Run, d: Extract<Manual, {
    op: "zone";
}>): void;
/** Место, нарисованное по клеткам, переезжает вместе с ними. */
export declare function shiftTo(zone: Place, at: Point): void;
export declare const placeCells: (zone: Place) => {
    x: number;
    y: number;
}[];
export declare function hitZone(r: Run, zone: Place, hit: {
    amount: number;
    damageType?: string;
    at?: Point;
}): number;
export {};
