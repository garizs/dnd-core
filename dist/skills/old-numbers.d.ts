export declare const oldEffects: Readonly<Record<string, string>>;
export declare const oldForms: {
    readonly spell: "polymorph";
    readonly wild: "wild-shape-land";
};
export declare const oldConcentration = "concentration";
export declare const everyWeaponHit: readonly [{
    readonly feature: "improved-divine-smite";
    readonly range: "melee";
    readonly dice: "1d8";
    readonly type: "radiant";
    readonly when: "Улучшенная божественная кара, каждое попадание";
    readonly source: {
        readonly book: "PHB RU";
        readonly page: 85;
    };
}];
export declare const enchantedHits: readonly [{
    readonly magicId: "flame-tongue";
    readonly dice: "2d6";
    readonly type: "fire";
    readonly switch: "gear:fire:";
    readonly when: "пока клинок пылает";
    readonly source: {
        readonly book: "DMG";
        readonly page: 170;
    };
}, {
    readonly magicId: "frost-brand";
    readonly dice: "1d6";
    readonly type: "cold";
    readonly source: {
        readonly book: "DMG";
        readonly page: 171;
    };
}];
