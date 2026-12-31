// Предметы разговора: характеристики, виды урона, размеры, типы существ, навыки. На них ссылаются, их не называют строкой.
export interface Thing<K extends string = string> { readonly kind: K; readonly id: string; readonly name: string }
const all = <K extends string, T extends Record<string, string>>(kind: K, names: T) =>
  Object.fromEntries(Object.entries(names).map(([id, name]) => [id, { kind, id, name }])) as { readonly [P in keyof T]: Thing<K> };

export type Ability = Thing<"ability">;
export const abilities = all("ability", { str: "Сила", dex: "Ловкость", con: "Телосложение", int: "Интеллект", wis: "Мудрость", cha: "Харизма" });
export const { str, dex, con, int, wis, cha } = abilities;

export type DamageType = Thing<"damage">;
export const damages = all("damage", { acid: "кислота", bludgeoning: "дробящий", cold: "холод", fire: "огонь", force: "силовое поле", lightning: "электричество",
  necrotic: "некротическая энергия", piercing: "колющий", poison: "яд", psychic: "психическая энергия", radiant: "излучение", slashing: "рубящий", thunder: "звук" });
export const { acid, bludgeoning, cold, fire, force, lightning, necrotic, piercing, poison, psychic, radiant, slashing, thunder } = damages;
export const allDamage: readonly DamageType[] = Object.values(damages);
/** Дробящий, колющий и рубящий. */
export const physical: readonly DamageType[] = [bludgeoning, piercing, slashing];

export interface Skill extends Thing<"skill"> { readonly ability: Ability }
const skillOf = (id: string, name: string, ability: Ability): Skill => ({ kind: "skill", id, name, ability });
export const skills = {
  acrobatics: skillOf("acrobatics", "Акробатика", dex), animalHandling: skillOf("animal-handling", "Уход за животными", wis),
  arcana: skillOf("arcana", "Магия", int), athletics: skillOf("athletics", "Атлетика", str), deception: skillOf("deception", "Обман", cha),
  history: skillOf("history", "История", int), insight: skillOf("insight", "Проницательность", wis),
  intimidation: skillOf("intimidation", "Запугивание", cha), investigation: skillOf("investigation", "Анализ", int),
  medicine: skillOf("medicine", "Медицина", wis), nature: skillOf("nature", "Природа", int), perception: skillOf("perception", "Внимательность", wis),
  performance: skillOf("performance", "Выступление", cha), persuasion: skillOf("persuasion", "Убеждение", cha),
  religion: skillOf("religion", "Религия", int), sleightOfHand: skillOf("sleight-of-hand", "Ловкость рук", dex),
  stealth: skillOf("stealth", "Скрытность", dex), survival: skillOf("survival", "Выживание", wis),
} as const;

export type Size = Thing<"size"> & { readonly step: number };
const sized = (id: string, name: string, step: number): Size => ({ kind: "size", id, name, step });
export const sizes = { tiny: sized("tiny", "Крошечный", 0), small: sized("small", "Маленький", 1), medium: sized("medium", "Средний", 2),
  large: sized("large", "Большой", 3), huge: sized("huge", "Огромный", 4), gargantuan: sized("gargantuan", "Громадный", 5) } as const;

export type CreatureType = Thing<"type">;
export const types = all("type", { aberration: "аберрация", beast: "зверь", celestial: "небожитель", construct: "конструкт", dragon: "дракон", elemental: "элементаль",
  fey: "фея", fiend: "исчадие", giant: "великан", humanoid: "гуманоид", monstrosity: "чудовище", ooze: "слизь", plant: "растение", undead: "нежить" });

export type School = Thing<"school">;
export const schools = all("school", { abjuration: "Ограждение", conjuration: "Вызов", divination: "Прорицание", enchantment: "Очарование", evocation: "Воплощение",
  illusion: "Иллюзия", necromancy: "Некромантия", transmutation: "Преобразование" });

/** Чем бьют. blow — сам удар, prop — свойство оружия. weapon — «атака оружием» в смысле книги, безоружный удар в неё входит; armed — именно с оружием в руке. */
export type Blow = Thing<"blow">;
export const blows = all("blow", { rock: "камнем", adamantine: "адамантиновым оружием", firearm: "огнестрельным оружием", melee: "рукопашная", ranged: "дальнобойная", weapon: "оружием", spell: "заклинанием", unarmed: "безоружная", thrown: "метательная",
  natural: "природным оружием", offhand: "второй рукой", opportunity: "вслед", twoHanded: "в двух руках", oneHanded: "в одной руке", magical: "магическим оружием", silvered: "посеребрённым", monk: "оружием монаха", armed: "оружием, не кулаком", meleeWeapon: "рукопашным оружием", rangedWeapon: "дальнобойным оружием", simple: "простым оружием", martial: "воинским оружием" });
