// Свой моб. Мастер правит рецепт: исходные величины и части действий. Готовую запись Creature, которой играет стол, собирает buildMob:
// хиты из костей и Телосложения, спасброски и атаки из характеристик и мастерства, сложность 8 + мастерство + характеристика.
// Запись книги разбирается в рецепт и собирается обратно без единого отличия, поэтому нетронутая копия дерётся как оригинал.
import { abilities, abilityModifier as mod, type Ability } from "./character.js";
import { challenge, dangerOf, type Danger } from "./challenge.js";
import { hitsOf } from "./creature.js";
import { skills } from "./data/skills.js";
import { stateOf } from "./data/states.js";
import { parseDice } from "./dice.js";
import { sizes } from "./geometry/grid.js";
import { damageTypes, type DamageType } from "./items.js";
import { among, bounded, kept, longest, many, maybe, number, plain, text, timed, upTo, yes } from "./legacy.js";
import { creatureTypes, isExactRecipe } from "./mob-shape.js";
import type { Amount, Creature, CreatureType, Form, Mechanic, Mod, Size, Skill, Trait, Ward } from "./mechanic.js";

/** Число не по правилу. own — придумал мастер, без own — так напечатано в книге. was — мастерство, с которым спасбросок или навык вернётся к правилам. */
export interface Num { fixed: number; own?: true; was?: 1 | 2 }
/** Откуда прибавка к части урона: характеристика и сверх неё. null — своя, она в самой части. */
export type Plus = Ability | { of: Ability; more: number } | null;
/** Действие рецепта. Числа, которые следуют из характеристик, названы здесь, остальные стоят в самом действии.
 *  Число с отметкой own придумал мастер: оно за характеристикой не идёт, а характеристика помнится для возврата. */
export interface MobAct {
  act: Mechanic;
  /** По какой характеристике считается бонус атаки или сложность. Нет — число уже стоит в act. */ by?: Ability;
  /** По какой считаются остальные сложности: спасбросок после попадания, повторный, вырваться. */ dc?: Ability;
  /** Прибавка к частям урона, по порядку damageParts. */ plus?: Plus[];
  /** Что прибавляется к лечению заклинанием. */ heal?: Ability;
}
export interface MobRecipe {
  type: CreatureType; size: Size; ac: number;
  /** Число костей хитов. Кость следует из размера, прибавка из Телосложения. */ dice: number;
  /** Без поля — по правилу. */ hp?: Num; mastery?: Num; passive?: Num; initiative?: Num;
  scores: Record<Ability, number>;
  /** true — владеет. */ saves: Partial<Record<Ability, true | Num>>;
  /** 2 — удвоенное мастерство. */ skills: Partial<Record<Skill, 1 | 2 | Num>>;
  speeds: Creature["speeds"]; senses: Creature["senses"]; languages?: string;
  mods: Mod[]; wards?: Ward[]; traits?: Trait[]; exhaustionImmune?: true; inorganic?: boolean;
  acts: MobAct[]; multi?: Creature["multi"]; forms?: Form[];
  slots?: number[]; /** Круги, где ячейка появилась сама вместе с заклинанием. Не нужна ни одному — уходит. */ autoSlots?: number[]; magic?: { ability: Ability; dc?: true | Num; attack?: true | Num };
  legendary?: number; legendaryResist?: number; lair?: Mechanic[];
  onZero: Creature["onZero"]; hitRuling?: string;
  /** Опасность, которую назначил мастер: строка таблицы. Мастерство от неё не меняется. Нет — посчитана или напечатана. */ danger?: string;
  /** Опасность книги и подпись рецепта, снятая при копировании. Подпись другая — моба уже правили. */ book?: { cr: string; sign: string };
}
/** Чем моб назван и нарисован: это не рецепт. */
export interface MobFace { id: string; name: string; art?: string }

/** DMG RU, с. 276. */
export const hitDie: Readonly<Record<Size, number>> = { tiny: 4, small: 6, medium: 8, large: 10, huge: 12, gargantuan: 20 };
/** Мастерство от опасности, DMG RU, с. 274. */
export const masteryAt = (cr: string): number => challenge(cr)?.mastery ?? 2;

