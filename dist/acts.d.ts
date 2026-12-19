export { usesResourceId } from "./resources.js";
import type { CharacterBuild as Character } from "./model.js";
import type { Sheet } from "./derive.js";
import { type Expr } from "./effects.js";
import { type DiceExpr } from "./dice.js";
import type { Ability } from "./catalog.js";
export type Economy = "action" | "bonus" | "reaction" | "free" | "none" | "passive";
export declare const ECONOMY_RU: Record<Economy, string>;
/** When an ability is offered right in the roll after a successful attack */
/** "hit-pool-unarmed": an unarmed strike granted by a used ability (Flurry of Blows) */
export type OnHit = "hit" | "hit-melee" | "hit-weapon" | "hit-melee-weapon" | "hit-unarmed" | "hit-ranged-weapon" | "hit-pool-unarmed";
export interface ActDef {
    /** card title if it differs from the feature's name (or a feature has several cards) */
    name?: string;
    economy: Economy;
    /** a resource the use spends: an id from the sheet's resources ("ki", "rage", "channel-divinity",
     *  "bardic-inspiration", "sorcery-points", "lay-on-hands", an "act:<owner>" made by `uses`, or a
     *  book resource id); `n` may be an expression; `slot` = a spell slot of at least that level */
    cost?: {
        res: string;
        n?: Expr;
        label?: string;
    } | {
        slot: number;
        label?: string;
    };
    /** own limited uses ("once per short rest") — becomes a counter named after the card */
    uses?: {
        max: Expr;
        reset: "short" | "long";
    };
    /** at most this many times per turn (Sneak Attack: 1) */
    perTurn?: number;
    range?: string;
    area?: string;
    duration?: string;
    /** trigger or condition, one short line: "после действия Атака", "по вам попала дальнобойная атака" */
    when?: string;
    /** offered in the damage roll after this kind of hit */
    on?: OnHit;
    /** up to three big numbers: { label: "урон", value: "{cs.rogue.sneak_attack.dice_count}к6" } */
    stats?: {
        label: string;
        value: string;
    }[];
    /** what "Использовать" rolls */
    dice?: {
        expr: string;
        kind: "damage" | "heal" | "temp" | "reduce" | "check";
        type?: string;
        label?: string;
    };
    save?: {
        ability: Ability;
        dc: Expr;
        effect?: string;
    };
    /** one or two plain sentences, own words, nothing that isn't in the rules text; {expr} templates */
    summary: string;
    /** "Использовать" grants this many attacks, rolled from the attack list (Flurry of Blows: 2) */
    attacks?: number;
    /** "Использовать" gives one more action this turn (Action Surge) */
    addsAction?: boolean;
    /** card applies from / up to this class level (owner class; character level for race / feat) */
    min?: number;
    max?: number;
}
export type ActMap = Record<string, ActDef | ActDef[]>;
/** keys: "<feature id>", "trait:<trait id>", "feat:<feat id>", "base:<id>" */
export declare const actKey: {
    feature: (id: string) => string;
    trait: (id: string) => string;
    feat: (id: string) => string;
    base: (id: string) => string;
};
export interface ActCard {
    id: string;
    key: string;
    name: string;
    /** "Монах 2", "Раса", "Черта", "Базовое действие" */
    source: string;
    economy: Economy;
    cost?: {
        res: string;
        n: number;
        label: string;
        left: number;
        max: number;
        unlimited?: boolean;
    } | {
        slot: number;
        label: string;
    };
    perTurn?: number;
    range?: string;
    area?: string;
    duration?: string;
    when?: string;
    on?: OnHit;
    stats: {
        label: string;
        value: string;
    }[];
    dice?: {
        expr: DiceExpr;
        text: string;
        kind: NonNullable<ActDef["dice"]>["kind"];
        type?: string;
        label: string;
    };
    save?: {
        ability: Ability;
        dc: number;
        effect?: string;
    };
    summary: string;
    attacks?: number;
    addsAction?: boolean;
    /** book text */
    desc: string[];
    page?: string | null;
    /** order inside a section */
    level: number;
}
/** "{8 + prof + mod.wis}" → "13"; a bad expression shows "?" instead of crashing the sheet */
export declare function fill(tpl: string, vars: Record<string, number>): string;
/** dice template → clean dice text: "1к6 + 4", "2к8", "1к10 + 9" */
export declare function fillDice(tpl: string, vars: Record<string, number>): {
    expr: DiceExpr;
    text: string;
} | null;
export interface ActOwner {
    key: string;
    name: string;
    source: string;
    /** class whose level is `clevel` */
    classId?: string;
    desc: string[];
    page?: string | null;
    level: number;
}
/** vars for one owner: the sheet's vars with clevel = the owner's class level */
export declare function ownerVars(sheet: Sheet, c: Character, classId?: string): Record<string, number>;
export declare const defsFor: (map: ActMap, key: string) => ActDef[];
export declare function resolveAct(def: ActDef, i: number, owner: ActOwner, sheet: Sheet, c: Character): ActCard | null;
export declare function spellEconomy(cast: string): {
    economy: Economy;
    when?: string;
};
/** an "on hit" card fits this attack: unarmed strikes are melee weapon attacks, but not weapons (Sneak Attack) */
export declare function hitMatches(on: OnHit, a: {
    uid: string;
    melee: boolean;
}, fromPool?: boolean): boolean;
