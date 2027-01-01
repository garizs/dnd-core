// Умения следопыта.
import { able, action, active, actor, acts, adv, again, any, anyone, apply, area, armHas, around, asLong, at, atLeast, attacked, attempt, auto, away, bearer, bendDamage, bendRoll, bendSpell, blowIs, blowMod, blows, bonus, books, both, buff, byLevel, canSpeak, card, causedBy, cha, choice, chosen, concentration, conditions, control, creature, d, damage, dead, debuff, dis, end, endThis, exhaustion, exists, force, forever, free, from, fromBook, gains, hasSense, hears, hideIn, hours, hpIs, isObject, itemStep, level, levelFrom, lit, long, me, mine, minutes, mod, move, movedBy, myTurn, named, noLess, not, num, of, on, oncePerTurn, option, order, other, passive, pickOne, piercing, point, pool, prof, proficientCheck, proficientSave, props, psychic, ranger, reaction, same, save, saveAgainst, saveEnds, say, sees, sense, senseMore, sizeFrom, sizes, skill, skills, slotFrom, sooner, source, speed, spellDc, spellIs, spend, sphere, stacksFrom, stats, stop, str, sub, sum, summon, summoned, target, tempHp, times, tune, turnOf, types, unseen, untilActionEnd, untilLongRest, untilNextStart, untilShortRest, untilTurnEnd, uses, victim, when, wis, within } from "../kit/index.js";
import { speakWithAnimals } from "../spells/level1.js";
import { beastSense } from "../spells/level2.js";
import { speakWithPlants, summonFey } from "../spells/level3.js";
export const favoredEnemy1Type = card({ id: "favored-enemy-1-type", name: "Избранный враг (1 тип)", from: { cls: ranger, level: 1 }, source: { book: books.phb, page: 91 } });
export const favoredEnemy2Types = card({ id: "favored-enemy-2-types", name: "Избранный враг (2 типа)", from: { cls: ranger, level: 6 }, source: { book: books.phb, page: 91 } });
export const naturalExplorer1TerrainType = card({ id: "natural-explorer-1-terrain-type", name: "Исследователь природы (1 тип местности)", from: { cls: ranger, level: 1 }, source: { book: books.phb, page: 91 } });
export const naturalExplorer2TerrainTypes = card({ id: "natural-explorer-2-terrain-types", name: "Исследователь природы (2 типа местности)", from: { cls: ranger, level: 6 }, source: { book: books.phb, page: 91 } });
// Отрицательный модификатор во второй руке и так уже в уроне.
export const rangerFightingStyleTwoWeaponFighting = skill({ id: "ranger-fighting-style-two-weapon-fighting", name: "Боевой стиль: Сражение двумя оружиями", from: { cls: ranger, level: 2, selected: true }, source: { book: books.phb, page: 91 } }, [
    passive("Урон второй атаки", [num(stats.damage, atLeast(blowMod, 0), blowIs(blows.offhand))]),
]);
export const primevalAwareness = card({ id: "primeval-awareness", name: "Первозданная осведомлённость", from: { cls: ranger, level: 3 }, source: { book: books.phb, page: 92 } }, { how: action, cost: [slotFrom(1)] });
const plainSightWall = say("Вы прижаты к твёрдой поверхности не ниже и не уже вас");
const camouflaged = buff({ id: "hide-in-plain-sight", name: "Замаскирован", mods: [num(stats.check(skills.stealth), 10, plainSightWall), hideIn("sight", plainSightWall)],
    ends: [on.moved(me), on.acted(me)] });
