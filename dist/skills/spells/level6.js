// Заклинания 6 круга.
import { above, acid, action, active, actor, acts, adv, again, airborne, any, anyone, apply, area, armorKinds, around, at, atDistance, atLeast, atMost, atNight, attack, attacks, attempt, aura, auto, ban, bearer, being, bendDamage, bendRoll, bendSpell, bestiary, beyond, blowIs, blows, bludgeoning, bonus, books, both, breakFree, buff, bySlot, canSpeak, carriesAt, cells, cha, changedForm, choice, chosen, clear, cold, con, concentration, conditions, cone, container, control, cornered, costly, creature, cube, cylinder, d, damage, damageIs, days, dead, debuff, dex, difficult, dis, each, eitherAt, end, endThis, everyoneIn, exhaustion, fallSpeed, fire, firstTime, flammable, force, forever, form, free, friends, fromBook, fullTerm, gains, ground, half, heal, hears, helper, hitDice, holder, holding, hours, hpFrom, hpIs, ignore, immuneDamage, immuneTo, inWater, inside, insideGround, int, isFlesh, isImmune, isObject, isOne, isTree, isType, isTypeOf, item, itemStep, kill, later, learn, level, light, lightning, line, long, lose, madeOfForce, magicDamage, magicSave, magical, master, me, mine, minus, minutes, mod, move, movedBy, must, myTurn, nearZone, necrotic, not, num, numberFrom, object, obscured, occupied, of, on, oneAttack, only, option, order, origin, other, passive, physical, pickOne, picked, piercing, place, placed, point, poison, pool, poolIs, proficient, proficientArmor, psychic, radiant, reaction, resist, rounds, same, samePlane, save, say, schools, sees, sense, shift, sizeFrom, sizeUpTo, sizes, slashing, slot, source, speedTimes, spell, spellCard, spellDc, spend, sphere, square, stacksFrom, stats, str, sum, summon, summoned, sunlight, target, telepathy, tell, tempHp, test, through, thunder, times, transform, turnOf, types, under, understands, underwater, unseen, untilLongRest, untilNextEnd, untilNextStart, upTo, usesAbility, victim, wall, weapon, weapons, when, whileSpell, willing, wis, within, worn, worse, zone } from "../kit/index.js";
import { protectionFromEvilAndGood, tangled } from "./level1.js";
import { magicCircle, stinkCloud, stinkingCloud, windBarrier, windWall } from "./level3.js";
import { gustOfWind, magicMouth, spikeGrowth, steadyGust, suggestion, thornField } from "./level2.js";
import { dancingLights, floatingLights } from "./level0.js";
// ── Вне боя: только карточка в листе ──
export const planarAlly = spellCard({ id: "planar-ally", name: "Планарный союзник", level: 6, school: schools.conjuration, cast: long(minutes(10)), components: ["v", "s"], source: { book: books.phb, page: 256 } });
export const programmedIllusion = spellCard({ id: "programmed-illusion", name: "Заданная иллюзия", level: 6, school: schools.illusion, cast: action, components: ["v", "s", "m"], material: { gold: 25 }, source: { book: books.phb, page: 225 } });
export const findThePath = spellCard({ id: "find-the-path", name: "Поиск пути", level: 6, school: schools.divination, cast: long(minutes(1)), components: ["v", "s", "m"], concentration: true, material: { gold: 100 }, source: { book: books.phb, page: 260 } });
// ── Превращение и одержимость ──
const sixthMinute = concentration(minutes(1)), sixthTen = concentration(minutes(10)), sixthHour = concentration(hours(1));
const stoneSaves = buff({ id: "flesh-to-stone-saves", name: "Успешные спасброски", stacks: 3 });
const stoneFailures = debuff({ id: "flesh-to-stone-failures", name: "Провалы", stacks: 3 });
const stoneStatue = debuff({ id: "flesh-to-stone-statue", name: "Окаменение", with: [conditions.petrified], permanentAtEnd: true });
const petrifySave = save(con, spellDc, { against: [conditions.petrified] });
const stiffening = debuff({ id: "flesh-to-stone", name: "Твердеющая плоть", with: [conditions.restrained], parts: [
        { name: "Окаменение", how: auto, on: on.turnEnd(bearer), at: at(bearer), check: petrifySave,
            do: [when([stacksFrom(2, stoneFailures)], [apply(stoneStatue, whileSpell), endThis], [apply(stoneFailures, whileSpell, { stacks: 1 })])],
            orElse: [when([stacksFrom(2, stoneSaves)], [endThis], [apply(stoneSaves, whileSpell, { stacks: 1 })])] },
        { name: "Остановить счёт", how: auto, on: on.ending(bearer), do: [end([stoneSaves, stoneFailures], { to: bearer })] },
    ] });
export const fleshToStone = spell({ id: "flesh-to-stone", name: "Окаменение", level: 6, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 250 } }, [{ name: "Превратить в камень", how: action, at: creature(60, anyone, { sees: true, if: [isFlesh(target)] }),
        check: save(con, spellDc, { against: [conditions.restrained, conditions.petrified] }), do: [apply(stiffening, sixthMinute)] }]);
const jarResisted = buff({ id: "magic-jar-resisted", name: "Сопротивление одержимости" });
const borrowedBody = form({ id: "magic-jar-body", name: "Чужое тело", bodyOf: target, whole: true, keeps: [int, wis, cha, "features"] });
const emptyBody = debuff({ id: "magic-jar-empty", name: "Тело без души", with: [conditions.unconscious] });
const returnTrappedSoul = when([any(dead(bearer), beyond(100, bearer, container))], [kill("dead", bearer)]);
const jarHost = debuff({ id: "magic-jar-host", name: "Одержимость", single: true, nature: "possession",
    mods: [through(container), control("player", { of: source })], parts: [
        { name: "Вернуться в сосуд", how: action, by: source, needs: [within(100, bearer, container)], do: [end("form", { to: source }), endThis] },
        { name: "Гибель тела", how: auto, on: on.died(bearer), at: at(source), check: save(cha, spellDc),
            do: [kill("dead", source)], orElse: [when([within(100, bearer, container)], [end("form", { to: source })], [kill("dead", source)])], anyway: [endThis] },
        { name: "Вернуть душу", how: auto, on: on.destroyed(container), do: [returnTrappedSoul, endThis] },
    ] });
