// Заклинания 4 круга.
import { able, above, acid, action, active, actor, acts, adv, again, airborne, any, anyone, apply, area, around, asLong, at, attack, attacks, attempt, aura, auto, away, ban, bearer, being, bendDamage, bendRoll, bendSpell, beside, bestiary, better, blowIs, blows, bludgeoning, bonus, books, both, buff, bySlot, canSpeak, carries, causedBy, cha, chanceUpTo, checkOf, choice, chosen, cold, con, concentration, conditions, conscious, control, creature, cube, cylinder, d, damage, damageIs, dead, debuff, dex, difficult, dimmer, dis, dismiss, each, eitherAt, encumbered, end, endThis, everyoneIn, exhaustion, feet, fire, firstTime, foe, force, forever, form, free, friends, fromBook, fullTerm, gains, ground, half, heal, hears, hours, hpFrom, hpUpTo, ignore, immuneDamage, immuneTo, inWater, inside, int, isImmune, isKind, isObject, isOne, isSide, isType, isVehicle, itemStep, kill, kinds, later, learn, light, lightning, long, lose, magicDamage, magicEffect, magical, master, me, mine, minutes, move, must, myTurn, nearZone, necrotic, noLess, not, numberFrom, object, obscured, of, on, onPlane, oncePerTurn, oneAttack, option, order, origin, other, passive, physical, pickBy, pickOne, picked, piercing, place, point, poison, psychic, radiant, reaction, reliesOn, resist, revealed, riding, roomFor, rounds, same, samePlane, save, saveAgainst, saveEnds, say, schools, sees, sense, shift, sizeFrom, sizeUpTo, sizeVs, sizes, skills, slashing, slot, sooner, source, speed, speedTimes, spell, spellCard, spellDc, spellIs, sphere, square, stats, stop, str, sum, summon, summoned, table, target, telepathy, tell, tempHp, test, through, thunder, times, totalCover, transform, turnOf, types, unseen, unspecifiedCreature, untilNextEnd, untilNextStart, untilTurnEnd, upTo, usesAbility, victim, wall, when, whileSpell, willing, wis, within, worse, zone } from "../kit/index.js";
import { demonBlood } from "./level3.js";
// ── Вне боя: только карточка в листе ──
export const hallucinatoryTerrain = spellCard({ id: "hallucinatory-terrain", name: "Мираж", level: 4, school: schools.illusion, cast: long(minutes(10)), components: ["v", "s", "m"], source: { book: books.phb, page: 239 } });
export const fabricate = spellCard({ id: "fabricate", name: "Изготовление", level: 4, school: schools.transmutation, cast: long(minutes(10)), components: ["v", "s"], source: { book: books.phb, page: 229 } });
export const secretChest = spellCard({ id: "secret-chest", name: "Леомундов потайной сундук", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], material: { gold: 5000, also: [{ gold: 50 }] }, source: { book: books.phb, page: 235 } });
export const locateCreature = spellCard({ id: "locate-creature", name: "Поиск существа", level: 4, school: schools.divination, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 260 } });
export const divination = spellCard({ id: "divination", name: "Предсказание", level: 4, school: schools.divination, cast: action, components: ["v", "s", "m"], ritual: true, material: { gold: 25, used: true }, source: { book: books.phb, page: 264 } });
// ── Иллюзии и подчинение ──
const fourthMinute = concentration(minutes(1)), fourthHour = concentration(hours(1));
const moreAtFourth = sum(1, above(4, 1));
const livingNightmare = debuff({ id: "phantasmal-killer", name: "Воображаемый убийца", with: [conditions.frightened], parts: [
        saveEnds(save(wis, spellDc, { against: [conditions.frightened] }), on.turnEnd(bearer), [damage(sum(d(4, 10), above(4, d(1, 10))), psychic)]),
    ] });
export const phantasmalKiller = spell({ id: "phantasmal-killer", name: "Воображаемый убийца", level: 4, school: schools.illusion, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 217 } }, [{ name: "Напугать", how: action, at: creature(120, anyone, { sees: true }), check: save(wis, spellDc, { against: [conditions.frightened] }),
        do: [apply(livingNightmare, fourthMinute)] }]);
const confusedStill = debuff({ id: "confusion-still", name: "Замер", mods: [ban(["move", "action", "bonus"])] });
const confusedWalk = debuff({ id: "confusion-walk", name: "Блуждание", mods: [ban(["action", "bonus"])] });
export const confusedTurn = debuff({ id: "confusion", name: "Смятение", mods: [ban(["reaction"])], parts: [
        { name: "Поведение", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [table(d(1, 10), [
                    { to: 1, name: "Блуждать", do: [apply(confusedWalk, untilTurnEnd(bearer)), move("walk", "speed", { direction: "random", directionDie: d(1, 8) })] },
                    { to: 6, name: "Замереть", do: [apply(confusedStill, untilTurnEnd(bearer))] },
                    { to: 8, name: "Атаковать", do: [when([beside("weapon", bearer, other)], [again(acts.meleeStrike, { who: bearer, at: creature("weapon", other, { random: true }) }), lose("action", 1, bearer)], [apply(confusedStill, untilTurnEnd(bearer))])] },
                    { to: 10, name: "Действовать свободно", do: [] },
                ])] },
        { ...saveEnds(save(wis, spellDc), on.turnEnd(bearer)), how: free },
    ] });
export const confusion = spell({ id: "confusion", name: "Смятение", level: 4, school: schools.enchantment, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 277 } }, [{ name: "Внести смятение", how: action, at: area(sphere(sum(10, above(4, 5))), 90, anyone),
        check: save(wis, spellDc), do: [apply(confusedTurn, fourthMinute)] }]);
const charmedMonster = debuff({ id: "charm-monster", name: "Считает другом", with: [conditions.charmed],
    ends: [on.hurt(bearer, causedBy(friends)), on.targeted(friends, bearer, spellIs({ harmful: true }))] });
const resistCharm = save(wis, spellDc, { edges: [better(isSide(target, foe))], against: [conditions.charmed] });
export const charmMonster = spell({ id: "charm-monster", name: "Очарование монстра", level: 4, school: schools.enchantment, cast: action, components: ["v", "s"], source: { book: books.xge, page: 158 } }, [{ name: "Очаровать", how: action, at: creature(30, anyone, { sees: true, count: moreAtFourth, apart: 30 }),
        check: resistCharm, do: [apply(charmedMonster, hours(1))] }]);
