// Моменты, сроки и цена.
import type { Num } from "./numbers.js";
import type { Class, Item, Role, School, Side, Thing, Who } from "./things.js";
import type { Effect, Zone } from "./effect.js";
import type { Act, SkillRef } from "./acts.js";
import type { Cond } from "./needs.js";

// ── Кто и когда запускает ──
export type How = Thing<"how"> | { kind: "long"; lasts: Lasts };
const how = (id: string, name: string): Thing<"how"> => ({ kind: "how", id, name });
/** Действие. */ export const action = how("action", "действие");
/** Бонусное действие. */ export const bonus = how("bonus", "бонусное действие");
/** Реакция. */ export const reaction = how("react", "реакция");
/** Игрок решает, но экономику не тратит. */ export const free = how("free", "по желанию");
/** Само, спрашивать нечего. */ export const auto = how("auto", "само");
/** Постоянно, пока выполнены условия. */ export const always = how("always", "постоянно");
/** Время берётся у выбранного при росте заклинания, включая его повод для реакции. */
export const asSpell = how("spell", "как у заклинания");
/** Дольше хода: long(minutes(10)). */ export const long = (lasts: Lasts): How => ({ kind: "long", lasts });

// ── Моменты ──
/** Порядок моментов одного удара и одного заклинания задан здесь, а не в умениях. */
export const moments = [
  "initiative", "roundStart", "turnStart",
  "declare",        // выбрал действие или цель, ничего ещё не брошено
  "attackNext",     // перед выбором цели отдельного удара
  "cast",           // накладывает заклинание: здесь отвечает «Контрзаклинание»
  "targeted",       // стал целью
  "attack",         // бросает атаку, кость ещё не выпала
  "attackRolled",   // кость выпала, исход ещё не объявлен
  "hit", "miss",    // исход известен, урона ещё нет
  "damageRolled",   // кости урона выпали, хиты ещё не сняты
  "hurt",           // урон получен
  "taken",          // удар разобран целиком: хиты уже сняты, даже если часть урона или весь он не прошёл
  "dropped",        // хиты упали до нуля
  "died",
  "struck", "undone", "acted", "spent", "hurtBy",
  "check", "checkRolled", "save", "saveRolled", "saveFailed", "saveMade",
  "casted",         // заклинание сработало
  "used",           // совершил действие или применил умение
  "beforeHeal", "healRolled", "healed", "stabilized", "worn", "drunk", "wind", "disturbed", "quiet", "beforeDanger", "destroyed", "reachedThrough", "triggered", "affected", "overlaps", "moved", "entered", "left", "leavesReach", "near", "fell", "touched",
  "applied", "ended", "instantDeath", "ending", "applying", "checkFailed", "released", "doused", "contact", "shifted", "summoned", "leavesRadius", "landed",
  "moveStart", "moveEnd", "entersReach", "turnEnd", "shortRest", "longRest", "dawn", "night", "time",
] as const;
export type Moment = typeof moments[number];
export interface Event { readonly kind: "event"; readonly at: Moment; /** Кто это сделал или с кем это случилось. */ readonly by: Who; /** С кем, если участников двое. */ readonly to?: Who;
  readonly what?: Effect | Zone | Item | Act | SkillRef | Pool | "possession" | "this"; readonly how?: readonly How[]; readonly disturbance?: "brightOrCreature"; readonly after?: Lasts; readonly repeats?: true; readonly if?: readonly Cond[]; readonly feet?: Num }
