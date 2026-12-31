// Умения барда.
import { able, action, active, actor, acts, adv, again, ally, anyone, apply, around, asLong, at, atLeast, attack, aura, auto, bard, bearer, being, bendDamage, bendRoll, blowIs, blowMod, blows, bonus, books, buff, byLevel, canSpeak, card, cha, checkOf, choice, con, concentration, conditions, creature, d, damage, dead, debuff, dismiss, each, either, end, endOwn, endThis, exhaustion, exists, failed, force, free, friends, from, gain, half, hears, hours, immuneDamage, immuneTo, isImmune, isType, item, itemStep, level, levelFrom, long, magical, me, mine, minus, minutes, mod, move, myTurn, named, not, num, object, of, on, oncePerTurn, option, order, other, passive, pickOne, picked, point, poison, pool, prof, proficientCheck, psychic, reaction, same, save, saveAgainst, saveOf, say, sees, sense, sizeUpTo, sizes, skill, skills, slotFrom, soleWeapon, sooner, source, speed, spellDc, spellIs, spend, stats, sub, sum, summon, summoned, target, tell, tempHp, thunder, times, tune, types, untilNextEnd, untilNextStart, untilShortRest, untilTurnEnd, uses, victim, within, worn } from "../kit/index.js";
import { command } from "../spells/level1.js";
// ── Бард ──
export const inspirationDie = named("bardic-die", "Кость вдохновения", byLevel(bard, { 1: d(1, 6), 5: d(1, 8), 10: d(1, 10) }));
export const inspirations = pool("bardic-inspiration", "Вдохновение барда", atLeast(mod(cha), 1), "long", inspirationDie);
export const inspired = buff({ id: "bardic-inspiration", name: "Вдохновлён", parts: [
        { name: "Бросить кость", how: free, on: [on.checkRolled(bearer), on.attackRolled(bearer, anyone), on.saveRolled(bearer)], cost: [endOwn("this")], do: [bendRoll({ add: inspirationDie })] },
    ] });
export const bardicInspirationD6 = skill({ id: "bardic-inspiration-d6", name: "Вдохновение барда (к6)", from: { cls: bard, level: 1 }, source: { book: books.phb, page: 53 } }, [
    { name: "Вдохновить", how: bonus, cost: [spend(inspirations)], at: creature(60, other, { if: [hears(target, me), not(active(inspired, target))] }), do: [apply(inspired, minutes(10))] },
    // «Источник вдохновения» (5 уровень) в листе — только запись, поэтому запас возвращает короткий отдых здесь.
    { name: "Источник вдохновения", how: auto, on: on.shortRest(me), needs: [levelFrom(5, bard)], do: [gain(inspirations, "all")] },
]);
export const jackOfAllTrades = skill({ id: "jack-of-all-trades", name: "Мастер на все руки", from: { cls: bard, level: 2 }, source: { book: books.phb, page: 54 } }, [passive("Половина мастерства", [num(stats.checks, half(prof), not(proficientCheck))])]);
/** Прибавка к лечению костями хитов на коротком отдыхе: нужна экрану отдыха. */
export const songOfRestDie = named("song-of-rest", "Песнь отдыха", byLevel(bard, { 2: d(1, 6), 9: d(1, 8) }));
export const songOfRestD6 = card({ id: "song-of-rest-d6", name: "Песнь отдыха (к6)", from: { cls: bard, level: 2 }, source: { book: books.phb, page: 54 } });
const countercharming = buff({ id: "countercharm", name: "Контрочарование", needs: [able(me), canSpeak(me)],
    mods: [aura(30, friends, [adv(stats.saves, saveAgainst(conditions.frightened, conditions.charmed), hears(bearer, me))])],
    parts: [{ name: "Прервать", how: free, do: [endThis] }] });
