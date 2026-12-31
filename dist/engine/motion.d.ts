import { type Step, type Way } from "../skills/kit/index.js";
import { type Frame, type Signal } from "./frame.js";
import { type Run } from "./runtime.js";
import { type Actor, type Id, type Point } from "./world.js";
/** В-1, В-56. Владелец может задать привычку. Иначе бережём реакцию для
 * доступного заклинания. Та же функция определяет метку в личном виде. */
export declare function chaseHabit(r: Run, u: Actor): "auto" | "ask";
interface ExtraMove {
    left: number;
    explore?: true;
    debit?: true;
}
export declare function step(r: Run, u: Actor, to: Point, how: Signal["movement"], way: Way, mayStop: boolean, quiet?: boolean, extra?: ExtraMove, passing?: boolean): boolean;
export declare function walk(r: Run, id: Id, p: Point, way?: Way, quiet?: boolean, path?: readonly Point[], extra?: ExtraMove): void;
type Collision = NonNullable<Extract<Step, {
    do: "move";
}>["collision"]>;
/** PHB 251. Оболочку катят вместе с тем, кто внутри: прямо к точке и до первой преграды. */
export declare function carry(r: Run, u: Actor, to: Point): void;
/** Стена, предмет или другое существо на клетках фигуры. */
export declare function crowded(r: Run, u: Actor, at: Point): boolean;
/** Движение вдоль прямой. Карта проверяет только очередную клетку:
 * стена в конце линии не отменяет уже доступную часть пути. */
export declare function forceAlong(r: Run, u: Actor, to: Point, impact?: {
    f: Frame;
    spec: Collision;
}): boolean;
export declare function move(f: Frame, d: Extract<Step, {
    do: "move";
}>, selection?: Frame): void;
export {};