const soulInJar = buff({ id: "magic-jar", name: "Душа в сосуде", parts: [
        passive("В сосуде", [through(container), ban(["move", "bonus", "reaction"]), only([])], not(changedForm(bearer))),
        { name: "Занять тело", how: action, needs: [not(changedForm(bearer))], at: creature(100, other, { of: container, sees: true,
                if: [isType(target, types.humanoid), not(mine(jarResisted)), not(under(protectionFromEvilAndGood)), not(under(magicCircle))] }),
            check: save(cha, spellDc, { against: ["possession"] }), do: [apply(jarHost, whileSpell), transform(borrowedBody, whileSpell, bearer)],
            orElse: [apply(jarResisted, hours(24))] },
        { name: "Вернуться в своё тело", how: action, needs: [not(changedForm(bearer)), within(100, bearer, container), not(dead(bearer))], do: [endThis] },
        { name: "Утрата сосуда", how: auto, on: on.destroyed(container), do: [endThis] },
        { name: "Возвращение", how: auto, on: on.ending(bearer), do: [
                when([any(dead(bearer), both(not(changedForm(bearer)), beyond(100, bearer, container)))], [kill("dead", bearer)]),
                each(around(Infinity, anyone, { if: [mine(jarHost)] }), when([beyond(100, target, bearer)], [kill("dead", bearer)])),
                end("form", { to: bearer }), end([emptyBody], { to: bearer }), itemStep("destroy", "this", { to: container }),
            ] },
    ] });
export const magicJar = spell({ id: "magic-jar", name: "Волшебный сосуд", level: 6, school: schools.necromancy, cast: long(minutes(1)), components: ["v", "s", "m"], material: { gold: 500 }, source: { book: books.phb, page: 216 } }, [{ name: "Перенести душу", how: long(minutes(1)), do: [apply(soulInJar, forever), apply(emptyBody, whileSpell)] }]);
// ── Спутники ──
const fiendOrders = { name: "Приказ", how: free, by: master, needs: [turnOf(master), canSpeak(master), hears(me, master)], do: [order()] };
const fiendDismissed = { name: "Исчезнуть", how: auto, on: on.dropped(me), do: [kill("destroyed", me)] };
const fiendSpirit = (id, name, hp, movement, parts, ...mods) => being({
    id, name, hp: sum(hp, above(6, 15)), ac: sum(12, slot), size: sizes.large, type: types.fiend, speed: { walk: 40, ...movement }, scores: [13, 16, 15, 10, 10, 16],
    mods: [resist([fire]), immuneDamage([poison]), immuneTo([conditions.poisoned]), sense("darkvision", 60), telepathy(anyone, 60), adv(stats.saves, magicSave), ...mods],
    parts: [fiendOrders, passive("Мультиатака", [attacks(half(slot))]), ...parts, fiendDismissed],
});
const fiendDemon = fiendSpirit("fiend-spirit-demon", "Демон", 50, { climb: 40 }, [
    { name: "Предсмертная агония", how: auto, on: on.ending(me), at: around(10, other),
        check: save(dex, spellDc, { half: true }), do: [damage(sum(d(2, 10), slot), fire)] },
    { name: "Укус", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "weapon", { castingBy: master }),
        do: [damage(sum(d(1, 12), 3, slot), necrotic)] },
]);
const fiendDevil = fiendSpirit("fiend-spirit-devil", "Дьявол", 40, { fly: 60 }, [
    { name: "Метание пламени", how: free, cost: [oneAttack], at: eitherAt(creature(150, other), object(150)), check: attack("ranged", "spell", { castingBy: master }),
        do: [damage(sum(d(2, 6), 3, slot), fire), when([isObject(target), flammable(target), not(worn(target))], [itemStep("ignite", "this")])] },
], sense("throughMagicDark", 60));
const fiendYugoloth = fiendSpirit("fiend-spirit-yugoloth", "Юголот", 60, {}, [
    { name: "Когти", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "weapon", { castingBy: master }),
        do: [damage(sum(d(1, 8), 3, slot), slashing)], anyway: [pickOne({ option: option("fiend-teleport", "Перенестись"), do: [each(point(30, { sees: true, free: true }), move("teleport", 30, { to: me }))] }, { option: option("fiend-stay", "Остаться"), do: [] })] },
]);
const fiendCall = (which) => ({ name: which.name, how: action, at: point(90, { sees: true, free: true }),
    do: [summon(which, { near: target, turn: "afterMe", under: "me", idle: "dodge", lasts: sixthHour })] });
export const summonFiend = spell({ id: "summon-fiend", name: "Призыв духа исчадия", level: 6, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 600 }, source: { book: books.tce, page: 109 } }, [fiendCall(fiendDemon), fiendCall(fiendDevil), fiendCall(fiendYugoloth)]);
const hostileFey = debuff({ id: "conjure-fey-unbound", name: "Враждебная фея", mods: [control("gm")] });
const boundFey = buff({ id: "conjure-fey-orders", name: "Призванная фея", parts: [
        { name: "Приказ", how: free, needs: [myTurn, canSpeak(me), hears(summoned, me), say("Не противоречит мировоззрению феи")], at: at(summoned), do: [order()] },
        { name: "Утрата контроля", how: auto, on: on.ending(bearer, not(fullTerm)), needs: [hpFrom(summoned, 1)], at: at(summoned), do: [apply(hostileFey, forever)] },
    ] });
const feyContract = { turn: "own", under: "me", idle: "defend", near: target, lasts: sixthHour, ends: [on.dropped(summoned)],
    staysIf: [hpFrom(summoned, 1), not(fullTerm)] };
export const conjureFey = spell({ id: "conjure-fey", name: "Призыв феи", level: 6, school: schools.conjuration, cast: long(minutes(1)), components: ["v", "s"], concentration: true, source: { book: books.phb, page: 266 } }, [{ name: "Призвать фею", how: long(minutes(1)), at: point(90, { free: true, sees: true }), do: [
            pickOne({ option: types.fey, do: [summon(fromBook({ types: [types.fey], maxCr: slot, by: "gm" }), feyContract)] }, { option: types.beast, do: [summon(fromBook({ types: [types.beast], maxCr: slot, by: "gm" }), { ...feyContract, asType: types.fey })] }),
            apply(boundFey, whileSpell, { to: me, ends: [on.dropped(summoned)] }),
        ] }]);
const familiarTransfer = buff({ id: "create-homunculus-more", name: "Связанные хиты", noDispel: true, mods: [num(stats.maxHp, of("power"))] });
const lifeDonation = debuff({ id: "create-homunculus-less", name: "Переданные хиты", noDispel: true, ends: [on.died(summoned)], mods: [num(stats.maxHp, minus(0, of("power")))], parts: [
        { name: "Передать хиты", how: auto, on: on.applied(bearer), at: at(summoned), do: [apply(familiarTransfer, untilLongRest, { power: of("power") }), heal(of("power"))] },
    ] });
const bondedHomunculus = buff({ id: "create-homunculus", name: "Гомункул", single: true, ends: [on.died(summoned)], parts: [
        { name: "Связать жизни", how: free, on: on.longRest(bearer), needs: [samePlane(summoned, bearer)], cost: [hitDice(1, half(level()))],
            do: [apply(lifeDonation, untilLongRest, { power: atLeast(atMost(sum(of("spentHitDice"), times(mod(con), of("spent"))), minus(of("maxHp", bearer), 1)), 0) })] },
        { name: "Погибнуть с хозяином", how: auto, on: on.died(bearer), do: [kill("dead", summoned)] },
    ] });
