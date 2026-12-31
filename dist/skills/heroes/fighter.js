// Умения воина.
import { able, action, active, actor, acts, adv, again, ally, any, anyone, apply, area, armHas, armorKinds, at, atLeast, attacks, attacksHalf, attempt, auto, away, bearer, bendDamage, bendRoll, blowIs, blowMod, blows, bludgeoning, bonus, books, breakFree, buff, byLevel, card, carries, castBefore, causedBy, cha, checkOf, con, conditions, creature, d, damage, dc, debuff, dex, dis, each, either, eitherAt, end, endThis, feet, fighter, fire, firstTime, foe, force, forever, free, from, gain, gains, half, halfUp, heal, hears, holding, hours, ignore, immuneTo, inRange, int, item, itemStep, jumpOnly, later, level, line, located, long, lose, magicSave, me, mine, minutes, mod, mounted, move, movedAtLeast, movedInReach, myTurn, named, natural, necrotic, noLess, not, num, object, of, on, oncePerTurn, oneAttack, option, other, passive, physical, pickOne, piercing, poison, pool, poolIs, prof, proficientCheck, props, psychic, reaction, reactionOf, resist, same, samePlane, save, saveAgainst, saveEnds, say, sees, sense, sightUpTo, sizeUpTo, sizes, skill, skills, slashing, soleWeapon, source, speed, speedSet, spend, sphere, stats, stop, str, sub, succeeded, sum, target, tempHp, test, times, tools, totalFrom, touches, tune, turnOf, untilNextEnd, untilNextStart, untilTurnEnd, uses, victim, weapon, weapons, wearing, when, whileMoving, willing, wis, within, worn } from "../kit/index.js";
// ── Боевые стили ──
export const fighterFightingStyleArchery = skill({ id: "fighter-fighting-style-archery", name: "Боевой стиль: Стрельба", from: { cls: fighter, level: 1, selected: true }, source: { book: books.phb, page: 72 } }, [passive("Меткость", [num(stats.attack, 2, blowIs(blows.rangedWeapon))])]);
export const fighterFightingStyleDefense = skill({ id: "fighter-fighting-style-defense", name: "Боевой стиль: Оборона", from: { cls: fighter, level: 1, selected: true }, source: { book: books.phb, page: 72 } }, [passive("КД", [num(stats.ac, 1)], wearing(armorKinds.any))]);
export const fighterFightingStyleDueling = skill({ id: "fighter-fighting-style-dueling", name: "Боевой стиль: Дуэлянт", from: { cls: fighter, level: 1, selected: true }, source: { book: books.phb, page: 72 } }, [
    passive("Урон", [num(stats.damage, 2, blowIs(blows.meleeWeapon, blows.oneHanded))], soleWeapon),
]);
export const fighterFightingStyleGreatWeaponFighting = skill({ id: "fighter-fighting-style-great-weapon-fighting", name: "Боевой стиль: Сражение большим оружием", from: { cls: fighter, level: 1, selected: true }, source: { book: books.phb, page: 72 } }, [
    { name: "Переброс урона", how: free, on: on.damage(me, anyone, blowIs(blows.meleeWeapon, blows.twoHanded), armHas(props.twoHanded, props.versatile)), do: [bendDamage({ reroll: "onesAndTwos", only: "weapon" })] },
]);
export const fighterFightingStyleProtection = skill({ id: "fighter-fighting-style-protection", name: "Боевой стиль: Защита", from: { cls: fighter, level: 1, selected: true }, source: { book: books.phb, page: 72 } }, [
    { name: "Помеха атаке", how: reaction, on: on.attack(other, other, sees(me, actor), within(5, victim)), needs: [holding(armorKinds.shield)], do: [bendRoll({ mode: "disadvantage" })] },
]);
// Отрицательный модификатор во второй руке и так уже в уроне.
export const fighterFightingStyleTwoWeaponFighting = skill({ id: "fighter-fighting-style-two-weapon-fighting", name: "Боевой стиль: Сражение двумя оружиями", from: { cls: fighter, level: 1, selected: true }, source: { book: books.phb, page: 72 } }, [
    passive("Урон второй руки", [num(stats.damage, atLeast(blowMod, 0), blowIs(blows.offhand))]),
]);
export const fighterFightingStyleBlindFighting = skill({ id: "fighter-fighting-style-blind-fighting", name: "Сражение вслепую", from: { cls: fighter, level: 1, selected: true }, source: { book: books.tce, page: 41 } }, [passive("Слепое зрение", [sense("blindsight", 10)])]);
export const fighterFightingStyleInterception = skill({ id: "fighter-fighting-style-interception", name: "Перехват", from: { cls: fighter, level: 1, selected: true }, source: { book: books.tce, page: 41 } }, [
    { name: "Перехватить удар", how: reaction, on: on.damage(other, other, any(blowIs(blows.melee), blowIs(blows.ranged)), sees(me, actor), within(5, victim)),
        needs: [holding(armorKinds.shield, blows.simple, blows.martial)], do: [bendDamage({ less: sum(d(1, 10), prof) })] },
]);
export const fighterFightingStyleThrownWeaponFighting = skill({ id: "fighter-fighting-style-thrown-weapon-fighting", name: "Сражение метательным оружием", from: { cls: fighter, level: 1, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Достать в броске", how: free, on: on.targeted(me, anyone, blowIs(blows.weapon, blows.thrown), armHas(props.thrown)), do: [itemStep("draw", "any", { to: me })] },
    passive("Урон", [num(stats.damage, 2, blowIs(blows.ranged, blows.weapon), armHas(props.thrown))]),
]);
export const fighterFightingStyleUnarmedFighting = skill({ id: "fighter-fighting-style-unarmed-fighting", name: "Сражение голыми руками", from: { cls: fighter, level: 1, selected: true }, source: { book: books.tce, page: 42 } }, [
    passive("Удар к6", [weapon([blows.unarmed], { die: d(1, 6), type: bludgeoning })], holding(blows.armed, armorKinds.shield)),
    passive("Удар к8", [weapon([blows.unarmed], { die: d(1, 8), type: bludgeoning })], not(holding(blows.armed, armorKinds.shield))),
    { name: "Урон захваченному", how: free, on: on.turnStart(me), at: creature("any", other, { if: [mine(conditions.grappled)] }), do: [damage(d(1, 4), bludgeoning)] },
]);
// ── Воин ──
export const secondWind = skill({ id: "second-wind", name: "Второе дыхание", from: { cls: fighter, level: 1 }, source: { book: books.phb, page: 72 } }, [
    { name: "Второе дыхание", how: bonus, cost: [uses(1, "short")], do: [heal(sum(d(1, 10), level(fighter)), { to: me })] },
]);
export const actionSurge1Use = skill({ id: "action-surge-1-use", name: "Всплеск действий (одно использование)", from: { cls: fighter, level: 2 }, source: { book: books.phb, page: 72 } }, [
    { name: "Ещё одно действие", how: free, needs: [myTurn], cost: [uses(1, "short")], do: [gain("action")] },
]);
export const extraAttack2 = skill({ id: "extra-attack-2", name: "Дополнительная атака (2)", from: { cls: fighter, level: 11 }, source: { book: books.phb, page: 71 } }, [passive("Три атаки", [attacks(3)], myTurn)]);
export const indomitable1Use = skill({ id: "indomitable-1-use", name: "Упорный (одно использование)", from: { cls: fighter, level: 9 }, source: { book: books.phb, page: 72 } }, [
    { name: "Переброс спасброска", how: free, on: on.saveFailed(me), cost: [uses(1, "long")], do: [bendRoll({ reroll: "takeNew" })] },
]);
// ── Чемпион ──
export const improvedCritical = skill({ id: "improved-critical", name: "Улучшенные критические попадания", from: { sub: sub.champion, level: 3 }, source: { book: books.phb, page: 75 } }, [passive("Крит 19–20", [weapon([blows.weapon], { critFrom: 19 })])]);
export const remarkableAthlete = skill({ id: "remarkable-athlete", name: "Выдающийся атлет", from: { sub: sub.champion, level: 7 }, source: { book: books.phb, page: 75 } }, [
    passive("Проверки", [num(stats.check(str), halfUp(prof), not(proficientCheck)), num(stats.check(dex), halfUp(prof), not(proficientCheck)), num(stats.check(con), halfUp(prof), not(proficientCheck)),
        num(stats.initiative, halfUp(prof))]),
    passive("Прыжок в длину с разбега", [jumpOnly("long", "add", mod(str), movedAtLeast(10))]),
]);
// ── Мастер боевых искусств ──
// Ступень 0 — у кого подкласса нет: ему кость дают «Превосходная техника» или «Воинский адепт», и она к6.
/** Та кость, которой заплатили: своя растёт с уровнем, дополнительная всегда к6. */
export const superiorityDie = named("superiority-die", "Кость превосходства", of("spentDie"));
const battleMasterDie = byLevel(sub.battleMaster, { 0: d(1, 6), 3: d(1, 8), 10: d(1, 10) });
export const superiorityDiceCount = named("superiority-dice-count", "Число костей превосходства", byLevel(sub.battleMaster, { 3: 4, 7: 5 }));
export const superiorityDice = pool("superiority-dice", "Кости превосходства", superiorityDiceCount, "short", battleMasterDie);
/** Кости к6 от «Превосходной техники» и «Воинского адепта»: каждое добавляет одну через tune(extraSuperiorityCount, { add: 1 }). */
export const extraSuperiorityCount = named("extra-superiority-count", "Число дополнительных костей превосходства", 0);
export const extraSuperiorityDice = pool("extra-superiority-dice", "Дополнительные кости превосходства", extraSuperiorityCount, "short", d(1, 6));
const payDie = either([spend(superiorityDice)], [spend(extraSuperiorityDice)]);
/** В одной атаке — один приём. */
const maneuverOfAttack = pool("maneuver-of-attack", "Приём в этой атаке", 1, "attack");
const maneuverCost = [payDie, spend(maneuverOfAttack)];
// Приём, который сам начинает удар: занимает место приёма уже в этом новом ударе.
const maneuverTaken = buff({ id: "maneuver-taken", name: "Удар приёмом", parts: [{ name: "Занять приём", how: auto, on: on.attack(bearer, anyone), do: [lose(maneuverOfAttack), endThis] }] });
export const maneuverDc = named("maneuver-dc", "Сложность приёма", atLeast(dc(str), dc(dex)));
const maneuverHit = on.hit(me, anyone, blowIs(blows.weapon));
export const battleMasterKnowYourEnemy = card({ id: "battle-master-know-your-enemy", name: "Познай своего врага", from: { sub: sub.battleMaster, level: 7 }, source: { book: books.phb, page: 73 } }, { how: long(minutes(1)) });
const footworkGuard = buff({ id: "maneuver-evasive-footwork", name: "Уклоняется на ходу", mods: [num(stats.ac, of("power"))] });
export const maneuverEvasiveFootwork = skill({ id: "maneuver-evasive-footwork", name: "Активное уклонение", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 73 } }, [
    { name: "Прибавить к КД", how: free, on: on.moveStart(me), cost: [payDie], do: [apply(footworkGuard, whileMoving(me), { to: me, power: superiorityDie })] },
]);
// Досягаемость нужна до выбора цели, поэтому выпад включают заранее, а действует он на одну атаку.
const lungeReady = buff({ id: "maneuver-lunging-attack", name: "Выпад", mods: [num(stats.reach, 5, blowIs(blows.melee, blows.weapon))], ends: [on.miss(bearer, anyone, blowIs(blows.melee, blows.weapon))], parts: [
        { name: "Занять приём", how: auto, on: on.attack(bearer, anyone, blowIs(blows.melee, blows.weapon)), do: [lose(maneuverOfAttack)] },
        { name: "Урон с выпада", how: auto, on: on.damage(bearer, anyone, blowIs(blows.melee, blows.weapon)), do: [bendDamage({ add: superiorityDie }), endThis] },
    ] });
