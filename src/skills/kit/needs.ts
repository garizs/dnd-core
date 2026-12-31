// Условия. Часть умения доступна, когда верны все условия из needs. Каждое проверяет сам движок, кроме say.
import type { Num } from "./numbers.js";
import { me, target, victim, type Ability, type Armor, type Blow, type Class, type Creature, type CreatureType, type DamageType, type Item, type Kind, type Prop, type Role, type School, type Size, type Skill, type Thing, type Weapon, type Who } from "./things.js";
import type { Effect, Mod, Zone } from "./effect.js";
import type { Act, SkillRef } from "./acts.js";
import type { How, Lasts, Pool } from "./time.js";
import type { Choice, Option } from "./part.js";

export interface SpellFilter { classList?: true; selfAllowed?: true; inBook?: true; maxTargets?: Num; minRange?: Num; minMinutes?: Num; minLevel?: Num; maxLevel?: Num; school?: School | readonly School[]; cls?: Class | Choice; damage?: readonly DamageType[] | "any"; heals?: true; harmful?: true; same?: true; shape?: import("./part.js").Shape["s"]; rangedAttack?: true; one?: readonly SkillRef[];
  /** Потратил ячейку. */ slot?: true; /** Цель одна. */ single?: true; /** Требует спасброска. */ save?: true; /** Произносится вслух: слова не убраны. */ aloud?: true; /** Требует броска атаки. */ attack?: true; /** Воздействует на область. */ area?: true;
  concentration?: true; cantrip?: true; ritual?: true; /** Обычное время накладывания — одно действие. */ time?: "action" | "bonus" | "reaction"; range?: "touch" | "self" | "distance"; /** Из списка своего подкласса. */ own?: true; /** То, что вложено раньше шагом bendSpell({ store: true }). */ stored?: true; held?: true; /** Именно то, что выбрано при взятии умения. */ picked?: Choice }