export const countercharm = skill({ id: "countercharm", name: "Контрочарование", from: { cls: bard, level: 6 }, source: { book: books.phb, page: 54 } }, [{ name: "Начать выступление", how: action, do: [apply(countercharming, untilNextEnd(me), { to: me })] }]);
const magicInspired = buff({ id: "magical-inspiration", name: "Магическое вдохновение", parts: [
        { name: "Кость к урону заклинания", how: free, on: on.damage(bearer, anyone, spellIs({ damage: "any" })), do: [bendDamage({ add: inspirationDie }), end([inspired], { to: bearer })] },
        { name: "Кость к лечению заклинанием", how: free, on: on.healing(bearer, anyone, spellIs({ heals: true })), do: [bendDamage({ healMore: inspirationDie }), end([inspired], { to: bearer })] },
    ] });
export const bardMagicalInspiration = skill({ id: "bard-magical-inspiration", name: "Магическое вдохновение", from: { cls: bard, level: 2, selected: true }, source: { book: books.tce, page: 28 } }, [
    { name: "Кость для заклинаний", how: auto, on: on.applied(other, inspired, mine(inspired, victim)), at: at(victim), do: [apply(magicInspired, asLong(mine(inspired, bearer)))] },
]);
// ── Коллегия знаний ──
const cuttingHears = [sees(me, actor), within(60, actor), hears(actor, me), not(isImmune(actor, conditions.charmed))];
export const cuttingWords = skill({ id: "cutting-words", name: "Острое словцо", from: { sub: sub.lore, level: 3 }, source: { book: books.phb, page: 55 } }, [
    { name: "Сбить бросок", how: reaction, on: [on.attackRolled(other, anyone), on.checkRolled(other)], needs: cuttingHears, cost: [spend(inspirations)], do: [bendRoll({ sub: inspirationDie })] },
    { name: "Сбить урон", how: reaction, on: on.damage(other, anyone), needs: cuttingHears, cost: [spend(inspirations)], do: [bendDamage({ less: inspirationDie })] },
]);
// ── Коллегия доблести ──
const valorInspired = buff({ id: "combat-inspiration", name: "Боевое вдохновение", parts: [
        { name: "Кость к урону", how: free, on: on.damage(bearer, anyone, blowIs(blows.weapon)), do: [bendDamage({ add: inspirationDie }), end([inspired], { to: bearer })] },
        { name: "Кость к КД", how: reaction, on: on.attackRolled(anyone, bearer), do: [bendRoll({ addAc: inspirationDie }), end([inspired], { to: bearer })] },
    ] });
