import type { Catalog } from "./catalog.js";
import type { CharacterBuild, KnownSpell, SpellSet } from "./model.js";
import { type Caster } from "./spellAccess.js";
export type { SpellSet } from "./model.js";
/** Что сейчас подготовлено этим классом, без заговоров и всегда готовых. */
export declare const preparedNow: (c: CharacterBuild, caster: Caster, cat: Catalog) => string[];
export interface SetFit {
    /** Заклинания героя с подготовкой по набору. Другие классы и заговоры как были. */
    spells: KnownSpell[];
    /** Займут места. */
    take: string[];
    /** Мест не хватило. */
    over: string[];
    /** Сейчас нельзя: не тот список или уровень, нет в книге волшебника, нет в каталоге. */
    missing: string[];
    /** Готовы и без набора, места не занимают. */
    always: string[];
    limit: number;
}
/** Подставить набор: он заменяет подготовку только своего класса. Мест не хватило — берутся первые по порядку,
 * остальные названы в over, недоступные — в missing: молча ничего не пропадает. */
export declare function applySet(c: CharacterBuild, caster: Caster, set: Pick<SpellSet, "spells">, cat: Catalog): SetFit;
/** Подготовлено ли сейчас ровно то, что даёт набор. Порядок не важен. */
export declare function matchesSet(c: CharacterBuild, caster: Caster, set: Pick<SpellSet, "spells">, cat: Catalog): boolean;
/** Список после правки: выбранное, прежние в своём порядке. Не поместившееся, недоступное и всегда готовое остаётся в наборе,
 * пока его не уберут оттуда сами: герой дорастёт, вернёт книгу или освободит место. */
export declare function editSet({ spells }: Pick<SpellSet, "spells">, fit: Pick<SetFit, "over" | "missing" | "always">, chosen: readonly string[], removed?: readonly string[]): string[];
export declare function freeName(sets: readonly Pick<SpellSet, "name">[], base: string): string;
/** Поле spellSets из сохранения. Неизвестное заклинание допустимо: на другом устройстве книга есть. */
export declare function isSpellSets(v: unknown): v is SpellSet[];
