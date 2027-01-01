// Часть умения: кто и когда её запускает, при каких условиях, чем платит, в кого целит, что бросает и что происходит.
import type { Expr, Num } from "./numbers.js";
import type { Ability, Class, Creature, CreatureType, DamageType, Item, Kind, Role, Size, Skill, Thing, Weapon, Who } from "./things.js";
import { target } from "./things.js";
import type { Cond, SpellFilter } from "./needs.js";
import { always, type Cost, type Event, type How, type Lasts, type Pool } from "./time.js";
import type { Effect, Mod, Way, Zone } from "./effect.js";
import type { Act, SkillRef } from "./acts.js";

export interface Part {
  /** Действие без выбора цели до повода или его выпуск реакцией. */
  /** cue — реакция своего моба: повод называет мастер, кнопка есть и в чужой ход. */
  readonly ready?: "prepare" | "release" | "cue";
  /** Карточка редактора ведёт к заклинанию вне боя. */ readonly outside?: true;
  readonly metamagic?: true;
  readonly name: string;
  /** Рисунок, который мастер выбрал действию своего моба. */ readonly art?: string;
  readonly how: How;
  /** Радиус слышимости в футах. */ readonly audible?: Num;
  /** Момент, на который часть откликается. Несколько — любой из них. */ readonly on?: Event | readonly Event[];
  /** Условия, все сразу. */ readonly needs?: readonly Cond[];
  readonly cost?: readonly Cost[];
  /** Что игрок выбирает при запуске. */ readonly choose?: readonly Choice[];
  /** Кто запускает. В умении — вы, в эффекте — его носитель, в месте — пострадавший. */ readonly by?: Role;
  /** Нажать может и любой не дальше стольких футов от носителя. */ readonly helpers?: number;
  /** На совпадении граней этой кости повторить по следующей доступной цели. */
  readonly chain?: { at: At; unique?: true };
  /** В кого. Нет поля — сам запустивший. */ readonly at?: At;
  readonly check?: Check;
  /** Без броска — всегда. С броском — когда вышло: атака попала, проверка удалась, цель ПРОВАЛИЛА спасбросок. */ readonly do?: readonly Step[];
  /** С броском — когда не вышло: промах, проверка провалена, цель преуспела в спасброске. */ readonly orElse?: readonly Step[];
  /** В любом случае, после do и orElse. Что касается цели — каждой цели, остальное (endThis, gain, place) — один раз. */ readonly anyway?: readonly Step[];
  /** Постоянные влияния для how: always. */ readonly mods?: readonly Mod[];
}

/** Постоянное свойство: passive("КД", [num(stats.ac, 1)], wearing(armorKinds.any)). */
export const passive = (name: string, mods: readonly Mod[], ...needs: Cond[]): Part => ({ name, how: always, mods, ...(needs.length ? { needs } : {}) });

// ── Выбор ──
export type Option = Thing<"option"> | DamageType | Ability | Effect | Creature | CreatureType | Size | Skill | Weapon | SkillRef | Class;
export interface Choice extends Thing<"choice"> { readonly from: readonly Option[]; readonly spells?: SpellFilter; readonly inBook?: SpellFilter; readonly byDie?: number; readonly direction?: true;
  /** Исключает уже выбранное в предыдущих группах. */ readonly except?: readonly Choice[]; /** Сколько вариантов можно взять. */ readonly count?: Num; /** Хватит и стольких: «один или несколько». */ readonly atLeast?: number; /** Выбор делают раз и надолго: при первом применении, росте уровня, после отдыха. */ readonly kept?: "first" | "level" | "longRest" | "shortRest"; /** Выбирает не хозяин, а эта роль. */ readonly who?: Role }
export const option = (id: string, name: string): Option => ({ kind: "option", id, name });
export const choice = (id: string, name: string, from: readonly Option[] | SpellFilter, more: Partial<Pick<Choice, "direction" | "count" | "atLeast" | "kept" | "who" | "inBook" | "byDie" | "except">> = {}): Choice =>
  Array.isArray(from) ? { kind: "choice", id, name, from, ...more } : { kind: "choice", id, name, from: [], spells: from as SpellFilter, ...more };

