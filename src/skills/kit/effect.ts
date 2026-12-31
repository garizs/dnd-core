// Эффект: то, что висит на существе. Бафф, дебафф и состояние — одно и то же: влияния плюс части, которые работают, пока он висит.
import type { Num } from "./numbers.js";
import type { Ability, Armor, Blow, Class, CreatureType, DamageType, Prop, Role, School, Size, Skill, Thing, Weapon, Who } from "./things.js";
import type { Cond, SpellFilter } from "./needs.js";
import type { Event, Lasts, Pool } from "./time.js";
import type { Act, SkillRef } from "./acts.js";
import type { Check, Choice, Part, Shape, Step } from "./part.js";
import type { Named } from "./numbers.js";

export interface Effect extends Thing<"effect"> {
  /** Вышел весь срок, а не прервали: остаётся навсегда и уже не заклинание. */ readonly permanentAtEnd?: true; readonly noDispel?: true; readonly limit?: Pool; readonly attune?: true; readonly body?: Zone["body"]; readonly sort: "buff" | "debuff" | "state"; readonly mods: readonly Mod[]; readonly parts: readonly Part[];
  /** Сопутствующие состояния держатся до конца основного. Иммунитет
   * к одному из них не защищает от основного и остальных состояний. */
  readonly also?: readonly Effect[];
  /** Состояния, которые входят в это целиком. */ readonly with: readonly Effect[]; /** Кончается раньше срока от этих событий. */ readonly ends: readonly Event[];
  /** Кончается, как только перестало быть верным. */ readonly needs: readonly Cond[]; /** Один на наложившего: новый снимает прежний. Число — столько сразу. */ readonly single?: true | Num | "group"; /** Болезнь, проклятие: чем его можно снять. */ readonly minCureLevel?: number; readonly nature?: "surprise" | "disease" | "curse" | "poison" | "magic" | "possession";
  /** Сколько раз копится: истощение, кости. Без предела — Infinity. */ readonly stacks?: Num }
type Spec = { id: string; name: string } & Partial<Pick<Effect, "mods" | "parts" | "with" | "also" | "ends" | "needs" | "single" | "nature" | "minCureLevel" | "stacks" | "body" | "limit" | "attune" | "permanentAtEnd" | "noDispel">>;
const effect = (sort: Effect["sort"]) => ({ id, name, mods = [], parts = [], with: more = [], ends = [], needs = [], ...rest }: Spec): Effect =>
  ({ kind: "effect", sort, id, name, mods, parts, with: more, ends, needs, ...rest });
export const buff = effect("buff"), debuff = effect("debuff"), state = effect("state");