const dominatedActions = debuff({ id: "dominate-control", name: "Полный контроль", mods: [control("player", { of: source, reactionBy: source })] });
const dominatedMind = debuff({ id: "dominate", name: "Подчинение", with: [conditions.charmed], needs: [active(conditions.charmed, bearer)],
    mods: [telepathy(source, "plane")], parts: [
        { name: "Приказ", how: free, by: source, at: at(bearer), needs: [conscious(source), samePlane(source, bearer)], do: [order()] },
        { name: "Полный контроль", how: action, by: source, at: at(bearer), do: [apply(dominatedActions, sooner(whileSpell, untilNextEnd(source)), { source })] },
        saveEnds(save(wis, spellDc, { against: [conditions.charmed] }), on.hurt(bearer)),
    ] });
export const dominateTarget = (kind, lasts) => ({ name: "Подчинить", how: action, at: creature(60, anyone, { sees: true, if: kind ? [isType(target, kind)] : [] }),
    check: resistCharm, do: [apply(dominatedMind, concentration(lasts))] });
export const dominateBeast = spell({ id: "dominate-beast", name: "Подчинение зверя", level: 4, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 257 } }, [dominateTarget(types.beast, bySlot({ 4: minutes(1), 5: minutes(10), 6: hours(1), 7: hours(8) }))]);
const compelled = debuff({ id: "compulsion", name: "Принуждение" });
const directionOfMarch = choice("compulsion-direction", "Направление", [], { direction: true });
const compelledDirection = buff({ id: "compulsion-direct", name: "Направление", parts: [
        { name: "Направить", how: bonus, choose: [directionOfMarch], cost: [oncePerTurn], needs: [myTurn], at: around(Infinity, anyone, { if: [mine(compelled)] }),
            do: [later(on.turnStart(bearer, mine(compelled, bearer)), move("walk", "speed", { to: target, direction: directionOfMarch, safe: true, afterAction: true }), pickBy(target, { option: option("compulsion-save", "Сопротивляться"), do: [attempt(save(wis, spellDc), [], [end([compelled], { source: me })])] }, { option: option("compulsion-submit", "Подчиниться"), do: [] }))] },
    ] });
export const compulsion = spell({ id: "compulsion", name: "Принуждение", level: 4, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 267 } }, [{ name: "Принудить", how: action, at: around(30, chosen, { sees: true, if: [hears(target, me)] }),
        check: save(wis, spellDc, { passes: [isImmune(target, conditions.charmed)] }), do: [apply(compelled, whileSpell)],
        anyway: [apply(compelledDirection, fourthMinute, { to: me })] }]);
// ── Облики и призыв ──
const insectForm = (name, count, giant, original) => ({
    name, how: action, at: creature(30, anyone, { count, if: [isOne(target, original)] }),
    do: [transform(form({ id: "giant-insect-" + giant.id, name: giant.name, whole: true, from: { one: [giant] }, under: "gm", turn: "myTurn",
            ends: [on.dropped(bearer)], parts: [
                { name: "Приказ", how: free, by: source, at: at(bearer), needs: [canSpeak(source), hears(bearer, source)], do: [order()] },
                { name: "Прекратить", how: action, by: source, at: at(bearer), do: [end("form")] },
            ] }), concentration(minutes(10)))],
});
export const giantInsect = spell({ id: "giant-insect", name: "Гигантское насекомое", level: 4, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 219 } }, [
    insectForm("Многоножки", 10, bestiary.giantCentipede, unspecifiedCreature("centipede", "Многоножка")), insectForm("Пауки", 3, bestiary.giantSpider, bestiary.spider),
    insectForm("Осы", 5, bestiary.giantWasp, unspecifiedCreature("wasp", "Оса")), insectForm("Скорпион", 1, bestiary.giantScorpion, bestiary.scorpion),
]);
// Перитона в подключённом бестиарии нет.
const greaterMount = choice("find-greater-steed-form", "Скакун", [bestiary.griffon, bestiary.pegasus, unspecifiedCreature("peryton", "Перитон"), bestiary.direWolf, bestiary.rhinoceros, bestiary.saberToothedTiger]);
const greaterMountType = choice("find-greater-steed-kind", "Дух", [types.celestial, types.fey, types.fiend]);
const greaterMountPresent = buff({ id: "find-greater-steed-present", name: "Скакун рядом", mods: [telepathy(summoned, 5280)], ends: [on.dropped(summoned)], parts: [
        { name: "Заклинание на двоих", how: free, on: on.targeted(bearer, bearer, spellIs({ single: true })), needs: [riding(me, summoned)], do: [bendSpell({ alsoTo: summoned })] },
        { name: "Отослать", how: action, do: [dismiss(greaterMount), endThis] },
    ] });
const greaterMountLink = buff({ id: "find-greater-steed", name: "Связь со скакуном", single: true, parts: [
        { name: "Освободить", how: action, do: [when([active(greaterMountPresent)], [dismiss(greaterMount), end([greaterMountPresent])]), endThis] },
    ] });
const callGreaterMount = [summon(greaterMount, { asType: greaterMountType, turn: "own", under: "me", single: true, ends: [on.dropped(summoned)],
        also: [noLess(stats.score(int), 6)] }), apply(greaterMountPresent, forever, { to: me })];
export const findGreaterSteed = spell({ id: "find-greater-steed", name: "Поиск высшего скакуна", level: 4, school: schools.conjuration, cast: long(minutes(10)), components: ["v", "s"], source: { book: books.xge, page: 160 } }, [
    { name: "Призвать", how: long(minutes(10)), needs: [not(active(greaterMountLink))], at: point(30, { free: true }), choose: [greaterMount, greaterMountType],
        do: [apply(greaterMountLink, forever, { to: me }), ...callGreaterMount] },
    { name: "Вернуть", how: long(minutes(10)), needs: [active(greaterMountLink), not(active(greaterMountPresent))], at: point(30, { free: true }), do: callGreaterMount },
]);
export const polymorphBeast = form({ id: "polymorph", name: "Облик зверя", whole: true, from: { types: [types.beast], maxCr: of("cr", target) },
    ends: [on.dropped(bearer), on.died(bearer)], cast: false, mods: [ban(["speak", "cast", "useItems"])] });
export const polymorph = spell({ id: "polymorph", name: "Превращение", level: 4, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 263 } }, [{ name: "Превратить", how: action, at: creature(60, anyone, { sees: true, if: [not(isKind(target, kinds.shapechanger)), hpFrom(target, 1)] }),
        check: save(wis, spellDc, { mayAccept: true }), do: [transform(polymorphBeast, fourthHour)] }]);
const greaterDemonCircle = zone({ id: "summon-greater-demon-circle", name: "Круг крови", shape: square(5), blocks: ["move"], lets: [not(same(target, summoned))] }); // место заклинателя
const greaterDemonFree = debuff({ id: "summon-greater-demon-free", name: "Вне контроля", mods: [
        control("rule"), must("attackNearest", not(isKind(target, kinds.demon))), ban(["attack"], undefined, isKind(target, kinds.demon)),
    ] });
