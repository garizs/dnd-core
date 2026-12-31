import type { Num } from "./numbers.js";
import { type Ability, type Armor, type Blow, type Class, type Creature, type CreatureType, type DamageType, type Item, type Kind, type Prop, type Role, type School, type Size, type Skill, type Thing, type Weapon, type Who } from "./things.js";
import type { Effect, Mod, Zone } from "./effect.js";
import type { Act, SkillRef } from "./acts.js";
import type { How, Lasts, Pool } from "./time.js";
import type { Choice, Option } from "./part.js";
export interface SpellFilter {
    classList?: true;
    selfAllowed?: true;
    inBook?: true;
    maxTargets?: Num;
    minRange?: Num;
    minMinutes?: Num;
    minLevel?: Num;
    maxLevel?: Num;
    school?: School | readonly School[];
    cls?: Class | Choice;
    damage?: readonly DamageType[] | "any";
    heals?: true;
    harmful?: true;
    same?: true;
    shape?: import("./part.js").Shape["s"];
    rangedAttack?: true;
    one?: readonly SkillRef[];
    /** Потратил ячейку. */ slot?: true; /** Цель одна. */
    single?: true; /** Требует спасброска. */
    save?: true; /** Произносится вслух: слова не убраны. */
    aloud?: true; /** Требует броска атаки. */
    attack?: true; /** Воздействует на область. */
    area?: true;
    concentration?: true;
    cantrip?: true;
    ritual?: true; /** Обычное время накладывания — одно действие. */
    time?: "action" | "bonus" | "reaction";
    range?: "touch" | "self" | "distance"; /** Из списка своего подкласса. */
    own?: true; /** То, что вложено раньше шагом bendSpell({ store: true }). */
    stored?: true;
    held?: true; /** Именно то, что выбрано при взятии умения. */
    picked?: Choice;
}
export type Holdable = Weapon | Item | Armor | Prop | Blow | Thing<"tool"> | Choice;
type Sense = Extract<Mod, {
    m: "sense";
}>["is"];
type Capacity = Partial<Record<keyof typeof import("./things.js").sizes, number>>;
export type Cond = {
    if: "madeDuring";
    what: Effect | "this";
} | {
    if: "carriesAt";
    who: Role;
    by: Role;
} | {
    if: "madeOfForce";
    who: Role;
} | {
    if: "droppedBy";
    type: DamageType;
} | {
    if: "insideGround";
    who: Role;
    of: readonly Ground[];
} | {
    if: "isFlesh";
    who: Role;
} | {
    if: "mundaneAmmo" | "atNight";
} | {
    if: "isShield" | "isWeapon" | "isGood" | "isEvil" | "violentlyKilled" | "isTree" | "intact";
    who: Role;
} | {
    if: "remainingMovement";
    who: Role;
    feet: Num;
} | {
    if: "sameSpecies";
    who: Role;
    other: Role;
} | {
    if: "anchored" | "hasLegs";
    who: Role;
} | {
    if: "isArmor";
    who: Role;
} | {
    if: "rockLike";
} | {
    if: "fits";
    who: Role;
    size: Size;
} | {
    if: "skillTraining";
    who: Role;
    what: Choice | Skill;
    how: "proficient" | "expert";
} | {
    if: "nearGround";
    who: Role;
    is: Ground;
    feet: Num;
    of?: Zone | "this";
} | {
    if: "againstWind";
    who: Role;
} | {
    if: "awareOf";
    who: Role;
    of: Role;
} | {
    if: "flammable" | "attunedBy" | "wornBy" | "visitedThisTurn";
    who: Role;
} | {
    if: "usingFocus";
    what: Thing<"tool"> | Item | "this";
} | {
    if: "breathesIn";
    medium: "air" | "water";
    who: Role;
} | {
    if: "nearItem";
    item: Item;
    feet: Num;
} | {
    if: "metamagicUsed" | "duringRest" | "magicEffect";
} | {
    if: "canChangeForm" | "heldInHandBy" | "occupied" | "isVehicle";
    who: Role;
} | {
    if: "madeBy";
    who: Role;
    by: Role;
} | {
    if: "lost";
    item: Item;
} | {
    if: "penetrates";
    who: Role;
    barrier: {
        stone: Num;
        metal: Num;
        lead: true;
    };
} | {
    if: "hasBonus";
    who?: Role;
} | {
    if: "senseReaches";
    who: Role;
    to: Role;
    is: Sense;
} | {
    if: "nearZone";
    zone: Zone | "this";
    feet: Num;
    who: Role;
    side?: "chosen";
} | {
    if: "armMaterial";
    material: "metal" | "wood";
} | {
    if: "room";
    who: Role;
    what: Effect | "this";
    capacity: Capacity;
} | {
    if: "numberFrom";
    n: Num;
    min: Num;
} | {
    if: "tempHpFrom";
    what: Effect | "this";
    who: Role;
} | {
    if: "terrainCause";
    is: Ground;
    magic?: boolean;
    impedes?: true;
} | {
    if: "sameGround";
    is: Ground;
    who: Role;
    with: Role;
} | {
    if: "sense";
    who: Role;
    is: Sense;
    from?: "race";
} | {
    if: "relies";
    is: "sight" | "hearing" | "smell";
} | {
    if: "maintains";
    what: Effect;
} | {
    if: "onlyHolds";
    what: readonly Holdable[];
} | {
    if: "linked" | "samePlane" | "grapples" | "summonedBy" | "riding";
    who: Role;
    with: Role;
} | {
    if: "dealtUpTo";
    n: Num;
} | {
    if: "spentThisTurn";
    pool: Pool;
    how?: How;
} | {
    if: "concentrating";
    who: Role;
    is?: SpellFilter;
} | {
    if: "active";
    what: Effect;
    who: Role; /** Повешен именно мной. */
    mine?: true;
} | {
    if: "inside";
    zone: Zone | "this";
    who: Role;
    whole?: true;
} | {
    if: "placed";
    zone: Zone | "this";
} | {
    if: "under";
    what: SkillRef;
    who: Role;
    mine?: true;
} | {
    if: "type";
    who: Role;
    of: readonly CreatureType[] | Choice;
} | {
    if: "size";
    who: Role;
    max?: Size;
    min?: Size;
} | {
    if: "sizeVs";
    who: Role;
    than: Role; /** На сколько категорий больше можно. */
    over: number;
} | {
    if: "hp";
    who: Role;
    at: "zero" | "dying" | "positive" | "full" | "hurt" | "belowHalf" | "atMostHalf";
} | {
    if: "noFreeSpace" | "jumpedAtLeast" | "fallUpTo" | "weightUpTo" | "hpUpTo" | "crUpTo" | "levelUpTo" | "maxHpUpTo";
    who: Role;
    n: Num;
} | {
    if: "hpFrom" | "crFrom" | "speedFrom" | "everyFeet";
    who: Role;
    n: Num;
} | {
    if: "score";
    who: Role;
    ability: Ability;
    min?: number;
    max?: number;
} | {
    if: "speedZero";
    who: Role;
} | {
    if: "wears";
    who: Role;
    what: readonly (Armor | Item)[];
} | {
    if: "holds";
    who: Role;
    as?: Blow;
    proficient?: true;
    what: readonly Holdable[];
} | {
    if: "carries";
    who: Role;
    what: readonly Holdable[];
} | {
    if: "attuned";
    what: Item;
} | {
    if: "hands";
    free: number;
} | {
    if: "soleWeapon";
} | {
    if: "blow";
    is: readonly Blow[];
} | {
    if: "arm";
    has: readonly (Prop | Weapon | Choice)[];
} | {
    if: "distance";
    long?: true;
    short?: true;
} | {
    if: "knowsSlot";
    level: number;
} | {
    if: "spell";
    is: SpellFilter;
} | {
    if: "damage";
    is: readonly (DamageType | Choice)[];
} | {
    if: "from";
    what: readonly (SkillRef | Effect | Zone | Act | "this" | "used")[];
} | {
    if: "within";
    feet: Num;
    who: Role;
    of: Role;
} | {
    if: "atDistance" | "beyond";
    feet: Num;
    who: Role;
    of: Role;
} | {
    if: "sees";
    who: Role;
    what: Role | Zone | "this";
    ignoreThis?: true;
} | {
    if: "hears" | "touches";
    who: Role;
    what: Role;
} | {
    if: "hidden";
    who: Role;
    from: Role;
} | {
    if: State;
    who: Role;
} | {
    if: "turnOf";
    who: Role;
} | {
    if: "round";
    n: number;
} | {
    if: "mode";
    is: "advantage" | "disadvantage" | "noDisadvantage";
} | {
    if: "natural";
    from: number;
    to: number;
} | {
    if: "total";
    min?: Num;
    max?: Num;
} | {
    if: "crit";
} | {
    if: "success" | "failure";
} | {
    if: "test";
    is: "check" | "save";
    of?: readonly (Ability | Skill | Thing<"tool">)[];
    proficient?: true;
    against?: readonly (Effect | DamageType | "possession" | "turning" | "illusion" | "disease")[];
    death?: true;
    concentration?: true;
    magic?: true;
} | {
    if: "did";
    who: Role;
    what: Act | SkillRef;
    when: "turn" | "lastTurn" | "rest";
} | {
    if: "tookDamage";
    who: Role;
    when: "turn" | "sinceMyTurn";
    types?: readonly DamageType[];
    by?: Role;
} | {
    if: "moved";
    who: Role;
    min?: Num;
    max?: Num;
    straight?: true;
    toward?: Role; /** Именно внутри досягаемости этого существа. */
    inReachOf?: Role;
} | {
    if: "light";
    who: Role;
    is: readonly ("bright" | "dim" | "dark" | "sun")[];
} | {
    if: "terrain";
    is: Ground;
    who: Role;
} | {
    if: "level";
    min: number;
    cls?: Class;
} | {
    if: "picked";
    choice: Choice;
    option: readonly Option[];
} | {
    if: "knows";
    what: SkillRef | "this";
    who?: Role;
    before?: true;
} | {
    if: "pool";
    of: Pool;
    is: "empty" | "left" | "notFull";
} | {
    if: "beside";
    feet: Num | "weapon" | "any";
    to: Role;
    who: Who;
    min?: number;
    able?: true; /** Кроме этих ролей. */
    except?: readonly Role[]; /** Каких считать: здесь target — сосед. */
    which?: readonly Cond[];
} | {
    if: "nobody";
    feet: number;
    to: Role;
    who: Who;
    except?: readonly Role[];
} | {
    if: "same";
    a: Role;
    b: Role;
} | {
    if: "side";
    who: Role;
    is: Who;
} | {
    if: "understands";
    who: Role;
} | {
    if: "firstTime";
    per: "turn" | "round" | "effect" | "cast";
} | {
    if: "covered";
    who: Role;
    from: Role;
    is: "half" | "total";
} | {
    if: "not";
    of: Cond;
} | {
    if: "any";
    of: readonly Cond[];
} | {
    if: "all";
    of: readonly Cond[];
} | {
    if: "seesCause" | "hasReaction" | "canSpeak" | "breathes" | "bodiless";
    who: Role;
} | {
    if: "immuneTo";
    who: Role;
    what: Effect | DamageType | "divination" | "magicSleep" | "readMind";
} | {
    if: "running";
    what: SkillRef;
} | {
    if: "exists";
    what: Thing;
} | {
    if: "withThis";
} | {
    if: "crosses";
    zone: Zone | "this";
} | {
    if: "diedWithin";
    who: Role;
    time: Lasts;
} | {
    if: "plane";
    who: Role;
    is: "ethereal" | "demiplane" | "native" | "material" | "shadowfell" | "feywild";
} | {
    if: "uses";
    ability: Ability;
} | {
    if: "causedBy";
    who: Who;
} | {
    if: "kind";
    who: Role;
    of: readonly Kind[];
} | {
    if: "movedBy";
    way: "own" | "force" | "teleport";
} | {
    if: "isOne";
    who: Role;
    of: readonly Creature[];
} | {
    if: "magicDamage";
} | {
    if: "singleTarget";
} | {
    if: "fullTerm";
} | {
    if: "magicHealing";
} | {
    if: "wasSurprised";
    who: Role;
} | {
    if: "proficientArm";
} | {
    if: "cornered";
    who: Role;
} | {
    if: "inReach";
    who: Role;
    of: Role;
} | {
    if: "inRange";
    who: Role;
} | {
    if: "worn";
    who: Role;
} | {
    if: "castBefore";
    is: SpellFilter;
    when: "turn" | "lastTurn";
} | {
    if: "attacked";
    who: Role;
    whom: Who;
    when: "turn" | "sinceMyTurn";
} | {
    if: "stacks";
    of: Effect | "this";
    min: number;
} | {
    if: "say";
    text: string;
};
export type Ground = "corridor" | "stairs" | "door" | "room" | "mud" | "wood" | "plaster" | "ceiling" | "horizontal" | "wind" | "rain" | "difficult" | "water" | "forest" | "stone" | "earth" | "ice" | "plants" | "outdoors" | "underground" | "natural" | "storm" | "ground" | "sand" | "runningWater" | "snow" | "web" | "tree" | "object" | "hallowed" | "desecrated" | "restingPlace" | "dwelling";
/** На существе висит эффект или состояние: active(rage), active(conditions.prone, target). */
export declare const active: (what: Effect, who?: Role) => Cond;
/** То же, но повесил именно я. */
export declare const mine: (what: Effect, who?: Role) => Cond;
/** На нём что-то, повешенное этим умением или заклинанием. */ export declare const under: (what: SkillRef, who?: Role, byMe?: true) => Cond;
/** Стоит внутри места. "this" — самого этого места. */
export declare const inside: (zone: Zone | "this", who?: Role, whole?: true) => Cond;
/** Моё место на поле сейчас стоит. */
export declare const placed: (zone: Zone | "this") => Cond;
export declare const isType: (who: Role, ...of: CreatureType[]) => Cond;
/** Тип — тот, что выбран: isTypeOf(target, wardedType). */ export declare const isTypeOf: (who: Role, of: Choice) => Cond;
/** Род: isKind(target, kinds.demon). */ export declare const isKind: (who: Role, ...of: Kind[]) => Cond;
/** Именно это существо из книги. */ export declare const isOne: (who: Role, ...of: Creature[]) => Cond;
/** Каким способом сдвинулся: сам, силой или телепортом. */ export declare const movedBy: (way: "own" | "force" | "teleport") => Cond;
/** Урон магический, чем бы его ни нанесли. */ export declare const magicDamage: Cond;
/** Лечение магическое: заклинание, зелье, предмет. */ export declare const magicHealing: Cond;
/** Был застигнут врасплох в этом бою, даже если его ход уже прошёл. */ export declare const wasSurprised: (who: Role) => Cond;
export declare const sizeUpTo: (who: Role, max: Size) => Cond;
export declare const sizeFrom: (who: Role, min: Size) => Cond;
/** Крупнее меня не больше чем на over категорий. */
export declare const sizeVs: (who: Role, over: number, than?: Role) => Cond;
export declare const hpIs: (who: Role, at: Extract<Cond, {
    if: "hp";
}>["at"]) => Cond;
export declare const hpUpTo: (who: Role, n: Num) => Cond;
export declare const maxHpUpTo: (who: Role, n: Num) => Cond;
export declare const speedFrom: (who: Role, n: Num) => Cond;
export declare const everyFeet: (n: Num, who?: Role) => Cond;
export declare const hpFrom: (who: Role, n: Num) => Cond;
/** Показатель опасности. */
export declare const crUpTo: (who: Role, n: Num) => Cond;
export declare const scoreUpTo: (who: Role, ability: Ability, max: number) => Cond;
export declare const scoreFrom: (who: Role, ability: Ability, min: number) => Cond;
export declare const speedZero: (who: Role) => Cond;
/** Носит любой из этих доспехов: wearing(armors.spiked), wearing(armorKinds.heavy). */
export declare const wearing: (...what: (Armor | Item)[]) => Cond;
export declare const wears: (who: Role, ...what: (Armor | Item)[]) => Cond;
/** Держит в руках любое из этого: оружие, вещь, щит, оружие с таким свойством. */
export declare const holdingProficient: (...what: Holdable[]) => Cond;
export declare const holdsAs: (who: Role, as: Blow, ...what: Holdable[]) => Cond;
export declare const holding: (...what: Holdable[]) => Cond;
export declare const holds: (who: Role, ...what: Holdable[]) => Cond;
/** Вещь при себе: надета, в руке или в сумке. */ export declare const carries: (...what: Holdable[]) => Cond;
/** Предмет надет или в чьих-то руках. */ export declare const worn: (who: Role) => Cond;
/** Бросок, эффект или урон вызван этим существом. */ export declare const causedBy: (who: Who) => Cond;
/** who в досягаемости of с учётом его оружия и прибавок. */ export declare const inReach: (who: Role, ofWhom?: Role) => Cond;
/** Не дальше дальности оружия этого удара. */ export declare const inRange: (who: Role) => Cond;
/** Уже накладывал такое заклинание в этот ход. */ export declare const castBefore: (is: SpellFilter, whenWas?: "turn" | "lastTurn") => Cond;
/** Видит то, от чего спасается: ловушку, заклинание. */ export declare const seesCause: (who?: Role) => Cond;
/** Реакция ещё не потрачена. */ export declare const hasReaction: (who: Role) => Cond;
/** Может говорить: не нем и не в тишине. */ export declare const canSpeak: (who?: Role) => Cond;
export declare const breathes: (who: Role) => Cond, bodiless: (who: Role) => Cond;
/** Невосприимчив к состоянию или виду урона. */ export declare const isImmune: (who: Role, what: Effect | DamageType | "divination" | "magicSleep" | "readMind") => Cond;
/** Это моё заклинание или умение сейчас действует. */ export declare const running: (what: SkillRef) => Cond;
/** Призванное или созданное мной сейчас есть на поле. */ export declare const exists: (what: Thing) => Cond;
/** Удар сделан именно тем предметом, на котором висит этот эффект. */ export declare const withThis: Cond;
/** Путь снаряда, луча или идущего проходит через это место. */ export declare const crosses: (zone?: Zone | "this") => Cond;
/** Умер не раньше этого срока: diedWithin(target, minutes(1)). */ export declare const diedWithin: (who: Role, time: Lasts) => Cond;
export declare const onPlane: (who: Role, is: "ethereal" | "demiplane" | "native" | "material" | "shadowfell" | "feywild") => Cond;
export declare const attuned: (what: Item) => Cond;
export declare const freeHands: (free: number) => Cond;
/** Оружие в одной руке и никакого другого. */
export declare const soleWeapon: Cond;
/** Этот удар — такой, все признаки сразу: blowIs(blows.melee, blows.weapon). */
export declare const blowIs: (...is: Blow[]) => Cond;
/** Оружие этого удара — любое из названных или с любым из названных свойств. */
export declare const armHas: (...has: (Prop | Weapon | Choice)[]) => Cond;
export declare const longRange: Cond;
export declare const spellIs: (is: SpellFilter) => Cond;
/** Урон любого из этих видов. */
export declare const damageIs: (...is: (DamageType | Choice)[]) => Cond;
/** Удар, урон, спасбросок или эффект вызван именно этим. "this" — этим же умением или эффектом, "used" — тем заклинанием или умением, на которое откликнулась эта часть. */
export declare const from: (...what: (SkillRef | Effect | Zone | Act | "this" | "used")[]) => Cond;
/** who не дальше feet от of. */
export declare const within: (feet: Num, who: Role, of?: Role) => Cond;
export declare const beyond: (feet: Num, who: Role, of?: Role) => Cond;
export declare const sees: (who: Role, what: Role | Zone | "this", more?: {
    ignoreThis?: true;
}) => Cond;
export declare const hears: (who: Role, what: Role) => Cond;
export declare const touches: (who: Role, what: Role) => Cond;
export declare const hidden: (who: Role, fromWhom: Role) => Cond;
type State = "able" | "conscious" | "surprised" | "notActed" | "mounted" | "airborne" | "underwater" | "inWater" | "willing" | "spellTarget" | "heldBy" | "suppressed" | "changedForm" | "encumbered" | "buried" | "approaching" | "inorganic" | "canSee" | "isObject" | "canSmell" | "hasMouth" | "hasLanguage" | "falling" | "carriedBy" | "inInventory" | "againstRole" | "coveredObject" | "proficientWith" | "dead" | "magical" | "summonedOne" | "outOfSight";
/** Дееспособен. */ export declare const able: (who: Role) => Cond;
export declare const conscious: (who: Role) => Cond, surprised: (who: Role) => Cond, mounted: (who: Role) => Cond, airborne: (who: Role) => Cond, underwater: (who: Role) => Cond, inWater: (who: Role) => Cond;
/** Ни один враг не видит его ясно: можно прятаться (PHB 177). */ export declare const outOfSight: (who: Role) => Cond;
/** Ещё не ходил в этом бою. */ export declare const notActed: (who: Role) => Cond;
/** Согласен. */ export declare const willing: (who: Role) => Cond;
export declare const concentrating: (who: Role, is?: SpellFilter) => Cond;
export declare const dead: (who: Role) => Cond, spellTarget: (who: Role) => Cond, heldBy: (who: Role) => Cond, suppressed: (who: Role) => Cond;
export declare const tempHpFrom: (what: Effect | "this", who?: Role) => Cond;
export declare const terrainCause: (is: Ground, more?: {
    magic?: boolean;
    impedes?: true;
}) => Cond;
export declare const sameGround: (is: Ground, who: Role, whom: Role) => Cond;
export declare const summonedBy: (who: Role, whom?: Role) => Cond;
export declare const coveredObject: (who: Role) => Cond;
export declare const numberFrom: (n: Num, min: Num) => Cond;
export declare const riding: (who: Role, mount: Role) => Cond;
export declare const inInventory: (who: Role) => Cond;
export declare const carriedBy: (who: Role) => Cond, againstRole: (who: Role) => Cond;
export declare const roomFor: (who: Role, what: Effect | "this", capacity: Capacity) => Cond;
export declare const armMadeOf: (material: "metal" | "wood") => Cond;
export declare const hasMouth: (who: Role) => Cond, hasLanguage: (who: Role) => Cond;
export declare const weightUpTo: (who: Role, n: Num) => Cond;
export declare const nearZone: (zone: Zone | "this", feet: Num, who?: Role, side?: "chosen") => Cond;
export declare const falling: (who: Role) => Cond;
export declare const canSmell: (who: Role) => Cond;
export declare const isObject: (who: Role) => Cond;
export declare const grapples: (who: Role, whom: Role) => Cond;
export declare const changedForm: (who: Role) => Cond, encumbered: (who: Role) => Cond, canSee: (who: Role) => Cond, proficientWith: (who: Role) => Cond;
/** Получили один и тот же эффект от одного применения. */
export declare const linked: (who: Role, withWhom: Role) => Cond;
export declare const samePlane: (who: Role, withWhom?: Role) => Cond;
export declare const hasSense: (who: Role, is: Sense, from?: "race") => Cond;
export declare const reliesOn: (is: Extract<Cond, {
    if: "relies";
}>["is"]) => Cond;
export declare const maintains: (what: Effect) => Cond;
export declare const holdingOnly: (...what: Holdable[]) => Cond;
export declare const dealtUpTo: (n: Num) => Cond;
export declare const spentThisTurn: (pool: Pool, how?: How) => Cond;
/** Призван или создан магией. */ export declare const summonedOne: (who: Role) => Cond;
/** Немагический предмет — not(magical(target)). */ export declare const magical: (who: Role) => Cond;
export declare const turnOf: (who: Role) => Cond;
export declare const myTurn: Cond;
export declare const firstRound: Cond;
/** На броске есть преимущество, есть помеха, нет помехи. */
export declare const withAdvantage: Cond, withDisadvantage: Cond, noDisadvantage: Cond;
/** На к20 выпало от и до. */
export declare const natural: (fromFace: number, to?: number) => Cond;
export declare const totalFrom: (min: Num) => Cond;
export declare const critical: Cond;
/** Бросок уже оказался успешным или провальным. */
export declare const succeeded: Cond, failed: Cond;
/** Проверка или спасбросок именно этой характеристики, навыка или инструмента. */
export declare const checkOf: (...of: (Ability | Skill | Thing<"tool">)[]) => Cond;
export declare const saveOf: (...of: Ability[]) => Cond;
/** Спасбросок от этого состояния, эффекта или вида урона. */
export declare const saveAgainst: (...against: (Effect | DamageType | "possession" | "turning" | "illusion" | "disease")[]) => Cond;
export declare const deathSave: Cond, concentrationSave: Cond, magicSave: Cond;
export declare const proficientSave: Cond;
export declare const proficientCheck: Cond;
/** В этот ход уже совершил действие или применил умение. */
export declare const did: (what: Act | SkillRef, who?: Role, when?: "turn" | "lastTurn" | "rest") => Cond;
export declare const tookDamage: (who: Role, more?: {
    when?: "turn" | "sinceMyTurn";
    types?: readonly DamageType[];
    by?: Role;
}) => Cond;
/** Этот удар или проверка опирается на эту характеристику. */ export declare const usesAbility: (ability: Ability) => Cond;
/** Атаковал кого-то из whom в этот ход или с прошлого своего хода. */ export declare const attacked: (who: Role, whom: Who, whenWas?: "turn" | "sinceMyTurn") => Cond;
/** Прошёл в этот ход не меньше или не больше стольких футов. */
export declare const movedAtLeast: (min: Num, who?: Role, straight?: true, toward?: Role) => Cond;
/** Прошёл столько внутри досягаемости of. */ export declare const movedInReach: (min: number, who: Role, ofWhom?: Role) => Cond;
export declare const movedAtMost: (max: Num, who?: Role) => Cond;
export declare const lit: (who: Role, ...is: ("bright" | "dim" | "dark" | "sun")[]) => Cond;
export declare const ground: (is: Ground, who?: Role) => Cond;
export declare const levelFrom: (min: number, cls?: Class) => Cond;
/** В выборе отмечен любой из этих вариантов. */
export declare const picked: (choice: Choice, ...option: Option[]) => Cond;
/** У героя (или у того, кто who) есть другое умение. */ export declare const knows: (what: SkillRef | "this", who?: Role) => Cond;
/** Владеет оружием, которым бьёт. */ export declare const proficientArm: Cond;
/** Отойти некуда: каждый шаг перекрыт или ведёт ближе. */ export declare const cornered: (who: Role) => Cond;
export declare const poolIs: (of: Pool, is: "empty" | "left" | "notFull") => Cond;
/** Рядом с to не дальше feet стоит кто-то из who (не считая его самого). able — дееспособный. */
export declare const beside: (feet: Num | "weapon" | "any", to: Role, who: Who, more?: {
    min?: number;
    able?: true;
    except?: readonly Role[];
    which?: readonly Cond[];
}) => Cond;
export declare const nobody: (feet: number, to: Role, who: Who, except?: readonly Role[]) => Cond;
export declare const same: (a: Role, b: Role) => Cond;
export declare const isSide: (who: Role, is: Who) => Cond;
/** Понимает хотя бы один язык говорящего. */ export declare const understands: (who: Role) => Cond;
/** Первый раз за ход, раунд, всё время эффекта или одно заклинание. */ export declare const firstTime: (per: "turn" | "round" | "effect" | "cast") => Cond;
export declare const covered: (who: Role, fromWhom: Role, is: "half" | "total") => Cond;
/** У эффекта накоплено не меньше стольких ступеней или костей. */ export declare const stacksFrom: (min: number, ofWhat?: Effect | "this") => Cond;
export declare const not: (of: Cond) => Cond;
export declare const any: (...of: Cond[]) => Cond;
export declare const both: (...of: Cond[]) => Cond;
/** Чего стол знать не может: решает человек, на кнопке это написано. Последнее средство, каждое такое место на счету. */
export declare const say: (text: string) => Cond;
export declare const singleTarget: Cond;
export declare const hasBonus: (who?: Role) => Cond;
export declare const senseReaches: (who: Role, to: Role, is: Sense) => Cond;
export declare const fallUpTo: (n: Num, who?: Role) => Cond;
export declare const jumpedAtLeast: (n: Num, who?: Role) => Cond;
export declare const noFreeSpace: (n: Num, who?: Role) => Cond;
export declare const approaching: (who: Role) => Cond, inorganic: (who: Role) => Cond;
/** Не ближе указанного расстояния, включая равенство. */
export declare const atDistance: (feet: Num, who: Role, of?: Role) => Cond;
export declare const buried: (who: Role) => Cond;
export declare const fullTerm: Cond;
export declare const metamagicUsed: Cond, duringRest: Cond, magicEffect: Cond;
export declare const canChangeForm: (who: Role) => Cond;
export declare const heldInHandBy: (who: Role) => Cond;
export declare const occupied: (who: Role) => Cond;
export declare const isVehicle: (who: Role) => Cond;
export declare const madeBy: (who: Role, by: Role) => Cond;
export declare const lost: (item: Item) => Cond;
export declare const penetrates: (who: Role, barrier: Extract<Cond, {
    if: "penetrates";
}>["barrier"]) => Cond;
export declare const nearItem: (item: Item, feet: Num) => Cond;
export declare const breathesIn: (medium: "air" | "water", who: Role) => Cond;
export declare const awareOf: (who: Role, of: Role) => Cond;
export declare const flammable: (who: Role) => Cond;
export declare const attunedBy: (who: Role) => Cond;
export declare const wornBy: (who: Role) => Cond;
export declare const visitedThisTurn: (who: Role) => Cond;
export declare const usingFocus: (what: Thing<"tool"> | Item | "this") => Cond;
export declare const skillTraining: (who: Role, what: Choice | Skill, how: "proficient" | "expert") => Cond;
export declare const nearGround: (who: Role, is: Ground, feet: Num, of?: Zone | "this") => Cond;
export declare const againstWind: (who: Role) => Cond;
export declare const fits: (who: Role, size: Size) => Cond;
export declare const isArmor: (who: Role) => Cond;
export declare const rockLike: Cond;
export declare const anchored: (who: Role) => Cond;
export declare const hasLegs: (who: Role) => Cond;
export declare const remainingMovement: (who: Role, feet: Num) => Cond;
export declare const sameSpecies: (who: Role, other: Role) => Cond;
export declare const mundaneAmmo: Cond, atNight: Cond;
export declare const isShield: (who: Role) => Cond;
export declare const isWeapon: (who: Role) => Cond;
export declare const isEvil: (who: Role) => Cond;
export declare const violentlyKilled: (who: Role) => Cond;
export declare const isTree: (who: Role) => Cond;
export declare const intact: (who: Role) => Cond;
export declare const isFlesh: (who: Role) => Cond;
export declare const insideGround: (who: Role, ...of: Ground[]) => Cond;
export declare const knowsBefore: (what: SkillRef, who?: Role) => Cond;
export declare const isGood: (who: Role) => Cond;
export declare const droppedBy: (type: DamageType) => Cond;
export declare const carriesAt: (who: Role, by: Role) => Cond;
export declare const madeOfForce: (who: Role) => Cond;
export declare const madeDuring: (what: Effect | "this") => Cond;
export {};
