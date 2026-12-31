import type { ItemEffect } from "../catalog.js";
export type { ItemEffect, ItemMod } from "../catalog.js";
export declare const thingCounters: ReadonlySet<string>;
export declare const itemCaption: (id: string) => {
    name: string;
    counter: string | undefined;
    source: {
        book: string;
        page: number | undefined;
    };
} | undefined;
export declare const ITEM_BASE: Record<string, string>;
export declare const cursedItems: {
    readonly "armor-of-vulnerability": 159;
    readonly "berserker-axe": 208;
    readonly "demon-armor": 158;
    readonly "shield-of-missile-attraction": 213;
};
export declare const ITEM_BASE_WEAPON: Record<string, string>;
export declare const ITEM_EFFECTS: Record<string, ItemEffect>;
