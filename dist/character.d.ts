export declare const abilities: readonly ["str", "dex", "con", "int", "wis", "cha"];
export type Ability = typeof abilities[number];
export declare const abilityModifier: (score: number) => number;
export declare const proficiencyBonus: (level: number) => number;
/** PHB RU, с. 91, 114. В прежнем листе не было готовой Сл ответа. */
export declare const replyDC: (level: number, bonus?: number, dc?: number) => number | undefined;
export declare const incapacitates: (id: string) => boolean;
export declare const incapacitated: (flags?: object) => boolean;
/** «Схваченный», «Опутанный» и беспомощные состояния обнуляют скорость. */
export declare const stopsMovement: (id: string) => boolean;
export declare const speedAfterExhaustion: (speed: number, level?: number) => number;
export declare const exhaustionDisadvantage: (kind: "attack" | "save" | "check", level?: number) => boolean;
