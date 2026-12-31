export declare const terrain: {
    sea: string;
    desert: string;
    tundra: string;
};
export type Terrain = keyof typeof terrain;
export declare const stormPath: (subclass: string | null | undefined) => subclass is "storm-herald";
export declare const resistance: {
    readonly desert: "fire";
    readonly sea: "lightning";
    readonly tundra: "cold";
};
export declare const canChangeTerrain: (level: number, selected?: number) => boolean;
export declare const stormVariant: (id: Terrain) => string;
/** Без записи в листе выбирают в редакторе. Остальные умения остаются на месте. */
export declare function inTerrain<T extends {
    id: string;
}>(cards: T[], selected?: Terrain): T[];
/** У прежнего героя с тремя карточками среда неизвестна. Сопротивление от другой черты её не выдаёт. */
export declare function shieldingStorm(cards: readonly {
    id: string;
}[]): "cold" | "fire" | "lightning" | undefined;
