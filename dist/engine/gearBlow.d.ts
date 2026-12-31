import { type Mod } from "../skills/kit/index.js";
import { type Blow, type Frame } from "./frame.js";
import type { Run } from "./runtime.js";
import type { Actor, Weapon } from "./world.js";
/** Оружие даёт сама способность. У него нет строки описи, и оно исчезает,
 * как только исчезает соответствующий модификатор или занята нужная рука. */
export declare function issuedWeapons(r: Run, u: Actor, follow?: readonly string[], created?: string): Weapon[];
type Rule = Extract<Mod, {
    m: "weapon";
}>;
export declare function fits(f: Frame, b: Blow, which: Rule["which"]): boolean;
/** Новая копия на каждый удар. Основание оружия не меняется при просмотре,
 * временные свойства снимаются вместе с их источниками. */
export declare function equip(f: Frame): void;
export {};
