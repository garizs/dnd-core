// Правка своего моба сверх чисел тела: защиты, особенности щелчком, навыки, свои числа.
// Каждая особенность включает то же данное, по которому стол играет существ книги, поэтому в бою она работает сама.
import { abilities, abilityModifier as mod, type Ability } from "./character.js";
import { healsAtStart, resistId, saveBonus } from "./creature.js";
import { skills } from "./data/skills.js";
import { states } from "./data/states.js";
import { damageTypes, type DamageType } from "./items.js";
import type { Condition, Cost, Creature, Mechanic, Mod, Skill, Trait, Ward } from "./mechanic.js";
import { buildMob, masteryAt, masteryOf, ownSource, type MobAct, type MobRecipe, type Num } from "./mob.js";

const whole = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)));
/** Пустого списка у рецепта нет: снял и вернул — стало как было. */
const orNone = <T>(list: T[]): T[] | undefined => list.length ? list : undefined;
/** Туда, где элемент стоял бы по порядку: снятая и возвращённая защита не делает книжного моба другим. */
function placed<T>(list: readonly T[], item: T, order: readonly T[]): T[] {
  const at = list.findIndex(v => order.indexOf(v) > order.indexOf(item));
  return at < 0 ? [...list, item] : [...list.slice(0, at), item, ...list.slice(at)];
}

// ── Защиты ──
export type Guard = "resist" | "immune" | "weak";
const isGuard = (m: Mod): m is Extract<Mod, { damage: unknown }> => "damage" in m;
/** Безусловная защита от такого урона. Защита от немагического — особенность, она ниже. */
export const guardFrom = ({ mods }: Pick<Creature, "mods">, type: DamageType): Guard | null =>
  mods.filter(isGuard).find(m => m.damage === "all" || m.damage.includes(type))?.how ?? null;
export function setGuard(r: MobRecipe, type: DamageType, how: Guard | null): MobRecipe {
  const mods = r.mods.flatMap((m): Mod[] => {
    if (!isGuard(m)) return [m];
    const damage = (m.damage === "all" ? damageTypes : m.damage).filter(t => t !== type);
    return damage.length === (m.damage === "all" ? damageTypes : m.damage).length ? [m] : damage.length ? [{ ...m, damage }] : [];
  });
  if (!how) return { ...r, mods };
  const at = mods.findIndex(m => isGuard(m) && m.how === how && m.damage !== "all");
  return { ...r, mods: at < 0 ? [{ damage: [type], how }, ...mods] : mods.map((m, i) => i === at && isGuard(m) && m.damage !== "all" ? { ...m, damage: placed(m.damage, type, damageTypes) } : m) };
}

/** Четырнадцать состояний и истощение: оно не состояние, а ступени, поэтому лежит отдельно. */
export type Sturdy = Condition | "exhaustion";
const conditions = Object.keys(states).sort() as Condition[];
export const sturdyTo = ({ mods, exhaustionImmune }: Pick<Creature, "mods" | "exhaustionImmune">, state: Sturdy): boolean =>
  state === "exhaustion" ? !!exhaustionImmune : mods.some(m => "conditionImmune" in m && m.conditionImmune.includes(state));
export function setSturdy(r: MobRecipe, state: Sturdy, on: boolean): MobRecipe {
  if (state === "exhaustion") { const { exhaustionImmune, ...rest } = r; return on ? { ...rest, exhaustionImmune: true } : rest; }
  if (sturdyTo(r, state) === on) return r;
  if (!on) return { ...r, mods: r.mods.flatMap((m): Mod[] => {
    if (!("conditionImmune" in m)) return [m];
    const left = m.conditionImmune.filter(c => c !== state);
    return left.length ? [{ ...m, conditionImmune: left }] : [];
  }) };
  const at = r.mods.findIndex(m => "conditionImmune" in m), after = r.mods.findLastIndex(isGuard) + 1;
  return { ...r, mods: at < 0 ? [...r.mods.slice(0, after), { conditionImmune: [state] }, ...r.mods.slice(after)]
    : r.mods.map((m, i) => i === at && "conditionImmune" in m ? { ...m, conditionImmune: placed(m.conditionImmune, state, conditions) } : m) };
}