// ── Цель ──
export type Shape = { /** Можно взять меньше, но не меньше этого. */ least?: Num } & ({ s: "sphere" | "cube" | "cone"; size: Num; reach?: true } | { s: "line"; size: Num; width: Num } | { s: "cylinder"; size: Num; height: Num; bottomRadius?: Num } | { s: "hemisphere"; size: Num; thick: Num } | { s: "wall"; size: Num; height: Num; thick: Num; /** Непрерывная стена произвольной формы. */ bends?: true; /** Кольцом такого диаметра. */ ring?: Num } | { s: "square"; size: Num; depth?: Num } | { s: "cells"; count: Num; size: number; height?: Num });
export const sphere = (size: Num): Shape => ({ s: "sphere", size }), cube = (size: Num): Shape => ({ s: "cube", size }), cone = (size: Num): Shape => ({ s: "cone", size });
export const line = (size: Num, width: Num = 5): Shape => ({ s: "line", size, width }), cylinder = (size: Num, height: Num, bottomRadius?: Num): Shape => ({ s: "cylinder", size, height, ...(bottomRadius === undefined ? {} : { bottomRadius }) }), square = (size: Num, depth?: Num): Shape => ({ s: "square", size, ...(depth === undefined ? {} : { depth }) });
/** В пределах стольких футов от вещи, стоящей в клетке. */ export const reachOf = (feet: Num): Shape => ({ s: "sphere", size: feet, reach: true });
/** Размер выбирает заклинатель: от least до обычного. */ export const upTo = <S extends Shape>(shape: S, least: Num = 5): S => ({ ...shape, least });
export const hemisphere = (size: Num, thick: Num): Shape => ({ s: "hemisphere", size, thick });
export const wall = (size: Num, height: Num, thick: Num, ring?: Num, bends?: true): Shape => ({ s: "wall", size, height, thick, ...(bends && { bends }), ...(ring === undefined ? {} : { ring }) });
/** count клеток не дальше size футов от соседней. */ export const cells = (count: Num, size: number, height?: Num): Shape => ({ s: "cells", count, size, ...(height === undefined ? {} : { height }) });
/** Дистанция: футы, касание или досягаемость своего оружия. */
export type Range = Num | "touch" | "weapon" | "sight" | "any";
interface ItemLimits {
  /** Целью может быть также видимая вещь на существе или в руке. */
  equipment?: true;
  minGold?: number; empty?: true;
  /** Фунты и футы. */ minWeight?: Num; maxWeight?: Num; maxSize?: Num; mundane?: true; open?: true; closed?: true; burning?: true;
  material?: "iron" | "metal" | "wood" | "stone" | "earth" | "water" | "ice" | "plant";
}
interface Pick_ { /** Цель можно не выбирать. */ min?: 0; sizeCost?: Partial<Record<keyof typeof import("./things.js").sizes, number>>; nearest?: true; preferSmaller?: true; /** Сколько целей. */ count?: Num; /** Требования к цели. */ if?: readonly Cond[]; /** Цель видно. */ sees?: true; /** Цели стоят не дальше стольких футов друг от друга. */ apart?: Num; /** Одну цель можно взять несколько раз. */ repeat?: true; /** Предельная дистанция, дальше обычной — с помехой. */ long?: number; /** Мерить не от хозяина. */ of?: Role | "this"; /** Выбирает случай. */ random?: true }
export type At =
  | { a: "role"; who: Role } | ({ a: "creature"; range: Range; who: Who } & Pick_) | ({ a: "object"; range: Range; what?: Item | Weapon | "weapon" | "armor" | "any" | "corpse" | "ammo" | "container" | "wand" | "staff" | "rod" | "shield" | "robe" | "ring" | "helm" | "boots" | "gem" | "crystal" | "focus" | "rope" | "lock" } & ItemLimits & Pick_)
  | { a: "point"; range: Range; through?: true; count?: Num; free?: true; sees?: true; of?: Role; if?: readonly Cond[] }
  | { a: "area"; hpPool?: Num; objects?: true; shape: Shape; /** Точка на такой дистанции или от самого хозяина. */ from: Range | "self" | Role; who: Who; if?: readonly Cond[]; /** Сколько существ можно исключить. */ spare?: Num | "chosen"; /** Не больше стольких целей. */ count?: Num; sees?: true; /** Идёт сквозь предметы. */ through?: true; /** Огибает углы. */ corners?: true }
  | { a: "around"; excludeCenter?: true; feet: Num; who: Who; of?: Role; if?: readonly Cond[]; spare?: Num | "chosen"; count?: Num; sees?: true } | { a: "inside"; zone: Zone | "this"; who: Who; if?: readonly Cond[] } | { a: "either"; of: readonly At[]; /** Другие цели отсчитываются от первой. */ next?: At };