const trueDemonName = buff({ id: "summon-greater-demon-name", name: "Истинное имя" });
const greaterDemonBound = buff({ id: "summon-greater-demon", name: "Демон под контролем", parts: [
        { name: "Приказ", how: free, at: at(summoned), needs: [myTurn, canSpeak(me), hears(summoned, me), not(active(greaterDemonFree, summoned))], do: [order()] },
        { name: "Назвать истинное имя", how: free, needs: [canSpeak(me), hears(summoned, me), say("Известно истинное имя")], do: [apply(trueDemonName, whileSpell)] },
        { name: "Вырваться", how: auto, on: on.turnEnd(summoned), at: at(summoned), check: save(cha, spellDc, { edges: [worse(active(trueDemonName, source))] }),
            orElse: [apply(greaterDemonFree, forever), endThis] },
    ] });
export const summonGreaterDemon = spell({ id: "summon-greater-demon", name: "Призыв высшего демона", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 161 } }, [{ name: "Призвать", how: action, at: point(60, { free: true, sees: true }), do: [
            when([carries(demonBlood)], [pickOne({ option: option("greater-demon-circle", "Начертить круг"), do: [place(greaterDemonCircle, { lasts: whileSpell, around: me }), later(on.ended(anyone, greaterDemonCircle), itemStep("destroy", demonBlood, { to: me }))] }, { option: option("greater-demon-no-circle", "Без круга"), do: [] })]),
            summon(fromBook({ kinds: [kinds.demon], maxCr: sum(5, above(4, 1)) }), { near: target, turn: "own", under: "me", idle: "retaliate", ends: [on.dropped(summoned)],
                lasts: fourthHour, staysIf: [active(greaterDemonFree, summoned), hpFrom(summoned, 1), not(fullTerm)], extra: rounds(d(1, 6)),
                also: [ban(["attack"], undefined, inside(greaterDemonCircle, target))] }),
            apply(greaterDemonBound, whileSpell, { to: me, ends: [on.dropped(summoned)] }),
        ] }]);
// ── Духи ──
const spiritOrders = { name: "Приказ", how: free, by: master, needs: [turnOf(master), canSpeak(master), hears(me, master)], do: [order()] };
const spiritAttacks = passive("Мультиатака", [attacks(half(slot))]);
const spiritDismissed = { name: "Исчезнуть", how: auto, on: on.dropped(me), do: [kill("destroyed", me)] };
const spiritSummoning = { lasts: fourthHour, idle: "dodge", turn: "afterMe", under: "me", near: target };
const spiritPoint = point(90, { free: true, sees: true });
const eyeSpirit = option("aberrant-beholder", "Бехолдер"), clawSpirit = option("aberrant-slaad", "Слаад"), starSpirit = option("aberrant-star", "Звёздное порождение");
const aberrantChoice = choice("aberrant-spirit", "Аберрация", [eyeSpirit, clawSpirit, starSpirit]);
const slaadWound = debuff({ id: "aberrant-claws", name: "Рана слаада", mods: [ban(["heal"])] });
const aberrantSpirit = being({ id: "aberrant-spirit", name: "Дух аберрации", type: types.aberration, size: sizes.medium, ac: sum(11, slot), hp: sum(40, above(4, 10)),
    speed: { walk: 30 }, scores: [16, 10, 15, 16, 10, 6], mods: [immuneDamage([psychic]), sense("darkvision", 60),
        gains("fly", 30, picked(aberrantChoice, eyeSpirit)), gains("hover", 30, picked(aberrantChoice, eyeSpirit))], parts: [spiritOrders, spiritDismissed, spiritAttacks,
        { name: "Регенерация", how: auto, on: on.turnStart(me), needs: [picked(aberrantChoice, clawSpirit), hpFrom(me, 1)], do: [heal(5)] },
        { name: "Аура шёпотов", how: auto, on: on.turnStart(me), needs: [picked(aberrantChoice, starSpirit), able(me)], at: around(5, other),
            check: save(wis, spellDc), do: [damage(d(2, 6), psychic)] },
        { name: "Когти", how: free, cost: [oneAttack], needs: [picked(aberrantChoice, clawSpirit)], at: creature(5, other), check: attack("melee", "spell"),
            do: [damage(sum(d(1, 10), 3, slot), slashing), apply(slaadWound, untilNextStart(me))] },
        { name: "Лучи из глаз", how: free, cost: [oneAttack], needs: [picked(aberrantChoice, eyeSpirit)], at: creature(150, other), check: attack("ranged", "spell"), do: [damage(sum(d(1, 8), 3, slot), psychic)] },
        { name: "Психический удар", how: free, cost: [oneAttack], needs: [picked(aberrantChoice, starSpirit)], at: creature(5, other), check: attack("melee", "spell"), do: [damage(sum(d(1, 8), 3, slot), psychic)] },
    ] });
