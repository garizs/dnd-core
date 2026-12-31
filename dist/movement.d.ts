import type { Dice, Mechanic, Mod } from "./mechanic.js";
/** Цена фута: 1 и ещё по одному за каждую причину. Трудную местность добавляет поиск пути, шаг протиснувшись — тоже он,
 *  поэтому в planPaths с squeeze цена идёт без squeezed. PHB RU, с. 182, 190–192. */
export declare const moveRate: (m: {
    prone?: boolean;
    squeezed?: boolean; /** Лезет или плывёт без своей скорости. */
    slow?: boolean;
}) => number;
/** Встать — половина скорости, вниз до целого. PHB RU, с. 7, 190–191. */
export declare const standCost: (speed: number, quick?: boolean) => number;
/** При скорости 0 не встать. PHB RU, с. 190–191. */
export declare const canStand: (speed: number, spent: number, budget: number, quick?: boolean) => boolean;
/** Прыжок в футах: с разбега 10 футов или с места. Деление вниз, меньше 0 не бывает. PHB RU, с. 7, 182. */
export declare function jump(strength: number, run: boolean, mods?: readonly Mod[]): {
    long: number;
    high: number;
};
/** 1к6 за каждые полные 10 футов, не больше 20к6. PHB RU, с. 183. */
export declare function fall(feet: number, protection?: Mechanic): {
    dice: Dice;
    type: "bludgeoning";
};
/** Ничком падает тот, кто получил урон от падения. PHB RU, с. 183. */
export declare const fallsProne: (damage: number) => boolean;
import { type Point, type Space } from "./geometry/grid.js";
import { type ProtectedSites } from "./field.js";
export interface Guard extends Space {
    id: string;
    /** Досягаемость каждой ближней атаки, футы. */
    reaches: readonly number[];
}
export interface Exit {
    id: string;
    reach: number;
    from: Point;
    to: Point;
}
/** Первый выход из каждой досягаемости. Удар идёт прямо перед выходом, из клетки from. Проход внутри досягаемости не считается.
 *  cells — левая верхняя клетка идущего на каждом шаге, первая из них начальная. PHB RU, с. 195. */
export declare function exits(guards: readonly Guard[], mover: Space, cells: readonly Point[], alternating?: boolean, protectedSites?: ProtectedSites): Exit[];
import type { ActiveEffect } from "./mechanic.js";
export declare const fleeing: (effects?: readonly ActiveEffect[]) => {
    from: string | undefined;
    feet: number;
    reason: string;
}[];
/** Кто не отходит по своей воле. */
export declare const leashes: (effects?: readonly ActiveEffect[]) => {
    from: string | undefined;
    feet: number;
}[];