export const maneuverLungingAttack = skill({ id: "maneuver-lunging-attack", name: "Атака с выпадом", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 73 } }, [
    { name: "Выпад", how: free, needs: [myTurn], cost: [payDie], do: [apply(lungeReady, untilTurnEnd(me), { to: me })] },
]);
// Цель удара не бьёт вслед только этого союзника; остальные враги бьют как обычно.
const maneuveringFoe = debuff({ id: "maneuver-maneuvering-attack-foe", name: "Отвлечён от союзника" });
const maneuveringAlly = buff({ id: "maneuver-maneuvering-attack", name: "Манёвр по команде", mods: [ignore("opportunity", active(maneuveringFoe, actor))], parts: [
        { name: "Отойти", how: reaction, on: on.applied(bearer), do: [move("walk", "half", { to: bearer }), endThis] },
    ] });
export const maneuverManeuveringAttack = skill({ id: "maneuver-maneuvering-attack", name: "Атака с манёвром", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 73 } }, [
    { name: "Урон и манёвр союзника", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim), do: [
            bendDamage({ add: superiorityDie }), apply(maneuveringFoe, untilTurnEnd(me)),
            each(creature("any", ally, { if: [any(sees(target, me), hears(target, me))] }), apply(maneuveringAlly, untilTurnEnd(me))),
        ] },
]);
export const maneuverMenacingAttack = skill({ id: "maneuver-menacing-attack", name: "Атака с угрозой", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 73 } }, [
    { name: "Урон и испуг", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim),
        do: [bendDamage({ add: superiorityDie }), attempt(save(wis, maneuverDc), [apply(conditions.frightened, untilNextEnd(me))])] },
]);
const feinted = debuff({ id: "maneuver-feinting-attack", name: "Обманут финтом", mods: [adv(stats.incoming, same(actor, source))], ends: [on.miss(source, bearer)], parts: [
        { name: "Занять приём", how: auto, by: source, on: on.attack(source, bearer), do: [lose(maneuverOfAttack, 1, source)] },
        { name: "Урон после финта", how: auto, by: source, on: on.damage(source, bearer, any(blowIs(blows.melee), blowIs(blows.ranged))), do: [bendDamage({ add: superiorityDie }), endThis] },
    ] });