export const createHomunculus = spell({ id: "create-homunculus", name: "Сотворение гомункула", level: 6, school: schools.transmutation, cast: long(hours(1)), components: ["v", "s", "m"], material: { gold: 1000, also: [{ used: true }] }, source: { book: books.xge, page: 165 } }, [{ name: "Создать", how: long(hours(1)), needs: [not(active(bondedHomunculus))], do: [
            damage(d(2, 4), piercing, { to: me, ignores: "reductions" }), summon(bestiary.homunculus, { single: true, turn: "own", under: "me" }), apply(bondedHomunculus, forever),
        ] }]);
const raisedServant = debuff({ id: "create-undead-servant", name: "Под контролем", mods: [control("player", { of: source })] });
const undeadHost = buff({ id: "create-undead-orders", name: "Сотворённая нежить", parts: [
        { name: "Приказ", how: bonus, at: around(120, chosen, { if: [mine(raisedServant)] }), do: [order()] },
    ] });
const raiseUndead = (which, minimum, count) => [
    { name: which.name, how: long(minutes(1)), needs: [atNight, numberFrom(slot, minimum)],
        at: object(10, "corpse", { count, if: [sizeFrom(target, sizes.small), sizeUpTo(target, sizes.medium), isType(target, types.humanoid)] }),
        do: [summon(which, { turn: "own", under: "gm", fromTarget: true, idle: "defend" }), apply(raisedServant, hours(24), { to: summoned })],
        anyway: [apply(undeadHost, hours(24), { to: me })] },
    { name: "Продлить контроль · " + which.name, how: long(minutes(1)), needs: [atNight, numberFrom(slot, minimum)],
        at: creature(10, anyone, { count, if: [isOne(target, which), mine(raisedServant)] }), do: [apply(raisedServant, hours(24))],
        anyway: [apply(undeadHost, hours(24), { to: me })] },
];
export const createUndead = spell({ id: "create-undead", name: "Сотворение нежити", level: 6, school: schools.necromancy, cast: long(minutes(1)), components: ["v", "s", "m"], material: { gold: 150, count: "targets" }, source: { book: books.phb, page: 279 } }, [
    ...raiseUndead(bestiary.ghoul, 6, sum(3, above(6, 1))), ...raiseUndead(bestiary.ghast, 8, sum(2, above(8, 1))),
    ...raiseUndead(bestiary.wight, 8, sum(2, above(8, 1))), ...raiseUndead(bestiary.mummy, 9, 2),
]);
// ── Облики, чувства и чары ──
const cloudChange = buff({ id: "wind-walk-change", name: "Смена формы", with: [conditions.incapacitated], mods: [ban(["move"])] });
const cloudLanding = buff({ id: "wind-walk-land", name: "Плавный спуск", mods: [fallSpeed(60), ignore("fall")], ends: [on.landed(bearer)] });
const cloudBody = buff({ id: "wind-walk-cloud", name: "Облако", mods: [gains("fly", 300), resist("all", blowIs(blows.weapon), not(magicDamage)), only([acts.dash])], parts: [
        { name: "Вернуться", how: action, do: [apply(cloudChange, minutes(1)), later(on.passed(minutes(1)), endThis)] },
    ] });
const cloudWalking = buff({ id: "wind-walk", name: "Хождение по ветру", parts: [
        { name: "Снизиться", how: auto, on: on.ending(bearer), needs: [active(cloudBody, bearer), airborne(bearer)], do: [apply(cloudLanding, minutes(1))] },
        { name: "Стать облаком", how: action, needs: [not(active(cloudBody)), not(active(cloudChange))], do: [
                apply(cloudChange, minutes(1)), later(on.passed(minutes(1)), apply(cloudBody, whileSpell)),
            ] },
    ] });
const enterCloud = [apply(cloudWalking, hours(8)), apply(cloudBody, whileSpell)];
export const windWalk = spell({ id: "wind-walk", name: "Хождение по ветру", level: 6, school: schools.transmutation, cast: long(minutes(1)), components: ["v", "s", "m"], source: { book: books.phb, page: 287 } }, [{ name: "Обратиться в облака", how: long(minutes(1)), at: creature(30, other, { count: 10, sees: true, if: [willing(target)] }),
        do: enterCloud, anyway: [apply(cloudWalking, hours(8), { to: me }), apply(cloudBody, whileSpell, { to: me })] }]);
const clearVision = buff({ id: "true-seeing", name: "Истинное зрение", mods: [sense("truesight", 120), sense("ethereal", 120), sense("secretDoors", 120)] });
export const trueSeeing = spell({ id: "true-seeing", name: "Истинное зрение", level: 6, school: schools.divination, cast: action, components: ["v", "s", "m"], material: { gold: 25, used: true }, source: { book: books.phb, page: 231 } }, [{ name: "Открыть глаза", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(clearVision, hours(1))] }]);
const mindCell = debuff({ id: "mental-prison", name: "Ментальная тюрьма", with: [conditions.restrained], mods: [ban(["see", "hear"])], parts: [
        { name: "Прорваться", how: auto, on: [on.moved(bearer, movedBy("force")), on.attack(bearer, anyone, blowIs(blows.melee)), on.reachedThrough(bearer)],
            at: at(bearer), do: [damage(d(10, 10), psychic), endThis] },
    ] });
export const mentalPrison = spell({ id: "mental-prison", name: "Ментальная тюрьма", level: 6, school: schools.illusion, cast: action, components: ["s"], concentration: true, source: { book: books.xge, page: 154 } }, [{ name: "Заточить", how: action, at: creature(60, anyone, { sees: true }), check: save(int, spellDc, { passes: [isImmune(target, conditions.charmed)], against: [conditions.restrained] }),
        do: [apply(mindCell, sixthMinute)], anyway: [damage(d(5, 10), psychic)] }]);
const massCourse = debuff({ id: "mass-suggestion", name: "Массовое внушение", mods: [must("obey")], ends: [on.hurtBy(friends, bearer)], parts: [
        { name: "Завершить", how: free, needs: [say("Указание выполнено")], do: [endThis] },
    ] });
export const massSuggestion = spell({ id: "mass-suggestion", name: "Множественное внушение", level: 6, school: schools.enchantment, cast: action, components: ["v", "m"], source: { book: books.phb, page: 240 } }, [{ name: "Внушить", how: action, needs: [say("Указание разумно и не причиняет явного вреда")],
        at: creature(60, anyone, { count: 12, sees: true, if: [hears(target, me), understands(target), not(isImmune(target, conditions.charmed))] }),
        check: save(wis, spellDc), do: [apply(massCourse, bySlot({ 6: hours(24), 7: days(10), 8: days(30), 9: days(366) }))] }]);
const dancing = debuff({ id: "irresistible-dance", name: "Танец", mods: [must("stay"), ban(["move"]), dis(stats.save(dex)), dis(stats.attack), adv(stats.incoming)], parts: [
        { name: "Прекратить танец", how: action, at: at(bearer), check: save(wis, spellDc), orElse: [endThis] },
    ] });
