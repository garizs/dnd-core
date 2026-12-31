import { type Effect, type Pool } from "../kit/index.js";
export declare const artisanSets: ({
    readonly kind: "tool";
    readonly id: "alchemists-supplies";
    readonly name: "Инструменты алхимика";
} | {
    readonly kind: "tool";
    readonly id: "brewers-supplies";
    readonly name: "Инструменты пивовара";
} | {
    readonly kind: "tool";
    readonly id: "calligraphers-supplies";
    readonly name: "Инструменты каллиграфа";
} | {
    readonly kind: "tool";
    readonly id: "carpenters-tools";
    readonly name: "Инструменты плотника";
} | {
    readonly kind: "tool";
    readonly id: "cartographers-tools";
    readonly name: "Инструменты картографа";
} | {
    readonly kind: "tool";
    readonly id: "cobblers-tools";
    readonly name: "Инструменты сапожника";
} | {
    readonly kind: "tool";
    readonly id: "cooks-utensils";
    readonly name: "Инструменты повара";
} | {
    readonly kind: "tool";
    readonly id: "glassblowers-tools";
    readonly name: "Инструменты стеклодува";
} | {
    readonly kind: "tool";
    readonly id: "jewelers-tools";
    readonly name: "Инструменты ювелира";
} | {
    readonly kind: "tool";
    readonly id: "leatherworkers-tools";
    readonly name: "Инструменты кожевника";
} | {
    readonly kind: "tool";
    readonly id: "masons-tools";
    readonly name: "Инструменты каменщика";
} | {
    readonly kind: "tool";
    readonly id: "painters-supplies";
    readonly name: "Инструменты художника";
} | {
    readonly kind: "tool";
    readonly id: "potters-tools";
    readonly name: "Инструменты гончара";
} | {
    readonly kind: "tool";
    readonly id: "smiths-tools";
    readonly name: "Инструменты кузнеца";
} | {
    readonly kind: "tool";
    readonly id: "tinkers-tools";
    readonly name: "Инструменты жестянщика";
} | {
    readonly kind: "tool";
    readonly id: "weavers-tools";
    readonly name: "Инструменты ткача";
} | {
    readonly kind: "tool";
    readonly id: "woodcarvers-tools";
    readonly name: "Инструменты резчика по дереву";
})[];
export declare const artificerMagicalTinkering: import("../kit/skill.js").Skill_;
export declare const artificerTheRightToolForTheJob: import("../kit/skill.js").Skill_;
export declare const artificerFlashOfGenius: import("../kit/skill.js").Skill_;
export declare const artificerSpellStoringItem: import("../kit/skill.js").Skill_;
export declare const experimentalElixir: import("../kit/things.js").Item;
export declare const alchemistExperimentalElixir: import("../kit/skill.js").Skill_;
export declare const alchemistAlchemicalSavant: import("../kit/skill.js").Skill_;
export declare const alchemistRestorativeReagents: import("../kit/skill.js").Skill_;
export declare const eldritchCannon: import("../kit/things.js").Item;
export declare const artilleristEldritchCannon: import("../kit/skill.js").Skill_;
export declare const artilleristArcaneFirearm: import("../kit/skill.js").Skill_;
export declare const artilleristExplosiveCannon: import("../kit/skill.js").Skill_;
export declare const battleSmithBattleReady: import("../kit/skill.js").Skill_;
export declare const steelDefender: import("../kit/part.js").Being;
export declare const battleSmithSteelDefender: import("../kit/skill.js").Skill_;
export declare const battleSmithArcaneJolt: import("../kit/skill.js").Skill_;
export declare const armorerArcaneArmor: import("../kit/skill.js").Skill_;
export declare const thunderGauntlets: import("../kit/things.js").Weapon;
export declare const lightningLauncher: import("../kit/things.js").Weapon;
/** Доспех, который мастер уже сделал магическим дома: в листе записаны сам доспех и его модель. */
export declare const fileSuit: {
    readonly base: Effect;
    readonly models: {
        readonly guardian: Effect;
        readonly infiltrator: Effect;
    };
    readonly from: {
        readonly sub: {
            readonly kind: "subclass";
            readonly id: "armorer";
            readonly name: "Бронник";
            readonly of: import("../kit/things.js").Class;
        };
        readonly level: 3;
    };
};
export declare const armorerArmorModel: import("../kit/skill.js").Skill_;
export declare const infusedItems: Pool;
export declare const infusionReturningWeapon: import("../kit/skill.js").Skill_;
export declare const infusionArmorOfMagicalStrength: import("../kit/skill.js").Skill_;
export declare const infusionResistantArmor: import("../kit/skill.js").Skill_;
export declare const infusionRadiantWeapon: import("../kit/skill.js").Skill_;
export declare const infusionSpellRefuelingRing: import("../kit/skill.js").Skill_;
export declare const infusionRepulsionShield: import("../kit/skill.js").Skill_;
export declare const infusionRepeatingShot: import("../kit/skill.js").Skill_;
export declare const infusionBootsOfTheWindingPath: import("../kit/skill.js").Skill_;
export declare const homunculusServant: import("../kit/part.js").Being;
export declare const infusionHomunculusServant: import("../kit/skill.js").Skill_;
export declare const infusionEnhancedDefense: import("../kit/skill.js").Skill_;
export declare const infusionEnhancedArcaneFocus: import("../kit/skill.js").Skill_;
export declare const infusionEnhancedWeapon: import("../kit/skill.js").Skill_;
export declare const infusionMindSharpener: import("../kit/skill.js").Skill_;
export declare const infusionHelmOfAwareness: import("../kit/skill.js").Skill_;
