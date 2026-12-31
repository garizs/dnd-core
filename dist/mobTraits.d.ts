import { type Ability } from "./character.js";
import { type DamageType } from "./items.js";
import type { Condition, Creature, Skill } from "./mechanic.js";
import { type MobRecipe } from "./mob.js";
export type Guard = "resist" | "immune" | "weak";
/** Безусловная защита от такого урона. Защита от немагического — особенность, она ниже. */
export declare const guardFrom: ({ mods }: Pick<Creature, "mods">, type: DamageType) => Guard | null;
export declare function setGuard(r: MobRecipe, type: DamageType, how: Guard | null): MobRecipe;
/** Четырнадцать состояний и истощение: оно не состояние, а ступени, поэтому лежит отдельно. */
export type Sturdy = Condition | "exhaustion";
export declare const sturdyTo: ({ mods, exhaustionImmune }: Pick<Creature, "mods" | "exhaustionImmune">, state: Sturdy) => boolean;
export declare function setSturdy(r: MobRecipe, state: Sturdy, on: boolean): MobRecipe;
export type GiftId = "pack" | "antimagic" | "nonmagical" | "magical" | "regeneration" | "legendary" | "resist";
export interface Gift {
    id: GiftId;
    name: string;
    about: string;
}
export declare const gifts: readonly Gift[];
export declare function hasGift(r: MobRecipe, id: GiftId): boolean;
export declare function setGift(r: MobRecipe, id: GiftId, on: boolean): MobRecipe;
/** Число у включённой особенности, если оно у неё есть. */
export declare function giftNumber(r: MobRecipe, id: GiftId): {
    value: number;
    max: number;
} | null;
export declare function setGiftNumber(r: MobRecipe, id: GiftId, value: number): MobRecipe;
/** Сколько лечит. null — не лечит или лечит костями. */
export declare function healOf(r: Pick<MobRecipe, "acts">): number | null;
export declare function setHeal(r: MobRecipe, value: number): MobRecipe;
/** Что ГМ может назначить вместо числа по правилам, кроме хитов, атак и сложностей. */
export type OwnNumber = "mastery" | "passive" | "initiative" | `saves.${Ability}` | `skills.${Skill}`;
/** rule — число по правилам. Нет — число напечатано в книге или по правилам и посчитано. */
export interface NumberOf {
    value: number;
    rule?: number;
}
export declare function numberOf(r: MobRecipe, key: OwnNumber): NumberOf;
/** null — вернуть к правилам. Число, равное числу по правилам, своим не считается. */
export declare function setNumber(r: MobRecipe, key: OwnNumber, value: number | null): MobRecipe;
/** Навыки карточки. null — не владеет, 2 — удвоенное мастерство. */
export declare function setSkill(r: MobRecipe, skill: Skill, level: 1 | 2 | null): MobRecipe;
export declare const skillIds: Skill[];
export declare const sturdyIds: readonly Sturdy[];
/** Все свои числа, кроме хитов и чисел действий. */
export declare const numberIds: readonly OwnNumber[];
export declare const setLanguages: (r: MobRecipe, value: string) => MobRecipe;
