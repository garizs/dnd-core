import type { Actor } from "./world.js";
/** PHB 101. В файле v1 свободные созданные ячейки уже включены в таблицу
 * общих максимумов. Пометка определяет только их срок, она не даёт новых. */
export declare function readCreatedSlots(u: Actor, character: unknown): void;
export declare function saveCreatedSlots(file: {
    resourceEffects?: {
        createdSlots?: number[];
    };
}, u: Actor): boolean;
export declare function addSlot(u: Actor, level: number): void;
export declare function spendSlot(u: Actor, level: number, count: number, created: boolean): void;
export declare function expireSlots(u: Actor): void;
