// Умения плута.
import { able, action, actor, acts, adv, again, ally, any, anyone, apply, armHas, at, auto, ban, bearer, bendDamage, bendRoll, beside, blowIs, blows, bonus, books, both, buff, byGm, byLevel, card, carries, causedBy, cha, con, conditions, contest, creature, d, damage, days, debuff, dex, dis, either, endThis, failed, foe, free, freeHands, friends, from, gain, half, halfUp, hasLanguage, hears, hidden, hours, ignore, isSide, item, itemStep, jumpOnly, knows, learn, long, lose, magicSave, me, mine, minutes, mod, move, movedAtLeast, movedAtMost, myTurn, named, natural, necrotic, noDisadvantage, nobody, not, notActed, num, object, of, on, oncePerTurn, option, other, ownWeapon, passive, pickOne, point, pool, poolIs, prof, proficientCheck, props, psychic, reaction, rogue, running, same, sees, skill, skills, source, speed, speedSet, spellIs, spend, stats, sub, succeeded, surprised, target, telepathy, tell, test, times, tools, tune, understands, unseen, untilTurnEnd, useUp, uses, victim, weapon, when, withAdvantage, within } from "../kit/index.js";
import { mageHand, mageHandControl } from "../spells/level0.js";
import { helpAttack } from "./common.js";
// ── Плут ──
/** Сколько костей у Скрытой атаки. */
export const sneakAttackDice = named("sneak-attack-dice", "Кости Скрытой атаки", byLevel(rogue, { 1: 1, 3: 2, 5: 3, 7: 4, 9: 5, 11: 6 }));
export const sneakAttack = skill({ id: "sneak-attack", name: "Скрытая атака", from: { cls: rogue, level: 1 }, source: { book: books.phb, page: 96 } }, [
    { name: "Скрытая атака", how: free, on: on.damage(me, anyone, any(armHas(props.finesse), blowIs(blows.rangedWeapon))), needs: [any(withAdvantage, both(beside(5, victim, ally, { able: true }), noDisadvantage))], cost: [oncePerTurn], do: [bendDamage({ add: d(sneakAttackDice, 6) })] },
]);
export const cunningAction = skill({ id: "cunning-action", name: "Хитрое действие", from: { cls: rogue, level: 2 }, source: { book: books.phb, page: 96 } }, [{ name: "Рывок, Отход или Засада", how: bonus, do: [again([acts.dash, acts.disengage, acts.hide])] }]);
export const uncannyDodge = skill({ id: "uncanny-dodge", name: "Невероятное уклонение", from: { cls: rogue, level: 5 }, source: { book: books.phb, page: 96 } }, [{ name: "Урон вдвое меньше", how: reaction, on: on.damage(other, me, blowIs()), needs: [sees(me, actor)], do: [bendDamage({ half: true })] }]);
export const reliableTalent = skill({ id: "reliable-talent", name: "Надёжный талант", from: { cls: rogue, level: 11 }, source: { book: books.phb, page: 96 } }, [{ name: "Не меньше 10", how: auto, on: on.checkRolled(me, proficientCheck, natural(1, 9)), do: [bendRoll({ atLeastDie: 10 })] }]);
const aimTrue = buff({ id: "steady-aim", name: "Точное прицеливание", mods: [adv(stats.attack)], ends: [on.attackRolled(bearer, anyone)] });
const aimStill = debuff({ id: "steady-aim-still", name: "Замер, целясь", mods: [speedSet(0)] });
export const steadyAim = skill({ id: "steady-aim", name: "Точное прицеливание", from: { cls: rogue, level: 3, selected: true }, source: { book: books.tce, page: 62 } }, [
    { name: "Прицелиться", how: bonus, needs: [movedAtMost(0)], do: [apply(aimTrue, untilTurnEnd(me), { to: me }), apply(aimStill, untilTurnEnd(me), { to: me })] },
]);
/** PHB 154. Замок и ловушка: Ловкость с мастерством, плут воровскими инструментами владеет всегда (PHB 96). Сложность знает мастер. */
const lockWork = { needs: [carries(tools.thievesTools)], check: test(dex, byGm, { prof: true }), do: [tell("Удалось: что именно вышло, говорит ГМ")] };
// ── Вор ──
export const fastHands = skill({ id: "fast-hands", name: "Быстрые руки", from: { sub: sub.thief, level: 3 }, source: { book: books.phb, page: 97 } }, [
    { name: "Ловкость рук", how: bonus, check: test(skills.sleightOfHand, byGm), do: [tell("Удалось: что именно вышло, говорит ГМ")] },
    { name: "Замок или ловушка", how: bonus, ...lockWork },
    { name: "Использовать предмет", how: bonus, do: [again(acts.useObject)] },
]);
export const secondStoryWork = skill({ id: "second-story-work", name: "Форточник", from: { sub: sub.thief, level: 3 }, source: { book: books.phb, page: 97 } }, [
    // Разбег — не меньше 10 футов прямо перед прыжком.
    passive("Лазание и прыжок", [ignore("climbCost"), jumpOnly("long", "add", mod(dex), movedAtLeast(10))]),
]);
const halfSpeedMoved = movedAtMost(half(of("speed", me)));
export const supremeSneak = skill({ id: "supreme-sneak", name: "Высокая скрытность", from: { sub: sub.thief, level: 9 }, source: { book: books.phb, page: 97 } }, [passive("Преимущество на Скрытность", [adv(stats.check(skills.stealth), halfSpeedMoved)])]);
// ── Убийца ──
export const assassinAssassinate = skill({ id: "assassin-assassinate", name: "Ликвидация", from: { sub: sub.assassin, level: 3 }, source: { book: books.phb, page: 97 } }, [
    passive("Преимущество по медлящим", [adv(stats.attack, notActed(victim))]),
    { name: "Верный крит", how: auto, on: on.hit(me, anyone, surprised(victim)), do: [bendRoll({ becomes: "crit" })] },
]);
export const assassinInfiltrationExpertise = card({ id: "assassin-infiltration-expertise", name: "Мастер проникновения", from: { sub: sub.assassin, level: 9 }, source: { book: books.phb, page: 97 } }, { how: long(days(7)), cost: [useUp(item("gold", "золотые монеты"), 25)] });
// ── Мистический ловкач ──
const handPut = option("put", "Положить в контейнер"), handTake = option("take", "Достать из контейнера");
const handSteals = { at: creature(30, other), check: contest(skills.sleightOfHand, skills.perception), do: [learn("Рука сработала незаметно")], orElse: [learn("Руку заметили")], anyway: [pickOne({ option: handPut, do: [itemStep("give", "any", { to: target })] }, { option: handTake, do: [itemStep("take", "any", { to: target })] })] };
const handOut = running(mageHand), handBonus = [handOut, knows(cunningAction)], handPicks = { ...lockWork, at: object(30) };
export const arcaneTricksterMageHandLegerdemain = skill({ id: "arcane-trickster-mage-hand-legerdemain", name: "Улучшенная волшебная рука", from: { sub: sub.arcaneTrickster, level: 3 }, source: { book: books.phb, page: 98 } }, [
    passive("Невидимая рука", [tune(mageHand, { also: [unseen()] })]),
    // Пока рука на поле, управлять ею — бонусное действие. Когда у заговора появится своя часть «Управлять», сослаться на неё, а не на весь заговор.
    passive("Управлять рукой бонусным действием", [tune(mageHandControl, { how: "bonus" }, ...handBonus)]),
    { name: "Рука в чужой сумке", how: action, needs: [handOut], ...handSteals }, { name: "Рука вскрывает", how: action, ...handPicks, needs: [handOut, ...lockWork.needs] },
    { name: "Рука в чужой сумке, быстро", how: bonus, needs: handBonus, ...handSteals }, { name: "Рука вскрывает, быстро", how: bonus, ...handPicks, needs: [...handBonus, ...lockWork.needs] },
]);
// Только от этого заклинания: следующее своё заклинание снимает помеху раньше конца хода.
const ambushed = debuff({ id: "magical-ambush", name: "Магическая засада", mods: [dis(stats.saves, magicSave, causedBy(source))], ends: [on.cast(source)] });
export const arcaneTricksterMagicalAmbush = skill({ id: "arcane-trickster-magical-ambush", name: "Магическая засада", from: { sub: sub.arcaneTrickster, level: 9 }, source: { book: books.phb, page: 98 } }, [
    { name: "Помеха на спасбросок", how: auto, on: on.targeted(me, anyone, spellIs({ save: true })), needs: [hidden(me, victim)], at: at(victim), do: [apply(ambushed, untilTurnEnd(me))] },
]);
// ── Фантом ──
export const wailsPool = pool("wails-from-the-grave", "Могильные вопли", prof, "long");
export const phantomWailsFromTheGrave = skill({ id: "phantom-wails-from-the-grave", name: "Могильные вопли", from: { sub: sub.phantom, level: 3 }, source: { book: books.tce, page: 62 } }, [
    { name: "Вопль во второго", how: free, on: on.used(me, sneakAttack), needs: [myTurn], cost: [spend(wailsPool)], at: creature(30, other, { sees: true, of: victim, if: [not(same(target, victim))] }), do: [damage(d(halfUp(sneakAttackDice), 6), necrotic)] },
]);
// Безделушки считаем запасом: в начале он пуст, пополняется только делом.
export const soulTrinkets = pool("soul-trinkets", "Частицы души", prof, "never", undefined, 0);
export const phantomTokensOfTheDeparted = skill({ id: "phantom-tokens-of-the-departed", name: "Частица души усопшего", from: { sub: sub.phantom, level: 9 }, source: { book: books.tce, page: 63 } }, [
    { name: "Поймать частицу души", how: reaction, on: on.died(other), needs: [within(30, victim), sees(me, victim), freeHands(1), poolIs(soulTrinkets, "notFull")], do: [gain(soulTrinkets, 1, undefined, me)] },
    passive("С безделушкой", [adv(stats.death), adv(stats.save(con))], poolIs(soulTrinkets, "left")),
    { name: "Вопли за безделушку", how: free, on: on.used(me, sneakAttack), needs: [myTurn], cost: [spend(soulTrinkets)], do: [again(phantomWailsFromTheGrave, { free: true })] },
    { name: "Спросить духа", how: action, cost: [spend(soulTrinkets)], do: [tell("Дух коротко отвечает на один вопрос на языке, который знал; правду говорить не обязан")] },
]);
// ── Клинок душ ──
export const soulknifeDie = named("soulknife-psionic-die", "Кость псионической энергии", byLevel(rogue, { 3: d(1, 6), 5: d(1, 8), 11: d(1, 10) }));
export const soulknifeDice = pool("soulknife-psionic-energy", "Кости псионической энергии", times(prof, 2), "long", soulknifeDie);
/** Бросить кость и потратить её, только если из провала вышел успех. */
const soulknifeRescue = [bendRoll({ add: soulknifeDie }), when([succeeded], [lose(soulknifeDice, 1, me)])];
const psychicWhispers = buff({ id: "psychic-whispers", name: "Психический шёпот", mods: [telepathy(source, 5280, hasLanguage(bearer))], parts: [{ name: "Оборвать связь", how: free, do: [endThis] }] });
export const soulknifePsionicPower = skill({ id: "soulknife-psionic-power", name: "Псионическая сила", from: { sub: sub.soulknife, level: 3 }, source: { book: books.tce, page: 64 } }, [
    { name: "Пси-усиленная сноровка", how: free, on: on.checkRolled(me, proficientCheck, failed), needs: [poolIs(soulknifeDice, "left")], do: soulknifeRescue },
    { name: "Психический шёпот", how: action, cost: [either([uses(1, "long")], [spend(soulknifeDice)])], at: creature("sight", other, { count: prof, sees: true }), do: [apply(psychicWhispers, hours(soulknifeDie))] },
    { name: "Вернуть кость", how: bonus, needs: [poolIs(soulknifeDice, "notFull")], cost: [uses(1, "short")], do: [gain(soulknifeDice, 1)] },
]);
export const psychicBlade = ownWeapon("psychic-blade", "Психический клинок");
export const psychicBladeSecond = ownWeapon("psychic-blade-second", "Второй психический клинок", "follow");
const psychicBladeForm = { type: psychic, props: [props.finesse, props.thrown], range: [60, 60], proficient: true };
const secondBladeReady = buff({ id: "psychic-blade-second", name: "Готов второй клинок", mods: [weapon([psychicBladeSecond], { die: d(1, 4), ...psychicBladeForm }, freeHands(2))], parts: [
        { name: "Второй клинок", how: bonus, needs: [freeHands(2)], do: [again(acts.strike, { arm: [psychicBladeSecond] })] },
    ] });
