import { effectRoll, type Face } from "./dice.js";
import type { Dice } from "./mechanic.js";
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
/** PHB RU, с. 261. Урон, который не опускает ниже 1 хита, снимает не больше, чем есть сверх него. */
export declare function sparing<T extends {
    amount: number;
}>(parts: readonly T[], health: {
    current: number;
    temp?: number;
}, form?: number): T[];
export interface DamagePart {
    type: string;
    roll: DamageRoll;
}
/** PHB RU, с. 196, 216. У одновременных снарядов общий бросок. Число попаданий меняет
 * урон перед защитами, не грани и не число костей в запросе к игроку. */
export declare const projectileDamage: (amount: number, hits: number) => number;
export declare const projectileParts: (parts: DamagePart[], hits: number) => DamagePart[];
export interface WeaponDamage {
    damage: string;
    damageType: string;
    extraCritical?: string;
    extraDamage?: readonly (ExtraDamage & {
        apart?: true;
    })[];
}
/** Части одного удара. Дополнительный урон после удара (apart) не удваивается при крите. */
export type Hurt = {
    dice: string;
    type: string;
    maximum?: Dice;
    from?: string;
    extraCritical?: string;
    apart?: true;
};
export declare const weaponOf: ([first, ...rest]: readonly Hurt[]) => WeaponDamage;
/** Resolve one hit. The base expression already includes the ability modifier.
 * Never combine distinct types before defences or round same-type dice separately. */
export declare function rollWeaponDamage(weapon: WeaponDamage, face: Face, critical?: boolean, again?: {
    upTo: number;
    seen?: (face: number) => void;
}): DamagePart[] | undefined;
/** Часть урона снята до защит: вычет ауры, магическая преграда. С какого типа начать, решает стол, иначе по порядку частей. */
export declare function absorb<T extends {
    type: string;
    amount: number;
}>(parts: readonly T[], available: number, first?: string, types?: readonly string[]): {
    after: (T & {
        amount: number;
    })[];
    absorbed: number;
};
export type DamageReduction = {
    amount: number;
    types?: readonly string[];
};
export interface Soak {
    /** Спасбросок удался, эффект наносит половину. */
    half?: boolean;
    /** Невероятное уклонение плута. Независимо от ослабления атакующего. */
    dodged?: boolean;
    /** Вычет вроде «весь урон меньше на 5». */
    less?: number;
    /** Вычеты в порядке ответов. За пределы указанных типов остаток не переходит (TCE с. 50). */
    reductions?: readonly DamageReduction[];
    /** С какого типа начать вычет. */
    first?: string;
}
/** Одинаковые типы складываются, затем половина за успех, затем вычеты, сопротивление и уязвимость, каждый раз вниз
 *  (правила 5.13 и 5.14, PHB RU, с. 7 и 197). Разные типы делятся порознь. */
export declare function applyDamageTypes(parts: readonly DamagePart[], defenses: ReadonlyMap<string, Protection>, { half, dodged, less, first, reductions }?: Soak): {
    amounts: {
        type: string;
        raw: number;
        amount: number;
    }[];
    total: number;
};
/** PHB RU, с. 197. Порции одного удара до и после сопротивлений. Защита и перенос
 * получают те же вычеты и ту же половину за спасбросок, что и окончательный расчёт. */
export interface Softening {
    reductions: DamageReduction[];
    half?: boolean;
    none?: boolean;
    resist: string[];
}
export declare const damageAmounts: (parts: readonly DamagePart[], defenses: ReadonlyMap<string, Protection>, base?: Soak) => (now?: Softening, raw?: boolean) => {
    type: string;
    amount: number;
}[];
export declare const damageTotal: (parts: readonly {
    amount: number;
}[]) => number;
/** Preserve individual groups for a client that animates a single damage roll. */
export declare function combinedRoll(parts: readonly DamagePart[]): DamageRoll;
export {};
