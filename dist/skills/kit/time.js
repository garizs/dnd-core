const how = (id, name) => ({ kind: "how", id, name });
/** Действие. */ export const action = how("action", "действие");
/** Бонусное действие. */ export const bonus = how("bonus", "бонусное действие");
/** Реакция. */ export const reaction = how("react", "реакция");
/** Игрок решает, но экономику не тратит. */ export const free = how("free", "по желанию");
/** Само, спрашивать нечего. */ export const auto = how("auto", "само");
/** Постоянно, пока выполнены условия. */ export const always = how("always", "постоянно");
/** Время берётся у выбранного при росте заклинания, включая его повод для реакции. */
export const asSpell = how("spell", "как у заклинания");
/** Дольше хода: long(minutes(10)). */ export const long = (lasts) => ({ kind: "long", lasts });
// ── Моменты ──
/** Порядок моментов одного удара и одного заклинания задан здесь, а не в умениях. */
export const moments = [
    "initiative", "roundStart", "turnStart",
    "declare", // выбрал действие или цель, ничего ещё не брошено
    "attackNext", // перед выбором цели отдельного удара
    "cast", // накладывает заклинание: здесь отвечает «Контрзаклинание»
    "targeted", // стал целью
    "attack", // бросает атаку, кость ещё не выпала
    "attackRolled", // кость выпала, исход ещё не объявлен
    "hit", "miss", // исход известен, урона ещё нет
    "damageRolled", // кости урона выпали, хиты ещё не сняты
    "hurt", // урон получен
    "taken", // удар разобран целиком: хиты уже сняты, даже если часть урона или весь он не прошёл
    "dropped", // хиты упали до нуля
    "died",
    "struck", "undone", "acted", "spent", "hurtBy",
    "check", "checkRolled", "save", "saveRolled", "saveFailed", "saveMade",
    "casted", // заклинание сработало
    "used", // совершил действие или применил умение
    "beforeHeal", "healRolled", "healed", "stabilized", "worn", "drunk", "wind", "disturbed", "quiet", "beforeDanger", "destroyed", "reachedThrough", "triggered", "affected", "overlaps", "moved", "entered", "left", "leavesReach", "near", "fell", "touched",
    "applied", "ended", "instantDeath", "ending", "applying", "checkFailed", "released", "doused", "contact", "shifted", "summoned", "leavesRadius", "landed",
    "moveStart", "moveEnd", "entersReach", "turnEnd", "shortRest", "longRest", "dawn", "night", "time",
];
const event = (at, by, to, more = {}) => ({ kind: "event", at, by, ...(to ? { to } : {}), ...more });
const everyone = { kind: "side", id: "anyone", name: "любое существо" };
/** Момент. Первый — виновник (roles.actor), второй — пострадавший (roles.victim). Последним можно дать условия. */
export const on = {
    /** Бросил инициативу, начался бой. */ initiative: (who) => event("initiative", who),
    turnStart: (who, ...conds) => event("turnStart", who, undefined, conds.length ? { if: conds } : {}),
    turnEnd: (who, ...conds) => event("turnEnd", who, undefined, conds.length ? { if: conds } : {}),
    /** Определённый счёт инициативы в раунде. */ count: (n) => event("roundStart", everyone, undefined, { feet: n }),
    declared: (who, what, ...conds) => event("declare", who, undefined, { what, if: conds }),
    attackNext: (who, what, ...conds) => event("attackNext", who, undefined, { what, if: conds }),
    /** Конец атаки, после всех последствий попадания или промаха. */
    struck: (by, to, ...conds) => event("struck", by, to, { if: conds }),
    /** Успешно сорвал или прекратил отдельное заклинание. */
    undone: (by, ...conds) => event("undone", by, undefined, { if: conds }),
    /** Завершил действие с такой ценой. Без отбора — любое действие, бонусное действие или реакцию. */
    acted: (who, ...how) => event("acted", who, undefined, { how }),
    /** Выбрал цель удара или заклинания, ничего не брошено. */ targeted: (by, to, ...conds) => event("targeted", by, to, { if: conds }),
    /** Бросает атаку: ещё можно дать преимущество или помеху. */ attack: (by, to, ...conds) => event("attack", by, to, { if: conds }),
    /** Кость атаки выпала, исход не объявлен. */ attackRolled: (by, to, ...conds) => event("attackRolled", by, to, { if: conds }),
    /** Попал: ещё до урона. */ hit: (by, to, ...conds) => event("hit", by, to, { if: conds }),
    miss: (by, to, ...conds) => event("miss", by, to, { if: conds }),
    /** Кости урона выпали, хиты ещё не сняты: здесь прибавляют и убавляют. */ damage: (by, to, ...conds) => event("damageRolled", by, to, { if: conds }),
    /** Источник и пострадавший после снятия хитов. */ hurtBy: (by, to, ...conds) => event("hurtBy", by, to, { if: conds }),
    /** Подвергся урону: хиты уже сняты, а защита от самого вида урона не мешает. */ taken: (by, to, ...conds) => event("taken", by, to, { if: conds }),
    spent: (who, pool, ...conds) => event("spent", who, undefined, { what: pool, if: conds }),
    hurt: (who, ...conds) => event("hurt", who, undefined, { if: conds }),
    /** Хиты упали до нуля, но существо ещё не упало. by — кто довёл. */ dropped: (who, by, ...conds) => event("dropped", who, by, { if: conds }),
    died: (who, by, ...conds) => event("died", who, by, { if: conds }),
    /** Бросает проверку. */ check: (who, ...conds) => event("check", who, undefined, { if: conds }),
    checkFailed: (who, ...conds) => event("checkFailed", who, undefined, { if: conds }),
    instantDeath: (who, ...conds) => event("instantDeath", who, undefined, { if: conds }),
    ending: (who, ...conds) => event("ending", who, undefined, { if: conds }),
    applying: (by, to, what, ...conds) => event("applying", by, to, { ...(what ? { what } : {}), if: conds }),
    contact: (who, ...conds) => event("contact", who, undefined, { if: conds }),
    shifted: (...conds) => event("shifted", { kind: "side", id: "anyone", name: "любое существо" }, undefined, { if: conds }),
    released: (who, ...conds) => event("released", who, undefined, { if: conds }),
    checkRolled: (who, ...conds) => event("checkRolled", who, undefined, { if: conds }),
    save: (who, ...conds) => event("save", who, undefined, { if: conds }),
    saveRolled: (who, ...conds) => event("saveRolled", who, undefined, { if: conds }),
    saveFailed: (who, ...conds) => event("saveFailed", who, undefined, { if: conds }),
    saveMade: (who, ...conds) => event("saveMade", who, undefined, { if: conds }),
    /** Накладывает: заклинание ещё можно изменить или сорвать. */ cast: (who, ...conds) => event("cast", who, undefined, { if: conds }),
    /** Заклинание сработало. */ casted: (who, ...conds) => event("casted", who, undefined, { if: conds }),
    /** Совершил действие или применил умение: on.used(me, acts.attack). */ used: (who, what, ...conds) => event("used", who, undefined, { what, if: conds }),
    /** Перед броском лечения. Учесть известные прибавки и максимум в плане. */
    beforeHeal: (by, to, ...conds) => event("beforeHeal", by, to, { if: conds }),
    /** Кости лечения выпали, хиты ещё не прибавлены: здесь работает bendDamage. */ healing: (by, to, ...conds) => event("healRolled", by, to, { if: conds }),
    /** Это место пересеклось с другим местом или эффектом. */ overlaps: (...conds) => event("overlaps", everyone, undefined, { if: conds }),
    stabilized: (by, to, ...conds) => event("stabilized", by, to, { if: conds }),
    worn: (who, ...conds) => event("worn", who, undefined, { if: conds }),
    drunk: (who, what, by) => event("drunk", who, by, { what }),
    disturbed: (who, feet, disturbance) => event("disturbed", who, undefined, { feet, disturbance }),
    quiet: (who, feet, disturbance) => event("quiet", who, undefined, { feet, disturbance }),
    beforeDanger: (who, ...conds) => event("beforeDanger", who, undefined, { if: conds }),
    destroyed: (who, ...conds) => event("destroyed", who, undefined, { if: conds }),
    reachedThrough: (who, ...conds) => event("reachedThrough", who, undefined, { if: conds }),
    moveEnd: (who, ...conds) => event("moveEnd", who, undefined, { if: conds }),
    triggered: (who) => event("triggered", who),
    affected: (by, to, ...conds) => event("affected", by, to, { if: conds }),
    /** Место накрыл ветер не слабее стольких миль в час. PHB 278, DMG 110: умеренный от 10, сильный от 20. */ wind: (mph) => event("wind", everyone, undefined, { feet: mph }),
    healed: (who, by, ...conds) => event("healed", who, by, { if: conds }),
    moved: (who, ...conds) => event("moved", who, undefined, { if: conds }),
    /** При каждом входе, даже повторном за тот же ход. PHB 276. */
    eachEntry: (who, zone, ...conds) => event("entered", who, undefined, { repeats: true, ...(zone ? { what: zone } : {}), if: conds }),
    /** Впервые за ход вошёл в область. */ entered: (who, zone, ...conds) => event("entered", who, undefined, { ...(zone ? { what: zone } : {}), if: conds }),
    left: (who, zone, ...conds) => event("left", who, undefined, { ...(zone ? { what: zone } : {}), if: conds }),
    /** Выходит из досягаемости того, кто to. */ leavesReach: (who, to, ...conds) => event("leavesReach", who, to, { if: conds }),
    /** Входит в досягаемость того, кто to. */ entersReach: (who, to, ...conds) => event("entersReach", who, to, { if: conds }),
    moveStart: (who, ...conds) => event("moveStart", who, undefined, { if: conds }),
    /** Оказался не дальше стольких футов от того, кто to. */ near: (who, to, feet, ...conds) => event("near", who, to, { feet, if: conds }),
    summoned: (who, ...conds) => event("summoned", who, undefined, { if: conds }),
    leavesRadius: (who, of, feet, ...conds) => event("leavesRadius", who, of, { feet, if: conds }),
    doused: (who, ...conds) => event("doused", who, undefined, { if: conds }),
    landed: (who, ...conds) => event("landed", who, undefined, { if: conds }),
    fell: (who, ...conds) => event("fell", who, undefined, { if: conds }),
    touched: (who, to, ...conds) => event("touched", who, to, { if: conds }),
    /** На него наложили эффект. */ applied: (who, what, ...conds) => event("applied", who, undefined, { ...(what ? { what } : {}), if: conds }),
    /** Эффект на нём кончился. */ ended: (who, what, ...conds) => event("ended", who, undefined, { ...(what ? { what } : {}), if: conds }),
    night: (who) => event("night", who),
    shortRest: (who) => event("shortRest", who), longRest: (who) => event("longRest", who), dawn: (who) => event("dawn", who),
    every: (after) => event("time", { kind: "role", id: "bearer", name: "носитель эффекта" }, undefined, { after, repeats: true }),
    /** Прошло столько времени с начала эффекта. */ passed: (lasts) => ({ kind: "event", at: "time", by: { kind: "role", id: "bearer", name: "носитель эффекта" }, after: lasts }),
};
export const turns = (n, of) => ({ t: "turns", of, n });
export const rounds = (n) => ({ t: "rounds", n }), minutes = (n) => ({ t: "minutes", n });
export const hours = (n) => ({ t: "hours", n }), days = (n) => ({ t: "days", n });
/** До конца текущего хода. */ export const untilTurnEnd = (of) => ({ t: "turn", of, edge: "end", skip: 0 });
/** До начала следующего хода. */ export const untilNextStart = (of) => ({ t: "turn", of, edge: "start", skip: 1 });
/** До конца следующего хода. */ export const untilNextEnd = (of) => ({ t: "turn", of, edge: "end", skip: 1 });
export const concentration = (upTo) => ({ t: "concentration", upTo });
export const untilShortRest = { t: "rest", kind: "short" }, untilLongRest = { t: "rest", kind: "long" }, untilDawn = { t: "dawn" }, forever = { t: "forever" };
/** Пока держится само умение или заклинание, которое это сделало. */ export const untilActionEnd = { t: "action" };
export const whileSpell = { t: "spell" };
/** Пока не закончит начатое перемещение. */ export const whileMoving = (ofWhom) => ({ t: "moving", of: ofWhom });
/** Срок от круга ячейки: bySlot({ 3: concentration(minutes(1)), 5: hours(8) }), порог — последний достигнутый. */ export const bySlot = (steps) => ({ t: "bySlot", steps });
/** Пока верно условие. */ export const asLong = (...conds) => ({ t: "while", if: conds });
/** Что наступит раньше. */ export const sooner = (...of) => ({ t: "either", of });
export const pool = (id, name, max, renew, die, starts) => ({ kind: "pool", id, name, max, renew, ...(die === undefined ? {} : { die }), ...(starts === undefined ? {} : { starts }) });
/** Потратить из запаса. upTo — сколько угодно от n до upTo; число потраченного — of("spent"). */
export const spend = (from, n = 1, upTo, step) => ({ c: "spend", from, n, ...(upTo === undefined ? {} : { upTo }), ...(step === undefined ? {} : { step }) });
/** Ячейка не ниже круга. */ export const slotFrom = (min = 1, max, more = {}) => ({ c: "slot", min, ...(max ? { max } : {}), ...more });
/** Свой счёт применений: uses(prof, "long"), uses(1, "turn"). */
export const uses = (n, renew, per) => ({ c: "uses", n, renew, ...(per ? { per } : {}) });
export const oncePerTurn = uses(1, "turn");
export const hitDice = (n, upTo) => ({ c: "hitDice", n, ...(upTo === undefined ? {} : { upTo }) });
/** Футы своего перемещения. */ export const feet = (n) => ({ c: "feet", n });
/** Вместо одной своей атаки в действии Атака. */ export const oneAttackOf = (of) => ({ c: "attack", of });
/** PHB, стр. 190, 193. Первая манипуляция за ход свободна, следующая требует действия. */
export const interaction = { c: "interaction" };
export const oneAttack = { c: "attack" };
export const actionOf = (who) => ({ c: "actionOf", who });
export const reactionOf = (who) => ({ c: "reactionOf", who });
export const payHp = (n) => ({ c: "hp", n });
export const useUp = (what, n = 1, uses) => ({ c: "item", what, n, ...(uses && { uses }) });
/** Перезарядка 5–6: recharge(5). */ export const recharge = (from, group) => ({ c: "recharge", from, ...(group ? { group } : {}) });
/** Легендарное действие. */ export const legendary = (n) => ({ c: "legendary", n });
/** Одно из двух: either([uses(1, "long")], [slotFrom(3)]). */ export const either = (...of) => ({ c: "either", of });
/** Гасит свой эффект. */ export const endOwn = (what) => ({ c: "end", what });