/** Место на поле: область, стена, аура-предмет. mods действуют на тех, кто внутри, parts срабатывают на их события. */
export interface Zone extends Thing<"zone"> { readonly needs?: readonly Cond[]; readonly shape: Shape; readonly mods: readonly Mod[]; readonly parts: readonly Part[]; readonly ends: readonly Event[];
  readonly maxTravel?: number; readonly enterOnly?: true; /** Из составного места магию снимают по одной части. */ readonly perEffect?: true;
  readonly cover?: Num; readonly blocksOutsideBelow?: Num;
  readonly portalTo?: Zone; readonly paired?: true; /** Стен внутри нет. */ readonly passage?: true;
  /** Не встаёт поверх такого же. */ readonly noOverlap?: true; readonly noDispel?: true; readonly invisible?: true;
  readonly shell?: true; /** Простояло весь срок: остаётся навсегда и уже не заклинание. */ readonly permanentAtEnd?: true;
  /** Скорость ветра внутри, миль в час. Газ и туман узнают о нём событием on.wind. */ readonly wind?: Num;
  /** Стена из участков такой ширины, у каждого свои хиты. */ readonly panel?: { width: Num };
  readonly onBreak?: Zone; readonly fit?: Role; /** Кто под этим эффектом, едет вместе с местом. */ readonly carries?: Effect;
  readonly madeOfForce?: true; readonly portable?: true; readonly side?: "chosen"; readonly current?: "chosen";
  /** Дальше от источника место исчезает. */ readonly maxRange?: Num;
  readonly followAt?: Num; readonly stepLimit?: Num;
  readonly fog?: true; /** Видит только он, кроме наложившего. */ readonly visibleOnlyTo?: Role;
  readonly ground?: import("./needs.js").Ground;
  /** Стена или предмет, который можно сломать. */ readonly body?: { ac: Num; hp: Num; str?: Num; dex?: Num; scores?: readonly [Num, Num, Num, Num, Num, Num]; size?: Size; immune?: readonly DamageType[]; weak?: readonly DamageType[]; per?: string };
  /** Непроходимо; не видно насквозь; не простреливается. */ readonly blocks?: readonly ("move" | "sight" | "shots" | "magic" | "sound" | "sensors" | "teleport" | "plane" | "ethereal" | "reach")[]; /** Кого всё-таки пропускает (target — проверяемый): всех через всё или отдельно по видам преграды. */ readonly lets?: readonly Cond[] | { readonly move?: readonly Cond[]; readonly sight?: readonly Cond[]; readonly shots?: readonly Cond[]; readonly magic?: readonly Cond[]; readonly sound?: readonly Cond[]; readonly sensors?: readonly Cond[]; readonly teleport?: readonly Cond[]; readonly plane?: readonly Cond[]; readonly ethereal?: readonly Cond[]; readonly reach?: readonly Cond[] }; /** С этой стороны видно насквозь. */ readonly seeThrough?: "inside" | "outside";
  /** Кого место не трогает: названы при наложении или по условию (target — проверяемый). */ readonly spare?: "chosen" | readonly Cond[]; /** Огибает углы. */ readonly corners?: true;
  /** Скрыто от всех, кроме хозяина, пока эта проверка не удалась. */ readonly hidden?: Check;
  /** Держится за существом или предметом. */ readonly follows?: Role; readonly single?: true | Num }
export const zone = ({ id, name, shape, mods = [], parts = [], ends = [], ...rest }: { id: string; name: string; shape: Shape } & Partial<Omit<Zone, "kind" | "id" | "name" | "shape">>): Zone =>
  ({ kind: "zone", id, name, shape, mods, parts, ends, ...rest });

