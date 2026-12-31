import type { Num } from "./numbers.js";
import type { Ability, Armor, Blow, Class, CreatureType, DamageType, Prop, Role, School, Size, Skill, Thing, Weapon, Who } from "./things.js";
import type { Cond, SpellFilter } from "./needs.js";
import type { Event, Lasts, Pool } from "./time.js";
import type { Act, SkillRef } from "./acts.js";
import type { Check, Choice, Part, Shape, Step } from "./part.js";
import type { Named } from "./numbers.js";
export interface Effect extends Thing<"effect"> {
    /** Вышел весь срок, а не прервали: остаётся навсегда и уже не заклинание. */ readonly permanentAtEnd?: true;
    readonly noDispel?: true;
    readonly limit?: Pool;
    readonly attune?: true;
    readonly body?: Zone["body"];
    readonly sort: "buff" | "debuff" | "state";
    readonly mods: readonly Mod[];
    readonly parts: readonly Part[];
    /** Сопутствующие состояния держатся до конца основного. Иммунитет
     * к одному из них не защищает от основного и остальных состояний. */
    readonly also?: readonly Effect[];
    /** Состояния, которые входят в это целиком. */ readonly with: readonly Effect[]; /** Кончается раньше срока от этих событий. */
    readonly ends: readonly Event[];
    /** Кончается, как только перестало быть верным. */ readonly needs: readonly Cond[]; /** Один на наложившего: новый снимает прежний. Число — столько сразу. */
    readonly single?: true | Num | "group"; /** Болезнь, проклятие: чем его можно снять. */
    readonly minCureLevel?: number;
    readonly nature?: "surprise" | "disease" | "curse" | "poison" | "magic" | "possession";
    /** Сколько раз копится: истощение, кости. Без предела — Infinity. */ readonly stacks?: Num;
}
type Spec = {
    id: string;
    name: string;
} & Partial<Pick<Effect, "mods" | "parts" | "with" | "also" | "ends" | "needs" | "single" | "nature" | "minCureLevel" | "stacks" | "body" | "limit" | "attune" | "permanentAtEnd" | "noDispel">>;
export declare const buff: ({ id, name, mods, parts, with: more, ends, needs, ...rest }: Spec) => Effect, debuff: ({ id, name, mods, parts, with: more, ends, needs, ...rest }: Spec) => Effect, state: ({ id, name, mods, parts, with: more, ends, needs, ...rest }: Spec) => Effect;
/** Место на поле: область, стена, аура-предмет. mods действуют на тех, кто внутри, parts срабатывают на их события. */
export interface Zone extends Thing<"zone"> {
    readonly needs?: readonly Cond[];
    readonly shape: Shape;
    readonly mods: readonly Mod[];
    readonly parts: readonly Part[];
    readonly ends: readonly Event[];
    readonly maxTravel?: number;
    readonly enterOnly?: true; /** Из составного места магию снимают по одной части. */
    readonly perEffect?: true;
    readonly cover?: Num;
    readonly blocksOutsideBelow?: Num;
    readonly portalTo?: Zone;
    readonly paired?: true; /** Стен внутри нет. */
    readonly passage?: true;
    /** Не встаёт поверх такого же. */ readonly noOverlap?: true;
    readonly noDispel?: true;
    readonly invisible?: true;
    readonly shell?: true; /** Простояло весь срок: остаётся навсегда и уже не заклинание. */
    readonly permanentAtEnd?: true;
    /** Скорость ветра внутри, миль в час. Газ и туман узнают о нём событием on.wind. */ readonly wind?: Num;
    /** Стена из участков такой ширины, у каждого свои хиты. */ readonly panel?: {
        width: Num;
    };
    readonly onBreak?: Zone;
    readonly fit?: Role; /** Кто под этим эффектом, едет вместе с местом. */
    readonly carries?: Effect;
    readonly madeOfForce?: true;
    readonly portable?: true;
    readonly side?: "chosen";
    readonly current?: "chosen";
    /** Дальше от источника место исчезает. */ readonly maxRange?: Num;
    readonly followAt?: Num;
    readonly stepLimit?: Num;
    readonly fog?: true; /** Видит только он, кроме наложившего. */
    readonly visibleOnlyTo?: Role;
    readonly ground?: import("./needs.js").Ground;
    /** Стена или предмет, который можно сломать. */ readonly body?: {
        ac: Num;
        hp: Num;
        str?: Num;
        dex?: Num;
        scores?: readonly [Num, Num, Num, Num, Num, Num];
        size?: Size;
        immune?: readonly DamageType[];
        weak?: readonly DamageType[];
        per?: string;
    };
    /** Непроходимо; не видно насквозь; не простреливается. */ readonly blocks?: readonly ("move" | "sight" | "shots" | "magic" | "sound" | "sensors" | "teleport" | "plane" | "ethereal" | "reach")[]; /** Кого всё-таки пропускает (target — проверяемый): всех через всё или отдельно по видам преграды. */
    readonly lets?: readonly Cond[] | {
        readonly move?: readonly Cond[];
        readonly sight?: readonly Cond[];
        readonly shots?: readonly Cond[];
        readonly magic?: readonly Cond[];
        readonly sound?: readonly Cond[];
        readonly sensors?: readonly Cond[];
        readonly teleport?: readonly Cond[];
        readonly plane?: readonly Cond[];
        readonly ethereal?: readonly Cond[];
        readonly reach?: readonly Cond[];
    }; /** С этой стороны видно насквозь. */
    readonly seeThrough?: "inside" | "outside";
    /** Кого место не трогает: названы при наложении или по условию (target — проверяемый). */ readonly spare?: "chosen" | readonly Cond[]; /** Огибает углы. */
    readonly corners?: true;
    /** Скрыто от всех, кроме хозяина, пока эта проверка не удалась. */ readonly hidden?: Check;
    /** Держится за существом или предметом. */ readonly follows?: Role;
    readonly single?: true | Num;
}
export declare const zone: ({ id, name, shape, mods, parts, ends, ...rest }: {
    id: string;
    name: string;
    shape: Shape;
} & Partial<Omit<Zone, "kind" | "id" | "name" | "shape">>) => Zone;
/** Что меняют числа, преимущество и помеха. */
export type Stat = Thing<"stat"> & {
    readonly of?: Ability | Skill | Choice | Thing<"tool">;
};
export declare const stats: {
    readonly hp: Stat;
    readonly weight: Stat;
    readonly lockDc: Stat;
    readonly breakDc: Stat;
    readonly ac: Stat;
    readonly attack: Stat;
    readonly damage: Stat;
    readonly saves: Stat;
    readonly checks: Stat;
    readonly save: (of: Ability | Choice) => Stat;
    readonly check: (of: Ability | Skill | Choice | Thing<"tool">) => Stat;
    readonly passive: (of: Skill) => Stat;
    readonly score: (of: Ability) => Stat;
    readonly initiative: Stat;
    readonly maxHp: Stat;
    readonly concentration: Stat;
    readonly death: Stat;
    readonly reach: Stat;
    readonly size: Stat;
    readonly cover: Stat;
    readonly spellDc: Stat;
    readonly spellAttack: Stat;
    readonly castRange: Stat;
    readonly healing: Stat;
    readonly prof: Stat;
    readonly carry: Stat;
    readonly reactions: Stat;
    /** Атаки по носителю. */ readonly incoming: Stat;
};
/** Что запрещено или к чему принуждён. */
export type Deed = "action" | "bonus" | "reaction" | "move" | "speak" | "cast" | "verbal" | "somatic" | "stand" | "teleport" | "heal" | "opportunity" | "attack" | "conceal" | "leave" | "enter" | "concentrate" | "invisible" | "approach" | "useItems" | "see" | "hear" | "senses" | "rest" | "crit" | "breathe" | "changeForm" | "eat" | "blindsight" | "open" | "dropItem" | "carry" | "tempHp" | "plane" | "traces" | "animate" | "revive";
export type Way = "walk" | "fly" | "swim" | "climb" | "burrow" | "hover";
export type Mod = {
    readonly if?: readonly Cond[];
} & ({
    m: "acrossPlanes";
    a: "material" | "ethereal";
    b: "material" | "ethereal";
} | {
    m: "freezeOthers";
} | {
    m: "commonLanguage";
    with: "this" | Role;
} | {
    m: "proficientArmor";
    what: readonly Armor[];
} | {
    m: "retainStats";
    of: Role;
    which: readonly Ability[];
} | {
    m: "audible";
    feet: Num;
} | {
    m: "num";
    what: Stat;
    by: "add" | "set" | "min" | "max" | "times";
    n: Num;
} | {
    m: "adv";
    what: Stat;
    mode: "advantage" | "disadvantage";
} | {
    m: "autoFail";
    what: Stat;
} | {
    m: "autoSucceed";
    what: Stat;
} | {
    m: "guard";
    how: "resist" | "immune" | "weak";
    to: readonly DamageType[] | Choice | "all";
} | {
    m: "immune";
    to: readonly Effect[] | "disease" | "magicSleep" | "crit" | "aging" | "surprise" | "moveByForce" | "readMind" | "disarm" | "undress" | "emotions" | "mindMagic" | "possession" | "extremeHeat" | "extremeCold" | "divination" | "suffocation" | "exhaustion" | "maxHpLoss" | "spell" | "sleep";
} | {
    m: "soak";
    n: Num;
} | {
    m: "evade";
    ability: Ability | "any";
    onlySuccess?: true;
} | {
    m: "keepsHp";
    at: number;
} | {
    m: "share";
    with: Role;
} | {
    m: "healMax";
} | {
    m: "attacksHalf";
} | {
    m: "speed";
    way: Way | "all";
    by: "add" | "set" | "times" | "min";
    n: Num | "walk";
} | {
    m: "ignore";
    what: "difficult" | "magicDifficult" | "opportunity" | "water" | "restraint" | "cover" | "longRange" | "closeRanged" | "loading" | /** Входит в чужое место и может в нём остаться. */ "creatures" | /** Проходит чужое место, но не останавливается в нём. */ "passing" | "walls" | "fall" | "climbCost" | "standCost" | "resist" | "runUp" | "offhandLight" | "dimLight" | "hiddenAttacker" | "armorStealth" | "missReveals" | "web" | "climbCheck" | "sleepSenses" | "magicSlow" | "deathAtZero" | "unconsciousAtZero" | "squeezeAsTiny" | "halfCover" | "armorStrength" | "ammo" | "illusion";
} | {
    m: "difficult";
} | {
    m: "dash";
} | {
    m: "costly";
    times: number;
} | {
    m: "pause";
    what: readonly (Effect | SkillRef | "disease" | "curse" | "poison" | "possession" | "training" | "this")[];
} | {
    m: "has";
    what: Effect;
} | {
    m: "jump";
    by: "times" | "add" | "set";
    n: Num;
    which?: "long" | "high";
} | {
    m: "fall";
    by: Num;
} | {
    m: "fallSpeed";
    feet: Num;
} | {
    m: "crawl";
} | {
    m: "ghost";
} | {
    m: "waterWalk";
} | {
    m: "ceiling";
} | {
    m: "lifted";
    feet: Num;
} | {
    m: "away";
    to: "ethereal" | "demiplane" | "astral" | "elsewhere";
    shape?: Shape;
} | {
    m: "focus";
    cls: Class | Ability;
    item: import("./things.js").Item | Weapon | Choice | "this";
} | {
    m: "sense";
    is: "darkvision" | "blindsight" | "truesight" | "tremorsense" | "seeInvisible" | "ethereal" | "throughMagicDark" | "magic" | "iron" | "treasure" | "hallowed" | "desecrated" | "throughObjects" | "secretDoors";
    feet: Num;
    add?: true;
} | {
    m: "light";
    bright: Num;
    dim: Num;
    sun?: true;
} | {
    m: "dark";
    magical?: true;
} | {
    m: "dimmer";
} | {
    m: "obscured";
    how: "light" | "heavy";
} | {
    m: "breathing";
    medium: "air" | "water" | "both" | "none";
} | {
    m: "breath";
    lasts: Lasts;
} | {
    m: "lightTimes";
    n: Num;
} | {
    m: "sightUpTo";
    feet: Num;
} | {
    m: "unseen"; /** Только от тех, чья пассивная Внимательность меньше. */
    beats?: Num;
} | {
    m: "revealed";
} | {
    m: "revealedForm";
} | {
    m: "carried";
    by: Role;
} | {
    m: "totalCover";
} | {
    m: "climbOnly";
} | {
    m: "located";
    to: Role;
} | {
    m: "hideIn";
    where: "dim" | "lightObscured" | "behindAlly" | "behindCreature" | "naturalCover" | "sight";
} | {
    m: "silence";
} | {
    m: "through";
    who: Role;
} | {
    m: "telepathy";
    who: Who;
    range: Num | "plane";
} | {
    m: "hearingThrough";
    item: import("./things.js").Item;
} | {
    m: "weapon";
    which: readonly (Weapon | Prop | Blow | Choice)[] | "any";
    as?: readonly Blow[];
    die?: Num;
    type?: DamageType;
    ability?: Ability | "casting";
    optionalAbility?: true;
    magical?: true;
    reach?: Num;
    critFrom?: number;
    attack?: Num;
    damage?: Num;
    props?: readonly Prop[];
    range?: readonly [Num, Num];
    proficient?: true;
    minDie?: number;
    reroll?: readonly number[];
    critDice?: Num;
} | {
    m: "acBase";
    n: Num;
    noShield?: true;
} | {
    m: "expert";
    what: Stat;
} | {
    m: "proficient";
    what: Stat;
} | {
    m: "attacks";
    n: Num;
} | {
    m: "extraReaction";
    for: Act | "any";
    n?: Num;
} | {
    m: "control";
    by: "gm" | "player" | "rule" | "random";
    of?: Role;
    reactionBy?: Role;
    steps?: readonly Step[];
} | {
    m: "ban";
    what: readonly Deed[];
    to?: Role;
} | {
    m: "only";
    acts: readonly (Act | SkillRef)[];
    n?: number;
} | {
    m: "must";
    do: "attackSource" | "flee" | "approach" | "stay" | "obey" | "attackNearest";
} | {
    m: "oneOf";
    what: readonly ("action" | "bonus" | "move")[];
} | {
    m: "tune";
    what: SkillRef | Effect | Zone | Named | Act | Part | Choice;
    to: Tuning;
} | {
    m: "aura";
    feet: Num;
    who: Who;
    mods: readonly Mod[];
    includeMe?: true;
});
export interface Tuning {
    /** Расширяет состав эффекта или набор вариантов, исходная запись остаётся общей. */
    parts?: readonly Part[];
    options?: readonly import("./part.js").Option[];
    maxCr?: Num;
    set?: Num;
    add?: Num;
    times?: Num; /** Дальше, больше. */
    range?: Num;
    size?: Num;
    count?: Num;
    lasts?: Lasts;
    how?: "action" | "bonus" | "free" | "reaction";
    free?: true; /** Условие, которое больше не нужно. */
    drop?: Cond | Mod | "advantage" | "concentration" | "components" | "sight" | "single";
    adds?: readonly Step[];
    damage?: DamageType;
    also?: readonly Mod[];
}
/** Свой способ посчитать КД: из доступных берётся лучший, щит и прибавки идут сверху. acBase(sum(10, mod(dex), mod(con)), not(wearing(armorKinds.any))) */
export declare const acBase: (n: Num, ...conds: Cond[]) => Mod;
/** Бонус мастерства удваивается, а не складывается ещё раз. */
export declare const expert: (what: Stat, ...conds: Cond[]) => Mod;
/** Число: num(stats.ac, 2). Последними — условия. */
export declare const num: (what: Stat, n: Num, ...conds: Cond[]) => Mod;
export declare const setTo: (what: Stat, n: Num, ...conds: Cond[]) => Mod;
/** Не меньше стольких. Для броска — «1–9 на к20 считаются за 10»: floorDie. */
export declare const noLess: (what: Stat, n: Num, ...conds: Cond[]) => Mod;
export declare const noMore: (what: Stat, n: Num, ...conds: Cond[]) => Mod;
export declare const multiply: (what: Stat, n: Num, ...conds: Cond[]) => Mod;
export declare const adv: (what: Stat, ...conds: Cond[]) => Mod;
export declare const dis: (what: Stat, ...conds: Cond[]) => Mod;
export declare const autoFail: (what: Stat, ...conds: Cond[]) => Mod;
export declare const autoSucceed: (what: Stat, ...conds: Cond[]) => Mod;
export declare const resist: (to: readonly DamageType[] | Choice | "all", ...conds: Cond[]) => Mod;
export declare const immuneDamage: (to: readonly DamageType[] | Choice | "all", ...conds: Cond[]) => Mod;
export declare const weakTo: (to: readonly DamageType[] | Choice | "all", ...conds: Cond[]) => Mod;
/** Невосприимчивость к состояниям, эффектам или явлениям. */
export declare const immuneTo: (to: Extract<Mod, {
    m: "immune";
}>["to"], ...conds: Cond[]) => Mod;
/** Убавляет каждый полученный урон. */ export declare const soak: (n: Num, ...conds: Cond[]) => Mod;
/** Успех спасброска — ноль урона вместо половины, провал — половина. */ export declare const evade: (ability: Ability | "any", ...conds: Cond[]) => Mod;
export declare const speed: (n: Num, way?: Way | "all", ...conds: Cond[]) => Mod;
export declare const speedSet: (n: Num, way?: Way | "all", ...conds: Cond[]) => Mod;
export declare const speedTimes: (n: Num, way?: Way | "all", ...conds: Cond[]) => Mod;
/** Даёт вид движения: gains("fly", 60), gains("swim", "walk"). */ export declare const gains: (way: Way, n: Num | "walk", ...conds: Cond[]) => Mod;
export declare const ignore: (what: Extract<Mod, {
    m: "ignore";
}>["what"], ...conds: Cond[]) => Mod;
/** Труднопроходимая местность. */ export declare const difficult: (...conds: Cond[]) => Mod;
/** Каждый фут стоит стольких: costly(4). */ export declare const costly: (times: number, ...conds: Cond[]) => Mod;
/** Эти эффекты не действуют, но и не кончаются, пока висит этот. */ export declare const pause: (what: readonly (Effect | SkillRef | "disease" | "curse" | "poison" | "possession" | "training" | "this")[], ...conds: Cond[]) => Mod;
/** Внутри места или ауры действует это состояние. */ export declare const has: (what: Effect, ...conds: Cond[]) => Mod;
export declare const fallSpeed: (feet: Num, ...conds: Cond[]) => Mod;
export declare const jump: (by: "times" | "add" | "set", n: Num, ...conds: Cond[]) => Mod;
/** Только прыжок в длину или только в высоту. */ export declare const jumpOnly: (which: "long" | "high", by: "times" | "add" | "set", n: Num, ...conds: Cond[]) => Mod;
/** Видит не дальше стольких футов. */ export declare const sightUpTo: (feet: Num, ...conds: Cond[]) => Mod;
export declare const senseMore: (is: Extract<Mod, {
    m: "sense";
}>["is"], feet: Num, ...conds: Cond[]) => Mod;
export declare const lightTimes: (n: Num, ...conds: Cond[]) => Mod;
export declare const breathing: (medium: Extract<Mod, {
    m: "breathing";
}>["medium"], ...conds: Cond[]) => Mod;
export declare const breathFor: (lasts: Lasts, ...conds: Cond[]) => Mod;
export declare const proficient: (what: Stat, ...conds: Cond[]) => Mod;
export declare const sense: (is: Extract<Mod, {
    m: "sense";
}>["is"], feet: Num, ...conds: Cond[]) => Mod;
/** Яркий свет и ещё столько же тусклого дальше. */ export declare const light: (bright: Num, dim: Num, ...conds: Cond[]) => Mod;
export declare const dark: (magicalDark?: true, ...conds: Cond[]) => Mod;
export declare const obscured: (how: "light" | "heavy", ...conds: Cond[]) => Mod;
/** Спрятан от тех, чья пассивная Внимательность ниже броска. PHB 177. */ export declare const hiddenFrom: (beats: Num) => Mod;
/** Невидим. */ export declare const unseen: (...conds: Cond[]) => Mod;
/** Не может быть невидимым и не получает от этого пользы. */ export declare const revealed: (...conds: Cond[]) => Mod;
/** Этот знает, где носитель. */ export declare const located: (to: Role, ...conds: Cond[]) => Mod;
export declare const hideIn: (where: Extract<Mod, {
    m: "hideIn";
}>["where"], ...conds: Cond[]) => Mod;
/** Видит и слышит глазами этого существа. */ export declare const through: (who: Role, ...conds: Cond[]) => Mod;
/** Чем и как бьёт: weapon([blows.unarmed], { die: d(1, 4) }). */
export declare const weapon: (which: Extract<Mod, {
    m: "weapon";
}>["which"], change: Omit<Extract<Mod, {
    m: "weapon";
}>, "m" | "which" | "if">, ...conds: Cond[]) => Mod;
/** Атак в действии Атака. */ export declare const attacks: (n: Num, ...conds: Cond[]) => Mod;
export declare const extraReactions: (forAct: Act | "any", n: Num, ...conds: Cond[]) => Mod;
export declare const extraReaction: (forAct: Act | "any", ...conds: Cond[]) => Mod;
/** Управление: за носителя решает ГМ, игрок (тогда of — чей), правило (steps) или случай (steps с table). */
export declare const control: (by: "gm" | "player" | "rule" | "random", more?: {
    of?: Role;
    reactionBy?: Role;
    steps?: readonly Step[];
}, ...conds: Cond[]) => Mod;
export declare const ban: (what: readonly Deed[], to?: Role, ...conds: Cond[]) => Mod;
/** Может только это. */ export declare const only: (acts: readonly (Act | SkillRef)[], n?: number, ...conds: Cond[]) => Mod;
export declare const must: (what: Extract<Mod, {
    m: "must";
}>["do"], ...conds: Cond[]) => Mod;
/** Или действие, или бонусное. */ export declare const oneOf: (...what: ("action" | "bonus" | "move")[]) => Mod;
/** Улучшает другое умение, эффект, место или число с именем. */
export declare const tune: (what: Extract<Mod, {
    m: "tune";
}>["what"], to: Tuning, ...conds: Cond[]) => Mod;
/** Аура вокруг носителя: те же влияния для тех, кто рядом. */
export declare const aura: (feet: Num, who: Who, mods: readonly Mod[], ...conds: Cond[]) => Mod;
/** Редкие постоянные влияния без чисел. */
/** Рывок: ещё одна скорость на передвижение (PHB 192). */ export declare const dashes: Mod;
export declare const crawl: Mod, ghost: Mod, waterWalk: Mod, ceiling: Mod, silence: Mod, healMax: Mod;
export declare const lifted: (feet: Num) => Mod, away: (to: "ethereal" | "demiplane" | "astral" | "elsewhere", shape?: Shape, ...conds: Cond[]) => Mod;
export declare const focus: (cls: Class | Ability, item: import("./things.js").Item | Weapon | Choice | "this", ...conds: Cond[]) => Mod;
/** Падение: урон меньше на столько, "none" — множитель 0. */ export declare const fallLess: (by: Num, ...conds: Cond[]) => Mod;
/** Хиты не падают ниже. */ export declare const keepsHp: (at: number, ...conds: Cond[]) => Mod;
/** Урон получает и он. */ export declare const share: (withWhom: Role, ...conds: Cond[]) => Mod;
/** Удары носителя наносят половину. */ export declare const attacksHalf: (...conds: Cond[]) => Mod;
export type { Armor, Class, CreatureType, School, Size, SpellFilter };
export declare const revealedForm: (...conds: Cond[]) => Mod;
export declare const carried: (by: Role, ...conds: Cond[]) => Mod;
export declare const totalCover: Mod;
export declare const climbOnly: Mod;
export declare const hearingThrough: (item: import("./things.js").Item, ...conds: Cond[]) => Mod;
export declare const telepathy: (who: Who, range: Num | "plane", ...conds: Cond[]) => Mod;
export declare const dimmer: (...conds: Cond[]) => Mod;
export declare const audible: (feet: Num, ...conds: Cond[]) => Mod;
export declare const retainStats: (of: Role, ...which: Ability[]) => Mod;
export declare const sunlight: (bright: Num, dim: Num, ...conds: Cond[]) => Mod;
export declare const proficientArmor: (...what: Armor[]) => Mod;
/** На успешном спасброске без урона. Провал сохраняет обычную цену. */
export declare const noHalf: (...conds: Cond[]) => Mod;
export declare const commonLanguage: (withWhom: "this" | Role, ...conds: Cond[]) => Mod;
export declare const acrossPlanes: (a: "material" | "ethereal", b: "material" | "ethereal", ...conds: Cond[]) => Mod;
export declare const freezeOthers: Mod;
