import { type Cond, type Holdable, type Spell, type SpellFilter } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Actor, type Item } from "./world.js";
/** Это о чужом видно без его листа: жив ли, лежит ли, когда умер. */
export declare const evident: (c: Cond) => boolean;
export declare const testAll: (f: Frame, list?: readonly Cond[]) => boolean;
export declare const holds: (f: Frame, i: Item, what: readonly Holdable[]) => boolean;
export declare function spellMatches(f: Frame, spell: Spell | undefined, is: SpellFilter, slot?: number): boolean;
export declare function straightRun(u: Actor, target?: Actor): number;
