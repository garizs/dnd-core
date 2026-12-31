// Номера предметов берутся из прежней описи. У каждого варианта своя страница DMG RU.
import {
  acBase, action, active, adv, again, anyone, apply, armorKinds, armors, asSpell, at, attempt, auto, bonus, books,
  buff, choice, cold, con, creature, d, damage, dex, end, fire, forever, heal, int, isType, item, light,
  me, attunedBy, mod, noLess, noMore, not, num, of, on, passive, pool, radiant, scoreUpTo, skill, skills, spend,
  stats, str, sum, test, types, victim, weapons, wearing, when, wis, withThis, cha,
  type Ability, type Cond, type DamageType, type Mod, type Part, type Skill_, type Step, type Thing,
} from "./kit/index.js";
import { magicMissile } from "./spells/level1.js";
import { pebble } from "./spells/level0.js";

export interface ItemRule {
  id: string; name: string; page: number; attune: boolean; place: "hand" | "wear" | "carry" | "ammo";
  base?: Thing; weapon?: number; ac?: number; ammo?: number; finesse?: boolean; damage?: DamageType;
  /** Прибавка действует и без настройки: DMG 185. */ always?: boolean;
  flexible?: boolean; trained?: boolean; potion?: [number, number]; scroll?: number;
  skill?: Skill_;
  previous?: { prefix:string; effect:ReturnType<typeof buff> };
}
type Facts = Omit<ItemRule, "id" | "name" | "page" | "attune" | "place" | "skill">;
type Power = Facts & { mods?: Mod[]; parts?: Part[] };

const protection = [num(stats.ac, 1), num(stats.saves, 1)];
const main = (ability: Ability, n: number) => noLess(stats.score(ability), n);
const ioun = (a: Ability) => [num(stats.score(a), 2, scoreUpTo(me, a, 19)), noMore(stats.score(a), 20, scoreUpTo(me, a, 19))];
const plus = (n: number) => [num(stats.attack, n, withThis), num(stats.damage, n, withThis)];
const extra = (n: number, size: number, type: DamageType | "blow", ...needs: Cond[]): Part =>
  ({ name: "Урон", how: auto, on: on.hit(me, anyone, withThis, ...needs), at: at(victim), do: [damage(d(n, size), type)] });

const burning = buff({ id: "flame-tongue", name: "Язык пламени", mods: [light(40, 40)], parts: [extra(2, 6, fire)] });
const flames: Part[] = [
  { name: "Зажечь", how: bonus, needs: [not(active(burning))], do: [apply(burning, forever, { to: me })] },
  { name: "Погасить", how: bonus, needs: [active(burning)], do: [end([burning], { to: me })] },
];
export const missileCharges = pool("wand-of-magic-missiles", "Заряды", 7, "dawn");
const missiles: Part = { name: magicMissile.name, how: action, cost: [spend(missileCharges, 1, 7)],
  do: [again(magicMissile, { free: true, noComponents: true, level: of("spent") })] };

function scroll(level: number, spellDc: number, spellHit: number): Power {
  const spell = choice("scroll-" + level, "Заклинание", { minLevel: level, maxLevel: level, classList: true });
  const read: Step = again(spell, { free: true, noComponents: true, level, spellDc, spellHit });
  return { scroll: level, parts: [{ name: "Прочитать", how: asSpell, cost: [{ c: "consume" }],
    do: [when([{ if: "knowsSlot", level }], [read], [attempt(test("casting", 10 + level), [read])])] }] };
}

function rule(id: string, name: string, page: number, attune: boolean, place: ItemRule["place"], spec: Power): ItemRule {
  const { mods = [], parts = [], ...data } = spec;
  const bonus: Mod[] = [...mods];
  if (data.weapon) bonus.push(...plus(data.weapon));
  if (data.ac) bonus.push(num(stats.ac, data.ac));
  const actions: Part[] = [...parts];
  if (data.potion) {
    const [count, flat] = data.potion;
    actions.push({ name: "Выпить или дать выпить", how: action, cost: [{ c: "consume" }],
      at: creature(5, anyone), do: [heal(sum(d(count, 4), flat))] });
  }
  if (bonus.length) actions.unshift(passive(name, bonus));
  const entry = actions.length ? skill({ id: "item-" + id, name, from: { item: true }, source: { book: books.dmg, page } }, actions) : undefined;
  return { id, name, page, attune, place, ...data, skill: entry };
}

