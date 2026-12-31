import { type Ability } from "./character.js";
import { type Danger } from "./challenge.js";
import { type DamageType } from "./items.js";
import { creatureTypes } from "./mob-shape.js";
import type { Amount, Creature, CreatureType, Form, Mechanic, Mod, Size, Skill, Trait, Ward } from "./mechanic.js";
/** Число не по правилу. own — придумал мастер, без own — так напечатано в книге. was — мастерство, с которым спасбросок или навык вернётся к правилам. */
export interface Num {
    fixed: number;
    own?: true;
    was?: 1 | 2;
}
/** Откуда прибавка к части урона: характеристика и сверх неё. null — своя, она в самой части. */
export type Plus = Ability | {
    of: Ability;
    more: number;
} | null;
/** Действие рецепта. Числа, которые следуют из характеристик, названы здесь, остальные стоят в самом действии.
 *  Число с отметкой own придумал мастер: оно за характеристикой не идёт, а характеристика помнится для возврата. */
export interface MobAct {
    act: Mechanic;
    /** По какой характеристике считается бонус атаки или сложность. Нет — число уже стоит в act. */ by?: Ability;
    /** По какой считаются остальные сложности: спасбросок после попадания, повторный, вырваться. */ dc?: Ability;
    /** Прибавка к частям урона, по порядку damageParts. */ plus?: Plus[];
    /** Что прибавляется к лечению заклинанием. */ heal?: Ability;
}
export interface MobRecipe {
    type: CreatureType;
    size: Size;
    ac: number;
    /** Число костей хитов. Кость следует из размера, прибавка из Телосложения. */ dice: number;
    /** Без поля — по правилу. */ hp?: Num;
    mastery?: Num;
    passive?: Num;
    initiative?: Num;
    scores: Record<Ability, number>;
    /** true — владеет. */ saves: Partial<Record<Ability, true | Num>>;
    /** 2 — удвоенное мастерство. */ skills: Partial<Record<Skill, 1 | 2 | Num>>;
    speeds: Creature["speeds"];
    senses: Creature["senses"];
    languages?: string;
    mods: Mod[];
    wards?: Ward[];
    traits?: Trait[];
    exhaustionImmune?: true;
    inorganic?: boolean;
    acts: MobAct[];
    multi?: Creature["multi"];
    forms?: Form[];
    slots?: number[]; /** Круги, где ячейка появилась сама вместе с заклинанием. Не нужна ни одному — уходит. */
    autoSlots?: number[];
    magic?: {
        ability: Ability;
        dc?: true | Num;
        attack?: true | Num;
    };
    legendary?: number;
    legendaryResist?: number;
    lair?: Mechanic[];
    onZero: Creature["onZero"];
    hitRuling?: string;
    /** Опасность, которую назначил мастер: строка таблицы. Мастерство от неё не меняется. Нет — посчитана или напечатана. */ danger?: string;
    /** Опасность книги и подпись рецепта, снятая при копировании. Подпись другая — моба уже правили. */ book?: {
        cr: string;
        sign: string;
    };
}
/** Чем моб назван и нарисован: это не рецепт. */
export interface MobFace {
    id: string;
    name: string;
    art?: string;
}
/** DMG RU, с. 276. */
export declare const hitDie: Readonly<Record<Size, number>>;
/** Мастерство от опасности, DMG RU, с. 274. */
export declare const masteryAt: (cr: string) => number;
/** Все части урона действия по порядку, вместе с отложенными. */
export declare function damageParts(act: Mechanic): Amount[];
/** Хиты по правилу: столько даёт рецепт без своего числа. */
export declare const hitDiceOf: ({ dice, size, scores }: Pick<MobRecipe, "dice" | "size" | "scores">) => {
    n: number;
    d: number;
    plus?: number | undefined;
};
export declare const masteryOf: (r: MobRecipe) => number;
/** Прибавка к части урона числом. */
export declare const plusBy: (scores: MobRecipe["scores"], plus: Exclude<Plus, null>) => number;
/** Имя действия, которое мастер оставил пустым: вопрос игроку без имени не задать. */
export declare const namelessAct = "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u0435";
/** m — мастерство, если оно уже посчитано. */
export declare function builtAct(r: MobRecipe, { act: own, by, dc, plus, heal }: MobAct, m?: number): Mechanic;
/** Опасность: своя, иначе напечатанная, пока моба не правили, иначе посчитанная по книге. Мастерство моба с нуля следует из посчитанной.
 *  rule — какой опасность будет без своей, exact — rule напечатана в книге. */