// ── Особенности щелчком ──
export type GiftId = "pack" | "antimagic" | "nonmagical" | "magical" | "regeneration" | "legendary" | "resist";
export interface Gift { id: GiftId; name: string; about: string }
export const gifts: readonly Gift[] = [
  { id: "pack", name: "Стая", about: "Преимущество на атаку, если рядом с целью стоит его союзник, способный действовать" },
  { id: "antimagic", name: "Против магии", about: "Преимущество на спасброски от заклинаний и другой магии" },
  { id: "nonmagical", name: "От немагического оружия", about: "Половина дробящего, колющего и рубящего урона от оружия без магии" },
  { id: "magical", name: "Магическое оружие", about: "Атаки оружием считаются магическими" },
  { id: "regeneration", name: "Регенерация", about: "Лечится в начале своего хода, если хиты больше нуля" },
  // SRD 5.1, «Legendary Creatures».
  { id: "legendary", name: "Легендарные действия", about: "Столько раз за раунд действует в конце чужого хода. Легендарную цену ставят самому действию" },
  { id: "resist", name: "Легендарное сопротивление", about: "Столько раз в день проваленный спасбросок становится успехом" },
];
/** Строка карточки к включённой особенности. */
const lines: Readonly<Record<Exclude<GiftId, "nonmagical" | "regeneration" | "legendary" | "resist">, Trait>> = {
  pack: { id: "pack-tactics", name: "Тактика стаи", counted: true, text: gifts[0]!.about + "." },
  antimagic: { id: "magic-resistance", name: "Сопротивление магии", saves: "magic", text: gifts[1]!.about + "." },
  magical: { id: "magic-weapons", name: "Магическое оружие", weapons: "magical", text: gifts[3]!.about + "." },
};
const packMod: Mod = { to: ["attack"], mode: "advantage", when: { pack: true }, label: "Тактика стаи" };
const inPack = (m: Mod) => "to" in m && !!m.when?.pack;
const physical: DamageType[] = ["bludgeoning", "piercing", "slashing"];
const isShield = (w: Ward) => w.from === "nonmagical" && w.how !== "weak" && !w.ask;
const healing = (r: Pick<MobRecipe, "acts">) => r.acts.find(({ act }) => healsAtStart(act));