/** Цель — участник события или сам хозяин. */ export const at = (who: Role): At => ({ a: "role", who });
export const creature = (range: Range, who: Who, more: Pick_ = {}): At => ({ a: "creature", range, who, ...more });
export const object = (range: Range, what: Extract<At, { a: "object" }>["what"] = "any", more: Pick_ & ItemLimits = {}): At => ({ a: "object", range, what, ...more });
/** Клетка на поле; free — свободная. */ export const point = (range: Range, more: Omit<Extract<At, { a: "point" }>, "a" | "range"> = {}): At => ({ a: "point", range, ...more });
/** Все, кто в области: area(sphere(20), 150, anyone). */
export const area = (shape: Shape, fromWhere: Range | "self" | Role, who: Who, more: Omit<Extract<At, { a: "area" }>, "a" | "shape" | "from" | "who"> = {}): At => ({ a: "area", shape, from: fromWhere, who, ...more });
/** Все не дальше стольких футов от вас или от роли of. */
export const around = (feet: Num, who: Who, more: Omit<Extract<At, { a: "around" }>, "a" | "feet" | "who"> = {}): At => ({ a: "around", feet, who, ...more });
export const everyoneIn = (zone: Zone | "this", who: Who, ...conds: Cond[]): At => ({ a: "inside", zone, who, ...(conds.length ? { if: conds } : {}) });
export const eitherAt = (...of: At[]): Extract<At, { a: "either" }> => ({ a: "either", of });

// ── Бросок ──
export type Check =
  | { check: "attack"; tags?: readonly import("./things.js").Blow[]; mode: "melee" | "ranged"; with: "weapon" | "spell" | "unarmed" | Ability; ability?: Ability; castingBy?: Role; withComponent?: true; hits?: readonly Cond[]; critDice?: number; bonus?: Num; /** Весь бонус к попаданию готовым числом, как у мобов. */ total?: number; edges?: readonly Edge[]; /** Промах наносит половину. */ half?: true }
  | { check: "save"; magic?: true; ability: Ability | readonly Ability[]; dc: Num; /** При успехе — половина урона из do. */ half?: true; edges?: readonly Edge[]; /** Согласная цель не бросает. */ mayAccept?: true; /** Укрытие не помогает. */ noCover?: true; /** От чего спасаются: save(con, 12, { against: [poison] }). */ against?: readonly (Effect | DamageType | "possession" | "turning" | "illusion" | "disease")[]; /** Эти преуспевают сами. */ passes?: readonly Cond[]; /** Эти проваливают сами. */ fails?: readonly Cond[] }
  | { check: "ability"; of: Ability | Skill | "casting" | readonly Skill[]; dc: Num; edges?: readonly Edge[]; prof?: true; bonus?: Num } | { check: "contest"; mine: Skill | Ability | "casting" | Num | readonly Skill[]; theirs: Num | Skill | Ability | readonly Skill[]; edges?: readonly Edge[] }
  | { check: "roll"; dice: Num; min?: Num; max?: Num };
export interface Edge { readonly mode: "advantage" | "disadvantage" | "add"; readonly n?: Num; readonly if: readonly Cond[] }
export const better = (...conds: Cond[]): Edge => ({ mode: "advantage", if: conds }), worse = (...conds: Cond[]): Edge => ({ mode: "disadvantage", if: conds });
export const plus = (n: Num, ...conds: Cond[]): Edge => ({ mode: "add", n, if: conds });
/** Бросок атаки: attack("melee", "spell"), attack("melee", str). */
export const attack = (mode: "melee" | "ranged", withWhat: "weapon" | "spell" | "unarmed" | Ability, more: Omit<Extract<Check, { check: "attack" }>, "check" | "mode" | "with"> = {}): Check => ({ check: "attack", mode, with: withWhat, ...more });
/** Спасбросок цели: save(dex, spellDc, { half: true }). */
export const save = (ability: Ability | readonly Ability[], dcOf: Num, more: Omit<Extract<Check, { check: "save" }>, "check" | "ability" | "dc"> = {}): Check => ({ check: "save", ability, dc: dcOf, ...more });
/** Своя проверка против сложности. */
export const test = (what: Extract<Check, { check: "ability" }>["of"], dcOf: Num, more: Omit<Extract<Check, { check: "ability" }>, "check" | "of" | "dc"> = {}): Check => ({ check: "ability", of: what, dc: dcOf, ...more });
export const contest = (mine: Extract<Check, { check: "contest" }>["mine"], theirs: Extract<Check, { check: "contest" }>["theirs"], more: { edges?: readonly Edge[] } = {}): Check => ({ check: "contest", mine, theirs, ...more });
/** Просто кость: вышло, если выпало не меньше min. */ export const chance = (dice: Num, min: Num): Check => ({ check: "roll", dice, min });
/** Вышло, если выпало не больше max: «к100 не выше уровня жреца». */ export const chanceUpTo = (dice: Num, max: Num): Check => ({ check: "roll", dice, max });