export const summonAberration = spell({ id: "summon-aberration", name: "Призыв духа аберрации", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 400 }, source: { book: books.tce, page: 108 } }, [{ name: "Призвать", how: action, choose: [aberrantChoice], at: spiritPoint, do: [summon(aberrantSpirit, spiritSummoning)] }]);
const claySpirit = option("construct-clay", "Глина"), stoneSpirit = option("construct-stone", "Камень"), metalSpirit = option("construct-metal", "Металл");
const constructChoice = choice("construct-spirit", "Материал", [claySpirit, metalSpirit, stoneSpirit]);
const stonyLethargy = debuff({ id: "construct-stupor", name: "Каменный ступор", mods: [speedTimes(0.5), ban(["reaction"])] });
const constructStrike = [damage(sum(d(1, 8), 4, slot), bludgeoning)];
const constructSpirit = being({ id: "construct-spirit", name: "Дух конструкта", type: types.construct, size: sizes.medium, ac: sum(13, slot), hp: sum(40, above(4, 15)),
    speed: { walk: 30 }, scores: [18, 10, 18, 14, 11, 5], mods: [resist([poison]), sense("darkvision", 60), immuneTo("exhaustion"),
        immuneTo([conditions.frightened, conditions.incapacitated, conditions.petrified, conditions.poisoned, conditions.charmed, conditions.paralyzed])], parts: [spiritOrders, spiritDismissed, spiritAttacks,
        { name: "Размашистый удар", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"), do: constructStrike },
        { name: "Нагретый корпус", how: auto, on: [on.touched(other, me), on.hit(other, me, blowIs(blows.melee), within(5, actor))],
            needs: [picked(constructChoice, metalSpirit)], at: at(actor), do: [damage(d(1, 10), fire)] },
        { name: "Каменный ступор", how: auto, on: on.turnStart(other, within(10, victim), sees(me, victim)), needs: [picked(constructChoice, stoneSpirit)],
            at: at(victim), check: save(wis, spellDc), do: [apply(stonyLethargy, untilNextStart(target))] },
        { name: "Неистовая плеть", how: reaction, on: on.hurt(me), needs: [picked(constructChoice, claySpirit)], do: [when([beside(5, me, other)], [attempt(attack("melee", "spell"), constructStrike, [], { at: creature(5, other, { random: true }) })], [each(creature("sight", foe, { sees: true }), move("approach", "half", { to: me, of: target, quiet: true }))])] },
    ] });
export const summonConstruct = spell({ id: "summon-construct", name: "Призыв духа конструкта", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 400 }, source: { book: books.tce, page: 110 } }, [{ name: "Призвать", how: action, choose: [constructChoice], at: spiritPoint, do: [summon(constructSpirit, spiritSummoning)] }]);
const airSpirit = option("elemental-air", "Воздух"), earthSpirit = option("elemental-earth", "Земля"), waterSpirit = option("elemental-water", "Вода");
const elementalChoice = choice("elemental-spirit", "Стихия", [airSpirit, earthSpirit, fire, waterSpirit]);
const elementalStrike = sum(d(1, 10), 4, slot);
const elementalSpirit = being({ id: "elemental-spirit", name: "Дух стихии", type: types.elemental, size: sizes.medium, ac: sum(11, slot), hp: sum(50, above(4, 10)),
    speed: { walk: 40 }, scores: [18, 15, 17, 4, 10, 16], mods: [immuneDamage([poison]), sense("darkvision", 60), immuneTo("exhaustion"),
        immuneTo([conditions.unconscious, conditions.petrified, conditions.poisoned, conditions.paralyzed]),
        resist([acid], picked(elementalChoice, waterSpirit)), gains("swim", 40, picked(elementalChoice, waterSpirit)),
        resist([lightning, thunder], picked(elementalChoice, airSpirit)), gains("fly", 40, picked(elementalChoice, airSpirit)), gains("hover", 40, picked(elementalChoice, airSpirit)),
        resist([piercing, slashing], picked(elementalChoice, earthSpirit)), gains("burrow", 40, picked(elementalChoice, earthSpirit)), immuneDamage([fire], picked(elementalChoice, fire))],
    parts: [spiritOrders, spiritDismissed, spiritAttacks,
        { name: "Размашистый удар", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"),
            do: [when([picked(elementalChoice, fire)], [damage(elementalStrike, fire)], [damage(elementalStrike, bludgeoning)])] },
    ] });
export const summonElemental = spell({ id: "summon-elemental", name: "Призыв духа стихии", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 400 }, source: { book: books.tce, page: 112 } }, [{ name: "Призвать", how: action, choose: [elementalChoice], at: spiritPoint, do: [summon(elementalSpirit, spiritSummoning)] }]);
const woodlandOrders = buff({ id: "conjured-group", name: "Призванные существа", parts: [
        { name: "Приказ", how: free, needs: [myTurn, canSpeak(me), hears(summoned, me)], at: at(summoned), do: [order()] },
        { name: "Исчезнуть", how: auto, on: on.dropped(summoned), do: [kill("destroyed", summoned)] },
    ] });
const conjureGroup = (kind, count, maxCr) => ({
    option: option("conjure-" + kind.id + "-" + count, "До " + maxCr + " ПО × " + count),
    do: [summon(fromBook({ types: [kind], maxCr, by: "gm" }), { count: times(count, sum(1, above(4, 1, 2))), near: target, lasts: fourthHour, idle: "defend", turn: "own", under: "me" })],
});
const conjureSeveral = (kind, range, how) => ({ name: "Призвать", how, at: point(range, { free: true, sees: true }),
    do: [pickOne(conjureGroup(kind, 1, 2), conjureGroup(kind, 2, 1), conjureGroup(kind, 4, 0.5), conjureGroup(kind, 8, 0.25)), apply(woodlandOrders, whileSpell, { to: me })] });
export const conjureWoodlandBeings = spell({ id: "conjure-woodland-beings", name: "Призыв лесных обитателей", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 265 } }, [conjureSeveral(types.fey, 60, action)]);
export const conjureMinorElementals = spell({ id: "conjure-minor-elementals", name: "Призыв малых элементалей", level: 4, school: schools.conjuration, cast: long(minutes(1)), components: ["v", "s"], concentration: true, source: { book: books.phb, page: 265 } }, [conjureSeveral(types.elemental, 90, long(minutes(1)))]);
// ── Защита и ответные удары ──
export const greaterInvisibility = spell({ id: "greater-invisibility", name: "Высшая невидимость", level: 4, school: schools.illusion, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 218 } }, [{ name: "Скрыть", how: action, at: creature("touch", anyone), do: [apply(conditions.invisible, fourthMinute)] }]);
const deathProtection = buff({ id: "death-ward", name: "Защита от смерти", parts: [
        { name: "Остаться с 1 хитом", how: auto, on: on.dropped(bearer, undefined, numberFrom(of("dealt"), 1)), do: [bendDamage({ leaveHp: 1 }), endThis] },
        { name: "Отменить мгновенную смерть", how: auto, on: on.instantDeath(bearer), do: [stop("effect"), endThis] },
    ] });
export const deathWard = spell({ id: "death-ward", name: "Защита от смерти", level: 4, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 227 } }, [{ name: "Защитить", how: action, at: creature("touch", anyone), do: [apply(deathProtection, hours(8))] }]);
export const banishedHere = debuff({ id: "banishment-native", name: "В полуплане", with: [conditions.incapacitated], mods: [away("demiplane")] });
const banishedHome = debuff({ id: "banishment-foreign", name: "На родном плане", mods: [away("elsewhere")], parts: [
        { name: "Остаться на родном плане", how: auto, on: on.ending(bearer, fullTerm), do: [move("plane", "any", { to: bearer, where: [onPlane(target, "native")] })] },
    ] });