const event = (at: Moment, by: Who, to?: Who, more: Partial<Event> = {}): Event => ({ kind: "event", at, by, ...(to ? { to } : {}), ...more });
const everyone: Side = { kind: "side", id: "anyone", name: "любое существо" };
/** Момент. Первый — виновник (roles.actor), второй — пострадавший (roles.victim). Последним можно дать условия. */
export const on = {
  /** Бросил инициативу, начался бой. */ initiative: (who: Who) => event("initiative", who),
  turnStart: (who: Who, ...conds: Cond[]) => event("turnStart", who, undefined, conds.length ? { if: conds } : {}),
  turnEnd: (who: Who, ...conds: Cond[]) => event("turnEnd", who, undefined, conds.length ? { if: conds } : {}),
  /** Определённый счёт инициативы в раунде. */ count: (n: number) => event("roundStart", everyone, undefined, { feet: n }),
  declared: (who: Who, what: Act | SkillRef, ...conds: Cond[]) => event("declare", who, undefined, { what, if: conds }),
  attackNext: (who: Who, what: Act | SkillRef, ...conds: Cond[]) => event("attackNext", who, undefined, { what, if: conds }),
  /** Конец атаки, после всех последствий попадания или промаха. */
  struck: (by: Who, to: Who, ...conds: Cond[]) => event("struck", by, to, { if: conds }),
  /** Успешно сорвал или прекратил отдельное заклинание. */
  undone: (by: Who, ...conds: Cond[]) => event("undone", by, undefined, { if: conds }),
  /** Завершил действие с такой ценой. Без отбора — любое действие, бонусное действие или реакцию. */
  acted: (who: Who, ...how: How[]) => event("acted", who, undefined, { how }),
  /** Выбрал цель удара или заклинания, ничего не брошено. */ targeted: (by: Who, to: Who, ...conds: Cond[]) => event("targeted", by, to, { if: conds }),
  /** Бросает атаку: ещё можно дать преимущество или помеху. */ attack: (by: Who, to: Who, ...conds: Cond[]) => event("attack", by, to, { if: conds }),
  /** Кость атаки выпала, исход не объявлен. */ attackRolled: (by: Who, to: Who, ...conds: Cond[]) => event("attackRolled", by, to, { if: conds }),
  /** Попал: ещё до урона. */ hit: (by: Who, to: Who, ...conds: Cond[]) => event("hit", by, to, { if: conds }),
  miss: (by: Who, to: Who, ...conds: Cond[]) => event("miss", by, to, { if: conds }),
  /** Кости урона выпали, хиты ещё не сняты: здесь прибавляют и убавляют. */ damage: (by: Who, to: Who, ...conds: Cond[]) => event("damageRolled", by, to, { if: conds }),
  /** Источник и пострадавший после снятия хитов. */ hurtBy: (by: Who, to: Who, ...conds: Cond[]) => event("hurtBy", by, to, { if: conds }),
  /** Подвергся урону: хиты уже сняты, а защита от самого вида урона не мешает. */ taken: (by: Who, to: Who, ...conds: Cond[]) => event("taken", by, to, { if: conds }),
  spent: (who: Who, pool: Pool, ...conds: Cond[]) => event("spent", who, undefined, { what: pool, if: conds }),
  hurt: (who: Who, ...conds: Cond[]) => event("hurt", who, undefined, { if: conds }),
  /** Хиты упали до нуля, но существо ещё не упало. by — кто довёл. */ dropped: (who: Who, by?: Who, ...conds: Cond[]) => event("dropped", who, by, { if: conds }),
  died: (who: Who, by?: Who, ...conds: Cond[]) => event("died", who, by, { if: conds }),
  /** Бросает проверку. */ check: (who: Who, ...conds: Cond[]) => event("check", who, undefined, { if: conds }),
  checkFailed: (who: Who, ...conds: Cond[]) => event("checkFailed", who, undefined, { if: conds }),
  instantDeath: (who: Who, ...conds: Cond[]) => event("instantDeath", who, undefined, { if: conds }),
  ending: (who: Who, ...conds: Cond[]) => event("ending", who, undefined, { if: conds }),
  applying: (by: Who, to: Who, what?: Effect | "possession", ...conds: Cond[]) => event("applying", by, to, { ...(what ? { what } : {}), if: conds }),
  contact: (who: Who, ...conds: Cond[]) => event("contact", who, undefined, { if: conds }),
  shifted: (...conds: Cond[]) => event("shifted", { kind: "side", id: "anyone", name: "любое существо" }, undefined, { if: conds }),
  released: (who: Who, ...conds: Cond[]) => event("released", who, undefined, { if: conds }),
  checkRolled: (who: Who, ...conds: Cond[]) => event("checkRolled", who, undefined, { if: conds }),
  save: (who: Who, ...conds: Cond[]) => event("save", who, undefined, { if: conds }),
  saveRolled: (who: Who, ...conds: Cond[]) => event("saveRolled", who, undefined, { if: conds }),
  saveFailed: (who: Who, ...conds: Cond[]) => event("saveFailed", who, undefined, { if: conds }),
  saveMade: (who: Who, ...conds: Cond[]) => event("saveMade", who, undefined, { if: conds }),
  /** Накладывает: заклинание ещё можно изменить или сорвать. */ cast: (who: Who, ...conds: Cond[]) => event("cast", who, undefined, { if: conds }),
  /** Заклинание сработало. */ casted: (who: Who, ...conds: Cond[]) => event("casted", who, undefined, { if: conds }),
  /** Совершил действие или применил умение: on.used(me, acts.attack). */ used: (who: Who, what: Act | SkillRef | Effect, ...conds: Cond[]) => event("used", who, undefined, { what, if: conds }),
  /** Перед броском лечения. Учесть известные прибавки и максимум в плане. */
  beforeHeal: (by: Who, to: Who, ...conds: Cond[]) => event("beforeHeal", by, to, { if: conds }),
  /** Кости лечения выпали, хиты ещё не прибавлены: здесь работает bendDamage. */ healing: (by: Who, to: Who, ...conds: Cond[]) => event("healRolled", by, to, { if: conds }),
  /** Это место пересеклось с другим местом или эффектом. */ overlaps: (...conds: Cond[]) => event("overlaps", everyone, undefined, { if: conds }),
  stabilized: (by: Who, to: Who, ...conds: Cond[]) => event("stabilized", by, to, { if: conds }),
  worn: (who: Who, ...conds: Cond[]) => event("worn", who, undefined, { if: conds }),
  drunk: (who: Who, what: Item, by?: Who) => event("drunk", who, by, { what }),
  disturbed: (who: Who, feet: Num, disturbance: "brightOrCreature") => event("disturbed", who, undefined, { feet, disturbance }),
  quiet: (who: Who, feet: Num, disturbance: "brightOrCreature") => event("quiet", who, undefined, { feet, disturbance }),
  beforeDanger: (who: Who, ...conds: Cond[]) => event("beforeDanger", who, undefined, { if: conds }),
  destroyed: (who: Who, ...conds: Cond[]) => event("destroyed", who, undefined, { if: conds }),
  reachedThrough: (who: Who, ...conds: Cond[]) => event("reachedThrough", who, undefined, { if: conds }),
  moveEnd: (who: Who, ...conds: Cond[]) => event("moveEnd", who, undefined, { if: conds }),
  triggered: (who: Who) => event("triggered", who),
  affected: (by: Who, to: Who, ...conds: Cond[]) => event("affected", by, to, { if: conds }),
  /** Место накрыл ветер не слабее стольких миль в час. PHB 278, DMG 110: умеренный от 10, сильный от 20. */ wind: (mph: number) => event("wind", everyone, undefined, { feet: mph }),
  healed: (who: Who, by?: Who, ...conds: Cond[]) => event("healed", who, by, { if: conds }),
  moved: (who: Who, ...conds: Cond[]) => event("moved", who, undefined, { if: conds }),
  /** При каждом входе, даже повторном за тот же ход. PHB 276. */
  eachEntry: (who: Who, zone?: Zone, ...conds: Cond[]) => event("entered", who, undefined, { repeats:true, ...(zone ? { what: zone } : {}), if: conds }),
  /** Впервые за ход вошёл в область. */ entered: (who: Who, zone?: Zone, ...conds: Cond[]) => event("entered", who, undefined, { ...(zone ? { what: zone } : {}), if: conds }),
  left: (who: Who, zone?: Zone | "this", ...conds: Cond[]) => event("left", who, undefined, { ...(zone ? { what: zone } : {}), if: conds }),
  /** Выходит из досягаемости того, кто to. */ leavesReach: (who: Who, to: Who, ...conds: Cond[]) => event("leavesReach", who, to, { if: conds }),
  /** Входит в досягаемость того, кто to. */ entersReach: (who: Who, to: Who, ...conds: Cond[]) => event("entersReach", who, to, { if: conds }),
  moveStart: (who: Who, ...conds: Cond[]) => event("moveStart", who, undefined, { if: conds }),
  /** Оказался не дальше стольких футов от того, кто to. */ near: (who: Who, to: Who, feet: Num, ...conds: Cond[]) => event("near", who, to, { feet, if: conds }),
  summoned: (who: Who, ...conds: Cond[]) => event("summoned", who, undefined, { if: conds }),
  leavesRadius: (who: Who, of: Who, feet: Num, ...conds: Cond[]) => event("leavesRadius", who, of, { feet, if: conds }),
  doused: (who: Who, ...conds: Cond[]) => event("doused", who, undefined, { if: conds }),
  landed: (who: Who, ...conds: Cond[]) => event("landed", who, undefined, { if: conds }),
  fell: (who: Who, ...conds: Cond[]) => event("fell", who, undefined, { if: conds }),
  touched: (who: Who, to?: Who, ...conds: Cond[]) => event("touched", who, to, { if: conds }),
  /** На него наложили эффект. */ applied: (who: Who, what?: Effect, ...conds: Cond[]) => event("applied", who, undefined, { ...(what ? { what } : {}), if: conds }),
  /** Эффект на нём кончился. */ ended: (who: Who, what?: Effect | Zone, ...conds: Cond[]) => event("ended", who, undefined, { ...(what ? { what } : {}), if: conds }),
  night: (who: Who) => event("night", who),
  shortRest: (who: Who) => event("shortRest", who), longRest: (who: Who) => event("longRest", who), dawn: (who: Who) => event("dawn", who),
  every: (after: Lasts) => event("time", { kind: "role", id: "bearer", name: "носитель эффекта" }, undefined, { after, repeats: true }),
  /** Прошло столько времени с начала эффекта. */ passed: (lasts: Lasts) => ({ kind: "event", at: "time", by: { kind: "role", id: "bearer", name: "носитель эффекта" } as Role, after: lasts }) as Event & { after: Lasts },
} as const;