export const hideInPlainSight = skill({ id: "hide-in-plain-sight", name: "Маскировка на виду", from: { cls: ranger, level: 10 }, source: { book: books.phb, page: 92 } }, [
    { name: "Замаскироваться", how: long(minutes(1)), needs: [say("Под рукой свежая грязь, земля, растения или сажа")], do: [apply(camouflaged, forever, { to: me })] },
]);
// ── Охотник ──
export const huntersPreyColossusSlayer = skill({ id: "hunters-prey-colossus-slayer", name: "Добыча охотника: Убийца колоссов", from: { sub: sub.hunter, level: 3, selected: true }, source: { book: books.phb, page: 92 } }, [
    { name: "Урон по раненому", how: free, on: on.damage(me, anyone, blowIs(blows.weapon)), needs: [hpIs(victim, "hurt")], cost: [oncePerTurn], at: at(victim), do: [bendDamage({ add: d(1, 8) })] },
]);
export const huntersPreyGiantKiller = skill({ id: "hunters-prey-giant-killer", name: "Добыча охотника: Убийца великанов", from: { sub: sub.hunter, level: 3, selected: true }, source: { book: books.phb, page: 92 } }, [
    { name: "Ответная атака", how: reaction, on: on.struck(other, me), needs: [sizeFrom(actor, sizes.large), within(5, actor), sees(me, actor)], at: at(actor), do: [again(acts.strike, { at: at(actor) })] },
]);
export const huntersPreyHordeBreaker = skill({ id: "hunters-prey-horde-breaker", name: "Добыча охотника: Сокрушитель орд", from: { sub: sub.hunter, level: 3, selected: true }, source: { book: books.phb, page: 92 } }, [
    { name: "Атака по соседу", how: free, on: on.struck(me, anyone, blowIs(blows.weapon)), needs: [myTurn], cost: [uses(1, "ownTurn")],
        at: creature("weapon", other, { if: [not(same(target, victim)), within(5, target, victim)] }), do: [again(acts.strike, { at: at(target), arm: "same" })] },
]);
export const defensiveTacticsEscapeTheHorde = skill({ id: "defensive-tactics-escape-the-horde", name: "Оборонительная тактика: Побег от орды", from: { sub: sub.hunter, level: 7, selected: true }, source: { book: books.phb, page: 93 } }, [passive("Помеха врагам", [dis(stats.incoming, blowIs(blows.opportunity))])]);
// source — тот враг, что попал: КД растёт только против его атак.
const multiattackGuard = buff({ id: "defensive-tactics-multiattack-defense", name: "Защита от мультиатаки", mods: [num(stats.ac, 4, same(actor, source))] });
export const defensiveTacticsMultiattackDefense = skill({ id: "defensive-tactics-multiattack-defense", name: "Оборонительная тактика: Защита от мультиатаки", from: { sub: sub.hunter, level: 7, selected: true }, source: { book: books.phb, page: 93 } }, [
    { name: "КД против того врага", how: auto, on: on.hit(other, me), do: [apply(multiattackGuard, untilTurnEnd(actor), { to: me, source: actor })] },
]);
export const defensiveTacticsSteelWill = skill({ id: "defensive-tactics-steel-will", name: "Оборонительная тактика: Стальная воля", from: { sub: sub.hunter, level: 7, selected: true }, source: { book: books.phb, page: 93 } }, [passive("Спасброски от испуга", [adv(stats.saves, saveAgainst(conditions.frightened))])]);
export const multiattackVolley = skill({ id: "multiattack-volley", name: "Мультиатака: Залп", from: { sub: sub.hunter, level: 11, selected: true }, source: { book: books.phb, page: 93 } }, [
    { name: "Залп", how: action, at: area(sphere(10), "weapon", chosen, { sees: true }), do: [again(acts.rangedStrike, { at: at(target) })] },
]);
export const multiattackWhirlwindAttack = skill({ id: "multiattack-whirlwind-attack", name: "Мультиатака: Вихревая атака", from: { sub: sub.hunter, level: 11, selected: true }, source: { book: books.phb, page: 93 } }, [
    { name: "Вихревая атака", how: action, at: around(5, chosen), do: [again(acts.meleeStrike, { at: at(target) })] },
]);
// ── Повелитель зверей ──
// Числа считаются по тому, кто повесил, то есть по следопыту.
const beastBond = buff({ id: "beast-master-rangers-companion", name: "Спутник следопыта", mods: [
        num(stats.ac, prof), num(stats.attack, prof), num(stats.damage, prof), num(stats.checks, prof, proficientCheck), num(stats.saves, prof, proficientSave),
        // Хозяина нет на поле или он не может действовать: это стол видит сам и не спрашивает.
        control("gm", {}, not(able(source))),
    ] });
