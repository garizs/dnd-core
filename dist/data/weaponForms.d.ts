import type { WeaponData } from "../catalog.js";
type Row = [
    id: string,
    name: string,
    cat: WeaponData["cat"],
    range: WeaponData["range"],
    dice: string,
    type: string,
    props: string[],
    twoHanded?: string | null,
    distance?: [number, number]
];
export declare const weaponRows: readonly Row[];
export {};
