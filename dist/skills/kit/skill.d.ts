import { type Ability, type Blow, type Item, type Class, type Creature, type DamageType, type Race, type Role, type School, type Subclass, type Thing } from "./things.js";
import type { Num } from "./numbers.js";
import type { Act, SkillRef } from "./acts.js";
import type { Check, Choice, Part, Step } from "./part.js";
import type { Cost, Event, How, Lasts } from "./time.js";
export type Book = Thing<"book">;
export declare const books: {
    readonly dmg: Book;
    readonly phb: Book;
    readonly xge: Book;
    readonly tce: Book;
    readonly scag: Book;
    readonly srd: Book;
    readonly eepc: Book;
    readonly mtf: Book;
    readonly vgm: Book;
    readonly mpmm: Book;
    readonly ua: Book;
};
export interface Source {
    readonly book: Book;
    readonly page?: number;
}
export type From = {
    cls: Class;
    level: number;
    selected?: true;
} | {
    sub: Subclass;
    level: number;
    selected?: true;
} | {
    race: true | Race;
} | {
    feat: true | string;
} | {
    item: true;
} | {
    everyone: true;
};
/** Вещь, которая есть у владельца с самого умения, и делать её в игре заново не нужно. held — под рукой
 * (достать её — свободное взаимодействие, PHB 190), when — вещь появляется, когда этот выбор уже сделан. */
export interface Gift {
    readonly what: Item;
    readonly held?: true;
    readonly worn?: true;
    readonly when?: Choice;
}
/** fight — работает в бою; card — вне боя: карточка в листе и трата ресурса; sheet — только запись в листе. */
export interface Skill_ extends SkillRef {
    readonly kind: "skill";
    readonly from: From;
    readonly act?: Act;
    readonly source?: Source;
    readonly use: "fight" | "card" | "sheet";
    readonly parts: readonly Part[];
    readonly gives?: readonly Gift[];
    readonly rites?: readonly Spell[];
    readonly cost?: readonly Cost[];
    readonly how?: How;
    readonly concentration?: Lasts; /** Постоянный выбор: делают при росте уровня. */
    readonly choose?: readonly Choice[];
}
export type Head = {
    id: string;
    name: string;
    from: From;
    act?: Act;
    source?: Source;
};
/** Умение для боя. */
export declare const skill: (head: Head, parts: readonly Part[], more?: {
    choose?: readonly Choice[];
    gives?: readonly Gift[]; /** Ритуалы, право на которые даёт умение. */
    rites?: readonly Spell[];
}) => Skill_;
/** Умение вне боя: карточка в листе, действие и трата ресурса. */
export declare const card: (head: Head, more?: {
    choose?: readonly Choice[];
    gives?: readonly Gift[];
    how?: How;
    cost?: readonly Cost[];
    concentration?: Lasts; /** Несколько кнопок: у каждой свой порог уровня и свой счёт. */
    parts?: readonly Part[];
}) => Skill_;
/** Только запись в листе: владение, язык, выбор. */
export declare const sheetOnly: (s: Head) => Skill_;
/** Цена единицы материала в зм. У каждой добавочной составляющей своя цена и отметка расхода. */
export interface Material {
    readonly gold?: number;
    readonly used?: true;
    readonly what?: Item | Blow | readonly Item[];
    readonly count?: number | "targets";
    readonly worn?: readonly Role[];
    readonly also?: readonly Material[];
}
export interface Spell extends SkillRef {
    readonly kind: "spell";
    readonly level: number;
    readonly school: School;
    readonly cast: How;
    readonly components: readonly ("v" | "s" | "m")[];
    readonly ritual?: true;
    readonly concentration?: true;
    readonly source?: Source;
    readonly use: "fight" | "card";
    readonly parts: readonly Part[];
    readonly choose?: readonly Choice[]; /** Дороже гроша или расходуется. */
    readonly material?: Material;
}
export type SpellHead = Omit<Spell, "kind" | "use" | "parts" | "choose">;
export declare const spell: (head: SpellHead, parts: readonly Part[], more?: {
    choose?: readonly Choice[];
}) => Spell;
export declare const spellCard: (s: SpellHead) => Spell;
/** Повторный спасбросок, который снимает эффект: saveEnds(save(wis, spellDc), on.turnEnd(bearer)). fail — что будет при новом провале. */
export declare const saveEnds: (check: Check, onWhen: Event | readonly Event[], fail?: readonly Step[]) => Part;
/** Носитель сам пробует освободиться. */
export declare const breakFree: (how: How, check?: Check, more?: {
    by?: Role; /** Освободить может и любой не дальше стольких футов от носителя. */
    helpers?: number;
}) => Part;
export interface MobSkill extends SkillRef {
    readonly kind: "skill";
    readonly use: "fight" | "text";
    readonly source?: Source;
    readonly variants: readonly {
        readonly of: readonly Creature[];
        readonly parts: readonly Part[];
        readonly gives?: readonly Gift[];
    }[];
}
type MobHead = {
    id: string;
    name: string;
    source?: Source;
};
/** mobSkill(h.bite, [{ of: [bestiary.wolf], parts: [blow("Укус", "melee", 4, 5, [[sum(d(2, 4), 2), piercing]], […])] }]) */
export declare const mobSkill: (head: MobHead, variants: MobSkill["variants"]) => MobSkill;
/** Вне боя: просто текст в карточке моба. */
export declare const mobText: (head: MobHead, ...of: Creature[]) => MobSkill;
/** Удар моба: бонус к попаданию и урон готовыми числами. reach — футы или [обычная, предельная] дистанция выстрела. */
export declare const blow: (name: string, mode: "melee" | "ranged", total: number, reach: number | readonly [number, number], hurt: readonly (readonly [Num, DamageType])[], then?: readonly Step[], more?: Partial<Part>) => Part;
export type { Ability };