export const maneuverFeintingAttack = skill({ id: "maneuver-feinting-attack", name: "Атака с финтом", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Финт", how: bonus, cost: [payDie], at: creature(5, other), do: [apply(feinted, untilTurnEnd(me))] },
]);
export const maneuverDisarmingAttack = skill({ id: "maneuver-disarming-attack", name: "Обезоруживающая атака", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Урон и выбить предмет", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim),
        do: [bendDamage({ add: superiorityDie }), attempt(save(str, maneuverDc), [itemStep("drop", "held", { count: 1 })])] },
]);
export const maneuverTripAttack = skill({ id: "maneuver-trip-attack", name: "Опрокидывающая атака", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Урон и опрокинуть", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim),
        do: [bendDamage({ add: superiorityDie }), when([sizeUpTo(target, sizes.large)], [attempt(save(str, maneuverDc), [apply(conditions.prone)])])] },
]);
export const maneuverRiposte = skill({ id: "maneuver-riposte", name: "Ответный удар", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Ударить в ответ", how: reaction, on: on.miss(other, me, blowIs(blows.melee)), needs: [holding(blows.meleeWeapon)], cost: [payDie], at: at(actor),
        do: [apply(maneuverTaken, untilTurnEnd(actor), { to: me }), again(acts.meleeStrike, { at: at(actor), arm: [blows.meleeWeapon], also: [num(stats.damage, superiorityDie)] })] },
]);
const distractedFoe = debuff({ id: "maneuver-distracting-strike", name: "Отвлечён", mods: [adv(stats.incoming, not(same(actor, source)))], ends: [on.attackRolled(anyone, bearer, not(same(actor, source)))] });
export const maneuverDistractingStrike = skill({ id: "maneuver-distracting-strike", name: "Отвлекающий удар", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Урон и отвлечь", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim), do: [bendDamage({ add: superiorityDie }), apply(distractedFoe, untilNextStart(me))] },
]);
export const maneuverParry = skill({ id: "maneuver-parry", name: "Парирование", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Парировать", how: reaction, on: on.damage(other, me, blowIs(blows.melee)), cost: [payDie], do: [bendDamage({ less: sum(superiorityDie, mod(dex)) })] },
]);
const goaded = debuff({ id: "maneuver-goading-attack", name: "Спровоцирован", mods: [dis(stats.attack, not(same(victim, source)))] });
export const maneuverGoadingAttack = skill({ id: "maneuver-goading-attack", name: "Провоцирующая атака", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Урон и вызов", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim),
        do: [bendDamage({ add: superiorityDie }), attempt(save(wis, maneuverDc), [apply(goaded, untilNextEnd(me))])] },
]);
export const maneuverRally = skill({ id: "maneuver-rally", name: "Сплочение", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Временные хиты", how: bonus, cost: [payDie], at: creature("any", ally, { if: [any(sees(target, me), hears(target, me))] }), do: [tempHp(sum(superiorityDie, mod(cha)))] },
]);
export const maneuverPushingAttack = skill({ id: "maneuver-pushing-attack", name: "Толкающая атака", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Урон и оттолкнуть", how: free, on: maneuverHit, cost: maneuverCost, at: at(victim),
        do: [bendDamage({ add: superiorityDie }), when([sizeUpTo(target, sizes.large)], [attempt(save(str, maneuverDc), [move("push", 15)])])] },
]);
export const maneuverPrecisionAttack = skill({ id: "maneuver-precision-attack", name: "Точная атака", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Прибавить к атаке", how: free, on: [on.attack(me, anyone, blowIs(blows.weapon)), on.attackRolled(me, anyone, blowIs(blows.weapon))], cost: maneuverCost, do: [bendRoll({ add: superiorityDie })] },
]);
export const maneuverCommandersStrike = skill({ id: "maneuver-commanders-strike", name: "Удар командующего", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Удар союзника", how: bonus, cost: [oneAttack, payDie, reactionOf(target)], at: creature("any", ally, { if: [any(sees(target, me), hears(target, me))] }),
        do: [again(acts.strike, { who: target, also: [num(stats.damage, superiorityDie)] })] },
]);
// Попал ли бы бросок по второму, решает стол после траты кости: КД второго игроку не показывают.
export const maneuverSweepingAttack = skill({ id: "maneuver-sweeping-attack", name: "Широкая атака", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.phb, page: 74 } }, [
    { name: "Задеть второго", how: free, on: on.hit(me, anyone, blowIs(blows.melee, blows.weapon)), cost: maneuverCost,
        at: creature("weapon", other, { if: [not(same(target, victim)), within(5, target, victim)] }), do: [when([any(natural(20), totalFrom(of("ac", target)))], [damage(superiorityDie, "blow", { flat: true })])] },
]);
// ── Мистический рыцарь ──
// Нельзя выбить именно связанное оружие, поэтому влияние висит на нём.
const bondedWeapon = buff({ id: "eldritch-knight-weapon-bond", name: "Связано с вами", single: 2, mods: [immuneTo("disarm", able(source))] });
export const eldritchKnightWeaponBond = skill({ id: "eldritch-knight-weapon-bond", name: "Связь с оружием", from: { sub: sub.eldritchKnight, level: 3 }, source: { book: books.phb, page: 75 } }, [
    { name: "Связать оружие", how: long(hours(1)), at: object("touch", "weapon"), do: [apply(bondedWeapon, forever)] },
    { name: "Разорвать связь", how: free, at: object("any", "weapon", { if: [mine(bondedWeapon)] }), do: [end([bondedWeapon])] },
    { name: "Призвать в руку", how: bonus, at: object("any", "weapon", { if: [mine(bondedWeapon), samePlane(target, me)] }), do: [itemStep("call")] },
]);
export const eldritchKnightWarMagic = skill({ id: "eldritch-knight-war-magic", name: "Боевая магия", from: { sub: sub.eldritchKnight, level: 7 }, source: { book: books.phb, page: 75 } }, [
    { name: "Атака после заговора", how: bonus, needs: [castBefore({ cantrip: true, time: "action" })], do: [again(acts.strike)] },
]);
const eldritchStruck = debuff({ id: "eldritch-knight-eldritch-strike", name: "Уязвим к вашей магии", mods: [dis(stats.saves, magicSave, causedBy(source))], ends: [on.saveRolled(bearer, magicSave, causedBy(source))] });
export const eldritchKnightEldritchStrike = skill({ id: "eldritch-knight-eldritch-strike", name: "Мистический удар", from: { sub: sub.eldritchKnight, level: 10 }, source: { book: books.phb, page: 75 } }, [
    { name: "Помеха на спасбросок", how: auto, on: on.hit(me, anyone, blowIs(blows.weapon)), at: at(victim), do: [apply(eldritchStruck, untilNextEnd(me))] },
]);
// ── Мастер боевых искусств: приёмы из «Котла Таши» ──
export const maneuverGrapplingStrike = skill({ id: "maneuver-grappling-strike", name: "Атака с захватом", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Захват после удара", how: bonus, on: on.hit(me, anyone, blowIs(blows.melee, blows.weapon)), needs: [myTurn], cost: [payDie], at: at(victim),
        do: [again(acts.grapple, { at: at(victim), also: [num(stats.check(skills.athletics), superiorityDie)] })] },
]);
export const maneuverQuickToss = skill({ id: "maneuver-quick-toss", name: "Быстрый бросок", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Быстрый бросок", how: bonus, needs: [carries(props.thrown)], cost: [payDie],
        do: [itemStep("draw", "any", { to: me }), apply(maneuverTaken, untilTurnEnd(me), { to: me }), again(acts.rangedStrike, { arm: [props.thrown], also: [num(stats.damage, superiorityDie)] })] },
]);
export const maneuverReady = skill({ id: "maneuver-ready", name: "Готовность", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Удар навстречу", how: reaction, on: on.entersReach(other, me, sees(me, actor)), needs: [holding(blows.meleeWeapon)], cost: [payDie], at: at(actor),
        do: [apply(maneuverTaken, untilTurnEnd(actor), { to: me }), again(acts.meleeStrike, { at: at(actor), arm: [blows.meleeWeapon], also: [num(stats.damage, superiorityDie)] })] },
]);
export const maneuverAmbush = skill({ id: "maneuver-ambush", name: "Засада", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Кость к броску", how: free, on: [on.check(me, checkOf(skills.stealth)), on.initiative(me)], needs: [able(me)], cost: [payDie], do: [bendRoll({ add: superiorityDie })] },
]);
export const maneuverCommandingPresence = card({ id: "maneuver-commanding-presence", name: "Командирский напор", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, { how: free, cost: [payDie] });
export const maneuverTacticalAssessment = skill({ id: "maneuver-tactical-assessment", name: "Тактическая оценка", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Кость к проверке", how: free, on: on.check(me, checkOf(skills.insight, skills.history, skills.investigation)), cost: [payDie], do: [bendRoll({ add: superiorityDie })] },
]);
const baitGuard = buff({ id: "maneuver-bait-and-switch", name: "Прикрыт подменой", mods: [num(stats.ac, of("power"))] });
export const maneuverBaitAndSwitch = skill({ id: "maneuver-bait-and-switch", name: "Подмена", from: { sub: sub.battleMaster, level: 3, selected: true }, source: { book: books.tce, page: 42 } }, [
    { name: "Поменяться местами", how: free, needs: [myTurn], cost: [payDie, feet(5)], at: creature(5, other, { if: [willing(target), able(target)] }), do: [
            move("swap", 5, { quiet: true }),
            pickOne({ option: option("bait-guard-me", "КД вам"), do: [apply(baitGuard, untilNextStart(me), { to: me, power: superiorityDie })] }, { option: option("bait-guard-other", "КД ему"), do: [apply(baitGuard, untilNextStart(me), { power: superiorityDie })] }),
        ] },
]);
// ── Пси-воин ──
export const psiWarriorDie = named("psi-warrior-die", "Кость псионической энергии", byLevel(fighter, { 3: d(1, 6), 5: d(1, 8), 11: d(1, 10) }));
export const psiWarriorDice = pool("psi-warrior-dice", "Кости псионической энергии", times(prof, 2), "long", psiWarriorDie);
const psiWarriorMoves = pool("psi-warrior-movement", "Телекинетическое передвижение", 1, "short");
/** Метка на тот же ход: по ней откликаются умения, которые улучшают Псионический удар. */
export const psiStruck = debuff({ id: "psi-warrior-strike", name: "Задет Псионическим ударом" });
export const psiWarriorPsionicPower = skill({ id: "psi-warrior-psionic-power", name: "Псионическая сила", from: { sub: sub.psiWarrior, level: 3 }, source: { book: books.tce, page: 42 } }, [
    { name: "Вернуть кость", how: bonus, needs: [poolIs(psiWarriorDice, "notFull")], cost: [uses(1, "short")], do: [gain(psiWarriorDice, 1)] },
    { name: "Защитное поле", how: reaction, on: [on.damage(anyone, me), on.damage(anyone, other, within(30, victim), sees(me, victim))], cost: [spend(psiWarriorDice)],
        do: [bendDamage({ less: atLeast(sum(psiWarriorDie, mod(int)), 1) })] },
    { name: "Псионический удар", how: free, on: on.damage(me, anyone, blowIs(blows.armed), within(30, victim)), cost: [spend(psiWarriorDice), oncePerTurn], at: at(victim),
        do: [bendDamage({ add: sum(psiWarriorDie, mod(int)), type: force }), apply(psiStruck, untilTurnEnd(me))] },
    { name: "Телекинетическое передвижение", how: action, cost: [either([spend(psiWarriorMoves)], [spend(psiWarriorDice)])],
        at: eitherAt(object(30, "any", { if: [sizeUpTo(target, sizes.large), not(worn(target))] }), creature(30, other, { if: [willing(target)] })), do: [move("slide", 30, { where: [sees(me, target)] })] },
    { name: "Предмет в руку", how: action, cost: [either([spend(psiWarriorMoves)], [spend(psiWarriorDice)])], at: object(30, "any", { if: [sizeUpTo(target, sizes.tiny), not(worn(target))] }), do: [itemStep("take", "any", { to: me })] },
    { name: "Предмет из руки", how: action, cost: [either([spend(psiWarriorMoves)], [spend(psiWarriorDice)])], at: object("touch", "any", { if: [sizeUpTo(target, sizes.tiny), touches(me, target)] }), do: [move("slide", 30, { where: [sees(me, target)] })] },
]);
const psiLeaping = buff({ id: "psi-warrior-leap", name: "Пси-прыжок", mods: [gains("fly", times(of("speed", me), 2))] });
export const psiWarriorTelekineticAdept = skill({ id: "psi-warrior-telekinetic-adept", name: "Адепт-телекинетик", from: { sub: sub.psiWarrior, level: 7 }, source: { book: books.tce, page: 43 } }, [
    { name: "Пси-прыжок", how: bonus, cost: [either([uses(1, "short")], [spend(psiWarriorDice)])], do: [apply(psiLeaping, untilTurnEnd(me), { to: me })] },
    { name: "Телекинетический толчок", how: free, on: on.applied(anyone, psiStruck, mine(psiStruck, actor)), at: at(actor), check: save(str, dc(int)), do: [
            pickOne({ option: option("psi-prone", "Сбить с ног"), do: [apply(conditions.prone)] }, { option: option("psi-push", "Оттолкнуть"), do: [move("push", 10)] }),
        ] },
]);
export const psiWarriorGuardedMind = skill({ id: "psi-warrior-guarded-mind", name: "Защищённый разум", from: { sub: sub.psiWarrior, level: 10 }, source: { book: books.tce, page: 43 } }, [
    passive("Сопротивление психическому", [resist([psychic])]),
    { name: "Стряхнуть чары и страх", how: free, on: on.turnStart(me), needs: [any(active(conditions.charmed), active(conditions.frightened))], cost: [spend(psiWarriorDice)],
        do: [end([conditions.charmed, conditions.frightened], { to: me })] },
]);
export const fighterFightingStyleSuperiorTechnique = skill({ id: "fighter-fighting-style-superior-technique", name: "Превосходная техника", from: { cls: fighter, level: 1, selected: true }, source: { book: books.tce, page: 41 } }, [passive("Кость превосходства", [tune(extraSuperiorityCount, { add: 1 })])]);
export const martialAdept = skill({ id: "martial-adept", name: "Воинский адепт", from: { feat: true }, source: { book: books.phb, page: 166 } }, [passive("Кость превосходства", [tune(extraSuperiorityCount, { add: 1 })])]);
// ── Рунный рыцарь ──
export const giantsMightDie = named("giants-might-die", "Урон Мощи великана", byLevel(fighter, { 3: d(1, 6), 10: d(1, 8) }));
export const giantsMight = buff({ id: "giants-might", name: "Мощь великана", mods: [noLess(stats.size, sizes.large.step), adv(stats.check(str)), adv(stats.save(str))], parts: [
        { name: "Удар великана", how: free, on: on.damage(bearer, anyone, blowIs(blows.weapon)), cost: [oncePerTurn], do: [bendDamage({ add: giantsMightDie })] },
    ] });
export const runeKnightGiantsMight = skill({ id: "rune-knight-giants-might", name: "Мощь великана", from: { sub: sub.runeKnight, level: 3 }, source: { book: books.tce, page: 45 } }, [
    { name: "Вырасти", how: bonus, cost: [uses(prof, "long")], do: [apply(giantsMight, minutes(1), { to: me })] },
]);
export const runeKnightRunicShield = skill({ id: "rune-knight-runic-shield", name: "Рунический щит", from: { sub: sub.runeKnight, level: 7 }, source: { book: books.tce, page: 45 } }, [
    { name: "Перебросить атаку", how: reaction, on: on.hit(anyone, other, within(60, victim), sees(me, victim)), cost: [uses(prof, "long")], do: [bendRoll({ reroll: "takeNew" })] },
]);
export const runeDc = named("rune-dc", "Сложность рун", dc(con));
// TCE 44. Руны наносят на свои вещи после каждого долгого отдыха, поэтому у рунного рыцаря они всегда с собой.
const stoneMarked = item("rune-stone-item", "Предмет с Каменной руной"), withStoneRune = carries(stoneMarked);
const frostMarked = item("rune-frost-item", "Предмет с Ледяной руной"), withFrostRune = carries(frostMarked);
const cloudMarked = item("rune-cloud-item", "Предмет с Облачной руной"), withCloudRune = carries(cloudMarked);
const fireMarked = item("rune-fire-item", "Предмет с Огненной руной"), withFireRune = carries(fireMarked);
const hillMarked = item("rune-hill-item", "Предмет с Холмовой руной"), withHillRune = carries(hillMarked);
const stormMarked = item("rune-storm-item", "Предмет со Штормовой руной"), withStormRune = carries(stormMarked);
const stoneStupor = debuff({ id: "rune-stone", name: "Ступор Каменной руны", with: [conditions.charmed], also: [conditions.incapacitated], mods: [speedSet(0)], parts: [saveEnds(save(wis, runeDc), on.turnEnd(bearer))] });
export const runeStone = skill({ id: "rune-stone", name: "Каменная руна", from: { sub: sub.runeKnight, level: 3, selected: true }, source: { book: books.tce, page: 44 } }, [
    passive("Пока руна с вами", [adv(stats.check(skills.insight)), sense("darkvision", 120)], withStoneRune),
    { name: "Пробудить", how: reaction, on: on.turnEnd(other, sees(me, actor), within(30, actor)), needs: [withStoneRune], cost: [uses(1, "short")], at: at(actor), check: save(wis, runeDc), do: [apply(stoneStupor, minutes(1))] },
], { gives: [{ what: stoneMarked }] });
const frostSturdy = buff({ id: "rune-frost", name: "Стойкость Ледяной руны", mods: [num(stats.check(str), 2), num(stats.check(con), 2), num(stats.save(str), 2), num(stats.save(con), 2)] });
export const runeFrost = skill({ id: "rune-frost", name: "Ледяная руна", from: { sub: sub.runeKnight, level: 3, selected: true }, source: { book: books.tce, page: 44 } }, [
    passive("Пока руна с вами", [adv(stats.check(skills.animalHandling)), adv(stats.check(skills.intimidation))], withFrostRune),
    { name: "Пробудить", how: bonus, needs: [withFrostRune], cost: [uses(1, "short")], do: [apply(frostSturdy, minutes(10), { to: me })] },
], { gives: [{ what: frostMarked }] });
export const runeCloud = skill({ id: "rune-cloud", name: "Облачная руна", from: { sub: sub.runeKnight, level: 3, selected: true }, source: { book: books.tce, page: 44 } }, [
    passive("Пока руна с вами", [adv(stats.check(skills.sleightOfHand)), adv(stats.check(skills.deception))], withCloudRune),
    { name: "Пробудить", how: reaction, on: [on.hit(anyone, me), on.hit(anyone, other, within(30, victim), sees(me, victim))], needs: [withCloudRune], cost: [uses(1, "short")],
        do: [stop("attack", { redirect: creature(30, anyone, { if: [not(same(target, actor)), not(same(target, victim))] }) })] },
], { gives: [{ what: cloudMarked }] });
const fireShackled = debuff({ id: "rune-fire", name: "Огненные оковы", with: [conditions.restrained], parts: [
        { name: "Оковы жгут", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(d(2, 6), fire)] },
        saveEnds(save(str, runeDc), on.turnEnd(bearer)),
    ] });