export type Prop = Thing<"prop">;
/** Род внутри типа: у исчадия — демон или дьявол, у гуманоида — гоблиноид. */
export type Kind = Thing<"kind">;
const kin = (id: string, name: string): Kind => ({ kind: "kind", id, name });
export const kinds = {
  dwarf: kin("dwarf", "дварф"), gnome: kin("gnome", "гном"), grimlock: kin("grimlock", "гримлок"),
  titan: kin("titan", "титан"), lizardfolk: kin("lizardfolk", "людоящер"), merfolk: kin("merfolk", "мерфолк"), sahuagin: kin("sahuagin", "сахуагин"),
  demon: kin("demon", "демон"), devil: kin("devil", "дьявол"), shapechanger: kin("shapechanger", "перевёртыш"), goblinoid: kin("goblinoid", "гоблиноид"), elf: kin("elf", "эльф"), orc: kin("orc", "орк"), human: kin("human", "человек"), gnoll: kin("gnoll", "гнолл"), kobold: kin("kobold", "кобольд"), angel: kin("angel", "ангел") } as const;
export const props = all("prop", { finesse: "фехтовальное", light: "лёгкое", heavy: "тяжёлое", reach: "досягаемость", thrown: "метательное", twoHanded: "двуручное",
  versatile: "универсальное", ammunition: "боеприпас", loading: "перезарядка", special: "особое" });

/** Оружие даёт действующее умение. Вариант follow доступен только продолжению атаки. */
export type Weapon = Thing<"weapon"> & { issued?: true | "follow" };
/** Оружие, которого нет в снаряжении: коготь зверя, психический клинок. Числа даёт влияние weapon([оно], { die, type, … }). */
export const ownWeapon = (id: string, name: string, issued: true | "follow" = true): Weapon => ({ kind: "weapon", id, name, issued });
export type Armor = Thing<"armor"> & {
  readonly armor?: { cat: "light" | "medium" | "heavy" | "shield"; base: number; dex: boolean; max: number | null; str: number; stealth: boolean };
  readonly weight?: number; readonly gold?: number;
};
/** Род доспеха, если умению важен не один предмет, а весь род. */
export const armorKinds = { light: { kind: "armor", id: "light", name: "лёгкий доспех" }, medium: { kind: "armor", id: "medium", name: "средний доспех" },
  heavy: { kind: "armor", id: "heavy", name: "тяжёлый доспех" }, any: { kind: "armor", id: "any", name: "доспех" }, shield: { kind: "armor", id: "shield", name: "щит" },
  metal: { kind: "armor", id: "metal", name: "металлический доспех" } } satisfies Record<string, Armor>;
/** Вещь, которую создаёт или требует само умение. */
export type Item = Thing<"item">;
export const item = (id: string, name: string): Item => ({ kind: "item", id, name });

export type Class = Thing<"class">;
export interface Subclass extends Thing<"subclass"> { readonly of: Class }
export type Race = Thing<"race">;
export type Creature = Thing<"creature"> & { readonly custom?: true };
/** В бестиарии нет карточки. Мастер выбирает собственное существо с такими параметрами. */
export const unspecifiedCreature = (id: string, name: string): Creature => ({ kind: "creature", id, name, custom: true });

// ── Кто ──
/** Роль: кого часть касается. me — хозяин умения; target — цель части; actor и victim — виновник и пострадавший события;
 *  bearer — на ком висит эффект; source — кто его повесил; summoned — призванное этим умением; master — хозяин призванного. */
export type Role = Thing<"role">;
export const roles = all("role", { me: "вы", target: "цель", actor: "виновник", victim: "пострадавший", bearer: "носитель эффекта", source: "наложивший", summoned: "призванный", master: "хозяин", holder: "держатель", helper: "помощник", cause: "причина", origin: "исходная цель", container: "сосуд" });
export const { me, target, actor, victim, bearer, source, summoned, master, holder, helper, cause, origin, container } = roles;
/** Кто угодно из круга: для целей и событий. other — любой, кроме вас; ally и foe — свои и враги, кроме вас. */
export type Side = Thing<"side">;
export const sides = all("side", { anyone: "любое существо", other: "другое существо", ally: "союзник", foe: "враг", friends: "вы и союзники", spirit: "дружелюбный дух", chosen: "выбранные вами" });
/** chosen — кого вы назвали сами. */
export const { anyone, other, ally, foe, friends, chosen } = sides;
export type Who = Role | Side;