export const irresistibleDance = spell({ id: "irresistible-dance", name: "Неудержимая пляска Отто", level: 6, school: schools.enchantment, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 243 } }, [{ name: "Заставить танцевать", how: action, at: creature(30, anyone, { sees: true, if: [not(isImmune(target, conditions.charmed))] }),
        do: [apply(dancing, sixthMinute)] }]);
// ── Стихии ──
const investedWind = buff({ id: "investiture-of-wind", name: "Облачение ветра", mods: [gains("fly", 60), dis(stats.incoming, blowIs(blows.weapon, blows.ranged))], parts: [
        { name: "Ураган", how: action, at: area(cube(15), 60, anyone), check: save(con, spellDc, { half: true }),
            do: [damage(d(2, 10), bludgeoning), when([sizeUpTo(target, sizes.large)], [move("push", 10, { of: "area" })])] },
    ] });
export const investitureOfWind = spell({ id: "investiture-of-wind", name: "Облачение ветра", level: 6, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 156 } }, [{ name: "Облачиться", how: action, do: [apply(investedWind, sixthTen)] }]);
const investedStone = buff({ id: "investiture-of-stone", name: "Облачение камня", mods: [
        resist(physical, blowIs(blows.weapon), not(magicDamage)), ignore("difficult", any(ground("stone"), ground("earth"))), ignore("walls", any(ground("stone", target), ground("earth", target)))
    ], parts: [
        { name: "Сотрясение", how: action, at: around(15, other), check: save(dex, spellDc, { against: [conditions.prone] }), do: [apply(conditions.prone)] },
        { name: "Вытолкнуть", how: auto, on: on.moveEnd(bearer, insideGround(bearer, "earth", "stone")), at: at(bearer),
            do: [move("outside", 0), apply(conditions.stunned, untilNextEnd(bearer)), endThis] },
    ] });
export const investitureOfStone = spell({ id: "investiture-of-stone", name: "Облачение камня", level: 6, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 157 } }, [{ name: "Облачиться", how: action, do: [apply(investedStone, sixthTen)] }]);
const frostedOver = debuff({ id: "investiture-of-ice-frost", name: "Обледенение", mods: [speedTimes(0.5)] });
const investedIce = buff({ id: "investiture-of-ice", name: "Облачение льда", mods: [immuneDamage([cold]), resist([fire]),
        ignore("difficult", any(ground("ice"), ground("snow"))), aura(10, other, [difficult(ground("ground", target))])], parts: [
        { name: "Морозный ветер", how: action, at: area(cone(15), "self", other), check: save(con, spellDc, { half: true }),
            do: [damage(d(4, 6), cold), apply(frostedOver, untilNextStart(bearer))] },
    ] });
export const investitureOfIce = spell({ id: "investiture-of-ice", name: "Облачение льда", level: 6, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 157 } }, [{ name: "Облачиться", how: action, do: [apply(investedIce, sixthTen)] }]);
const investedFire = buff({ id: "investiture-of-flame", name: "Облачение огня", mods: [light(30, 30), immuneDamage([fire]), resist([cold])], parts: [
        { name: "Жар", how: auto, on: [on.moved(other, within(5, victim, bearer), firstTime("turn")), on.turnEnd(other, within(5, victim, bearer))],
            at: at(victim), do: [damage(d(1, 10), fire)] },
        { name: "Пламя", how: action, at: area(line(15, 5), "self", other), check: save(dex, spellDc, { half: true }), do: [damage(d(4, 8), fire)] },
    ] });
export const investitureOfFlame = spell({ id: "investiture-of-flame", name: "Облачение огня", level: 6, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 157 } }, [{ name: "Облачиться", how: action, do: [apply(investedFire, sixthTen)] }]);
const primordialElements = [thunder, acid, fire, cold, lightning];
const primordialDefence = (type) => ({
    name: type.name, how: reaction, on: on.damage(anyone, bearer, damageIs(type)), at: at(bearer), do: [
        bendDamage({ none: true }), apply(buff({ id: "primordial-ward-" + type.id, name: type.name, mods: [immuneDamage([type])] }), concentration(untilNextEnd(bearer))), endThis,
    ],
});
const primordialProtection = buff({ id: "primordial-ward", name: "Стихийная защита", mods: [resist(primordialElements)], parts: primordialElements.map(primordialDefence) });
export const primordialWard = spell({ id: "primordial-ward", name: "Первородный страж", level: 6, school: schools.abjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 158 } }, [{ name: "Защититься", how: action, do: [apply(primordialProtection, sixthMinute)] }]);
const otherworldForm = (id, name, immune, state) => ({ name, how: bonus, do: [
        apply(buff({ id, name, mods: [immuneDamage(immune), immuneTo([state]), gains("fly", 40), num(stats.ac, 2), attacks(2),
                weapon("any", { magical: true }, blowIs(blows.weapon)),
                weapon("any", { ability: "casting", optionalAbility: true }, blowIs(blows.weapon), any(usesAbility(str), usesAbility(dex)))] }), sixthMinute),
    ] });
export const tashasOtherworldlyGuise = spell({ id: "tashas-otherworldly-guise", name: "Потусторонний облик Таши", level: 6, school: schools.transmutation, cast: bonus, components: ["v", "s", "m"], concentration: true, material: { gold: 500 }, source: { book: books.tce, page: 108 } }, [
    otherworldForm("otherworldly-lower", "Нижние планы", [fire, poison], conditions.poisoned),
    otherworldForm("otherworldly-upper", "Верхние планы", [radiant, necrotic], conditions.charmed),
]);
// ── Повторные действия ──
const eyeDefied = buff({ id: "eyebite-defied", name: "Устоял против взгляда" });
const eyeSleep = debuff({ id: "eyebite-sleep", name: "Сон", with: [conditions.unconscious], ends: [on.hurt(bearer)], parts: [
        { name: "Разбудить", how: action, by: helper, helpers: 5, do: [endThis] },
    ] });
const eyePanic = debuff({ id: "eyebite-panic", name: "Паника", with: [conditions.frightened], parts: [
        { name: "Бежать", how: auto, on: on.turnStart(bearer, not(cornered(bearer))), at: at(bearer), do: [again(acts.dash, { who: bearer }), lose("action", 1, bearer), move("flee", "speed", { of: source, safe: true })] },
        { name: "Скрыться", how: auto, on: on.moved(bearer, not(sees(bearer, source)), any(atDistance(60, bearer, source), beyond(60, bearer, source))), do: [endThis] },
    ] });
const eyeSickness = debuff({ id: "eyebite-sickness", name: "Недомогание", mods: [dis(stats.attack), dis(stats.checks)], parts: [
        { name: "Сопротивляться", how: auto, on: on.turnEnd(bearer), at: at(bearer), check: save(wis, spellDc),
            orElse: [apply(eyeDefied, whileSpell, { source }), endThis] },
    ] });