// ── Числа внутри действия ──
type Dict = Record<string, unknown>;
/** Обходит действие и меняет объекты по дороге. Порядок обхода один и тот же, на нём держится plus. */
function mapped(value: unknown, change: (node: Dict) => Dict | undefined): unknown {
  if (Array.isArray(value)) return value.map(v => mapped(v, change));
  if (!plain(value)) return value;
  const next = change(value) ?? value;
  return Object.fromEntries(Object.entries(next).map(([k, v]) => [k, mapped(v, change)]));
}
const fixedOf = (v: unknown): number | undefined => plain(v) && typeof v.fixed === "number" ? v.fixed : undefined;
const isOwn = (v: unknown) => plain(v) && v.own === true;
/** Числа действия через одну дверь: главное, остальные сложности, части урона. Ответ undefined оставляет число как есть. */
function renumber(act: Mechanic, main: (is: "attack" | "dc", now: number) => number | undefined, inner: (now: number) => number | undefined, damage: (dice: Amount, i: number) => Amount | undefined): Mechanic {
  let part = 0;
  const { check, ...rest } = act, own = check && ("dc" in check || check.kind === "attack")
    ? check.kind === "attack" ? { bonus: again(check.bonus, now => main("attack", now)) } : { dc: again(check.dc, now => main("dc", now)) } : undefined;
  function again(value: unknown, by: (now: number) => number | undefined) {
    const now = isOwn(value) ? undefined : fixedOf(value), next = now === undefined ? undefined : by(now);
    return next === undefined ? value : { fixed: next };
  }
  const body = mapped(rest, node => {
    if (node.kind === "damage" && Array.isArray(node.parts)) return { ...node, parts: node.parts.map((p: { dice: Amount }) => ({ ...p, dice: damage(p.dice, part++) ?? p.dice })) };
    return fixedOf(node.dc) === undefined ? undefined : { ...node, dc: again(node.dc, inner) };
  }) as Mechanic;
  return own ? { ...body, check: { ...check, ...own } as Mechanic["check"] } : body;
}
/** Все части урона действия по порядку, вместе с отложенными. */
export function damageParts(act: Mechanic): Amount[] {
  const parts: Amount[] = [];
  renumber(act, () => undefined, () => undefined, dice => { parts.push(dice); return undefined; });
  return parts;
}
const plusOf = (dice: Amount) => "n" in dice ? dice.plus ?? 0 : undefined;

// ── Рецепт → запись ──
const signed = (dice: { n: number; d: number }, plus: number) => ({ n: dice.n, d: dice.d, ...(plus ? { plus } : {}) });
/** Хиты по правилу: столько даёт рецепт без своего числа. */
export const hitDiceOf = ({ dice, size, scores }: Pick<MobRecipe, "dice" | "size" | "scores">) => signed({ n: dice, d: hitDie[size] }, dice * mod(scores.con));
export const masteryOf = (r: MobRecipe): number => r.mastery?.fixed ?? crOf(r).danger.mastery;

/** Прибавка к части урона числом. */
export const plusBy = (scores: MobRecipe["scores"], plus: Exclude<Plus, null>): number => typeof plus === "string" ? mod(scores[plus]) : mod(scores[plus.of]) + plus.more;
/** Имя действия, которое мастер оставил пустым: вопрос игроку без имени не задать. */
export const namelessAct = "Действие";
/** m — мастерство, если оно уже посчитано. */
export function builtAct(r: MobRecipe, { act: own, by, dc, plus, heal }: MobAct, m = masteryOf(r)): Mechanic {
  const act = own.name.trim() ? own : { ...own, name: namelessAct };
  if (!by && !dc && !plus && !heal) return act;
  const of = (ability: Ability) => mod(r.scores[ability]);
  const built = renumber(act, is => by && (is === "dc" ? 8 : 0) + m + of(by), () => dc && 8 + m + of(dc),
    (dice, i) => { const from = plus?.[i]; return from && "n" in dice ? signed(dice, plusBy(r.scores, from)) : undefined; });
  return heal ? mapped(built, node => node.kind === "heal" && plain(node.dice) && "n" in node.dice ? { ...node, dice: signed(node.dice as unknown as { n: number; d: number }, of(heal)) } : undefined) as Mechanic : built;
}
/** Опасность: своя, иначе напечатанная, пока моба не правили, иначе посчитанная по книге. Мастерство моба с нуля следует из посчитанной.
 *  rule — какой опасность будет без своей, exact — rule напечатана в книге. */
