import type { Ability } from "./character.js";
export type Expr = number | string;
export type Effect = ({
    k: "prof";
    ids: string[];
} | {
    k: "skillChoice";
    n: number;
    from?: string[];
} | {
    k: "expertiseChoice";
    n: number;
    from?: string[];
} | {
    k: "toolChoice";
    n: number;
    from?: string[];
} | {
    k: "languageChoice";
    n: number;
} | {
    k: "ability";
    ability: Ability;
    value: number;
    max?: number;
} | {
    k: "abilityChoice";
    n: number;
    value: number;
    from?: Ability[];
    max?: number;
    saveProf?: boolean;
} | {
    k: "saveProf";
    abilities: Ability[];
} | {
    k: "ac";
    value: Expr;
    armor?: "any" | "none" | "armored";
} | {
    k: "acBase";
    base: Expr;
    abilities: Ability[];
    shield: boolean;
    label: string;
} | {
    k: "speed";
    value: Expr;
    mode?: "walk" | "fly" | "swim" | "climb" | "burrow";
    set?: boolean;
    armor?: "any" | "none" | "notHeavy";
} | {
    k: "hp";
    perLevel?: Expr;
    flat?: Expr;
} | {
    k: "save";
    value: Expr;
    abilities?: Ability[];
} | {
    k: "check";
    value: Expr;
    abilities?: Ability[];
    skills?: string[];
} | {
    k: "initiative";
    value: Expr;
} | {
    k: "spellDc";
    value: Expr;
    classId?: string;
} | {
    k: "spellAttack";
    value: Expr;
    classId?: string;
} | {
    k: "cantripDamage";
    value: Expr;
    classId?: string;
} | {
    k: "spellDamage";
    value: Expr;
    classId?: string;
    school?: string;
    spells?: string[];
    damageType?: string;
    note?: string;
}
/** once — один раз за заклинание, первой цели. Нет — каждой вылеченной цели, как у «Поборника жизни». */
 | {
    k: "healBonus";
    value: Expr;
    minLevel?: number;
    once?: true;
} | {
    k: "weaponAttack";
    value: Expr;
    range?: "melee" | "ranged";
} | {
    k: "weaponDamage";
    value: Expr;
    range?: "melee" | "ranged";
} | {
    k: "weaponExtra";
    dice: string;
    type: string;
    note: string;
    range?: "melee" | "ranged";
} | {
    k: "attackAbility";
    ability: Ability;
    note: string;
} | {
    k: "critFrom";
    value: number;
} | {
    k: "resource";
    id: string;
    name: string;
    max: Expr;
    reset: "short" | "long";
    die?: string | Record<string, string>;
    note?: string;
} | {
    k: "toggle";
    id: string;
    name: string;
} | {
    k: "resist";
    types: string[];
} | {
    k: "sense";
    name: string;
    range: number;
} | {
    k: "spells";
    spells: {
        spell: string;
        level?: number;
    }[];
    ability?: Ability;
    note?: string;
    mode?: "known" | "always";
    /** how leveled spells are cast: once per long rest without a slot (default), only as rituals, or with your slots */
    uses?: "longRest" | "ritual" | "slots";
    /** the ability is the one raised by this owner's own abilityChoice (TCE p. 79) */
    raised?: true;
    /** besides the free use, the hero casts them with slots too */
    slots?: true;
}
/** The player names the spells. Then they work like the ones of "spells". */
 | {
    k: "spellChoice";
    n: number;
    level: number;
    schools?: string[];
    list?: string;
    ability?: Ability;
    note?: string;
    raised?: true;
    slots?: true;
} | {
    k: "dc";
    name: string;
    value: Expr;
} | {
    k: "featChoice";
    n: number;
} | {
    k: "featureChoice";
    from: string;
    n: number;
}) & {
    /** only while this toggle is on (e.g. "bladesong", "rage") */
    when?: string;
};
export interface EffectOwner {
    id: string;
    name: string;
    /** class whose level is `clevel`; for race/feat/background effects clevel = level */
    classId?: string;
    effects: Effect[];
}
/** choice storage key in Character.choices */
export declare const choiceKey: (ownerId: string, index: number) => string;
export declare const CHOICE_KINDS: Set<string>;
/** What a player may name for a "spellChoice". */
export declare const fitsSpellChoice: (e: Extract<Effect, {
    k: "spellChoice";
}>, spell: {
    level: number;
    school: string;
    classes: readonly string[];
}) => boolean;
/** Resolve a count that may depend on class level: 3 or {"3": 3, "7": 5} */
export declare function countAt(n: number | Record<string, number> | undefined, clevel: number): number;
export declare function evalExpr(e: Expr, vars: Record<string, number>): number;
/** Validate an expression without a character (used by tests / data checks) */
export declare function checkExpr(e: Expr): string | null;
/** Die that changes with class level: {"3":"d8","10":"d10"} -> "d10" at 12 */
export declare function dieAt(die: string | Record<string, string> | undefined, clevel: number): string | undefined;
/** Keep each original index: persisted choices are keyed by owner and index. */
export declare function enabledRules(owners: readonly EffectOwner[], toggles: Readonly<Record<string, boolean>>): <K extends Effect["k"]>(kind: K) => {
    o: EffectOwner;
    e: Extract<Effect, {
        k: K;
    }>;
    i: number;
}[];
