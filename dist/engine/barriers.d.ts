import type { Zone } from "../skills/kit/index.js";
import { type Casting, type Signal } from "./frame.js";
import type { Run } from "./runtime.js";
import type { Id, Place, Point } from "./world.js";
/** Сечение пути или луча с местом. Учитываем и промежуточные клетки:
 * если оба конца снаружи, между ними всё ещё может стоять преграда. */
export declare function crossesZone(r: Run, a: Place, from: Point, to: Point): boolean;
/** Клетки места, по которым прошло заклинание: луч берёт первую на пути, взрыв все накрытые. */
export declare function sweptCells(r: Run, a: Place, casting?: Casting): Point[];
type Block = NonNullable<Zone["blocks"]>[number];
export declare function letsThrough(r: Run, a: Place, z: Zone, who: Id, how: Block, movement?: Signal["movement"]): boolean;
/** PHB 226, 232. Отсюда не уйти на другой план. Запрет лишь не пускает внутрь. */
export declare function planeLocked(r: Run, who: Id): boolean;
/** PHB 230, 243, 249. Волшебную тьму перебивает волшебный свет не ниже её круга, прочий в ней гаснет. */
export declare const shines: (light: {
    origin: string;
    slot: number;
}, dark: {
    origin: string;
    slot: number;
}) => boolean;
export declare function barrier(r: Run, how: Block, who: Id, from: Point, to: Point, signal?: Signal): boolean;
export declare function zoneCover(r: Run, who: Id, from: Point, to: Point): number;
export {};