const banishCreature = when([onPlane(target, "native")], [apply(banishedHere, fourthMinute)], [apply(banishedHome, fourthMinute)]);
export const banishment = spell({ id: "banishment", name: "Изгнание", level: 4, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 229 } }, [{ name: "Изгнать", how: action, at: creature(60, anyone, { sees: true, count: moreAtFourth }), check: save(cha, spellDc), do: [banishCreature] }]);
const stoneFlesh = buff({ id: "stoneskin", name: "Каменная кожа", mods: [resist(physical, not(magicDamage))] });
export const stoneskin = spell({ id: "stoneskin", name: "Каменная кожа", level: 4, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 100, used: true }, source: { book: books.phb, page: 232 } }, [{ name: "Укрепить", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(stoneFlesh, fourthHour)] }]);
const shadowFlame = buff({ id: "shadow-of-moil", name: "Облачение тени", mods: [obscured("heavy"), resist([radiant]), aura(10, anyone, [dimmer()])], parts: [
        { name: "Ответ теней", how: auto, on: on.hit(other, bearer, blowIs(blows.melee), within(10, actor, bearer)), at: at(actor), do: [damage(d(2, 8), necrotic)] },
    ] });
export const shadowOfMoil = spell({ id: "shadow-of-moil", name: "Облачение тени", level: 4, school: schools.necromancy, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 150 }, source: { book: books.xge, page: 157 } }, [{ name: "Облачиться", how: action, do: [apply(shadowFlame, fourthMinute)] }]);
const staggeringBlow = debuff({ id: "staggering-smite-stagger", name: "Оглушающая кара", mods: [dis(stats.attack), dis(stats.checks), ban(["reaction"])] });
const staggerReadied = buff({ id: "staggering-smite", name: "Оглушающая кара", parts: [
        { name: "Поразить сознание", how: auto, on: on.damage(bearer, anyone, blowIs(blows.melee, blows.weapon), firstTime("effect")), at: at(victim),
            do: [bendDamage({ add: d(4, 6), type: psychic }), attempt(save(wis, spellDc), [apply(staggeringBlow, untilNextEnd(target))]), endThis] },
    ] });
export const staggeringSmite = spell({ id: "staggering-smite", name: "Оглушающая кара", level: 4, school: schools.evocation, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 246 } }, [{ name: "Подготовить", how: bonus, do: [apply(staggerReadied, fourthMinute)] }]);
const flameShield = (name, shield, answer) => buff({ id: "fire-shield-" + answer.id, name, mods: [resist([shield]), light(10, 10)], parts: [
        { name: "Ответный удар", how: auto, on: on.hit(other, bearer, blowIs(blows.melee), within(5, actor, bearer)), at: at(actor), do: [damage(d(2, 8), answer)] },
        { name: "Погасить", how: action, do: [endThis] },
    ] });
const shieldTemperature = choice("fire-shield", "Щит", [flameShield("Тёплый щит", cold, fire), flameShield("Холодный щит", fire, cold)]);
export const fireShield = spell({ id: "fire-shield", name: "Огненный щит", level: 4, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 248 } }, [{ name: "Создать щит", how: action, choose: [shieldTemperature], do: [apply(shieldTemperature, minutes(10))] }]);
// ── Сопротивления, облики и ауры ──
const baneElement = choice("elemental-bane", "Стихия", [thunder, acid, fire, cold, lightning]);
const baneOfElements = debuff({ id: "elemental-bane", name: "Проклятье стихий", parts: [
        { name: "Снять сопротивление", how: auto, on: on.damage(anyone, bearer, damageIs(baneElement)), do: [bendDamage({ ignoreResist: true })] },
        { name: "Удар стихии", how: auto, on: on.hurt(bearer, damageIs(baneElement), firstTime("turn")), at: at(bearer), do: [damage(d(2, 6), baneElement)] },
    ] });
export const elementalBane = spell({ id: "elemental-bane", name: "Проклятье стихий", level: 4, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 162 } }, [{ name: "Проклясть", how: action, choose: [baneElement], at: creature(90, anyone, { count: moreAtFourth, apart: 30, sees: true }),
        check: save(con, spellDc), do: [apply(baneOfElements, fourthMinute)] }]);
const freeToMove = buff({ id: "freedom-of-movement", name: "Свобода перемещения", mods: [
        ignore("difficult"), ignore("magicSlow"), immuneTo([conditions.paralyzed, conditions.restrained], magicEffect), ignore("water")
    ], parts: [
        { name: "Освободиться", how: free, cost: [feet(5)], do: [end("restraints", { count: 1, if: [not(magicEffect)] })] },
    ] });
export const freedomOfMovement = spell({ id: "freedom-of-movement", name: "Свобода перемещения", level: 4, school: schools.abjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 274 } }, [{ name: "Даровать свободу", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(freeToMove, hours(1))] }]);
const natureBeast = buff({ id: "guardian-of-nature-beast", name: "Первобытный зверь", mods: [speed(10), sense("darkvision", 120), adv(stats.attack, usesAbility(str))], parts: [
        { name: "Первобытная сила", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon, blows.melee)), do: [bendDamage({ add: d(1, 6), type: force })] },
    ] });
const natureTree = buff({ id: "guardian-of-nature-tree", name: "Великое древо", mods: [adv(stats.save(con)), adv(stats.attack, any(usesAbility(dex), usesAbility(wis))),
        aura(15, foe, [difficult(ground("ground", target))], ground("ground", bearer))] });
export const guardianOfNature = spell({ id: "guardian-of-nature", name: "Страж природы", level: 4, school: schools.transmutation, cast: bonus, components: ["v"], concentration: true, source: { book: books.xge, page: 166 } }, [
    { name: "Первобытный зверь", how: bonus, do: [apply(natureBeast, fourthMinute)] },
    { name: "Великое древо", how: bonus, do: [apply(natureTree, fourthMinute), tempHp(10, me, { lasts: whileSpell })] },
]);
const fourthTen = concentration(minutes(10));
const lifeAura = zone({ id: "aura-of-life", name: "Аура жизни", shape: sphere(30), follows: me, spare: [isSide(target, foe)],
    mods: [resist([necrotic]), immuneTo("maxHpLoss")], parts: [
        { name: "Восстановить хит", how: auto, on: on.turnStart(anyone, inside("this"), hpUpTo(victim, 0), not(dead(victim)), not(isType(victim, types.undead))),
            at: at(victim), do: [heal(1)] },
    ] });
export const auraOfLife = spell({ id: "aura-of-life", name: "Аура жизни", level: 4, school: schools.abjuration, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 211 } }, [{ name: "Создать ауру", how: action, do: [place(lifeAura, { around: me, lasts: fourthTen })] }]);
const purityAura = zone({ id: "aura-of-purity", name: "Аура очищения", shape: sphere(30), follows: me, spare: [isSide(target, foe)],
    mods: [immuneTo("disease"), resist([poison]), adv(stats.saves, saveAgainst(conditions.deafened, conditions.frightened, conditions.blinded, conditions.poisoned, conditions.charmed, conditions.stunned, conditions.paralyzed))] });