const eyeCurse = choice("eyebite", "Взгляд", [eyeSleep, eyePanic, eyeSickness]);
const eyeGaze = { name: "Поразить взглядом", how: action, choose: [eyeCurse], at: creature(60, anyone, { sees: true, if: [not(mine(eyeDefied))] }),
    check: save(wis, spellDc), do: [when([not(both(picked(eyeCurse, eyeSleep), isImmune(target, "magicSleep")))], [apply(eyeCurse, whileSpell)])],
    orElse: [apply(eyeDefied, whileSpell)] };
const eyePower = buff({ id: "eyebite-power", name: "Разящее око", parts: [eyeGaze] });
export const eyebite = spell({ id: "eyebite", name: "Разящее око", level: 6, school: schools.necromancy, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 272 } }, [{ ...eyeGaze, anyway: [apply(eyePower, sixthMinute, { to: me })] }]);
const brightBeam = { name: "Солнечный луч", how: action, at: area(line(60, 5), "self", other),
    check: save(con, spellDc, { half: true, against: [conditions.blinded], edges: [worse(isType(target, types.undead, types.ooze))] }),
    do: [damage(d(6, 8), radiant), apply(conditions.blinded, untilNextStart(me))] };
const sunInHand = buff({ id: "sunbeam", name: "Солнечный свет", mods: [sunlight(30, 30)], parts: [brightBeam] });
export const sunbeam = spell({ id: "sunbeam", name: "Солнечный луч", level: 6, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 278 } }, [{ ...brightBeam, anyway: [apply(sunInHand, sixthMinute, { to: me })] }]);
const tenserForm = buff({ id: "tensers-transformation", name: "Трансформация Тензера", mods: [
        ban(["cast"]), adv(stats.attack, any(blowIs(blows.simple), blowIs(blows.martial))), weapon([blows.simple, blows.martial], { proficient: true }),
        proficientArmor(armorKinds.any, armorKinds.shield), proficient(stats.save(str)), proficient(stats.save(con)), attacks(2)
    ], parts: [
        { name: "Удар силой", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon)), do: [bendDamage({ add: d(2, 12), type: force })] },
        { name: "Расплата", how: auto, on: on.ended(bearer), at: at(bearer), check: save(con, 15), do: [apply(exhaustion, forever, { stacks: 1 })] },
    ] });
export const tensersTransformation = spell({ id: "tensers-transformation", name: "Трансформация Тензера", level: 6, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 167 } }, [{ name: "Преобразиться", how: action, do: [apply(tenserForm, sixthTen), tempHp(50, me, { lasts: whileSpell })] }]);
const earthPlot = point(120, { if: [any(ground("earth", target), ground("sand", target))] });
const earthworks = zone({ id: "move-earth", name: "Движение почвы", shape: square(40), ground: "earth" });
const earthShift = later(on.passed(minutes(10)), place(earthworks, { lasts: whileSpell }), tell("Вверх или вниз до половины стороны участка"));
const earthMover = buff({ id: "move-earth-control", name: "Работа с грунтом", parts: [
        { name: "Другой участок", how: free, on: on.every(minutes(10)), at: earthPlot, do: [earthShift] },
    ] });
export const moveEarth = spell({ id: "move-earth", name: "Движение почвы", level: 6, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 221 } }, [{ name: "Изменить рельеф", how: action, at: earthPlot, do: [apply(earthMover, concentration(hours(2)), { to: me }), earthShift] }]);
// ── Области и стены ──
const forbiddenVisitors = choice("forbiddance-types", "Существа", [types.celestial, types.elemental, types.fey, types.fiend, types.undead], { count: 5, atLeast: 1 });
const forbiddenDamage = choice("forbiddance-damage", "Урон", [radiant, necrotic]);
const wardDust = item("forbiddance-dust", "Рубиновая пыль");
const forbiddenFloor = zone({ id: "forbiddance", name: "Запрет", shape: cells(1600, 5, 30),
    noOverlap: true, blocks: ["plane", "teleport", "ethereal"], enterOnly: true, parts: [
        { name: "Запрет", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this"), isTypeOf(victim, forbiddenVisitors)],
            at: at(victim), do: [damage(d(5, 10), forbiddenDamage)] },
    ] });
export const forbiddance = spell({ id: "forbiddance", name: "Запрет", level: 6, school: schools.abjuration, cast: long(minutes(10)), components: ["v", "s", "m"], ritual: true, material: { gold: 1000, what: wardDust }, source: { book: books.phb, page: 226 } }, [{ name: "Оберег", how: long(minutes(10)), choose: [forbiddenVisitors, forbiddenDamage], at: point("touch"), do: [place(forbiddenFloor, { lasts: hours(24) }), tell("Кто назвал пароль при входе, того Запрет не ранит. Тридцать дней подряд в одном месте — и он останется навсегда, порошок тогда расходуется")] }]);
const brokenPillar = zone({ id: "bones-of-the-earth-rubble", name: "Обломки", shape: cylinder(10, 5), mods: [difficult()],
    parts: [{ name: "Расчистить", how: long(minutes(1)), do: [clear("this", 5)] }] });
const earthPillar = zone({ id: "bones-of-the-earth", name: "Столб", shape: cylinder(2.5, 30), ground: "stone", body: { ac: 5, hp: 30 }, blocks: ["sight", "shots", "move"], onBreak: brokenPillar });
/** Стоит на вершине: сойти можно только вниз. Без скорости лазания тридцать футов стоят шестидесяти. */
const atopPillar = buff({ id: "bones-of-the-earth-top", name: "На столбе", mods: [ban(["move"])], parts: [
        { name: "Спуститься", how: free, needs: [turnOf(bearer), airborne(bearer)], do: [move("down", 30, { to: bearer, way: "climb", spendsMovement: true })] },
        { name: "Спрыгнуть", how: free, needs: [turnOf(bearer), airborne(bearer)], do: [move("fall", "any", { to: bearer })] },
        { name: "Сойти со столба", how: auto, on: on.landed(bearer), do: [endThis, move("outside", 0, { to: bearer })] },
    ] });
const pillarEscape = (ability) => ({ name: ability.name, how: action, check: test(ability, spellDc),
    do: [endThis, apply(atopPillar, forever)] });
const pillarPin = debuff({ id: "bones-of-the-earth-pin", name: "Зажат столбом", with: [conditions.restrained], needs: [nearZone(earthPillar, 0, bearer)],
    parts: [pillarEscape(str), pillarEscape(dex)] });
export const bonesOfTheEarth = spell({ id: "bones-of-the-earth", name: "Кости земли", level: 6, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.xge, page: 153 } }, [{ name: "Поднять столбы", how: action, at: point(120, { count: sum(6, above(6, 2)), sees: true, if: [ground("ground", target)] }),
        do: [place(earthPillar, { lasts: forever }), each(area(square(5), target, anyone, { if: [sizeUpTo(target, sizes.medium), not(airborne(target))] }), attempt(save(dex, spellDc, { mayAccept: true }), [move("up", 30), when([ground("ceiling", target)], [damage(d(6, 6), bludgeoning), apply(pillarPin, forever)], [apply(atopPillar, forever)])], [move("outside", 0)]))] }]);