// ── Действия: шестнадцать механик ──
interface To { readonly to?: Role }
export type Step =
  | ({ do: "damage"; n: Num; leaveHp?: Num; type: DamageType | Choice | "blow" | "loss"; /** Не критует и не удваивается. */ flat?: true; magic?: boolean; /** Хиты не тратит щит временных. */ kills?: true; ignores?: "resist" | "reductions" | "underwater"; divide?: true; } & To) | ({ do: "kill"; how: "zero" | "dead" | "destroyed" } & To)
  | ({ do: "heal"; n: Num; name?: string; temp?: true; divide?: true; /** Поднимает с нуля мёртвого. */ revives?: true; /** Не выше стольких хитов. */ upTo?: Num; stabilize?: true; max?: true; /** Временные хиты пропадают с этим сроком. */ lasts?: Lasts } & To)
  | ({ do: "apply"; what: Effect | Choice; lasts?: Lasts; stacks?: Num; ends?: readonly Event[]; /** Число, которое эффект запомнит: внутри него of("power"). */ power?: Num; /** Кто считается наложившим, если не вы. */ source?: Role } & To)
  | ({ do: "end"; what: readonly (Effect | Zone | SkillRef | "this")[] | "spells" | "concentration" | "curse" | "disease" | "poison" | "exhaustion" | "madeOfForce" | "magicEffect" | "magicDark" | "form" | "possession" | "afflictions" | "fog" | "magicLight" | "restraints" | "scoreLoss" | "maxHpLoss"; ability?: Ability | Choice; count?: Num; source?: Role; maxLevel?: Num; /** Что выше maxLevel, снимает эта проверка, отдельная на каждое. */ check?: Check; if?: readonly Cond[] } & To)
  | ({ do: "move"; missPercent?: Num; similar?: true; nearest?: true; toZone?: Zone; free?: true; sees?: true; by?: Role; how: "push" | "pull" | "teleport" | "walk" | "swap" | "up" | "down" | "beside" | "back" | "plane" | "stand" | "slide" | /** Лечь ничком. */ "drop" | /** Упасть с высоты, на которой висит или стоит. */ "fall" | "flee" | "approach" | "outside" | "across" | "between"; feet: Num | "half" | "speed" | "any"; /** Не провоцирует. */ quiet?: true; companions?: At; departure?: { at: At; check?: Check; do: readonly Step[] }; direction?: "north" | "south" | "east" | "west" | "random" | "chosen" | Choice; directionDie?: Num; blocked?: readonly Step[]; spendsMovement?: true; safe?: true; afterAction?: true; /** "area" — середина накрытой области. */ of?: Role | Zone | "this" | "area"; collision?: { per: Num; dice: Num; type: DamageType; save: Check; prone?: true }; where?: readonly Cond[]; near?: Role; nearItem?: Item; with?: readonly Role[]; way?: Way } & To)
  | { do: "place"; what: Zone; lasts?: Lasts; range?: Range; around?: Role; /** Точку называют внутри этого места, дальность не считают. */ inZone?: Zone } | { do: "shift"; /** Встаёт вплотную ко второму, со стороны первого. */ between?: readonly [Role, Role]; /** Встаёт вплотную к нему. */ beside?: Role; awayFrom?: Role; what: Zone | "this"; feet: Num; sees?: true; stopOnContact?: true; rotate?: true } | { do: "clear"; what: Zone | "this"; square: Num; fromEnd?: true; crossed?: true; burns?: true; leaves?: Zone; lasts?: Lasts }
  | { do: "summon"; verbal?: true; guard?: Zone; limit?: Num; fromTarget?: true; hostile?: true; freeWhenMasterUnable?: true; /** smaller: на размер меньше хозяина. */ size?: Size | "smaller"; /** Хозяин распадается: новые встают на его место, а он уходит. */ instead?: true; quarry?: Role; what: Being | Creature | Choice | FromBook; count?: Num; lasts?: Lasts; range?: Range; /** Что делает без приказа. */ idle?: "dodge" | "defend" | "nothing" | "attackNearest" | "retaliate"; staysIf?: readonly Cond[]; extra?: Lasts; /** Считается ещё и таким существом. */ asType?: CreatureType | Choice; ends?: readonly Event[]; single?: true; /** Когда ходит. */ turn: "own" | "afterMe" | "myTurn" | "none"; /** Кто командует. */ under: "me" | "gm" | "itself"; heldBy?: Role; hp?: Num; near?: Role; also?: readonly Mod[] } | { do: "order"; what: readonly (Act | SkillRef | Part)[] } | { do: "dismiss"; what: Being | Creature | Choice | Role | "self" }
  | ({ do: "form"; what: Form | Creature | Choice | "offered"; lasts?: Lasts } & To)
  | { do: "record"; what: "age" | "height" | "sober"; n: Num; oddNegative?: true; }
  | { do: "roll"; dice?: Num; plusOrMinus?: Num; add?: Num; sub?: Num; mode?: "advantage" | "disadvantage" | "cancelAdvantage" | "cancelBoth"; reroll?: "takeNew" | "takeBetter" | "takeWorse" | "takeEither"; setDie?: Num; setTotal?: Num; cancelsWith?: Pool; atLeastDie?: Num; vsAc?: Num; addAc?: Num; becomes?: "success" | "failure" | "hit" | "miss" | "crit" | "notCrit"; proficient?: true; ability?: Ability; only?: "critFace" }
  | { do: "harm"; ignores?: "reductions"; add?: Num; type?: DamageType | "blow" | Choice; less?: Num; half?: true; none?: true; weak?: true; resist?: true; leaveHp?: Num; twice?: true; most?: true; retype?: DamageType | Choice; reroll?: "takeNew" | "takeEither" | "onesAndTwos" | "ones"; /** Менять и перебрасывать только кости самого оружия. */ only?: "weapon"; dice?: Num; ignoreResist?: true; toMe?: true; to?: Role; healMore?: Num; diceMore?: Num; share?: Num; up?: true; atLeastDie?: Num }
  | { do: "stop"; what: "attack" | "spell" | "damage" | "move" | "act" | "effect" | "fall"; redirect?: At | "another"; decoyAc?: Num; loseStackOnHit?: true; useSavesOf?: Role; loseStackOnDamageFail?: true; keepsSlot?: true }
  | { do: "gain"; what: "turn" | "newSlot" | "lowestSlot" | Pool | "slot" | "action" | "bonus" | "reaction" | "hitDice" | SkillRef | "inspiration" | "shortRest"; n: Num | "all"; upTo?: Num; to?: Role } | { do: "lose"; what: "slot" | "reaction" | "hitDice" | "action" | "exhaustion" | Pool; n: Num | "all"; to?: Role }
  | { do: "again"; spellDc?: number; spellHit?: number; ifAvailable?: true; mental?: true; verbalOnly?: true; mode?: "melee" | "ranged"; optional?: true; differentTarget?: true; ammoFrom?: Item; abilityFrom?: Role; form?: Creature; noMetamagic?: true; what: readonly (Act | SkillRef | SpellFilter | Choice)[]; cls?: Class; lasts?: Lasts; asType?: CreatureType | Choice; count?: Num; at?: At; /** Без ячейки и ресурса. */ free?: true; who?: Role; level?: Num; /** Именно тем предметом, на котором висит эффект. */ withThis?: true; repeatAttack?: true; onHit?: readonly Step[]; /** Врождённое заклинание: характеристика для сложности и атаки. */ ability?: Ability | Choice; noComponents?: true; noMaterials?: true; /** Уже сделанные выборы: повторить только «увеличить». */ picks?: readonly Option[]; also?: readonly Mod[]; asPartOf?: true; noConcentration?: true; /** Каким оружием: любое из этих свойств. */ arm?: "same" | "sameHand" | readonly (import("./things.js").Prop | Weapon | import("./things.js").Blow)[] }
  | { do: "spell"; limit?: Lasts; noReusableMaterials?: true; retypeFrom?: DamageType | Choice; saves?: "disadvantage"; range?: Num; rangeTimes?: Num; targets?: Num; lasts?: "double" | Lasts; spareIf?: readonly Cond[]; alsoTo?: Role; halfOnSave?: true; plainTime?: true; spare?: Num | "all"; spareNoDamage?: true; time?: "bonus" | "action"; silent?: true; still?: true; noMaterials?: true; retype?: DamageType | Choice; firstSave?: "disadvantage"; fromPlace?: Zone | Being | Role; free?: true; noConcentration?: true; levelUp?: Num; reroll?: Num; ignores?: "resist" | "cover" | "immuneAsResist"; attack?: "advantage"; max?: true; affects?: Num; dc?: Num; save?: Ability; /** Вложить наложенное сейчас и выпустить потом: again({ stored: true }). */ store?: true; /** Сработает только на следующем ходу, если отдать ещё одно действие. */ delay?: true }
  | ({ do: "item"; how: "drink" | "make" | "drop" | "take" | "give" | "catch" | "throw" | "call" | "wear" | "takeOff" | "draw" | "stow" | "enchant" | "destroy" | "repair" | "fire" | "ignite" | "douse" | "unattune" | "use" | "stick" | "corrode" | "tunnel" | "pierce" | "unlock" | "reshape" | "capsize";
      within?: Zone | "this"; penalty?: Num; limit?: Num; range?: Num; cube?: Num; allCarried?: true; copy?: "seenMundane"; check?: Check; hit?: readonly Step[]; what?: Item | Weapon | Thing<"armor"> | "held" | "arm" | "weapons" | "this" | "armor" | "shield" | "corpse" | "ammo" | "any"; count?: Num; lasts?: Lasts; also?: readonly Mod[];
      body?: Zone["body"]; ends?: readonly Event[]; parts?: readonly Part[]; holds?: SpellFilter; like?: Choice; oneHanded?: true; } & ItemLimits & To)
  | { do: "table"; die: Num; rows: readonly { readonly repeat?: true; readonly to: number; readonly name: string; readonly do: readonly Step[]; readonly check?: Check; readonly at?: At; readonly orElse?: readonly Step[] }[] }
  // Ветвление, не механика
  | { do: "when"; if: readonly Cond[]; then: readonly Step[]; otherwise?: readonly Step[] } | { do: "try"; check: Check; at?: At; then: readonly Step[]; otherwise?: readonly Step[]; anyway?: readonly Step[] } | { do: "later"; on: Event; then: readonly Step[] } | { do: "each"; at: At; then: readonly Step[] } | { do: "pick"; afterAction?: true; by?: "gm" | Role; from: readonly { readonly option: Option; readonly do: readonly Step[] }[] }
  | { do: "learn"; what: string } | { do: "tell"; text: string };