export const runeFire = skill({ id: "rune-fire", name: "Огненная руна", from: { sub: sub.runeKnight, level: 3, selected: true }, source: { book: books.tce, page: 44 } }, [
    // Бонус мастерства уже есть в проверке владеющего, здесь добавляется второй такой же.
    passive("Пока руна с вами", [num(stats.checks, prof, checkOf(...Object.values(tools)), proficientCheck)], withFireRune),
    { name: "Пробудить", how: free, on: on.hit(me, anyone, blowIs(blows.weapon)), needs: [withFireRune], cost: [uses(1, "short")], at: at(victim),
        do: [bendDamage({ add: d(2, 6), type: fire }), attempt(save(str, runeDc), [apply(fireShackled, minutes(1))])] },
], { gives: [{ what: fireMarked }] });
const hillHardy = buff({ id: "rune-hill", name: "Крепость Холмовой руны", mods: [resist(physical)] });
export const runeHill = skill({ id: "rune-hill", name: "Холмовая руна", from: { sub: sub.runeKnight, level: 7, selected: true }, source: { book: books.tce, page: 45 } }, [
    passive("Пока руна с вами", [adv(stats.saves, saveAgainst(conditions.poisoned)), resist([poison])], withHillRune),
    { name: "Пробудить", how: bonus, needs: [withHillRune], cost: [uses(1, "short")], do: [apply(hillHardy, minutes(1), { to: me })] },
], { gives: [{ what: hillMarked }] });
const stormProphecy = buff({ id: "rune-storm", name: "Пророческое состояние", needs: [able(bearer)], parts: [
        { name: "Предвидение", how: reaction, on: [on.attack(anyone, anyone, within(60, actor)), on.save(anyone, within(60, actor)), on.check(anyone, within(60, actor))], do: [
                pickOne({ option: option("storm-better", "Преимущество"), do: [bendRoll({ mode: "advantage" })] }, { option: option("storm-worse", "Помеха"), do: [bendRoll({ mode: "disadvantage" })] }),
            ] },
    ] });