// ── Влияния ──
/** Что меняют числа, преимущество и помеха. */
export type Stat = Thing<"stat"> & { readonly of?: Ability | Skill | Choice | Thing<"tool"> };
const st = (id: string, name: string, of?: Ability | Skill | Choice | Thing<"tool">): Stat => ({ kind: "stat", id, name, ...(of ? { of } : {}) });
export const stats = {
  hp: st("hp", "Хиты"), weight: st("weight", "Вес"), lockDc: st("lock-dc", "Вскрыть замок"), breakDc: st("break-dc", "Сломать"), ac: st("ac", "КД"), attack: st("attack", "броски атаки"), damage: st("damage", "урон"), saves: st("saves", "все спасброски"), checks: st("checks", "все проверки"),
  save: (of: Ability | Choice) => st("save", "спасбросок", of), check: (of: Ability | Skill | Choice | Thing<"tool">) => st("check", "проверка", of), passive: (of: Skill) => st("passive", "пассивный навык", of), score: (of: Ability) => st("score", "значение", of),
  initiative: st("initiative", "инициатива"), maxHp: st("max-hp", "максимум хитов"), concentration: st("concentration", "спасбросок концентрации"), death: st("death", "спасбросок от смерти"),
  reach: st("reach", "досягаемость"), size: st("size", "размер"), cover: st("cover", "укрытие"), spellDc: st("spell-dc", "сложность заклинаний"), spellAttack: st("spell-attack", "атака заклинаниями"),
  castRange: st("cast-range", "дистанция заклинаний"), healing: st("healing", "получаемое лечение"), prof: st("prof", "бонус мастерства"), carry: st("carry", "грузоподъёмность"), reactions: st("reactions", "реакций в раунд"),
  /** Атаки по носителю. */ incoming: st("incoming", "атаки по нему"),
} as const;
/** Что запрещено или к чему принуждён. */
export type Deed = "action" | "bonus" | "reaction" | "move" | "speak" | "cast" | "verbal" | "somatic" | "stand" | "teleport" | "heal" | "opportunity" | "attack" | "conceal" | "leave" | "enter" | "concentrate" | "invisible" | "approach" | "useItems" | "see" | "hear" | "senses" | "rest" | "crit" | "breathe" | "changeForm" | "eat" | "blindsight" | "open" | "dropItem" | "carry" | "tempHp" | "plane" | "traces" | "animate" | "revive";
export type Way = "walk" | "fly" | "swim" | "climb" | "burrow" | "hover";
export type Mod = { readonly if?: readonly Cond[] } & (
  | { m: "acrossPlanes"; a: "material" | "ethereal"; b: "material" | "ethereal" }
  | { m: "freezeOthers" }
  | { m: "commonLanguage"; with: "this" | Role }
  | { m: "proficientArmor"; what: readonly Armor[] }
  | { m: "retainStats"; of: Role; which: readonly Ability[] } | { m: "audible"; feet: Num }
  | { m: "num"; what: Stat; by: "add" | "set" | "min" | "max" | "times"; n: Num }
  | { m: "adv"; what: Stat; mode: "advantage" | "disadvantage" } | { m: "autoFail"; what: Stat } | { m: "autoSucceed"; what: Stat }
  | { m: "guard"; how: "resist" | "immune" | "weak"; to: readonly DamageType[] | Choice | "all" } | { m: "immune"; to: readonly Effect[] | "disease" | "magicSleep" | "crit" | "aging" | "surprise" | "moveByForce" | "readMind" | "disarm" | "undress" | "emotions" | "mindMagic" | "possession" | "extremeHeat" | "extremeCold" | "divination" | "suffocation" | "exhaustion" | "maxHpLoss" | "spell" | "sleep" }
  | { m: "soak"; n: Num } | { m: "evade"; ability: Ability | "any"; onlySuccess?: true } | { m: "keepsHp"; at: number } | { m: "share"; with: Role } | { m: "healMax" } | { m: "attacksHalf" }
  | { m: "speed"; way: Way | "all"; by: "add" | "set" | "times" | "min"; n: Num | "walk" } | { m: "ignore"; what: "difficult" | "magicDifficult" | "opportunity" | "water" | "restraint" | "cover" | "longRange" | "closeRanged" | "loading" | /** Входит в чужое место и может в нём остаться. */ "creatures" | /** Проходит чужое место, но не останавливается в нём. */ "passing" | "walls" | "fall" | "climbCost" | "standCost" | "resist" | "runUp" | "offhandLight" | "dimLight" | "hiddenAttacker" | "armorStealth" | "missReveals" | "web" | "climbCheck" | "sleepSenses" | "magicSlow" | "deathAtZero" | "unconsciousAtZero" | "squeezeAsTiny" | "halfCover" | "armorStrength" | "ammo" | "illusion" }
  | { m: "difficult" } | { m: "dash" } | { m: "costly"; times: number } | { m: "pause"; what: readonly (Effect | SkillRef | "disease" | "curse" | "poison" | "possession" | "training" | "this")[] } | { m: "has"; what: Effect } | { m: "jump"; by: "times" | "add" | "set"; n: Num; which?: "long" | "high" } | { m: "fall"; by: Num } | { m: "fallSpeed"; feet: Num } | { m: "crawl" } | { m: "ghost" } | { m: "waterWalk" } | { m: "ceiling" } | { m: "lifted"; feet: Num } | { m: "away"; to: "ethereal" | "demiplane" | "astral" | "elsewhere"; shape?: Shape } | { m: "focus"; cls: Class | Ability; item: import("./things.js").Item | Weapon | Choice | "this" }
  | { m: "sense"; is: "darkvision" | "blindsight" | "truesight" | "tremorsense" | "seeInvisible" | "ethereal" | "throughMagicDark" | "magic" | "iron" | "treasure" | "hallowed" | "desecrated" | "throughObjects" | "secretDoors"; feet: Num; add?: true } | { m: "light"; bright: Num; dim: Num; sun?: true } | { m: "dark"; magical?: true } | { m: "dimmer" } | { m: "obscured"; how: "light" | "heavy" }
  | { m: "breathing"; medium: "air" | "water" | "both" | "none" } | { m: "breath"; lasts: Lasts } | { m: "lightTimes"; n: Num }
  | { m: "sightUpTo"; feet: Num } | { m: "unseen"; /** Только от тех, чья пассивная Внимательность меньше. */ beats?: Num } | { m: "revealed" } | { m: "revealedForm" } | { m: "carried"; by: Role } | { m: "totalCover" } | { m: "climbOnly" } | { m: "located"; to: Role } | { m: "hideIn"; where: "dim" | "lightObscured" | "behindAlly" | "behindCreature" | "naturalCover" | "sight" } | { m: "silence" } | { m: "through"; who: Role } | { m: "telepathy"; who: Who; range: Num | "plane" } | { m: "hearingThrough"; item: import("./things.js").Item }
  | { m: "weapon"; which: readonly (Weapon | Prop | Blow | Choice)[] | "any"; as?: readonly Blow[]; die?: Num; type?: DamageType; ability?: Ability | "casting"; optionalAbility?: true; magical?: true; reach?: Num; critFrom?: number; attack?: Num; damage?: Num; props?: readonly Prop[]; range?: readonly [Num, Num]; proficient?: true; minDie?: number; reroll?: readonly number[]; critDice?: Num }
  | { m: "acBase"; n: Num; noShield?: true } | { m: "expert"; what: Stat } | { m: "proficient"; what: Stat }
  | { m: "attacks"; n: Num } | { m: "extraReaction"; for: Act | "any"; n?: Num }
  | { m: "control"; by: "gm" | "player" | "rule" | "random"; of?: Role; reactionBy?: Role; steps?: readonly Step[] }
  | { m: "ban"; what: readonly Deed[]; to?: Role } | { m: "only"; acts: readonly (Act | SkillRef)[]; n?: number } | { m: "must"; do: "attackSource" | "flee" | "approach" | "stay" | "obey" | "attackNearest" } | { m: "oneOf"; what: readonly ("action" | "bonus" | "move")[] }
  | { m: "tune"; what: SkillRef | Effect | Zone | Named | Act | Part | Choice; to: Tuning } | { m: "aura"; feet: Num; who: Who; mods: readonly Mod[]; includeMe?: true }
);
export interface Tuning {
  /** Расширяет состав эффекта или набор вариантов, исходная запись остаётся общей. */
  parts?: readonly Part[]; options?: readonly import("./part.js").Option[]; maxCr?: Num;
  set?: Num; add?: Num; times?: Num; /** Дальше, больше. */ range?: Num; size?: Num; count?: Num; lasts?: Lasts; how?: "action" | "bonus" | "free" | "reaction"; free?: true; /** Условие, которое больше не нужно. */ drop?: Cond | Mod | "advantage" | "concentration" | "components" | "sight" | "single"; adds?: readonly Step[]; damage?: DamageType; also?: readonly Mod[] }
