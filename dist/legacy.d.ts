import type { ActiveEffect, OnField, Stamp } from "./mechanic.js";
/** Отметки состояний без источника и срока: лист хранит список, стол — флаги. Чужие слова пропускаются.
 *  scope — окончание номера, чтобы отметки двух фигур одной сцены не совпали. */
export declare function fromConditions(who: string, ids: readonly string[], level?: number, sources?: Readonly<Record<string, string>>, scope?: string): ActiveEffect[];
/** Флаги фигуры за столом: { restrained: true, exhaustion: 2 } и страх с известным источником. */
export declare function fromFlags(who: string, flags: Readonly<Record<string, boolean | number | undefined>>, fearSource?: string | null, scope?: string): ActiveEffect[];
/** Запись vitals.effects листа. Имя заклинания в ней служит номером, поэтому двух одинаковых быть не может. */
export interface OldEffect {
    id: string;
    target: "self" | "other";
    slot: number;
    /** Секунды. Нет — срок определяет мастер. */
    remaining?: number;
    concentration?: boolean;
    condition?: string;
    cast?: number;
    targetName?: string;
    hexAbility?: string;
    flameType?: string;
    featureName?: string;
}
export interface OldHero {
    id: string;
    conditions: readonly string[];
    exhaustion: number;
    effects: readonly OldEffect[];
    /** Состояния, отмеченные вручную, даже если их же даёт заклинание. */
    manual?: readonly string[];
    sources?: Readonly<Record<string, string>>;
}
/** Номер, который получает старая запись. */
export declare const oldUid: (id: string) => string;
export declare const oldTarget: (name?: string) => string;
/** Герой старого листа. Чего нет в книге, то остаётся с именем и сроком, но без влияния: Core его не придумывает. */
export declare function fromHero(hero: OldHero, name?: (id: string) => string | undefined, now?: Stamp): ActiveEffect[];
export declare const text: (x: unknown, max?: number) => x is string;
export declare const plain: (x: unknown) => x is Record<string, unknown>;
export declare const number: (x: unknown, max: number) => boolean;
/** Самый длинный выбор в действии — тела зверей: у «Превращения» их больше восьмидесяти. */
export declare const longest = 256;
/** Вложенные исходы проверяются только на размер: их разбирает тот, кто исполняет. Самое большое число — сто лет в минутах: «Воскрешение», PHB RU, с. 217. */
export declare const bounded: (x: unknown, depth?: number, words?: number, most?: number) => boolean;
export declare const timed: (u: unknown) => boolean;
export declare function isActiveEffect(x: unknown): x is ActiveEffect;
/** Только поля модели: посторонние свойства из чужого файла дальше не идут. */
export declare function plainEffect(e: ActiveEffect): ActiveEffect;
export declare const isEffectList: (x: unknown) => x is ActiveEffect[];
export declare const maybe: (x: unknown, ok: (x: unknown) => boolean) => boolean, among: (...list: unknown[]) => (x: unknown) => boolean;
export declare const upTo: (max: number) => (x: unknown) => boolean, yes: (x: unknown) => x is true;
export declare const many: (x: unknown, max: number, ok: (x: unknown) => boolean) => boolean, named: (x: unknown) => boolean;
export declare const isPlaced: (x: unknown) => boolean;
/** Годятся ли места сцены из файла: форма, пределы, разные номера. */
export declare const isFieldList: (x: unknown) => x is OnField[];
export declare const kept: <T extends object>(fields: T) => T;
/** Только поля модели, как у plainEffect. */
export declare function plainPlace(one: OnField): OnField;