const catalogue = [
  rule("adamantine-armor", "Адамантиновый доспех", 150, false, "wear", {}),
  rule("ammunition-1", "Боеприпасы, +1", 151, false, "ammo", { ammo: 1 }),
  rule("ammunition-2", "Боеприпасы, +2", 151, false, "ammo", { ammo: 2 }),
  rule("ammunition-3", "Боеприпасы, +3", 151, false, "ammo", { ammo: 3 }),
  rule("amulet-of-health", "Амулет здоровья", 150, true, "wear", { mods: [main(con, 19)] }),
  rule("animated-shield", "Живой щит", 162, true, "wear", { base: armors.shield }),
  rule("armor-1", "Доспех, +1", 158, false, "wear", { ac: 1 }),
  rule("armor-2", "Доспех, +2", 158, false, "wear", { ac: 2 }),
  rule("armor-3", "Доспех, +3", 158, false, "wear", { ac: 3 }),
  rule("armor-of-invulnerability", "Доспех неуязвимости", 159, true, "wear", { base: armors.plateArmor }),
  rule("armor-of-vulnerability", "Доспех уязвимости", 159, true, "wear", { base: armors.plateArmor }),
  rule("arrow-catching-shield", "Ловящий стрелы щит", 179, true, "wear", { base: armors.shield }),
  rule("arrow-of-slaying", "Стрела убийства", 204, false, "hand", { base: item("arrow", "Стрела") }),
  rule("belt-of-giant-strength-hill", "Пояс силы холмового великана", 196, true, "wear", { mods: [main(str, 21)] }),
  rule("belt-of-giant-strength-stone", "Пояс силы каменного великана", 196, true, "wear", { mods: [main(str, 23)] }),
  rule("belt-of-giant-strength-frost", "Пояс силы ледяного великана", 196, true, "wear", { mods: [main(str, 23)] }),
  rule("belt-of-giant-strength-fire", "Пояс силы огненного великана", 196, true, "wear", { mods: [main(str, 25)] }),
  rule("belt-of-giant-strength-cloud", "Пояс силы облачного великана", 196, true, "wear", { mods: [main(str, 27)] }),
  rule("belt-of-giant-strength-storm", "Пояс силы штормового великана", 196, true, "wear", { mods: [main(str, 29)] }),
  rule("berserker-axe", "Топор берсерка", 208, true, "hand", { weapon: 1 }),
  rule("bracers-of-defense", "Наручи защиты", 185, true, "wear", { mods: [num(stats.ac, 2, not(wearing(armorKinds.any, armorKinds.shield)))] }),
  rule("cloak-of-protection", "Плащ защиты", 189, true, "wear", { mods: protection }),
  rule("dagger-of-venom", "Кинжал яда", 169, false, "hand", { base: weapons.dagger, weapon: 1 }),
  rule("defender", "Защитник", 164, true, "hand", { weapon: 3 }),
  rule("demon-armor", "Демонический доспех", 158, true, "wear", { base: armors.plateArmor, ac: 1 }),
  rule("dragon-scale-mail-black", "Доспех из чёрной драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-blue", "Доспех из синей драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-brass", "Доспех из латунной драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-bronze", "Доспех из бронзовой драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-copper", "Доспех из медной драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-gold", "Доспех из золотой драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-green", "Доспех из зелёной драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-red", "Доспех из красной драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-silver", "Доспех из серебряной драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-scale-mail-white", "Доспех из белой драконьей чешуи", 158, true, "wear", { base: armors.scaleMail, ac: 1 }),
  rule("dragon-slayer", "Убийца драконов", 209, false, "hand", { weapon: 1, parts: [extra(3, 6, "blow", isType(victim, types.dragon))] }),
  rule("dwarven-plate", "Латы дварфов", 179, false, "wear", { base: armors.plateArmor, ac: 2 }),
  rule("dwarven-thrower", "Дварфский метатель", 158, true, "hand", { base: weapons.warhammer, weapon: 3 }),
  rule("elven-chain", "Эльфийская кольчуга", 213, false, "wear", { base: armors.chainShirt, ac: 1, trained: true }),
  rule("flame-tongue", "Язык пламени", 214, true, "hand", { parts: flames, previous:{prefix:"gear:fire:",effect:burning} }),
  rule("frost-brand", "Морозный клинок", 185, true, "hand", { parts: [extra(1, 6, cold)] }),
  rule("gauntlets-of-ogre-power", "Рукавицы силы огра", 197, true, "wear", { mods: [main(str, 19)] }),
  rule("giant-slayer", "Убийца великанов", 209, false, "hand", { weapon: 1, parts: [extra(2, 6, "blow", isType(victim, types.giant))] }),
  rule("glamoured-studded-leather-armor", "Красивый проклёпанный доспех", 177, false, "wear", { base: armors.studdedLeatherArmor, ac: 1 }),
  rule("hammer-of-thunderbolts", "Молот грома", 185, true, "hand", { base: weapons.maul, weapon: 1, always: true,
    mods: [num(stats.score(str), 4, attunedBy(me)), noMore(stats.score(str), 30, attunedBy(me))] }),
  rule("headband-of-intellect", "Повязка интеллекта", 190, true, "wear", { mods: [main(int, 19)] }),
  rule("holy-avenger", "Святой мститель", 200, true, "hand", { weapon: 3, parts: [extra(2, 10, radiant, isType(victim, types.fiend, types.undead))] }),
  rule("ioun-stone-of-agility", "Камень Йоун (проворство)", 167, true, "wear", { mods: ioun(dex) }),
  rule("ioun-stone-of-fortitude", "Камень Йоун (стойкость)", 167, true, "wear", { mods: ioun(con) }),
  rule("ioun-stone-of-insight", "Камень Йоун (проницательность)", 167, true, "wear", { mods: ioun(wis) }),
  rule("ioun-stone-of-intellect", "Камень Йоун (рассудок)", 167, true, "wear", { mods: ioun(int) }),
  rule("ioun-stone-of-leadership", "Камень Йоун (лидерство)", 167, true, "wear", { mods: ioun(cha) }),
  rule("ioun-stone-of-mastery", "Камень Йоун (мастерство)", 167, true, "wear", { mods: [num(stats.prof, 1)] }),
  rule("ioun-stone-of-protection", "Камень Йоун (защита)", 167, true, "wear", { mods: [num(stats.ac, 1)] }),
  rule("ioun-stone-of-strength", "Камень Йоун (сила)", 167, true, "wear", { mods: ioun(str) }),
  rule("javelin-of-lightning", "Метательное копьё молнии", 183, false, "hand", { base: weapons.javelin }),
  rule("luck-blade", "Клинок удачи", 169, true, "hand", { weapon: 1, mods: [num(stats.saves, 1)] }),
  rule("mace-of-disruption", "Булава распада", 152, true, "hand", { base: weapons.mace, parts: [extra(2, 6, radiant, isType(victim, types.fiend, types.undead))] }),
  rule("mace-of-smiting", "Булава кары", 151, false, "hand", { base: weapons.mace, weapon: 1 }),
  rule("mace-of-terror", "Булава ужаса", 152, true, "hand", { base: weapons.mace }),
  rule("mithral-armor", "Мифриловый доспех", 184, false, "wear", { flexible: true }),
  rule("nine-lives-stealer", "Вор девяти жизней", 157, true, "hand", { weapon: 2 }),
  rule("oathbow", "Лук клятвы", 179, true, "hand", { base: weapons.longbow }),
  rule("plate-armor-of-etherealness", "Латный доспех эфирности", 179, true, "wear", { base: armors.plateArmor }),
  rule("potion-of-healing-common", "Зелье лечения", 164, false, "carry", { potion: [2, 2] }),
  rule("potion-of-healing-greater", "Зелье большого лечения", 164, false, "carry", { potion: [4, 4] }),
  rule("potion-of-healing-superior", "Зелье отличного лечения", 164, false, "carry", { potion: [8, 8] }),
  rule("potion-of-healing-supreme", "Зелье превосходного лечения", 164, false, "carry", { potion: [10, 20] }),
  rule("ring-of-protection", "Кольцо защиты", 172, true, "wear", { mods: protection }),
  rule("robe-of-the-archmagi", "Мантия архимага", 180, true, "wear", { mods: [acBase(sum(15, mod(dex)), not(wearing(armorKinds.any))), num(stats.spellAttack, 2), num(stats.spellDc, 2)] }),
  rule("rod-of-alertness", "Жезл бдительности", 159, true, "hand", { mods: [adv(stats.initiative), adv(stats.check(skills.perception))] }),
  rule("scimitar-of-speed", "Скимитар скорости", 200, true, "hand", { base: weapons.scimitar, weapon: 2 }),
  rule("shield-of-missile-attraction", "Щит притягивания снарядов", 213, true, "wear", { base: armors.shield }),
  rule("spell-scroll", "Свиток заклинания", 199, false, "carry", {}),
  rule("spell-scroll-cantrip", "Свиток заклинания (заговор)", 199, false, "carry", scroll(0, 13, 5)),
  rule("spell-scroll-1st", "Свиток заклинания (1-й уровень)", 199, false, "carry", scroll(1, 13, 5)),
  rule("spell-scroll-2nd", "Свиток заклинания (2-й уровень)", 199, false, "carry", scroll(2, 13, 5)),
  rule("spell-scroll-3rd", "Свиток заклинания (3-й уровень)", 199, false, "carry", scroll(3, 15, 7)),
  rule("spell-scroll-4th", "Свиток заклинания (4-й уровень)", 199, false, "carry", scroll(4, 15, 7)),
  rule("spell-scroll-5th", "Свиток заклинания (5-й уровень)", 199, false, "carry", scroll(5, 17, 9)),
  rule("spell-scroll-6th", "Свиток заклинания (6-й уровень)", 199, false, "carry", scroll(6, 17, 9)),
  rule("spell-scroll-7th", "Свиток заклинания (7-й уровень)", 199, false, "carry", { scroll: 7 }),
  rule("spell-scroll-8th", "Свиток заклинания (8-й уровень)", 199, false, "carry", { scroll: 8 }),
  rule("spell-scroll-9th", "Свиток заклинания (9-й уровень)", 199, false, "carry", { scroll: 9 }),
  rule("spellguard-shield", "Щит от заклинаний", 213, true, "wear", { base: armors.shield }),
  rule("staff-of-power", "Посох силы", 195, true, "hand", { base: weapons.quarterstaff, weapon: 2, mods: [num(stats.ac, 2), num(stats.saves, 2), num(stats.spellAttack, 2)] }),
  rule("stone-of-good-luck-luckstone", "Камень удачи (камень везения)", 168, true, "carry", { mods: [num(stats.saves, 1), num(stats.checks, 1)] }),
  rule("sun-blade", "Солнечный клинок", 201, true, "hand", { base: weapons.longsword, weapon: 2, finesse: true, damage: radiant, parts: [extra(1, 8, radiant, isType(victim, types.undead))] }),
  rule("trident-of-fish-command", "Трезубец командования рыбами", 209, true, "hand", { base: weapons.trident }),
  rule("vorpal-sword", "Меч головоруб", 183, true, "hand", { weapon: 3 }),
  rule("wand-of-magic-missiles", "Волшебная палочка снарядов", 155, false, "hand", { parts: [missiles] }),
  rule("wand-of-the-war-mage-1", "Волшебная палочка боевого мага, +1", 153, true, "hand", { mods: [num(stats.spellAttack, 1)] }),
  rule("wand-of-the-war-mage-2", "Волшебная палочка боевого мага, +2", 153, true, "hand", { mods: [num(stats.spellAttack, 2)] }),
  rule("wand-of-the-war-mage-3", "Волшебная палочка боевого мага, +3", 153, true, "hand", { mods: [num(stats.spellAttack, 3)] }),
  rule("weapon-1", "Оружие, +1", 186, false, "hand", { weapon: 1 }),
  rule("weapon-2", "Оружие, +2", 186, false, "hand", { weapon: 2 }),
  rule("weapon-3", "Оружие, +3", 186, false, "hand", { weapon: 3 }),
];
/** Священные символы в снаряжении жреца и паладина, PHB 57, 84, 150–151.
 * На листе и в описи по-прежнему три отдельных предмета с собственным весом. */