/** Сколько раз зверь бьёт по приказу «Атака». */
export const beastOrderAttacks = named("beast-master-order-attacks", "Атак зверя по приказу", 1);
const beastHears = [able(summoned), canSpeak(me), hears(summoned, me)];
// Дополнительную атаку следопыт получает на 5 уровне, отдельной записи у неё нет.
const beastRangerStrike = when([levelFrom(5, ranger)], [again(acts.strike)]);
export const beastMasterRangersCompanion = skill({ id: "beast-master-rangers-companion", name: "Спутник следопыта", from: { sub: sub.beastMaster, level: 3 }, source: { book: books.phb, page: 93 } }, [
    { name: "Завести зверя", how: long(hours(8)), needs: [any(not(exists(beastBond)), dead(summoned)), say("Рядом дружелюбный зверь")], do: [
            summon(fromBook({ types: [types.beast], maxCr: 1 / 4, maxSize: sizes.medium }), { lasts: forever, turn: "myTurn", under: "me", idle: "nothing", freeWhenMasterUnable: true, hp: atLeast(of("maxHp", summoned), times(level(ranger), 4)) }),
            apply(beastBond, forever, { to: summoned })
        ] },
    { name: "Направить зверя", how: free, needs: [myTurn, ...beastHears], at: at(summoned), do: [order(acts.move)] },
    { name: "Приказ: Атака", how: action, needs: beastHears, do: [again(acts.strike, { who: summoned, count: beastOrderAttacks }), beastRangerStrike] },
    { name: "Приказ: другое", how: action, needs: beastHears, at: at(summoned), do: [order(acts.dash, acts.disengage, acts.dodge, acts.help)] },
]);
export const beastMasterExceptionalTraining = skill({ id: "beast-master-exceptional-training", name: "Исключительная дрессировка", from: { sub: sub.beastMaster, level: 7 }, source: { book: books.phb, page: 93 } }, [
    { name: "Быстрый приказ зверю", how: bonus, needs: [...beastHears, not(attacked(summoned, anyone))], at: at(summoned), do: [order(acts.dash, acts.disengage, acts.dodge, acts.help)] },
]);
export const beastMasterBestialFury = skill({ id: "beast-master-bestial-fury", name: "Звериная ярость", from: { sub: sub.beastMaster, level: 11 }, source: { book: books.phb, page: 93 } }, [
    passive("Две атаки зверя", [tune(beastOrderAttacks, { set: 2 })]),
    // Второй вид того же приказа. Нет у зверя Мультиатаки — исполнять нечего.
    { name: "Приказ: Мультиатака", how: action, needs: beastHears, at: at(summoned), do: [order(acts.multiattack), beastRangerStrike] },
]);
// ── Умения из «Котла Таши» ──
export const deftExplorerRoving = skill({ id: "deft-explorer-roving", name: "Искусный исследователь: Бродяга", from: { cls: ranger, level: 6, selected: true }, source: { book: books.tce, page: 56 } }, [passive("Скорость", [speed(5), gains("climb", "walk"), gains("swim", "walk")])]);
export const deftExplorerTireless = skill({ id: "deft-explorer-tireless", name: "Искусный исследователь: Неутомимый", from: { cls: ranger, level: 10, selected: true }, source: { book: books.tce, page: 56 } }, [
    { name: "Временные хиты", how: action, cost: [uses(prof, "long")], do: [tempHp(atLeast(sum(d(1, 8), mod(wis)), 1), me)] },
    { name: "Снять истощение", how: auto, on: on.shortRest(me), needs: [active(exhaustion)], do: [end("exhaustion", { count: 1, to: me })] },
]);
const rangerAnyAttack = any(blowIs(blows.melee), blowIs(blows.ranged));
export const favoredFoeMark = debuff({ id: "favored-foe", name: "Избранный враг", parts: [
        { name: "Урон по отмеченному", how: auto, by: source, on: on.damage(source, bearer, rangerAnyAttack), cost: [oncePerTurn], at: at(bearer), do: [bendDamage({ add: byLevel(ranger, { 1: d(1, 4), 6: d(1, 6) }) })] },
    ] });