export type Holdable = Weapon | Item | Armor | Prop | Blow | Thing<"tool"> | Choice;
type Sense = Extract<Mod, { m: "sense" }>["is"];
type Capacity = Partial<Record<keyof typeof import("./things.js").sizes, number>>;
export type Cond =
  | { if: "madeDuring"; what: Effect | "this" }
  | { if: "carriesAt"; who: Role; by: Role } | { if: "madeOfForce"; who: Role }
  | { if: "droppedBy"; type: DamageType }
  | { if: "insideGround"; who: Role; of: readonly Ground[] }
  | { if: "isFlesh"; who: Role }
  | { if: "mundaneAmmo" | "atNight" }
  | { if: "isShield" | "isWeapon" | "isGood" | "isEvil" | "violentlyKilled" | "isTree" | "intact"; who: Role }
  | { if: "remainingMovement"; who: Role; feet: Num } | { if: "sameSpecies"; who: Role; other: Role }
  | { if: "anchored" | "hasLegs"; who: Role }
  | { if: "isArmor"; who: Role } | { if: "rockLike" }
  | { if: "fits"; who: Role; size: Size }
  | { if: "skillTraining"; who: Role; what: Choice | Skill; how: "proficient" | "expert" }
  | { if: "nearGround"; who: Role; is: Ground; feet: Num; of?: Zone | "this" }
  | { if: "againstWind"; who: Role }
  | { if: "awareOf"; who: Role; of: Role } | { if: "flammable" | "attunedBy" | "wornBy" | "visitedThisTurn"; who: Role }
  | { if: "usingFocus"; what: Thing<"tool"> | Item | "this" }
  | { if: "breathesIn"; medium: "air" | "water"; who: Role }
  | { if: "nearItem"; item: Item; feet: Num }
  | { if: "metamagicUsed" | "duringRest" | "magicEffect" }
  | { if: "canChangeForm" | "heldInHandBy" | "occupied" | "isVehicle"; who: Role }
  | { if: "madeBy"; who: Role; by: Role } | { if: "lost"; item: Item }
  | { if: "penetrates"; who: Role; barrier: { stone: Num; metal: Num; lead: true } }
  | { if: "hasBonus"; who?: Role } | { if: "senseReaches"; who: Role; to: Role; is: Sense }
  | { if: "nearZone"; zone: Zone | "this"; feet: Num; who: Role; side?: "chosen" }
  | { if: "armMaterial"; material: "metal" | "wood" }
  | { if: "room"; who: Role; what: Effect | "this"; capacity: Capacity }
  | { if: "numberFrom"; n: Num; min: Num }
  | { if: "tempHpFrom"; what: Effect | "this"; who: Role }
  | { if: "terrainCause"; is: Ground; magic?: boolean; impedes?: true }
  | { if: "sameGround"; is: Ground; who: Role; with: Role }
  | { if: "sense"; who: Role; is: Sense; from?: "race" } | { if: "relies"; is: "sight" | "hearing" | "smell" }
  | { if: "maintains"; what: Effect } | { if: "onlyHolds"; what: readonly Holdable[] }
  | { if: "linked" | "samePlane" | "grapples" | "summonedBy" | "riding"; who: Role; with: Role }
  | { if: "dealtUpTo"; n: Num } | { if: "spentThisTurn"; pool: Pool; how?: How }
  | { if: "concentrating"; who: Role; is?: SpellFilter }
  | { if: "active"; what: Effect; who: Role; /** Повешен именно мной. */ mine?: true } | { if: "inside"; zone: Zone | "this"; who: Role; whole?: true } | { if: "placed"; zone: Zone | "this" } | { if: "under"; what: SkillRef; who: Role; mine?: true }
  | { if: "type"; who: Role; of: readonly CreatureType[] | Choice } | { if: "size"; who: Role; max?: Size; min?: Size } | { if: "sizeVs"; who: Role; than: Role; /** На сколько категорий больше можно. */ over: number }
  | { if: "hp"; who: Role; at: "zero" | "dying" | "positive" | "full" | "hurt" | "belowHalf" | "atMostHalf" } | { if: "noFreeSpace" | "jumpedAtLeast" | "fallUpTo" | "weightUpTo" | "hpUpTo" | "crUpTo" | "levelUpTo" | "maxHpUpTo"; who: Role; n: Num } | { if: "hpFrom" | "crFrom" | "speedFrom" | "everyFeet"; who: Role; n: Num }
  | { if: "score"; who: Role; ability: Ability; min?: number; max?: number } | { if: "speedZero"; who: Role }
  | { if: "wears"; who: Role; what: readonly (Armor | Item)[] } | { if: "holds"; who: Role; as?: Blow; proficient?: true; what: readonly Holdable[] } | { if: "carries"; who: Role; what: readonly Holdable[] } | { if: "attuned"; what: Item } | { if: "hands"; free: number }
  | { if: "soleWeapon" } | { if: "blow"; is: readonly Blow[] } | { if: "arm"; has: readonly (Prop | Weapon | Choice)[] } | { if: "distance"; long?: true; short?: true }
  | { if: "knowsSlot"; level: number } | { if: "spell"; is: SpellFilter } | { if: "damage"; is: readonly (DamageType | Choice)[] } | { if: "from"; what: readonly (SkillRef | Effect | Zone | Act | "this" | "used")[] }
  | { if: "within"; feet: Num; who: Role; of: Role } | { if: "atDistance" | "beyond"; feet: Num; who: Role; of: Role } | { if: "sees"; who: Role; what: Role | Zone | "this"; ignoreThis?: true } | { if: "hears" | "touches"; who: Role; what: Role } | { if: "hidden"; who: Role; from: Role }
  | { if: State; who: Role } | { if: "turnOf"; who: Role } | { if: "round"; n: number }
  | { if: "mode"; is: "advantage" | "disadvantage" | "noDisadvantage" } | { if: "natural"; from: number; to: number } | { if: "total"; min?: Num; max?: Num } | { if: "crit" } | { if: "success" | "failure" }
  | { if: "test"; is: "check" | "save"; of?: readonly (Ability | Skill | Thing<"tool">)[]; proficient?: true; against?: readonly (Effect | DamageType | "possession" | "turning" | "illusion" | "disease")[]; death?: true; concentration?: true; magic?: true }
  | { if: "did"; who: Role; what: Act | SkillRef; when: "turn" | "lastTurn" | "rest" } | { if: "tookDamage"; who: Role; when: "turn" | "sinceMyTurn"; types?: readonly DamageType[]; by?: Role } | { if: "moved"; who: Role; min?: Num; max?: Num; straight?: true; toward?: Role; /** Именно внутри досягаемости этого существа. */ inReachOf?: Role }
  | { if: "light"; who: Role; is: readonly ("bright" | "dim" | "dark" | "sun")[] } | { if: "terrain"; is: Ground; who: Role }
  | { if: "level"; min: number; cls?: Class } | { if: "picked"; choice: Choice; option: readonly Option[] } | { if: "knows"; what: SkillRef | "this"; who?: Role; before?: true } | { if: "pool"; of: Pool; is: "empty" | "left" | "notFull" }
  | { if: "beside"; feet: Num | "weapon" | "any"; to: Role; who: Who; min?: number; able?: true; /** Кроме этих ролей. */ except?: readonly Role[]; /** Каких считать: здесь target — сосед. */ which?: readonly Cond[] } | { if: "nobody"; feet: number; to: Role; who: Who; except?: readonly Role[] }
  | { if: "same"; a: Role; b: Role } | { if: "side"; who: Role; is: Who } | { if: "understands"; who: Role } | { if: "firstTime"; per: "turn" | "round" | "effect" | "cast" } | { if: "covered"; who: Role; from: Role; is: "half" | "total" }
  | { if: "not"; of: Cond } | { if: "any"; of: readonly Cond[] } | { if: "all"; of: readonly Cond[] }
  | { if: "seesCause" | "hasReaction" | "canSpeak" | "breathes" | "bodiless"; who: Role } | { if: "immuneTo"; who: Role; what: Effect | DamageType | "divination" | "magicSleep" | "readMind" } | { if: "running"; what: SkillRef } | { if: "exists"; what: Thing } | { if: "withThis" } | { if: "crosses"; zone: Zone | "this" }
  | { if: "diedWithin"; who: Role; time: Lasts } | { if: "plane"; who: Role; is: "ethereal" | "demiplane" | "native" | "material" | "shadowfell" | "feywild" } | { if: "uses"; ability: Ability } | { if: "causedBy"; who: Who } | { if: "kind"; who: Role; of: readonly Kind[] } | { if: "movedBy"; way: "own" | "force" | "teleport" } | { if: "isOne"; who: Role; of: readonly Creature[] } | { if: "magicDamage" } | { if: "singleTarget" } | { if: "fullTerm" } | { if: "magicHealing" } | { if: "wasSurprised"; who: Role } | { if: "proficientArm" } | { if: "cornered"; who: Role } | { if: "inReach"; who: Role; of: Role } | { if: "inRange"; who: Role } | { if: "worn"; who: Role } | { if: "castBefore"; is: SpellFilter; when: "turn" | "lastTurn" } | { if: "attacked"; who: Role; whom: Who; when: "turn" | "sinceMyTurn" } | { if: "stacks"; of: Effect | "this"; min: number } | { if: "say"; text: string };