const brokenIce = zone({ id: "wall-of-ice-air", name: "Морозный воздух", shape: wall(10, 10, 1), parts: [
        { name: "Пройти сквозь завесу", how: auto, on: on.entered(anyone), at: at(victim), check: save(con, spellDc, { half: true }),
            do: [damage(sum(d(5, 6), above(6, d(1, 6))), cold)] },
    ] });
const iceSection = { blocks: ["move", "shots"], body: { ac: 12, hp: 30, weak: [fire], per: "10 футов" }, onBreak: brokenIce };
const iceWallPart = (which) => ({ name: which.name, how: action, at: point(120, { if: [ground("ground", target)] }),
    do: [place(which, { lasts: sixthTen }), each(everyoneIn(which, anyone), move("outside", 0, { direction: "chosen" }), attempt(save(dex, spellDc, { half: true }), [damage(sum(d(10, 6), above(6, d(2, 6))), cold)]))] });
export const wallOfIce = spell({ id: "wall-of-ice", name: "Ледяная стена", level: 6, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 234 } }, [
    iceWallPart(zone({ id: "wall-of-ice-dome", name: "Купол", shape: sphere(10), shell: true, ...iceSection })),
    iceWallPart(zone({ id: "wall-of-ice-sphere", name: "Сфера", shape: sphere(10), shell: true, ...iceSection })),
    iceWallPart(zone({ id: "wall-of-ice-panels", name: "Стена", shape: wall(100, 10, 1), panel: { width: 10 }, ...iceSection })),
]);
const blades = zone({ id: "blade-barrier", name: "Стена клинков", shape: wall(100, 20, 5, 60), cover: 5, mods: [difficult()], parts: [
        { name: "Порезы", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this")], at: at(victim),
            check: save(dex, spellDc, { half: true }), do: [damage(d(6, 10), slashing)] },
    ] });
export const bladeBarrier = spell({ id: "blade-barrier", name: "Стена клинков", level: 6, school: schools.evocation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 280 } }, [{ name: "Создать стену", how: action, at: point(90), do: [place(blades, { lasts: sixthTen })] }]);
const globeBarrier = zone({ id: "globe-of-invulnerability", name: "Сфера неуязвимости", shape: sphere(10), blocksOutsideBelow: sum(5, above(6, 1)) });
export const globeOfInvulnerability = spell({ id: "globe-of-invulnerability", name: "Сфера неуязвимости", level: 6, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 281 } }, [{ name: "Поставить защиту", how: action, do: [place(globeBarrier, { around: me, lasts: sixthMinute })] }]);
const thornWounds = sum(d(7, 8), above(6, d(1, 8)));
const thornPart = (id, name, shape) => {
    const thorns = zone({ id, name, shape, blocks: ["sight"], mods: [costly(4)], parts: [
            { name: "Колючки", how: auto, on: [on.entered(anyone), on.turnEnd(anyone)], needs: [inside("this")], at: at(victim),
                check: save(dex, spellDc, { half: true }), do: [damage(thornWounds, slashing)] },
        ] });
    return { name, how: action, at: point(120, { if: [ground("ground", target)] }), do: [place(thorns, { lasts: sixthTen }),
            each(everyoneIn(thorns, anyone), attempt(save(dex, spellDc, { half: true }), [damage(thornWounds, piercing)]))] };
};
export const wallOfThorns = spell({ id: "wall-of-thorns", name: "Терновая стена", level: 6, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 283 } }, [thornPart("wall-of-thorns", "Стена", wall(60, 10, 5)), thornPart("ring-of-thorns", "Кольцо", wall(0, 20, 5, 20))]);
// ── Охраняемые области. Каждая часть снимается отдельно. ──
const grove = zone({ id: "druid-grove", name: "Роща", shape: upTo(cube(90), 30), spare: "chosen", perEffect: true });
const groveFog = zone({ id: "druid-grove-fog", name: "Туман", shape: upTo(square(90, 10), 30), fog: true, mods: [obscured("heavy"), costly(3)] });
const grovePlants = zone({ id: "druid-grove-plants", name: "Цепкий подлесок", shape: upTo(square(90, 5), 30), mods: [difficult()] });
const inGrove = { inZone: grove, lasts: whileSpell };
export const druidGrove = spell({ id: "druid-grove", name: "Роща друида", level: 6, school: schools.abjuration, cast: long(minutes(10)), components: ["v", "s", "m"], material: { used: true }, source: { book: books.xge, page: 163 } }, [{ name: "Защитить рощу", how: long(minutes(10)), at: point("touch", { if: [any(ground("outdoors", target), ground("underground", target))] }),
        do: [place(grove, { lasts: hours(24) }), pickOne({ option: option("grove-fog", "Туман повсюду"), do: [place(groveFog, { lasts: whileSpell })] }, { option: option("grove-plants", "Подлесок повсюду"), do: [place(grovePlants, { lasts: whileSpell }), each(everyoneIn(grovePlants, anyone), attempt(save(str, spellDc), [apply(tangled, whileSpell)]))] }, { option: option("grove-clear", "Ни того, ни другого"), do: [] }),
            each(object("any", "any", { min: 0, count: 4, if: [inside(grove, target), isTree(target)] }), summon(bestiary.awakenedTree, { fromTarget: true, guard: grove, verbal: true, turn: "own", idle: "nothing", under: "me", lasts: whileSpell, also: [ban(["speak"])] })),
            pickOne({ option: gustOfWind, do: [place(steadyGust, inGrove), place(steadyGust, inGrove)] }, { option: spikeGrowth, do: [place(thornField, inGrove)] }, { option: windWall, do: [place(windBarrier, inGrove), place(windBarrier, inGrove)] }),
            tell("Туман и подлесок могут занять лишь часть рощи: лишнее сотрите на карте. Назвавшего пароль роща не трогает. Год ежедневных защит — и она останется навсегда")] }]);
const stronghold = zone({ id: "guards-and-wards", name: "Стражи", shape: cells(100, 5, 20), spare: "chosen", perEffect: true });
const corridorFog = zone({ id: "guards-and-wards-fog", name: "Туман в коридорах", shape: cells(100, 5, 20), fog: true, mods: [obscured("heavy")] });
const inStronghold = { inZone: stronghold, lasts: whileSpell };
const whisperedOrder = zone({ id: "guards-and-wards-suggestion", name: "Внушение", shape: square(5), parts: [
        { name: "Внушение", how: auto, on: on.entered(anyone), by: source, at: at(victim),
            do: [again(suggestion, { free: true, noConcentration: true, noComponents: true, mental: true, at: at(victim) })] },
    ] });