export const favoredFoe = skill({ id: "favored-foe", name: "Предпочтительный противник", from: { cls: ranger, level: 1, selected: true }, source: { book: books.tce, page: 56 } }, [
    { name: "Отметить врага", how: free, on: on.hit(me, anyone), needs: [not(mine(favoredFoeMark, victim))], cost: [uses(prof, "long")], at: at(victim), do: [apply(favoredFoeMark, concentration(minutes(1)))] },
]);
export const rangerPrimalAwareness = card({ id: "ranger-primal-awareness", name: "Изначальная осведомлённость", from: { cls: ranger, level: 3, selected: true }, source: { book: books.tce, page: 57 } }, { parts: [
        { name: "Разговор с животными", how: action, needs: [levelFrom(3, ranger)], cost: [uses(1, "long")], do: [again(speakWithAnimals, { free: true })] },
        { name: "Животные чувства", how: action, needs: [levelFrom(5, ranger)], cost: [uses(1, "long")], do: [again(beastSense, { free: true })] },
        { name: "Разговор с растениями", how: action, needs: [levelFrom(9, ranger)], cost: [uses(1, "long")], do: [again(speakWithPlants, { free: true })] },
    ] });
export const naturesVeil = skill({ id: "natures-veil", name: "Природная завеса", from: { cls: ranger, level: 10, selected: true }, source: { book: books.tce, page: 57 } }, [
    { name: "Стать невидимым", how: bonus, cost: [uses(prof, "long")], do: [apply(conditions.invisible, untilNextStart(me), { to: me })] },
]);
export const rangerFightingStyleThrownWeaponFighting = skill({ id: "ranger-fighting-style-thrown-weapon-fighting", name: "Сражение метательным оружием", from: { cls: ranger, level: 2, selected: true }, source: { book: books.tce, page: 57 } }, [
    { name: "Достать в броске", how: free, on: on.targeted(me, anyone, blowIs(blows.weapon), armHas(props.thrown)), do: [itemStep("draw", "any", { to: me })] },
    passive("Урон", [num(stats.damage, 2, blowIs(blows.ranged, blows.weapon), armHas(props.thrown))]),
]);
// ── Странник фей ──
export const feyWandererDreadfulStrikes = skill({ id: "fey-wanderer-dreadful-strikes", name: "Ужасающие удары", from: { sub: sub.feyWanderer, level: 3 }, source: { book: books.tce, page: 58 } }, [
    { name: "Психический урон", how: free, on: on.damage(me, anyone, rangerAnyAttack), cost: [uses(1, "turn", "target")], at: at(victim), do: [bendDamage({ add: byLevel(ranger, { 3: d(1, 4), 11: d(1, 6) }), type: psychic })] },
]);
const glamourSkill = choice("fey-wanderer-otherworldly-glamour", "Навык", [skills.performance, skills.deception, skills.persuasion], { kept: "level" });
export const feyWandererOtherworldlyGlamour = skill({ id: "fey-wanderer-otherworldly-glamour", name: "Потустороннее очарование", from: { sub: sub.feyWanderer, level: 3 }, source: { book: books.tce, page: 58 } }, [
    passive("Обаяние", [num(stats.check(cha), atLeast(mod(wis), 1))]),
], { choose: [glamourSkill] });
const twistedCharm = debuff({ id: "fey-wanderer-beguiling-twist-charmed", name: "Очарован странником фей", with: [conditions.charmed], parts: [saveEnds(save(wis, spellDc), on.turnEnd(bearer))] });
const twistedFear = debuff({ id: "fey-wanderer-beguiling-twist-frightened", name: "Испуган странником фей", with: [conditions.frightened], parts: [saveEnds(save(wis, spellDc), on.turnEnd(bearer))] });
export const feyWandererBeguilingTwist = skill({ id: "fey-wanderer-beguiling-twist", name: "Заманивающий трюк", from: { sub: sub.feyWanderer, level: 7 }, source: { book: books.tce, page: 59 } }, [
    passive("Стойкость к чарам", [adv(stats.saves, saveAgainst(conditions.charmed, conditions.frightened))]),
    { name: "Перенаправить чары", how: reaction, on: on.saveMade(anyone, saveAgainst(conditions.charmed, conditions.frightened)), needs: [any(same(actor, me), both(within(120, actor), sees(me, actor)))],
        at: creature(120, other, { sees: true, if: [not(same(target, actor))] }), check: save(wis, spellDc), do: [pickOne({ option: option("beguiling-twist-charm", "Очаровать"), do: [apply(twistedCharm, minutes(1))] }, { option: option("beguiling-twist-fear", "Испугать"), do: [apply(twistedFear, minutes(1))] })] },
]);
const summonsFey = spellIs({ one: [summonFey] });
export const feyWandererFeyReinforcements = skill({ id: "fey-wanderer-fey-reinforcements", name: "Подкрепление фей", from: { sub: sub.feyWanderer, level: 11 }, source: { book: books.tce, page: 59 } }, [
    { name: "Дух феи без ячейки", how: action, cost: [uses(1, "long")], do: [again(summonFey, { free: true, noMaterials: true })] },
    { name: "Без материальных компонентов", how: auto, on: on.cast(me, summonsFey), do: [bendSpell({ noMaterials: true })] },
    { name: "Без концентрации", how: free, on: on.cast(me, summonsFey), do: [bendSpell({ noConcentration: true, lasts: minutes(1) })] },
]);
// ── Хранитель роя ──
/** Кость урона роя: её повышает «Могущественный рой». */
export const swarmDie = named("swarmkeeper-swarm-die", "Урон роя", d(1, 6));
export const swarmkeeperGatheredSwarm = skill({ id: "swarmkeeper-gathered-swarm", name: "Собранный рой", from: { sub: sub.swarmkeeper, level: 3 }, source: { book: books.tce, page: 59 } }, [
    { name: "Призвать рой", how: free, on: on.hit(me, anyone), needs: [myTurn], cost: [uses(1, "ownTurn")], at: at(victim), do: [pickOne({ option: option("swarm-damage", "Урон"), do: [damage(swarmDie, piercing)] }, { option: option("swarm-move-target", "Сдвинуть цель"), do: [attempt(save(str, spellDc), [move("slide", 15, { quiet: true })])] }, { option: option("swarm-move-me", "Сдвинуть себя"), do: [move("slide", 5, { quiet: true, to: me })] })] },
]);
const tideRiding = buff({ id: "swarmkeeper-writhing-tide", name: "Летит на рое", mods: [gains("fly", 10), gains("hover", 10)], needs: [able(bearer)] });
export const swarmkeeperWrithingTide = skill({ id: "swarmkeeper-writhing-tide", name: "Извивающаяся волна", from: { sub: sub.swarmkeeper, level: 7 }, source: { book: books.tce, page: 60 } }, [
    { name: "Полёт на рое", how: bonus, cost: [uses(prof, "long")], do: [apply(tideRiding, minutes(1), { to: me })] },
]);
const swarmScreen = buff({ id: "swarmkeeper-mighty-swarm", name: "Прикрыт роем", mods: [noLess(stats.cover, 2)] }); // укрытие наполовину: +2 к КД и спасброскам Ловкости
export const swarmkeeperMightySwarm = skill({ id: "swarmkeeper-mighty-swarm", name: "Могущественный рой", from: { sub: sub.swarmkeeper, level: 11 }, source: { book: books.tce, page: 60 } }, [
    passive("Урон роя 1к8", [tune(swarmDie, { set: d(1, 8) })]),
    { name: "Сбить с ног роем", how: free, on: on.saveFailed(other, from(swarmkeeperGatheredSwarm), causedBy(me)), at: at(actor), do: [apply(conditions.prone)] },
    { name: "Укрытие роя", how: auto, on: on.moved(me, from(swarmkeeperGatheredSwarm)), do: [apply(swarmScreen, untilNextStart(me), { to: me })] },
]);
// ── Странник горизонта ──
export const horizonWalkerDetectPortal = card({ id: "horizon-walker-detect-portal", name: "Обнаружить портал", from: { sub: sub.horizonWalker, level: 3 }, source: { book: books.xge, page: 53 } }, { how: action, cost: [uses(1, "short")] });
// Гаснет вместе с ударом, а не с промахом: метка ждёт урона.
const planarTarget = debuff({ id: "horizon-walker-planar-warrior", name: "Цель планарного воина", parts: [
        { name: "Силовой удар", how: auto, by: source, on: on.damage(source, bearer, blowIs(blows.weapon)), at: at(bearer), do: [bendDamage({ retype: force }), bendDamage({ add: byLevel(ranger, { 3: d(1, 8), 11: d(2, 8) }), type: force }), endThis] },
    ] });