export const auraOfPurity = spell({ id: "aura-of-purity", name: "Аура очищения", level: 4, school: schools.abjuration, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 211 } }, [{ name: "Создать ауру", how: action, do: [place(purityAura, { around: me, lasts: fourthTen })] }]);
const sickGlow = debuff({ id: "sickening-radiance-glow", name: "Светится", mods: [light(0, 5), revealed()] });
const sickArea = zone({ id: "sickening-radiance", name: "Болезненное сияние", shape: sphere(30), corners: true, mods: [light(0, 30)], parts: [
        { name: "Облучение", how: auto, on: [on.entered(anyone, undefined, firstTime("round")), on.turnStart(anyone, inside("this"))], at: at(victim),
            check: save(con, spellDc), do: [damage(d(4, 10), radiant), apply(exhaustion, whileSpell, { stacks: 1 }), apply(sickGlow, whileSpell)] },
    ] });
export const sickeningRadiance = spell({ id: "sickening-radiance", name: "Болезненное сияние", level: 4, school: schools.evocation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 147 } }, [{ name: "Создать сияние", how: action, at: point(120), do: [place(sickArea, { lasts: fourthTen })] }]);
// ── Призрачные существа и сенсоры ──
const phantomHound = being({ id: "faithful-hound", name: "Верный пёс", bodiless: true, mods: [unseen(not(same(actor, master))), immuneDamage("all"),
        sense("seeInvisible", Infinity), sense("ethereal", Infinity), ignore("illusion")], parts: [
        { name: "Лай", how: auto, on: on.near(anyone, me, 30, sizeFrom(actor, sizes.small), not(say("Назван пароль"))), do: [learn("Лай")] },
        { name: "Укус", how: auto, on: on.turnStart(master), at: creature(5, foe), check: attack("melee", "spell", { castingBy: master }),
            do: [damage(d(4, 8), piercing)] },
    ] });
const houndPost = buff({ id: "faithful-hound-watch", name: "Верный пёс", needs: [within(100, summoned)], parts: [
        { name: "Отпустить пса", how: action, do: [dismiss(phantomHound), endThis] },
    ] });
export const faithfulHound = spell({ id: "faithful-hound", name: "Верный пёс Морденкайнена", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 213 } }, [{ name: "Призвать", how: action, at: point(30, { sees: true, free: true }), do: [
            summon(phantomHound, { near: target, under: "me", turn: "none", lasts: sooner(hours(8), asLong(within(100, summoned))) }), apply(houndPost, hours(8), { to: me }),
        ] }]);
const magicalEye = being({ id: "arcane-eye", name: "Магический глаз", bodiless: true, mods: [unseen(), sense("darkvision", 30), ignore("fall"), ban(["plane"])] });
const watchingEye = buff({ id: "arcane-eye-observer", name: "Зрение глаза", mods: [through(summoned)], parts: [
        { name: "Передвинуть глаз", how: action, at: point(30, { of: summoned }), do: [move("slide", 30, { to: summoned })] },
    ] });
export const arcaneEye = spell({ id: "arcane-eye", name: "Магический глаз", level: 4, school: schools.divination, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 236 } }, [{ name: "Создать глаз", how: action, at: point(30), do: [
            summon(magicalEye, { turn: "none", near: target, under: "me", lasts: fourthHour }), apply(watchingEye, whileSpell, { to: me }),
        ] }]);
// ── Вода, камень и преграды ──
const waterLimits = upTo(cube(100));
const waterRise = zone({ id: "control-water-rise", name: "Подъём воды до 20 футов", shape: waterLimits, ground: "water" });
const waveAcross = (which) => each(everyoneIn(which, anyone, isVehicle(target), sizeUpTo(target, sizes.huge)), move("across", 100, { of: which }), attempt(chanceUpTo(d(1, 100), 25), [itemStep("capsize")]));
const waterWave = zone({ id: "control-water-wave", name: "Волна", shape: waterLimits, parts: [
        { name: "Следующая волна", how: auto, on: on.turnStart(source), do: [waveAcross("this")] },
    ] });
const waterTrench = zone({ id: "control-water-trench", name: "Траншея", shape: waterLimits, ground: "earth" });
const waterFlow = zone({ id: "control-water-flow", name: "Изменённое течение", shape: waterLimits, current: "chosen" });
const waterGrip = debuff({ id: "control-water-caught", name: "В воронке", mods: [ban(["leave"])], parts: [
        { name: "Выплыть", how: action, check: test(skills.athletics, spellDc, { edges: [worse()] }), do: [endThis, move("outside", 0, { way: "swim", spendsMovement: true })] },
    ] });
const funnelDamage = damage(d(2, 8), bludgeoning);
const waterFunnel = zone({ id: "control-water-vortex", name: "Водоворот, вода от 50 на 50 футов и 25 вглубь", shape: cylinder(25, 25, 2.5), parts: [
        { name: "Притянуть", how: auto, on: on.moved(anyone), needs: [inWater(victim), nearZone("this", 25), firstTime("turn")], at: at(victim), do: [move("pull", 10, { of: "this" })] },
        { name: "Плыть против течения", how: free, needs: [inWater(me), nearZone("this", 25, me), not(active(waterGrip))],
            check: test(skills.athletics, spellDc), do: [move("outside", "speed", { way: "swim", spendsMovement: true })] },
        { name: "Захватить", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this"), not(isObject(victim))],
            at: at(victim), check: save(str, spellDc, { half: true }), do: [funnelDamage, apply(waterGrip, whileSpell)] },
        { name: "Затянуть предмет", how: auto, on: on.entered(anyone, undefined, isObject(victim)), at: at(victim), do: [funnelDamage] },
        { name: "Урон предметам", how: auto, on: on.every(rounds(1)), at: everyoneIn("this", anyone, isObject(target)), do: [funnelDamage] },
    ] });
const funnelPull = each(area(sphere(Infinity), "self", anyone, { objects: true, if: [nearZone(waterFunnel, 25, target), inWater(target)] }), move("pull", 10, { of: waterFunnel }));
const waterEffects = [waterRise, waterWave, waterTrench, waterFlow, waterFunnel];
const waterMode = (which, ...then) => ({ option: option(which.id, which.name), do: [each(around(Infinity, anyone, { if: [mine(waterGrip)] }), end([waterGrip], { source: me })), end(waterEffects), place(which, { lasts: whileSpell }), ...then] });
const changeWater = pickOne(waterMode(waterRise), waterMode(waterWave, waveAcross(waterWave)), waterMode(waterTrench), waterMode(waterFlow), waterMode(waterFunnel, funnelPull));
const waterDomain = zone({ id: "control-water", name: "Власть над водами", shape: waterLimits, parts: [
        { name: "Изменить воду", how: action, by: source, needs: [turnOf(source)], do: [changeWater] },
    ] });
