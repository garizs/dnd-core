import { type Action, type Book } from "./book.js";
import type { Growth } from "./heroBuild.js";
import type { InvItem } from "../model.js";
import { type Actor, type Item, type Scores, type Weapon } from "./world.js";
export declare const ammoType: Readonly<Record<string, string>>;
export declare function ammoFor(u: Actor, w: Weapon): {
    id: string;
    ref: string | undefined;
    name: string;
    magic: boolean | undefined;
    bonus: number;
}[] | undefined;
export type Shot = NonNullable<ReturnType<typeof ammoFor>>[number];
export type GearInput = Omit<InvItem, "custom"> & {
    custom?: InvItem["custom"];
    own?: {
        name?: string;
        weight?: number;
    };
};
export declare function weaponDice(expr: string | null): Pick<Weapon, "dice" | "flat">;
export declare function gearOf(raw: readonly GearInput[], owner: string, scores: Scores, trained: readonly string[], holder?: {
    book: Book;
    c: Growth;
}): Item[];
/** Вещи, которые есть у владельца с самого умения. Если в записи описано изготовление, готовая вещь
 * получает те же свойства, что и сделанная в игре. Повторный вызов второй вещи не даёт. */
export declare function giveItems(owner: Actor, entries: readonly (Action | undefined)[], book?: Book, kin?: string | undefined): void;
export declare const ownItems: (owner: Actor, book: Book) => void;
export declare const replica: (id: string) => string | undefined;
/** TCE 20–24. Устройство с собственным запасом использует его книжный максимум. */
export declare function infusionCharges(book: Book, id: string): number;
