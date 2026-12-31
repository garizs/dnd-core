import type { CreatureType } from "./mechanic.js";
type Is = (x: unknown) => boolean;
export declare const creatureTypes: readonly CreatureType[];
/** Всё ли внутри рецепта названо словами модели. Общую форму рецепта до этого проверяет isMobRecipe. */
export declare const isExactRecipe: Is;
export {};
