import type { AttackInfo } from "../derive.js";
import { Run } from "./runtime.js";
import type { Actor, World } from "./world.js";
/** Показ оружия вне боя. Проверка выполняется в режиме просмотра, без грани и без цены.
 * Состав оружия, способ держать его и владение уже определены при сборке тела. */
export declare function armRows(run: Run, u: Actor): {
    attacksPerAction: number;
    attacks: AttackInfo[];
    critFrom: number;
};
/** PHB 192. При правке персонажа после начала Атаки не возвращаются
 * сделанные удары. Увеличившийся предел ждёт следующей Атаки. */
export declare function carryAttacks(w: World, next: Actor): void;
/** XGE 167. При ударе этим оружием важно реальное освещение жертвы
 * до того, как зрение наблюдателя сделает тусклый свет ярким. */
export declare function showStrikeLight(book: import("./book.js").Book, u: Actor | undefined, effects: readonly import("./world.js").Active[]): boolean;
