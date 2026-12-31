import { me, target, victim } from "./things.js";
/** На существе висит эффект или состояние: active(rage), active(conditions.prone, target). */
export const active = (what, who = me) => ({ if: "active", what, who });
/** То же, но повесил именно я. */
export const mine = (what, who = target) => ({ if: "active", what, who, mine: true });
/** На нём что-то, повешенное этим умением или заклинанием. */ export const under = (what, who = target, byMe) => ({ if: "under", what, who, ...(byMe ? { mine: true } : {}) });
/** Стоит внутри места. "this" — самого этого места. */
export const inside = (zone, who = victim, whole) => ({ if: "inside", zone, who, ...(whole ? { whole } : {}) });
/** Моё место на поле сейчас стоит. */
export const placed = (zone) => ({ if: "placed", zone });
export const isType = (who, ...of) => ({ if: "type", who, of });
/** Тип — тот, что выбран: isTypeOf(target, wardedType). */ export const isTypeOf = (who, of) => ({ if: "type", who, of });
/** Род: isKind(target, kinds.demon). */ export const isKind = (who, ...of) => ({ if: "kind", who, of });
/** Именно это существо из книги. */ export const isOne = (who, ...of) => ({ if: "isOne", who, of });
/** Каким способом сдвинулся: сам, силой или телепортом. */ export const movedBy = (way) => ({ if: "movedBy", way });
/** Урон магический, чем бы его ни нанесли. */ export const magicDamage = { if: "magicDamage" };
/** Лечение магическое: заклинание, зелье, предмет. */ export const magicHealing = { if: "magicHealing" };
/** Был застигнут врасплох в этом бою, даже если его ход уже прошёл. */ export const wasSurprised = (who) => ({ if: "wasSurprised", who });
export const sizeUpTo = (who, max) => ({ if: "size", who, max });
export const sizeFrom = (who, min) => ({ if: "size", who, min });
/** Крупнее меня не больше чем на over категорий. */
export const sizeVs = (who, over, than = me) => ({ if: "sizeVs", who, than, over });
export const hpIs = (who, at) => ({ if: "hp", who, at });
export const hpUpTo = (who, n) => ({ if: "hpUpTo", who, n });
export const maxHpUpTo = (who, n) => ({ if: "maxHpUpTo", who, n });
export const speedFrom = (who, n) => ({ if: "speedFrom", who, n });
export const everyFeet = (n, who = victim) => ({ if: "everyFeet", who, n });
export const hpFrom = (who, n) => ({ if: "hpFrom", who, n });
/** Показатель опасности. */
export const crUpTo = (who, n) => ({ if: "crUpTo", who, n });
export const scoreUpTo = (who, ability, max) => ({ if: "score", who, ability, max });
export const scoreFrom = (who, ability, min) => ({ if: "score", who, ability, min });
export const speedZero = (who) => ({ if: "speedZero", who });
/** Носит любой из этих доспехов: wearing(armors.spiked), wearing(armorKinds.heavy). */
export const wearing = (...what) => ({ if: "wears", who: me, what });
export const wears = (who, ...what) => ({ if: "wears", who, what });
/** Держит в руках любое из этого: оружие, вещь, щит, оружие с таким свойством. */
export const holdingProficient = (...what) => ({ if: "holds", who: me, proficient: true, what });
export const holdsAs = (who, as, ...what) => ({ if: "holds", who, what, as });
export const holding = (...what) => ({ if: "holds", who: me, what });
export const holds = (who, ...what) => ({ if: "holds", who, what });
/** Вещь при себе: надета, в руке или в сумке. */ export const carries = (...what) => ({ if: "carries", who: me, what });
/** Предмет надет или в чьих-то руках. */ export const worn = (who) => ({ if: "worn", who });
/** Бросок, эффект или урон вызван этим существом. */ export const causedBy = (who) => ({ if: "causedBy", who });
/** who в досягаемости of с учётом его оружия и прибавок. */ export const inReach = (who, ofWhom = me) => ({ if: "inReach", who, of: ofWhom });
/** Не дальше дальности оружия этого удара. */ export const inRange = (who) => ({ if: "inRange", who });
/** Уже накладывал такое заклинание в этот ход. */ export const castBefore = (is, whenWas = "turn") => ({ if: "castBefore", is, when: whenWas });
/** Видит то, от чего спасается: ловушку, заклинание. */ export const seesCause = (who = me) => ({ if: "seesCause", who });
/** Реакция ещё не потрачена. */ export const hasReaction = (who) => ({ if: "hasReaction", who });
/** Может говорить: не нем и не в тишине. */ export const canSpeak = (who = me) => ({ if: "canSpeak", who });
export const breathes = (who) => ({ if: "breathes", who }), bodiless = (who) => ({ if: "bodiless", who });
/** Невосприимчив к состоянию или виду урона. */ export const isImmune = (who, what) => ({ if: "immuneTo", who, what });
/** Это моё заклинание или умение сейчас действует. */ export const running = (what) => ({ if: "running", what });
/** Призванное или созданное мной сейчас есть на поле. */ export const exists = (what) => ({ if: "exists", what });
/** Удар сделан именно тем предметом, на котором висит этот эффект. */ export const withThis = { if: "withThis" };
/** Путь снаряда, луча или идущего проходит через это место. */ export const crosses = (zone = "this") => ({ if: "crosses", zone });
/** Умер не раньше этого срока: diedWithin(target, minutes(1)). */ export const diedWithin = (who, time) => ({ if: "diedWithin", who, time });
export const onPlane = (who, is) => ({ if: "plane", who, is });
export const attuned = (what) => ({ if: "attuned", what });
export const freeHands = (free) => ({ if: "hands", free });
/** Оружие в одной руке и никакого другого. */
export const soleWeapon = { if: "soleWeapon" };
/** Этот удар — такой, все признаки сразу: blowIs(blows.melee, blows.weapon). */
export const blowIs = (...is) => ({ if: "blow", is });
/** Оружие этого удара — любое из названных или с любым из названных свойств. */
export const armHas = (...has) => ({ if: "arm", has });
export const longRange = { if: "distance", long: true };
export const spellIs = (is) => ({ if: "spell", is });
/** Урон любого из этих видов. */
export const damageIs = (...is) => ({ if: "damage", is });
/** Удар, урон, спасбросок или эффект вызван именно этим. "this" — этим же умением или эффектом, "used" — тем заклинанием или умением, на которое откликнулась эта часть. */
export const from = (...what) => ({ if: "from", what });
/** who не дальше feet от of. */
export const within = (feet, who, of = me) => ({ if: "within", feet, who, of });
export const beyond = (feet, who, of = me) => ({ if: "beyond", feet, who, of });
export const sees = (who, what, more = {}) => ({ if: "sees", who, what, ...more });
export const hears = (who, what) => ({ if: "hears", who, what });
export const touches = (who, what) => ({ if: "touches", who, what });
export const hidden = (who, fromWhom) => ({ if: "hidden", who, from: fromWhom });
const about = (state) => (who) => ({ if: state, who });
/** Дееспособен. */ export const able = about("able");
export const conscious = about("conscious"), surprised = about("surprised"), mounted = about("mounted"), airborne = about("airborne"), underwater = about("underwater"), inWater = about("inWater");
/** Ни один враг не видит его ясно: можно прятаться (PHB 177). */ export const outOfSight = about("outOfSight");
/** Ещё не ходил в этом бою. */ export const notActed = about("notActed");
/** Согласен. */ export const willing = about("willing");
export const concentrating = (who, is) => ({ if: "concentrating", who, ...(is ? { is } : {}) });
export const dead = about("dead"), spellTarget = about("spellTarget"), heldBy = about("heldBy"), suppressed = about("suppressed");
export const tempHpFrom = (what, who = me) => ({ if: "tempHpFrom", what, who });
export const terrainCause = (is, more = {}) => ({ if: "terrainCause", is, ...more });
export const sameGround = (is, who, whom) => ({ if: "sameGround", is, who, with: whom });
export const summonedBy = (who, whom = me) => ({ if: "summonedBy", who, with: whom });
export const coveredObject = about("coveredObject");
export const numberFrom = (n, min) => ({ if: "numberFrom", n, min });
export const riding = (who, mount) => ({ if: "riding", who, with: mount });
export const inInventory = about("inInventory");
export const carriedBy = about("carriedBy"), againstRole = about("againstRole");
export const roomFor = (who, what, capacity) => ({ if: "room", who, what, capacity });
export const armMadeOf = (material) => ({ if: "armMaterial", material });
export const hasMouth = about("hasMouth"), hasLanguage = about("hasLanguage");
export const weightUpTo = (who, n) => ({ if: "weightUpTo", who, n });
export const nearZone = (zone, feet, who = victim, side) => ({ if: "nearZone", zone, feet, who, ...(side ? { side } : {}) });
export const falling = about("falling");
export const canSmell = about("canSmell");
export const isObject = about("isObject");
export const grapples = (who, whom) => ({ if: "grapples", who, with: whom });
export const changedForm = about("changedForm"), encumbered = about("encumbered"), canSee = about("canSee"), proficientWith = about("proficientWith");
/** Получили один и тот же эффект от одного применения. */
export const linked = (who, withWhom) => ({ if: "linked", who, with: withWhom });
export const samePlane = (who, withWhom = me) => ({ if: "samePlane", who, with: withWhom });
export const hasSense = (who, is, from) => ({ if: "sense", who, is, ...(from ? { from } : {}) });
export const reliesOn = (is) => ({ if: "relies", is });
export const maintains = (what) => ({ if: "maintains", what });
export const holdingOnly = (...what) => ({ if: "onlyHolds", what });
export const dealtUpTo = (n) => ({ if: "dealtUpTo", n });
export const spentThisTurn = (pool, how) => ({ if: "spentThisTurn", pool, ...(how ? { how } : {}) });
/** Призван или создан магией. */ export const summonedOne = about("summonedOne");
/** Немагический предмет — not(magical(target)). */ export const magical = about("magical");
export const turnOf = (who) => ({ if: "turnOf", who });
export const myTurn = turnOf(me);
export const firstRound = { if: "round", n: 1 };
/** На броске есть преимущество, есть помеха, нет помехи. */
export const withAdvantage = { if: "mode", is: "advantage" }, withDisadvantage = { if: "mode", is: "disadvantage" }, noDisadvantage = { if: "mode", is: "noDisadvantage" };
/** На к20 выпало от и до. */
export const natural = (fromFace, to = fromFace) => ({ if: "natural", from: fromFace, to });
export const totalFrom = (min) => ({ if: "total", min });
export const critical = { if: "crit" };
/** Бросок уже оказался успешным или провальным. */
export const succeeded = { if: "success" }, failed = { if: "failure" };
/** Проверка или спасбросок именно этой характеристики, навыка или инструмента. */
export const checkOf = (...of) => ({ if: "test", is: "check", of });
export const saveOf = (...of) => ({ if: "test", is: "save", of });
/** Спасбросок от этого состояния, эффекта или вида урона. */
export const saveAgainst = (...against) => ({ if: "test", is: "save", against });
export const deathSave = { if: "test", is: "save", death: true }, concentrationSave = { if: "test", is: "save", concentration: true }, magicSave = { if: "test", is: "save", magic: true };
export const proficientSave = { if: "test", is: "save", proficient: true };
export const proficientCheck = { if: "test", is: "check", proficient: true };
/** В этот ход уже совершил действие или применил умение. */
export const did = (what, who = me, when = "turn") => ({ if: "did", who, what, when });
export const tookDamage = (who, more = {}) => ({ if: "tookDamage", who, when: "turn", ...more });
/** Этот удар или проверка опирается на эту характеристику. */ export const usesAbility = (ability) => ({ if: "uses", ability });
/** Атаковал кого-то из whom в этот ход или с прошлого своего хода. */ export const attacked = (who, whom, whenWas = "turn") => ({ if: "attacked", who, whom, when: whenWas });
/** Прошёл в этот ход не меньше или не больше стольких футов. */
export const movedAtLeast = (min, who = me, straight, toward) => ({ if: "moved", who, min, ...(straight ? { straight } : {}), ...(toward ? { toward } : {}) });
/** Прошёл столько внутри досягаемости of. */ export const movedInReach = (min, who, ofWhom = me) => ({ if: "moved", who, min, inReachOf: ofWhom });
export const movedAtMost = (max, who = me) => ({ if: "moved", who, max });
export const lit = (who, ...is) => ({ if: "light", who, is });
export const ground = (is, who = me) => ({ if: "terrain", is, who });
export const levelFrom = (min, cls) => ({ if: "level", min, ...(cls ? { cls } : {}) });
/** В выборе отмечен любой из этих вариантов. */
export const picked = (choice, ...option) => ({ if: "picked", choice, option });
/** У героя (или у того, кто who) есть другое умение. */ export const knows = (what, who) => ({ if: "knows", what, ...(who ? { who } : {}) });
/** Владеет оружием, которым бьёт. */ export const proficientArm = { if: "proficientArm" };
/** Отойти некуда: каждый шаг перекрыт или ведёт ближе. */ export const cornered = (who) => ({ if: "cornered", who });
export const poolIs = (of, is) => ({ if: "pool", of, is });
/** Рядом с to не дальше feet стоит кто-то из who (не считая его самого). able — дееспособный. */
export const beside = (feet, to, who, more = {}) => ({ if: "beside", feet, to, who, ...more });
export const nobody = (feet, to, who, except) => ({ if: "nobody", feet, to, who, ...(except ? { except } : {}) });
export const same = (a, b) => ({ if: "same", a, b });
export const isSide = (who, is) => ({ if: "side", who, is });
/** Понимает хотя бы один язык говорящего. */ export const understands = (who) => ({ if: "understands", who });
/** Первый раз за ход, раунд, всё время эффекта или одно заклинание. */ export const firstTime = (per) => ({ if: "firstTime", per });
export const covered = (who, fromWhom, is) => ({ if: "covered", who, from: fromWhom, is });
/** У эффекта накоплено не меньше стольких ступеней или костей. */ export const stacksFrom = (min, ofWhat = "this") => ({ if: "stacks", of: ofWhat, min });
export const not = (of) => ({ if: "not", of });
export const any = (...of) => ({ if: "any", of });
export const both = (...of) => ({ if: "all", of });
/** Чего стол знать не может: решает человек, на кнопке это написано. Последнее средство, каждое такое место на счету. */
export const say = (text) => ({ if: "say", text });
export const singleTarget = { if: "singleTarget" };
export const hasBonus = (who) => ({ if: "hasBonus", ...(who ? { who } : {}) });
export const senseReaches = (who, to, is) => ({ if: "senseReaches", who, to, is });
export const fallUpTo = (n, who = victim) => ({ if: "fallUpTo", who, n });
export const jumpedAtLeast = (n, who = me) => ({ if: "jumpedAtLeast", n, who });
export const noFreeSpace = (n, who = me) => ({ if: "noFreeSpace", n, who });
export const approaching = about("approaching"), inorganic = about("inorganic");
/** Не ближе указанного расстояния, включая равенство. */
export const atDistance = (feet, who, of = me) => ({ if: "atDistance", feet, who, of });
export const buried = about("buried");
export const fullTerm = { if: "fullTerm" };
export const metamagicUsed = { if: "metamagicUsed" }, duringRest = { if: "duringRest" }, magicEffect = { if: "magicEffect" };
export const canChangeForm = (who) => ({ if: "canChangeForm", who });
export const heldInHandBy = (who) => ({ if: "heldInHandBy", who });
export const occupied = (who) => ({ if: "occupied", who });
export const isVehicle = (who) => ({ if: "isVehicle", who });
export const madeBy = (who, by) => ({ if: "madeBy", who, by });
export const lost = (item) => ({ if: "lost", item });
export const penetrates = (who, barrier) => ({ if: "penetrates", who, barrier });
export const nearItem = (item, feet) => ({ if: "nearItem", item, feet });
export const breathesIn = (medium, who) => ({ if: "breathesIn", medium, who });
export const awareOf = (who, of) => ({ if: "awareOf", who, of });
export const flammable = (who) => ({ if: "flammable", who });
export const attunedBy = (who) => ({ if: "attunedBy", who });
export const wornBy = (who) => ({ if: "wornBy", who });
export const visitedThisTurn = (who) => ({ if: "visitedThisTurn", who });
export const usingFocus = (what) => ({ if: "usingFocus", what });
export const skillTraining = (who, what, how) => ({ if: "skillTraining", who, what, how });
export const nearGround = (who, is, feet, of) => ({ if: "nearGround", who, is, feet, ...(of ? { of } : {}) });
export const againstWind = (who) => ({ if: "againstWind", who });
export const fits = (who, size) => ({ if: "fits", who, size });
export const isArmor = (who) => ({ if: "isArmor", who });
export const rockLike = { if: "rockLike" };
export const anchored = (who) => ({ if: "anchored", who });
export const hasLegs = (who) => ({ if: "hasLegs", who });
export const remainingMovement = (who, feet) => ({ if: "remainingMovement", who, feet });
export const sameSpecies = (who, other) => ({ if: "sameSpecies", who, other });
export const mundaneAmmo = { if: "mundaneAmmo" }, atNight = { if: "atNight" };
export const isShield = (who) => ({ if: "isShield", who });
export const isWeapon = (who) => ({ if: "isWeapon", who });
export const isEvil = (who) => ({ if: "isEvil", who });
export const violentlyKilled = (who) => ({ if: "violentlyKilled", who });
export const isTree = (who) => ({ if: "isTree", who });
export const intact = (who) => ({ if: "intact", who });
export const isFlesh = (who) => ({ if: "isFlesh", who });
export const insideGround = (who, ...of) => ({ if: "insideGround", who, of });
export const knowsBefore = (what, who = me) => ({ if: "knows", what, who, before: true });
export const isGood = (who) => ({ if: "isGood", who });
export const droppedBy = (type) => ({ if: "droppedBy", type });
export const carriesAt = (who, by) => ({ if: "carriesAt", who, by });
export const madeOfForce = (who) => ({ if: "madeOfForce", who });
export const madeDuring = (what) => ({ if: "madeDuring", what });