export const guardsAndWards = spell({ id: "guards-and-wards", name: "Стражи", level: 6, school: schools.abjuration, cast: long(minutes(10)), components: ["v", "s", "m"], material: { gold: 10 }, source: { book: books.phb, page: 280 } }, [{ name: "Защитить строение", how: long(minutes(10)), at: point("touch"),
        do: [place(stronghold, { lasts: hours(24) }), place(corridorFog, { lasts: whileSpell }),
            pickOne({ option: dancingLights, do: [place(floatingLights, inStronghold), place(floatingLights, inStronghold), place(floatingLights, inStronghold), place(floatingLights, inStronghold)] }, { option: magicMouth, do: [tell("Волшебные уста звучат в двух местах")] }, { option: stinkingCloud, do: [place(stinkCloud, inStronghold), place(stinkCloud, inStronghold), tell("Развеянное облако возвращается через 10 минут")] }, { option: gustOfWind, do: [place(steadyGust, inStronghold)] }, { option: suggestion, do: [place(whisperedOrder, inStronghold)] }),
            tell("Туман стоит только в коридорах: сотрите его в комнатах. На развилке не хозяин ошибается стороной при 1–50 на к100. Двери заперты Волшебным замком, до десяти скрыты иллюзией стены. На лестницах Паутина, сожжённая вырастает через 10 минут. Назвавшего пароль Стражи не трогают. Год ежедневных защит — и они останутся навсегда")] }]);
// ── Предметы и души ──
const sapphireInk = buff({ id: "instant-summons-name", name: "Имя на сапфире" });
const sapphireMark = buff({ id: "instant-summons", name: "Метка сапфира", parts: [
        { name: "Раздавить сапфир", how: action, by: source, needs: [canSpeak(source), carriesAt(container, source)], at: at(bearer),
            do: [itemStep("destroy", "this", { to: container }), when([worn(bearer), not(carriesAt(bearer, source))], [learn("Владелец и примерное местонахождение")], [itemStep("call", "this", { to: source })]), endThis] },
    ] });
export const instantSummons = spell({ id: "instant-summons", name: "Дромиджево появление", level: 6, school: schools.conjuration, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, material: { gold: 1000 }, source: { book: books.phb, page: 223 } }, [{ name: "Связать с сапфиром", how: long(minutes(1)), needs: [not(active(sapphireInk, container))], at: object("touch", "any", { maxWeight: 10, maxSize: 6 }), do: [apply(sapphireInk, forever, { to: container }), apply(sapphireMark, forever)] }]);
const soulUses = pool("soul-cage-uses", "Душа", 6, "effect");
const borrowedExperience = buff({ id: "soul-cage-experience", name: "Заимствование опыта", parts: [
        { name: "Преимущество", how: auto, on: [on.attack(bearer, anyone), on.check(bearer), on.save(bearer)], do: [bendRoll({ mode: "advantage" }), endThis] },
    ] });
const deadEye = being({ id: "soul-cage-eye", name: "Глаза мёртвого", bodiless: true, mods: [unseen(), ignore("fall"), ban(["move"])] });
const deadSenses = buff({ id: "soul-cage-senses", name: "Чувства мёртвого", mods: [through(summoned)] });
const releaseSoul = when([poolIs(soulUses, "empty")], [endThis]);
const trappedSoul = debuff({ id: "soul-cage", name: "Душа в клетке", mods: [ban(["revive"])], ends: [on.destroyed(container)], parts: [
        { name: "Кража жизни", how: bonus, by: source, cost: [spend(soulUses)], do: [heal(d(2, 8), { to: source }), releaseSoul] },
        { name: "Вопрос душе", how: free, by: source, cost: [spend(soulUses)], do: [learn("Ответ души"), releaseSoul] },
        { name: "Заимствование опыта", how: bonus, by: source, cost: [spend(soulUses)], do: [apply(borrowedExperience, untilNextStart(source), { to: source }), releaseSoul] },
        { name: "Глаза мёртвого", how: action, by: source, cost: [spend(soulUses)], at: point("any", { if: [samePlane(target, source), say("Умерший бывал здесь или видел место")] }),
            do: [summon(deadEye, { turn: "none", near: target, under: "me", lasts: sixthTen }), apply(deadSenses, sixthTen, { to: source }), releaseSoul] },
    ] });
export const soulCage = spell({ id: "soul-cage", name: "Клетка душ", level: 6, school: schools.necromancy, cast: reaction, components: ["v", "s", "m"], material: { gold: 100 }, source: { book: books.xge, page: 152 } }, [{ name: "Поймать душу", how: reaction, on: on.died(anyone, undefined, isType(actor, types.humanoid), sees(me, actor), within(60, actor)),
        at: at(actor), do: [apply(trappedSoul, hours(8))] }]);
export const circleOfDeath = spell({ id: "circle-of-death", name: "Круг смерти", level: 6, school: schools.necromancy, cast: action, components: ["v", "s", "m"], material: { gold: 500 }, source: { book: books.phb, page: 234 } }, [{ name: "Волна энергии", how: action, at: area(sphere(60), 150, anyone), check: save(con, spellDc, { half: true }),
        do: [damage(sum(d(8, 6), above(6, d(2, 6))), necrotic)] }]);
// ── Два конца прохода ──
const oneGate = { shape: wall(10, 10, 0), side: "chosen", paired: true, fog: true, blocks: ["sight"] };
const nearGate = zone({ id: "arcane-gate-near", name: "Ближние врата", ...oneGate });
const farGate = zone({ id: "arcane-gate-far", name: "Дальние врата", ...oneGate });
const rotateGates = buff({ id: "arcane-gate", name: "Магические врата", parts: [
        { name: "Повернуть врата", how: bonus, needs: [turnOf(bearer)], do: [shift(nearGate, 0, { rotate: true }), shift(farGate, 0, { rotate: true })] },
    ] });
const gateSite = (range) => point(range, { sees: true, if: [ground("ground", target)] });
export const arcaneGate = spell({ id: "arcane-gate", name: "Магические врата", level: 6, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 236 } }, [{ name: "Открыть врата", how: action, at: gateSite(10),
        do: [each(gateSite(500), when([not(occupied(origin)), not(occupied(target))], [place(nearGate, { around: origin, lasts: sixthTen }), place(farGate, { around: target, lasts: whileSpell }), apply(rotateGates, whileSpell, { to: me })]))] }]);
const plantExit = zone({ id: "transport-via-plants-exit", name: "Выход", shape: square(5), follows: target });
const plantPortal = zone({ id: "transport-via-plants", name: "Вход", shape: square(5), follows: origin, portalTo: plantExit, });
export const transportViaPlants = spell({ id: "transport-via-plants", name: "Путешествие через растения", level: 6, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 269 } }, [{ name: "Связать растения", how: action, at: object(10, "any", { material: "plant", if: [sizeFrom(target, sizes.large)] }),
        do: [each(object("any", "any", { material: "plant", if: [samePlane(target), not(same(target, origin)), say("Видели это растение или касались его")] }), place(plantExit, { around: target, lasts: rounds(1) }), place(plantPortal, { around: origin, lasts: rounds(1) }))] }]);
export const scatter = spell({ id: "scatter", name: "Раскидывание", level: 6, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.xge, page: 163 } }, [{ name: "Переместить", how: action, at: creature(30, anyone, { sees: true, count: 5 }),
        check: save(wis, spellDc, { mayAccept: true }), do: [move("teleport", 120, { of: me, sees: true, free: true, where: [ground("ground", target)] })] }]);