export interface Form extends Thing<"form"> { readonly bodyOf?: Role; readonly race?: import("./things.js").Race | Choice; readonly subrace?: Option; readonly mods: readonly Mod[]; readonly parts: readonly Part[]; readonly size?: Size; readonly ac?: Num; readonly hp?: Num; /** Числа и действия нового тела вместо своих. */ readonly whole?: true; readonly turn?: "myTurn" | "own"; readonly under?: "gm" | "me" | "itself"; readonly keeps?: readonly (Ability | "hp" | "hitDice" | "mind" | "gear" | "speech" | "skills" | "features" | "wearable")[]; readonly ends?: readonly Event[]; readonly extend?: readonly import("./time.js").Cost[]; readonly cast?: false; readonly from?: { one?: readonly Creature[]; types?: readonly CreatureType[]; maxCr?: Num; maxSize?: Size; seen?: true; noFly?: true; noSwim?: true } }
export const form = (f: Omit<Form, "kind" | "mods" | "parts"> & Partial<Pick<Form, "mods" | "parts">>): Form => ({ kind: "form", mods: [], parts: [], ...f });
/** Своё существо умения: спутник, дух, пушка. Числа — выражениями от хозяина. */
export type Being = Thing<"being"> & ({ readonly bodiless: true; readonly ac?: never; readonly hp?: never }
  | { readonly bodiless?: false; readonly ac: Num; readonly hp: Num }) & {
  readonly size?: Size; readonly type?: CreatureType; readonly speed?: Partial<Record<Way, Num>>; readonly scores?: readonly [Num, Num, Num, Num, Num, Num]; readonly mods?: readonly Mod[]; readonly parts?: readonly Part[]; readonly like?: Creature }
