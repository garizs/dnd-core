import type { WeaponData } from "./catalog.js";
export declare const conjured: {
    prefix: string;
    name: string;
    ranged: string;
};
type Piece = {
    uid: string;
    qty: number;
    baseId?: string | null;
    magicId?: string | null;
    stats?: unknown;
};
export declare const madeWeapon: (item: Piece) => boolean;
export declare function keepsIssued(before: readonly Piece[] | undefined, after: readonly Piece[] | undefined): boolean;
export interface WeaponForm {
    id: string;
    name: string;
    weapon: WeaponData;
}
export declare const weaponForms: readonly WeaponForm[];
export declare function formsFor(rule: typeof conjured, known?: readonly string[], hands?: number): WeaponForm[];
type Gear = Piece & {
    equipped: boolean;
    offHand?: boolean;
    twoHanded?: boolean;
};
type Bearer = {
    inventory?: Gear[];
    abilities: readonly {
        key?: string;
        id: string;
    }[];
};
type BladeHolder = Pick<Bearer, "abilities" | "inventory"> & {
    attacks: readonly {
        id: string;
        pactWeapon?: true;
        unarmed?: true;
        spell?: true;
        card?: string;
        base?: string;
        magical?: boolean;
    }[];
};
/** PHB RU, с. 107. Магической должна быть сама вещь до привязки. Удар уже учитывает дар договора. */
export declare function bindableWeapon(item: Piece): boolean;
/** PHB RU, с. 107. Номер из описи или из прежнего личного выбора. В старом бою метки у удара ещё не было. */
export declare function bladeOf({ inventory, attacks, abilities }: BladeHolder, personal?: string): string | undefined;
export declare function validBlade(owner: BladeHolder): boolean;
export {};