export function hasGift(r: MobRecipe, id: GiftId): boolean {
  switch (id) {
    case "pack": return r.mods.some(inPack);
    case "antimagic": return !!r.traits?.some(t => t.saves);
    case "nonmagical": return !!r.wards?.some(isShield);
    case "magical": return !!r.traits?.some(t => t.weapons);
    case "regeneration": return !!healing(r);
    case "legendary": return !!r.legendary;
    case "resist": return !!r.legendaryResist;
  }
}
/** Поле снимается, а особенность остаётся, если в ней есть что-то ещё: ангельское оружие и без магии бьёт излучением. */
function without(traits: readonly Trait[] | undefined, key: "saves" | "weapons"): Trait[] | undefined {
  return traits && orNone(traits.flatMap(t => {
    if (!t[key]) return [t];
    const { [key]: gone, ...rest } = t, { id, name, text, ...more } = rest;
    return Object.keys(more).length ? [rest] : [];
  }));
}
export function setGift(r: MobRecipe, id: GiftId, on: boolean): MobRecipe {
  if (hasGift(r, id) === on) return r;
  const { traits, wards, ...rest } = r, some = { ...(traits && { traits }), ...(wards && { wards }) };
  const row = (trait: Trait) => ({ traits: [...traits ?? [], trait] }), left = (list: Trait[] | undefined) => list ? { traits: list } : {};
  switch (id) {
    case "pack": return on ? { ...rest, ...some, ...row(lines.pack), mods: [...r.mods, packMod] }
      : { ...rest, ...(wards && { wards }), ...left(orNone((traits ?? []).filter(t => t.id !== lines.pack.id))), mods: r.mods.filter(m => !inPack(m)) };
    case "antimagic": case "magical": return on ? { ...rest, ...some, ...row(lines[id]) } : { ...rest, ...(wards && { wards }), ...left(without(traits, id === "magical" ? "weapons" : "saves")) };
    case "nonmagical": {
      const list = on ? [...wards ?? [], { how: "resist", damage: physical, from: "nonmagical" } as Ward] : orNone((wards ?? []).filter(w => !isShield(w)));
      return { ...rest, ...(traits && { traits }), ...(list && { wards: list }) };
    }
    case "regeneration": {
      if (on) {
        const taken = new Set(r.acts.map(a => a.act.id)); let act = "regeneration";
        for (let n = 2; taken.has(act); n++) act = "regeneration-" + n;
        return { ...rest, ...some, ...row({ id: "regeneration", name: "Регенерация", acts: [act], text: healWords(firstHeal) }), acts: [...r.acts, { act: healAct(act, firstHeal) }] };
      }
      const gone = new Set(r.acts.flatMap(({ act }) => healsAtStart(act) ? [act.id] : []));
      return { ...rest, ...(wards && { wards }), ...left(orNone((traits ?? []).filter(t => !t.acts?.some(id => gone.has(id))))), acts: r.acts.filter(({ act }) => !gone.has(act.id)) };
    }
    case "legendary": {
      if (on) return { ...r, legendary: usualLegends };
      // Без легендарных действий платить нечем: такие действия становятся обычными.
      const { legendary, ...plain } = r;
      return { ...plain, acts: r.acts.map(a => a.act.cost.some(isLegendary) ? { ...a, act: { ...a.act, when: { kind: "turn" }, cost: [{ economy: "action" }, ...a.act.cost.filter(c => !isLegendary(c))] } } : a) };
    }
    case "resist": {
      if (on) return { ...rest, ...some, ...row({ id: resistId, name: "Легендарное сопротивление", text: resistWords(usualLegends) }), legendaryResist: usualLegends };
      const { legendaryResist, ...plain } = rest, gone = new Set(traits?.find(t => t.id === resistId)?.acts);
      return { ...plain, ...(wards && { wards }), ...left(orNone((traits ?? []).filter(t => t.id !== resistId))), acts: r.acts.filter(({ act }) => !gone.has(act.id)) };
    }
  }
}
const usualLegends = 3, mostLegends = 9;
const isLegendary = (c: Cost) => "legendary" in c;
const resistWords = (n: number) => `Проваленный спасбросок становится успехом, ${n} в день.`;
/** Число у включённой особенности, если оно у неё есть. */
export function giftNumber(r: MobRecipe, id: GiftId): { value: number; max: number } | null {
  const of = (value: number | null | undefined, max: number) => value ? { value, max } : null;
  return id === "regeneration" ? of(healOf(r), mostHeal) : id === "legendary" ? of(r.legendary, mostLegends) : id === "resist" ? of(r.legendaryResist, mostLegends) : null;
}
export function setGiftNumber(r: MobRecipe, id: GiftId, value: number): MobRecipe {
  if (id === "regeneration") return setHeal(r, value);
  const n = whole(value, 1, mostLegends);
  if (id === "legendary") return r.legendary && r.legendary !== n ? { ...r, legendary: n } : r;
  if (id !== "resist" || !r.legendaryResist || r.legendaryResist === n) return r;
  const own = new Set(r.traits?.find(t => t.id === resistId)?.acts);
  return { ...r, legendaryResist: n, ...(r.traits && { traits: r.traits.map(t => t.id === resistId ? { ...t, text: resistWords(n) } : t) }),
    acts: r.acts.map(a => own.has(a.act.id) ? { ...a, act: { ...a.act, cost: a.act.cost.map(c => "perDay" in c ? { ...c, perDay: n } : c) } } : a) };
}

const firstHeal = 5, mostHeal = 999;
/** Без условий книги: такие слова карточки можно написать заново. */
const plainHeal = (m: Mechanic) => Object.keys(m.if ?? {}).every(k => k === "hp");
const healWords = (hp: number) => `В начале своего хода восстанавливает хиты: ${hp}, если их больше нуля.`;
const healAct = (id: string, hp: number): Mechanic => ({ id, name: "Регенерация", source: ownSource, when: { kind: "event", trigger: "turnStart", ask: false }, cost: [], if: { hp: "positive" }, target: { kind: "self" },
  outcome: { always: [{ kind: "heal", dice: { fixed: hp } }] } });
/** Сколько лечит. null — не лечит или лечит костями. */
export function healOf(r: Pick<MobRecipe, "acts">): number | null {
  const [first] = healing(r)?.act.outcome.always ?? [];
  return first?.kind === "heal" && "fixed" in first.dice ? first.dice.fixed : null;
}
export function setHeal(r: MobRecipe, value: number): MobRecipe {
  const one = healing(r), was = healOf(r), hp = whole(value, 1, mostHeal);
  if (!one || was === null || was === hp) return r;
  // Условия книги остаются словами карточки, меняется только число.
  const said = new RegExp(`(?<!\\d)${was}(?!\\d)`), words = (text = "") => plainHeal(one.act) && !said.test(text) ? healWords(hp) : text.replace(said, String(hp));
  return { ...r, acts: r.acts.map((a): MobAct => a === one ? { ...a, act: { ...a.act, outcome: { always: [{ kind: "heal", dice: { fixed: hp } }] } } } : a),
    ...(r.traits && { traits: r.traits.map(t => t.acts?.includes(one.act.id) ? { ...t, text: words(t.text) } : t) }) };
}

