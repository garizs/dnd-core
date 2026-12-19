import { effectRoll, type Face } from "./dice.js";
import type { ExtraDamage } from "./items.js";
export declare function attackOutcome(natural: number, total: number, ac: number, critFrom?: number, criticalOnHit?: boolean): {
    hit: boolean;
    critical: boolean;
};
export interface Protection {
    immune?: boolean;
    resistant?: boolean;
    vulnerable?: boolean;
}
export declare function adjustedDamage(amount: number, flags: Protection): number;
type DamageRoll = NonNullable<ReturnType<typeof effectRoll>>;
export interface DamagePart {
    type: string;
    roll: DamageRoll;
}
export interface WeaponDamage {
    damage: string;
    damageType: string;
    extraDamage?: readonly ExtraDamage[];
}
/** Resolve one hit. The base expression already includes the ability modifier.
 * Never combine distinct types before defences or round same-type dice separately. */
export declare function rollWeaponDamage(weapon: WeaponDamage, face: Face, critical?: boolean): DamagePart[] | undefined;
export declare function applyDamageTypes(parts: readonly DamagePart[], defenses: ReadonlyMap<string, Protection>): {
    amounts: {
        type: string;
        raw: number;
        amount: number;
    }[];
    total: number;
};
/** Preserve individual groups for a client that animates a single damage roll. */
export declare function combinedRoll(parts: readonly DamagePart[]): DamageRoll;
export {};