export function crOf(r: MobRecipe): { cr: string; own: boolean; rule: string; exact: boolean; danger: Danger } {
  const danger = dangerOf(m => assembled(r, nobody, m, "0"), r.mastery?.fixed), exact = asPrinted(r);
  const rule = exact ? r.book!.cr : danger.cr;
  return { cr: r.danger ?? rule, own: r.danger !== undefined, rule, exact, danger };
}
/** null — вернуть к расчёту. Опасность, равная ему, своей не считается, как у остальных чисел. */
export function setDanger(r: MobRecipe, cr: string | null): MobRecipe {
  const { danger, ...rest } = r;
  return cr === null || !challenge(cr) || cr === crOf(rest).rule ? rest : { ...rest, danger: cr };
}
const nobody: MobFace = { id: "mob", name: "" };
/** Запись, которой играет стол. Других формул у стола и у экранов нет. */
export function buildMob(r: MobRecipe, face: MobFace): Creature {
  if (r.mastery && asPrinted(r)) return assembled(r, face, r.mastery.fixed, r.danger ?? r.book!.cr);
  const { cr, danger } = crOf(r);
  return assembled(r, face, danger.mastery, cr);
}
function assembled(r: MobRecipe, { id, name, art }: MobFace, m: number, cr: string): Creature {
  const own: string[] = [], num = (key: string, value: Num | undefined, rule: number) => { if (value?.own) own.push(key); return value?.fixed ?? rule; };
  const saves = Object.fromEntries(abilities.flatMap(a => { const v = r.saves[a]; return v ? [[a, num("saves." + a, v === true ? undefined : v, m + mod(r.scores[a]))]] : []; }));
  const known = Object.fromEntries((Object.entries(r.skills) as [Skill, 1 | 2 | Num][]).map(([s, v]) =>
    [s, num("skills." + s, typeof v === "number" ? undefined : v, (typeof v === "number" ? v : 1) * m + mod(r.scores[skills[s].ability]))])) as Creature["skills"];
  const of = r.magic && mod(r.scores[r.magic.ability]), cast = (v: true | Num, rule: number) => v === true ? rule : v.fixed, dice = hitDiceOf(r);
  if (r.mastery?.own) own.push("mastery");
  if (r.hp?.own) own.push("hp");
  const passive = num("passive", r.passive, 10 + (known.perception ?? mod(r.scores.wis)));
  if (r.initiative?.own) own.push("initiative");
  if (r.danger !== undefined) own.push("cr");
  return kept<Creature>({
    id, name, type: r.type, size: r.size, ac: r.ac, hp: { dice, ...(r.hp ? { own: r.hp.fixed } : {}) }, scores: r.scores, saves, skills: known,
    speeds: r.speeds, senses: r.senses, passive, languages: r.languages, cr, mastery: m, mods: r.mods, acts: r.acts.map(a => builtAct(r, a, m)), wards: r.wards, traits: r.traits,
    magic: r.magic && kept({ ability: r.magic.ability, dc: r.magic.dc && cast(r.magic.dc, 8 + m + of!), attack: r.magic.attack && cast(r.magic.attack, m + of!) }),
    multi: r.multi, forms: r.forms, slots: r.slots, legendary: r.legendary, legendaryResist: r.legendaryResist, lair: r.lair, inorganic: r.inorganic, exhaustionImmune: r.exhaustionImmune,
    onZero: r.onZero, hitRuling: r.hitRuling, art, initiative: r.initiative?.fixed, own: own.length ? own : undefined,
  });
}

