import { heroSpellLimit } from "./progression.js";
// Какие заклинания доступны классу, какие всегда готовы и что подготовлено сейчас.
// PHB RU, с. 58, 66, 84–85, 114; TCE RU, с. 11. Лимит подготовки считает derive.ts, поле SpellcastingInfo.prepared.
import type { Catalog, Feature, Spell } from "./catalog.js";
import type { SpellcastingInfo } from "./derive.js";
import { divineLevel, grantedChoices, pickedGrants, wizardSpellFeature, type GrantedChoice } from "./featureOptions.js";
import type { CharacterBuild, KnownSpell } from "./model.js";
import type { Rest } from "./resources.js";
import { classSpellsWithOrigin } from "./spellOrigins.js";

export type Caster = Pick<SpellcastingInfo, "classId" | "prepared" | "cantrips" | "maxLevel" | "list">;

/** Готовят из всего списка своего класса, не из книги. */
export const preparesFromList = (classId: string) => ["cleric", "druid", "paladin", "artificer"].includes(classId);

// Умений, которые дают заклинания, немного. Их ищут один раз на каталог, а не для каждой строки списка.
const givers = new WeakMap<Catalog["features"], { f: Feature; grants: GrantedChoice[] }[]>();
function granting(cat: Catalog) {
  let rows = givers.get(cat.features);
  if (!rows) {
    rows = Object.values(cat.features).map(f => ({ f, grants: grantedChoices(f, cat).filter(g => !g.book) })).filter(row => row.grants.length);
    givers.set(cat.features, rows);
  }
  return rows;
}

export function classGrantedSpellIds(c: CharacterBuild, classId: string, cat: Catalog): Set<string> {
  const e = c.classes.find(x => x.classId === classId);
  const ids = new Set(granting(cat).filter(({ f }) => e && f.class === classId && f.level <= e.level &&
    (!f.subclass || f.subclass === e.subclassId) && (!f.parent || c.choices[f.parent]?.includes(f.id)))
    .flatMap(({ grants }) => grants.flatMap(g => pickedGrants(c, g, cat))));
  if (classId === "warlock" && e && e.level >= 3 && c.choices["pact-boon"]?.includes("pact-of-the-chain")) ids.add("find-familiar");
  return ids;
}

/** Subclass lists use class level, never total character level. Patron spells are choices. */
export function subclassSpellAccess(c: CharacterBuild, classId: string, cat: Catalog) {
  const entry = c.classes.find(e => e.classId === classId);
  const sub = entry?.subclassId ? cat.subclasses[entry.subclassId] : undefined;
  const ids = new Set((entry ? classSpellsWithOrigin(c, entry, cat) : []).map(s => s.spell));
  if (classId === "wizard" && entry?.subclassId === "illusion" && entry.level >= 2) ids.add("minor-illusion");
  const none = new Set<string>(), wider = sub?.spellMode === "expanded";
  return { always: wider ? none : ids, expanded: wider ? ids : none, name: sub?.name };
}

export function selectableSpell(s: Spell, c: CharacterBuild, caster: Caster, cat: Catalog): boolean {
  const access = subclassSpellAccess(c, caster.classId, cat);
  return s.level <= heroSpellLimit && s.level <= caster.maxLevel && (s.level > 0 || caster.cantrips > 0) &&
    (s.classes.includes(caster.list ?? caster.classId) || access.expanded.has(s.id) || access.always.has(s.id)
      || (caster.classId === "sorcerer" && divineLevel(c) > 0 && s.classes.includes("cleric")));
}

/** Выбрано самим игроком: без домена, клятвы и даров умений, повтор в сохранении не считается. */
export function chosenSpells(c: CharacterBuild, classId: string, cat: Catalog): KnownSpell[] {
  const { always } = subclassSpellAccess(c, classId, cat), granted = classGrantedSpellIds(c, classId, cat);
  return c.spells.filter((s, i, all) => s.classId === classId && !s.always && !always.has(s.id) && !granted.has(s.id) && cat.spells[s.id]
    && all.findIndex(x => x.id === s.id && x.classId === s.classId) === i);
}

const signature = (c: CharacterBuild, classId: string, spell?: Spell) =>
  classId === "wizard" && !!spell && wizardSpellFeature(c, spell) === "signature";

/** Всегда готовы и мест не занимают: домен, клятва, специализация, дары умений, фирменные заклинания волшебника. */
export function alwaysPrepared(c: CharacterBuild, classId: string, cat: Catalog): Set<string> {
  const ids = new Set([...subclassSpellAccess(c, classId, cat).always, ...classGrantedSpellIds(c, classId, cat)]);
  for (const s of c.spells) if (s.classId === classId && (s.always || signature(c, classId, cat.spells[s.id]))) ids.add(s.id);
  return ids;
}

/** Что занимает места в подготовке класса сейчас, без заговоров. null — класс ничего не готовит. */
export function preparation(c: CharacterBuild, caster: Caster, cat: Catalog): { ids: string[]; count: number; limit: number } | null {
  if (!caster.prepared) return null;
  const ids = chosenSpells(c, caster.classId, cat).filter(s => s.prepared && cat.spells[s.id]!.level > 0 && !signature(c, caster.classId, cat.spells[s.id]))
    .map(s => s.id);
  return { ids, count: ids.length, limit: caster.prepared.value };
}

/** Места подготовки одного класса и чем они заняты. */
export interface PreparedList { classId: string; max: number; ids: string[] }
/** Подготовка героя без его каталога: такой её хранит стол. */
export interface ReadySpells {
  /** Нет — лист прежней сборки мест не назвал. */
  prepared?: readonly PreparedList[];
  /** Всё, что герой может наложить. ritualOnly — ритуал из книги, без подготовки. */
  spells: readonly { classId: string; id: string; level: number; resourceId: string | null; ritualOnly: boolean }[];
}

export const preparedLists = (c: CharacterBuild, casters: readonly Caster[], cat: Catalog): PreparedList[] => casters.flatMap(caster => {
  const now = preparation(c, caster, cat);
  return now ? [{ classId: caster.classId, max: now.limit, ids: now.ids }] : [];
});

/** Чем подготовка после отдыха лучше возможной, undefined — в пределах. Места считаются по герою до отдыха: он готовит в его конце.
 *  early — новое после короткого отдыха, подготовку меняет только долгий (PHB RU, с. 58, 66, 84, 114).
 *  limit — занято больше мест, чем есть. Прежний список сверх лимита не ошибка, пока в него не добавили новое: мест стало меньше, а не заклинаний больше.
 *  free — готово то, что мест не заняло, хотя раньше всегда готовым не было. */
export function preparationExcess(before: ReadySpells, after: ReadySpells, kind: Rest): "early" | "limit" | "free" | undefined {
  if (!before.prepared) return;
  const list = (hero: ReadySpells, classId: string): PreparedList => hero.prepared?.find(p => p.classId === classId) ?? { classId, max: 0, ids: [] };
  for (const classId of new Set([...before.prepared, ...after.prepared ?? []].map(p => p.classId))) {
    const was = list(before, classId), now = list(after, classId), taken = new Set(now.ids);
    if (now.ids.some(id => !was.ids.includes(id))) {
      if (kind === "short") return "early";
      if (taken.size > was.max) return "limit";
    }
    const ready = (hero: ReadySpells) => hero.spells.filter(s => s.classId === classId && s.level > 0 && !s.resourceId && !s.ritualOnly).map(s => s.id);
    const always = new Set(ready(before).filter(id => !was.ids.includes(id)));
    if (ready(after).some(id => !taken.has(id) && !always.has(id))) return "free";
  }
  return;
}
