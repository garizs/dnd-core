import type { Catalog, Feature, CharClass, Ability } from "./catalog.js";
import type { CharacterBuild as Character, ClassEntry } from "./model.js";
import { availableAt } from "./featureOptions.js";

// PHB 2014 pp. 15, 163–165. Class thresholds use individual levels.
// Доступные игроку уровни стола. Сохранения прежних высоких уровней читаются без усечения.
export const heroLevelLimit = 12;
export const heroSpellLimit = 6;

export const totalLevel = (c: { classes: readonly Pick<ClassEntry, "level">[] }) =>
  c.classes.reduce((sum, e) => sum + e.level, 0);

export interface ActiveFeature {
  feature: Feature;
  classId: string;
}

const FULL_CASTERS = new Set(["bard", "cleric", "druid", "sorcerer", "wizard"]);
const HALF_CASTERS = new Set(["paladin", "ranger"]);

/** choices key holding the optional class features (Tasha's) enabled for a class */
export const optionalKey = (classId: string) => `optional:${classId}`;

/** PHB multiclass caster level contributed by one class (book classes declare their progression) */
function casterLevelOf(cls: { id: string; casting: CharClass["casting"] }, level: number): number {
  const p = cls.casting?.progression;
  if (p === "full" || (!p && FULL_CASTERS.has(cls.id))) return level;
  if (p === "halfUp") return Math.ceil(level / 2);
  if (p === "half" || (!p && HALF_CASTERS.has(cls.id))) return Math.floor(level / 2);
  return 0;
}

/** Рост не зависит от названий или описаний. Серверу достаточно числовой части того же каталога. */
type Step = { level: number; features: string[] };
type Learned = Pick<Feature, "id" | "class" | "level" | "optional"> &
  Partial<Pick<Feature, "parent" | "choice" | "invocations">> & { effects?: (import("./effects.js").Effect | null)[] };
export interface Advancement<F extends Learned = Learned> {
  classes: Record<string, { levels: Step[] }>;
  subclasses: Record<string, { levels: Step[] }>;
  features: Record<string, F>;
}
export function classFeatures<F extends Learned>(c: Pick<Character, "classes" | "choices">, cat: Advancement<F>) {
  const classLevel = (id: string) => c.classes.find((e) => e.classId === id)?.level ?? 0;
  const features: {feature: F; classId: string}[] = [];
  const featureIds = new Set<string>();
  const addFeature = (id: string, classId: string) => {
    let f = cat.features[id];
    if (!f || featureIds.has(id)) return;
    if (c.classes[0]?.classId !== classId) {
      if (id === "monk-starting-tools" || id === "artificer-starting-tools") return;
      if (id === "bard-starting-tools") f = { ...f, effects: f.effects?.map((eff) => eff?.k === "toolChoice" ? { ...eff, n: 1 } : eff) };
    }
    // Replacement features from Tasha's remove the original benefits and prompts together.
    const enabled = c.choices[optionalKey(classId)] ?? [];
    if (classId === "ranger" && (
      (enabled.includes("favored-foe") && id.startsWith("favored-enemy-")) ||
      (enabled.includes("deft-explorer") && id.startsWith("natural-explorer-")) ||
      (enabled.includes("ranger-primal-awareness") && id === "primeval-awareness") ||
      (enabled.includes("natures-veil") && id === "hide-in-plain-sight"))) return;
    if (classId === "cleric" && enabled.includes("blessed-strikes") && /(?:divine-strike(?:-improved)?|potent-spellcasting)$/.test(id)) return;
    featureIds.add(id);
    features.push({ feature: f, classId });
    const options = f.choice?.kind === "feature" ? f.choice.options : f.invocations;
    if (options) for (const opt of c.choices[id] ?? []) {
      if (options.includes(opt) && cat.features[opt] && availableAt(f, cat.features[opt]) <= classLevel(classId)) addFeature(opt, classId);
    }
  };
  for (const e of c.classes) {
    const cls = cat.classes[e.classId];
    if (!cls) continue;
    for (const lv of cls.levels.filter((l) => l.level <= e.level)) for (const f of lv.features) addFeature(f, e.classId);
    const sub = e.subclassId ? cat.subclasses[e.subclassId] : null;
    if (sub) for (const lv of sub.levels.filter((l) => l.level <= e.level)) for (const f of lv.features) addFeature(f, e.classId);
    // optional class features (Tasha's) the player turned on
    const options = new Set(c.choices[optionalKey(e.classId)] ?? []);
    if (options.has("deft-explorer")) { options.add("deft-explorer-roving"); options.add("deft-explorer-tireless"); }
    if (options.has("primal-knowledge")) options.add("primal-knowledge-improvement");
    for (const id of options) {
      const f = cat.features[id];
      if (f?.optional && !f.parent && f.class === e.classId && f.level <= e.level) addFeature(id, e.classId);
    }
  }
  return { features, addFeature, has: (id: string) => featureIds.has(id) };
}

