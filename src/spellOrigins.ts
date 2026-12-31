import type { Catalog, Spell } from "./catalog.js";
import { subclassSpells } from "./featureOptions.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";

// TCE pages 68 and 90. These two features allow a separate, optional swap on gaining a sorcerer level.
const rules = {
  "aberrant-mind": { id: "aberrant-mind-psionic-spells", schools: ["divination", "enchantment"] },
  "clockwork-soul": { id: "clockwork-soul-clockwork-magic", schools: ["abjuration", "transmutation"] },
};
type Rule = typeof rules[keyof typeof rules];

function originRule(entry?: ClassEntry): Rule | undefined {
  const id = entry?.subclassId;
  if (entry?.classId !== "sorcerer" || !(id === "aberrant-mind" || id === "clockwork-soul")) return;
  return rules[id];
}

function validSchool(spell: Spell | undefined, level: number, schools: string[]) {
  return !!spell && spell.level === level && schools.includes(spell.school) &&
    spell.classes.some(id => ["wizard", "warlock", "sorcerer"].includes(id));
}

function gifts(c: Character, entry: ClassEntry, rule: Rule, cat: Catalog) {
  const known = new Set(c.spells.filter(k => k.classId === "sorcerer").map(k => k.id));
  const rows = subclassSpells(c, entry, cat).map((row, index) => {
    const key = rule.id + "#" + index;
    const level = cat.spells[row.spell]!.level;
    const pick = c.choices[key]?.[0];
    const spell = pick && !known.has(pick) && validSchool(cat.spells[pick], level, rule.schools) ? pick : row.spell;
    return { key, row, level, spell };
  });
  // Resolve conflicts after all replacements. A prior level may have released another row's base spell.
  const reserved = new Set(rows.filter(g => g.spell === g.row.spell).map(g => g.spell));
  let conflict = true;
  while (conflict) {
    conflict = false;
    const picked = new Set<string>();
    for (const g of rows) {
      if (g.spell === g.row.spell) continue;
      if (!reserved.has(g.spell) && !picked.has(g.spell)) {
        picked.add(g.spell);
        continue;
      }
      g.spell = g.row.spell;
      reserved.add(g.spell);
      conflict = true;
    }
  }
  return rows;
}

/** Subclass spells of one class entry, with the swaps the player has made. */
export function classSpellsWithOrigin(c: Character, entry: ClassEntry, cat: Catalog) {
  const rule = originRule(entry);
  if (!rule) return subclassSpells(c, entry, cat);
  return gifts(c, entry, rule, cat).map(({ row, spell }) => ({ ...row, spell }));
}

export function originExchange(c: Character, before: Character, cat: Catalog) {
  const entry = c.classes.find(k => k.classId === "sorcerer");
  const rule = originRule(entry);
  const previous = before.classes.find(k => k.classId === "sorcerer");
  if (!rule || !entry || (previous?.level ?? 0) + 1 !== entry.level) return;
  const rows = gifts(c, entry, rule, cat);
  const changed = rows.filter(g => c.choices[g.key]?.[0] !== before.choices[g.key]?.[0]);
  const used = new Set(rows.map(g => g.spell));
  for (const k of c.spells) if (k.classId === "sorcerer") used.add(k.id);
  const options = (key: string) => {
    const gift = rows.find(g => g.key === key);
    if (!gift || changed.length) return [];
    return Object.values(cat.spells).filter(sp => !used.has(sp.id) && validSchool(sp, gift.level, rule.schools))
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  };
  const problem = changed.length > 1 ? "За уровень можно заменить только один дар происхождения."
    : changed.some(g => g.spell !== c.choices[g.key]?.[0]) ? "Выберите допустимую замену дара происхождения." : null;
  return { rows, changed, options, problem, feature: cat.features[rule.id]! };
}

export function exchangeOriginSpell(c: Character, before: Character, key: string, id: string | undefined, cat: Catalog) {
  const exchange = originExchange(c, before, cat);
  if (!exchange) return false;
  if (id === undefined) {
    if (!exchange.changed.some(g => g.key === key)) return false;
    const old = before.choices[key];
    if (old) c.choices[key] = [...old];
    else delete c.choices[key];
    return true;
  }
  if (!exchange.options(key).some(sp => sp.id === id)) return false;
  c.choices[key] = [id];
  return true;
}
