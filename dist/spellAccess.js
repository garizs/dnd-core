import { heroSpellLimit } from "./progression.js";
import { divineLevel, grantedChoices, pickedGrants, wizardSpellFeature } from "./featureOptions.js";
import { classSpellsWithOrigin } from "./spellOrigins.js";
/** Готовят из всего списка своего класса, не из книги. */
export const preparesFromList = (classId) => ["cleric", "druid", "paladin", "artificer"].includes(classId);
// Умений, которые дают заклинания, немного. Их ищут один раз на каталог, а не для каждой строки списка.
const givers = new WeakMap();
function granting(cat) {
    let rows = givers.get(cat.features);
    if (!rows) {
        rows = Object.values(cat.features).map(f => ({ f, grants: grantedChoices(f, cat).filter(g => !g.book) })).filter(row => row.grants.length);
        givers.set(cat.features, rows);
    }
    return rows;
}
export function classGrantedSpellIds(c, classId, cat) {
    const e = c.classes.find(x => x.classId === classId);
    const ids = new Set(granting(cat).filter(({ f }) => e && f.class === classId && f.level <= e.level &&
        (!f.subclass || f.subclass === e.subclassId) && (!f.parent || c.choices[f.parent]?.includes(f.id)))
        .flatMap(({ grants }) => grants.flatMap(g => pickedGrants(c, g, cat))));
    if (classId === "warlock" && e && e.level >= 3 && c.choices["pact-boon"]?.includes("pact-of-the-chain"))
        ids.add("find-familiar");
    return ids;
}
/** Subclass lists use class level, never total character level. Patron spells are choices. */
export function subclassSpellAccess(c, classId, cat) {
    const entry = c.classes.find(e => e.classId === classId);
    const sub = entry?.subclassId ? cat.subclasses[entry.subclassId] : undefined;
    const ids = new Set((entry ? classSpellsWithOrigin(c, entry, cat) : []).map(s => s.spell));
    if (classId === "wizard" && entry?.subclassId === "illusion" && entry.level >= 2)
        ids.add("minor-illusion");
    const none = new Set(), wider = sub?.spellMode === "expanded";
    return { always: wider ? none : ids, expanded: wider ? ids : none, name: sub?.name };
}
export function selectableSpell(s, c, caster, cat) {
    const access = subclassSpellAccess(c, caster.classId, cat);
    return s.level <= heroSpellLimit && s.level <= caster.maxLevel && (s.level > 0 || caster.cantrips > 0) &&
        (s.classes.includes(caster.list ?? caster.classId) || access.expanded.has(s.id) || access.always.has(s.id)
            || (caster.classId === "sorcerer" && divineLevel(c) > 0 && s.classes.includes("cleric")));
}
/** Выбрано самим игроком: без домена, клятвы и даров умений, повтор в сохранении не считается. */
export function chosenSpells(c, classId, cat) {
    const { always } = subclassSpellAccess(c, classId, cat), granted = classGrantedSpellIds(c, classId, cat);
    return c.spells.filter((s, i, all) => s.classId === classId && !s.always && !always.has(s.id) && !granted.has(s.id) && cat.spells[s.id]
        && all.findIndex(x => x.id === s.id && x.classId === s.classId) === i);
}
const signature = (c, classId, spell) => classId === "wizard" && !!spell && wizardSpellFeature(c, spell) === "signature";
/** Всегда готовы и мест не занимают: домен, клятва, специализация, дары умений, фирменные заклинания волшебника. */
export function alwaysPrepared(c, classId, cat) {
    const ids = new Set([...subclassSpellAccess(c, classId, cat).always, ...classGrantedSpellIds(c, classId, cat)]);
    for (const s of c.spells)
        if (s.classId === classId && (s.always || signature(c, classId, cat.spells[s.id])))
            ids.add(s.id);
    return ids;
}
/** Что занимает места в подготовке класса сейчас, без заговоров. null — класс ничего не готовит. */
export function preparation(c, caster, cat) {
    if (!caster.prepared)
        return null;
    const ids = chosenSpells(c, caster.classId, cat).filter(s => s.prepared && cat.spells[s.id].level > 0 && !signature(c, caster.classId, cat.spells[s.id]))
        .map(s => s.id);
    return { ids, count: ids.length, limit: caster.prepared.value };
}
export const preparedLists = (c, casters, cat) => casters.flatMap(caster => {
    const now = preparation(c, caster, cat);
    return now ? [{ classId: caster.classId, max: now.limit, ids: now.ids }] : [];
});
/** Чем подготовка после отдыха лучше возможной, undefined — в пределах. Места считаются по герою до отдыха: он готовит в его конце.
 *  early — новое после короткого отдыха, подготовку меняет только долгий (PHB RU, с. 58, 66, 84, 114).
 *  limit — занято больше мест, чем есть. Прежний список сверх лимита не ошибка, пока в него не добавили новое: мест стало меньше, а не заклинаний больше.
 *  free — готово то, что мест не заняло, хотя раньше всегда готовым не было. */
export function preparationExcess(before, after, kind) {
    if (!before.prepared)
        return;
    const list = (hero, classId) => hero.prepared?.find(p => p.classId === classId) ?? { classId, max: 0, ids: [] };
    for (const classId of new Set([...before.prepared, ...after.prepared ?? []].map(p => p.classId))) {
        const was = list(before, classId), now = list(after, classId), taken = new Set(now.ids);
        if (now.ids.some(id => !was.ids.includes(id))) {
            if (kind === "short")
                return "early";
            if (taken.size > was.max)
                return "limit";
        }
        const ready = (hero) => hero.spells.filter(s => s.classId === classId && s.level > 0 && !s.resourceId && !s.ritualOnly).map(s => s.id);
        const always = new Set(ready(before).filter(id => !was.ids.includes(id)));
        if (ready(after).some(id => !taken.has(id) && !always.has(id)))
            return "free";
    }
    return;
}