// ── Запись → рецепт ──
/** Чем обычно грозит спасбросок: выдох и яд идут от Телосложения, толчок от Силы, ужас и чары от Харизмы. Важно, только когда подходят несколько. */
const threat: Readonly<Record<Ability, readonly Ability[]>> = { str: ["str", "con"], dex: ["con", "dex"], con: ["con"], int: ["int", "cha"], wis: ["cha", "wis"], cha: ["cha"] };
/** Чью сложность задаёт проверка: спасброски и вырваться из захвата. */
function threats(act: Mechanic): Ability[] {
  const list: Ability[] = [];
  mapped({ ...act, check: undefined }, node => { if (fixedOf(node.dc) !== undefined) list.push(...node.kind === "save" ? threat[node.ability as Ability] ?? [] : ["str" as const]); return undefined; });
  return list;
}
function actOf(act: Mechanic, c: Pick<Creature, "scores" | "mastery" | "magic">): MobAct {
  const { check, spell } = act, all = damageParts(act), first = all[0] && plusOf(all[0]), inner: number[] = [];
  const bonus = (a: Ability) => mod(c.scores[a]), pick = (order: readonly Ability[], fits: (a: Ability) => boolean) => [...order, ...abilities].find(fits);
  renumber(act, () => undefined, now => { inner.push(now); return undefined; }, () => undefined);
  const caster = spell && c.magic ? [c.magic.ability] : [], near = check?.kind === "attack" && check.mode === "melee" ? ["str", "dex"] as const : ["dex", "str"] as const;
  const hit = check?.kind === "attack" ? fixedOf(check.bonus) : undefined, dc = check && "dc" in check ? fixedOf(check.dc) : undefined;
  const fits = (n: number, base: number) => (a: Ability) => base + c.mastery + bonus(a) === n;
  const by = hit !== undefined ? pick([...caster, ...near.filter(a => bonus(a) === first), ...near], fits(hit, 0))
    : dc !== undefined ? pick([...caster, ...check?.kind === "save" ? threat[check.ability] : []], fits(dc, 8)) : undefined;
  const same = inner[0] !== undefined && inner.every(n => n === inner[0]) ? inner[0] : undefined;
  const rest = same === undefined ? undefined : pick([...caster, ...dc === same && by ? [by] : [], ...threats(act)], fits(same, 8));
  // Характеристику прибавляет само оружие, то есть первая часть урона. Кости яда и огня она не трогает: SRD 5.1, с. 96.
  const plus = hit !== undefined && by && !spell && first !== undefined && first === bonus(by) ? all.map((_, i) => i ? null : by) : undefined;
  return kept({ act, by, dc: rest, plus });
}
/** Число по правилу не хранится: тогда оно пойдёт за характеристикой. Другое остаётся напечатанным. */
const printed = (value: number, rule: number): true | Num => value === rule ? true : { fixed: value };
/** Рецепт записи: buildMob(recipeOf(c), c) равно c у каждого существа Core. */
export function recipeOf(c: Creature): MobRecipe {
  const { mastery: m, scores } = c, own = (key: string, value: Num): Num => c.own?.includes(key) ? { ...value, own: true } : value;
  const rule = (a: Ability) => m + mod(scores[a]), perception = 10 + (c.skills.perception ?? mod(scores.wis));
  const r: MobRecipe = kept<MobRecipe>({
    type: c.type, size: c.size, ac: c.ac, dice: c.hp.dice.n, hp: undefined, mastery: own("mastery", { fixed: m }), passive: c.passive === perception ? undefined : own("passive", { fixed: c.passive }),
    initiative: c.initiative === undefined ? undefined : own("initiative", { fixed: c.initiative }), scores,
    saves: Object.fromEntries(Object.entries(c.saves).map(([a, v]) => { const n = printed(v, rule(a as Ability)); return [a, n === true ? n : own("saves." + a, n)]; })),
    skills: Object.fromEntries(Object.entries(c.skills).map(([s, v]) => { const base = mod(scores[skills[s as Skill].ability]); return [s, v === base + m ? 1 : v === base + 2 * m ? 2 : own("skills." + s, { fixed: v })]; })),
    speeds: c.speeds, senses: c.senses, languages: c.languages, mods: c.mods, wards: c.wards, traits: c.traits, exhaustionImmune: c.exhaustionImmune, inorganic: c.inorganic,
    acts: c.acts.map(a => actOf(a, c)), multi: c.multi, forms: c.forms, slots: c.slots,
    magic: c.magic && kept({ ability: c.magic.ability, dc: c.magic.dc === undefined ? undefined : printed(c.magic.dc, 8 + rule(c.magic.ability)), attack: c.magic.attack === undefined ? undefined : printed(c.magic.attack, rule(c.magic.ability)) }),
    legendary: c.legendary, legendaryResist: c.legendaryResist, lair: c.lair, onZero: c.onZero, hitRuling: c.hitRuling,
  });
  const hits = hitsOf(c), usual = hitsOf({ hp: { dice: hitDiceOf(r) } });
  if (hits !== usual || c.own?.includes("hp")) r.hp = own("hp", { fixed: hits });
  return { ...r, ...(c.own?.includes("cr") && { danger: c.cr }), book: { cr: c.cr, sign: signOf(r) } };
}

// ── Прежний вид ──
/** Моб прежней библиотеки: числа и строки атак без частей. */
export interface OldAttack { name: string; hit: number; damage: string; reach?: number; type?: DamageType }
export interface OldMob { type?: CreatureType; size: Size; ac: number | null; hp: number | null; speed: number; initiative: number; darkvision: number;
  speeds: Omit<Creature["speeds"], "walk">; attacks: readonly OldAttack[] }

