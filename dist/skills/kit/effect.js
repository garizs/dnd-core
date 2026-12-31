const effect = (sort) => ({ id, name, mods = [], parts = [], with: more = [], ends = [], needs = [], ...rest }) => ({ kind: "effect", sort, id, name, mods, parts, with: more, ends, needs, ...rest });
export const buff = effect("buff"), debuff = effect("debuff"), state = effect("state");
export const zone = ({ id, name, shape, mods = [], parts = [], ends = [], ...rest }) => ({ kind: "zone", id, name, shape, mods, parts, ends, ...rest });
const st = (id, name, of) => ({ kind: "stat", id, name, ...(of ? { of } : {}) });
export const stats = {
    hp: st("hp", "Хиты"), weight: st("weight", "Вес"), lockDc: st("lock-dc", "Вскрыть замок"), breakDc: st("break-dc", "Сломать"), ac: st("ac", "КД"), attack: st("attack", "броски атаки"), damage: st("damage", "урон"), saves: st("saves", "все спасброски"), checks: st("checks", "все проверки"),
    save: (of) => st("save", "спасбросок", of), check: (of) => st("check", "проверка", of), passive: (of) => st("passive", "пассивный навык", of), score: (of) => st("score", "значение", of),
    initiative: st("initiative", "инициатива"), maxHp: st("max-hp", "максимум хитов"), concentration: st("concentration", "спасбросок концентрации"), death: st("death", "спасбросок от смерти"),
    reach: st("reach", "досягаемость"), size: st("size", "размер"), cover: st("cover", "укрытие"), spellDc: st("spell-dc", "сложность заклинаний"), spellAttack: st("spell-attack", "атака заклинаниями"),
    castRange: st("cast-range", "дистанция заклинаний"), healing: st("healing", "получаемое лечение"), prof: st("prof", "бонус мастерства"), carry: st("carry", "грузоподъёмность"), reactions: st("reactions", "реакций в раунд"),
    /** Атаки по носителю. */ incoming: st("incoming", "атаки по нему"),
};
const when = (conds) => conds.length ? { if: conds } : {};
/** Свой способ посчитать КД: из доступных берётся лучший, щит и прибавки идут сверху. acBase(sum(10, mod(dex), mod(con)), not(wearing(armorKinds.any))) */
export const acBase = (n, ...conds) => ({ m: "acBase", n, ...when(conds) });
/** Бонус мастерства удваивается, а не складывается ещё раз. */
export const expert = (what, ...conds) => ({ m: "expert", what, ...when(conds) });
/** Число: num(stats.ac, 2). Последними — условия. */
export const num = (what, n, ...conds) => ({ m: "num", what, by: "add", n, ...when(conds) });
export const setTo = (what, n, ...conds) => ({ m: "num", what, by: "set", n, ...when(conds) });
/** Не меньше стольких. Для броска — «1–9 на к20 считаются за 10»: floorDie. */
export const noLess = (what, n, ...conds) => ({ m: "num", what, by: "min", n, ...when(conds) });
export const noMore = (what, n, ...conds) => ({ m: "num", what, by: "max", n, ...when(conds) });
export const multiply = (what, n, ...conds) => ({ m: "num", what, by: "times", n, ...when(conds) });
export const adv = (what, ...conds) => ({ m: "adv", what, mode: "advantage", ...when(conds) });
export const dis = (what, ...conds) => ({ m: "adv", what, mode: "disadvantage", ...when(conds) });
export const autoFail = (what, ...conds) => ({ m: "autoFail", what, ...when(conds) });
export const autoSucceed = (what, ...conds) => ({ m: "autoSucceed", what, ...when(conds) });
export const resist = (to, ...conds) => ({ m: "guard", how: "resist", to, ...when(conds) });
export const immuneDamage = (to, ...conds) => ({ m: "guard", how: "immune", to, ...when(conds) });
export const weakTo = (to, ...conds) => ({ m: "guard", how: "weak", to, ...when(conds) });
/** Невосприимчивость к состояниям, эффектам или явлениям. */
export const immuneTo = (to, ...conds) => ({ m: "immune", to, ...when(conds) });
/** Убавляет каждый полученный урон. */ export const soak = (n, ...conds) => ({ m: "soak", n, ...when(conds) });
/** Успех спасброска — ноль урона вместо половины, провал — половина. */ export const evade = (ability, ...conds) => ({ m: "evade", ability, ...when(conds) });
export const speed = (n, way = "walk", ...conds) => ({ m: "speed", way, by: "add", n, ...when(conds) });
export const speedSet = (n, way = "all", ...conds) => ({ m: "speed", way, by: "set", n, ...when(conds) });
export const speedTimes = (n, way = "all", ...conds) => ({ m: "speed", way, by: "times", n, ...when(conds) });
/** Даёт вид движения: gains("fly", 60), gains("swim", "walk"). */ export const gains = (way, n, ...conds) => ({ m: "speed", way, by: "min", n, ...when(conds) });
export const ignore = (what, ...conds) => ({ m: "ignore", what, ...when(conds) });
/** Труднопроходимая местность. */ export const difficult = (...conds) => ({ m: "difficult", ...when(conds) });
/** Каждый фут стоит стольких: costly(4). */ export const costly = (times, ...conds) => ({ m: "costly", times, ...when(conds) });
/** Эти эффекты не действуют, но и не кончаются, пока висит этот. */ export const pause = (what, ...conds) => ({ m: "pause", what, ...when(conds) });
/** Внутри места или ауры действует это состояние. */ export const has = (what, ...conds) => ({ m: "has", what, ...when(conds) });
export const fallSpeed = (feet, ...conds) => ({ m: "fallSpeed", feet, ...when(conds) });
export const jump = (by, n, ...conds) => ({ m: "jump", by, n, ...when(conds) });
/** Только прыжок в длину или только в высоту. */ export const jumpOnly = (which, by, n, ...conds) => ({ m: "jump", by, n, which, ...when(conds) });
/** Видит не дальше стольких футов. */ export const sightUpTo = (feet, ...conds) => ({ m: "sightUpTo", feet, ...when(conds) });
export const senseMore = (is, feet, ...conds) => ({ m: "sense", is, feet, add: true, ...when(conds) });
export const lightTimes = (n, ...conds) => ({ m: "lightTimes", n, ...when(conds) });
export const breathing = (medium, ...conds) => ({ m: "breathing", medium, ...when(conds) });
export const breathFor = (lasts, ...conds) => ({ m: "breath", lasts, ...when(conds) });
export const proficient = (what, ...conds) => ({ m: "proficient", what, ...when(conds) });
export const sense = (is, feet, ...conds) => ({ m: "sense", is, feet, ...when(conds) });
/** Яркий свет и ещё столько же тусклого дальше. */ export const light = (bright, dim, ...conds) => ({ m: "light", bright, dim, ...when(conds) });
export const dark = (magicalDark, ...conds) => ({ m: "dark", ...(magicalDark ? { magical: true } : {}), ...when(conds) });
export const obscured = (how, ...conds) => ({ m: "obscured", how, ...when(conds) });
/** Спрятан от тех, чья пассивная Внимательность ниже броска. PHB 177. */ export const hiddenFrom = (beats) => ({ m: "unseen", beats });
/** Невидим. */ export const unseen = (...conds) => ({ m: "unseen", ...when(conds) });
/** Не может быть невидимым и не получает от этого пользы. */ export const revealed = (...conds) => ({ m: "revealed", ...when(conds) });
/** Этот знает, где носитель. */ export const located = (to, ...conds) => ({ m: "located", to, ...when(conds) });
export const hideIn = (where, ...conds) => ({ m: "hideIn", where, ...when(conds) });
/** Видит и слышит глазами этого существа. */ export const through = (who, ...conds) => ({ m: "through", who, ...when(conds) });
/** Чем и как бьёт: weapon([blows.unarmed], { die: d(1, 4) }). */
export const weapon = (which, change, ...conds) => ({ m: "weapon", which, ...change, ...when(conds) });
/** Атак в действии Атака. */ export const attacks = (n, ...conds) => ({ m: "attacks", n, ...when(conds) });
export const extraReactions = (forAct, n, ...conds) => ({ m: "extraReaction", for: forAct, n, ...when(conds) });
export const extraReaction = (forAct, ...conds) => ({ m: "extraReaction", for: forAct, ...when(conds) });
/** Управление: за носителя решает ГМ, игрок (тогда of — чей), правило (steps) или случай (steps с table). */
export const control = (by, more = {}, ...conds) => ({ m: "control", by, ...more, ...when(conds) });
export const ban = (what, to, ...conds) => ({ m: "ban", what, ...(to ? { to } : {}), ...when(conds) });
/** Может только это. */ export const only = (acts, n, ...conds) => ({ m: "only", acts, ...(n ? { n } : {}), ...when(conds) });
export const must = (what, ...conds) => ({ m: "must", do: what, ...when(conds) });
/** Или действие, или бонусное. */ export const oneOf = (...what) => ({ m: "oneOf", what });
/** Улучшает другое умение, эффект, место или число с именем. */
export const tune = (what, to, ...conds) => ({ m: "tune", what, to, ...when(conds) });
/** Аура вокруг носителя: те же влияния для тех, кто рядом. */
export const aura = (feet, who, mods, ...conds) => ({ m: "aura", feet, who, mods, ...when(conds) });
/** Редкие постоянные влияния без чисел. */
/** Рывок: ещё одна скорость на передвижение (PHB 192). */ export const dashes = { m: "dash" };
export const crawl = { m: "crawl" }, ghost = { m: "ghost" }, waterWalk = { m: "waterWalk" }, ceiling = { m: "ceiling" }, silence = { m: "silence" }, healMax = { m: "healMax" };
export const lifted = (feet) => ({ m: "lifted", feet }), away = (to, shape, ...conds) => ({ m: "away", to, ...(shape ? { shape } : {}), ...when(conds) });
export const focus = (cls, item, ...conds) => ({ m: "focus", cls, item, ...when(conds) });
/** Падение: урон меньше на столько, "none" — множитель 0. */ export const fallLess = (by, ...conds) => ({ m: "fall", by, ...when(conds) });
/** Хиты не падают ниже. */ export const keepsHp = (at, ...conds) => ({ m: "keepsHp", at, ...when(conds) });
/** Урон получает и он. */ export const share = (withWhom, ...conds) => ({ m: "share", with: withWhom, ...when(conds) });
/** Удары носителя наносят половину. */ export const attacksHalf = (...conds) => ({ m: "attacksHalf", ...when(conds) });
export const revealedForm = (...conds) => ({ m: "revealedForm", ...when(conds) });
export const carried = (by, ...conds) => ({ m: "carried", by, ...when(conds) });
export const totalCover = { m: "totalCover" };
export const climbOnly = { m: "climbOnly" };
export const hearingThrough = (item, ...conds) => ({ m: "hearingThrough", item, ...when(conds) });
export const telepathy = (who, range, ...conds) => ({ m: "telepathy", who, range, ...when(conds) });
export const dimmer = (...conds) => ({ m: "dimmer", ...when(conds) });
export const audible = (feet, ...conds) => ({ m: "audible", feet, ...when(conds) });
export const retainStats = (of, ...which) => ({ m: "retainStats", of, which });
export const sunlight = (bright, dim, ...conds) => ({ m: "light", bright, dim, sun: true, ...when(conds) });
export const proficientArmor = (...what) => ({ m: "proficientArmor", what });
/** На успешном спасброске без урона. Провал сохраняет обычную цену. */
export const noHalf = (...conds) => ({ m: "evade", ability: "any", onlySuccess: true, ...when(conds) });
export const commonLanguage = (withWhom, ...conds) => ({ m: "commonLanguage", with: withWhom, ...when(conds) });
export const acrossPlanes = (a, b, ...conds) => ({ m: "acrossPlanes", a, b, ...when(conds) });
export const freezeOthers = { m: "freezeOthers" };
