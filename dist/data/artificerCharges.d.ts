export declare const repulsion = "infusion-repulsion-shield";
export declare const radiant = "infusion-radiant-weapon", sharpener = "infusion-mind-sharpener";
export declare const maximum = 4, dawnDie = 4, chargePrice = 1;
export declare const chargePool: (id: string) => id is "infusion-mind-sharpener" | "infusion-radiant-weapon" | "infusion-repulsion-shield";
export declare const chargeOf: (id: string) => "infusion-mind-sharpener" | "infusion-radiant-weapon" | "infusion-repulsion-shield" | undefined;
export declare const spent: (charges: number | undefined) => number;
export declare const dawn: (used: number, rolled: number) => number;