export const ownSource: Mechanic["source"] = { book: "Свой моб", homebrew: true };
/** Тип урона не записан: стол спросит мастера один раз. */
export const typeKey = "type";
export const typeChoice = { key: typeKey, from: [...damageTypes] as string[] };
/** Дальность, которой никто не записал: на всю сцену. */
const anywhere = 999;
/** «2d6+1d4+3» — две части одного типа, «1» — часть без кости. */
export function amountsOf(damage: string): Amount[] {
  if (!damage) return [];
  const { dice, flat } = parseDice(damage);
  return dice.length ? dice.map((die, i) => ({ ...die, ...(flat && !i ? { plus: flat } : {}) })) : [{ fixed: flat }];
}
/** Строка атаки действием. Без досягаемости это выстрел, как в прежнем бестиарии. */
export function strikeOf({ name, hit, damage, reach, type }: OldAttack, id: string, source = ownSource): Mechanic {
  const parts = amountsOf(damage).map(dice => ({ dice, type: type ?? { choose: typeKey } }));
  return { id, name, source, when: { kind: "turn" }, cost: [{ economy: "action" }], ...(!type && parts.length ? { choose: [typeChoice] } : {}),
    target: { kind: "creature", count: 1, reach: reach ?? anywhere, who: "enemy", sight: false },
    check: { kind: "attack", mode: reach === undefined ? "ranged" : "melee", bonus: { fixed: hit } }, outcome: { hit: parts.length ? [{ kind: "damage", parts }] : [] } };
}
/** Числа прежнего моба остаются своими числами мастера. Характеристик у него не было: стоят 10, Ловкость из инициативы. */
export function recipeOfOld({ type = "monstrosity", size, ac, hp, speed, initiative, darkvision, speeds, attacks }: OldMob): MobRecipe {
  const dex = Math.max(1, Math.min(30, 10 + 2 * initiative)), scores = { str: 10, dex, con: 10, int: 10, wis: 10, cha: 10 };
  const dice = hp === null ? 1 : Math.max(1, Math.round(2 * hp / (hitDie[size] + 1))), usual = hitsOf({ hp: { dice: { n: dice, d: hitDie[size] } } });
  return kept<MobRecipe>({ type, size, ac: ac ?? 10, dice, hp: hp === null || hp === usual ? undefined : { fixed: hp, own: true }, initiative: mod(dex) === initiative ? undefined : { fixed: initiative, own: true },
    scores, saves: {}, skills: {}, speeds: { walk: speed, ...speeds }, senses: darkvision ? { darkvision } : {}, mods: [], onZero: "dies",
    acts: attacks.map((attack, i) => { const act = strikeOf(attack, "strike-" + (i + 1)); return { act: { ...act, check: { ...act.check, bonus: { fixed: attack.hit, own: true } } as Mechanic["check"] } }; }) });
}
/** Моб с нуля: обычный человек с одним ударом. */
export function blankMob(): MobRecipe {
  const act: Mechanic = { ...strikeOf({ name: "Удар", hit: 2, damage: "1d6", reach: 5, type: "bludgeoning" }, "strike-1"), art: "beastact:slam" };
  return { type: "humanoid", size: "medium", ac: 12, dice: 3, scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, saves: {}, skills: {}, speeds: { walk: 30 }, senses: {}, mods: [], onZero: "dies", acts: [{ act, by: "str", plus: ["str"] }] };
}

// ── Подпись ──
/** Имена, рисунки, слова и своя опасность подписи не меняют: моб от них сильнее не становится. */
const words = new Set(["danger", "name", "art", "text", "label", "source", "languages", "book", "own", "autoSlots"]);
function ordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(ordered);
  return plain(value) ? Object.keys(value).filter(k => !words.has(k) && value[k] !== undefined).sort().map(k => [k, ordered(value[k])]) : value;
}
/** Короткая подпись игровой части. Одинакова в браузере и на сервере. */
export function signOf(r: MobRecipe): string {
  let a = 0x811c9dc5, b = 0x1000193;
  for (const char of JSON.stringify(ordered(r))) {
    const code = char.codePointAt(0)!;
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x5bd1e995) ^ (b >>> 15);
  }
  return [a, b].map(n => (n >>> 0).toString(16).padStart(8, "0")).join("");
}
/** Моба не правили: опасность ещё та, что напечатана. */
export const asPrinted = (r: MobRecipe): boolean => !!r.book && r.book.sign === signOf(r);