export const valorCombatInspiration = skill({ id: "valor-combat-inspiration", name: "Боевое вдохновение", from: { sub: sub.valor, level: 3 }, source: { book: books.phb, page: 54 } }, [
    { name: "Боевая кость", how: auto, on: on.applied(other, inspired, mine(inspired, victim)), at: at(victim), do: [apply(valorInspired, asLong(mine(inspired, bearer)))] },
]);
// ── Коллегия красноречия ──
export const collegeOfEloquenceSilverTongue = card({ id: "college-of-eloquence-silver-tongue", name: "Златоуст", from: { sub: sub.collegeOfEloquence, level: 3 }, source: { book: books.tce, page: 28 } });
const unsettled = debuff({ id: "unsettling-words", name: "Встревожен словами", mods: [num(stats.saves, times(of("power"), -1))], ends: [on.saveRolled(bearer)] });
export const collegeOfEloquenceUnsettlingWords = skill({ id: "college-of-eloquence-unsettling-words", name: "Тревожащие слова", from: { sub: sub.collegeOfEloquence, level: 3 }, source: { book: books.tce, page: 28 } }, [
    { name: "Сбить спасбросок", how: bonus, cost: [spend(inspirations)], at: creature(60, other, { sees: true }), do: [apply(unsettled, untilNextStart(me), { power: inspirationDie })] },
]);
// Цена кости — endOwn("this"); если с ней бросок всё равно провален, цены нет.
export const collegeOfEloquenceUnfailingInspiration = skill({ id: "college-of-eloquence-unfailing-inspiration", name: "Неисчерпаемое вдохновение", from: { sub: sub.collegeOfEloquence, level: 6 }, source: { book: books.tce, page: 28 } }, [passive("Кость не тратится", [tune(inspired, { free: true }, failed)])]);
export const collegeOfEloquenceUniversalSpeech = card({ id: "college-of-eloquence-universal-speech", name: "Универсальная речь", from: { sub: sub.collegeOfEloquence, level: 6 }, source: { book: books.tce, page: 28 } }, { how: action, cost: [either([uses(1, "long")], [slotFrom(1)])] });
// ── Коллегия созидания ──
const potentialMote = buff({ id: "mote-of-potential", name: "Частица потенциала", parts: [
        // Вторая кость вместо первой, если она лучше: добавляем только разницу.
        { name: "Проверка: бросить ещё раз", how: free, on: on.used(bearer, inspired, checkOf()), do: [bendRoll({ add: atLeast(minus(inspirationDie, of("rolled")), 0) })] },
        { name: "Атака: грохот", how: auto, on: on.used(bearer, inspired, blowIs()), at: around(5, anyone, { of: victim, spare: "chosen" }), check: save(con, spellDc), do: [damage(of("rolled"), thunder)] },
        { name: "Спасбросок: защита", how: auto, on: on.used(bearer, inspired, saveOf()), do: [tempHp(atLeast(sum(of("rolled"), mod(cha)), 1), bearer)] },
    ] });
export const collegeOfCreationMoteOfPotential = skill({ id: "college-of-creation-mote-of-potential", name: "Частица потенциала", from: { sub: sub.collegeOfCreation, level: 3 }, source: { book: books.tce, page: 29 } }, [
    { name: "Создать частицу", how: free, on: on.applied(other, inspired, mine(inspired, victim)), at: at(victim), do: [apply(potentialMote, asLong(mine(inspired, bearer)))] },
]);
const createdItem = item("performance-of-creation", "Созданный предмет");
export const collegeOfCreationPerformanceOfCreation = skill({ id: "college-of-creation-performance-of-creation", name: "Созидательное выступление", from: { sub: sub.collegeOfCreation, level: 3 }, source: { book: books.tce, page: 29 } }, [
    { name: "Создать предмет", how: action, cost: [either([uses(1, "long")], [slotFrom(2)])], at: point(10, { free: true }), do: [
            itemStep("destroy", createdItem), itemStep("make", createdItem, { lasts: hours(prof) }),
            tell("Немагический, до 20 зм за уровень барда; размер — до Среднего, с 6 уровня до Большого"),
        ] },
]);
const danceFaster = buff({ id: "irrepressible-dance-faster", name: "Подхвачен танцем", mods: [speed(10)] });
const danceSlower = debuff({ id: "irrepressible-dance-slower", name: "Сбит танцем", mods: [speed(-10)] });
const dancingSlam = { name: "Наделённый силой удар", how: action, at: creature(5, other), check: attack("melee", "spell"), do: [damage(sum(d(1, 10), prof), force)] };
export const dancingItem = being({ id: "dancing-item", name: "Танцующий предмет", size: sizes.large, type: types.construct, ac: 16, hp: sum(10, times(5, level(bard))), speed: { walk: 30, fly: 30, hover: 30 }, scores: [18, 14, 16, 4, 10, 6],
    mods: [immuneDamage([poison, psychic]), immuneTo([conditions.charmed, conditions.frightened, conditions.poisoned, exhaustion]), sense("darkvision", 60)],
    parts: [
        { name: "Безудержный танец", how: free, on: on.turnStart(anyone, within(10, victim, summoned)), needs: [able(summoned)], at: at(victim), do: [pickOne({ option: option("faster", "Быстрее"), do: [apply(danceFaster, untilTurnEnd(victim))] }, { option: option("slower", "Медленнее"), do: [apply(danceSlower, untilTurnEnd(victim))] })] },
        dancingSlam,
    ] });
