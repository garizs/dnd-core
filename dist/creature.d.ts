import { type Ability } from "./character.js";
import type { ActiveEffect, Protection } from "./mechanic.js";
import type { Creature, Filter, Form, Mechanic, Size, Skill, Trait } from "./mechanic.js";
/** Перенос сохранённых внешностей. Истинный облик временно открывает
 * все скрывающие его наложения. По окончании они снова действуют. */
export declare function disguised(effects?: readonly ActiveEffect[]): boolean;
/** SRD 5.1, с. 307. Подходить по размеру должны и прежние цели, и новая. */
export declare function canGrip(limits: NonNullable<Filter["gripLimit"]>, size: Size, held: readonly Size[]): boolean;
/** Мастерство уже внутри. Без мастерства — модификатор характеристики, SRD 5.1, с. 256. */
export declare const saveBonus: (c: Pick<Creature, "saves" | "scores">, ability: Ability) => number;
/** Выученный навык прибавляется, только если карточка его называет, SRD 5.1, с. 257–258. */
export declare const checkBonus: (c: Pick<Creature, "skills" | "scores">, ability: Ability, skill?: Skill) => number;
/** Проверка Ловкости, если карточка не называет другого числа. */
export declare const initiativeOf: ({ initiative, scores }: Pick<Creature, "initiative" | "scores">) => number;
/** Максимум хитов: напечатанный или средний с костей, вниз, DMG RU, с. 276. Меньше одного стол не считает. */
export declare const hitsOf: ({ hp: { dice, own } }: Pick<Creature, "hp">) => number;
/** Числа, с которыми существо колдует. undefined — не колдует. */
export declare const magicOf: ({ magic, scores }: Pick<Creature, "magic" | "scores">) => {
    mod: number;
    dc?: number;
    attack?: number;
} | undefined;
/** magical: оружие магическое. undefined — неизвестно, тогда важный для защиты вопрос уходит мастеру. */
export interface Hit {
    type?: string;
    spell: boolean;
    magical?: boolean;
}
/** Что существо делает с таким уроном. Строка — вопрос мастеру: условие защиты стол не видит. */
export declare function guardOf({ mods, wards }: Pick<Creature, "mods" | "wards">, { type, spell, magical }: Hit): Protection | string;
/** Из неорганического ли оно. undefined — конструкт или элементаль, о котором книга не говорит. */
export declare const inorganicOf: ({ inorganic, type }: Pick<Creature, "inorganic" | "type">) => boolean | undefined;
/** В каких обликах доступно действие, у двойника после двоеточия — как у основного. Пусто — облик ни при чём.
 *  Ответ для ГМа: имя действия читают игроки, и облика в нём нет. */
export declare function formsOf({ forms }: Pick<Creature, "forms">, act: string): Form[];
type Traits = Pick<Creature, "traits">;
/** Преимущество на спасбросок от заклинания или от другой магии: «Сопротивление магии». */
export declare const savesBetter: ({ traits }: Traits, from: {
    spell?: boolean;
    magical?: boolean;
}) => boolean;
export declare const strikesMagical: ({ traits }: Traits) => boolean;
export declare const evades: ({ traits }: Traits) => boolean;
export declare const fliesBy: ({ traits }: Traits) => boolean;
export declare const incorporeal: ({ traits }: Traits) => boolean;
/** XGE RU, с. 59. В предмете можно закончить ход, заплатив хитами. */
export declare const objectPassage: ({ traits }: Traits) => Trait | undefined;
export declare const sharesCell: ({ traits }: Traits) => boolean;
export declare const keenOf: ({ traits }: Traits) => boolean;
/** Реакция возвращается с началом каждого хода, SRD 5.1, с. 272. */
export declare const reactsEveryTurn: ({ traits }: Traits) => boolean;
export type DoubtQuery = {
    at: "save";
} | {
    at: "cast";
    level: number; /** Чем заклинание направлено: линией, броском издалека, снарядами. */
    aim: readonly ("line" | "ranged" | "darts")[];
}
/** Без type — только вопросы ко всему попаданию. */
 | {
    at: "damage";
    type?: string;
} | {
    at: "down";
    crit: boolean;
    types: readonly string[];
};
/** Вопрос мастеру, который существо ставит в этот момент. Стол тогда не решает сам. */
export declare const doubtOf: ({ traits }: Traits, q: DoubtQuery) => string | undefined;
/** Слова, которые стол отдаёт мастеру вместо последствия. */
export declare const askedOf: (m: Pick<Mechanic, "outcome">) => string[];
/** В свой ход стол разыгрывает его целиком. */
export declare const playsAct: (m: Mechanic) => boolean;
/** То же вне своего хода. Легендарное действие, которое делается другим своим действием, целиком настолько, насколько целиком оно. */
export declare const playsOff: (m: Mechanic, acts?: readonly Mechanic[]) => boolean;
/** Лечит себя в начале своего хода, никого не спрашивая и ничего не тратя: регенерация. */
export declare const healsAtStart: ({ when, cost, target, check, outcome }: Mechanic) => boolean;
/** Где-то внутри стоит число, которое мастер поставил сам: Bonus.own. */
export declare const handmade: (part: unknown) => boolean;
/** Числа, которые мастер поставил сам, по именам Creature.own: «hp», «saves.dex». Числа действий отмечены в самих действиях. */
export declare function ownNumbers(c: Creature): Record<string, number>;
/** Успех вместо провала спасброска: число лежит в записи, особенность его только называет. */
export declare const resistId = "legendary-resistance";
/** Стол считает особенность целиком. Нет — в карточке стоит книга: решает мастер. */
export declare function playsTrait({ acts, legendaryResist }: Pick<Creature, "acts" | "legendaryResist">, t: Trait): boolean;
/** Ответ на событие, а не заклинание: в панель хода он не попадает, чтобы стол не отдал его бесплатно. */
export declare const offTurn: (m: Pick<Mechanic, "when" | "spell">) => boolean;
export {};
