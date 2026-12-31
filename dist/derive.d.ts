import { abilityModifier as mod, proficiencyBonus as profByLevel } from "./character.js";
import type { ExtraDamage } from "./items.js";
import type { CharacterBuild, InvItem } from "./model.js";
import { type Ability, type Equipment, type Feat, type MagicItem, type Trait, type Catalog, type Background, type ItemEffect } from "./catalog.js";
import { type Effect, type EffectOwner } from "./effects.js";
import type { DiceExpr } from "./dice.js";
import { type ActiveFeature } from "./progression.js";
import { type Resource } from "./resources.js";
export { optionalKey, type ActiveFeature } from "./progression.js";
export type { Resource } from "./resources.js";
/** References to the host's rules for this one evaluation. */
export interface Rules {
    catalog: Catalog;
    background?: Background | null;
    custom?: {
        skills: string[];
        tools: string[];
        languages: string[];
        hasFeature: boolean;
    } | null;
    itemEffects?: Record<string, Pick<ItemEffect, "mods">>;
    baseWeapons?: Record<string, string>;
}
export interface Part {
    label: string;
    value: number;
}
export interface Calc {
    value: number;
    parts: Part[];
}
export declare function calc(parts: Part[]): Calc;
export { mod, profByLevel };
export declare const abilityShort: (a: Ability) => string;
export type ProfLevel = "none" | "half" | "prof" | "expert";
export interface SpellcastingInfo {
    classId: string;
    className: string;
    ability: Ability;
    dc: Calc;
    attack: Calc;
    /** max prepared spells (prepared casters) or null */
    prepared: Calc | null;
    /** spells known (known casters) or null */
    known: number | null;
    cantrips: number;
    /** highest spell level this class can learn/prepare */
    maxLevel: number;
    pact: boolean;
    /** class spell list the spells come from (Eldritch Knight learns wizard spells); null = granted spells only */
    list: string | null;
}
export type WeaponMark = "kensei" | "enhanced" | "bonded" | "bow" | "finesse" | "thrown" | "hurled" | "heavy" | "sharp" | "great";
export interface AttackInfo {
    /** Бьёт бонусным действием после атаки этим оружием в том же ходу. */ follows?: string;
    /** Есть только в действии «Атака»: ни вслед, ни в ответ, ни подготовкой им не бьют. */ attackOnly?: true;
    /** Почему этим сейчас не ударить. */ blocked?: string;
    /** PHB RU, с. 78. Для бонусного удара, если доступно без доспехов и щита. */
    martial?: true;
    /** TCE RU, с. 48. В доспехе Боевые искусства не работают, оружие остаётся оружием монаха. */
    monkWeapon?: true;
    uid: string;
    name: string;
    /** Удар от умения, см. cardAttacks.ts. Безоружный с другими числами, заклинание вместо оружия, только под своим наложением, только ценой карточки. */
    unarmed?: true;
    spell?: true;
    during?: string;
    card?: string;
    /** Что умения спрашивают об оружии: kensei — годится в оружие кенсэя, enhanced — магия уже прибавляет к попаданию, bonded — связано с героем, finesse — фехтовальное, и герой им владеет, heavy и sharp — им можно бить с −5 к попаданию и +10 к урону, см. powerBlow.ts. */ marks?: WeaponMark[];
    toHit: Calc;
    damage: DiceExpr;
    damageParts: string[];
    damageType: string | null;
    /** Все безусловные части урона. Условные остаются в extra для выбора. */
    extraDamage?: readonly ExtraDamage[];
    extra: {
        dice: string;
        type: string;
        when?: string;
    }[];
    range: string;
    reach?: number;
    ranged?: {
        normal: number;
        long?: number;
    };
    magical?: boolean;
    props: string[];
    /** Вид оружия, к которому относится вещь. */ base?: string;
    ability: Ability;
    proficient: boolean;
    melee: boolean;
    critFrom: number;
    notes: string[];
}
export interface RacialSpell {
    ritualOnly?: boolean;
    spellId: string;
    /** caster entry it is cast with ("race" or "owner:<id>") */
    classId?: string;
    note: string;
    /** cast at this slot level without using a slot */
    fixedSlot?: number;
    resourceId?: string;
}
export interface Warning {
    level: "warn" | "info" | "note";
    text: string;
}
export interface Sheet {
    level: number;
    prof: Calc;
    scores: Record<Ability, Calc>;
    mods: Record<Ability, number>;
    saves: Record<Ability, {
        calc: Calc;
        prof: boolean;
    }>;
    deathSave: Calc;
    skills: Record<string, {
        calc: Calc;
        prof: ProfLevel;
        ability: Ability;
    }>;
    checkBonus: Record<Ability, Calc>;
    ac: Calc;
    acNote: string | null;
    initiative: Calc;
    /** Преимущества, которые умения и вещи дают всегда: «Дикий инстинкт». Их читают contextMods и стол. */
    speed: Calc;
    walkBeforeExhaustion: number;
    hpMax: Calc;
    hpBeforeExhaustion: number;
    passive: {
        perception: Calc;
        insight: Calc;
        investigation: Calc;
    };
    hitDice: {
        die: number;
        total: number;
        used: number;
    }[];
    casting: SpellcastingInfo[];
    slots: number[];
    pact: {
        level: number;
        count: number;
    } | null;
    racialSpells: RacialSpell[];
    breath: {
        dc: Calc;
        save: Ability;
        dice: string;
        type: string | null;
        area: {
            type: string;
            size: number;
        };
    } | null;
    resources: Resource[];
    attacks: AttackInfo[];
    features: ActiveFeature[];
    traits: Trait[];
    profs: Set<string>;
    profNames: {
        armor: string[];
        weapons: string[];
        tools: string[];
        languages: string[];
    };
    items: {
        item: InvItem;
        base: Equipment | null;
        magic: MagicItem | null;
    }[];
    attuned: number;
    weight: {
        total: number;
        capacity: number;
    };
    critFrom: number;
    /** Brutal Critical extra dice (barbarian level based) */
    brutalDice: number;
    /** save DCs of features (maneuvers, ki...) */
    dcs: {
        name: string;
        source: string;
        calc: Calc;
    }[];
    /** on/off states features define (Bladesong...) */
    toggles: {
        id: string;
        name: string;
        source: string;
    }[];
    otherSpeeds: Record<string, number>;
    resists: string[];
    senses: {
        name: string;
        range: number;
    }[];
    feats: Feat[];
    owners: EffectOwner[];
    expertise: string[];
    effectLanguages: string[];
    /** spell-affecting effects for spellcalc, with the owner's expression variables */
    spellEffects: {
        e: Effect;
        owner: string;
        vars: Record<string, number>;
    }[];
    warnings: Warning[];
    /** helpers for spell math */
    spellAttackBonusItems: number;
    spellDcBonusItems: number;
    /** attacks one Attack action gives (Extra Attack) */
    maneuverDc: number;
    songDie?: number;
    attacksPerAction: number;
}
export declare function inventoryName(it: InvItem, cat: Catalog): string;
export declare function itemBase(item: InvItem, cat: Catalog, baseWeapons: Record<string, string>, original?: boolean): Equipment | null;
export declare function deriveCharacter(c: CharacterBuild, rules: Rules, options?: {
    legacyRaceSnapshot?: boolean;
    previous?: import("./engine/heroPrevious.js").Previous;
}): Sheet;