// ── Сроки ──
export type Lasts =
  | { t: "turns"; of: Role; n: Num }
  | { t: "rounds" | "minutes" | "hours" | "days"; n: Num } | { t: "turn"; of: Role; edge: "start" | "end"; /** 0 — текущий ход, 1 — следующий. */ skip: 0 | 1 }
  | { t: "concentration"; upTo: Lasts } | { t: "rest"; kind: "short" | "long" } | { t: "dawn" } | { t: "forever" } | { t: "leave" } | { t: "while"; if: readonly Cond[] } | { t: "either"; of: readonly Lasts[] } | { t: "spell" } | { t: "action" } | { t: "moving"; of: Role } | { t: "bySlot"; steps: Readonly<Record<number, Lasts>> };
export const turns = (n: Num, of: Role): Lasts => ({ t: "turns", of, n });
export const rounds = (n: Num): Lasts => ({ t: "rounds", n }), minutes = (n: Num): Lasts => ({ t: "minutes", n });
export const hours = (n: Num): Lasts => ({ t: "hours", n }), days = (n: Num): Lasts => ({ t: "days", n });
/** До конца текущего хода. */ export const untilTurnEnd = (of: Role): Lasts => ({ t: "turn", of, edge: "end", skip: 0 });
/** До начала следующего хода. */ export const untilNextStart = (of: Role): Lasts => ({ t: "turn", of, edge: "start", skip: 1 });
/** До конца следующего хода. */ export const untilNextEnd = (of: Role): Lasts => ({ t: "turn", of, edge: "end", skip: 1 });
export const concentration = (upTo: Lasts): Lasts => ({ t: "concentration", upTo });
export const untilShortRest: Lasts = { t: "rest", kind: "short" }, untilLongRest: Lasts = { t: "rest", kind: "long" }, untilDawn: Lasts = { t: "dawn" }, forever: Lasts = { t: "forever" };
/** Пока держится само умение или заклинание, которое это сделало. */ export const untilActionEnd: Lasts = { t: "action" };
export const whileSpell: Lasts = { t: "spell" };
/** Пока не закончит начатое перемещение. */ export const whileMoving = (ofWhom: Role): Lasts => ({ t: "moving", of: ofWhom });
/** Срок от круга ячейки: bySlot({ 3: concentration(minutes(1)), 5: hours(8) }), порог — последний достигнутый. */ export const bySlot = (steps: Readonly<Record<number, Lasts>>): Lasts => ({ t: "bySlot", steps });
/** Пока верно условие. */ export const asLong = (...conds: Cond[]): Lasts => ({ t: "while", if: conds });
/** Что наступит раньше. */ export const sooner = (...of: Lasts[]): Lasts => ({ t: "either", of });