const danceOrder = order(dancingSlam, acts.dash, acts.disengage, acts.help, acts.hide, acts.search, acts.grapple, acts.shove);
export const collegeOfCreationAnimatingPerformance = skill({ id: "college-of-creation-animating-performance", name: "Оживляющее выступление", from: { sub: sub.collegeOfCreation, level: 6 }, source: { book: books.tce, page: 30 } }, [
    { name: "Оживить предмет", how: action, cost: [either([uses(1, "long")], [slotFrom(3)])], at: object(30, "any", { sees: true, if: [not(magical(target)), sizeUpTo(target, sizes.large), not(worn(target))] }),
        do: [dismiss(dancingItem), summon(dancingItem, { lasts: sooner(hours(1), asLong(not(dead(me)))), turn: "afterMe", under: "me", idle: "dodge", freeWhenMasterUnable: true, near: target })] },
    { name: "Приказать", how: bonus, needs: [exists(dancingItem)], do: [danceOrder] },
    { name: "Приказать вместе с вдохновением", how: free, on: on.used(me, bardicInspirationD6), needs: [exists(dancingItem)], do: [danceOrder] },
]);
// ── Коллегия мечей ──
const swordsDueling = option("dueling", "Дуэлянт"), swordsTwoWeapon = option("two-weapon", "Сражение двумя оружиями");
const swordsStyle = choice("swords-fighting-style", "Боевой стиль", [swordsDueling, swordsTwoWeapon], { kept: "level" });
export const swordsFightingStyle = skill({ id: "swords-fighting-style", name: "Боевой стиль", from: { sub: sub.swords, level: 3 }, source: { book: books.xge, page: 10 } }, [
    passive("Дуэлянт", [num(stats.damage, 2, soleWeapon, blowIs(blows.armed, blows.meleeWeapon))], picked(swordsStyle, swordsDueling)),
    passive("Сражение двумя оружиями", [num(stats.damage, atLeast(blowMod, 0), blowIs(blows.offhand))], picked(swordsStyle, swordsTwoWeapon)),
], { choose: [swordsStyle] });
const flourishStride = buff({ id: "blade-flourish", name: "Цветение клинков", mods: [speed(10)] });
const flourishGuard = buff({ id: "blade-flourish-guard", name: "Оборонительное цветение", mods: [num(stats.ac, of("power"))] });
const flourishPushed = debuff({ id: "blade-flourish-pushed", name: "Оттолкнут цветением", parts: [
        { name: "Догнать", how: reaction, by: source, on: on.applied(bearer), do: [move("walk", "speed", { to: source, near: bearer }), endThis] },
    ] });
export const swordsBladeFlourish = skill({ id: "swords-blade-flourish", name: "Цветение клинков", from: { sub: sub.swords, level: 3 }, source: { book: books.xge, page: 10 } }, [
    { name: "Скорость", how: auto, on: on.used(me, acts.attack), needs: [myTurn], do: [apply(flourishStride, untilTurnEnd(me), { to: me })] },
    { name: "Цветение", how: free, on: on.damage(me, anyone, blowIs(blows.weapon), from(acts.attack)), needs: [myTurn], cost: [spend(inspirations), oncePerTurn], at: at(victim), do: [bendDamage({ add: inspirationDie }), pickOne({ option: option("defensive", "Оборонительное"), do: [apply(flourishGuard, untilNextStart(me), { to: me, power: of("rolled") })] }, { option: option("slashing", "Режущее"), do: [each(creature(5, other, { if: [not(same(target, victim))] }), damage(of("rolled"), "blow"))] }, { option: option("mobile", "Мобильное"), do: [move("push", sum(5, of("rolled"))), apply(flourishPushed, untilTurnEnd(me))] })] },
]);
// ── Коллегия очарования ──
const mantleStep = buff({ id: "mantle-of-inspiration", name: "Мантия вдохновения", parts: [
        { name: "Пройти, не провоцируя", how: reaction, on: on.applied(bearer), do: [move("walk", "speed", { to: bearer, quiet: true }), endThis] },
    ] });
