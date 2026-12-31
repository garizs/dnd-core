export declare const wearsMetal: (items: readonly {
    equipped: boolean;
    baseId: string | null;
}[]) => boolean;
export declare const forged: (id?: string | null) => boolean;
export declare const metalOf: (id?: string) => boolean;
export declare const madeOf: (id: string) => "metal" | "wood" | undefined;
