import type { Catalog, Spell } from "./catalog.js";
import type { SpellcastingInfo } from "./derive.js";
import type { CharacterBuild, KnownSpell } from "./model.js";
import type { Rest } from "./resources.js";
export type Caster = Pick<SpellcastingInfo, "classId" | "prepared" | "cantrips" | "maxLevel" | "list">;
/** Готовят из всего списка своего класса, не из книги. */
export declare const preparesFromList: (classId: string) => boolean;
export declare function classGrantedSpellIds(c: CharacterBuild, classId: string, cat: Catalog): Set<string>;
/** Subclass lists use class level, never total character level. Patron spells are choices. */
export declare function subclassSpellAccess(c: CharacterBuild, classId: string, cat: Catalog): {
    always: Set<string>;
    expanded: Set<string>;
    name: string | undefined;
};
export declare function selectableSpell(s: Spell, c: CharacterBuild, caster: Caster, cat: Catalog): boolean;
/** Выбрано самим игроком: без домена, клятвы и даров умений, повтор в сохранении не считается. */
export declare function chosenSpells(c: CharacterBuild, classId: string, cat: Catalog): KnownSpell[];
/** Всегда готовы и мест не занимают: домен, клятва, специализация, дары умений, фирменные заклинания волшебника. */
export declare function alwaysPrepared(c: CharacterBuild, classId: string, cat: Catalog): Set<string>;
/** Что занимает места в подготовке класса сейчас, без заговоров. null — класс ничего не готовит. */
export declare function preparation(c: CharacterBuild, caster: Caster, cat: Catalog): {
    ids: string[];
    count: number;
    limit: number;
} | null;
/** Места подготовки одного класса и чем они заняты. */
export interface PreparedList {
    classId: string;
    max: number;
    ids: string[];
}
/** Подготовка героя без его каталога: такой её хранит стол. */
export interface ReadySpells {
    /** Нет — лист прежней сборки мест не назвал. */
    prepared?: readonly PreparedList[];
    /** Всё, что герой может наложить. ritualOnly — ритуал из книги, без подготовки. */
    spells: readonly {
        classId: string;
        id: string;
        level: number;
        resourceId: string | null;
        ritualOnly: boolean;
    }[];
}
export declare const preparedLists: (c: CharacterBuild, casters: readonly Caster[], cat: Catalog) => PreparedList[];
/** Чем подготовка после отдыха лучше возможной, undefined — в пределах. Места считаются по герою до отдыха: он готовит в его конце.
 *  early — новое после короткого отдыха, подготовку меняет только долгий (PHB RU, с. 58, 66, 84, 114).
 *  limit — занято больше мест, чем есть. Прежний список сверх лимита не ошибка, пока в него не добавили новое: мест стало меньше, а не заклинаний больше.
 *  free — готово то, что мест не заняло, хотя раньше всегда готовым не было. */
export declare function preparationExcess(before: ReadySpells, after: ReadySpells, kind: Rest): "early" | "limit" | "free" | undefined;