export const runeStorm = skill({ id: "rune-storm", name: "Штормовая руна", from: { sub: sub.runeKnight, level: 7, selected: true }, source: { book: books.tce, page: 45 } }, [
    passive("Знание магии", [adv(stats.check(skills.arcana))], withStormRune),
    passive("Не застать врасплох", [immuneTo("surprise")], withStormRune, able(me)),
    { name: "Пробудить", how: bonus, needs: [withStormRune], cost: [uses(1, "short")], do: [apply(stormProphecy, minutes(1), { to: me })] },
], { gives: [{ what: stormMarked }] });
// ── Рыцарь Пурпурного Дракона ──
export const purpleDragonKnightRallyingCry = skill({ id: "purple-dragon-knight-rallying-cry", name: "Сплачивающий клич", from: { sub: sub.purpleDragonKnight, level: 3 }, source: { book: books.scag, page: 128 } }, [
    { name: "Лечение союзникам", how: free, on: on.used(me, secondWind), at: creature(60, ally, { count: 3, if: [sees(target, me), hears(target, me)] }), do: [heal(level(fighter))] },
]);
export const purpleDragonKnightInspiringSurge = skill({ id: "purple-dragon-knight-inspiring-surge", name: "Вдохновляющий всплеск", from: { sub: sub.purpleDragonKnight, level: 10 }, source: { book: books.scag, page: 128 } }, [
    { name: "Атака союзника", how: free, on: on.used(me, actionSurge1Use), cost: [reactionOf(target)], at: creature(60, ally, { if: [sees(target, me), hears(target, me)] }), do: [again(acts.strike, { who: target })] },
]);
// ── Кавалерист ──
export const cavalierBornToTheSaddle = skill({ id: "cavalier-born-to-the-saddle", name: "Рождённый в седле", from: { sub: sub.cavalier, level: 3 }, source: { book: books.xge, page: 18 } }, [
    passive("Удержаться в седле", [adv(stats.saves, from(acts.stayMounted))]),
    { name: "Приземлиться на ноги", how: auto, on: on.fell(me, mounted(me)), needs: [able(me)], do: [move("beside", 10, { to: me }), end([conditions.prone], { to: me })] },
    passive("Быстро сесть и слезть", [tune(acts.mount, { set: 5 })]),
]);
export const cavalierMarkStrikes = pool("cavalier-mark-strikes", "Особые атаки по метке", atLeast(mod(str), 1), "long");
const cavalierRevenge = debuff({ id: "cavalier-unwavering-mark-strike", name: "Открыт для особой атаки", parts: [
        { name: "Особая атака", how: bonus, by: source, cost: [spend(cavalierMarkStrikes)], at: at(bearer), do: [again(acts.meleeStrike, { at: at(bearer), also: [adv(stats.attack), num(stats.damage, half(level(fighter)))] }), endThis] },
    ] });