/** Опасность словами: посчитанная — примерная. */
export const dangerText = (r: MobRecipe): string => { const { cr, own, exact } = crOf(r); return (own || exact ? "" : "≈ ") + cr; };

// ── Правка тела ──
export type BodyEdit = { set: "ac"; value: number } | { set: "dice"; value: number } | { set: "hp"; value: number | null } | { set: "size"; value: Size } | { set: "type"; value: CreatureType }
  | { set: "speed"; id: keyof Creature["speeds"]; value: number | null } | { set: "sense"; id: keyof Creature["senses"]; value: number | null }
  | { set: "score"; id: Ability; value: number } | { set: "trained"; id: Ability; on: boolean };
const whole = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)));
/** Одна правка. Своё число, равное правилу, своим не считается, а правка костей и Телосложения снимает своё число хитов. */
export function editBody(r: MobRecipe, edit: BodyEdit): MobRecipe {
  const { hp, ...rest } = r;
  switch (edit.set) {
    case "ac": return { ...r, ac: whole(edit.value, 0, 999) };
    case "type": return { ...r, type: edit.value };
    case "dice": return { ...rest, dice: whole(edit.value, 0, 999) };
    case "size": return { ...rest, size: edit.value, ...(hp?.own ? { hp } : {}) };
    case "hp": {
      const next = edit.value === null ? undefined : whole(edit.value, 1, 99999);
      return next === undefined || next === hitsOf({ hp: { dice: hitDiceOf(r) } }) ? rest : { ...rest, hp: { fixed: next, own: true } };
    }
    case "score": return { ...(edit.id === "con" ? { ...rest, ...(hp?.own ? { hp } : {}) } : r), scores: { ...r.scores, [edit.id]: whole(edit.value, 0, 99) } };
    // Без ходьбы существо стоит на месте, остальных скоростей и чувств может не быть вовсе.
    case "speed": { const { [edit.id]: was, ...speeds } = r.speeds; return { ...r, speeds: edit.value === null && edit.id !== "walk" ? speeds as MobRecipe["speeds"] : { ...r.speeds, [edit.id]: whole(edit.value ?? 0, 0, 999) } }; }
    case "sense": { const { [edit.id]: was, ...senses } = r.senses; return { ...r, senses: edit.value === null ? senses : { ...r.senses, [edit.id]: whole(edit.value, 0, 999) } }; }
    case "trained": { const { [edit.id]: was, ...saves } = r.saves; return { ...r, saves: edit.on ? { ...saves, [edit.id]: true } : saves }; }
  }
}

// ── Проверка сохранённого ──
export { creatureTypes };
const isAbility = among(...abilities), isSkill = (k: string) => Object.hasOwn(skills, k), words80 = (x: unknown) => typeof x === "string" && x.length <= 120, whole0 = (max: number) => (x: unknown) => Number.isInteger(x) && upTo(max)(x);
const dict = (x: unknown, key: (k: string) => boolean, value: (v: unknown) => boolean) => plain(x) && Object.entries(x).every(([k, v]) => key(k) && value(v));
const amount = (x: unknown) => plain(x) && ("fixed" in x ? number(x.fixed, 1e5) : "of" in x ? typeof x.of === "string" : whole0(999)(x.n) && whole0(1000)(x.d) && x.d !== 0 && maybe(x.plus, v => number(v, 1e4)));
const damage = (x: unknown) => plain(x) && amount(x.dice) && ((damageTypes as readonly unknown[]).includes(x.type) || plain(x.type) && text(x.type.choose));
const isBonus = (x: unknown) => plain(x) && ("fixed" in x ? number(x.fixed, 1e4) :
  "rule" in x ? typeof x.rule === "string" : number(x.base, 1e4) && x.plus === "spellLevel");