export type Ground = "corridor" | "stairs" | "door" | "room" | "mud" | "wood" | "plaster" | "ceiling" | "horizontal" | "wind" | "rain" | "difficult" | "water" | "forest" | "stone" | "earth" | "ice" | "plants" | "outdoors" | "underground" | "natural" | "storm" | "ground" | "sand" | "runningWater" | "snow" | "web" | "tree" | "object" | "hallowed" | "desecrated" | "restingPlace" | "dwelling";

/** На существе висит эффект или состояние: active(rage), active(conditions.prone, target). */
export const active = (what: Effect, who: Role = me): Cond => ({ if: "active", what, who });
/** То же, но повесил именно я. */
export const mine = (what: Effect, who: Role = target): Cond => ({ if: "active", what, who, mine: true });
/** На нём что-то, повешенное этим умением или заклинанием. */ export const under = (what: SkillRef, who: Role = target, byMe?: true): Cond => ({ if: "under", what, who, ...(byMe ? { mine: true } : {}) });
/** Стоит внутри места. "this" — самого этого места. */
export const inside = (zone: Zone | "this", who: Role = victim, whole?: true): Cond => ({ if: "inside", zone, who, ...(whole ? { whole } : {}) });
/** Моё место на поле сейчас стоит. */
export const placed = (zone: Zone | "this"): Cond => ({ if: "placed", zone });
export const isType = (who: Role, ...of: CreatureType[]): Cond => ({ if: "type", who, of });
/** Тип — тот, что выбран: isTypeOf(target, wardedType). */ export const isTypeOf = (who: Role, of: Choice): Cond => ({ if: "type", who, of });
/** Род: isKind(target, kinds.demon). */ export const isKind = (who: Role, ...of: Kind[]): Cond => ({ if: "kind", who, of });
/** Именно это существо из книги. */ export const isOne = (who: Role, ...of: Creature[]): Cond => ({ if: "isOne", who, of });
/** Каким способом сдвинулся: сам, силой или телепортом. */ export const movedBy = (way: "own" | "force" | "teleport"): Cond => ({ if: "movedBy", way });
/** Урон магический, чем бы его ни нанесли. */ export const magicDamage: Cond = { if: "magicDamage" };
/** Лечение магическое: заклинание, зелье, предмет. */ export const magicHealing: Cond = { if: "magicHealing" };
/** Был застигнут врасплох в этом бою, даже если его ход уже прошёл. */ export const wasSurprised = (who: Role): Cond => ({ if: "wasSurprised", who });
export const sizeUpTo = (who: Role, max: Size): Cond => ({ if: "size", who, max });
export const sizeFrom = (who: Role, min: Size): Cond => ({ if: "size", who, min });
/** Крупнее меня не больше чем на over категорий. */
export const sizeVs = (who: Role, over: number, than: Role = me): Cond => ({ if: "sizeVs", who, than, over });
export const hpIs = (who: Role, at: Extract<Cond, { if: "hp" }>["at"]): Cond => ({ if: "hp", who, at });
export const hpUpTo = (who: Role, n: Num): Cond => ({ if: "hpUpTo", who, n });
export const maxHpUpTo = (who: Role, n: Num): Cond => ({ if: "maxHpUpTo", who, n });
export const speedFrom = (who: Role, n: Num): Cond => ({ if: "speedFrom", who, n });
export const everyFeet = (n: Num, who: Role = victim): Cond => ({ if: "everyFeet", who, n });
export const hpFrom = (who: Role, n: Num): Cond => ({ if: "hpFrom", who, n });
/** Показатель опасности. */
export const crUpTo = (who: Role, n: Num): Cond => ({ if: "crUpTo", who, n });
export const scoreUpTo = (who: Role, ability: Ability, max: number): Cond => ({ if: "score", who, ability, max });
export const scoreFrom = (who: Role, ability: Ability, min: number): Cond => ({ if: "score", who, ability, min });
export const speedZero = (who: Role): Cond => ({ if: "speedZero", who });
/** Носит любой из этих доспехов: wearing(armors.spiked), wearing(armorKinds.heavy). */
export const wearing = (...what: (Armor | Item)[]): Cond => ({ if: "wears", who: me, what });
export const wears = (who: Role, ...what: (Armor | Item)[]): Cond => ({ if: "wears", who, what });
/** Держит в руках любое из этого: оружие, вещь, щит, оружие с таким свойством. */
export const holdingProficient = (...what: Holdable[]): Cond => ({ if: "holds", who: me, proficient: true, what });
export const holdsAs = (who: Role, as: Blow, ...what: Holdable[]): Cond => ({ if: "holds", who, what, as });
export const holding = (...what: Holdable[]): Cond => ({ if: "holds", who: me, what });
export const holds = (who: Role, ...what: Holdable[]): Cond => ({ if: "holds", who, what });
/** Вещь при себе: надета, в руке или в сумке. */ export const carries = (...what: Holdable[]): Cond => ({ if: "carries", who: me, what });
/** Предмет надет или в чьих-то руках. */ export const worn = (who: Role): Cond => ({ if: "worn", who });
/** Бросок, эффект или урон вызван этим существом. */ export const causedBy = (who: Who): Cond => ({ if: "causedBy", who });
/** who в досягаемости of с учётом его оружия и прибавок. */ export const inReach = (who: Role, ofWhom: Role = me): Cond => ({ if: "inReach", who, of: ofWhom });
/** Не дальше дальности оружия этого удара. */ export const inRange = (who: Role): Cond => ({ if: "inRange", who });
/** Уже накладывал такое заклинание в этот ход. */ export const castBefore = (is: SpellFilter, whenWas: "turn" | "lastTurn" = "turn"): Cond => ({ if: "castBefore", is, when: whenWas });
/** Видит то, от чего спасается: ловушку, заклинание. */ export const seesCause = (who: Role = me): Cond => ({ if: "seesCause", who });
/** Реакция ещё не потрачена. */ export const hasReaction = (who: Role): Cond => ({ if: "hasReaction", who });
/** Может говорить: не нем и не в тишине. */ export const canSpeak = (who: Role = me): Cond => ({ if: "canSpeak", who });
export const breathes = (who: Role): Cond => ({ if: "breathes", who }), bodiless = (who: Role): Cond => ({ if: "bodiless", who });
/** Невосприимчив к состоянию или виду урона. */ export const isImmune = (who: Role, what: Effect | DamageType | "divination" | "magicSleep" | "readMind"): Cond => ({ if: "immuneTo", who, what });
/** Это моё заклинание или умение сейчас действует. */ export const running = (what: SkillRef): Cond => ({ if: "running", what });
/** Призванное или созданное мной сейчас есть на поле. */ export const exists = (what: Thing): Cond => ({ if: "exists", what });
/** Удар сделан именно тем предметом, на котором висит этот эффект. */ export const withThis: Cond = { if: "withThis" };
/** Путь снаряда, луча или идущего проходит через это место. */ export const crosses = (zone: Zone | "this" = "this"): Cond => ({ if: "crosses", zone });
/** Умер не раньше этого срока: diedWithin(target, minutes(1)). */ export const diedWithin = (who: Role, time: Lasts): Cond => ({ if: "diedWithin", who, time });
export const onPlane = (who: Role, is: "ethereal" | "demiplane" | "native" | "material" | "shadowfell" | "feywild"): Cond => ({ if: "plane", who, is });
export const attuned = (what: Item): Cond => ({ if: "attuned", what });
export const freeHands = (free: number): Cond => ({ if: "hands", free });
/** Оружие в одной руке и никакого другого. */
export const soleWeapon: Cond = { if: "soleWeapon" };
/** Этот удар — такой, все признаки сразу: blowIs(blows.melee, blows.weapon). */
export const blowIs = (...is: Blow[]): Cond => ({ if: "blow", is });
/** Оружие этого удара — любое из названных или с любым из названных свойств. */
export const armHas = (...has: (Prop | Weapon | Choice)[]): Cond => ({ if: "arm", has });
export const longRange: Cond = { if: "distance", long: true };
export const spellIs = (is: SpellFilter): Cond => ({ if: "spell", is });
/** Урон любого из этих видов. */
export const damageIs = (...is: (DamageType | Choice)[]): Cond => ({ if: "damage", is });
/** Удар, урон, спасбросок или эффект вызван именно этим. "this" — этим же умением или эффектом, "used" — тем заклинанием или умением, на которое откликнулась эта часть. */
export const from = (...what: (SkillRef | Effect | Zone | Act | "this" | "used")[]): Cond => ({ if: "from", what });
/** who не дальше feet от of. */
export const within = (feet: Num, who: Role, of: Role = me): Cond => ({ if: "within", feet, who, of });
export const beyond = (feet: Num, who: Role, of: Role = me): Cond => ({ if: "beyond", feet, who, of });
export const sees = (who: Role, what: Role | Zone | "this", more: { ignoreThis?: true } = {}): Cond => ({ if: "sees", who, what, ...more });
export const hears = (who: Role, what: Role): Cond => ({ if: "hears", who, what });
export const touches = (who: Role, what: Role): Cond => ({ if: "touches", who, what });
export const hidden = (who: Role, fromWhom: Role): Cond => ({ if: "hidden", who, from: fromWhom });
type State = "able" | "conscious" | "surprised" | "notActed" | "mounted" | "airborne" | "underwater" | "inWater" | "willing" | "spellTarget" | "heldBy" | "suppressed" | "changedForm" | "encumbered" | "buried" | "approaching" | "inorganic" | "canSee" | "isObject" | "canSmell" | "hasMouth" | "hasLanguage" | "falling" | "carriedBy" | "inInventory" | "againstRole" | "coveredObject" | "proficientWith" | "dead" | "magical" | "summonedOne" | "outOfSight";
const about = (state: State) => (who: Role): Cond => ({ if: state, who });
/** Дееспособен. */ export const able = about("able");
export const conscious = about("conscious"), surprised = about("surprised"), mounted = about("mounted"), airborne = about("airborne"), underwater = about("underwater"), inWater = about("inWater");
/** Ни один враг не видит его ясно: можно прятаться (PHB 177). */ export const outOfSight = about("outOfSight");
/** Ещё не ходил в этом бою. */ export const notActed = about("notActed");
/** Согласен. */ export const willing = about("willing");
export const concentrating = (who: Role, is?: SpellFilter): Cond => ({ if: "concentrating", who, ...(is ? { is } : {}) });
export const dead = about("dead"), spellTarget = about("spellTarget"), heldBy = about("heldBy"), suppressed = about("suppressed");
export const tempHpFrom = (what: Effect | "this", who: Role = me): Cond => ({ if: "tempHpFrom", what, who });
export const terrainCause = (is: Ground, more: { magic?: boolean; impedes?: true } = {}): Cond => ({ if: "terrainCause", is, ...more });
export const sameGround = (is: Ground, who: Role, whom: Role): Cond => ({ if: "sameGround", is, who, with: whom });
export const summonedBy = (who: Role, whom: Role = me): Cond => ({ if: "summonedBy", who, with: whom });
export const coveredObject = about("coveredObject");
export const numberFrom = (n: Num, min: Num): Cond => ({ if: "numberFrom", n, min });
export const riding = (who: Role, mount: Role): Cond => ({ if: "riding", who, with: mount });
export const inInventory = about("inInventory");
export const carriedBy = about("carriedBy"), againstRole = about("againstRole");
export const roomFor = (who: Role, what: Effect | "this", capacity: Capacity): Cond => ({ if: "room", who, what, capacity });
export const armMadeOf = (material: "metal" | "wood"): Cond => ({ if: "armMaterial", material });
export const hasMouth = about("hasMouth"), hasLanguage = about("hasLanguage");
export const weightUpTo = (who: Role, n: Num): Cond => ({ if: "weightUpTo", who, n });
export const nearZone = (zone: Zone | "this", feet: Num, who: Role = victim, side?: "chosen"): Cond => ({ if: "nearZone", zone, feet, who, ...(side ? { side } : {}) });
export const falling = about("falling");
export const canSmell = about("canSmell");
export const isObject = about("isObject");
export const grapples = (who: Role, whom: Role): Cond => ({ if: "grapples", who, with: whom });
export const changedForm = about("changedForm"), encumbered = about("encumbered"), canSee = about("canSee"), proficientWith = about("proficientWith");
/** Получили один и тот же эффект от одного применения. */
export const linked = (who: Role, withWhom: Role): Cond => ({ if: "linked", who, with: withWhom });
export const samePlane = (who: Role, withWhom: Role = me): Cond => ({ if: "samePlane", who, with: withWhom });
export const hasSense = (who: Role, is: Sense, from?: "race"): Cond => ({ if: "sense", who, is, ...(from ? { from } : {}) });
export const reliesOn = (is: Extract<Cond, { if: "relies" }>["is"]): Cond => ({ if: "relies", is });
export const maintains = (what: Effect): Cond => ({ if: "maintains", what });
export const holdingOnly = (...what: Holdable[]): Cond => ({ if: "onlyHolds", what });
export const dealtUpTo = (n: Num): Cond => ({ if: "dealtUpTo", n });
export const spentThisTurn = (pool: Pool, how?: How): Cond => ({ if: "spentThisTurn", pool, ...(how ? { how } : {}) });
/** Призван или создан магией. */ export const summonedOne = about("summonedOne");
/** Немагический предмет — not(magical(target)). */ export const magical = about("magical");
export const turnOf = (who: Role): Cond => ({ if: "turnOf", who });
export const myTurn: Cond = turnOf(me);
export const firstRound: Cond = { if: "round", n: 1 };
/** На броске есть преимущество, есть помеха, нет помехи. */
export const withAdvantage: Cond = { if: "mode", is: "advantage" }, withDisadvantage: Cond = { if: "mode", is: "disadvantage" }, noDisadvantage: Cond = { if: "mode", is: "noDisadvantage" };
/** На к20 выпало от и до. */
export const natural = (fromFace: number, to = fromFace): Cond => ({ if: "natural", from: fromFace, to });
export const totalFrom = (min: Num): Cond => ({ if: "total", min });
export const critical: Cond = { if: "crit" };
/** Бросок уже оказался успешным или провальным. */
export const succeeded: Cond = { if: "success" }, failed: Cond = { if: "failure" };
/** Проверка или спасбросок именно этой характеристики, навыка или инструмента. */
export const checkOf = (...of: (Ability | Skill | Thing<"tool">)[]): Cond => ({ if: "test", is: "check", of });
export const saveOf = (...of: Ability[]): Cond => ({ if: "test", is: "save", of });
/** Спасбросок от этого состояния, эффекта или вида урона. */
export const saveAgainst = (...against: (Effect | DamageType | "possession" | "turning" | "illusion" | "disease")[]): Cond => ({ if: "test", is: "save", against });
export const deathSave: Cond = { if: "test", is: "save", death: true }, concentrationSave: Cond = { if: "test", is: "save", concentration: true }, magicSave: Cond = { if: "test", is: "save", magic: true };
export const proficientSave: Cond = { if: "test", is: "save", proficient: true };
export const proficientCheck: Cond = { if: "test", is: "check", proficient: true };
/** В этот ход уже совершил действие или применил умение. */
export const did = (what: Act | SkillRef, who: Role = me, when: "turn" | "lastTurn" | "rest" = "turn"): Cond => ({ if: "did", who, what, when });
export const tookDamage = (who: Role, more: { when?: "turn" | "sinceMyTurn"; types?: readonly DamageType[]; by?: Role } = {}): Cond => ({ if: "tookDamage", who, when: "turn", ...more });
/** Этот удар или проверка опирается на эту характеристику. */ export const usesAbility = (ability: Ability): Cond => ({ if: "uses", ability });
/** Атаковал кого-то из whom в этот ход или с прошлого своего хода. */ export const attacked = (who: Role, whom: Who, whenWas: "turn" | "sinceMyTurn" = "turn"): Cond => ({ if: "attacked", who, whom, when: whenWas });
/** Прошёл в этот ход не меньше или не больше стольких футов. */
export const movedAtLeast = (min: Num, who: Role = me, straight?: true, toward?: Role): Cond => ({ if: "moved", who, min, ...(straight ? { straight } : {}), ...(toward ? { toward } : {}) });
/** Прошёл столько внутри досягаемости of. */ export const movedInReach = (min: number, who: Role, ofWhom: Role = me): Cond => ({ if: "moved", who, min, inReachOf: ofWhom });
export const movedAtMost = (max: Num, who: Role = me): Cond => ({ if: "moved", who, max });
export const lit = (who: Role, ...is: ("bright" | "dim" | "dark" | "sun")[]): Cond => ({ if: "light", who, is });
export const ground = (is: Ground, who: Role = me): Cond => ({ if: "terrain", is, who });
export const levelFrom = (min: number, cls?: Class): Cond => ({ if: "level", min, ...(cls ? { cls } : {}) });
/** В выборе отмечен любой из этих вариантов. */
export const picked = (choice: Choice, ...option: Option[]): Cond => ({ if: "picked", choice, option });
/** У героя (или у того, кто who) есть другое умение. */ export const knows = (what: SkillRef | "this", who?: Role): Cond => ({ if: "knows", what, ...(who ? { who } : {}) });
/** Владеет оружием, которым бьёт. */ export const proficientArm: Cond = { if: "proficientArm" };
/** Отойти некуда: каждый шаг перекрыт или ведёт ближе. */ export const cornered = (who: Role): Cond => ({ if: "cornered", who });
export const poolIs = (of: Pool, is: "empty" | "left" | "notFull"): Cond => ({ if: "pool", of, is });
/** Рядом с to не дальше feet стоит кто-то из who (не считая его самого). able — дееспособный. */
export const beside = (feet: Num | "weapon" | "any", to: Role, who: Who, more: { min?: number; able?: true; except?: readonly Role[]; which?: readonly Cond[] } = {}): Cond => ({ if: "beside", feet, to, who, ...more });
export const nobody = (feet: number, to: Role, who: Who, except?: readonly Role[]): Cond => ({ if: "nobody", feet, to, who, ...(except ? { except } : {}) });
export const same = (a: Role, b: Role): Cond => ({ if: "same", a, b });
export const isSide = (who: Role, is: Who): Cond => ({ if: "side", who, is });
/** Понимает хотя бы один язык говорящего. */ export const understands = (who: Role): Cond => ({ if: "understands", who });
/** Первый раз за ход, раунд, всё время эффекта или одно заклинание. */ export const firstTime = (per: "turn" | "round" | "effect" | "cast"): Cond => ({ if: "firstTime", per });
export const covered = (who: Role, fromWhom: Role, is: "half" | "total"): Cond => ({ if: "covered", who, from: fromWhom, is });
/** У эффекта накоплено не меньше стольких ступеней или костей. */ export const stacksFrom = (min: number, ofWhat: Effect | "this" = "this"): Cond => ({ if: "stacks", of: ofWhat, min });
export const not = (of: Cond): Cond => ({ if: "not", of });
export const any = (...of: Cond[]): Cond => ({ if: "any", of });
export const both = (...of: Cond[]): Cond => ({ if: "all", of });
/** Чего стол знать не может: решает человек, на кнопке это написано. Последнее средство, каждое такое место на счету. */
export const say = (text: string): Cond => ({ if: "say", text });
export const singleTarget: Cond = { if: "singleTarget" };
export const hasBonus = (who?: Role): Cond => ({ if: "hasBonus", ...(who ? { who } : {}) });
export const senseReaches = (who: Role, to: Role, is: Sense): Cond => ({ if: "senseReaches", who, to, is });
export const fallUpTo = (n: Num, who: Role = victim): Cond => ({ if: "fallUpTo", who, n });
export const jumpedAtLeast = (n: Num, who: Role = me): Cond => ({ if: "jumpedAtLeast", n, who });
export const noFreeSpace = (n: Num, who: Role = me): Cond => ({ if: "noFreeSpace", n, who });
export const approaching = about("approaching"), inorganic = about("inorganic");
/** Не ближе указанного расстояния, включая равенство. */
export const atDistance = (feet: Num, who: Role, of: Role = me): Cond => ({ if: "atDistance", feet, who, of });
export const buried = about("buried");
export const fullTerm: Cond = { if: "fullTerm" };
export const metamagicUsed: Cond = { if: "metamagicUsed" }, duringRest: Cond = { if: "duringRest" }, magicEffect: Cond = { if: "magicEffect" };
export const canChangeForm = (who: Role): Cond => ({ if: "canChangeForm", who });
export const heldInHandBy = (who: Role): Cond => ({ if: "heldInHandBy", who });
export const occupied = (who: Role): Cond => ({ if: "occupied", who });
export const isVehicle = (who: Role): Cond => ({ if: "isVehicle", who });
export const madeBy = (who: Role, by: Role): Cond => ({ if: "madeBy", who, by });
export const lost = (item: Item): Cond => ({ if: "lost", item });
export const penetrates = (who: Role, barrier: Extract<Cond, { if: "penetrates" }>["barrier"]): Cond => ({ if: "penetrates", who, barrier });
export const nearItem = (item: Item, feet: Num): Cond => ({ if: "nearItem", item, feet });
export const breathesIn = (medium: "air" | "water", who: Role): Cond => ({ if: "breathesIn", medium, who });
export const awareOf = (who: Role, of: Role): Cond => ({ if: "awareOf", who, of });
export const flammable = (who: Role): Cond => ({ if: "flammable", who });
export const attunedBy = (who: Role): Cond => ({ if: "attunedBy", who });
export const wornBy = (who: Role): Cond => ({ if: "wornBy", who });
export const visitedThisTurn = (who: Role): Cond => ({ if: "visitedThisTurn", who });
export const usingFocus = (what: Thing<"tool"> | Item | "this"): Cond => ({ if: "usingFocus", what });
export const skillTraining = (who: Role, what: Choice | Skill, how: "proficient" | "expert"): Cond => ({ if: "skillTraining", who, what, how });
export const nearGround = (who: Role, is: Ground, feet: Num, of?: Zone | "this"): Cond => ({ if: "nearGround", who, is, feet, ...(of ? { of } : {}) });
export const againstWind = (who: Role): Cond => ({ if: "againstWind", who });
export const fits = (who: Role, size: Size): Cond => ({ if: "fits", who, size });
export const isArmor = (who: Role): Cond => ({ if: "isArmor", who });
export const rockLike: Cond = { if: "rockLike" };
export const anchored = (who: Role): Cond => ({ if: "anchored", who });
export const hasLegs = (who: Role): Cond => ({ if: "hasLegs", who });
export const remainingMovement = (who: Role, feet: Num): Cond => ({ if: "remainingMovement", who, feet });
export const sameSpecies = (who: Role, other: Role): Cond => ({ if: "sameSpecies", who, other });
export const mundaneAmmo: Cond = { if: "mundaneAmmo" }, atNight: Cond = { if: "atNight" };
export const isShield = (who: Role): Cond => ({ if: "isShield", who });
export const isWeapon = (who: Role): Cond => ({ if: "isWeapon", who });
export const isEvil = (who: Role): Cond => ({ if: "isEvil", who });
export const violentlyKilled = (who: Role): Cond => ({ if: "violentlyKilled", who });
export const isTree = (who: Role): Cond => ({ if: "isTree", who });
export const intact = (who: Role): Cond => ({ if: "intact", who });
export const isFlesh = (who: Role): Cond => ({ if: "isFlesh", who });
export const insideGround = (who: Role, ...of: Ground[]): Cond => ({ if: "insideGround", who, of });
export const knowsBefore = (what: SkillRef, who: Role = me): Cond => ({ if: "knows", what, who, before: true });
export const isGood = (who: Role): Cond => ({ if: "isGood", who });
export const droppedBy = (type: DamageType): Cond => ({ if: "droppedBy", type });
export const carriesAt = (who: Role, by: Role): Cond => ({ if: "carriesAt", who, by });
export const madeOfForce = (who: Role): Cond => ({ if: "madeOfForce", who });
export const madeDuring = (what: Effect | "this"): Cond => ({ if: "madeDuring", what });