export const cavalierMark = debuff({ id: "cavalier-unwavering-mark", name: "Непоколебимая метка", mods: [dis(stats.attack, within(5, bearer, source), not(same(victim, source)))], needs: [able(source)], ends: [on.died(source)], parts: [
        { name: "Ранил другого", how: auto, on: on.damage(bearer, anyone, not(same(victim, source))), needs: [firstTime("turn")], do: [later(on.turnStart(source), apply(cavalierRevenge, untilTurnEnd(source), { to: bearer }))] },
    ] });
export const cavalierUnwaveringMark = skill({ id: "cavalier-unwavering-mark", name: "Непоколебимая метка", from: { sub: sub.cavalier, level: 3 }, source: { book: books.xge, page: 18 } }, [
    // Новая метка снимает с цели прежнюю, чья бы она ни была.
    { name: "Пометить", how: free, on: on.hit(me, anyone, blowIs(blows.melee, blows.weapon)), at: at(victim), do: [end([cavalierMark]), apply(cavalierMark, untilNextEnd(me))] },
]);
const cavalierWarded = buff({ id: "cavalier-warding-maneuver", name: "Удар принят вскользь", mods: [resist("all")], ends: [on.hurt(bearer)] });
export const cavalierWardingManeuver = skill({ id: "cavalier-warding-maneuver", name: "Защитный маневр", from: { sub: sub.cavalier, level: 7 }, source: { book: books.xge, page: 18 } }, [
    { name: "Защитный маневр", how: reaction, on: [on.hit(anyone, me), on.hit(anyone, other, within(5, victim), sees(me, victim))], needs: [holding(blows.meleeWeapon, armorKinds.shield)], cost: [uses(atLeast(mod(con), 1), "long")], at: at(victim),
        do: [bendRoll({ addAc: d(1, 8) }), when([succeeded], [apply(cavalierWarded, untilTurnEnd(actor))])] },
]);
const cavalierHalted = debuff({ id: "cavalier-hold-the-line", name: "Остановлен", mods: [speedSet(0)] });
export const cavalierHoldTheLine = skill({ id: "cavalier-hold-the-line", name: "Держать строй", from: { sub: sub.cavalier, level: 10 }, source: { book: books.xge, page: 19 } }, [
    { name: "Держать строй", how: reaction, on: on.moved(foe, movedInReach(5, actor)), at: at(actor), do: [again(acts.opportunity, { at: at(actor) })] },
    { name: "Остановить", how: auto, on: on.hit(me, anyone, blowIs(blows.opportunity)), at: at(victim), do: [apply(cavalierHalted, untilTurnEnd(victim))] },
]);
// ── Мистический лучник ──
export const arcaneArcherMagicArrow = skill({ id: "arcane-archer-magic-arrow", name: "Зачарованная стрела", from: { sub: sub.arcaneArcher, level: 7 }, source: { book: books.xge, page: 20 } }, [passive("Магическая стрела", [weapon([weapons.shortbow, weapons.longbow], { magical: true })])]);
export const arcaneArcherCurvingShot = skill({ id: "arcane-archer-curving-shot", name: "Странствующая стрела", from: { sub: sub.arcaneArcher, level: 7 }, source: { book: books.xge, page: 20 } }, [
    { name: "Перебросить в другую цель", how: bonus, on: on.miss(me, anyone, blowIs(blows.weapon, blows.magical), armHas(weapons.shortbow, weapons.longbow)),
        at: creature(60, other, { of: victim, if: [not(same(target, victim))] }), do: [stop("attack", { redirect: at(target) }), bendRoll({ reroll: "takeNew" })] },
]);
export const arcaneShots = pool("arcane-shot", "Магический выстрел", 2, "short");
/** Один на ход на все варианты сразу. */
const arcaneShotTurn = pool("arcane-shot-turn", "Магический выстрел в этом ходу", 1, "turn");
export const arcaneShotDc = named("arcane-shot-dc", "Сложность Магического выстрела", dc(int));
const arcaneArrowHit = on.hit(me, anyone, blowIs(blows.weapon), armHas(weapons.shortbow, weapons.longbow), from(acts.attack));
const arcaneArrowCost = [spend(arcaneShots), spend(arcaneShotTurn)];
const arcaneBanished = debuff({ id: "arcane-shot-banishing-arrow", name: "Изгнан в Страну Фей", with: [conditions.incapacitated], mods: [away("elsewhere"), speedSet(0)], parts: [
        { name: "Вернуться", how: auto, on: on.ended(bearer), do: [move("back", 0, { to: bearer })] },
    ] });