// ── Цена, кроме экономики ──
export type Renew = "attack" | "action" | "day" | "effect" | "turn" | "ownTurn" | "round" | "short" | "long" | "dawn" | "initiative" | "week" | "never";
export interface Pool extends Thing<"pool"> { /** Ведём один остаток по наибольшему максимуму доступных запасов. */ readonly sharedWith?: Pool; readonly max: Num; readonly renew: Renew; /** Кость запаса: «кость превосходства». */ readonly die?: Num; /** Сколько в нём сразу, если не полный: запас, который копят делом, начинается с нуля. */ readonly starts?: Num }
export const pool = (id: string, name: string, max: Num, renew: Renew, die?: Num, starts?: Num): Pool => ({ kind: "pool", id, name, max, renew, ...(die === undefined ? {} : { die }), ...(starts === undefined ? {} : { starts }) });
export type Cost =
  | { c: "spend"; from: Pool; n: Num; upTo?: Num; step?: number } | { c: "slot"; min: number; max?: number; school?: School; cls?: Class }
  | { c: "uses"; n: Num; renew: Renew; /** Отдельный счёт на каждое существо или на каждый вариант. */ per?: "target" | "option" | "cast" | "effect" }
  | { c: "hitDice"; n: Num; upTo?: Num } | { c: "feet"; n: Num | "half" | "all" } | { c: "interaction" } | { c: "attack"; of?: SkillRef } | { c: "reactionOf" | "actionOf" | "bonusOf"; who: Role } | { c: "hp"; n: Num }
  | { c: "consume"; n?: Num } | { c: "item"; what: Thing; n: Num; /** В одной вещи столько применений: тратятся они, а не сама вещь. */ uses?: number } | { c: "exhaustion"; n: Num } | { c: "recharge"; from: number; group?: Pool } | { c: "legendary"; n: number } | { c: "either"; of: readonly Cost[][] } | { c: "end"; what: Effect | "this" };
