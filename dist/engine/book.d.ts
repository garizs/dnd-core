import { type Step, type Being, type Choice, type Effect, type Form, type Mod, type Part, type Pool, type Spell, type Skill_, type MobSkill, type Thing, type Zone } from "../skills/kit/index.js";
import type { Actor, Body, Build, Id, Ref, Shapechange } from "./world.js";
export type Entry = Spell | Skill_ | MobSkill;
export type Action = Entry | Being | Effect | Form | Zone;
export declare const ref: (record: Pick<Thing, "kind" | "id">) => Ref;
export declare const same: (a?: Pick<Thing, "kind" | "id">, b?: Pick<Thing, "kind" | "id">) => boolean;
export interface Template extends Body {
    card?: import("../skills/kit/index.js").MobCard;
    /** Книжное существо, с которого снята копия: нетронутые действия и особенности исполняются по его записям. */
    kin?: Ref;
    species: Ref;
    guards: readonly Mod[];
    parts: readonly Part[];
    slots?: Record<number, number>;
}
export declare const tuneKey: (what: object) => string | object;
type Node = Action | Choice | Pool;
/** Статический указатель. Ветки выбираются ссылками в записях. Номера служат только для переноса снимка. */
export declare class Book {
    private readonly base?;
    private readonly index;
    private readonly products;
    private readonly made;
    product(step: Extract<Step, {
        do: "item";
    }>): Effect | undefined;
    /** Всё, что книга уже разобрала. Копия книжного существа ссылается на те же записи, второй раз их не обходим. */
    private readonly seen;
    private knows;
    isProduct(key: Ref): boolean;
    readonly creatures: Map<string, Template>;
    private readonly common;
    readonly entries: readonly Entry[];
    /** Свои существа сцены дополняют готовую книгу, не меняя другие сцены. */
    extend(creatures: readonly Template[], nested?: readonly Part[]): Book;
    constructor(entries: readonly Entry[], creatures?: readonly Template[], base?: Book | undefined, nested?: readonly Part[]);
    get(key: Ref): Thing | undefined;
    of<K extends Node["kind"]>(kind: K, key: Ref): Extract<Node, {
        kind: K;
    }> | undefined;
    private readonly fields;
    /** Что вообще меняют настройкой этого поля. Обычное действие в неё не заглядывает. */
    tuned(field: string): ReadonlySet<unknown>;
    private readonly extra;
    /** Действия, которыми другое умение дополняет этот эффект: модель доспеха, гости сосуда, защитная связь. */
    additions(key: Ref): readonly {
        owner: Ref;
        parts: readonly Part[];
    }[];
    action(key: Ref): Action | undefined;
    private readonly byBuild;
    owned(hero: Build): Ref[];
    ownedBy(unit: Actor): Ref[];
    mobForm(shape?: Shapechange): import("../skills/kit/mob.js").MobForm | undefined;
    partsFor(def: Action, species?: Id, shape?: Shapechange): readonly Part[];
}
export {};