export const horizonWalkerPlanarWarrior = skill({ id: "horizon-walker-planar-warrior", name: "Планарный воин", from: { sub: sub.horizonWalker, level: 3 }, source: { book: books.xge, page: 53 } }, [
    { name: "Выбрать цель", how: bonus, at: creature(30, other, { sees: true }), do: [apply(planarTarget, untilTurnEnd(me))] },
]);
// «Эфирность» — заклинание VII круга, своей записи у него нет, поэтому эффект записан здесь: PHB RU, с. 289, SRD 5.1 Etherealness.
const borderStepping = buff({ id: "horizon-walker-ethereal-step", name: "На Эфирном плане", mods: [away("ethereal"), sense("ethereal", 60)], parts: [
        { name: "Вернуться раньше", how: action, do: [endThis] },
        // Стоит на свободном месте — сдвиг ноль футов и урона нет.
        { name: "Вытолкнут из занятого места", how: auto, on: on.ended(bearer), do: [move("beside", "any", { to: bearer, near: bearer }), damage(times(of("feetMoved"), 2), force, { to: bearer })] },
    ] });
export const horizonWalkerEtherealStep = skill({ id: "horizon-walker-ethereal-step", name: "Эфирный шаг", from: { sub: sub.horizonWalker, level: 7 }, source: { book: books.xge, page: 54 } }, [
    { name: "Эфирный шаг", how: bonus, cost: [uses(1, "short")], do: [apply(borderStepping, untilTurnEnd(me), { to: me })] },
]);
const distantStruck = debuff({ id: "horizon-walker-distant-strike-struck", name: "Атакован далёким ударом" });
const distantCount = buff({ id: "horizon-walker-distant-strike-count", name: "Целей за действие", stacks: 3 });
export const horizonWalkerDistantStrike = skill({ id: "horizon-walker-distant-strike", name: "Далёкий удар", from: { sub: sub.horizonWalker, level: 11 }, source: { book: books.xge, page: 54 } }, [
    { name: "Телепорт перед атакой", how: free, on: on.attackNext(me, acts.attack), at: point(10, { free: true, sees: true }), do: [move("teleport", 10, { to: me })] },
    { name: "Счёт целей", how: auto, on: on.attack(me, anyone, from(acts.attack), not(isObject(victim))), needs: [not(mine(distantStruck, victim))], at: at(victim), do: [apply(distantStruck, untilActionEnd), apply(distantCount, untilActionEnd, { to: me, stacks: 1 })] },
    { name: "Атака по третьему", how: free, on: on.struck(me, anyone, from(acts.attack)), needs: [stacksFrom(2, distantCount)], cost: [uses(1, "action")],
        at: creature("weapon", other, { if: [not(mine(distantStruck))] }), do: [again(acts.strike, { at: at(target), asPartOf: true })] },
]);
// ── Сумрачный охотник ──
const ambushRush = buff({ id: "gloom-stalker-dread-ambusher", name: "Рывок из засады", mods: [speed(10)] });
export const gloomStalkerDreadAmbusher = skill({ id: "gloom-stalker-dread-ambusher", name: "Угроза из засады", from: { sub: sub.gloomStalker, level: 3 }, source: { book: books.xge, page: 54 } }, [
    passive("Мудрость к инициативе", [num(stats.initiative, mod(wis))]),
    { name: "Скорость первого хода", how: auto, on: on.turnStart(me), cost: [uses(1, "initiative")], do: [apply(ambushRush, untilTurnEnd(me), { to: me })] },
    { name: "Лишняя атака", how: free, on: on.used(me, acts.attack), needs: [active(ambushRush), myTurn], cost: [oncePerTurn], do: [again(acts.strike, { asPartOf: true, also: [num(stats.damage, d(1, 8))] })] },
]);
export const gloomStalkerUmbralSight = skill({ id: "gloom-stalker-umbral-sight", name: "Теневой взор", from: { sub: sub.gloomStalker, level: 3 }, source: { book: books.xge, page: 54 } }, [
    passive("Тёмное зрение", [sense("darkvision", 60, not(hasSense(me, "darkvision", "race"))), senseMore("darkvision", 30, hasSense(me, "darkvision", "race"))]),
    // Без тёмного зрения во тьме и так не видно, поэтому условие о смотрящем не нужно: слепое и истинное зрение невидимость минуют сами.
    passive("Невидим для тёмного зрения", [unseen()], lit(me, "dark")),
]);
export const gloomStalkerStalkersFlurry = skill({ id: "gloom-stalker-stalkers-flurry", name: "Охотничья ярость", from: { sub: sub.gloomStalker, level: 11 }, source: { book: books.xge, page: 54 } }, [
    { name: "Ещё удар", how: free, on: on.miss(me, anyone, blowIs(blows.weapon)), cost: [oncePerTurn], do: [again(acts.strike, { asPartOf: true })] },
]);
// ── Убийца монстров ──
export const monsterSlayerHuntersSense = card({ id: "monster-slayer-hunters-sense", name: "Охотничьи чувства", from: { sub: sub.monsterSlayer, level: 3 }, source: { book: books.xge, page: 55 } }, { how: action, cost: [uses(atLeast(mod(wis), 1), "short")] });
export const slayersPrey = debuff({ id: "monster-slayer-slayers-prey", name: "Добыча убийцы", single: true, parts: [
        { name: "Урон по добыче", how: auto, by: source, on: on.damage(source, bearer, blowIs(blows.weapon)), needs: [turnOf(source)], cost: [uses(1, "ownTurn")], at: at(bearer), do: [bendDamage({ add: d(1, 6) })] },
    ] });
