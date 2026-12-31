// Умение и заклинание целиком: имя, откуда, части. Логики здесь нет.
import { bearer, other, type Ability, type Blow, type Item, type Class, type Creature, type DamageType, type Race, type Role, type School, type Subclass, type Thing } from "./things.js";
import type { Num } from "./numbers.js";
import type { Act, SkillRef } from "./acts.js";
import type { Check, Choice, Part, Step } from "./part.js";
import { attack, creature, damage, endThis } from "./part.js";
import type { Cost, Event, How, Lasts } from "./time.js";
import { action, auto } from "./time.js";

export type Book = Thing<"book">;
const book = (id: string, name: string): Book => ({ kind: "book", id, name });
export const books = { dmg: book("dmg", "Руководство Мастера"), phb: book("phb", "Книга игрока"), xge: book("xge", "Руководство Занатара"), tce: book("tce", "Котёл Таши"), scag: book("scag", "Путеводитель по Побережью Мечей"), srd: book("srd", "SRD 5.1"), eepc: book("eepc", "Стихийное зло"), mtf: book("mtf", "Том Морденкайнена"), vgm: book("vgm", "Руководство Воло"), mpmm: book("mpmm", "Монстры Мультивселенной"), ua: book("ua", "Раскопанная Аркана") } as const;
export interface Source { readonly book: Book; readonly page?: number }
export type From = { cls: Class; level: number; selected?: true } | { sub: Subclass; level: number; selected?: true } | { race: true | Race } | { /** Номер черты в файле героя, если он другой. */ feat: true | string } | { item: true } | { everyone: true };
/** Вещь, которая есть у владельца с самого умения, и делать её в игре заново не нужно. held — под рукой
 * (достать её — свободное взаимодействие, PHB 190), when — вещь появляется, когда этот выбор уже сделан. */
export interface Gift { readonly what: Item; readonly held?: true; readonly worn?: true; readonly when?: Choice }
/** fight — работает в бою; card — вне боя: карточка в листе и трата ресурса; sheet — только запись в листе. */
export interface Skill_ extends SkillRef { readonly kind: "skill"; readonly from: From; readonly act?: Act; readonly source?: Source; readonly use: "fight" | "card" | "sheet"; readonly parts: readonly Part[]; readonly gives?: readonly Gift[]; readonly rites?: readonly Spell[]; readonly cost?: readonly Cost[]; readonly how?: How; readonly concentration?: Lasts; /** Постоянный выбор: делают при росте уровня. */ readonly choose?: readonly Choice[] }
export type Head = { id: string; name: string; from: From; act?: Act; source?: Source };
/** Умение для боя. */
export const skill = (head: Head, parts: readonly Part[], more: { choose?: readonly Choice[]; gives?: readonly Gift[]; /** Ритуалы, право на которые даёт умение. */ rites?: readonly Spell[] } = {}): Skill_ => ({ kind: "skill", use: "fight", ...head, parts, ...more });
/** Умение вне боя: карточка в листе, действие и трата ресурса. */
export const card = (head: Head, more: { choose?: readonly Choice[]; gives?: readonly Gift[]; how?: How; cost?: readonly Cost[]; concentration?: Lasts; /** Несколько кнопок: у каждой свой порог уровня и свой счёт. */ parts?: readonly Part[] } = {}): Skill_ => ({ kind: "skill", use: "card", parts: [], ...head, ...more });
/** Только запись в листе: владение, язык, выбор. */
export const sheetOnly = (s: Head): Skill_ => ({ kind: "skill", use: "sheet", parts: [], ...s });

/** Цена единицы материала в зм. У каждой добавочной составляющей своя цена и отметка расхода. */
export interface Material {
  readonly gold?: number; readonly used?: true;
  readonly what?: Item | Blow | readonly Item[]; readonly count?: number | "targets";
  readonly worn?: readonly Role[]; readonly also?: readonly Material[];
}
export interface Spell extends SkillRef { readonly kind: "spell"; readonly level: number; readonly school: School; readonly cast: How; readonly components: readonly ("v" | "s" | "m")[]; readonly ritual?: true; readonly concentration?: true; readonly source?: Source; readonly use: "fight" | "card"; readonly parts: readonly Part[]; readonly choose?: readonly Choice[]; /** Дороже гроша или расходуется. */ readonly material?: Material }
export type SpellHead = Omit<Spell, "kind" | "use" | "parts" | "choose">;
export const spell = (head: SpellHead, parts: readonly Part[], more: { choose?: readonly Choice[] } = {}): Spell => ({ kind: "spell", use: "fight", ...head, parts, ...more });
export const spellCard = (s: SpellHead): Spell => ({ kind: "spell", use: "card", parts: [], ...s });

/** Повторный спасбросок, который снимает эффект: saveEnds(save(wis, spellDc), on.turnEnd(bearer)). fail — что будет при новом провале. */
export const saveEnds = (check: Check, onWhen: Event | readonly Event[], fail: readonly Step[] = []): Part => ({ name: "Спасбросок", how: auto, on: onWhen, at: { a: "role", who: bearer }, check, do: fail, orElse: [endThis] });
/** Носитель сам пробует освободиться. */
export const breakFree = (how: How, check?: Check, more: { by?: Role; /** Освободить может и любой не дальше стольких футов от носителя. */ helpers?: number } = {}): Part => ({ name: "Освободиться", how, by: bearer, ...more, ...(check ? { check } : {}), do: [endThis] });

// ── Мобы: умение одно, а числа у каждого существа свои ──
export interface MobSkill extends SkillRef { readonly kind: "skill"; readonly use: "fight" | "text"; readonly source?: Source; readonly variants: readonly { readonly of: readonly Creature[]; readonly parts: readonly Part[]; readonly gives?: readonly Gift[] }[] }
type MobHead = { id: string; name: string; source?: Source };
/** mobSkill(h.bite, [{ of: [bestiary.wolf], parts: [blow("Укус", "melee", 4, 5, [[sum(d(2, 4), 2), piercing]], […])] }]) */
export const mobSkill = (head: MobHead, variants: MobSkill["variants"]): MobSkill => ({ kind: "skill", use: "fight", ...head, variants });
/** Вне боя: просто текст в карточке моба. */
export const mobText = (head: MobHead, ...of: Creature[]): MobSkill => ({ kind: "skill", use: "text", ...head, variants: [{ of, parts: [] }] });
/** Удар моба: бонус к попаданию и урон готовыми числами. reach — футы или [обычная, предельная] дистанция выстрела. */
export const blow = (name: string, mode: "melee" | "ranged", total: number, reach: number | readonly [number, number], hurt: readonly (readonly [Num, DamageType])[], then: readonly Step[] = [], more: Partial<Part> = {}): Part =>
  ({ name, how: action, at: creature(typeof reach === "number" ? reach : reach[0], other, typeof reach === "number" ? {} : { long: reach[1] }), check: attack(mode, "weapon", { total }), do: [...hurt.map(([n, type]) => damage(n, type)), ...then], ...more });
export type { Ability };
