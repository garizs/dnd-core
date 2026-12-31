import type { CharacterBuild as Character } from "./model.js";
import { type Ability } from "./catalog.js";
export declare const AASIMAR = "aasimar-mpmm";
export declare const REVELATION = "mpmm-celestial-revelation";
export declare const WINGS = "mpmm-radiant-soul";
export declare function aasimarBonuses(c: Pick<Character, "raceId" | "raceBonusChoice">): Partial<Record<Ability, number>>;
export declare function revelationChoice(c: Pick<Character, "choices">, options: string[] | null): string | undefined;
export declare function raceSize(c: Character, race?: import("./catalog.js").Race): string | undefined;