/** Любое существо книги по отбору: fromBook({ types: [types.beast], maxCr: 2 }). by: "gm" — выбирает ГМ. */
export interface FromBook { readonly kind: "fromBook"; readonly types?: readonly CreatureType[]; readonly kinds?: readonly Kind[]; readonly notKinds?: readonly Kind[]; readonly maxCr?: Num; readonly minCr?: Num; readonly maxSize?: Size; readonly by?: "gm" }
export const fromBook = (f: Omit<FromBook, "kind">): FromBook => ({ kind: "fromBook", ...f });
type BeingSpec<T> = T extends Being ? Omit<T, "kind"> : never;
export const being = (b: BeingSpec<Being>): Being => ({ kind: "being", ...b });

/** 1. Урон. "blow" — тот же вид, что у удара. */
/** Теряет хиты: это не урон, сопротивление, порог и временные хиты не помогают. */ export const loseHp = (n: Num, to?: Role): Step => ({ do: "damage", n, type: "loss", flat: true, ...(to ? { to } : {}) });
export const damage = (n: Num, type: DamageType | Choice | "blow", more: Omit<Extract<Step, { do: "damage" }>, "do" | "n" | "type"> = {}): Step => ({ do: "damage", n, type, ...more });
/** Без костей: хиты до нуля, смерть, уничтожение. */ export const kill = (how: "zero" | "dead" | "destroyed", to?: Role): Step => ({ do: "kill", how, ...(to ? { to } : {}) });
/** 2. Лечение. */
export const heal = (n: Num, more: Omit<Extract<Step, { do: "heal" }>, "do" | "n"> = {}): Step => ({ do: "heal", n, ...more });
export const tempHp = (n: Num, to?: Role, more: { lasts?: Lasts } = {}): Step => ({ do: "heal", n, temp: true, ...(to ? { to } : {}), ...more });
/** Мёртвый оживает с таким числом хитов. */ export const revive = (n: Num, to?: Role): Step => ({ do: "heal", n, revives: true, ...(to ? { to } : {}) });
export const stabilize = (to?: Role): Step => ({ do: "heal", n: 0, stabilize: true, ...(to ? { to } : {}) });
/** 3. Повесить эффект. Без to — на цель части. */
export const apply = (what: Effect | Choice, lasts?: Lasts, more: Omit<Extract<Step, { do: "apply" }>, "do" | "what" | "lasts"> = {}): Step => ({ do: "apply", what, ...(lasts ? { lasts } : {}), ...more });
/** 4. Снять. "this" — сам этот эффект. */
export const end = (what: Extract<Step, { do: "end" }>["what"], more: Omit<Extract<Step, { do: "end" }>, "do" | "what"> = {}): Step => ({ do: "end", what, ...more });
export const endThis: Step = { do: "end", what: ["this"] };
/** 5. Переместить. Без to — цель части. */
export const move = (how: Extract<Step, { do: "move" }>["how"], feetOf: Extract<Step, { do: "move" }>["feet"], more: Omit<Extract<Step, { do: "move" }>, "do" | "how" | "feet"> = {}): Step => ({ do: "move", how, feet: feetOf, ...more });
/** 6. Место на поле. shift — передвинуть своё. */
export const place = (what: Zone, more: Omit<Extract<Step, { do: "place" }>, "do" | "what"> = {}): Step => ({ do: "place", what, ...more });
export const shift = (what: Zone | "this", feetOf: Num, more: Omit<Extract<Step, { do: "shift" }>, "do" | "what" | "feet"> = {}): Step => ({ do: "shift", what, feet: feetOf, ...more });
/** Убрать из места один участок. */ export const clear = (what: Zone | "this", squareFeet: Num, opts: { fromEnd?: true; /** Участки, по которым прошло заклинание, вместо них встаёт другое место. */ crossed?: true; /** Прежнее место уходит лишь вместе с тем, что его пожирает. */ burns?: true; leaves?: Zone; lasts?: Lasts } = {}): Step =>
  ({ do: "clear", what, square: squareFeet, ...opts });