const when = (conds: readonly Cond[]) => conds.length ? { if: conds } : {};

/** Свой способ посчитать КД: из доступных берётся лучший, щит и прибавки идут сверху. acBase(sum(10, mod(dex), mod(con)), not(wearing(armorKinds.any))) */
export const acBase = (n: Num, ...conds: Cond[]): Mod => ({ m: "acBase", n, ...when(conds) });
/** Бонус мастерства удваивается, а не складывается ещё раз. */
export const expert = (what: Stat, ...conds: Cond[]): Mod => ({ m: "expert", what, ...when(conds) });
/** Число: num(stats.ac, 2). Последними — условия. */
export const num = (what: Stat, n: Num, ...conds: Cond[]): Mod => ({ m: "num", what, by: "add", n, ...when(conds) });
export const setTo = (what: Stat, n: Num, ...conds: Cond[]): Mod => ({ m: "num", what, by: "set", n, ...when(conds) });
/** Не меньше стольких. Для броска — «1–9 на к20 считаются за 10»: floorDie. */
export const noLess = (what: Stat, n: Num, ...conds: Cond[]): Mod => ({ m: "num", what, by: "min", n, ...when(conds) });
export const noMore = (what: Stat, n: Num, ...conds: Cond[]): Mod => ({ m: "num", what, by: "max", n, ...when(conds) });
export const multiply = (what: Stat, n: Num, ...conds: Cond[]): Mod => ({ m: "num", what, by: "times", n, ...when(conds) });
export const adv = (what: Stat, ...conds: Cond[]): Mod => ({ m: "adv", what, mode: "advantage", ...when(conds) });
export const dis = (what: Stat, ...conds: Cond[]): Mod => ({ m: "adv", what, mode: "disadvantage", ...when(conds) });
export const autoFail = (what: Stat, ...conds: Cond[]): Mod => ({ m: "autoFail", what, ...when(conds) });
export const autoSucceed = (what: Stat, ...conds: Cond[]): Mod => ({ m: "autoSucceed", what, ...when(conds) });
export const resist = (to: readonly DamageType[] | Choice | "all", ...conds: Cond[]): Mod => ({ m: "guard", how: "resist", to, ...when(conds) });
export const immuneDamage = (to: readonly DamageType[] | Choice | "all", ...conds: Cond[]): Mod => ({ m: "guard", how: "immune", to, ...when(conds) });
export const weakTo = (to: readonly DamageType[] | Choice | "all", ...conds: Cond[]): Mod => ({ m: "guard", how: "weak", to, ...when(conds) });
/** Невосприимчивость к состояниям, эффектам или явлениям. */
export const immuneTo = (to: Extract<Mod, { m: "immune" }>["to"], ...conds: Cond[]): Mod => ({ m: "immune", to, ...when(conds) });
/** Убавляет каждый полученный урон. */ export const soak = (n: Num, ...conds: Cond[]): Mod => ({ m: "soak", n, ...when(conds) });
/** Успех спасброска — ноль урона вместо половины, провал — половина. */ export const evade = (ability: Ability | "any", ...conds: Cond[]): Mod => ({ m: "evade", ability, ...when(conds) });
export const speed = (n: Num, way: Way | "all" = "walk", ...conds: Cond[]): Mod => ({ m: "speed", way, by: "add", n, ...when(conds) });
export const speedSet = (n: Num, way: Way | "all" = "all", ...conds: Cond[]): Mod => ({ m: "speed", way, by: "set", n, ...when(conds) });
export const speedTimes = (n: Num, way: Way | "all" = "all", ...conds: Cond[]): Mod => ({ m: "speed", way, by: "times", n, ...when(conds) });
/** Даёт вид движения: gains("fly", 60), gains("swim", "walk"). */ export const gains = (way: Way, n: Num | "walk", ...conds: Cond[]): Mod => ({ m: "speed", way, by: "min", n, ...when(conds) });
export const ignore = (what: Extract<Mod, { m: "ignore" }>["what"], ...conds: Cond[]): Mod => ({ m: "ignore", what, ...when(conds) });
/** Труднопроходимая местность. */ export const difficult = (...conds: Cond[]): Mod => ({ m: "difficult", ...when(conds) });
/** Каждый фут стоит стольких: costly(4). */ export const costly = (times: number, ...conds: Cond[]): Mod => ({ m: "costly", times, ...when(conds) });
/** Эти эффекты не действуют, но и не кончаются, пока висит этот. */ export const pause = (what: readonly (Effect | SkillRef | "disease" | "curse" | "poison" | "possession" | "training" | "this")[], ...conds: Cond[]): Mod => ({ m: "pause", what, ...when(conds) });
/** Внутри места или ауры действует это состояние. */ export const has = (what: Effect, ...conds: Cond[]): Mod => ({ m: "has", what, ...when(conds) });
export const fallSpeed = (feet: Num, ...conds: Cond[]): Mod => ({ m: "fallSpeed", feet, ...when(conds) });
export const jump = (by: "times" | "add" | "set", n: Num, ...conds: Cond[]): Mod => ({ m: "jump", by, n, ...when(conds) });
/** Только прыжок в длину или только в высоту. */ export const jumpOnly = (which: "long" | "high", by: "times" | "add" | "set", n: Num, ...conds: Cond[]): Mod => ({ m: "jump", by, n, which, ...when(conds) });
/** Видит не дальше стольких футов. */ export const sightUpTo = (feet: Num, ...conds: Cond[]): Mod => ({ m: "sightUpTo", feet, ...when(conds) });
export const senseMore = (is: Extract<Mod, { m: "sense" }>["is"], feet: Num, ...conds: Cond[]): Mod => ({ m: "sense", is, feet, add: true, ...when(conds) });
export const lightTimes = (n: Num, ...conds: Cond[]): Mod => ({ m: "lightTimes", n, ...when(conds) });
export const breathing = (medium: Extract<Mod, { m: "breathing" }>["medium"], ...conds: Cond[]): Mod => ({ m: "breathing", medium, ...when(conds) });
export const breathFor = (lasts: Lasts, ...conds: Cond[]): Mod => ({ m: "breath", lasts, ...when(conds) });
export const proficient = (what: Stat, ...conds: Cond[]): Mod => ({ m: "proficient", what, ...when(conds) });
export const sense = (is: Extract<Mod, { m: "sense" }>["is"], feet: Num, ...conds: Cond[]): Mod => ({ m: "sense", is, feet, ...when(conds) });
/** Яркий свет и ещё столько же тусклого дальше. */ export const light = (bright: Num, dim: Num, ...conds: Cond[]): Mod => ({ m: "light", bright, dim, ...when(conds) });
export const dark = (magicalDark?: true, ...conds: Cond[]): Mod => ({ m: "dark", ...(magicalDark ? { magical: true } : {}), ...when(conds) });
export const obscured = (how: "light" | "heavy", ...conds: Cond[]): Mod => ({ m: "obscured", how, ...when(conds) });
/** Спрятан от тех, чья пассивная Внимательность ниже броска. PHB 177. */ export const hiddenFrom = (beats: Num): Mod => ({ m: "unseen", beats });
/** Невидим. */ export const unseen = (...conds: Cond[]): Mod => ({ m: "unseen", ...when(conds) });
/** Не может быть невидимым и не получает от этого пользы. */ export const revealed = (...conds: Cond[]): Mod => ({ m: "revealed", ...when(conds) });
/** Этот знает, где носитель. */ export const located = (to: Role, ...conds: Cond[]): Mod => ({ m: "located", to, ...when(conds) });
export const hideIn = (where: Extract<Mod, { m: "hideIn" }>["where"], ...conds: Cond[]): Mod => ({ m: "hideIn", where, ...when(conds) });
/** Видит и слышит глазами этого существа. */ export const through = (who: Role, ...conds: Cond[]): Mod => ({ m: "through", who, ...when(conds) });
/** Чем и как бьёт: weapon([blows.unarmed], { die: d(1, 4) }). */
export const weapon = (which: Extract<Mod, { m: "weapon" }>["which"], change: Omit<Extract<Mod, { m: "weapon" }>, "m" | "which" | "if">, ...conds: Cond[]): Mod => ({ m: "weapon", which, ...change, ...when(conds) });
/** Атак в действии Атака. */ export const attacks = (n: Num, ...conds: Cond[]): Mod => ({ m: "attacks", n, ...when(conds) });
export const extraReactions = (forAct: Act | "any", n: Num, ...conds: Cond[]): Mod => ({ m: "extraReaction", for: forAct, n, ...when(conds) });
export const extraReaction = (forAct: Act | "any", ...conds: Cond[]): Mod => ({ m: "extraReaction", for: forAct, ...when(conds) });
/** Управление: за носителя решает ГМ, игрок (тогда of — чей), правило (steps) или случай (steps с table). */
export const control = (by: "gm" | "player" | "rule" | "random", more: { of?: Role; reactionBy?: Role; steps?: readonly Step[] } = {}, ...conds: Cond[]): Mod => ({ m: "control", by, ...more, ...when(conds) });
export const ban = (what: readonly Deed[], to?: Role, ...conds: Cond[]): Mod => ({ m: "ban", what, ...(to ? { to } : {}), ...when(conds) });
/** Может только это. */ export const only = (acts: readonly (Act | SkillRef)[], n?: number, ...conds: Cond[]): Mod => ({ m: "only", acts, ...(n ? { n } : {}), ...when(conds) });
export const must = (what: Extract<Mod, { m: "must" }>["do"], ...conds: Cond[]): Mod => ({ m: "must", do: what, ...when(conds) });
/** Или действие, или бонусное. */ export const oneOf = (...what: ("action" | "bonus" | "move")[]): Mod => ({ m: "oneOf", what });
/** Улучшает другое умение, эффект, место или число с именем. */
export const tune = (what: Extract<Mod, { m: "tune" }>["what"], to: Tuning, ...conds: Cond[]): Mod => ({ m: "tune", what, to, ...when(conds) });
/** Аура вокруг носителя: те же влияния для тех, кто рядом. */
export const aura = (feet: Num, who: Who, mods: readonly Mod[], ...conds: Cond[]): Mod => ({ m: "aura", feet, who, mods, ...when(conds) });
/** Редкие постоянные влияния без чисел. */
/** Рывок: ещё одна скорость на передвижение (PHB 192). */ export const dashes: Mod = { m: "dash" };
export const crawl: Mod = { m: "crawl" }, ghost: Mod = { m: "ghost" }, waterWalk: Mod = { m: "waterWalk" }, ceiling: Mod = { m: "ceiling" }, silence: Mod = { m: "silence" }, healMax: Mod = { m: "healMax" };
export const lifted = (feet: Num): Mod => ({ m: "lifted", feet }), away = (to: "ethereal" | "demiplane" | "astral" | "elsewhere", shape?: Shape, ...conds: Cond[]): Mod => ({ m: "away", to, ...(shape ? { shape } : {}), ...when(conds) });
export const focus = (cls: Class | Ability, item: import("./things.js").Item | Weapon | Choice | "this", ...conds: Cond[]): Mod => ({ m: "focus", cls, item, ...when(conds) });
/** Падение: урон меньше на столько, "none" — множитель 0. */ export const fallLess = (by: Num, ...conds: Cond[]): Mod => ({ m: "fall", by, ...when(conds) });
/** Хиты не падают ниже. */ export const keepsHp = (at: number, ...conds: Cond[]): Mod => ({ m: "keepsHp", at, ...when(conds) });
/** Урон получает и он. */ export const share = (withWhom: Role, ...conds: Cond[]): Mod => ({ m: "share", with: withWhom, ...when(conds) });
/** Удары носителя наносят половину. */ export const attacksHalf = (...conds: Cond[]): Mod => ({ m: "attacksHalf", ...when(conds) });
export type { Armor, Class, CreatureType, School, Size, SpellFilter };
export const revealedForm = (...conds: Cond[]): Mod => ({ m: "revealedForm", ...when(conds) });
export const carried = (by: Role, ...conds: Cond[]): Mod => ({ m: "carried", by, ...when(conds) });
export const totalCover: Mod = { m: "totalCover" };
export const climbOnly: Mod = { m: "climbOnly" };
export const hearingThrough = (item: import("./things.js").Item, ...conds: Cond[]): Mod => ({ m: "hearingThrough", item, ...when(conds) });
export const telepathy = (who: Who, range: Num | "plane", ...conds: Cond[]): Mod => ({ m: "telepathy", who, range, ...when(conds) });
export const dimmer = (...conds: Cond[]): Mod => ({ m: "dimmer", ...when(conds) });
export const audible = (feet: Num, ...conds: Cond[]): Mod => ({ m: "audible", feet, ...when(conds) });
export const retainStats = (of: Role, ...which: Ability[]): Mod => ({ m: "retainStats", of, which });
export const sunlight = (bright: Num, dim: Num, ...conds: Cond[]): Mod => ({ m: "light", bright, dim, sun: true, ...when(conds) });
export const proficientArmor = (...what: Armor[]): Mod => ({ m: "proficientArmor", what });
/** На успешном спасброске без урона. Провал сохраняет обычную цену. */
export const noHalf = (...conds: Cond[]): Mod => ({ m: "evade", ability: "any", onlySuccess: true, ...when(conds) });
export const commonLanguage = (withWhom: "this" | Role, ...conds: Cond[]): Mod => ({ m: "commonLanguage", with: withWhom, ...when(conds) });
export const acrossPlanes = (a: "material" | "ethereal", b: "material" | "ethereal", ...conds: Cond[]): Mod => ({ m: "acrossPlanes", a, b, ...when(conds) });
export const freezeOthers: Mod = { m: "freezeOthers" };
