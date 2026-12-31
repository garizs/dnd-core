import type { Ability, Creature, Skill } from "../mechanic.js";
import { type Beast } from "./beasts.js";
import type { ActiveEffect, DamageType, FormPool, Imposed } from "../mechanic.js";
export declare const bodyOf: (id?: string) => Beast | undefined;
/** Первое сохранение тела заклинания 26 декабря имело своё значение вида. */
export declare const earlierBody: {
    readonly key: "shape";
    readonly was: "polymorph";
    readonly now: "spell";
};
export declare const bodyEffect: (effects?: readonly ActiveEffect[]) => ActiveEffect | undefined;
export declare const bodyPool: (effects?: readonly ActiveEffect[]) => FormPool | undefined;
export declare const wildSeconds: (level: number) => number;
export declare function allowedBody(level: number, moon: boolean, b: Beast): string | null;
export declare const wildCards: Set<string>;
export declare const moonHeal = "moon-combat-wild-shape#1";
export declare const leaveBody = "wild-shape-return#0";
export declare const wildChoices: (level: number, moon: boolean, card: string) => Beast[];
/** Столько последних обликов героя стол помнит. */
export declare const recentForms = 6;
export declare const remembered: (id: string, recent?: readonly string[]) => string[];
export declare const formModes: readonly ["fly", "swim", "climb"];
export type FormMode = typeof formModes[number];
/** Чем облик отличается от соседнего: хиты, КД, движение и самый сильный удар. */
export interface FormView {
    id: string;
    name: string;
    art: string;
    cr: number;
    danger: string;
    hp: number;
    ac: number;
    walk?: number;
    moves: {
        mode: FormMode;
        feet: number;
    }[]; /** Сколько таких приходит сразу: «Призыв животных», PHB RU, с. 264. */
    count?: number; /** Какой по счёту с конца, если герой его уже принимал. */
    recent?: number;
    blow?: {
        name: string;
        bonus: number;
        damage: {
            formula: string;
            type: string;
        }[];
    };
}
/** Недавние в их порядке, за ними самые сильные. Кто на суше не двинется с места, стоит последним, пока не ищут пловца. */
export declare function orderForms(a: FormView, b: FormView, mode?: FormMode): number;
export declare function formView(b: Beast, recent?: readonly string[]): FormView;
export declare const moonDice: (level: number) => string;
export declare const moonReason: (pool?: FormPool) => "Нужен дикий облик" | "Хиты полны" | undefined;
export declare function bodyMark(b: Beast, kind: FormPool["kind"], minutes: number, current?: number, before?: {
    ac: number;
    speed: number;
}): Imposed;
export declare function druidOf(c: {
    classes: readonly {
        classId: string;
        level: number;
        subclassId?: string | null;
    }[];
}): {
    level: number;
    moon: boolean;
} | undefined;
export declare const isShapeCard: (id: string) => boolean;
export declare function visibleHealth<T extends {
    current: number;
    max: number;
    temp: number;
}>(hp: T | undefined, effects?: readonly ActiveEffect[]): T | {
    current: number;
    max: number;
    temp: number;
    original: {
        current: number;
        max: number;
    };
} | undefined;
export declare const wildArmor: (effects?: readonly ActiveEffect[]) => number | undefined;
export declare const bodyAttacks: (b: Beast, magical?: boolean) => ({
    id: string;
    name: string;
    art: string;
    toHit: number;
    critFrom: number;
    offHand: boolean;
    damageType: string;
    damage: string;
    magical?: boolean | undefined;
    range: {
        normal: number;
    };
    extraDamage?: {
        type: DamageType;
        dice: string;
    }[] | undefined;
} | {
    id: string;
    name: string;
    art: string;
    toHit: number;
    critFrom: number;
    offHand: boolean;
    damageType: string;
    damage: string;
    magical?: boolean | undefined;
    reach: number;
    extraDamage?: {
        type: DamageType;
        dice: string;
    }[] | undefined;
})[];
export declare const changeChoices: string[];
export declare function canChangeBody(b: Beast, current?: number, danger?: number, traits?: readonly {
    id: string;
}[]): boolean | undefined;
export declare function beastTitle(id: string): {
    name: string;
    art: string;
} | undefined;
/** PHB RU, с. 67, 263. При диком облике остаются владения и умственные характеристики.
 * Превращение заменяет также их. Числа карточки уже включают мастерство. */
export declare function bodyBonus(kind: FormPool["kind"], creature: Creature, ability: Ability, roll: "check" | "save", own: number, mod: number, skill?: Skill): number;