export const controlWater = spell({ id: "control-water", name: "Власть над водами", level: 4, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 214 } }, [{ name: "Управлять водой", how: action, at: point(300, { if: [ground("water", target)] }),
        do: [place(waterDomain, { lasts: fourthTen }), changeWater] }]);
const bubblePrisoner = debuff({ id: "watery-sphere-caught", name: "Внутри сферы", with: [conditions.restrained], parts: [
        { name: "Освободиться", how: auto, on: on.turnEnd(bearer), at: at(bearer), check: save(str, spellDc, { against: [conditions.restrained] }),
            orElse: [endThis, move("outside", 0)] },
    ] });
const bubbleSave = save(str, spellDc, { mayAccept: true, passes: [sizeFrom(target, sizes.huge)], against: [conditions.restrained] });
// Четверо Средних либо один Большой: лишнего выталкивает случайно из тех, кто уже внутри.
const bubbleCatch = attempt(bubbleSave, [apply(bubblePrisoner, whileSpell), when([not(roomFor(target, bubblePrisoner, { tiny: 4, small: 4, medium: 4, large: 1 }))], [each(creature("any", anyone, { random: true, if: [mine(bubblePrisoner), not(same(target, origin))] }), end([bubblePrisoner]), move("outside", 5), apply(conditions.prone))])], [move("outside", 0)]);
const waterBubble = zone({ id: "watery-sphere", name: "Водяная сфера", shape: sphere(5), ground: "water",
    carries: bubblePrisoner, parts: [
        { name: "Двигать сферу", how: action, by: source, do: [shift("this", 30)] },
        { name: "Захватить", how: free, by: source, on: on.shifted(), cost: [oncePerTurn], at: everyoneIn("this", anyone, not(active(bubblePrisoner, target))), do: [bubbleCatch] },
        { name: "Падение сферы", how: auto, on: on.ending(anyone), do: [itemStep("douse", "any", { mundane: true, range: 30 }),
                each(everyoneIn("this", anyone, active(bubblePrisoner, target)), end([bubblePrisoner]), apply(conditions.prone))] },
    ] });
export const waterySphere = spell({ id: "watery-sphere", name: "Водяная сфера", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 148 } }, [{ name: "Создать сферу", how: action, at: point(90, { sees: true }), do: [place(waterBubble, { lasts: fourthMinute }), each(everyoneIn(waterBubble, anyone), bubbleCatch)] }]);
export const stoneShape = spell({ id: "stone-shape", name: "Изменение формы камня", level: 4, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 230 } }, [{ name: "Изменить форму", how: action, at: eitherAt(object("touch", "any", { material: "stone", if: [sizeUpTo(target, sizes.medium)] }), object("touch", "any", { material: "stone", maxSize: 5 })), do: [itemStep("reshape", "any"), tell("Камень примет любую форму, хоть двух петель с засовом. Тонкого механизма не выйдет")] }]);
const sanctumSound = option("sanctum-sound", "Звук"), sanctumSight = option("sanctum-sight", "Зрение"), sanctumSensors = option("sanctum-sensors", "Сенсоры");
const sanctumMind = option("sanctum-divination", "Прорицание"), sanctumTeleport = option("sanctum-teleport", "Телепортация"), sanctumPlane = option("sanctum-plane", "Планы");
const sanctumWards = choice("private-sanctum", "Защита", [sanctumSound, sanctumSight, sanctumSensors, sanctumMind, sanctumTeleport, sanctumPlane], { count: 6, atLeast: 1 });
const wardedStudy = zone({ id: "private-sanctum", name: "Кабинет", shape: upTo(cube(sum(100, above(4, 100)))), shell: true,
    blocks: ["sound", "sight", "sensors", "teleport", "plane"], lets: {
        sound: [not(picked(sanctumWards, sanctumSound))], sight: [not(picked(sanctumWards, sanctumSight))], sensors: [not(picked(sanctumWards, sanctumSensors))],
        teleport: [not(picked(sanctumWards, sanctumTeleport))], plane: [not(picked(sanctumWards, sanctumPlane))],
    }, mods: [immuneTo("divination", picked(sanctumWards, sanctumMind))], parts: [{ name: "Развеять", how: action, by: source, do: [endThis] }] });
export const privateSanctum = spell({ id: "private-sanctum", name: "Кабинет Морденкайнена", level: 4, school: schools.abjuration, cast: long(minutes(10)), components: ["v", "s", "m"], source: { book: books.phb, page: 232 } }, [{ name: "Защитить область", how: long(minutes(10)), choose: [sanctumWards], at: point(120), do: [place(wardedStudy, { lasts: hours(24) }), tell("Каждый день в одном месте целый год — и защита останется навсегда")] }]);
const wallHeat = damage(sum(d(5, 8), above(4, d(1, 8))), fire);
const blazingWall = zone({ id: "wall-of-fire", name: "Огненная стена", shape: wall(60, 20, 1, 20), blocks: ["sight"], side: "chosen", parts: [
        { name: "Войти в стену", how: auto, on: on.entered(anyone), at: at(victim), do: [wallHeat] },
        { name: "Жар стены", how: auto, on: on.turnEnd(anyone, any(inside("this"), nearZone("this", 10, victim, "chosen"))), at: at(victim), do: [wallHeat] },
    ] });
export const wallOfFire = spell({ id: "wall-of-fire", name: "Огненная стена", level: 4, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 246 } }, [{ name: "Поднять стену", how: action, at: area(blazingWall.shape, 120, anyone), check: save(dex, spellDc, { half: true }),
        do: [wallHeat], anyway: [place(blazingWall, { lasts: fourthMinute })] }]);
const forceBubble = zone({ id: "resilient-sphere", name: "Упругий шар", shape: sphere(5), fit: target, follows: target,
    blocks: ["move", "magic", "shots"], madeOfForce: true, portable: true, mods: [totalCover, immuneDamage("all", not(inside("this", actor)))], parts: [
        { name: "Катить шар", how: action, needs: [inside("this", me)], do: [shift("this", half(of("speed", me)))] },
    ] });
export const resilientSphere = spell({ id: "resilient-sphere", name: "Отилюков упругий шар", level: 4, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 251 } }, [{ name: "Заключить в шар", how: action, at: eitherAt(creature(30, anyone, { if: [sizeUpTo(target, sizes.large)] }), object(30, "any", { if: [sizeUpTo(target, sizes.large)] })),
        check: save(dex, spellDc, { mayAccept: true, fails: [isObject(target)] }), do: [place(forceBubble, { around: target, lasts: fourthMinute })] }]);