// PHB 2014 p. 165. Pact Magic stays separate from Spellcasting.
export function spellPools(classes: readonly ClassEntry[], cat: Pick<Catalog, "classes" | "subclasses">) {
  // PHB 2014 pp. 75, 98. Subclass tables use class level even if the
  // combined slot pool unlocks higher slots.
  const subCasters = classes.flatMap(e => {
    const sub = e.subclassId ? cat.subclasses[e.subclassId] : undefined;
    if (!sub?.casting) return [];
    const sc = sub.casting;
    const at = <T,>(tbl: Record<string, T>): T | undefined => {
      const k = Object.keys(tbl).map(Number).filter((x) => x <= e.level).sort((x, y) => y - x)[0];
      return k != null ? tbl[String(k)] : undefined;
    };
    const slotRow = at(sc.slots);
    if (!slotRow) return [];
    const slots9 = Array.from({ length: 9 }, (_, i) => slotRow[i] ?? 0);
    return [{
      classId: e.classId, level: e.level, name: sub.name, ability: sc.ability, list: sc.list,
      slots: slots9, known: at(sc.known) ?? null, cantrips: at(sc.cantrips) ?? 0,
    }];
  });
  // slots: one spellcasting class -> its own table; several -> PHB multiclass table
  const slotClasses = classes.filter((e) => {
    const cls = cat.classes[e.classId];
    return cls?.casting && e.classId !== "warlock" && e.level >= cls.casting.level;
  });
  let slots = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  if (slotClasses.length === 1 && subCasters.length === 0) {
    const e = slotClasses[0]!;
    slots = [...(cat.classes[e.classId]?.levels[e.level - 1]?.spell?.slots ?? slots)];
  } else if (slotClasses.length === 0 && subCasters.length === 1) {
    slots = [...subCasters[0]!.slots];
  } else if (slotClasses.length + subCasters.length > 1) {
    // PHB multiclassing: full levels + half of paladin/ranger + a third of Eldritch Knight / Arcane Trickster (rounded down)
    const casterLevel =
      slotClasses.reduce((s, e) => s + casterLevelOf(cat.classes[e.classId]!, e.level), 0) +
      subCasters.reduce((s, x) => s + Math.floor(x.level / 3), 0);
    // the multiclass spellcaster table equals the full-caster (wizard) slot progression
    if (casterLevel > 0) slots = [...(cat.classes.wizard?.levels[Math.min(20, casterLevel) - 1]?.spell?.slots ?? slots)];
  }
  let pact: { level: number; count: number } | null = null;
  const wl = classes.find(e => e.classId === "warlock")?.level;
  if (wl) {
    const s = cat.classes.warlock?.levels[wl - 1]?.spell?.slots ?? [];
    const idx = s.findIndex((n) => n > 0);
    if (idx >= 0) pact = { level: idx + 1, count: s[idx]! };
  }

  return { slots, pact, subCasters };
}

export function meetsRequirements(cls: Pick<CharClass, "multiclass">, scores: Record<Ability, { value: number }>) {
  const ok = (r: CharClass["multiclass"][number]) => scores[r.ability].value >= r.min;
  return cls.multiclass.some(r => r.any) ? cls.multiclass.some(ok) : cls.multiclass.every(ok);
}

export function hasAsi(cls: CharClass, level: number) {
  return cls.levels[level - 1]?.features.some(f => f.includes("ability-score-improvement")) ?? false;
}

// PHB 2014 p. 15. Preserve the deficit when gaining max HP. A level up
// does not double as a heal for a character at zero.
export function hpAfterLevel(current: number, previousMax: number, nextMax: number) {
  return current > 0 ? Math.min(nextMax, current + Math.max(0, nextMax - previousMax)) : current;
}

export function nextClasses(c: Pick<Character, "classes" | "hpMethod">, id: string): ClassEntry[] {
  if (totalLevel(c) >= heroLevelLimit) throw new RangeError("Предел уровня · " + heroLevelLimit);
  const classes = c.classes.map(e => ({ ...e, hpRolls: c.hpMethod === "average" ? [] : [...e.hpRolls] }));
  let entry = classes.find(e => e.classId === id);
  if (!entry) {
    entry = { classId: id, level: 0, subclassId: null, hpRolls: [] };
    classes.push(entry);
  }
  entry.level++;
  while (entry.hpRolls.length < entry.level) entry.hpRolls.push(null);
  entry.hpRolls[entry.level - 1] = null;
  return classes;
}

// PHB 2014 pp. 12, 15, 163, 186. Maximize the die at character level one
// only. Apply the minimum to each subsequent gain separately.
export function hitPointGains(c: Pick<Character, "classes" | "hpMethod" | "hitDiceUsed">,
    cat: { classes: Record<string, { name: string; hitDie: number }> }, constitutionModifier: number) {
  const gains: { name: string; level: number; die: number; sum: number }[] = [];
  const hitDiceMap = new Map<number, number>();
  let hpMinimum = 0;
  c.classes.forEach((e, ci) => {
    const cls = cat.classes[e.classId];
    if (!cls) return;
    const d = cls.hitDie;
    hitDiceMap.set(d, (hitDiceMap.get(d) ?? 0) + e.level);
    let sum = 0;
    for (let lv = 1; lv <= e.level; lv++) {
      if (ci === 0 && lv === 1) sum += d; // PHB: max at 1st level
      else {
        const rolled = c.hpMethod === "rolled" ? e.hpRolls[lv - 1] : null;
        const gain = rolled ?? d / 2 + 1;
        sum += gain;
        hpMinimum += Math.max(0, 1 - (gain + constitutionModifier));
      }
    }
    gains.push({ name: cls.name, level: e.level, die: d, sum });
  });
  const hitDice = [...hitDiceMap.entries()].sort((a, b) => b[0] - a[0]).map(([die, total]) => ({ die, total, used: c.hitDiceUsed[die] ?? 0 }));
  return { gains, hpMinimum, hitDice };
}