export const arcaneShotBanishingArrow = skill({ id: "arcane-shot-banishing-arrow", name: "Изгоняющая стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    { name: "Изгоняющая стрела", how: free, on: arcaneArrowHit, cost: arcaneArrowCost, at: at(victim), check: save(cha, arcaneShotDc), do: [apply(arcaneBanished, untilNextEnd(target))] },
]);
const arcaneBeguiled = debuff({ id: "arcane-shot-beguiling-arrow", name: "Очарован союзником лучника", with: [conditions.charmed], ends: [on.attack(source, bearer), on.damage(source, bearer), on.save(bearer, causedBy(source))] });
export const arcaneShotBeguilingArrow = skill({ id: "arcane-shot-beguiling-arrow", name: "Обманная стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    { name: "Обманная стрела", how: free, on: arcaneArrowHit, cost: arcaneArrowCost, at: at(victim),
        do: [bendDamage({ add: d(2, 6), type: psychic }), attempt(save(wis, arcaneShotDc), [each(creature(30, ally, { of: victim }), apply(arcaneBeguiled, untilNextStart(me), { to: victim, source: target }))])] },
]);
export const arcaneShotBurstingArrow = skill({ id: "arcane-shot-bursting-arrow", name: "Взрывная стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    // Отдельный урон после попадания, не часть удара: крит его не удваивает.
    { name: "Взрывная стрела", how: free, on: arcaneArrowHit, cost: arcaneArrowCost, at: area(sphere(10), victim, anyone), do: [damage(d(2, 6), force, { flat: true })] },
]);
const arcaneEnfeebled = debuff({ id: "arcane-shot-enfeebling-arrow", name: "Ослаблен стрелой", mods: [attacksHalf(blowIs(blows.weapon))] });
export const arcaneShotEnfeeblingArrow = skill({ id: "arcane-shot-enfeebling-arrow", name: "Ослабляющая стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    { name: "Ослабляющая стрела", how: free, on: arcaneArrowHit, cost: arcaneArrowCost, at: at(victim),
        do: [bendDamage({ add: d(2, 6), type: necrotic }), attempt(save(con, arcaneShotDc), [apply(arcaneEnfeebled, untilNextStart(me))])] },
]);
const arcaneBrambles = debuff({ id: "arcane-shot-grasping-arrow", name: "В колючих зарослях", single: true, mods: [speed(-10, "all")], parts: [
        { name: "Заросли режут", how: auto, on: on.moved(bearer, movedAtLeast(1, bearer)), needs: [turnOf(bearer)], cost: [oncePerTurn], at: at(bearer), do: [damage(d(2, 6), slashing)] },
        breakFree(action, test(skills.athletics, arcaneShotDc), { helpers: 5 }),
    ] });
