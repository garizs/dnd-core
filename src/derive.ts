import { bindSheet } from "./engine/heroRead.js";
import { maneuverDc } from "./skills/heroes/fighter.js";
import { songOfRestDie } from "./skills/heroes/bard.js";
import { seed } from "./engine/frame.js";
import { amount } from "./engine/numbers.js";
import { sheetStocks } from "./engine/heroStock.js";
import { reading } from "./engine/heroSheet.js";
import { untrainedArmor } from "./engine/sources.js";
import { statSpeed } from "./engine/value.js";
import { abilities as bookAbilities, stats, of, skills as skillBook } from "./skills/kit/index.js";
import { armRows } from "./engine/heroArms.js";
import { trainingOf } from "./featureOptions.js";
import { abilityModifier as mod, proficiencyBonus as profByLevel } from "./character.js";
import type { ExtraDamage } from "./items.js";
import { grantedChoices, pickedGrants, subclassSpells, wizardSpellFeature } from "./featureOptions.js";
import { AASIMAR, REVELATION, WINGS, aasimarBonuses, revelationChoice } from "./ancestry.js";
import type { CharacterBuild, InvItem } from "./model.js";
import { ABILITIES, type Ability, type Equipment, type Feat, type MagicItem, type Trait,
  type Catalog, type Background, type ItemEffect } from "./catalog.js";
import { enabledRules, CHOICE_KINDS, fitsSpellChoice, choiceKey, countAt, dieAt, evalExpr, type Effect, type EffectOwner, type Expr } from "./effects.js";
import type { DiceExpr } from "./dice.js";
import { formatMod } from "./notation.js";
import { classFeatures, spellPools, totalLevel, type ActiveFeature } from "./progression.js";
import { usesResourceId, type Resource } from "./resources.js";
export { optionalKey, type ActiveFeature } from "./progression.js";
export type { Resource } from "./resources.js";

/** References to the host's rules for this one evaluation. */
export interface Rules {
  catalog: Catalog;
  background?: Background | null;
  custom?: { skills: string[]; tools: string[]; languages: string[]; hasFeature: boolean } | null;
  itemEffects?: Record<string, Pick<ItemEffect, "mods">>;
  baseWeapons?: Record<string, string>;
}

const PREPARED_CASTERS = new Set(["cleric", "druid", "wizard", "paladin"]);

export interface Part {
  label: string;
  value: number;
}
export interface Calc {
  value: number;
  parts: Part[];
}
export function calc(parts: Part[]): Calc {
  const kept = parts.filter((p, i) => p.value !== 0 || i === 0);
  return { value: kept.reduce((s, p) => s + p.value, 0), parts: kept };
}

export { mod, profByLevel };

const SHORT: Record<Ability, string> = { str: "СИЛ", dex: "ЛОВ", con: "ТЕЛ", int: "ИНТ", wis: "МДР", cha: "ХАР" };
export const abilityShort = (a: Ability) => SHORT[a];

export type ProfLevel = "none" | "half" | "prof" | "expert";

export interface SpellcastingInfo {
  classId: string;
  className: string;
  ability: Ability;
  dc: Calc;
  attack: Calc;
  /** max prepared spells (prepared casters) or null */
  prepared: Calc | null;
  /** spells known (known casters) or null */
  known: number | null;
  cantrips: number;
  /** highest spell level this class can learn/prepare */
  maxLevel: number;
  pact: boolean;
  /** class spell list the spells come from (Eldritch Knight learns wizard spells); null = granted spells only */
  list: string | null;
}

export type WeaponMark = "kensei" | "enhanced" | "bonded" | "bow" | "finesse" | "thrown" | "hurled" | "heavy" | "sharp" | "great";
export interface AttackInfo {
  /** Бьёт бонусным действием после атаки этим оружием в том же ходу. */ follows?: string;
  /** Есть только в действии «Атака»: ни вслед, ни в ответ, ни подготовкой им не бьют. */ attackOnly?: true;
  /** Почему этим сейчас не ударить. */ blocked?: string;
  /** PHB RU, с. 78. Для бонусного удара, если доступно без доспехов и щита. */
  martial?: true;
  /** TCE RU, с. 48. В доспехе Боевые искусства не работают, оружие остаётся оружием монаха. */
  monkWeapon?: true;
  uid: string;
  name: string;
  /** Удар от умения, см. cardAttacks.ts. Безоружный с другими числами, заклинание вместо оружия, только под своим наложением, только ценой карточки. */
  unarmed?: true; spell?: true; during?: string; card?: string;
  /** Что умения спрашивают об оружии: kensei — годится в оружие кенсэя, enhanced — магия уже прибавляет к попаданию, bonded — связано с героем, finesse — фехтовальное, и герой им владеет, heavy и sharp — им можно бить с −5 к попаданию и +10 к урону, см. powerBlow.ts. */ marks?: WeaponMark[];
  toHit: Calc;
  damage: DiceExpr;
  damageParts: string[];
  damageType: string | null;
  /** Все безусловные части урона. Условные остаются в extra для выбора. */
  extraDamage?: readonly ExtraDamage[];
  extra: { dice: string; type: string; when?: string }[];
  range: string;
  reach?: number;
  ranged?: { normal: number; long?: number };
  magical?: boolean;
  props: string[];
  /** Вид оружия, к которому относится вещь. */ base?: string;
  ability: Ability;
  proficient: boolean;
  melee: boolean;
  critFrom: number;
  notes: string[];
}

export interface RacialSpell {
  ritualOnly?: boolean;
  spellId: string;
  /** caster entry it is cast with ("race" or "owner:<id>") */
  classId?: string;
  note: string;
  /** cast at this slot level without using a slot */
  fixedSlot?: number;
  resourceId?: string;
}

export interface Warning {
  level: "warn" | "info" | "note";
  text: string;
}

