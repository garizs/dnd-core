import type { Num } from "./numbers.js";
import type { Class, Item, Role, School, Thing, Who } from "./things.js";
import type { Effect, Zone } from "./effect.js";
import type { Act, SkillRef } from "./acts.js";
import type { Cond } from "./needs.js";
export type How = Thing<"how"> | {
    kind: "long";
    lasts: Lasts;
};
/** Действие. */ export declare const action: Thing<"how">;
/** Бонусное действие. */ export declare const bonus: Thing<"how">;
/** Реакция. */ export declare const reaction: Thing<"how">;
/** Игрок решает, но экономику не тратит. */ export declare const free: Thing<"how">;
/** Само, спрашивать нечего. */ export declare const auto: Thing<"how">;
/** Постоянно, пока выполнены условия. */ export declare const always: Thing<"how">;
/** Время берётся у выбранного при росте заклинания, включая его повод для реакции. */
export declare const asSpell: Thing<"how">;
/** Дольше хода: long(minutes(10)). */ export declare const long: (lasts: Lasts) => How;
/** Порядок моментов одного удара и одного заклинания задан здесь, а не в умениях. */
export declare const moments: readonly ["initiative", "roundStart", "turnStart", "declare", "attackNext", "cast", "targeted", "attack", "attackRolled", "hit", "miss", "damageRolled", "hurt", "taken", "dropped", "died", "struck", "undone", "acted", "spent", "hurtBy", "check", "checkRolled", "save", "saveRolled", "saveFailed", "saveMade", "casted", "used", "beforeHeal", "healRolled", "healed", "stabilized", "worn", "drunk", "wind", "disturbed", "quiet", "beforeDanger", "destroyed", "reachedThrough", "triggered", "affected", "overlaps", "moved", "entered", "left", "leavesReach", "near", "fell", "touched", "applied", "ended", "instantDeath", "ending", "applying", "checkFailed", "released", "doused", "contact", "shifted", "summoned", "leavesRadius", "landed", "moveStart", "moveEnd", "entersReach", "turnEnd", "shortRest", "longRest", "dawn", "night", "time"];
export type Moment = typeof moments[number];
export interface Event {
    readonly kind: "event";
    readonly at: Moment; /** Кто это сделал или с кем это случилось. */
    readonly by: Who; /** С кем, если участников двое. */
    readonly to?: Who;
    readonly what?: Effect | Zone | Item | Act | SkillRef | Pool | "possession" | "this";
    readonly how?: readonly How[];
    readonly disturbance?: "brightOrCreature";
    readonly after?: Lasts;
    readonly repeats?: true;
    readonly if?: readonly Cond[];
    readonly feet?: Num;
}
/** Момент. Первый — виновник (roles.actor), второй — пострадавший (roles.victim). Последним можно дать условия. */
export declare const on: {
    /** Бросил инициативу, начался бой. */ readonly initiative: (who: Who) => Event;
    readonly turnStart: (who: Who, ...conds: Cond[]) => Event;
    readonly turnEnd: (who: Who, ...conds: Cond[]) => Event;
    /** Определённый счёт инициативы в раунде. */ readonly count: (n: number) => Event;
    readonly declared: (who: Who, what: Act | SkillRef, ...conds: Cond[]) => Event;
    readonly attackNext: (who: Who, what: Act | SkillRef, ...conds: Cond[]) => Event;
    /** Конец атаки, после всех последствий попадания или промаха. */
    readonly struck: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Успешно сорвал или прекратил отдельное заклинание. */
    readonly undone: (by: Who, ...conds: Cond[]) => Event;
    /** Завершил действие с такой ценой. Без отбора — любое действие, бонусное действие или реакцию. */
    readonly acted: (who: Who, ...how: How[]) => Event;
    /** Выбрал цель удара или заклинания, ничего не брошено. */ readonly targeted: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Бросает атаку: ещё можно дать преимущество или помеху. */ readonly attack: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Кость атаки выпала, исход не объявлен. */ readonly attackRolled: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Попал: ещё до урона. */ readonly hit: (by: Who, to: Who, ...conds: Cond[]) => Event;
    readonly miss: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Кости урона выпали, хиты ещё не сняты: здесь прибавляют и убавляют. */ readonly damage: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Источник и пострадавший после снятия хитов. */ readonly hurtBy: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Подвергся урону: хиты уже сняты, а защита от самого вида урона не мешает. */ readonly taken: (by: Who, to: Who, ...conds: Cond[]) => Event;
    readonly spent: (who: Who, pool: Pool, ...conds: Cond[]) => Event;
    readonly hurt: (who: Who, ...conds: Cond[]) => Event;
    /** Хиты упали до нуля, но существо ещё не упало. by — кто довёл. */ readonly dropped: (who: Who, by?: Who, ...conds: Cond[]) => Event;
    readonly died: (who: Who, by?: Who, ...conds: Cond[]) => Event;
    /** Бросает проверку. */ readonly check: (who: Who, ...conds: Cond[]) => Event;
    readonly checkFailed: (who: Who, ...conds: Cond[]) => Event;
    readonly instantDeath: (who: Who, ...conds: Cond[]) => Event;
    readonly ending: (who: Who, ...conds: Cond[]) => Event;
    readonly applying: (by: Who, to: Who, what?: Effect | "possession", ...conds: Cond[]) => Event;
    readonly contact: (who: Who, ...conds: Cond[]) => Event;
    readonly shifted: (...conds: Cond[]) => Event;
    readonly released: (who: Who, ...conds: Cond[]) => Event;
    readonly checkRolled: (who: Who, ...conds: Cond[]) => Event;
    readonly save: (who: Who, ...conds: Cond[]) => Event;
    readonly saveRolled: (who: Who, ...conds: Cond[]) => Event;
    readonly saveFailed: (who: Who, ...conds: Cond[]) => Event;
    readonly saveMade: (who: Who, ...conds: Cond[]) => Event;
    /** Накладывает: заклинание ещё можно изменить или сорвать. */ readonly cast: (who: Who, ...conds: Cond[]) => Event;
    /** Заклинание сработало. */ readonly casted: (who: Who, ...conds: Cond[]) => Event;
    /** Совершил действие или применил умение: on.used(me, acts.attack). */ readonly used: (who: Who, what: Act | SkillRef | Effect, ...conds: Cond[]) => Event;
    /** Перед броском лечения. Учесть известные прибавки и максимум в плане. */
    readonly beforeHeal: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Кости лечения выпали, хиты ещё не прибавлены: здесь работает bendDamage. */ readonly healing: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Это место пересеклось с другим местом или эффектом. */ readonly overlaps: (...conds: Cond[]) => Event;
    readonly stabilized: (by: Who, to: Who, ...conds: Cond[]) => Event;
    readonly worn: (who: Who, ...conds: Cond[]) => Event;
    readonly drunk: (who: Who, what: Item, by?: Who) => Event;
    readonly disturbed: (who: Who, feet: Num, disturbance: "brightOrCreature") => Event;
    readonly quiet: (who: Who, feet: Num, disturbance: "brightOrCreature") => Event;
    readonly beforeDanger: (who: Who, ...conds: Cond[]) => Event;
    readonly destroyed: (who: Who, ...conds: Cond[]) => Event;
    readonly reachedThrough: (who: Who, ...conds: Cond[]) => Event;
    readonly moveEnd: (who: Who, ...conds: Cond[]) => Event;
    readonly triggered: (who: Who) => Event;
    readonly affected: (by: Who, to: Who, ...conds: Cond[]) => Event;
    /** Место накрыл ветер не слабее стольких миль в час. PHB 278, DMG 110: умеренный от 10, сильный от 20. */ readonly wind: (mph: number) => Event;
    readonly healed: (who: Who, by?: Who, ...conds: Cond[]) => Event;
    readonly moved: (who: Who, ...conds: Cond[]) => Event;
    /** При каждом входе, даже повторном за тот же ход. PHB 276. */
    readonly eachEntry: (who: Who, zone?: Zone, ...conds: Cond[]) => Event;
    /** Впервые за ход вошёл в область. */ readonly entered: (who: Who, zone?: Zone, ...conds: Cond[]) => Event;
    readonly left: (who: Who, zone?: Zone | "this", ...conds: Cond[]) => Event;
    /** Выходит из досягаемости того, кто to. */ readonly leavesReach: (who: Who, to: Who, ...conds: Cond[]) => Event;
    /** Входит в досягаемость того, кто to. */ readonly entersReach: (who: Who, to: Who, ...conds: Cond[]) => Event;
    readonly moveStart: (who: Who, ...conds: Cond[]) => Event;
    /** Оказался не дальше стольких футов от того, кто to. */ readonly near: (who: Who, to: Who, feet: Num, ...conds: Cond[]) => Event;
    readonly summoned: (who: Who, ...conds: Cond[]) => Event;
    readonly leavesRadius: (who: Who, of: Who, feet: Num, ...conds: Cond[]) => Event;
    readonly doused: (who: Who, ...conds: Cond[]) => Event;
    readonly landed: (who: Who, ...conds: Cond[]) => Event;
    readonly fell: (who: Who, ...conds: Cond[]) => Event;
    readonly touched: (who: Who, to?: Who, ...conds: Cond[]) => Event;
    /** На него наложили эффект. */ readonly applied: (who: Who, what?: Effect, ...conds: Cond[]) => Event;
    /** Эффект на нём кончился. */ readonly ended: (who: Who, what?: Effect | Zone, ...conds: Cond[]) => Event;
    readonly night: (who: Who) => Event;
    readonly shortRest: (who: Who) => Event;
    readonly longRest: (who: Who) => Event;
    readonly dawn: (who: Who) => Event;
    readonly every: (after: Lasts) => Event;
    /** Прошло столько времени с начала эффекта. */ readonly passed: (lasts: Lasts) => Event & {
        after: Lasts;
    };
};
export type Lasts = {
    t: "turns";
    of: Role;
    n: Num;
} | {
    t: "rounds" | "minutes" | "hours" | "days";
    n: Num;
} | {
    t: "turn";
    of: Role;
    edge: "start" | "end"; /** 0 — текущий ход, 1 — следующий. */
    skip: 0 | 1;
} | {
    t: "concentration";
    upTo: Lasts;
} | {
    t: "rest";
    kind: "short" | "long";
} | {
    t: "dawn";
} | {
    t: "forever";
} | {
    t: "leave";
} | {
    t: "while";
    if: readonly Cond[];
} | {
    t: "either";
    of: readonly Lasts[];
} | {
    t: "spell";
} | {
    t: "action";
} | {
    t: "moving";
    of: Role;
} | {
    t: "bySlot";
    steps: Readonly<Record<number, Lasts>>;
};
export declare const turns: (n: Num, of: Role) => Lasts;
export declare const rounds: (n: Num) => Lasts, minutes: (n: Num) => Lasts;
export declare const hours: (n: Num) => Lasts, days: (n: Num) => Lasts;
/** До конца текущего хода. */ export declare const untilTurnEnd: (of: Role) => Lasts;
/** До начала следующего хода. */ export declare const untilNextStart: (of: Role) => Lasts;
/** До конца следующего хода. */ export declare const untilNextEnd: (of: Role) => Lasts;
export declare const concentration: (upTo: Lasts) => Lasts;
export declare const untilShortRest: Lasts, untilLongRest: Lasts, untilDawn: Lasts, forever: Lasts;
/** Пока держится само умение или заклинание, которое это сделало. */ export declare const untilActionEnd: Lasts;
export declare const whileSpell: Lasts;
/** Пока не закончит начатое перемещение. */ export declare const whileMoving: (ofWhom: Role) => Lasts;
/** Срок от круга ячейки: bySlot({ 3: concentration(minutes(1)), 5: hours(8) }), порог — последний достигнутый. */ export declare const bySlot: (steps: Readonly<Record<number, Lasts>>) => Lasts;
/** Пока верно условие. */ export declare const asLong: (...conds: Cond[]) => Lasts;
/** Что наступит раньше. */ export declare const sooner: (...of: Lasts[]) => Lasts;
export type Renew = "attack" | "action" | "day" | "effect" | "turn" | "ownTurn" | "round" | "short" | "long" | "dawn" | "initiative" | "week" | "never";
export interface Pool extends Thing<"pool"> {
    readonly sharedWith?: Pool;
    readonly max: Num;
    readonly renew: Renew; /** Кость запаса: «кость превосходства». */
    readonly die?: Num; /** Сколько в нём сразу, если не полный: запас, который копят делом, начинается с нуля. */
    readonly starts?: Num;
}
export declare const pool: (id: string, name: string, max: Num, renew: Renew, die?: Num, starts?: Num) => Pool;
export type Cost = {
    c: "spend";
    from: Pool;
    n: Num;
    upTo?: Num;
    step?: number;
} | {
    c: "slot";
    min: number;
    max?: number;
    school?: School;
    cls?: Class;
} | {
    c: "uses";
    n: Num;
    renew: Renew; /** Отдельный счёт на каждое существо или на каждый вариант. */
    per?: "target" | "option" | "cast" | "effect";
} | {
    c: "hitDice";
    n: Num;
    upTo?: Num;
} | {
    c: "feet";
    n: Num | "half" | "all";
} | {
    c: "interaction";
} | {
    c: "attack";
    of?: SkillRef;
} | {
    c: "reactionOf" | "actionOf" | "bonusOf";
    who: Role;
} | {
    c: "hp";
    n: Num;
} | {
    c: "consume";
    n?: Num;
} | {
    c: "item";
    what: Thing;
    n: Num; /** В одной вещи столько применений: тратятся они, а не сама вещь. */
    uses?: number;
} | {
    c: "exhaustion";
    n: Num;
} | {
    c: "recharge";
    from: number;
    group?: Pool;
} | {
    c: "legendary";
    n: number;
} | {
    c: "either";
    of: readonly Cost[][];
} | {
    c: "end";
    what: Effect | "this";
};
/** Потратить из запаса. upTo — сколько угодно от n до upTo; число потраченного — of("spent"). */
export declare const spend: (from: Pool, n?: Num, upTo?: Num, step?: number) => Cost;
/** Ячейка не ниже круга. */ export declare const slotFrom: (min?: number, max?: number, more?: {
    cls?: Class;
    school?: School;
}) => Cost;
/** Свой счёт применений: uses(prof, "long"), uses(1, "turn"). */
export declare const uses: (n: Num, renew: Renew, per?: Extract<Cost, {
    c: "uses";
}>["per"]) => Cost;
export declare const oncePerTurn: Cost;
export declare const hitDice: (n: Num, upTo?: Num) => Cost;
/** Футы своего перемещения. */ export declare const feet: (n: Num | "half" | "all") => Cost;
/** Вместо одной своей атаки в действии Атака. */ export declare const oneAttackOf: (of: SkillRef) => Cost;
/** PHB, стр. 190, 193. Первая манипуляция за ход свободна, следующая требует действия. */
export declare const interaction: Cost;
export declare const oneAttack: Cost;
export declare const actionOf: (who: Role) => Cost;
export declare const reactionOf: (who: Role) => Cost;
export declare const payHp: (n: Num) => Cost;
export declare const useUp: (what: Thing, n?: Num, uses?: number) => Cost;
/** Перезарядка 5–6: recharge(5). */ export declare const recharge: (from: number, group?: Pool) => Cost;
/** Легендарное действие. */ export declare const legendary: (n: number) => Cost;
/** Одно из двух: either([uses(1, "long")], [slotFrom(3)]). */ export declare const either: (...of: Cost[][]) => Cost;
/** Гасит свой эффект. */ export declare const endOwn: (what: Effect | "this") => Cost;
