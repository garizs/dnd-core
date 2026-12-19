import type { CharacterBuild as Character } from "./model.js";
import { type Ability } from "./catalog.js";
export declare const AASIMAR = "aasimar-mpmm";
export declare const REVELATION = "mpmm-celestial-revelation";
export declare const WINGS = "mpmm-radiant-soul";
export declare function aasimarBonuses(c: Character): Partial<Record<Ability, number>>;
export declare function revelationChoice(c: Character, options: string[] | null): string | undefined;
export declare function raceSize(c: Character, race?: import("./catalog.js").Race): string | undefined;
export declare function revelationAction(card: import("./acts.js").ActCard): "damage" | "end" | "start" | undefined;