// ── Стражи и области урона ──
const faithGuardian = zone({ id: "guardian-of-faith", name: "Страж веры", shape: square(10), blocks: ["move"], parts: [
        { name: "Удар стража", how: auto, on: on.moved(foe, nearZone("this", 10), firstTime("turn")), at: at(victim), check: save(dex, spellDc, { half: true }),
            do: [damage(20, radiant)], anyway: [when([numberFrom(of("damageTotal"), 60)], [endThis])] },
    ] });
export const guardianOfFaith = spell({ id: "guardian-of-faith", name: "Страж веры", level: 4, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.phb, page: 280 } }, [{ name: "Призвать стража", how: action, at: point(30, { sees: true, free: true }), do: [place(faithGuardian, { lasts: hours(8) })] }]);
const whirlwindForce = damage(sum(d(2, 6), above(4, d(1, 6))), bludgeoning);
const stormBall = zone({ id: "storm-sphere", name: "Сфера бури", shape: sphere(20), mods: [difficult()], parts: [
        // XGE, с. 166. Повторный урон в конце хода внутри сферы.
        { name: "Вихрь", how: auto, on: on.turnEnd(anyone, inside("this")), at: at(victim), check: save(str, spellDc), do: [whirlwindForce] },
        { name: "Молния", how: bonus, by: source, at: creature(60, anyone, { of: "this" }), check: attack("ranged", "spell", { edges: [better(inside("this", target))] }),
            do: [damage(sum(d(4, 6), above(4, d(1, 6))), lightning)] },
        { name: "Гул", how: auto, on: on.check(anyone, checkOf(skills.perception), reliesOn("hearing"), nearZone("this", 30, actor)), do: [bendRoll({ mode: "disadvantage" })] },
    ] });
export const stormSphere = spell({ id: "storm-sphere", name: "Сфера бури", level: 4, school: schools.evocation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 166 } }, [{ name: "Создать бурю", how: action, at: area(stormBall.shape, 150, anyone), check: save(str, spellDc),
        do: [whirlwindForce], anyway: [place(stormBall, { lasts: fourthMinute })] }]);
const vineReach = creature(30, anyone, { of: "this", sees: true });
const vinePull = move("pull", 20, { of: "this" });
const wildVine = zone({ id: "grasping-vine", name: "Цепкая лоза", shape: square(5), ground: "ground", parts: [
        { name: "Подтянуть", how: bonus, by: source, at: vineReach, check: save(dex, spellDc), do: [vinePull] },
    ] });
export const graspingVine = spell({ id: "grasping-vine", name: "Цепкая лоза", level: 4, school: schools.conjuration, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 287 } }, [{ name: "Вырастить лозу", how: bonus, at: point(30, { free: true, sees: true, if: [ground("ground", target)] }),
        do: [place(wildVine, { lasts: fourthMinute }), pickOne({ option: option("grasping-vine-pull", "Подтянуть"), do: [attempt(save(dex, spellDc), [vinePull], [], { at: vineReach })] }, { option: option("grasping-vine-wait", "Выждать"), do: [] })] }]);
const tentacleGrip = debuff({ id: "black-tentacles-caught", name: "Опутан щупальцами", with: [conditions.restrained], parts: [
        { name: "Вырваться силой", how: action, check: test(str, spellDc), do: [endThis] },
        { name: "Выскользнуть", how: action, check: test(dex, spellDc), do: [endThis] },
    ] });
const tentacleSqueeze = damage(d(3, 6), bludgeoning);
const tentacleField = zone({ id: "black-tentacles", name: "Чёрные щупальца", shape: square(20), ground: "ground", mods: [difficult()], parts: [
        { name: "Опутать", how: auto, on: [on.entered(anyone), on.turnStart(anyone, not(active(tentacleGrip, victim)))], needs: [inside("this")],
            at: at(victim), check: save(dex, spellDc, { against: [conditions.restrained] }), do: [tentacleSqueeze, apply(tentacleGrip, whileSpell)] },
        { name: "Сдавить", how: auto, on: on.turnStart(anyone, inside("this"), active(tentacleGrip, victim)), at: at(victim), do: [tentacleSqueeze] },
    ] });
export const blackTentacles = spell({ id: "black-tentacles", name: "Эвардовы чёрные щупальца", level: 4, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 289 } }, [{ name: "Призвать щупальца", how: action, at: point(90, { sees: true, if: [ground("ground", target)] }), do: [place(tentacleField, { lasts: fourthMinute })] }]);
const hailField = zone({ id: "ice-storm", name: "Град", shape: cylinder(20, 40), mods: [difficult(not(airborne(bearer)))] });
export const iceStorm = spell({ id: "ice-storm", name: "Град", level: 4, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 220 } }, [{ name: "Обрушить град", how: action, at: area(hailField.shape, 300, anyone), check: save(dex, spellDc, { half: true }),
        do: [damage(sum(d(2, 8), above(4, d(1, 8))), bludgeoning), damage(d(4, 6), cold)], anyway: [place(hailField, { lasts: untilNextEnd(me) })] }]);
export const vitriolicSphere = spell({ id: "vitriolic-sphere", name: "Едкий шар", level: 4, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 149 } }, [{ name: "Разбрызгать кислоту", how: action, at: area(sphere(20), 150, anyone), check: save(dex, spellDc, { half: true }),
        do: [damage(sum(d(10, 4), above(4, d(2, 4))), acid), later(on.turnEnd(bearer), damage(d(5, 4), acid, { to: target }))] }]);
export const dimensionDoor = spell({ id: "dimension-door", name: "Переносящая дверь", level: 4, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.phb, page: 255 } }, [{ name: "Перенестись", how: action, at: point(500, { through: true }), do: [
            move("teleport", 500, { to: me, companions: creature(5, other, { if: [sizeVs(target, 0), willing(target), not(encumbered(target))] }), blocked: [damage(d(4, 6), force)] }),
        ] }]);
const blightedPlant = any(isType(target, types.plant), both(isObject(target), magical(target)));
export const blight = spell({ id: "blight", name: "Усыхание", level: 4, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 286 } }, [
    { name: "Иссушить", how: action, at: eitherAt(creature(30, anyone, { sees: true, if: [not(isType(target, types.undead, types.construct))] }), object(30, "any", { material: "plant", sees: true, if: [magical(target)] })),
        check: save(con, spellDc, { half: true, edges: [worse(blightedPlant)] }),
        do: [when([blightedPlant], [damage(sum(64, above(4, 8)), necrotic)], [damage(sum(d(8, 8), above(4, d(1, 8))), necrotic)])] },
    { name: "Засушить растение", how: action, at: object(30, "any", { sees: true, material: "plant", mundane: true }), do: [itemStep("destroy", "this")] },
]);