const recallSite = zone({ id: "word-of-recall", name: "Убежище", shape: square(5), single: true });
export const wordOfRecall = spell({ id: "word-of-recall", name: "Слово возврата", level: 6, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.phb, page: 277 } }, [
    { name: "Назначить убежище", how: action, do: [when([say("Место посвящено вашему божеству")], [place(recallSite, { around: me, lasts: forever })])] },
    { name: "Вернуться", how: action, do: [when([placed(recallSite)], [move("teleport", "any", { toZone: recallSite,
                    companions: creature(5, other, { count: 5, if: [willing(target)] }) })])] },
]);
// ── Ледяной шар: одна и та же вспышка при броске и по истечении минуты ──
const iceSheet = zone({ id: "freezing-sphere-ice", name: "Лёд", shape: square(30), ground: "ice" });
const trappedInIce = debuff({ id: "freezing-sphere-trapped", name: "Скован льдом", needs: [inside(iceSheet, bearer)],
    mods: [ban(["move"])], parts: [breakFree(action, test(str, spellDc))] });
const freezingBurst = (center) => [
    each(area(sphere(60), center, anyone), attempt(save(con, spellDc, { half: true }), [damage(sum(d(10, 6), above(6, d(1, 6))), cold)])),
    when([ground("water", center)], [place(iceSheet, { around: center, lasts: minutes(1) }),
        each(everyoneIn(iceSheet, anyone, inWater(target), not(underwater(target))), apply(trappedInIce, minutes(1)))]),
];
const icePellet = item("freezing-sphere-orb", "Ледяной шар");
const releasePellet = (name, range, ...needs) => ({ name, how: action, by: holder, needs,
    at: point(range), do: [...freezingBurst(target), itemStep("destroy", "this", { to: bearer })] });
export const freezingSphere = spell({ id: "freezing-sphere", name: "Отилюков ледяной шар", level: 6, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 251 } }, [
    { name: "Взрыв", how: action, at: point(300), do: freezingBurst(target) },
    { name: "Шар в руке", how: action, do: [itemStep("make", icePellet, { lasts: minutes(1), parts: [
                    releasePellet("Бросить", 40), releasePellet("Из пращи", "weapon", holding(weapons.sling)),
                    { name: "Взрыв", how: auto, on: on.passed(minutes(1)), do: freezingBurst(bearer) },
                ] })] },
]);
// ── Восстановление и урон ──
const feastGift = buff({ id: "heroes-feast", name: "Пир героев", mods: [immuneDamage([poison]), immuneTo([conditions.poisoned, conditions.frightened]),
        adv(stats.save(wis)), num(stats.maxHp, of("power"))], parts: [
        { name: "Восстановить хиты", how: auto, on: on.applied(bearer), do: [heal(of("power"))] },
    ] });
const feasting = buff({ id: "heroes-feast-guest", name: "Участник пира", parts: [
        { name: "Завершить пир", how: auto, on: on.ending(bearer, fullTerm), do: [end("disease"), end("poison"), end([conditions.poisoned]), apply(feastGift, hours(24), { power: d(2, 10) })] },
    ] });
export const heroesFeast = spell({ id: "heroes-feast", name: "Пир героев", level: 6, school: schools.conjuration, cast: long(minutes(10)), components: ["v", "s", "m"], material: { gold: 1000, used: true }, source: { book: books.phb, page: 255 } }, [{ name: "Созвать гостей", how: long(minutes(10)), at: point(30),
        do: [each(creature("any", other, { count: 12, if: [willing(target)] }), apply(feasting, hours(1))), when([willing(me)], [apply(feasting, hours(1), { to: me })])] }]);
const chainBolt = attempt(save(dex, spellDc, { half: true }), [damage(d(10, 8), lightning)]);
export const chainLightning = spell({ id: "chain-lightning", name: "Пляшущая молния", level: 6, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 256 } }, [{ name: "Разряд", how: action, at: {
            ...eitherAt(creature(150, anyone, { sees: true }), object(150, "any", { sees: true })),
            next: area(sphere(30), target, chosen, { objects: true, count: sum(3, above(6, 1)), if: [not(same(target, origin))] })
        }, do: [chainBolt] }]);
export const healSpell = spell({ id: "heal", name: "Полное исцеление", level: 6, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 261 } }, [{ name: "Исцелить", how: action, at: creature(60, anyone, { sees: true, if: [not(isType(target, types.construct, types.undead))] }),
        do: [heal(sum(70, above(6, 10))), end([conditions.blinded, conditions.deafened]), end("disease")] }]);
const deadlyPlague = debuff({ id: "harm", name: "Поражение", nature: "disease", mods: [num(stats.maxHp, times(-1, of("power")))] });
export const harm = spell({ id: "harm", name: "Поражение", level: 6, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 261 } }, [{ name: "Наслать болезнь", how: action, at: creature(60, anyone, { sees: true }), check: save(con, spellDc, { half: true, against: ["disease"] }),
        do: [damage(d(14, 6), necrotic, { leaveHp: 1 }), apply(deadlyPlague, hours(1), { power: of("dealt") })] }]);
// В доступной книге нет Истинного воскрешения и Исполнения желаний. Их исключения остаются у мастера.
const dustOnly = debuff({ id: "disintegrate", name: "Прах", mods: [ban(["revive"])] });
export const disintegrate = spell({ id: "disintegrate", name: "Распад", level: 6, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 272 } }, [
    { name: "Существо", how: action, at: creature(60, anyone, { sees: true }), check: save(dex, spellDc),
        do: [damage(sum(d(10, 6), 40, above(6, d(3, 6))), force), when([hpIs(target, "zero")], [kill("dead"), itemStep("destroy", "any", { allCarried: true, mundane: true }), apply(dustOnly, forever)])] },
    { name: "Предмет или силовое поле", how: action, at: object(60, "any", { sees: true, if: [any(not(magical(target)), madeOfForce(target))] }),
        do: [when([sizeUpTo(target, sizes.large)], [when([madeOfForce(target)], [end("madeOfForce")], [kill("destroyed")])], [itemStep("destroy", "this", { cube: 10 })])] },
]);
const reservedSpell = buff({ id: "contingency", name: "Предосторожность", single: true, needs: [carriesAt(container, bearer)], parts: [
        { name: "Условное заклинание", how: auto, on: on.triggered(bearer), do: [again({ stored: true }, { at: at(bearer), free: true }), endThis] },
    ] });
export const contingency = spell({ id: "contingency", name: "Предосторожность", level: 6, school: schools.evocation, cast: long(minutes(10)), components: ["v", "s", "m"], material: { gold: 1500 }, source: { book: books.phb, page: 264 } }, [{ name: "Задать условие", how: long(minutes(10)), do: [again({ time: "action", maxLevel: 5, selfAllowed: true }, { asPartOf: true, at: at(me) }),
            bendSpell({ store: true }), apply(reservedSpell, days(10))] }]);