const isCheck = (x: unknown) => plain(x) && (
  x.kind === "attack" ? isBonus(x.bonus) && among("melee","ranged")(x.mode) && maybe(x.spellAbility, isAbility) :
  x.kind === "save" ? isBonus(x.dc) && isAbility(x.ability) :
  x.kind === "ability" ? isBonus(x.dc) && (isAbility(x.ability) || x.ability === "casting") && maybe(x.bonus, v => number(v, 1e4)) :
  x.kind === "contest"
);
const imposed = (x: unknown) => plain(x) && text(x.key) && words80(x.name) && typeof x.art === "string" && many(x.mods, 64, plain) && many(x.conditions, 14, c => typeof c === "string" && !!stateOf(c)) && many(x.until, 64, timed);
const outcome = (x: unknown): boolean => plain(x) && Object.entries(x).every(([k, list]) => among("always", "hit", "miss", "crit", "fail", "success")(k) && maybe(list, v => many(v, 64, e => plain(e) && typeof e.kind === "string"
  && (e.kind !== "damage" || many(e.parts, 16, damage)) && (e.kind !== "heal" && e.kind !== "temp" && e.kind !== "lose" || amount(e.dice)) && (e.kind !== "apply" || imposed(e.effect)) && (e.kind !== "exhaust" || whole0(6)(e.levels)) && (e.kind !== "check" || isCheck(e.check) && outcome(e.outcome)))));
const price = (x: unknown) => plain(x) && ["economy", "feet", "slot", "resource", "perDay", "recharge", "legendary", "item"].some(k => k in x);
const isPlus = (x: unknown) => x === null || isAbility(x) || plain(x) && isAbility(x.of) && number(x.more, 1e4);
const isAct = (x: unknown): x is Mechanic => plain(x) && text(x.id) && x.id !== "__proto__" && words80(x.name) && maybe(x.art, words80) && plain(x.source) && typeof x.source.book === "string"
  && plain(x.when) && among("turn", "minutes", "event")(x.when.kind) && many(x.cost, 8, price) && plain(x.target) && among("self", "creature", "area", "cell")(x.target.kind)
  && maybe(x.check, isCheck) && outcome(x.outcome) && maybe(x.choose, c => many(c, 8, v => plain(v) && text(v.key) && many(v.from, longest, w => text(w)))) && maybe(x.manual, v => plain(v) && typeof v.reason === "string")
  && maybe(x.tags, v => many(v, 8, w => typeof w === "string")) && maybe(x.lasts, v => many(v, 8, timed)) && maybe(x.spell, v => plain(v) && whole0(9)(v.level));
const uniqueActs = (list: unknown, id: (x: unknown) => unknown) => Array.isArray(list) && new Set(list.map(id)).size === list.length;
const distances = (...keys: string[]) => (x: unknown) => dict(x, k => keys.includes(k), v => v === undefined || upTo(9999)(v));
const speeds = distances("walk", "fly", "swim", "climb", "burrow"), senses = distances("darkvision", "blindsight", "truesight", "tremorsense");
const multi = (x: unknown) => many(x, 24, set => many(set, 24, v => plain(v) && text(v.id) && whole0(99)(v.n)));
const isTrait = (x: unknown) => plain(x) && text(x.id) && words80(x.name)
  && maybe(x.inObject, hit => x.incorporeal === true && plain(hit) && (damageTypes as readonly unknown[]).includes(hit.type)
    && ("eject" in hit ? hit.amount === undefined && plain(hit.eject) && whole0(1000)(hit.eject.die) && Number(hit.eject.die) > 1
      && whole0(9999)(hit.eject.per) && Number(hit.eject.per) > 0 : upTo(1e5)(hit.amount)))
  && maybe(x.text, v => typeof v === "string" && v.length <= 6000) && maybe(x.asks, v => many(v, 8, d => plain(d) && typeof d.text === "string"));
const dies = (x: unknown) => x === "dies" || x === "falls" || plain(x) && ("waitTurn" in x || typeof x.form === "string");
/** Общее у рецепта и у записи. */
const body = (x: Dict) => (creatureTypes as readonly unknown[]).includes(x.type) && (sizes as readonly unknown[]).includes(x.size) && upTo(999)(x.ac) && plain(x.scores) && abilities.every(a => whole0(99)((x.scores as Dict)[a]))
  && speeds(x.speeds) && senses(x.senses) && maybe(x.languages, v => typeof v === "string" && v.length <= 400) && many(x.mods, 64, plain) && maybe(x.wards, v => many(v, 24, w => plain(w) && (w.damage === "all" || Array.isArray(w.damage))))
  && maybe(x.traits, v => many(v, 24, isTrait)) && maybe(x.multi, multi) && maybe(x.slots, v => many(v, 9, whole0(99))) && maybe(x.forms, v => many(v, 8, f => plain(f) && text(f.id) && words80(f.name) && many(f.acts, 64, a => text(a))))
  && maybe(x.lair, v => many(v, 16, isAct)) && maybe(x.exhaustionImmune, yes) && maybe(x.inorganic, v => typeof v === "boolean") && maybe(x.legendary, whole0(99)) && maybe(x.legendaryResist, whole0(99)) && maybe(x.hitRuling, v => typeof v === "string") && dies(x.onZero);
