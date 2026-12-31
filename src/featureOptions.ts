import type { Catalog, Feature, Spell } from "./catalog.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";
import { taught } from "./skills/heroes/grants.js";
export const trainingOf = (id: string) => taught[id.split("#")[0]!];
import { countAt, type Effect } from "./effects.js";

/** A row with a feature belongs to one option of the subclass: the land of a circle, the kind of a genie. */
export function subclassSpells(c: Character, e: ClassEntry, cat: Catalog) {
  const sub = e.subclassId ? cat.subclasses[e.subclassId] : undefined;
  return (sub?.spells ?? []).filter((s) => s.level <= e.level && (!s.feature || !!c.choices[cat.features[s.feature]?.parent ?? ""]?.includes(s.feature)));
}

// Alternatives in the options list still count towards the parent feature's quota.
export function optionalFeature(f: Feature) {
  return f.optional && !f.parent && !["deft-explorer-roving", "deft-explorer-tireless", "primal-knowledge-improvement"].includes(f.id);
}

export function featureCount(f: Feature, level: number, catalog: Catalog) {
  if (!level || f.level > level) return 0;
  if (f.invocations) return Number(catalog.classes.warlock?.levels[level - 1]?.cs?.invocations_known ?? 0);
  return f.choice ? countAt(f.choice.n, level) : 0;
}

export function availableAt(parent: Pick<Feature, "id">, option: Pick<Feature, "level">) {
  return trainingOf(parent.id)?.since ?? option.level;
}

/** Тот же список, что у класса, с собственным ключом и количеством выборов. */
export function taughtFeature(c: Character, key: string, choice: Extract<Effect, { k: "featureChoice" }>, catalog: Catalog): Feature | undefined {
  const list = catalog.features[choice.from], first = c.classes[0];
  if (!first || list?.choice?.kind !== "feature") return;
  return { ...list, id: key, class: first.classId, level: trainingOf(key)?.since ?? list.level, choice: { ...list.choice, n: choice.n } };
}

// Additional requirements from Xanathar's and Tasha's, absent from the SRD prerequisites.
const pactRequirements: Record<string, string[]> = {
  "pact-of-the-tome": ["eldritch-invocation-gift-of-the-protectors", "eldritch-invocation-far-scribe", "aspect-of-the-moon"],
  "pact-of-the-chain": ["eldritch-invocation-investment-of-the-chain-master", "gift-of-the-ever-living-ones"],
  "pact-of-the-talisman": ["eldritch-invocation-protection-of-the-talisman", "eldritch-invocation-rebuke-of-the-talisman", "eldritch-invocation-bond-of-the-talisman"],
  "pact-of-the-blade": ["eldritch-smite", "improved-pact-weapon"],
};
export function optionRestriction(c: Character, f: Feature, opt: Feature, level: number, catalog: Catalog, active?: readonly { feature: Feature }[]) {
  const min = availableAt(f, opt);
  if (min > level) return `С ${min} уровня класса`;
  const sameOption = (id: string) => id.replace(/^(fighter-|ranger-)?fighting-style-/, "style-");
  // При смене стиля или подкласса прежнее значение может остаться в сохранении.
  if (active && trainingOf(f.id)) {
    if (!c.choices[f.id]?.includes(opt.id) && active.some(a => a.feature.id === opt.id)) return "Уже выбрано другим умением";
  } else if (Object.entries(c.choices).some(([other, ids]) => other !== f.id &&
    catalog.features[other]?.choice?.kind === "feature" && c.classes.some((e) => e.classId === catalog.features[other]?.class && e.level >= catalog.features[other]!.level) &&
    ids.some((id) => sameOption(id) === sameOption(opt.id)))) return "Уже выбрано другим умением";
  if (!f.invocations) return;
  let pact = Object.keys(pactRequirements).find((key) => pactRequirements[key]?.includes(opt.id));
  let spell = ["lance-of-lethargy", "grasp-of-hadar"].includes(opt.id) ? "eldritch-blast" : undefined;
  for (const prereq of opt.prereq ?? []) {
    const p = prereq as { spell?: string; feature?: string };
    if (p.feature) pact = p.feature.split("/").pop();
    if (p.spell) spell = p.spell.split("/").pop();
  }
  if (pact && !c.choices["pact-boon"]?.includes(pact)) return `Требуется «${catalog.features[pact]?.name}»`;
  if (spell && !c.spells.some((s) => s.id === spell) && !c.choices["pact-of-the-tome"]?.includes(spell))
    return `Требуется «${catalog.spells[spell]?.name}»`;
}