export const holySymbol = item("holy-symbol", "Священный символ");
export const implementsById: Readonly<Record<string, { name:string; as:typeof holySymbol }>> = {
  [pebble.id]: { name:pebble.name, as:pebble },
  amulet: { name:"Амулет", as:holySymbol },
  emblem: { name:"Эмблема", as:holySymbol },
  reliquary: { name:"Реликварий", as:holySymbol },
};

/** Цена одного оружия в зм, PHB 149. Сверяем с каталогом на листе. */
export const weaponGold: Readonly<Record<string, number>> = {
  "club": 0.1,
  "dagger": 2,
  "greatclub": 0.2,
  "handaxe": 5,
  "javelin": 0.5,
  "light-hammer": 2,
  "mace": 5,
  "quarterstaff": 0.2,
  "sickle": 1,
  "spear": 1,
  "crossbow-light": 25,
  "dart": 0.05,
  "shortbow": 25,
  "sling": 0.1,
  "battleaxe": 10,
  "flail": 10,
  "glaive": 20,
  "greataxe": 30,
  "greatsword": 50,
  "halberd": 20,
  "lance": 10,
  "longsword": 15,
  "maul": 10,
  "morningstar": 15,
  "pike": 5,
  "rapier": 25,
  "scimitar": 25,
  "shortsword": 10,
  "trident": 5,
  "war-pick": 5,
  "warhammer": 15,
  "whip": 2,
  "blowgun": 10,
  "crossbow-hand": 75,
  "crossbow-heavy": 50,
  "longbow": 50,
  "net": 1,
};
/** PHB 150–152, 227. Святая вода расходуется при защите. */
export const componentsById: Readonly<Record<string, { gold:number; spells:readonly string[] }>> = {
  "holy-water-flask": { gold:25, spells:["spell:protection-from-evil-and-good"] },
};

export const itemSkills: Skill_[] = catalogue.flatMap(v => v.skill ?? []);
export const itemRules: Record<string, ItemRule> = Object.fromEntries(catalogue.map(v => [v.id, v]));
