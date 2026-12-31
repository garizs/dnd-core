import { alwaysPrepared, preparation, preparesFromList, selectableSpell } from "./spellAccess.js";
/** Что сейчас подготовлено этим классом, без заговоров и всегда готовых. */
export const preparedNow = (c, caster, cat) => preparation(c, caster, cat)?.ids ?? [];
/** Подставить набор: он заменяет подготовку только своего класса. Мест не хватило — берутся первые по порядку,
 * остальные названы в over, недоступные — в missing: молча ничего не пропадает. */
export function applySet(c, caster, set, cat) {
    const { classId } = caster, ready = alwaysPrepared(c, classId, cat), limit = caster.prepared?.value ?? 0, fromList = preparesFromList(classId);
    const owned = new Set(c.spells.filter(s => s.classId === classId).map(s => s.id));
    const take = [], over = [], missing = [], always = [];
    for (const id of new Set(set.spells)) {
        const spell = cat.spells[id];
        if (ready.has(id))
            always.push(id);
        else if (!spell?.level || !(fromList || owned.has(id)) || !selectableSpell(spell, c, caster, cat))
            missing.push(id);
        else
            (take.length < limit ? take : over).push(id);
    }
    const wanted = new Set(take);
    const kept = c.spells.map(s => s.classId === classId && cat.spells[s.id]?.level && !ready.has(s.id) ? { ...s, prepared: wanted.has(s.id) } : s);
    const added = take.filter(id => !owned.has(id)).map(id => ({ classId, id, prepared: true }));
    return { spells: [...kept, ...added], take, over, missing, always, limit };
}
/** Подготовлено ли сейчас ровно то, что даёт набор. Порядок не важен. */
export function matchesSet(c, caster, set, cat) {
    const now = preparedNow(c, caster, cat), { take } = applySet(c, caster, set, cat);
    return take.length > 0 && now.length === take.length && take.every(id => now.includes(id));
}
/** Список после правки: выбранное, прежние в своём порядке. Не поместившееся, недоступное и всегда готовое остаётся в наборе,
 * пока его не уберут оттуда сами: герой дорастёт, вернёт книгу или освободит место. */
export function editSet({ spells }, fit, chosen, removed = []) {
    const now = new Set(chosen), aside = new Set([...fit.over, ...fit.missing, ...fit.always].filter(id => !removed.includes(id)));
    return [...new Set([...spells.filter(id => now.has(id)), ...chosen, ...spells.filter(id => aside.has(id))])];
}
export function freeName(sets, base) {
    const taken = new Set(sets.map(s => s.name));
    if (!taken.has(base))
        return base;
    let n = 2;
    while (taken.has(base + " " + n))
        n++;
    return base + " " + n;
}
const id = (v) => typeof v === "string" && !!v && v !== "prototype" && !Object.hasOwn(Object.prototype, v);
/** Поле spellSets из сохранения. Неизвестное заклинание допустимо: на другом устройстве книга есть. */
export function isSpellSets(v) {
    return Array.isArray(v) && new Set(v.map(s => s?.id)).size === v.length && v.every(s => !!s && typeof s === "object" && id(s.id) && id(s.classId)
        && typeof s.name === "string" && (s.goal === undefined || typeof s.goal === "string") && Array.isArray(s.spells) && s.spells.every(id));
}