// XGE p. 60, PHB 2014 p. 101. Subsequent replacements must be cleric spells
// the sorcerer can learn at this class level, even when multiclassing.
export const divineMagic = "divine-soul-divine-magic";
export const affinities: Record<string, string> = {
  "cure-wounds": "Добро", "inflict-wounds": "Зло", bless: "Закон", bane: "Хаос",
  "protection-from-evil-and-good": "Нейтралитет",
};
export function divineLevel(c: Character) {
  return c.classes.find(e => e.classId === "sorcerer" && e.subclassId === "divine-soul")?.level ?? 0;
}
export function divineSpell(c: Character, spell: Spell) {
  const level = divineLevel(c);
  return level > 0 && spell.level >= 1 && spell.level <= Math.min(9, Math.ceil(level / 2))
    && spell.classes.includes("cleric") && (level > 1 || Object.hasOwn(affinities, spell.id));
}

export interface GrantedChoice {
  key: string;
  title: string;
  count: number;
  list?: string;
  min: number;
  max: number;
  specific?: string[];
  arcanum?: boolean;
  book?: boolean;
  ritualOnly?: boolean;
}

// Use the granting feature's level, even when revisiting it at a much higher level.
export function grantedChoices(f: Feature, catalog: Catalog): GrantedChoice[] {
  const cantrips = (count: number, list?: string, specific?: string[]): GrantedChoice[] => [{
    key: f.id, title: list ? `Заговоры · ${catalog.classes[list]?.name ?? list}` : "Заговоры на выбор", count, list, specific, min: 0, max: 0,
  }];
  switch (f.id) {
    case divineMagic: return [{ key: f.id, title: "Заклинание сверх лимита", count: 1, min: 1, max: 9, list: "cleric" }];
    case "spell-mastery": return [1, 2].map((n) => ({
      key: `${f.id}#${n}`, title: `Из книги · ${n} ур.`, count: 1, min: n, max: n, list: "wizard", book: true,
    }));
    case "signature-spell": return [{ key: f.id, title: "Из книги · 3 ур.", count: 2, min: 3, max: 3, list: "wizard", book: true }];
    case "eldritch-invocation-book-of-ancient-secrets":
      return [{ key: f.id, title: "Ритуалы · 1 ур.", count: 2, min: 1, max: 1, ritualOnly: true }];
    case "nature-acolyte-of-nature": return cantrips(1, "druid");
    case "arcana-arcane-initiate": return cantrips(2, "wizard");
    case "bonus-cantrip": return cantrips(1, "druid");
    case "pact-of-the-tome": return cantrips(3);
    case "fighting-style-blessed-warrior": return cantrips(2, "cleric");
    case "ranger-fighting-style-druidic-warrior": return cantrips(2, "druid");
    case "arcane-archer-arcane-archer-lore": return cantrips(1, undefined, ["prestidigitation", "druidcraft"]);
    case "arcana-arcane-mastery": return [6, 7, 8, 9].map((n) => ({
      key: `${f.id}#${n}`, title: `Заклинание волшебника · ${n} ур.`, count: 1, list: "wizard", min: n, max: n,
    }));
  }
  if (/^(additional-)?magical-secrets/.test(f.id)) {
    const max = Math.min(9, Math.ceil(f.level / 2));
    return [{ key: f.id, title: `Любой класс · до ${max} ур.`, count: 2, min: 0, max }];
  }
  if (f.id.startsWith("mystic-arcanum-")) {
    const n = (f.level + 1) / 2;
    return [{ key: f.id, title: `Арканум · ${n} ур.`, count: 1, list: "warlock", min: n, max: n, arcanum: true }];
  }
  return [];
}
export function matchesGrant(g: GrantedChoice, spell: Spell, c: Character) {
  if (g.key === divineMagic) return divineSpell(c, spell);
  return (!g.ritualOnly || spell.ritual) && spell.level >= g.min && spell.level <= g.max && (!g.list || spell.classes.includes(g.list)) && (!g.specific || g.specific.includes(spell.id));
}
export function pickedGrants(c: Character, g: GrantedChoice, cat: Catalog) {
  return [...new Set(c.choices[g.key] ?? [])].filter((id) => cat.spells[id] && matchesGrant(g, cat.spells[id], c) &&
    (!g.book || c.spells.some((s) => s.classId === "wizard" && s.id === id))).slice(0, g.count);
}

export function wizardSpellFeature(c: Character, spell: Spell) {
  const wizard = c.classes.find((e) => e.classId === "wizard");
  if (!wizard || wizard.level < 18 || !c.spells.some((s) => s.classId === "wizard" && s.id === spell.id)) return;
  if (wizard.level >= 20 && spell.level === 3 && c.choices["signature-spell"]?.slice(0, 2).includes(spell.id)) return "signature";
  if ([1, 2].includes(spell.level) && c.choices["spell-mastery#" + spell.level]?.[0] === spell.id) return "mastery";
}