export const monsterSlayerSlayersPrey = skill({ id: "monster-slayer-slayers-prey", name: "Добыча убийцы", from: { sub: sub.monsterSlayer, level: 3 }, source: { book: books.xge, page: 55 } }, [
    { name: "Выбрать добычу", how: bonus, at: creature(60, other, { sees: true }), do: [apply(slayersPrey, sooner(untilShortRest, untilLongRest))] },
]);
const preyWard = debuff({ id: "monster-slayer-supernatural-defense", name: "Добыча изучена", parts: [
        { name: "+1к6 к спасброску или побегу", how: auto, by: source, on: [on.save(source, causedBy(bearer)), on.check(source, from(acts.escape), causedBy(bearer))], do: [bendRoll({ add: d(1, 6) })] },
    ] });
export const monsterSlayerSupernaturalDefense = skill({ id: "monster-slayer-supernatural-defense", name: "Сверхъестественная защита", from: { sub: sub.monsterSlayer, level: 7 }, source: { book: books.xge, page: 55 } }, [
    { name: "Защита от добычи", how: auto, on: on.applied(other, slayersPrey, mine(slayersPrey, victim)), at: at(victim), do: [apply(preyWard, asLong(mine(slayersPrey, bearer)))] },
]);
const nemesisUses = pool("monster-slayer-magic-users-nemesis", "Враг заклинателя", 1, "short");
export const monsterSlayerMagicUsersNemesis = skill({ id: "monster-slayer-magic-users-nemesis", name: "Враг заклинателя", from: { sub: sub.monsterSlayer, level: 11 }, source: { book: books.xge, page: 55 } }, [
    { name: "Сорвать заклинание", how: reaction, on: on.cast(other), needs: [within(60, actor), sees(me, actor)], cost: [spend(nemesisUses)], at: at(actor), check: save(wis, spellDc), do: [stop("spell")] },
    { name: "Сорвать телепортацию", how: reaction, on: on.moveStart(other, movedBy("teleport")), needs: [within(60, actor), sees(me, actor)], cost: [spend(nemesisUses)], at: at(actor), check: save(wis, spellDc), do: [stop("move")] },
]);