/** 7. Существо. order — приказ своему. */
export const summon = (what: Being | Creature | Choice | FromBook, more: Omit<Extract<Step, { do: "summon" }>, "do" | "what">): Step => ({ do: "summon", what, ...more });
export const order = (...what: (Act | SkillRef | Part)[]): Step => ({ do: "order", what });
export const dismiss = (what: Being | Creature | Choice | Role | "self"): Step => ({ do: "dismiss", what });
/** 8. Другое тело целиком. */
export const transform = (what: Form | Creature | Choice | "offered", lasts?: Lasts, to?: Role): Step => ({ do: "form", what, ...(lasts ? { lasts } : {}), ...(to ? { to } : {}) });
/** 9. Поправить бросок, на который откликнулась часть. */
export const bendRoll = (change: Omit<Extract<Step, { do: "roll" }>, "do">): Step => ({ do: "roll", ...change });
/** 10. Поправить урон или лечение, на которые откликнулась часть. */
export const bendDamage = (change: Omit<Extract<Step, { do: "harm" }>, "do">): Step => ({ do: "harm", ...change });
/** 11. Прервать или сменить цель. */
export const stop = (what: Extract<Step, { do: "stop" }>["what"], more: Omit<Extract<Step, { do: "stop" }>, "do" | "what"> = {}): Step => ({ do: "stop", what, ...more });
/** 12. Вернуть или отнять ресурс. */
export const gain = (what: Extract<Step, { do: "gain" }>["what"], n: Num | "all" = 1, upTo?: Num, to?: Role): Step => ({ do: "gain", what, n, ...(upTo === undefined ? {} : { upTo }), ...(to ? { to } : {}) });
export const lose = (what: Extract<Step, { do: "lose" }>["what"], n: Num | "all" = 1, to?: Role): Step => ({ do: "lose", what, n, ...(to ? { to } : {}) });
/** 13. Исполнить готовое: действие, другое умение, заклинание. who — кто исполняет, если не вы. */
export const again = (what: Act | SkillRef | SpellFilter | Choice | readonly (Act | SkillRef | SpellFilter | Choice)[], more: Omit<Extract<Step, { do: "again" }>, "do" | "what"> = {}): Step => ({ do: "again", what: Array.isArray(what) ? what : [what as Act], ...more });
/** 14. Изменить своё заклинание, пока оно накладывается. */
export const bendSpell = (change: Omit<Extract<Step, { do: "spell" }>, "do">): Step => ({ do: "spell", ...change });
/** 15. Предмет. */
export const itemStep = (how: Extract<Step, { do: "item" }>["how"], what?: Extract<Step, { do: "item" }>["what"], more: Omit<Extract<Step, { do: "item" }>, "do" | "how" | "what"> = {}): Step => ({ do: "item", how, ...(what ? { what } : {}), ...more });
/** 16. Случайный исход. to — по какое число включительно эта строка. */
export const table = (die: Num, rows: Extract<Step, { do: "table" }>["rows"]): Step => ({ do: "table", die, rows });

