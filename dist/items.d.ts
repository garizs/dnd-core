import type { ActiveEffect } from "./mechanic.js";
import type { InvItem } from "./model.js";
type Copy = Pick<InvItem, "uid" | "magicId" | "baseId" | "attuned" | "qty">;
export declare const cursed: (item: Copy) => item is Copy & {
    magicId: string;
};
/** PHB RU, с. 278. Носитель выбирает одну из своих копий, связанных с ним в момент наложения. */
export declare function boundCopies(bag?: readonly Copy[]): Record<string, string>;
export declare function unbinds(effects: readonly ActiveEffect[] | undefined, on: string, item: Copy): ActiveEffect | undefined;
/** Отсутствие изменения, отказ или номер единственного израсходованного разрешения. */
export declare function attunementChange(before?: readonly Copy[], after?: readonly Copy[], effects?: readonly ActiveEffect[], on?: string): string | false | undefined;
export declare function itemFormula(text: string): string;
export declare function validItemDice(text: string): boolean;
export declare const damageTypes: readonly ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
export declare const MAX_EXTRA_DAMAGE = 5;
export type DamageType = typeof damageTypes[number];
export type ExtraDamage = {
    dice: string;
    type: DamageType;
};
export interface WeaponStats {
    magical?: boolean;
    attackBonus?: number;
    damageBonus?: number;
    extraDamage?: readonly ExtraDamage[];
}
export declare function weaponModifiers(stats: WeaponStats | undefined, active: boolean, magic: boolean, preset?: number): {
    attackBonus: number;
    damageBonus: number;
    magical: boolean;
    extraDamage: readonly ExtraDamage[];
};
export declare function weaponDie(base: string, martialDie?: number | null, custom?: boolean): string;
export declare function weaponAbilityDamage(mod: number, offHand: boolean, fightingStyle: boolean): number;
export {};