export const arcaneShotGraspingArrow = skill({ id: "arcane-shot-grasping-arrow", name: "Сжимающая стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    { name: "Сжимающая стрела", how: free, on: arcaneArrowHit, cost: arcaneArrowCost, at: at(victim), do: [bendDamage({ add: d(2, 6), type: poison }), apply(arcaneBrambles, minutes(1))] },
]);
export const arcaneShotPiercingArrow = skill({ id: "arcane-shot-piercing-arrow", name: "Пронзающая стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    { name: "Пронзающая стрела", how: free, needs: [holding(weapons.shortbow, weapons.longbow)], cost: [oneAttack, ...arcaneArrowCost], at: area(line(30, 1), "self", other, { through: true }), check: save(dex, arcaneShotDc, { half: true, noCover: true }),
        do: [damage(of("weaponDamage"), piercing), damage(d(1, 6), piercing)] },
]);
const arcaneSought = debuff({ id: "arcane-shot-seeking-arrow", name: "Найден стрелой", mods: [located(source)] });
export const arcaneShotSeekingArrow = skill({ id: "arcane-shot-seeking-arrow", name: "Ищущая стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 20 } }, [
    // Вне дальности лука или без пути стрела пропадает, а выстрел потрачен.
    { name: "Ищущая стрела", how: free, needs: [holding(weapons.shortbow, weapons.longbow)], cost: [oneAttack, ...arcaneArrowCost],
        at: creature("any", other, { if: [any(sees(me, target), say("видели цель за последнюю минуту"))] }),
        do: [when([inRange(target), say("до цели есть путь для стрелы")], [attempt(save(dex, arcaneShotDc, { half: true, noCover: true }), [damage(of("weaponDamage"), piercing), damage(d(1, 6), force), apply(arcaneSought, untilTurnEnd(me))])])] },
]);
const arcaneShadowed = debuff({ id: "arcane-shot-shadow-arrow", name: "Не видит дальше 5 футов", mods: [sightUpTo(5)] });
export const arcaneShotShadowArrow = skill({ id: "arcane-shot-shadow-arrow", name: "Теневая стрела", from: { sub: sub.arcaneArcher, level: 3, selected: true }, source: { book: books.xge, page: 21 } }, [
    { name: "Теневая стрела", how: free, on: arcaneArrowHit, cost: arcaneArrowCost, at: at(victim),
        do: [bendDamage({ add: d(2, 6), type: psychic }), attempt(save(wis, arcaneShotDc), [apply(arcaneShadowed, untilNextStart(me))])] },
]);
// ── Самурай ──
export const samuraiSpirit = pool("samurai-fighting-spirit", "Боевой дух", 3, "long");
const samuraiSpirited = buff({ id: "samurai-fighting-spirit", name: "Боевой дух", mods: [adv(stats.attack)] });
export const samuraiFightingSpirit = skill({ id: "samurai-fighting-spirit", name: "Боевой дух", from: { sub: sub.samurai, level: 3 }, source: { book: books.xge, page: 21 } }, [
    { name: "Боевой дух", how: bonus, cost: [spend(samuraiSpirit)], do: [apply(samuraiSpirited, untilTurnEnd(me), { to: me }), tempHp(byLevel(fighter, { 3: 5, 10: 10 }), me)] },
]);
export const samuraiTirelessSpirit = skill({ id: "samurai-tireless-spirit", name: "Неутомимая душа", from: { sub: sub.samurai, level: 10 }, source: { book: books.xge, page: 21 } }, [
    { name: "Вернуть Боевой дух", how: auto, on: on.initiative(me), needs: [poolIs(samuraiSpirit, "empty")], do: [gain(samuraiSpirit, 1)] },
]);