export declare function crOf(r: MobRecipe): {
    cr: string;
    own: boolean;
    rule: string;
    exact: boolean;
    danger: Danger;
};
/** null — вернуть к расчёту. Опасность, равная ему, своей не считается, как у остальных чисел. */
export declare function setDanger(r: MobRecipe, cr: string | null): MobRecipe;
/** Запись, которой играет стол. Других формул у стола и у экранов нет. */
export declare function buildMob(r: MobRecipe, face: MobFace): Creature;
/** Рецепт записи: buildMob(recipeOf(c), c) равно c у каждого существа Core. */
export declare function recipeOf(c: Creature): MobRecipe;
/** Моб прежней библиотеки: числа и строки атак без частей. */
export interface OldAttack {
    name: string;
    hit: number;
    damage: string;
    reach?: number;
    type?: DamageType;
}
export interface OldMob {
    type?: CreatureType;
    size: Size;
    ac: number | null;
    hp: number | null;
    speed: number;
    initiative: number;
    darkvision: number;
    speeds: Omit<Creature["speeds"], "walk">;
    attacks: readonly OldAttack[];
}
export declare const ownSource: Mechanic["source"];
/** Тип урона не записан: стол спросит мастера один раз. */
export declare const typeKey = "type";
export declare const typeChoice: {
    key: string;
    from: string[];
};
/** «2d6+1d4+3» — две части одного типа, «1» — часть без кости. */
export declare function amountsOf(damage: string): Amount[];
/** Строка атаки действием. Без досягаемости это выстрел, как в прежнем бестиарии. */
export declare function strikeOf({ name, hit, damage, reach, type }: OldAttack, id: string, source?: {
    book: string;
    page?: number;
    homebrew?: true;
}): Mechanic;
/** Числа прежнего моба остаются своими числами мастера. Характеристик у него не было: стоят 10, Ловкость из инициативы. */
export declare function recipeOfOld({ type, size, ac, hp, speed, initiative, darkvision, speeds, attacks }: OldMob): MobRecipe;
/** Моб с нуля: обычный человек с одним ударом. */
export declare function blankMob(): MobRecipe;
/** Короткая подпись игровой части. Одинакова в браузере и на сервере. */
export declare function signOf(r: MobRecipe): string;
/** Моба не правили: опасность ещё та, что напечатана. */
export declare const asPrinted: (r: MobRecipe) => boolean;
/** Опасность словами: посчитанная — примерная. */
export declare const dangerText: (r: MobRecipe) => string;
export type BodyEdit = {
    set: "ac";
    value: number;
} | {
    set: "dice";
    value: number;
} | {
    set: "hp";
    value: number | null;
} | {
    set: "size";
    value: Size;
} | {
    set: "type";
    value: CreatureType;
} | {
    set: "speed";
    id: keyof Creature["speeds"];
    value: number | null;
} | {
    set: "sense";
    id: keyof Creature["senses"];
    value: number | null;
} | {
    set: "score";
    id: Ability;
    value: number;
} | {
    set: "trained";
    id: Ability;
    on: boolean;
};
/** Одна правка. Своё число, равное правилу, своим не считается, а правка костей и Телосложения снимает своё число хитов. */
export declare function editBody(r: MobRecipe, edit: BodyEdit): MobRecipe;
export { creatureTypes };
export declare function isMobRecipe(x: unknown): x is MobRecipe;
export declare function isCreature(x: unknown): x is Creature;
/** Только поля модели: посторонние свойства из чужого файла дальше не идут. */
export declare const plainMobRecipe: ({ type, size, ac, dice, hp, mastery, passive, initiative, scores, saves, skills, speeds, senses, languages, mods, wards, traits, exhaustionImmune, inorganic, acts, multi, forms, slots, autoSlots, magic, legendary, legendaryResist, lair, onZero, hitRuling, danger, book }: MobRecipe) => MobRecipe;
export declare const plainCreature: ({ id, name, type, size, ac, hp, scores, saves, skills, speeds, senses, passive, languages, cr, mastery, mods, acts, wards, traits, magic, multi, forms, slots, legendary, legendaryResist, lair, inorganic, exhaustionImmune, onZero, hitRuling, art, initiative, own }: Creature) => Creature;