/** Ветка: если верно — одно, иначе другое. */ export const when = (conds: readonly Cond[], then: readonly Step[], otherwise?: readonly Step[]): Step => ({ do: "when", if: conds, then, ...(otherwise ? { otherwise } : {}) });
/** Ещё один бросок внутри. then и otherwise — как do и orElse у части. */ export const attempt = (check: Check, then: readonly Step[], otherwise?: readonly Step[], more: { at?: At; anyway?: readonly Step[] } = {}): Step => ({ do: "try", check, then, ...(otherwise ? { otherwise } : {}), ...more });
/** Один раз потом, в этот момент. */ export const later = (onWhat: Event, ...then: Step[]): Step => ({ do: "later", on: onWhat, then });
/** То же с другими целями. */ export const each = (whom: At, ...then: Step[]): Step => ({ do: "each", at: whom, then });
/** Игрок выбирает одно. */ export const pickOne = (...fromWhat: { option: Option; do: readonly Step[] }[]): Step => ({ do: "pick", from: fromWhat });
/** При исходе, который выбирает мастер, варианты остаются такими же. */
/** Одно решение после всех целей, в том числе при промахах. */
export const pickAfter = (...from: Parameters<typeof pickOne>): Step => ({ do: "pick", afterAction: true, from });
export const gmPick = (...from: Parameters<typeof pickOne>): Step => ({ do: "pick", by: "gm", from });
/** Стол показывает хозяину этот факт. */ export const learn = (what: string): Step => ({ do: "learn", what });
/** Слова для ГМа там, где правило оставляет решение ему. Последнее средство, каждое место на счету. */ export const tell = (text: string): Step => ({ do: "tell", text });
/** Роль по умолчанию для шагов. */ export const defaultTo: Role = target;
export type { Expr, Pool };
/** Записать результат броска для отыгрыша без изменения характеристик. */
export const recordRoll = (what: Extract<Step, { do: "record" }>["what"], n: Num, more: { oddNegative?: true } = {}): Step => ({ do: "record", what, n, ...more });
export const pickBy = (by: Role, ...from: Parameters<typeof pickOne>): Step => ({ do: "pick", by, from });