export const glamourMantleOfInspiration = skill({ id: "glamour-mantle-of-inspiration", name: "Мантия вдохновения", from: { sub: sub.glamour, level: 3 }, source: { book: books.xge, page: 11 } }, [
    { name: "Воодушевить союзников", how: bonus, cost: [spend(inspirations)], at: creature(60, ally, { count: atLeast(mod(cha), 1), if: [sees(target, me)] }), do: [tempHp(byLevel(bard, { 3: 5, 5: 8, 10: 11 })), apply(mantleStep, untilTurnEnd(me))] },
]);
export const glamourEnthrallingPerformance = card({ id: "glamour-enthralling-performance", name: "Завораживающее выступление", from: { sub: sub.glamour, level: 3 }, source: { book: books.xge, page: 11 } }, { how: long(minutes(1)), cost: [uses(1, "short")] });
const majestic = buff({ id: "mantle-of-majesty", name: "Мантия величия", parts: [
        { name: "Приказ", how: bonus, do: [again(command, { free: true })] },
        { name: "Очарованные не сопротивляются", how: auto, on: on.save(anyone, from(command)), needs: [mine(conditions.charmed, victim)], do: [bendRoll({ becomes: "failure" })] },
    ] });
export const glamourMantleOfMajesty = skill({ id: "glamour-mantle-of-majesty", name: "Мантия величия", from: { sub: sub.glamour, level: 6 }, source: { book: books.xge, page: 11 } }, [
    { name: "Принять облик", how: bonus, cost: [uses(1, "long")], do: [apply(majestic, concentration(minutes(1)), { to: me }), again(command, { free: true })] },
]);
// ── Коллегия шёпотов ──
export const whispersPsychicBlades = skill({ id: "whispers-psychic-blades", name: "Психические клинки", from: { sub: sub.whispers, level: 3 }, source: { book: books.xge, page: 12 } }, [
    { name: "Психический урон", how: free, on: on.damage(me, anyone, blowIs(blows.weapon)), needs: [myTurn], cost: [spend(inspirations), uses(1, "round")], do: [bendDamage({ add: byLevel(bard, { 3: d(2, 6), 5: d(3, 6), 10: d(5, 6) }), type: psychic })] },
]);
export const whispersWordsOfTerror = card({ id: "whispers-words-of-terror", name: "Слова ужаса", from: { sub: sub.whispers, level: 3 }, source: { book: books.xge, page: 12 } }, { how: long(minutes(1)), cost: [uses(1, "short")] });
const shadowGuise = buff({ id: "mantle-of-whispers-guise", name: "В облике умершего", mods: [num(stats.check(skills.deception), 5, say("Ваш облик пытаются разоблачить"))], parts: [{ name: "Снять облик", how: bonus, do: [endThis] }] });
const shadowCaught = buff({ id: "mantle-of-whispers", name: "Тень поймана", parts: [
        { name: "Надеть тень", how: action, do: [apply(shadowGuise, hours(1), { to: me }), tell("Знаете о нём то, что он рассказал бы малознакомому, но не секреты"), endThis] },
    ] });
export const whispersMantleOfWhispers = skill({ id: "whispers-mantle-of-whispers", name: "Мантия шёпотов", from: { sub: sub.whispers, level: 6 }, source: { book: books.xge, page: 12 } }, [
    { name: "Поймать тень", how: reaction, on: on.died(anyone), needs: [isType(victim, types.humanoid), within(30, victim), not(active(shadowCaught))], do: [apply(shadowCaught, untilShortRest, { to: me })] },
]);