/** Потратить из запаса. upTo — сколько угодно от n до upTo; число потраченного — of("spent"). */
export const spend = (from: Pool, n: Num = 1, upTo?: Num, step?: number): Cost => ({ c: "spend", from, n, ...(upTo === undefined ? {} : { upTo }), ...(step === undefined ? {} : { step }) });
/** Ячейка не ниже круга. */ export const slotFrom = (min = 1, max?: number, more: { cls?: Class; school?: School } = {}): Cost => ({ c: "slot", min, ...(max ? { max } : {}), ...more });
/** Свой счёт применений: uses(prof, "long"), uses(1, "turn"). */
export const uses = (n: Num, renew: Renew, per?: Extract<Cost, { c: "uses" }>["per"]): Cost => ({ c: "uses", n, renew, ...(per ? { per } : {}) });
export const oncePerTurn: Cost = uses(1, "turn");
export const hitDice = (n: Num, upTo?: Num): Cost => ({ c: "hitDice", n, ...(upTo === undefined ? {} : { upTo }) });
/** Футы своего перемещения. */ export const feet = (n: Num | "half" | "all"): Cost => ({ c: "feet", n });
/** Вместо одной своей атаки в действии Атака. */ export const oneAttackOf = (of: SkillRef): Cost => ({ c: "attack", of });
/** PHB, стр. 190, 193. Первая манипуляция за ход свободна, следующая требует действия. */
export const interaction: Cost = { c: "interaction" };
export const oneAttack: Cost = { c: "attack" };
export const actionOf = (who: Role): Cost => ({ c: "actionOf", who });
export const reactionOf = (who: Role): Cost => ({ c: "reactionOf", who });
export const payHp = (n: Num): Cost => ({ c: "hp", n });
export const useUp = (what: Thing, n: Num = 1, uses?: number): Cost => ({ c: "item", what, n, ...(uses && { uses }) });
/** Перезарядка 5–6: recharge(5). */ export const recharge = (from: number, group?: Pool): Cost => ({ c: "recharge", from, ...(group ? { group } : {}) });
/** Легендарное действие. */ export const legendary = (n: number): Cost => ({ c: "legendary", n });
/** Одно из двух: either([uses(1, "long")], [slotFrom(3)]). */ export const either = (...of: Cost[][]): Cost => ({ c: "either", of });
/** Гасит свой эффект. */ export const endOwn = (what: Effect | "this"): Cost => ({ c: "end", what });