/** Записи длиннее этого стол не хранит: сотня фигур не должна мешать ходу. */
const heaviest = 96 * 1024;
// Последствие последствия лежит глубже, чем поле прежнего эффекта: отсюда запас в десять уровней.
const light = (x: Dict) => Object.values(x).every(v => v === undefined || bounded(v, -10, 6000, longest)) && JSON.stringify(x).length <= heaviest;
const num = (x: unknown) => plain(x) && number(x.fixed, 1e5) && maybe(x.own, yes) && maybe(x.was, v => v === 1 || v === 2), orTrue = (x: unknown) => x === true || num(x);

export function isMobRecipe(x: unknown): x is MobRecipe {
  return plain(x) && light(x) && body(x) && whole0(999)(x.dice) && [x.hp, x.mastery, x.passive, x.initiative].every(v => maybe(v, num))
    && dict(x.saves, isAbility, orTrue) && dict(x.skills, isSkill, v => v === 1 || v === 2 || num(v)) && many(x.acts, 64, a => plain(a) && isAct(a.act) && maybe(a.by, isAbility) && maybe(a.dc, isAbility) && maybe(a.plus, p => many(p, 64, isPlus)) && maybe(a.heal, isAbility))
    && uniqueActs(x.acts, a => (a as MobAct).act.id) && maybe(x.magic, m => plain(m) && isAbility(m.ability) && maybe(m.dc, orTrue) && maybe(m.attack, orTrue))
    && maybe(x.autoSlots, v => many(v, 9, n => n !== 0 && whole0(9)(n))) && maybe(x.book, b => plain(b) && typeof b.cr === "string" && b.cr.length <= 8 && typeof b.sign === "string" && b.sign.length <= 32) && maybe(x.danger, v => typeof v === "string" && !!challenge(v)) && isExactRecipe(x);
}
export function isCreature(x: unknown): x is Creature {
  return plain(x) && light(x) && body(x) && text(x.id) && words80(x.name) && plain(x.hp) && amount(x.hp.dice) && "n" in (x.hp.dice as Dict) && maybe(x.hp.own, v => number(v, 1e5))
    && dict(x.saves, isAbility, v => number(v, 1e4)) && dict(x.skills, isSkill, v => number(v, 1e4)) && number(x.passive, 1e4) && number(x.mastery, 1e3) && typeof x.cr === "string" && x.cr.length <= 8
    && many(x.acts, 64, isAct) && uniqueActs(x.acts, a => (a as Mechanic).id) && maybe(x.magic, m => plain(m) && isAbility(m.ability) && [m.dc, m.attack].every(v => maybe(v, n => number(n, 1e4))))
    && maybe(x.art, words80) && maybe(x.initiative, v => number(v, 1e4)) && maybe(x.own, v => many(v, 64, k => text(k)));
}
/** Только поля модели: посторонние свойства из чужого файла дальше не идут. */
export const plainMobRecipe = ({ type, size, ac, dice, hp, mastery, passive, initiative, scores, saves, skills, speeds, senses, languages, mods, wards, traits, exhaustionImmune, inorganic, acts, multi, forms, slots, autoSlots, magic,
  legendary, legendaryResist, lair, onZero, hitRuling, danger, book }: MobRecipe): MobRecipe => kept({ type, size, ac, dice, hp, mastery, passive, initiative, scores, saves, skills, speeds, senses, languages, mods, wards, traits, exhaustionImmune, inorganic,
  acts: acts.map(({ act, by, dc, plus, heal }) => kept({ act, by, dc, plus, heal })), multi, forms, slots, autoSlots, magic, legendary, legendaryResist, lair, onZero, hitRuling, danger, book });
export const plainCreature = ({ id, name, type, size, ac, hp, scores, saves, skills, speeds, senses, passive, languages, cr, mastery, mods, acts, wards, traits, magic, multi, forms, slots, legendary, legendaryResist, lair, inorganic, exhaustionImmune,
  onZero, hitRuling, art, initiative, own }: Creature): Creature => kept({ id, name, type, size, ac, hp, scores, saves, skills, speeds, senses, passive, languages, cr, mastery, mods, acts, wards, traits, magic, multi, forms, slots, legendary, legendaryResist, lair,
  inorganic, exhaustionImmune, onZero, hitRuling, art, initiative, own });