export interface Sheet {
  level: number;
  prof: Calc;
  scores: Record<Ability, Calc>;
  mods: Record<Ability, number>;
  saves: Record<Ability, { calc: Calc; prof: boolean }>;
  deathSave: Calc;
  skills: Record<string, { calc: Calc; prof: ProfLevel; ability: Ability }>;
  checkBonus: Record<Ability, Calc>; // raw ability check (JoaT etc.)
  ac: Calc;
  acNote: string | null;
  initiative: Calc;
  /** Преимущества, которые умения и вещи дают всегда: «Дикий инстинкт». Их читают contextMods и стол. */
  speed: Calc;
  walkBeforeExhaustion: number;
  hpMax: Calc;
  hpBeforeExhaustion: number;
  passive: { perception: Calc; insight: Calc; investigation: Calc };
  hitDice: { die: number; total: number; used: number }[];
  casting: SpellcastingInfo[];
  slots: number[];
  pact: { level: number; count: number } | null;
  racialSpells: RacialSpell[];
  breath: { dc: Calc; save: Ability; dice: string; type: string | null; area: { type: string; size: number } } | null;
  resources: Resource[];
  attacks: AttackInfo[];
  features: ActiveFeature[];
  traits: Trait[];
  profs: Set<string>;
  profNames: { armor: string[]; weapons: string[]; tools: string[]; languages: string[] };
  items: { item: InvItem; base: Equipment | null; magic: MagicItem | null }[];
  attuned: number;
  weight: { total: number; capacity: number };
  critFrom: number;
  /** Brutal Critical extra dice (barbarian level based) */
  brutalDice: number;
  /** save DCs of features (maneuvers, ki...) */
  dcs: { name: string; source: string; calc: Calc }[];
  /** on/off states features define (Bladesong...) */
  toggles: { id: string; name: string; source: string }[];
  otherSpeeds: Record<string, number>;
  resists: string[];
  senses: { name: string; range: number }[];
  feats: Feat[];
  owners: EffectOwner[];
  expertise: string[];
  effectLanguages: string[];
  /** spell-affecting effects for spellcalc, with the owner's expression variables */
  spellEffects: { e: Effect; owner: string; vars: Record<string, number> }[];
  warnings: Warning[];
  /** helpers for spell math */
  spellAttackBonusItems: number;
  spellDcBonusItems: number;
  /** attacks one Attack action gives (Extra Attack) */
  maneuverDc: number;
  songDie?: number;
  attacksPerAction: number;

}

/** Для оружия листа и оружия, которое появилось за столом. У feat: свои номера. */
function itemName(it: InvItem, base: Equipment | null, magic: MagicItem | null): string {
  if (it.stats?.name) return it.stats.name;
  if (it.custom) return it.custom.name;
  // generic "+N" variants read better as "Кинжал +1"
  const plus = magic ? /^(?:Weapon|Armor|Ammunition), (\+\d)$/.exec(magic.en) : null;
  if (plus && base?.weapon) {
    const hit = it.stats?.attackBonus ?? Number(plus[1]);
    const damage = it.stats?.damageBonus ?? Number(plus[1]);
    return hit && hit === damage ? `${base.name} ${formatMod(hit)}` : base.name;
  }
  if (plus && base) return `${base.name} ${plus[1]}`;
  if (magic && base && magic.id !== base.id) return `${magic.name} (${base.name})`;
  return magic?.name ?? base?.name ?? "?";
}
export function inventoryName(it: InvItem, cat: Catalog): string {
  return itemName(it, it.baseId ? cat.equipment[it.baseId] ?? null : null, it.magicId ? cat.magicItems[it.magicId] ?? null : null);
}

export function itemBase(item: InvItem, cat: Catalog, baseWeapons: Record<string, string>, original = false): Equipment | null {
  const id = item.baseId ?? (item.magicId && baseWeapons[item.magicId]);
  const base = id ? cat.equipment[id] ?? null : null;
  const s = item.stats;
  if (!base || !s || original) return base;
  return {
    ...base,
    weight: s.weight ?? base.weight,
    armor: base.armor && { ...base.armor, base: s.ac ?? base.armor.base },
    weapon: base.weapon && {
      ...base.weapon,
      dice: s.dice ?? base.weapon.dice,
      twoHanded: base.weapon.twoHanded && (s.twoHanded ?? base.weapon.twoHanded),
      type: s.damageType ?? base.weapon.type,
    },
  };
}