// ── Свои числа ──
/** Что ГМ может назначить вместо числа по правилам, кроме хитов, атак и сложностей. */
export type OwnNumber = "mastery" | "passive" | "initiative" | `saves.${Ability}` | `skills.${Skill}`;
/** rule — число по правилам. Нет — число напечатано в книге или по правилам и посчитано. */
export interface NumberOf { value: number; rule?: number }
const nobody = { id: "mob", name: "" };
/** Число из рецепта без своей поправки. Мастерство копии считается от опасности книги, моба с нуля — от посчитанной. */
function freed(r: MobRecipe, key: OwnNumber): MobRecipe {
  const [group, id] = key.split(".") as ["saves" | "skills", string];
  if (id !== undefined) {
    const level = levelOf(r, key), { [id as Ability]: was, ...rest } = r[group] as MobRecipe["saves"];
    return { ...r, [group]: level ? { ...r[group], [id]: group === "saves" ? true : level } : rest };
  }
  const { [key as "mastery"]: gone, ...rest } = r;
  return key === "mastery" && r.book ? { ...rest, mastery: { fixed: masteryAt(r.book.cr) } } : rest;
}
const stored = (r: MobRecipe, key: OwnNumber): true | 1 | 2 | Num | undefined => {
  const [group, id] = key.split(".") as ["saves" | "skills", never];
  return id === undefined ? r[key as "mastery"] : r[group][id];
};
/** С каким мастерством число по правилам. Напечатанное в книге — у того, кто владеет. */
function levelOf(r: MobRecipe, key: OwnNumber): 1 | 2 | undefined {
  const now = stored(r, key);
  return now === undefined ? undefined : now === 2 ? 2 : typeof now === "object" && now.own ? now.was : 1;
}
const valueOf = (r: MobRecipe, key: OwnNumber): number => {
  if (key === "mastery") return masteryOf(r);
  const c = buildMob(r, nobody), [group, id] = key.split(".") as ["saves" | "skills", never];
  return key === "passive" ? c.passive : key === "initiative" ? c.initiative ?? mod(c.scores.dex) : group === "saves" ? saveBonus(c, id) : c.skills[id] ?? 0;
};
export function numberOf(r: MobRecipe, key: OwnNumber): NumberOf {
  const now = stored(r, key), value = valueOf(r, key);
  return typeof now === "object" && now.own ? { value, rule: valueOf(freed(r, key), key) } : { value };
}
/** null — вернуть к правилам. Число, равное числу по правилам, своим не считается. */
export function setNumber(r: MobRecipe, key: OwnNumber, value: number | null): MobRecipe {
  const free = freed(r, key), [group, id] = key.split(".") as ["saves" | "skills", string];
  if (value === null) return free;
  const next = whole(value, -999, 999);
  if (next === valueOf(free, key)) return free;
  if (id === undefined) return { ...r, [key]: { fixed: next, own: true } };
  const twice = group === "skills" && setSkill(r, id as Skill, 2);
  const was = levelOf(r, key);
  return twice && valueOf(twice, key) === next ? twice : { ...r, [group]: { ...r[group], [id]: { fixed: next, own: true, ...(was && { was }) } } };
}
/** Навыки карточки. null — не владеет, 2 — удвоенное мастерство. */
export function setSkill(r: MobRecipe, skill: Skill, level: 1 | 2 | null): MobRecipe {
  const { [skill]: was, ...rest } = r.skills;
  return { ...r, skills: level ? { ...r.skills, [skill]: level } : rest };
}
export const skillIds = Object.keys(skills) as Skill[];
export const sturdyIds: readonly Sturdy[] = [...conditions, "exhaustion"];
/** Все свои числа, кроме хитов и чисел действий. */
export const numberIds: readonly OwnNumber[] = ["mastery", "passive", "initiative", ...abilities.map(a => `saves.${a}` as const)];
export const setLanguages = (r: MobRecipe, value: string): MobRecipe => { const { languages, ...rest } = r; return value.trim() ? { ...rest, languages: value.slice(0, 400) } : rest; };