export const soulknifePsychicBlades = skill({ id: "soulknife-psychic-blades", name: "Психические клинки", from: { sub: sub.soulknife, level: 3 }, source: { book: books.tce, page: 64 } }, [
    passive("Психический клинок", [weapon([psychicBlade], { die: d(1, 6), ...psychicBladeForm }, freeHands(1), from(acts.attack))]),
    { name: "После первого клинка", how: auto, on: on.attackRolled(me, anyone, armHas(psychicBlade)), needs: [myTurn], do: [apply(secondBladeReady, untilTurnEnd(me), { to: me })] },
]);
export const soulknifeSoulBlades = skill({ id: "soulknife-soul-blades", name: "Клинки души", from: { sub: sub.soulknife, level: 9 }, source: { book: books.tce, page: 65 } }, [
    { name: "Самонаводящийся удар", how: free, on: on.miss(me, anyone, armHas(psychicBlade, psychicBladeSecond)), needs: [poolIs(soulknifeDice, "left")], do: soulknifeRescue },
    { name: "Психическая телепортация", how: bonus, needs: [freeHands(1)], cost: [spend(soulknifeDice)], at: point(times(soulknifeDie, 10), { free: true, sees: true }), do: [move("teleport", "any", { to: me })] },
]);
// ── Дуэлянт ──
const outfooted = debuff({ id: "fancy-footwork", name: "Обойдён", mods: [ban(["opportunity"], source)] });
export const swashbucklerFancyFootwork = skill({ id: "swashbuckler-fancy-footwork", name: "Ловкое маневрирование", from: { sub: sub.swashbuckler, level: 3 }, source: { book: books.xge, page: 49 } }, [
    { name: "Без ответного удара", how: auto, on: on.attackRolled(me, anyone, blowIs(blows.melee)), needs: [myTurn], at: at(victim), do: [apply(outfooted, untilTurnEnd(me))] },
]);
export const swashbucklerRakishAudacity = skill({ id: "swashbuckler-rakish-audacity", name: "Лихая удаль", from: { sub: sub.swashbuckler, level: 3 }, source: { book: books.xge, page: 49 } }, [
    passive("Инициатива", [num(stats.initiative, mod(cha))]),
    passive("Скрытая атака один на один", [tune(sneakAttack, { drop: "advantage" }, within(5, victim), nobody(5, me, other, [victim]), noDisadvantage)]),
]);
const notSource = not(same(victim, source));
const panacheTaunt = debuff({ id: "panache-taunt", name: "Задет за живое", mods: [dis(stats.attack, notSource), ban(["opportunity"], undefined, notSource)], needs: [within(60, bearer, source)], ends: [on.attack(ally, bearer), on.targeted(ally, bearer, spellIs({}))] });
const panacheCharm = debuff({ id: "panache-charm", name: "Очарован щегольством", with: [conditions.charmed], ends: [on.attack(friends, bearer), on.damage(friends, bearer), on.targeted(friends, bearer, spellIs({ save: true }))] });
const panacheContest = contest(skills.persuasion, skills.insight);
export const swashbucklerPanache = skill({ id: "swashbuckler-panache", name: "Щегольство", from: { sub: sub.swashbuckler, level: 9 }, source: { book: books.xge, page: 49 } }, [
    { name: "Раззадорить врага", how: action, at: creature("any", foe, { if: [hears(target, me), understands(target)] }), check: panacheContest, do: [apply(panacheTaunt, minutes(1))] },
    { name: "Очаровать", how: action, at: creature("any", other, { if: [not(isSide(target, foe)), hears(target, me), understands(target)] }), check: panacheContest, do: [apply(panacheCharm, minutes(1))] },
]);
// ── Комбинатор ──
export const mastermindMasterOfIntrigue = card({ id: "mastermind-master-of-intrigue", name: "Интриган", from: { sub: sub.mastermind, level: 3 }, source: { book: books.xge, page: 50 } });
export const mastermindMasterOfTactics = skill({ id: "mastermind-master-of-tactics", name: "Мастер тактики", from: { sub: sub.mastermind, level: 3 }, source: { book: books.xge, page: 50 } }, [
    { name: "Помощь", how: bonus, do: [again(acts.help)] },
    passive("Помощь издалека", [tune(helpAttack, { range: 30 }, any(sees(target, me), hears(target, me)))]),
]);
export const mastermindInsightfulManipulator = card({ id: "mastermind-insightful-manipulator", name: "Проницательный манипулятор", from: { sub: sub.mastermind, level: 9 }, source: { book: books.xge, page: 50 } }, { how: long(minutes(1)) });
// ── Скаут ──
export const scoutSkirmisher = skill({ id: "scout-skirmisher", name: "Зачинщик", from: { sub: sub.scout, level: 3 }, source: { book: books.xge, page: 51 } }, [
    { name: "Отскок", how: reaction, on: on.turnEnd(foe, within(5, victim)), do: [move("walk", "half", { to: me, quiet: true })] },
]);
export const scoutSuperiorMobility = skill({ id: "scout-superior-mobility", name: "Превосходная мобильность", from: { sub: sub.scout, level: 9 }, source: { book: books.xge, page: 51 } }, [passive("Скорость", [speed(10), speed(10, "climb"), speed(10, "swim")])]);
// ── Сыщик ──
export const inquisitiveEarForDeceit = card({ id: "inquisitive-ear-for-deceit", name: "Слух на обман", from: { sub: sub.inquisitive, level: 3 }, source: { book: books.xge, page: 51 } });
export const inquisitiveEyeForDetail = skill({ id: "inquisitive-eye-for-detail", name: "Внимательный взгляд", from: { sub: sub.inquisitive, level: 3 }, source: { book: books.xge, page: 51 } }, [{ name: "Поиск", how: bonus, do: [again(acts.search)] }]);
export const insightRead = debuff({ id: "insightful-fighting", name: "Прочитан", single: true });
export const inquisitiveInsightfulFighting = skill({ id: "inquisitive-insightful-fighting", name: "Проницательный бой", from: { sub: sub.inquisitive, level: 3 }, source: { book: books.xge, page: 51 } }, [
    { name: "Прочитать врага", how: bonus, at: creature("sight", other, { sees: true, if: [able(target)] }), check: contest(skills.insight, skills.deception), do: [apply(insightRead, minutes(1))] },
    passive("Скрытая атака по прочитанному", [tune(sneakAttack, { drop: "advantage" }, mine(insightRead, victim), noDisadvantage)]),
]);
export const inquisitiveSteadyEye = skill({ id: "inquisitive-steady-eye", name: "Неторопливый взгляд", from: { sub: sub.inquisitive, level: 9 }, source: { book: books.xge, page: 51 } }, [passive("Внимательность и Анализ", [adv(stats.check(skills.perception), halfSpeedMoved), adv(stats.check(skills.investigation), halfSpeedMoved)])]);