// PHB 2014 pp. 11–15, 163–165, 173–179, 194–198, 291. Calculations
// retain their component values so the host can explain each result.
export function deriveCharacter(c: CharacterBuild, rules: Rules, options?: { legacyRaceSnapshot?: boolean; previous?: import("./engine/heroPrevious.js").Previous }): Sheet {
  const { catalog: cat, background, custom, baseWeapons = {} } = rules;
  const legacyRace = options?.legacyRaceSnapshot;
  const warnings: Warning[] = [];
  const level = Math.max(1, totalLevel(c));
  const race = cat.races[c.raceId] ?? null;
  const subrace = c.subraceId && race?.id !== AASIMAR ? cat.subraces[c.subraceId] ?? null : null;
  const classLevel = (id: string) => c.classes.find((e) => e.classId === id)?.level ?? 0;
  const subclassOf = (id: string) => c.classes.find((e) => e.classId === id)?.subclassId ?? null;

  const { features, addFeature, has } = classFeatures(c, cat);

  // ---------- race traits ----------
  const removed = new Set(subrace?.removeTraits ?? []);
  const traitIds = [...(race?.traits ?? []).filter((t) => !removed.has(t)), ...(subrace?.traits ?? [])];
  const traits: Trait[] = [];
  const addTrait = (id: string) => {
    const t = cat.traits[id];
    if (!t || traits.includes(t)) return;
    if (id === REVELATION) {
      if (level < 3) return;
      traits.push(t);
      const chosen = revelationChoice(c, t.options);
      if (chosen) addTrait(chosen);
      return;
    }
    traits.push(t);
    for (const opt of c.choices[id] ?? []) if (t.options?.includes(opt)) addTrait(opt);
  };
  traitIds.forEach(addTrait);
  const hasTrait = (id: string) => traits.some((t) => t.id === id);

  // ---------- effect owners (book content: features, traits, feats, background) ----------
  const owners: EffectOwner[] = [];
  for (const { feature, classId } of features) {
    const effects = feature.effects;
    if (effects?.length) owners.push({ id: feature.id, name: feature.name, classId, effects });
  }
  for (const t of traits) if (t.effects?.length) owners.push({ id: t.id, name: t.name, effects: t.effects });
  if (background?.effects?.length) owners.push({ id: background.id, name: background.name, effects: background.effects });
  const feats: Feat[] = [];
  const addFeat = (id: string) => {
    const f = cat.feats[id];
    if (!f || feats.includes(f)) return;
    feats.push(f);
    const key = `feat:${f.id}`, learn = trainingOf(key)?.learn;
    owners.push({ id: key, name: f.name, effects: learn ? [...f.effects ?? [], { k: "featureChoice", ...learn }] : f.effects ?? [] });
  };
  for (const [key, ch] of Object.entries(c.asi)) {
    const [classId = "", lvStr] = key.split(":");
    if (ch.kind === "feat" && classLevel(classId) >= Number(lvStr)) addFeat(ch.featId);
  }
  // feats granted by a choice (variant human); owners grows while we scan
  for (const owner of owners) {
    owner.effects.forEach((e, j) => {
      const ids = c.choices[choiceKey(owner.id, j)] ?? [];
      if (e.k === "featChoice") for (const fid of ids) addFeat(fid);
      if (e.k === "featureChoice") {
        const list = cat.features[e.from]?.choice?.options;
        for (const id of [...new Set(ids)].filter(id => list?.includes(id) && !has(id)).slice(0, e.n)) {
          const cls = cat.features[id]?.class ?? "";
          addFeature(id, classLevel(cls) ? cls : c.classes[0]?.classId ?? "");
        }
      }
    });
  }
  const effs = enabledRules(owners, c.toggles);
  const chosen = (o: EffectOwner, i: number) => c.choices[choiceKey(o.id, i)] ?? [];
  const toggles = owners.flatMap((o) => o.effects.filter((e): e is Extract<Effect, { k: "toggle" }> => e.k === "toggle").map((e) => ({ id: e.id, name: e.name, source: o.name })));

  // ---------- inventory & item effects ----------
  const items = c.inventory.map((item) => ({
    item,
    base: itemBase(item, cat, baseWeapons),
    magic: item.magicId ? cat.magicItems[item.magicId] ?? null : null,
  }));
  // only items that require attunement take one of the 3 attunement slots
  const attuned = items.filter((x) => x.item.attuned && x.magic?.attune).length;
  if (attuned > 3) warnings.push({ level: "warn", text: `Настроено ${attuned} предметов, а можно не больше 3 (правила настройки, Руководство мастера).` });
  // ---------- proficiencies ----------
  const profs = new Set<string>();
  const first = c.classes[0];
  c.classes.forEach((e, i) => {
    const cls = cat.classes[e.classId];
    if (!cls) return;
    (i === 0 ? cls.profs : cls.multiProfs).forEach((p) => profs.add(p));
  });
  [...(race?.profs ?? []), ...(subrace?.profs ?? []), ...traits.flatMap((t) => t.profs), ...(background?.profs ?? [])].forEach((p) => profs.add(p));
  c.skills.forEach((s) => profs.add(`skill-${s}`));
  c.extraProfs.forEach((p) => profs.add(p));
  // SRD traits with a proficiency choice (dwarf tools): the picks live in choices[traitId]
  for (const t of traits) if (t.profChoice) for (const p of c.choices[t.id] ?? []) if (t.profChoice.from.includes(p)) profs.add(p);
  // Life Domain "Bonus Proficiency": "you gain proficiency with heavy armor"
  if (has("bonus-proficiency") && subclassOf("cleric") === "life") profs.add("heavy-armor");
  for (const { e } of effs("prof")) e.ids.forEach((p) => profs.add(p));
  for (const { o, i } of effs("skillChoice")) chosen(o, i).forEach((s) => profs.add(`skill-${s}`));
  for (const { o, i } of effs("toolChoice")) chosen(o, i).forEach((p) => profs.add(p));
  const expertise = new Set(c.expertise);
  for (const { o, i } of effs("skillChoice")) {
    if (o.id === "knowledge-blessings-of-knowledge") chosen(o, i).forEach((id) => expertise.add(id));
  }
  if (has("scout-survivalist")) { expertise.add("nature"); expertise.add("survival"); }
  for (const { o, i } of effs("expertiseChoice")) chosen(o, i).forEach((s) => expertise.add(s));
  const effectLanguages = effs("languageChoice").flatMap(({ o, i }) => chosen(o, i));

  // ---------- ability scores ----------
  const scores = {} as Record<Ability, Calc>;
  const asiAdds: Record<Ability, Part[]> = { str: [], dex: [], con: [], int: [], wis: [], cha: [] };
  for (const [key, choice] of Object.entries(c.asi)) {
    const [classId = "", lvStr] = key.split(":");
    if (classLevel(classId) < Number(lvStr) || choice.kind !== "asi") continue;
    for (const a of ABILITIES) {
      const v = choice.abilities[a] ?? 0;
      if (v) asiAdds[a].push({ label: `Увеличение характеристик (${cat.classes[classId]?.name ?? classId} ${lvStr})`, value: v });
    }
  }
  const flexibleBonuses = aasimarBonuses(c);
  for (const a of ABILITIES) {
    const parts: Part[] = [{ label: "Базовое значение", value: c.base[a] }];
    if (race && flexibleBonuses[a]) parts.push({ label: race.name, value: flexibleBonuses[a] });
    if (race?.bonuses[a] && !subrace?.replaceBonuses) parts.push({ label: race.name, value: race.bonuses[a]! });
    if (subrace?.bonuses[a]) parts.push({ label: subrace.name, value: subrace.bonuses[a]! });
    if (race?.bonusChoice && c.raceBonusChoice.includes(a)) parts.push({ label: `${race.name}: на выбор`, value: race.bonusChoice.bonus });
    let value = parts.reduce((s, p) => s + p.value, 0);
    for (const p of asiAdds[a]) {
      // PHB: "you can't increase an ability score above 20 using this feature"
      const room = Math.max(0, 20 - value);
      const used = Math.min(room, p.value);
      parts.push({ ...p, value: used });
      value += used;
    }
    // feats / traits: "+1 to an ability score, to a maximum of 20"
    const effAdds: Part[] = [
      ...effs("ability").filter(({ e }) => e.ability === a).map(({ o, e }) => ({ label: o.name, value: e.value, max: e.max ?? 20 })),
      ...effs("abilityChoice").filter(({ o, i }) => chosen(o, i).includes(a)).map(({ o, e }) => ({ label: o.name, value: e.value, max: e.max ?? 20 })),
    ].map(({ label, value: v, max }) => {
      const used = Math.max(0, Math.min(v, max - value));
      value += used;
      return { label, value: used };
    });
    parts.push(...effAdds);
    // capstones that raise the maximum
    if (a === "str" || a === "con") {
      if (has("primal-champion")) {
        parts.push({ label: "Первобытный чемпион", value: 4 });
        value += 4;
      }
    }
    scores[a] = calc(parts);
  }
  const view = reading(c, cat, Object.fromEntries(ABILITIES.map(a => [a, scores[a].value])), profs, expertise,
    () => effs("ac").map(({ o, e }) => ({ label: o.name, value: evalExpr(e.value, { level }) })), options?.previous);
  for (const a of ABILITIES) scores[a] = view.read(stats.score(bookAbilities[a]), scores[a].parts);
  const mods = Object.fromEntries(ABILITIES.map(a => [a, mod(scores[a].value)])) as Record<Ability, number>;
  const prof = view.read(stats.prof, n => [{ label: "Уровень " + level, value: n }]);
  const pb = prof.value;

  // expression variables for an effect owner
  const varsFor = (o?: EffectOwner): Record<string, number> => {
    const v: Record<string, number> = { prof: pb, level, clevel: o?.classId ? classLevel(o.classId) : level };
    for (const a of ABILITIES) {
      v[`mod.${a}`] = mods[a];
      v[`score.${a}`] = scores[a].value;
    }
    return v;
  };
  const ev = (o: EffectOwner, x: Expr) => {
    try {
      return evalExpr(x, varsFor(o));
    } catch {
      warnings.push({ level: "warn", text: `Не удалось посчитать «${o.name}»: ${String(x)}` });
      return 0;
    }
  };

  // Из одной записи получаются и видимое число, и строки его расчёта.
  const saves = {} as Sheet["saves"], checkBonus = {} as Sheet["checkBonus"];
  const skills = {} as Sheet["skills"];
  // PHB 174, 179. Модификатор характеристики, затем бонус мастерства, обычный или удвоенный.
  const trained = (a: Ability) => (first: number): Part[] => ![0, pb, 2 * pb].includes(first - mods[a]) ? [] : [{ label: `Модификатор ${SHORT[a]}`, value: mods[a] },
    { label: first - mods[a] === 2 * pb ? "Компетентность" : "Бонус мастерства", value: first - mods[a] }];
  for (const a of ABILITIES) {
    const ability = bookAbilities[a];
    saves[a] = { calc: view.read(stats.save(ability), trained(a)), prof: view.u.trained.includes("save:" + a) };
    checkBonus[a] = view.read(stats.check(ability), trained(a));
  }
  for (const s of cat.ref.skills) {
    const skill = { kind: "skill" as const, id: s.id, name: s.name, ability: bookAbilities[s.ability] };
    const result = view.read(stats.check(skill), trained(s.ability));
    const rank = expertise.has(s.id) ? "expert" : view.u.trained.includes(s.id) ? "prof" :
      result.half ? "half" : "none";
    skills[s.id] = { calc: result, prof: rank, ability: s.ability };
  }
  // PHB 175. 10 и все прибавки проверки, за преимущество или помеху ещё 5.
  const passiveParts = (id: string) => (first: number): Part[] => {
    const value = skills[id]?.calc.value;
    // В чужом наборе правил такого навыка может не быть: число остаётся одной строкой.
    if (value === undefined) return [{ label: "Базовое значение", value: first }];
    return [{ label: "Базовое значение", value: 10 }, { label: cat.ref.skills.find(s => s.id === id)?.name ?? "Проверка", value },
      { label: first > 10 + value ? "Преимущество" : "Помеха", value: first - 10 - value }];
  };
  const deathSave = view.read(stats.death);
  const armored = items.find(x => x.item.equipped && x.base?.armor && x.base.armor.cat !== "shield");
  const ac = view.read(stats.ac, () => {
    // PHB 144. Доспех или 10, Ловкость в пределах доспеха и собственные прибавки вещей.
    const worn = armored?.base?.armor, base = worn?.base ?? 10;
    const dex = worn && !worn.dex ? 0 : Math.min(mods.dex, worn?.max ?? mods.dex);
    const own = items.filter(x => x.item.equipped && x.item.stats?.acBonus)
      .map(x => ({ label: itemName(x.item, x.base, x.magic), value: x.item.stats!.acBonus! }));
    return [{ label: armored ? itemName(armored.item, armored.base, armored.magic) : "Базовое значение", value: base },
      { label: `Модификатор ${SHORT.dex}`, value: dex }, ...own];
  });
  const initiative = view.read(stats.initiative, () => [{ label: `Модификатор ${SHORT.dex}`, value: mods.dex }]);
  const speed = view.read(statSpeed("walk"), n => [{ label: subrace?.name ?? race?.name ?? "Базовое значение", value: n }]);
  const walkBeforeExhaustion = view.beforeFatigue(statSpeed("walk"), speed.value);
  const otherSpeeds: Record<string, number> = {};
  for (const way of ["swim", "climb", "fly", "burrow", "hover"] as const) {
    const current = view.read(statSpeed(way)).value;
    if (current > 0) otherSpeeds[way] = current;
  }
  if (hasTrait(WINGS) && c.turn?.revelation?.form === WINGS)
    otherSpeeds.fly = Math.max(otherSpeeds.fly ?? 0, speed.value);
  const { hpMax, hpBeforeExhaustion, hitDice } = view;

  const wornArmor = items.find(x => x.item.equipped && x.base?.armor && x.base.armor.cat !== "shield");
  const wornShield = items.find(x => x.item.equipped && x.base?.armor?.cat === "shield");
  const untrained = untrainedArmor(view.world, view.u);
  const acNote = wornShield && has("monk-unarmored-defense") ? "Защита без доспехов монаха не работает со щитом." : null;
  if (wornArmor) {
    const ar = wornArmor.base!.armor!;
    const copy = view.u.items.find(i => i.id === wornArmor.item.uid);
    if (untrained.some(i => i.id === wornArmor.item.uid))
      warnings.push({ level: "warn", text: "Нет владения · " + wornArmor.base!.name });
    if (view.slower) warnings.push({ level: "warn", text: wornArmor.base!.name + " · СИЛ " + ar.str });
    if (copy?.armor?.stealth && !view.quiet) {
      warnings.push({ level: "note", text: wornArmor.base!.name + " · Скрытность с помехой" });
    }
  }
  if (wornShield) {
    if (untrained.some(i => i.id === wornShield.item.uid)) warnings.push({ level: "warn", text: "Нет владения · " + wornShield.base!.name });
  }
  const darkvision = amount(seed(view.world, view.u.id), of("darkvision"));
  const castDc = (a: Ability, _classId: string) => view.casting(stats.spellDc, a);
  const castAttack = (a: Ability, _classId: string) => view.casting(stats.spellAttack, a);
  const casting: SpellcastingInfo[] = [];
  for (const e of c.classes) {
    const cls = cat.classes[e.classId];
    if (!cls?.casting || e.level < cls.casting.level) continue;
    const a = cls.casting.ability;
    const lv = cls.levels[e.level - 1];
    const dc = castDc(a, cls.id);
    const attack = castAttack(a, cls.id);
    let prepared: Calc | null = null;
    const prepMode = cls.casting.prepared !== undefined ? cls.casting.prepared : PREPARED_CASTERS.has(cls.id) ? (cls.id === "paladin" ? "half" : "level") : null;
    if (prepMode) {
      const lvlPart = prepMode === "half" ? Math.floor(e.level / 2) : prepMode === "halfUp" ? Math.ceil(e.level / 2) : e.level;
      const raw = mods[a] + lvlPart;
      prepared = calc([
        { label: `Модификатор ${SHORT[a]}`, value: mods[a] },
        { label: prepMode === "level" ? `Уровень (${cls.name})` : `½ уровня (${cls.name})`, value: lvlPart },
        ...(raw < 1 ? [{ label: "Минимум 1", value: 1 - raw }] : []),
      ]);
    }
    const slots = lv?.spell?.slots ?? [];
    const maxLevel = slots.reduce((m, n, i) => (n > 0 ? i + 1 : m), 0);
    // Magical Secrets count toward the bard table. Lore's additional secrets do not.
    const secrets = cls.id === "bard" ? 2 * [10, 14, 18].filter((lv) => e.level >= lv).length : 0;
    casting.push({
      classId: cls.id,
      className: cls.name,
      ability: a,
      dc,
      attack,
      prepared,
      known: prepMode || lv?.spell?.known == null ? null : lv.spell.known - secrets,
      cantrips: lv?.spell?.cantrips ?? 0,
      maxLevel,
      pact: cls.id === "warlock",
      list: cls.id,
    });
  }
  // subclass casters (Eldritch Knight, Arcane Trickster): tables by class level from the book
  const { slots, pact, subCasters } = spellPools(c.classes, cat);
  for (const sc of subCasters) {
    casting.push({
      classId: sc.classId,
      className: `${cat.classes[sc.classId]?.name}: ${sc.name}`,
      ability: sc.ability,
      dc: castDc(sc.ability, sc.classId),
      attack: castAttack(sc.ability, sc.classId),
      prepared: null,
      known: sc.known,
      cantrips: sc.cantrips,
      maxLevel: sc.slots.reduce((m, n, i) => (n > 0 ? i + 1 : m), 0),
      pact: false,
      list: sc.list,
    });
  }

  // racial spellcasting (SRD traits) and spells granted by book traits / feats
  const racialSpells: RacialSpell[] = [];
  const raceCaster = (ability: Ability, name: string, classId = "race") => {
    if (casting.some((k) => k.classId === classId)) return;
    casting.push({
      classId,
      className: name,
      ability,
      dc: castDc(ability, classId),
      attack: castAttack(ability, classId),
      prepared: null,
      known: null,
      cantrips: 0,
      maxLevel: 0,
      pact: false,
      list: null,
    });
  };
  if (has("pact-of-the-chain")) racialSpells.push({ spellId: "find-familiar", classId: "warlock", note: "Договор цепи · доступен ритуал" });
  for (const { feature, classId } of features) {
    const grants = grantedChoices(feature, cat);
    if (!grants.length) continue;
    const casterId = classId === "fighter" ? `owner:${feature.id}` : classId;
    if (classId === "fighter") raceCaster("int", feature.name, casterId);
    for (const g of grants) {
      const ids = pickedGrants(c, g, cat);
      if (ids.length < g.count) warnings.push({ level: "info", text: `${feature.name} · ${g.title}: выбрано ${ids.length} из ${g.count}.` });
      if (g.book) continue;
      for (const id of ids) {
        racialSpells.push({ spellId: id, classId: casterId, note: feature.name + (g.arcanum ? " · раз за долгий отдых без ячейки" : ""),
          ritualOnly: g.ritualOnly, fixedSlot: g.arcanum ? g.min : undefined, resourceId: g.arcanum ? usesResourceId(feature.id, 0) : undefined });
      }
    }
  }
  const named = effs("spellChoice").map(({ o, e, i }) => ({ o, e: { ...e, k: "spells" as const, uses: "longRest" as const,
    spells: chosen(o, i).filter(id => cat.spells[id] && fitsSpellChoice(e, cat.spells[id])).slice(0, e.n).map(spell => ({ spell, level: 1 })) } }));
  for (const { o, e } of [...effs("spells"), ...named]) {
    // the ability this very owner has raised; a class feature's bonus spells use that class's ability unless the book names one
    const raised = e.raised ? chosen(o, o.effects.findIndex(x => x.k === "abilityChoice"))[0] as Ability | undefined : undefined;
    const ability = raised ?? e.ability ?? (o.classId ? cat.classes[o.classId]?.casting?.ability : undefined) ?? "int";
    const casterId = `owner:${o.id}`;
    raceCaster(ability, o.name, casterId);
    for (const s of e.spells) {
      if ((s.level ?? 1) > (o.classId ? classLevel(o.classId) : level)) continue;
      const sp = cat.spells[s.spell];
      const uses = e.uses ?? "longRest";
      const limited = Boolean(sp && sp.level > 0 && uses === "longRest");
      const how = uses === "ritual" ? "только как ритуал" : uses === "slots" ? "тратит ячейку" : limited ? "раз в долгий отдых без ячейки" : "";
      racialSpells.push({
        spellId: s.spell,
        classId: casterId,
        note: [o.name, e.note, sp?.level ? how : ""].filter(Boolean).join(": "),
        fixedSlot: limited ? sp?.level : undefined,
        resourceId: !limited ? undefined : `${o.id}:${s.spell}`,
      });
      if (limited && e.slots && (slots.some((n, k) => n > 0 && k + 1 >= sp!.level) || (pact?.level ?? 0) >= sp!.level))
        racialSpells.push({ spellId: s.spell, classId: casterId, note: [o.name, "тратит ячейку"].join(": ") });
    }
  }
  if (hasTrait("high-elf-cantrip")) {
    // "You know one cantrip of your choice from the wizard spell list. Intelligence is your spellcasting ability for it."
    raceCaster("int", "Заговор высшего эльфа");
    for (const id of c.choices["high-elf-cantrip"] ?? []) racialSpells.push({ spellId: id, note: "Заговор высшего эльфа" });
  }
  if (hasTrait("infernal-legacy")) {
    // "You know the thaumaturgy cantrip. ...3rd level: hellish rebuke as a 2nd-level spell once... 5th level: darkness once... Charisma is your spellcasting ability"
    raceCaster("cha", "Дьявольское наследие");
    racialSpells.push({ spellId: "thaumaturgy", note: "Дьявольское наследие" });
    if (level >= 3) racialSpells.push({ spellId: "hellish-rebuke", note: "Дьявольское наследие: раз в долгий отдых, как заклинание 2 уровня", fixedSlot: 2, resourceId: "infernal-hellish-rebuke" });
    if (level >= 5) racialSpells.push({ spellId: "darkness", note: "Дьявольское наследие: раз в долгий отдых", fixedSlot: 2, resourceId: "infernal-darkness" });
  }

  // ---------- resources ----------
  const resources: Resource[] = [];
  const used = (id: string) => c.used[id] ?? 0;
  const res = (r: Omit<Resource, "used">) => resources.push({ ...r, used: used(r.id) });
  const cs = (classId: string) => cat.classes[classId]?.levels[classLevel(classId) - 1]?.cs ?? {};
  if (classLevel("barbarian")) {
    const n = cs("barbarian").rage_count ?? 0;
    res({ id: "rage", name: "Ярость", max: n >= 9999 ? 0 : n, reset: "long", unlimited: n >= 9999, note: `Урон +${cs("barbarian").rage_damage_bonus ?? 0}` });
  }
  if (classLevel("bard")) {
    const die = cs("bard").bardic_inspiration_die;
    res({ id: "bardic-inspiration", name: "Вдохновение барда", max: Math.max(1, mods.cha), reset: has("font-of-inspiration") ? "short" : "long", die: die ? `к${die}` : undefined });
  }
  if (classLevel("cleric") >= 2) res({ id: "channel-divinity", name: "Божественный канал", max: cs("cleric").channel_divinity_charges ?? 1, reset: "short" });
  if (classLevel("paladin") >= 3) res({ id: "channel-divinity-paladin", name: "Божественный канал (паладин)", max: 1, reset: "short" });
  if (classLevel("druid") >= 2) res({ id: "wild-shape", name: "Дикий облик", max: 2, reset: "short", unlimited: classLevel("druid") >= 20 });
  if (classLevel("fighter")) {
    res({ id: "second-wind", name: "Второе дыхание", max: 1, reset: "short", note: `1к10 + ${classLevel("fighter")}` });
    const as = cs("fighter").action_surges ?? 0;
    if (as) res({ id: "action-surge", name: "Всплеск действий", max: as, reset: "short" });
    const ind = cs("fighter").indomitable_uses ?? 0;
    if (ind) res({ id: "indomitable", name: "Упорный", max: ind, reset: "long" });
  }
  if (classLevel("monk") >= 2) res({ id: "ki", name: "Ци", max: cs("monk").ki_points ?? 0, reset: "short", note: `Сл ${8 + pb + mods.wis}` });
  if (classLevel("paladin")) {
    res({ id: "divine-sense", name: "Божественное чувство", max: 1 + Math.max(0, mods.cha), reset: "long" });
    res({ id: "lay-on-hands", name: "Наложение рук (хиты)", max: 5 * classLevel("paladin"), reset: "long" });
  }
  if (classLevel("sorcerer") >= 2) res({ id: "sorcery-points", name: "Единицы чародейства", max: cs("sorcerer").sorcery_points ?? 0, reset: "long" });
  if (classLevel("wizard")) res({ id: "arcane-recovery", name: "Магическое восстановление", max: 1, reset: "long", note: `Ячейки суммарно до ${Math.ceil(classLevel("wizard") / 2)} уровня, не выше 5` });
  if (hasTrait("breath-weapon")) res({ id: "breath-weapon", name: "Оружие дыхания", max: 1, reset: "short" });
  for (const rs of racialSpells) if (rs.resourceId && !resources.some(r => r.id === rs.resourceId)) res({ id: rs.resourceId, name: cat.spells[rs.spellId]?.name ?? rs.spellId, max: 1, reset: "long", note: rs.note });
  if (has("signature-spell")) for (const id of pickedGrants(c, grantedChoices(cat.features["signature-spell"]!, cat)[0]!, cat)) {
    res({ id: "signature-spell:" + id, name: "Фирменное · " + (cat.spells[id]?.name ?? id), max: 1, reset: "short" });
  }
  // book features: limited uses, dice pools
  for (const { o, e } of effs("resource")) {
    if (resources.some((r) => r.id === e.id)) continue;
    const clevel = o.classId ? classLevel(o.classId) : level;
    const die = dieAt(e.die, clevel);
    res({ id: e.id, name: e.name, max: Math.max(0, Math.floor(ev(o, e.max))), reset: e.reset, die: die ? die.replace("d", "к") : undefined, note: e.note });
  }
  for (const source of sheetStocks(view.world, view.u, resources)) {
    if (!resources.some(r => r.id === source.id)) res(source);
  }
  const dcs = effs("dc").map(({ o, e }) => ({ name: e.name, source: o.name, calc: calc([{ label: e.name, value: ev(o, e.value) }]) }));

  // Dragonborn breath weapon: "DC = 8 + your Constitution modifier + your proficiency bonus.
  // 2d6 damage ... increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level."
  let breath: Sheet["breath"] = null;
  const ancestry = traits.find((t) => t.breath);
  if (hasTrait("breath-weapon") && ancestry?.breath) {
    const b = ancestry.breath;
    const raw = b.dmg ? Object.entries(b.dmg).filter(([lv]) => Number(lv) <= level).sort((x, y) => Number(y[0]) - Number(x[0]))[0]?.[1] : null;
    breath = {
      dc: calc([{ label: "Базовое значение", value: 8 }, { label: "Модификатор ТЕЛ", value: mods.con }, { label: "Бонус мастерства", value: pb }]),
      save: b.save ?? "dex",
      dice: raw ?? "2d6",
      type: b.type ?? ancestry.damageType,
      area: b.area,
    };
  }
  if (hasTrait("relentless-endurance")) res({ id: "relentless-endurance", name: "Непоколебимая стойкость", max: 1, reset: "long" });

  // ---------- attacks ----------
  const { attacks: arms, attacksPerAction, critFrom } = armRows(view.world, view.u);
  const attacks = arms.map(a => {
    const row = items.find(x => x.item.uid === a.uid);
    return row ? { ...a, name: itemName(row.item, row.base, row.magic) } : a;
  });

  // ---------- warnings about unfinished choices ----------
  for (const o of owners) o.effects.forEach((e, i) => {
    if (o.id !== "scout-survivalist" && CHOICE_KINDS.has(e.k) && "n" in e && chosen(o, i).length < e.n) {
      warnings.push({ level: "info", text: `${o.name}: осталось выбрать ${e.n - chosen(o, i).length}.` });
    }
  });
  for (const { feature, classId } of features) {
    if (feature.choice && (feature.choice.kind !== "feature" || feature.choice.options?.length)) {
      const picked = (c.choices[feature.id] ?? []).length;
      const n = countAt(feature.choice.n, classLevel(classId));
      if (picked < n) warnings.push({ level: "info", text: `Нужно выбрать: ${feature.name} (${n - picked}).` });
    }
    if (feature.invocations) {
      const n = cs("warlock").invocations_known ?? 0;
      const picked = (c.choices[feature.id] ?? []).length;
      if (picked < n) warnings.push({ level: "info", text: `Таинственные воззвания: выбрано ${picked} из ${n}.` });
    }
  }
  for (const t of traits) {
    const chosen = t.id === REVELATION ? revelationChoice(c, t.options) : c.choices[t.id]?.length;
    if ((t.options || t.profChoice || t.spellOptions) && !chosen) warnings.push({ level: "info", text: `Нужно выбрать: ${t.name}.` });
  }
  if (race?.id === AASIMAR && !Object.keys(flexibleBonuses).length) warnings.push({ level: "info", text: "Распределите прибавки аасимара между разными характеристиками." });
  for (const e of c.classes) {
    const cls = cat.classes[e.classId];
    if (!cls) continue;
    for (const lv of cls.levels.filter((l) => l.level <= e.level && l.features.some((f) => f.includes("ability-score-improvement")))) {
      const pick = c.asi[`${e.classId}:${lv.level}`];
      if (!pick || (pick.kind === "feat" ? !cat.feats[pick.featId] : Object.values(pick.abilities).reduce((a, b) => a + b, 0) !== 2)) warnings.push({ level: "info", text: `Увеличение характеристик: ${cls.name} ${lv.level} уровня не распределено.` });
    }
    // the level a subclass is chosen = the earliest level any of the class's subclasses grants a feature
    const subLevel = cls.subclasses.length
      ? Math.min(...cls.subclasses.map((s) => cat.subclasses[s]?.levels[0]?.level ?? 99))
      : undefined;
    if (subLevel && e.level >= subLevel && !e.subclassId) warnings.push({ level: "info", text: `${cls.name}: на ${subLevel} уровне выбирается подкласс.` });
  }
  if (race?.bonusChoice && c.raceBonusChoice.length < race.bonusChoice.n) warnings.push({ level: "info", text: `${race.name}: выберите ${race.bonusChoice.n} характеристики для +${race.bonusChoice.bonus}.` });
  if (first) {
    const cls = cat.classes[first.classId];
    if (cls?.skillChoice) {
      const fromClass = c.skills.filter((s) => cls.skillChoice!.from.includes(s)).length;
      if (fromClass < cls.skillChoice.n) warnings.push({ level: "info", text: `Навыки класса: выбрано ${fromClass} из ${cls.skillChoice.n}.` });
    }
  }

  if (custom && custom.skills.length < 2) warnings.push({ level: "info", text: "Своя предыстория: выберите два навыка." });
  if (custom && custom.skills.some((s) => c.skills.includes(s))) warnings.push({ level: "info", text: "Навык предыстории совпадает с навыком класса. Выберите замену." });
  if (custom && custom.tools.length + custom.languages.length < 2) warnings.push({ level: "info", text: "Своя предыстория: можно выбрать ещё языки или инструменты." });
  if (custom && !custom.hasFeature) warnings.push({ level: "info", text: "Согласуйте с Мастером особенность своей предыстории." });
  for (const k of casting) {
    if (!k.list) continue;
    const entry = c.classes.find((e) => e.classId === k.classId)!;
    const always = new Set(entry.subclassId && cat.subclasses[entry.subclassId]?.spellMode !== "expanded"
      ? subclassSpells(c, entry, cat).map((s) => s.spell) : []);
    const spells = c.spells.filter((s) => s.classId === k.classId && !s.always && !always.has(s.id) && (cat.spells[s.id]?.level ?? Infinity) <= k.maxLevel);
    const cantrips = spells.filter((s) => cat.spells[s.id]?.level === 0).length;
    const leveled = spells.length - cantrips;
    if (cantrips !== k.cantrips) warnings.push({ level: "info", text: `${k.className}: заговоров ${cantrips} из ${k.cantrips}.` });
    if (k.known != null && leveled !== k.known) warnings.push({ level: "info", text: `${k.className}: известно заклинаний ${leveled} из ${k.known}.` });
    if (k.classId === "wizard") {
      const minimum = 6 + 2 * (classLevel("wizard") - 1);
      if (leveled < minimum) warnings.push({ level: "info", text: `В книге заклинаний ${leveled} из ${minimum}. Пополните её на вкладке «Магия».` });
    }
    if (k.prepared) {
      const prepared = spells.filter((s) => {
        const spell = cat.spells[s.id];
        return s.prepared && spell && spell.level > 0 && !(s.classId === "wizard" && wizardSpellFeature(c, spell) === "signature");
      }).length;
      if (!prepared || prepared > k.prepared.value) warnings.push({ level: "info", text: `${k.className}: подготовлено заклинаний ${prepared} из ${k.prepared.value}.` });
    }
  }

  // ---------- weight ----------
  const weightOf = (x: (typeof items)[number]) => (x.item.stats?.weight ?? x.item.custom?.weight ?? x.base?.weight ?? 0) * x.item.qty;
  const totalWeight = items.reduce((s, x) => s + weightOf(x), 0);
  const capacity = scores.str.value * 15; // PHB: Strength score × 15
  if (totalWeight > capacity) warnings.push({ level: "warn", text: `Вес снаряжения ${totalWeight} фнт больше грузоподъёмности ${capacity} фнт.` });

  // ---------- proficiency names ----------
  const P = cat.ref.proficiencies;
  const profNames = { armor: [] as string[], weapons: [] as string[], tools: [] as string[], languages: [] as string[] };
  for (const p of profs) {
    const info = P[p];
    if (!info || p.startsWith("skill-") || p.startsWith("saving-throw-")) continue;
    if (info.type === "Armor") profNames.armor.push(info.name);
    else if (info.type === "Weapons") profNames.weapons.push(info.name);
    else if (info.type !== "Skills" && info.type !== "Saving Throws") profNames.tools.push(info.name);
  }
  const langIds = new Set([...(race?.languages ?? []), ...c.languages, ...effectLanguages, ...(custom?.languages ?? [])]);
  profNames.languages = [...langIds].map((l) => cat.ref.languages.find((x) => x.id === l)?.name ?? l);

  return bindSheet({
    level,
    prof,
    scores,
    mods,
    saves,
    deathSave,
    skills,
    checkBonus,
    ac,
    acNote,
    initiative,
    speed,
    walkBeforeExhaustion,
    hpMax,
    hpBeforeExhaustion,
    passive: {
      perception: view.read(stats.passive(skillBook.perception), passiveParts("perception")),
      insight: view.read(stats.passive(skillBook.insight), passiveParts("insight")),
      investigation: view.read(stats.passive(skillBook.investigation), passiveParts("investigation")),
    },
    hitDice,
    casting,
    slots,
    pact,
    racialSpells,
    breath,
    resources,
    attacks,
    features,
    traits,
    profs,
    profNames,
    items,
    attuned,
    weight: { total: totalWeight, capacity },
    critFrom,
    brutalDice: classLevel("barbarian") ? cs("barbarian").brutal_critical_dice ?? 0 : 0,
    dcs,
    toggles,
    otherSpeeds,
    // VGM p. 122. The old book effect encodes immunity as resistance.
    // The table recognises the passive immunity card separately.
    resists: [...new Set([...view.resistance, ...effs("resist").flatMap(({ o, e }) =>
      !legacyRace && o.id === "poison-immunity" ? e.types.filter(t => t !== "poison") : e.types)])],
    // same sense from several sources (darkvision 60 / superior 120): keep the longest
    senses: Object.values(
      [...effs("sense").map(({e}) => e), ...darkvision ? [{name:"Тёмное зрение", range:darkvision}] : []]
      .reduce<Record<string, { name: string; range: number }>>((acc, e) => {
        const key = e.name.toLowerCase().replace(/превосходное\s+/, "");
        if (!acc[key] || acc[key].range < e.range) acc[key] = { name: e.name, range: e.range };
        return acc;
      }, {}),
    ),
    feats,
    owners,
    expertise: [...expertise],
    effectLanguages,
    spellEffects: [...effs("cantripDamage"), ...effs("spellDamage"), ...effs("healBonus")].map(({ o, e }) => ({ e, owner: o.name, vars: varsFor(o) })),
    warnings,
    spellAttackBonusItems: view.fromItems(stats.spellAttack),
    spellDcBonusItems: view.fromItems(stats.spellDc),
    maneuverDc: amount(seed(view.world, view.u.id), maneuverDc),
    songDie: amount(seed(view.world, view.u.id), songOfRestDie, { purpose: "heal", max: true }),
    attacksPerAction,
  }, view.world, view.u.id);
}
