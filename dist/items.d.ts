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
