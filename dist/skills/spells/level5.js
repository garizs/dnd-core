// Заклинания 5 круга.
import { above, acid, action, active, actor, acts, adv, again, againstWind, airborne, anchored, any, anyone, apply, area, armHas, around, at, attack, attacks, attempt, auto, ban, bearer, being, bendDamage, bendRoll, beside, bestiary, better, blowIs, blows, bludgeoning, bonus, books, both, breakFree, buff, buried, byGm, bySlot, canSpeak, carries, castBefore, castMod, cause, cha, choice, chosen, clear, cold, commonLanguage, con, concentration, concentrationSave, conditions, cone, contest, control, cornered, costly, covered, creature, crosses, cube, cylinder, d, damage, damageIs, dark, days, dead, debuff, dex, diedWithin, difficult, dis, each, eitherAt, end, endThis, everyoneIn, exhaustion, expert, falling, feet, fire, firstTime, foe, force, forever, form, free, friends, from, fromBook, fullTerm, gains, gmPick, ground, half, has, hasLegs, heal, hears, helper, holder, holding, hours, hpFrom, hpUpTo, ignore, immuneDamage, immuneTo, inside, int, isObject, isSide, isTree, isType, isTypeOf, item, itemStep, jumpOnly, kill, kinds, later, learn, light, lightning, line, long, magicEffect, magicSave, magical, master, me, mine, minus, minutes, move, movedBy, mundaneAmmo, must, myTurn, nearGround, nearZone, necrotic, noHalf, noLess, not, num, object, obscured, of, on, onPlane, oncePerTurn, oneAttack, option, order, origin, other, passive, pickAfter, pickBy, pickOne, picked, piercing, place, point, poison, props, psychic, races, radiant, reaction, remainingMovement, resist, revive, same, sameSpecies, save, saveEnds, saveOf, say, schools, scoreFrom, sees, sense, shift, sightUpTo, silence, sizeFrom, sizeUpTo, sizeVs, sizes, skillTraining, skills, slashing, slot, sooner, source, speedSet, spell, spellCard, spellDc, spellIs, sphere, square, stacksFrom, stats, str, sum, summon, summoned, sunlight, table, target, tell, tempHp, test, through, thunder, times, transform, turnOf, types, understands, untilActionEnd, untilNextEnd, upTo, uses, usesAbility, victim, wall, weakTo, weapon, when, whileSpell, willing, wis, withThis, within, worn, zone } from "../kit/index.js";
import { banishedHere, confusedTurn, dominateTarget } from "./level4.js";
// ── Вне боя: только карточка в листе ──
export const awaken = spellCard({ id: "awaken", name: "Пробуждение разума", level: 5, school: schools.transmutation, cast: long(hours(8)), components: ["v", "s", "m"], material: { gold: 1000, used: true }, source: { book: books.phb, page: 268 } });
export const dream = spellCard({ id: "dream", name: "Вещий сон", level: 5, school: schools.illusion, cast: long(minutes(1)), components: ["v", "s", "m"], source: { book: books.phb, page: 214 } });
export const scrying = spellCard({ id: "scrying", name: "Наблюдение", level: 5, school: schools.divination, cast: long(minutes(10)), components: ["v", "s", "m"], concentration: true, material: { gold: 1000 }, source: { book: books.phb, page: 241 } });
export const geas = spellCard({ id: "geas", name: "Обет", level: 5, school: schools.enchantment, cast: long(minutes(1)), components: ["v"], source: { book: books.phb, page: 243 } });
export const planarBinding = spellCard({ id: "planar-binding", name: "Планарные узы", level: 5, school: schools.abjuration, cast: long(hours(1)), components: ["v", "s", "m"], material: { gold: 1000, used: true }, source: { book: books.phb, page: 256 } });
export const contactOtherPlane = spellCard({ id: "contact-other-plane", name: "Связь с иным миром", level: 5, school: schools.divination, cast: long(minutes(1)), components: ["v"], ritual: true, source: { book: books.phb, page: 274 } });
export const teleportationCircle = spellCard({ id: "teleportation-circle", name: "Круг телепортации", level: 5, school: schools.conjuration, cast: long(minutes(1)), components: ["v", "m"], material: { gold: 50, used: true }, source: { book: books.phb, page: 234 } });
export const legendLore = spellCard({ id: "legend-lore", name: "Знание легенд", level: 5, school: schools.divination, cast: long(minutes(10)), components: ["v", "s", "m"], material: { gold: 250, used: true, also: [{ gold: 50, count: 4 }] }, source: { book: books.phb, page: 229 } });
export const telepathicBond = spellCard({ id: "telepathic-bond", name: "Ментальная связь Рэри", level: 5, school: schools.divination, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 238 } });
export const commune = spellCard({ id: "commune", name: "Общение", level: 5, school: schools.divination, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 246 } });
export const communeWithNature = spellCard({ id: "commune-with-nature", name: "Общение с природой", level: 5, school: schools.divination, cast: long(minutes(1)), components: ["v", "s"], ritual: true, source: { book: books.phb, page: 246 } });
export const creation = spellCard({ id: "creation", name: "Сотворение", level: 5, school: schools.illusion, cast: long(minutes(1)), components: ["v", "s", "m"], source: { book: books.phb, page: 279 } });
// ── Подчинение и призыв ──
const fifthMinute = concentration(minutes(1)), fifthHour = concentration(hours(1));
const holdMonsterSave = save(wis, spellDc, { against: [conditions.paralyzed] });
const heldMonster = debuff({ id: "hold-monster", name: "Удержание монстра", with: [conditions.paralyzed], parts: [
        { ...saveEnds(holdMonsterSave, on.turnEnd(bearer)), how: free },
    ] });
export const holdMonster = spell({ id: "hold-monster", name: "Удержание чудовища", level: 5, school: schools.enchantment, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 284 } }, [{ name: "Удержать", how: action, at: creature(90, anyone, { count: sum(1, above(5, 1)), apart: 30, sees: true, if: [not(isType(target, types.undead))] }),
        check: holdMonsterSave, do: [apply(heldMonster, fifthMinute)] }]);
export const dominatePerson = spell({ id: "dominate-person", name: "Подчинение личности", level: 5, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 259 } }, [dominateTarget(types.humanoid, bySlot({ 5: minutes(1), 6: minutes(10), 7: hours(1), 8: hours(8) }))]);
const devilTalisman = item("infernal-talisman", "Талисман дьявола");
const devilResistance = debuff({ id: "infernal-calling-rebel", name: "Не принимает приказы" });
const devilOrders = buff({ id: "infernal-calling-orders", name: "Приказ дьяволу", parts: [
        { name: "Приказать", how: free, needs: [myTurn, canSpeak(me), hears(summoned, me), not(active(devilResistance, summoned))], at: at(summoned),
            do: [when([say("Приказ по душе дьяволу")], [order()], [
                    attempt(contest([skills.deception, skills.intimidation, skills.persuasion], skills.insight, { edges: [better(say("Названо истинное имя"))] }), [order()], [apply(devilResistance, whileSpell)]),
                ])] },
    ] });
const boundDevilOrders = buff({ id: "infernal-calling-talisman", name: "Приказ с талисманом", parts: [
        { name: "Приказать", how: free, needs: [myTurn, canSpeak(me), hears(summoned, me)], at: at(summoned), do: [order()] },
    ] });
const devilCall = { near: target, turn: "own", under: "gm", hostile: true, lasts: fifthHour, ends: [on.dropped(summoned)] };
export const infernalCalling = spell({ id: "infernal-calling", name: "Инфернальный зов", level: 5, school: schools.conjuration, cast: long(minutes(1)), components: ["v", "s", "m"], concentration: true, material: { gold: 999 }, source: { book: books.xge, page: 151 } }, [
    { name: "Вызвать дьявола", how: long(minutes(1)), at: point(90, { sees: true, free: true }),
        do: [summon(fromBook({ kinds: [kinds.devil], maxCr: sum(6, above(5, 1)) }), { ...devilCall,
                staysIf: [active(devilResistance, summoned), hpFrom(summoned, 1), not(fullTerm)], extra: minutes(d(3, 6)) }),
            apply(devilOrders, whileSpell, { to: me, ends: [on.dropped(summoned)] })] },
    { name: "По талисману", how: long(minutes(1)), needs: [carries(devilTalisman)], at: point(90, { sees: true, free: true }),
        do: [summon(fromBook({ kinds: [kinds.devil], by: "gm", maxCr: sum(7, above(5, 1)) }), devilCall), apply(boundDevilOrders, whileSpell, { to: me, ends: [on.dropped(summoned)] })] },
]);
const animatedOrders = buff({ id: "animate-objects-orders", name: "Оживлённые предметы", parts: [
        { name: "Общий приказ", how: bonus, at: around(500, chosen, { if: [same(target, summoned)] }), do: [order()] },
    ] });
const fixedObject = anchored(me), leggedObject = hasLegs(me);
const animateObjectOf = (size, hp, ac, total, strength, dexterity, hit) => {
    const objectSpirit = being({ id: "animate-objects-" + size.id, name: size.name, size, type: types.construct, hp, ac, scores: [strength, dexterity, 10, 3, 3, 1],
        mods: [sense("blindsight", 30), sightUpTo(30), gains("walk", 30, leggedObject, not(fixedObject)),
            gains("fly", 30, not(leggedObject), not(fixedObject)), gains("hover", 30, not(leggedObject), not(fixedObject)), speedSet(0, "all", fixedObject)],
        parts: [{ name: "Удар", how: action, at: creature(5, other), check: attack("melee", "weapon", { total }), do: [
                    gmPick({ option: bludgeoning, do: [damage(hit, bludgeoning)] }, { option: piercing, do: [damage(hit, piercing)] }, { option: slashing, do: [damage(hit, slashing)] }),
                ] }] });
    return when([sizeUpTo(target, size), sizeFrom(target, size)], [summon(objectSpirit, { turn: "own", under: "me", idle: "defend", fromTarget: true, lasts: fifthMinute, ends: [on.dropped(summoned)] })]);
};
export const animateObjects = spell({ id: "animate-objects", name: "Оживление вещей", level: 5, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 249 } }, [{ name: "Оживить", how: action, at: object(120, "any", { mundane: true, count: sum(10, above(5, 2)), sizeCost: { medium: 2, large: 4, huge: 8 },
            if: [not(worn(target)), sizeUpTo(target, sizes.huge)] }), do: [
            animateObjectOf(sizes.tiny, 20, 18, 8, 4, 18, sum(d(1, 4), 4)), animateObjectOf(sizes.small, 25, 16, 6, 6, 14, sum(d(1, 8), 2)),
            animateObjectOf(sizes.medium, 40, 13, 5, 10, 12, sum(d(2, 6), 1)), animateObjectOf(sizes.large, 50, 10, 6, 14, 10, sum(d(2, 10), 2)),
            animateObjectOf(sizes.huge, 80, 10, 8, 18, 6, sum(d(2, 12), 4)),
        ], anyway: [apply(animatedOrders, whileSpell, { to: me })] }]);
const danceOrders = buff({ id: "danse-macabre-orders", name: "Пляска смерти", parts: [
        { name: "Общий приказ", how: bonus, at: around(60, chosen, { if: [same(target, summoned)] }), do: [order()] },
    ] });
const danceRise = { turn: "own", under: "me", idle: "defend", fromTarget: true, lasts: fifthHour, also: [num(stats.attack, castMod), num(stats.damage, castMod)] };
export const danseMacabre = spell({ id: "danse-macabre", name: "Пляска смерти", level: 5, school: schools.necromancy, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 159 } }, [{ name: "Поднять", how: action, at: object(60, "corpse", { sees: true, count: sum(5, above(5, 2)), if: [sizeFrom(target, sizes.small), sizeUpTo(target, sizes.medium)] }),
        do: [pickOne({ option: bestiary.zombie, do: [summon(bestiary.zombie, danceRise)] }, { option: bestiary.skeleton, do: [summon(bestiary.skeleton, danceRise)] })],
        anyway: [apply(danceOrders, whileSpell, { to: me })] }]);
const avengingSpirit = option("celestial-avenger", "Мститель"), defendingSpirit = option("celestial-defender", "Защитник");
const heavenlyRole = choice("celestial-role", "Небожитель", [avengingSpirit, defendingSpirit]);
const heavenlySpirit = being({ id: "celestial-spirit", name: "Дух небожителя", type: types.celestial, size: sizes.large, ac: sum(11, slot), hp: sum(40, above(5, 10)),
    speed: { walk: 30, fly: 40 }, scores: [16, 14, 16, 10, 14, 16], mods: [resist([radiant]), immuneTo([conditions.frightened, conditions.charmed]),
        sense("darkvision", 60), num(stats.ac, 2, picked(heavenlyRole, defendingSpirit))], parts: [
        { name: "Приказ", how: free, by: master, needs: [turnOf(master), canSpeak(master), hears(me, master)], do: [order()] },
        passive("Мультиатака", [attacks(half(slot))]),
        { name: "Сияющий лук", how: free, cost: [oneAttack], needs: [picked(heavenlyRole, avengingSpirit)], at: creature(150, other, { long: 600 }),
            check: attack("ranged", "weapon", { castingBy: master }), do: [damage(sum(d(2, 6), 2, slot), radiant)] },
        { name: "Сияющая булава", how: free, cost: [oneAttack], needs: [picked(heavenlyRole, defendingSpirit)], at: creature(5, other),
            check: attack("melee", "weapon", { castingBy: master }), do: [damage(sum(d(1, 10), 3, slot), radiant),
                each(eitherAt(at(me), creature(10, other, { of: target, sees: true })), tempHp(d(1, 10)))] },
        { name: "Целебное касание", how: action, cost: [uses(1, "day")], at: creature("touch", other), do: [heal(sum(d(2, 8), slot))] },
        { name: "Исчезнуть", how: auto, on: on.dropped(me), do: [kill("destroyed", me)] },
    ] });
export const summonCelestial = spell({ id: "summon-celestial", name: "Призыв духа небожителя", level: 5, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 500 }, source: { book: books.tce, page: 111 } }, [{ name: "Призвать", how: action, choose: [heavenlyRole], at: point(90, { free: true, sees: true }),
        do: [summon(heavenlySpirit, { near: target, turn: "afterMe", under: "me", idle: "dodge", lasts: fifthHour })] }]);
const elementalRebel = debuff({ id: "conjure-elemental-rebel", name: "Враждебный элементаль", mods: [control("gm")] });
const elementalServant = buff({ id: "conjure-elemental-control", name: "Слуга-элементаль", parts: [
        { name: "Приказ", how: free, at: at(summoned), needs: [myTurn, canSpeak(me), hears(summoned, me)], do: [order()] },
        { name: "Утрата контроля", how: auto, on: on.ending(bearer, not(fullTerm)), needs: [hpFrom(summoned, 1)], at: at(summoned), do: [apply(elementalRebel, forever)] },
    ] });
const servantElement = choice("conjure-elemental", "Стихия", [option("servant-air", "Воздух"), option("servant-earth", "Земля"), fire, option("servant-water", "Вода")]);
export const conjureElemental = spell({ id: "conjure-elemental", name: "Призыв элементаля", level: 5, school: schools.conjuration, cast: long(minutes(1)), components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 266 } }, [{ name: "Призвать", how: long(minutes(1)), choose: [servantElement], at: area(cube(10), 90, anyone),
        anyway: [summon(fromBook({ types: [types.elemental], by: "gm", maxCr: slot }), { near: target, range: 10, turn: "own", under: "me", idle: "defend", lasts: fifthHour,
                ends: [on.dropped(summoned)], staysIf: [not(fullTerm), hpFrom(summoned, 1)] }), apply(elementalServant, whileSpell, { to: me })] }]);
const magicQuiver = item("quiver", "Колчан");
const fastQuiver = buff({ id: "swift-quiver", name: "Быстрый колчан", needs: [carries(magicQuiver)], mods: [ignore("ammo", armHas(props.ammunition))], parts: [
        { name: "Два выстрела", how: bonus, do: [again(acts.rangedStrike, { count: 2, arm: [props.ammunition], })] },
    ] });
export const swiftQuiver = spell({ id: "swift-quiver", name: "Быстрый колчан", level: 5, school: schools.transmutation, cast: bonus, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 213 } }, [{ name: "Зачаровать колчан", how: bonus, needs: [carries(magicQuiver)], at: object("touch", magicQuiver), do: [apply(fastQuiver, fifthMinute, { to: me })] }]);
// ── Болезнь, память и чары ──
export const greaterRestoration = spell({ id: "greater-restoration", name: "Высшее восстановление", level: 5, school: schools.abjuration, cast: action, components: ["v", "s", "m"], material: { gold: 100, used: true }, source: { book: books.phb, page: 218 } }, [{ name: "Восстановить", how: action, at: creature("touch", anyone), do: [pickOne({ option: exhaustion, do: [end("exhaustion", { count: 1 })] }, { option: option("restore-state", "Очарование или окаменение"), do: [end([conditions.charmed, conditions.petrified], { count: 1 })] }, { option: option("restore-curse", "Проклятье"), do: [end("curse", { count: 1 })] }, { option: option("restore-item", "Проклятый предмет"), do: [itemStep("unattune")] }, { option: option("restore-score", "Характеристика"), do: [end("scoreLoss", { count: 1 })] }, { option: option("restore-hp", "Максимум хитов"), do: [end("maxHpLoss", { count: 1 })] })] }]);
// PHB errata, Contagion. До третьего провала действует отравление. Отсчёт семи дней идёт от попадания.
const diseasePenalty = (ability) => [dis(stats.check(ability)), dis(stats.save(ability))];
const diseaseChoice = choice("contagion", "Болезнь", [
    debuff({ id: "blinding-sickness", name: "Слепая хворь", nature: "disease", mods: diseasePenalty(wis), with: [conditions.blinded] }),
    debuff({ id: "filth-fever", name: "Грязная лихорадка", nature: "disease", mods: [...diseasePenalty(str), dis(stats.attack, usesAbility(str))] }),
    debuff({ id: "flesh-rot", name: "Гниение плоти", nature: "disease", mods: [dis(stats.check(cha)), weakTo("all")] }),
    debuff({ id: "mindfire", name: "Огонь разума", nature: "disease", mods: [...diseasePenalty(int), ...confusedTurn.mods], parts: [confusedTurn.parts[0]] }),
    debuff({ id: "seizure", name: "Судороги", nature: "disease", mods: [...diseasePenalty(dex), dis(stats.attack, usesAbility(dex))] }),
    debuff({ id: "slimy-doom", name: "Слизистая погибель", nature: "disease", mods: diseasePenalty(con), parts: [
            { name: "Ошеломление", how: auto, on: on.hurt(bearer), do: [apply(conditions.stunned, untilNextEnd(bearer))] },
        ] }),
]);
const infectionFailed = debuff({ id: "contagion-failed", name: "Провалы", stacks: 3 });
const infectionPassed = buff({ id: "contagion-passed", name: "Успехи", stacks: 3 });
const infection = debuff({ id: "contagion-infected", name: "Заражение", with: [conditions.poisoned], needs: [active(conditions.poisoned, bearer)], parts: [
        { name: "Бороться с болезнью", how: auto, on: on.turnEnd(bearer), at: at(bearer), check: save(con, spellDc, { against: [conditions.poisoned] }),
            do: [when([stacksFrom(2, infectionFailed)], [apply(diseaseChoice, concentration(whileSpell)), endThis], [apply(infectionFailed, whileSpell, { stacks: 1 })])],
            orElse: [when([stacksFrom(2, infectionPassed)], [endThis], [apply(infectionPassed, whileSpell, { stacks: 1 })])] },
        { name: "Остановить счёт", how: auto, on: on.ending(bearer), do: [end([infectionFailed, infectionPassed], { to: bearer })] },
    ] });
export const contagion = spell({ id: "contagion", name: "Заражение", level: 5, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 226 } }, [{ name: "Заразить", how: action, choose: [diseaseChoice], at: creature("touch", anyone), check: attack("melee", "spell"), do: [apply(infection, days(7))] }]);
const alteredMemory = debuff({ id: "modify-memory-altered", name: "Изменённая память", nature: "curse" });
const memoryDescribed = buff({ id: "modify-memory-described", name: "Воспоминание описано" });
const memoryTrance = debuff({ id: "modify-memory", name: "Внушение воспоминания", with: [conditions.charmed], also: [conditions.incapacitated],
    needs: [active(conditions.charmed, bearer)], mods: [ban(["see"]), ban(["hear"], undefined, not(same(actor, source)))], parts: [
        { name: "Описать событие", how: free, by: source, at: at(bearer), needs: [canSpeak(source), hears(bearer, source), understands(bearer),
                say("Рассказ закончен")],
            do: [apply(memoryDescribed, whileSpell)] },
        { name: "Прервать", how: auto, on: [on.hurt(bearer), on.targeted(anyone, bearer, spellIs({}))], do: [end([memoryDescribed], { to: bearer }), endThis] },
        { name: "Закрепить воспоминание", how: auto, on: on.ending(bearer), needs: [active(memoryDescribed, bearer)], at: at(bearer),
            do: [apply(alteredMemory, forever), tell("Изменено до 10 минут из последних суток; ячейка VI круга достаёт на 7 дней. Что из этого выйдет, определяет мастер")] },
    ] });
export const modifyMemory = spell({ id: "modify-memory", name: "Изменение памяти", level: 5, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 230 } }, [{ name: "Внушить воспоминание", how: action, at: creature(30, other, { sees: true }), check: save(wis, spellDc, { against: [conditions.charmed], edges: [better(isSide(target, foe))] }),
        do: [apply(memoryTrance, fifthMinute)] }]);
const maskedPerson = buff({ id: "seeming", name: "Иллюзорная внешность", parts: [
        { name: "Осмотреть", how: action, by: helper, needs: [sees(helper, bearer)], check: test(skills.investigation, spellDc), do: [learn("Маскировка")] },
        { name: "Коснуться", how: auto, on: on.touched(other, bearer), at: at(actor), do: [learn("Маскировка")] },
    ] });
const maskedGroup = buff({ id: "seeming-group", name: "Маскировка группы", parts: [
        { name: "Развеять", how: action, do: [each(around(Infinity, anyone, { if: [mine(maskedPerson)] }), end([maskedPerson], { source: me })), endThis] },
    ] });
export const seeming = spell({ id: "seeming", name: "Притворство", level: 5, school: schools.illusion, cast: action, components: ["v", "s"], source: { book: books.phb, page: 267 } }, [{ name: "Замаскировать", how: action, at: around(30, chosen, { sees: true }), check: save(cha, spellDc, { mayAccept: true }),
        do: [apply(maskedPerson, hours(8))], anyway: [apply(maskedGroup, hours(8), { to: me })] }]);
const empoweredSkill = choice("skill-empowerment", "Навык", Object.values(skills));
const expertTraining = buff({ id: "skill-empowerment", name: "Усиление навыка", mods: [expert(stats.check(empoweredSkill))] });
export const skillEmpowerment = spell({ id: "skill-empowerment", name: "Усиление навыка", level: 5, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 168 } }, [{ name: "Усилить", how: action, choose: [empoweredSkill], at: creature("touch", anyone, { if: [willing(target),
                skillTraining(target, empoweredSkill, "proficient"), not(skillTraining(target, empoweredSkill, "expert"))] }), do: [apply(expertTraining, fifthHour)] }]);
const misleadSelf = buff({ id: "mislead-invisible", name: "Невидимость", with: [conditions.invisible], ends: [on.attack(bearer, anyone), on.cast(bearer)] });
const misleadDouble = being({ id: "mislead-double", name: "Иллюзорный двойник", bodiless: true, mods: [immuneDamage("all")] });
const doubleEyes = buff({ id: "mislead-senses", name: "Чувства двойника", mods: [through(summoned), ban(["senses"])] });
const misleadControl = buff({ id: "mislead", name: "Управление двойником", parts: [
        { name: "Вести двойника", how: action, do: [move("walk", times(of("speed", me), 2), { to: summoned }), order()] },
        { name: "Чувства двойника", how: bonus, needs: [not(active(doubleEyes))], do: [apply(doubleEyes, whileSpell)] },
        { name: "Свои чувства", how: bonus, needs: [active(doubleEyes)], do: [end([doubleEyes])] },
    ] });
export const mislead = spell({ id: "mislead", name: "Фальшивый двойник", level: 5, school: schools.illusion, cast: action, components: ["s"], concentration: true, source: { book: books.phb, page: 286 } }, [{ name: "Создать двойника", how: action, do: [summon(misleadDouble, { near: me, range: 0, turn: "none", under: "me", lasts: fifthHour }),
            apply(misleadSelf, whileSpell), apply(misleadControl, whileSpell)] }]);
// ── Удары и изгнание ──
const smiteBeyond = buff({ id: "banishing-smite", name: "Изгоняющая кара", parts: [
        { name: "Изгнать", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon), not(isObject(victim)), firstTime("effect")), at: at(victim),
            do: [bendDamage({ add: d(5, 10), type: force }), later(on.struck(bearer, target), when([hpUpTo(target, 50)], [when([onPlane(target, "native")], [apply(banishedHere, whileSpell)], [move("plane", "any", { where: [onPlane(target, "native")] })])]))] },
    ] });
export const banishingSmite = spell({ id: "banishing-smite", name: "Изгоняющая кара", level: 5, school: schools.abjuration, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 229 } }, [{ name: "Подготовить", how: bonus, do: [apply(smiteBeyond, fifthMinute)] }]);
const alienVisitors = [types.celestial, types.elemental, types.fey, types.fiend, types.undead];
const returnHome = when([isType(target, types.undead)], [when([not(onPlane(target, "shadowfell"))], [move("plane", "any", { where: [onPlane(target, "shadowfell")] })])], [
    when([not(onPlane(target, "native"))], [when([isType(target, types.fey)], [move("plane", "any", { where: [onPlane(target, "feywild")] })], [move("plane", "any", { where: [onPlane(target, "native")] })])]),
]);
const visitorWard = buff({ id: "dispel-evil-and-good", name: "Защита от пришельцев", mods: [dis(stats.incoming, isType(actor, ...alienVisitors))], parts: [
        { name: "Разрушение чар", how: action, at: creature("touch", anyone), do: [end([conditions.charmed, conditions.frightened], { if: [isType(cause, ...alienVisitors)] }),
                end("possession", { if: [isType(cause, ...alienVisitors)] }), endThis] },
        { name: "Изгнание", how: action, at: creature("touch", other, { if: [isType(target, ...alienVisitors)] }), check: attack("melee", "spell"),
            do: [attempt(save(cha, spellDc), [returnHome])], anyway: [endThis] },
    ] });
export const dispelEvilAndGood = spell({ id: "dispel-evil-and-good", name: "Рассеивание добра и зла", level: 5, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 273 } }, [{ name: "Защититься", how: action, do: [apply(visitorWard, fifthMinute)] }]);
const holyFlash = debuff({ id: "holy-weapon-blind", name: "Ослеплён вспышкой", with: [conditions.blinded],
    parts: [saveEnds(save(con, spellDc, { against: [conditions.blinded] }), on.turnEnd(bearer))] });
const consecratedWeapon = buff({ id: "holy-weapon", name: "Святое оружие", mods: [weapon("any", { magical: true }, withThis), light(30, 30)], parts: [
        { name: "Сияющий удар", how: auto, on: on.damage(anyone, anyone, withThis), do: [bendDamage({ add: d(2, 8), type: radiant })] },
        { name: "Вспышка", how: bonus, by: source, at: around(30, chosen, { of: bearer, sees: true }), check: save(con, spellDc, { half: true, against: [conditions.blinded] }),
            do: [damage(d(4, 8), radiant), apply(holyFlash, minutes(1))], anyway: [endThis] },
    ] });
export const holyWeapon = spell({ id: "holy-weapon", name: "Священное оружие", level: 5, school: schools.evocation, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 164 } }, [{ name: "Освятить", how: bonus, at: object("touch", "weapon", { equipment: true }), do: [apply(consecratedWeapon, fifthHour)] }]);
const turnToAsh = when([dead(target)], [kill("destroyed")]);
const immolated = debuff({ id: "immolation", name: "Воспламенение", mods: [light(30, 30)], parts: [
        saveEnds(save(dex, spellDc), on.turnEnd(bearer), [damage(d(4, 6), fire), turnToAsh]),
    ] });
export const immolation = spell({ id: "immolation", name: "Испепеление", level: 5, school: schools.evocation, cast: action, components: ["v"], concentration: true, source: { book: books.xge, page: 152 } }, [{ name: "Воспламенить", how: action, at: creature(90, anyone, { sees: true }), check: save(dex, spellDc, { half: true }),
        do: [damage(d(8, 6), fire), apply(immolated, fifthMinute)], anyway: [turnToAsh] }]);
const drainHealth = heal(half(of("dealt")), { to: source });
const drainAgain = damage(sum(d(4, 8), above(5, d(1, 8))), necrotic);
const darkTendril = debuff({ id: "enervation", name: "Истощение", needs: [within(60, bearer, source), not(covered(bearer, source, "total"))], parts: [
        { name: "Вытянуть жизнь", how: action, by: source, needs: [turnOf(source)], at: at(bearer), do: [drainAgain, drainHealth] },
        { name: "Прервать", how: auto, on: on.acted(source, action), needs: [not(from("this")), not(castBefore({ same: true }))], do: [endThis] },
    ] });
export const enervation = spell({ id: "enervation", name: "Обессиливание", level: 5, school: schools.necromancy, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 156 } }, [{ name: "Истощить", how: action, at: creature(60, anyone, { sees: true }), check: save(dex, spellDc),
        do: [drainAgain, apply(darkTendril, fifthMinute)], orElse: [damage(sum(d(2, 8), above(5, d(1, 8))), necrotic)], anyway: [heal(half(of("dealt")), { to: me })] }]);
// ── Ветер, вода и растения ──
const windCube = cube(100);
const crossWind = { name: "Боковой ветер", how: auto, on: on.attack(anyone, anyone, blowIs(blows.weapon, blows.ranged), any(crosses("this"), inside("this"))),
    do: [bendRoll({ mode: "disadvantage" })] };
const weakWind = zone({ id: "control-winds-weak", name: "Слабый ветер", shape: windCube, current: "chosen" });
const mediumWind = zone({ id: "control-winds-medium", name: "Умеренный ветер", shape: windCube, wind: 10, current: "chosen", parts: [crossWind] });
const strongWind = zone({ id: "control-winds-strong", name: "Сильный ветер", shape: windCube, wind: 20, current: "chosen", parts: [crossWind],
    mods: [costly(2, againstWind(bearer))] });
const downwardWind = zone({ id: "control-winds-down", name: "Нисходящий поток", shape: windCube, wind: 20, parts: [crossWind,
        { name: "Сбить с ног", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this"), airborne(victim)], at: at(victim),
            check: save(str, spellDc, { against: [conditions.prone] }), do: [apply(conditions.prone)] },
    ] });
const upwardWind = zone({ id: "control-winds-up", name: "Восходящий поток", shape: windCube, mods: [jumpOnly("high", "add", 10)], parts: [
        { name: "Смягчить падение", how: auto, on: on.damage(anyone, anyone, falling(victim), inside("this"), damageIs(bludgeoning)), do: [bendDamage({ half: true })] },
    ] });
const windEffects = [weakWind, mediumWind, strongWind, downwardWind, upwardWind];
const windModes = windEffects.map(which => ({ option: option(which.id, which.name), do: [end(windEffects), place(which, { lasts: whileSpell })] }));
const windsDomain = zone({ id: "control-winds", name: "Власть над ветрами", shape: windCube, parts: [
        { name: "Изменить ветер", how: action, by: source, do: [pickOne(...windModes, { option: option("control-winds-pause", "Унять ветер"), do: [end(windEffects)] })] },
    ] });
export const controlWinds = spell({ id: "control-winds", name: "Власть над ветрами", level: 5, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 147 } }, [{ name: "Поднять ветер", how: action, at: point(300, { sees: true }), do: [place(windsDomain, { lasts: fifthHour }), pickOne(...windModes)] }]);
const wateryMaelstrom = zone({ id: "maelstrom", name: "Вихрь", shape: cylinder(30, 5), ground: "water", mods: [difficult()], parts: [
        { name: "Затянуть", how: auto, on: on.turnStart(anyone, inside("this")), at: at(victim), check: save(str, spellDc),
            do: [damage(d(6, 6), bludgeoning), move("pull", 10, { of: "this" })] },
    ] });
export const maelstrom = spell({ id: "maelstrom", name: "Водоворот", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 147 } }, [{ name: "Создать вихрь", how: action, at: point(120, { sees: true, if: [any(ground("ground", target), ground("water", target))] }),
        do: [place(wateryMaelstrom, { lasts: fifthMinute })] }]);
const graspedByRoots = debuff({ id: "wrath-of-nature-roots", name: "Опутан корнями", with: [conditions.restrained], parts: [breakFree(action, test(skills.athletics, spellDc))] });
const furiousWoods = zone({ id: "wrath-of-nature", name: "Гнев природы", shape: cube(60), mods: [difficult(isSide(bearer, foe), ground("plants", bearer))], parts: [
        { name: "Деревья", how: auto, on: on.turnStart(source), at: around(Infinity, foe, { of: source, if: [nearGround(target, "tree", 10, "this")] }),
            check: save(dex, spellDc), do: [damage(d(4, 6), slashing)] },
        { name: "Корни и лозы", how: free, by: source, cost: [oncePerTurn], on: on.turnEnd(source), at: creature("any", anyone, { if: [inside("this", target), ground("ground", target)] }),
            check: save(str, spellDc, { against: [conditions.restrained] }), do: [apply(graspedByRoots, whileSpell)] },
        { name: "Камни", how: bonus, by: source, at: creature("any", anyone, { if: [inside("this", target)] }), check: attack("ranged", "spell"),
            do: [damage(d(3, 8), bludgeoning, { magic: false }), attempt(save(str, spellDc, { against: [conditions.prone] }), [apply(conditions.prone)])] },
    ] });
export const wrathOfNature = spell({ id: "wrath-of-nature", name: "Гнев природы", level: 5, school: schools.evocation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 148 } }, [{ name: "Пробудить природу", how: action, at: point(120), do: [place(furiousWoods, { lasts: fifthMinute })] }]);
// ── Рука и стена ──
const handShield = debuff({ id: "arcane-hand-screen", name: "Заслонён рукой", single: true });
const handCover = buff({ id: "arcane-hand-cover", name: "Укрытие наполовину", mods: [noLess(stats.cover, 2, any(mine(handShield, actor), mine(handShield, cause)))] });
const handGrip = debuff({ id: "arcane-hand-grip", name: "В руке", single: true, needs: [nearZone("this", 5, bearer)], with: [conditions.grappled], parts: [
        { name: "Сжать", how: bonus, by: source, cost: [oncePerTurn], at: at(bearer), do: [damage(sum(d(2, 6), above(5, d(2, 6)), castMod), bludgeoning)] },
        { name: "Вырваться", how: action, at: at(source), check: contest([skills.athletics, skills.acrobatics], 8), do: [endThis] },
    ] });
const handAdvantage = [better(sizeUpTo(target, sizes.medium))];
const handActs = pickOne({ option: option("arcane-hand-fist", "Сжатый кулак"), do: [attempt(attack("melee", "spell"), [damage(sum(d(4, 8), above(5, d(2, 8))), force)], [], { at: eitherAt(creature(5, anyone, { of: "this" }), object(5, "any", { of: "this" })) })] }, { option: option("arcane-hand-push", "Силовая рука"), do: [attempt(contest(8, skills.athletics, { edges: handAdvantage }), [move("push", sum(5, times(5, castMod)), { of: "this", direction: "chosen" }), shift("this", sum(5, times(5, castMod)), { beside: target })], [], { at: creature(5, anyone, { of: "this" }) })] }, { option: option("arcane-hand-grab", "Хватающая рука"), do: [attempt(contest(8, [skills.athletics, skills.acrobatics], { edges: handAdvantage }), [apply(handGrip, whileSpell)], [], { at: creature(5, anyone, { of: "this", if: [sizeUpTo(target, sizes.huge)] }) })] }, { option: option("arcane-hand-block", "Заслоняющая рука"), do: [each(creature("any", other), apply(handShield, whileSpell), shift("this", Infinity, { between: [source, target] }))] });
const arcaneCommands = [each(around(Infinity, anyone, { if: [any(mine(handShield), mine(handGrip))] }), end([handShield, handGrip], { source: me })), shift("this", 60), handActs];
const magicHand = zone({ id: "arcane-hand", name: "Рука Бигби", shape: square(10), body: { ac: 20, hp: of("maxHp", me), size: sizes.large, str: 26, dex: 10 },
    blocks: ["move"], lets: [any(not(mine(handShield)), scoreFrom(target, str, 27))], mods: [difficult(mine(handShield, bearer), scoreFrom(bearer, str, 27))], parts: [
        { name: "Управлять рукой", how: bonus, by: source, cost: [oncePerTurn], needs: [not(castBefore({ same: true }))], do: arcaneCommands },
        { name: "Переместить заслон", how: auto, on: on.moved(anyone, any(mine(handShield, victim), same(victim, source))), at: creature("any", anyone, { if: [mine(handShield)] }),
            do: [shift("this", Infinity, { between: [source, target] })] },
    ] });
export const arcaneHand = spell({ id: "arcane-hand", name: "Длань Бигби", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 222 } }, [{ name: "Создать руку", how: action, at: point(120, { free: true, sees: true }), do: [place(magicHand, { lasts: fifthMinute }), apply(handCover, whileSpell, { to: me }), ...arcaneCommands] }]);
const stonePanel = (height, inches) => zone({ id: "wall-of-stone-" + inches, name: "Каменная стена",
    shape: wall(100, height, inches / 12), panel: { width: 10 }, permanentAtEnd: true,
    body: { ac: 15, hp: 30 * inches, per: "панель" }, blocks: ["move", "shots", "sight", "magic"] });
const escapeStone = debuff({ id: "wall-of-stone-escape", name: "Окружён стеной", parts: [
        { name: "Выскочить", how: reaction, on: on.applied(bearer), do: [move("outside", "speed"), endThis] },
    ] });
const formStoneWall = (which, name) => ({ name, how: action, at: point(120, { if: [ground("stone", target)] }), do: [
        place(which, { lasts: concentration(minutes(10)) }), each(everyoneIn(which, anyone), move("outside", 0, { direction: "chosen" })),
        each(around(Infinity, anyone, { if: [cornered(target), nearZone(which, 0, target)] }), attempt(save(dex, spellDc), [], [apply(escapeStone, untilActionEnd)])),
    ] });
export const wallOfStone = spell({ id: "wall-of-stone", name: "Каменная стена", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 232 } }, [formStoneWall(stonePanel(10, 6), "Толщина 6 дюймов"), formStoneWall(stonePanel(20, 3), "Толщина 3 дюйма")]);
// ── Области и преграды ──
const fifthTen = concentration(minutes(10));
const divineCircle = zone({ id: "circle-of-power", name: "Круг силы", shape: sphere(30), follows: me, spare: [not(isSide(target, friends))],
    mods: [adv(stats.saves, magicSave), noHalf()] });
export const circleOfPower = spell({ id: "circle-of-power", name: "Круг силы", level: 5, school: schools.abjuration, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 233 } }, [{ name: "Создать круг", how: action, do: [place(divineCircle, { around: me, lasts: fifthTen })] }]);
const swarmBite = { check: save(con, spellDc, { half: true }), do: [damage(sum(d(4, 10), above(5, d(1, 10))), piercing)] };
const bitingSwarm = zone({ id: "insect-plague", name: "Саранча", shape: sphere(20), corners: true, mods: [obscured("light"), difficult()], parts: [
        { name: "Укусы", how: auto, on: [on.entered(anyone), on.turnEnd(anyone)], needs: [inside("this")], at: at(victim), ...swarmBite },
    ] });
export const insectPlague = spell({ id: "insect-plague", name: "Нашествие насекомых", level: 5, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 242 } }, [{ name: "Призвать саранчу", how: action, at: area(bitingSwarm.shape, 300, anyone, { corners: true }), ...swarmBite,
        anyway: [place(bitingSwarm, { lasts: fifthTen })] }]);
const lethalFog = zone({ id: "cloudkill", name: "Облако смерти", shape: sphere(20), corners: true, fog: true, mods: [obscured("heavy")], ends: [on.wind(20)], parts: [
        { name: "Отравить", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this")], at: at(victim),
            check: save(con, spellDc, { half: true, against: [poison] }), do: [damage(sum(d(5, 8), above(5, d(1, 8))), poison)] },
        { name: "Стелиться", how: auto, on: on.turnStart(source), do: [shift("this", 10, { awayFrom: source })] },
    ] });
export const cloudkill = spell({ id: "cloudkill", name: "Облако смерти", level: 5, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 244 } }, [{ name: "Создать туман", how: action, at: point(120), do: [place(lethalFog, { lasts: fifthTen })] }]);
const throughShell = any(same(target, source), isType(target, types.construct, types.undead));
const barrierOfLife = zone({ id: "antilife-shell", name: "Преграда жизни", shape: sphere(10), follows: me, shell: true, blocks: ["move", "reach"],
    lets: { move: [throughShell], reach: [any(throughShell, armHas(props.reach), blowIs(blows.spell), blowIs(blows.ranged))] }, parts: [
        { name: "Пробить барьер", how: auto, on: [on.entered(anyone, undefined, movedBy("force")), on.left(anyone, undefined, movedBy("force"))], needs: [not(isType(victim, types.construct, types.undead)), not(same(victim, source))], do: [endThis] },
    ] });
export const antilifeShell = spell({ id: "antilife-shell", name: "Преграда жизни", level: 5, school: schools.abjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 263 } }, [{ name: "Защититься", how: action, do: [place(barrierOfLife, { around: me, lasts: fifthHour })] }]);
const mudTrap = debuff({ id: "transmute-rock-mired", name: "В трясине", with: [conditions.restrained], parts: [
        { name: "Освободиться", how: action, do: [endThis] },
    ] });
const petrifiedMud = debuff({ id: "transmute-rock-bound", name: "В камне", with: [conditions.restrained],
    body: { ac: 15, hp: 25, immune: [psychic, poison] }, parts: [
        { name: "Разломать камень", how: action, helpers: 5, check: test(str, 20), do: [endThis] },
    ] });
const mudSave = { check: save(str, spellDc, { against: [conditions.restrained] }), do: [apply(mudTrap, whileSpell)] };
const softenedRock = zone({ id: "transmute-rock-mud", name: "Трясина", shape: square(40, 5), ground: "mud", mods: [costly(4)], parts: [
        { name: "Увязнуть", how: auto, on: [on.entered(anyone), on.turnEnd(anyone)], needs: [inside("this"), ground("mud", victim)], at: at(victim), ...mudSave },
    ] });
const hardenedMud = zone({ id: "transmute-rock-stone", name: "Застывший камень", shape: cube(40), ground: "stone" });
export const transmuteRock = spell({ id: "transmute-rock", name: "Преобразование камня", level: 5, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 161 } }, [
    { name: "Камень в грязь", how: action, at: point(120, { sees: true, if: [ground("stone", target), not(magical(target))] }),
        do: [place(softenedRock, { lasts: forever }), each(everyoneIn(softenedRock, anyone, ground("mud", target)), attempt(mudSave.check, mudSave.do))] },
    { name: "Обрушить потолок", how: action, at: point(120, { sees: true, if: [ground("stone", target), ground("ceiling", target), not(magical(target))] }),
        do: [each(area(cube(40), target, anyone), attempt(save(dex, spellDc, { half: true }), [damage(d(4, 8), bludgeoning)]))] },
    { name: "Грязь в камень", how: action, at: point(120, { sees: true, if: [any(ground("mud", target), ground("sand", target)), not(magical(target))] }),
        do: [place(hardenedMud, { lasts: forever }), each(everyoneIn(hardenedMud, anyone, not(airborne(target))), attempt(save(dex, spellDc, { against: [conditions.restrained] }), [apply(petrifiedMud, whileSpell)], [move("outside", 0)]))] },
]);
const dawnGlare = { check: save(con, spellDc, { half: true }), do: [damage(d(4, 10), radiant)] };
const dawnColumn = zone({ id: "dawn", name: "Рассвет", shape: cylinder(30, 40), mods: [sunlight(30, 0)], parts: [
        { name: "Сияние", how: auto, on: on.turnEnd(anyone, inside("this")), at: at(victim), ...dawnGlare },
        { name: "Передвинуть", how: bonus, by: source, needs: [nearZone("this", 60, source)], do: [shift("this", 60)] },
    ] });
export const dawn = spell({ id: "dawn", name: "Рассвет", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 100 }, source: { book: books.xge, page: 163 } }, [{ name: "Создать свет", how: action, at: area(dawnColumn.shape, 60, anyone), ...dawnGlare, anyway: [place(dawnColumn, { lasts: fifthMinute })] }]);
const excludedFromHallow = choice("hallow-forbidden", "Запрет входа", alienVisitors, { count: 5, atLeast: 1 });
const hallowDamage = choice("hallow-damage", "Энергия", [acid, cold, fire, force, lightning, necrotic, poison, psychic, radiant, thunder]);
const hallowCourage = option("hallow-courage", "Храбрость"), hallowDark = option("hallow-dark", "Тьма"), hallowDay = option("hallow-day", "Дневной свет");
const hallowProtection = option("hallow-protection", "Защита от энергии"), hallowWeakness = option("hallow-weakness", "Уязвимость к энергии");
const hallowRest = option("hallow-rest", "Вечный покой"), hallowPlanes = option("hallow-planes", "Межпространственное вмешательство");
const hallowFear = option("hallow-fear", "Страх"), hallowSilence = option("hallow-silence", "Тишина"), hallowSpeech = option("hallow-speech", "Языки");
const hallowAdditional = choice("hallow-additional", "Свойство", [option("hallow-none", "Без свойства"), hallowCourage, hallowDark, hallowDay, hallowProtection,
    hallowWeakness, hallowRest, hallowPlanes, hallowFear, hallowSilence, hallowSpeech, option("hallow-other", "Выбор мастера")]);
const hallowException = buff({ id: "hallow-saved", name: "Защита от святилища", ends: [on.left(bearer, "this")] });
const hallowAffected = debuff({ id: "hallow-subject", name: "Влияние святилища", ends: [on.left(bearer, "this")], mods: [
        immuneTo([conditions.frightened], picked(hallowAdditional, hallowCourage)), resist(hallowDamage, picked(hallowAdditional, hallowProtection)),
        weakTo(hallowDamage, picked(hallowAdditional, hallowWeakness)), ban(["plane", "teleport"], undefined, picked(hallowAdditional, hallowPlanes)),
        has(conditions.frightened, picked(hallowAdditional, hallowFear)), commonLanguage("this", picked(hallowAdditional, hallowSpeech)),
    ] });
const sanctuaryDark = zone({ id: "hallow-dark", name: "Тьма", shape: upTo(sphere(60)), mods: [dark(true)] });
const sanctuaryDay = zone({ id: "hallow-day", name: "Дневной свет", shape: upTo(sphere(60)), mods: [light(60, 0)] });
const sanctuaryAll = option("hallow-all", "Все"), sanctuaryDevout = option("hallow-devout", "Последователи"), sanctuaryKind = option("hallow-kind", "Определённый вид");
const hallowGroup = choice("hallow-group", "Кого затрагивает", [sanctuaryAll, sanctuaryDevout, sanctuaryKind]);
const hallowApplies = any(picked(hallowGroup, sanctuaryAll), both(picked(hallowGroup, sanctuaryDevout), say("Служит избранному лидеру или божеству")), both(picked(hallowGroup, sanctuaryKind), say("Относится к выбранному виду")));
const hallowedSite = zone({ id: "hallow", name: "Святилище", shape: upTo(sphere(60)), noOverlap: true, ground: "hallowed", blocks: ["move", "sound"],
    lets: { move: [not(isTypeOf(target, excludedFromHallow))], sound: [not(picked(hallowAdditional, hallowSilence))] },
    mods: [immuneTo([conditions.frightened, conditions.charmed], isTypeOf(actor, excludedFromHallow)), immuneTo("possession", isTypeOf(actor, excludedFromHallow)),
        ban(["animate"], undefined, buried(bearer), picked(hallowAdditional, hallowRest)), { ...silence, if: [picked(hallowAdditional, hallowSilence)] }],
    parts: [
        { name: "Очистить", how: auto, on: on.entered(anyone), at: at(victim), do: [end([conditions.charmed, conditions.frightened], { if: [isTypeOf(cause, excludedFromHallow)] }),
                end("possession", { if: [isTypeOf(cause, excludedFromHallow)] })] },
        { name: "Влияние святилища", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this"), not(active(hallowException, victim)),
                picked(hallowAdditional, hallowCourage, hallowProtection, hallowWeakness, hallowPlanes, hallowFear, hallowSpeech), hallowApplies],
            at: at(victim), do: [pickBy(victim, { option: option("hallow-resist", "Сопротивляться"), do: [attempt(save(cha, spellDc), [apply(hallowAffected, whileSpell)], [end([hallowAffected]), apply(hallowException, whileSpell)])] }, { option: option("hallow-accept", "Принять"), do: [apply(hallowAffected, whileSpell)] })] },
    ] });
export const hallow = spell({ id: "hallow", name: "Святилище", level: 5, school: schools.evocation, cast: long(hours(24)), components: ["v", "s", "m"], material: { gold: 1000, used: true }, source: { book: books.phb, page: 275 } }, [{ name: "Освятить", how: long(hours(24)), choose: [excludedFromHallow, hallowAdditional, hallowGroup, hallowDamage], at: point("touch"),
        do: [place(hallowedSite, { lasts: forever }), when([picked(hallowAdditional, hallowDark)], [place(sanctuaryDark, { lasts: whileSpell })]),
            when([picked(hallowAdditional, hallowDay)], [place(sanctuaryDay, { lasts: whileSpell })])] }]);
const forceWall = (name, which) => ({ name, how: action, at: point(120),
    do: [place(which, { lasts: fifthTen }), each(everyoneIn(which, anyone), move("outside", 0, { direction: "chosen" }))] });
const forceSurface = { madeOfForce: true, invisible: true, noDispel: true, blocks: ["move", "shots", "magic", "ethereal"] };
export const wallOfForce = spell({ id: "wall-of-force", name: "Силовая стена", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 276 } }, [
    forceWall("Купол", zone({ id: "wall-of-force-dome", name: "Купол", shape: sphere(10), shell: true, ...forceSurface })),
    forceWall("Сфера", zone({ id: "wall-of-force-sphere", name: "Сфера", shape: sphere(10), shell: true, ...forceSurface })),
    forceWall("Стена", zone({ id: "wall-of-force-panels", name: "Силовая стена", shape: wall(100, 10, 1 / 48), ...forceSurface,
        panel: { width: 10 } })),
]);
const wallPassage = zone({ id: "passwall", name: "Проход", passage: true, shape: line(20, 5), parts: [
        { name: "Вытолкнуть", how: auto, on: on.ending(anyone), at: area(sphere(Infinity), "self", anyone, { objects: true, if: [inside("this", target)] }), do: [move("outside", 0)] },
    ] });
export const passwall = spell({ id: "passwall", name: "Создание прохода", level: 5, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 278 } }, [{ name: "Создать проход", how: action, at: point(30, { sees: true, if: [any(ground("stone", target), ground("wood", target), ground("plaster", target))] }),
        do: [place(wallPassage, { lasts: hours(1) })] }]);
const brightWallHit = damage(sum(d(4, 8), above(5, d(1, 8))), radiant);
const brightWall = zone({ id: "wall-of-light", name: "Стена света", shape: wall(60, 10, 5), blocks: ["sight"], mods: [light(120, 120)], parts: [
        { name: "Сияние", how: auto, on: on.turnEnd(anyone, inside("this")), at: at(victim), do: [brightWallHit] },
        { name: "Луч", how: action, by: source, at: creature("any", anyone, { if: [nearZone("this", 60, target)] }), check: attack("ranged", "spell"),
            do: [brightWallHit], anyway: [clear("this", 10, { fromEnd: true })] },
    ] });
export const wallOfLight = spell({ id: "wall-of-light", name: "Стена света", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 166 } }, [{ name: "Создать стену", how: action, at: area(brightWall.shape, 120, anyone), check: save(con, spellDc, { half: true, against: [conditions.blinded] }),
        do: [brightWallHit, apply(holyFlash, minutes(1))], anyway: [place(brightWall, { lasts: fifthTen })] }]);
// ── Перемещение и телекинез ──
const farHop = { how: bonus, at: point(60, { sees: true, free: true }), do: [move("teleport", 60, { to: me })] };
const farJourneys = buff({ id: "far-step", name: "Дальний шаг", parts: [{ name: "Шагнуть", ...farHop }] });
export const farStep = spell({ id: "far-step", name: "Далёкий шаг", level: 5, school: schools.conjuration, cast: bonus, components: ["v"], concentration: true, source: { book: books.xge, page: 149 } }, [{ name: "Шагнуть", ...farHop, anyway: [apply(farJourneys, fifthMinute, { to: me })] }]);
const livingTree = [isTree(target), not(dead(target)), sizeVs(me, 0, target)];
const treeTravel = buff({ id: "tree-stride", name: "Древесный путь", parts: [
        { name: "Войти", how: free, cost: [feet(5), uses(1, "round")], at: object("touch", "any", { if: livingTree }), do: [
                each(object(500, "any", { of: origin, count: Infinity, if: [...livingTree, sameSpecies(target, origin)] }), learn("Дерево")),
                when([remainingMovement(me, 5)], [pickOne({ option: option("tree-stride-pass", "Перейти"), do: [each(object(500, "any", { of: origin, if: [...livingTree, sameSpecies(target, origin)] }), move("teleport", 500, { to: me, near: target }), move("outside", 5, { to: me, spendsMovement: true }))] }, { option: option("tree-stride-exit", "Выйти"), do: [move("outside", 5, { to: me, spendsMovement: true })] })], [move("outside", 5, { to: me })]),
            ] },
    ] });
export const treeStride = spell({ id: "tree-stride", name: "Древесный путь", level: 5, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 223 } }, [{ name: "Открыть путь", how: action, do: [apply(treeTravel, fifthMinute)] }]);
const mentalGrip = debuff({ id: "telekinesis-held", name: "Телекинетическая хватка", with: [conditions.restrained], single: true, mods: [ignore("fall")] });
const tkSlide = move("slide", 30, { where: [within(60, target, me)] });
const dropGrip = each(around(Infinity, anyone, { if: [mine(mentalGrip), not(same(target, origin))] }), end([mentalGrip], { source: me }));
const tkAction = pickOne({ option: option("telekinesis-creature", "Существо"), do: [each(creature(60, anyone, { sees: true, if: [sizeUpTo(target, sizes.huge)] }), dropGrip, attempt(contest("casting", str), [tkSlide, apply(mentalGrip, sooner(whileSpell, untilNextEnd(me)))]))] }, { option: option("telekinesis-object", "Предмет"), do: [each(object(60, "any", { sees: true, maxWeight: 1000 }), dropGrip, when([worn(target)], [attempt(contest("casting", str), [itemStep("drop", "this", { to: holder }), move("slide", 30, { to: origin, where: [within(60, origin, me)] })], [], { at: at(holder) })], [tkSlide]))] }, { option: option("telekinesis-handle", "Воспользоваться"), do: [each(object(60, "any", { sees: true, maxWeight: 1000, if: [not(worn(target))] }), dropGrip, itemStep("use", "this"))] });
const psychicReach = buff({ id: "telekinesis", name: "Телекинез", parts: [
        { name: "Переместить", how: action, cost: [uses(1, "round")], do: [tkAction] },
    ] });
export const telekinesis = spell({ id: "telekinesis", name: "Телекинез", level: 5, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 281 } }, [{ name: "Поднять", how: action, do: [apply(psychicReach, fifthTen), tkAction] }]);
// ── Урон и исцеление ──
const frozenStatue = debuff({ id: "cone-of-cold-frozen", name: "Ледяная статуя" });
export const coneOfCold = spell({ id: "cone-of-cold", name: "Конус холода", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 233 } }, [{ name: "Заморозить", how: action, at: area(cone(60), "self", other), check: save(con, spellDc, { half: true }),
        do: [damage(sum(d(8, 8), above(5, d(1, 8))), cold)], anyway: [when([dead(target)], [apply(frozenStatue, forever)])] }]);
export const massCureWounds = spell({ id: "mass-cure-wounds", name: "Множественное лечение ран", level: 5, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 240 } }, [{ name: "Исцелить", how: action, at: area(sphere(30), 60, chosen, { count: 6, if: [not(isType(target, types.undead, types.construct))] }),
        do: [heal(sum(d(3, 8), castMod, above(5, d(1, 8))))] }]);
const divineFire = choice("flame-strike", "Усилить", [fire, radiant]);
export const flameStrike = spell({ id: "flame-strike", name: "Небесный огонь", level: 5, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 242 } }, [{ name: "Низвергнуть пламя", how: action, choose: [divineFire], at: area(cylinder(10, 40), 60, anyone), check: save(dex, spellDc, { half: true }),
        do: [damage(d(4, 6), fire), damage(d(4, 6), radiant), damage(above(5, d(1, 6)), divineFire)] }]);
export const negativeEnergyFlood = spell({ id: "negative-energy-flood", name: "Поток негативной энергии", level: 5, school: schools.necromancy, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 160 } }, [
    { name: "Убить", how: action, at: creature(60, anyone, { sees: true, if: [not(isType(target, types.undead))] }), check: save(con, spellDc, { half: true }),
        do: [damage(d(5, 12), necrotic)], anyway: [when([dead(target)], [later(on.turnStart(me), summon(bestiary.zombie, { turn: "own", under: "itself", fromTarget: true, idle: "attackNearest", also: [must("attackNearest", sees(summoned, target))] }))])] },
    { name: "Усилить нежить", how: action, at: creature(60, anyone, { sees: true, if: [isType(target, types.undead)] }), do: [tempHp(half(d(5, 12)))] },
]);
export const conjureVolley = spell({ id: "conjure-volley", name: "Призыв залпа", level: 5, school: schools.conjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 265 } }, [{ name: "Залп", how: action, needs: [holding(props.ammunition, props.thrown), mundaneAmmo],
        at: area(cylinder(40, 20), 150, anyone), check: save(dex, spellDc, { half: true }), do: [damage(d(8, 8), "blow")] }]);
const waveEnergy = choice("destructive-wave", "Энергия", [radiant, necrotic]);
export const destructiveWave = spell({ id: "destructive-wave", name: "Разрушительная волна", level: 5, school: schools.evocation, cast: action, components: ["v"], source: { book: books.phb, page: 272 } }, [{ name: "Выпустить волну", how: action, choose: [waveEnergy], at: around(30, chosen), check: save(con, spellDc, { half: true, against: [conditions.prone] }),
        do: [damage(d(5, 6), thunder), damage(d(5, 6), waveEnergy), apply(conditions.prone)] }]);
const mentalNoise = debuff({ id: "synaptic-static", name: "Путаница мыслей", parts: [
        { name: "Помеха мыслей", how: auto, on: [on.attack(bearer, anyone), on.check(bearer), on.save(bearer, saveOf(con), concentrationSave)], do: [bendRoll({ sub: d(1, 6) })] },
        saveEnds(save(int, spellDc), on.turnEnd(bearer)),
    ] });
export const synapticStatic = spell({ id: "synaptic-static", name: "Синоптический разряд", level: 5, school: schools.enchantment, cast: action, components: ["v", "s"], source: { book: books.xge, page: 164 } }, [{ name: "Разряд", how: action, at: area(sphere(20), 120, anyone, { if: [scoreFrom(target, int, 3)] }), check: save(int, spellDc, { half: true }),
        do: [damage(d(8, 6), psychic), apply(mentalNoise, minutes(1))] }]);
const steelMarked = debuff({ id: "steel-wind-strike-target", name: "Цель стального ветра" });
export const steelWindStrike = spell({ id: "steel-wind-strike", name: "Удар стального ветра", level: 5, school: schools.conjuration, cast: action, components: ["v", "s", "m"], material: { gold: 0.1, what: blows.meleeWeapon }, source: { book: books.xge, page: 168 } }, [{ name: "Стальной ветер", how: action, needs: [holding(blows.meleeWeapon)], at: creature(30, anyone, { sees: true, count: 5 }),
        check: attack("melee", "spell"), do: [damage(d(6, 10), force)], anyway: [apply(steelMarked, untilActionEnd),
            pickAfter({ option: option("steel-wind-teleport", "Перенестись"), do: [each(point("sight", { sees: true, free: true, if: [beside(5, target, anyone, { which: [mine(steelMarked)] })] }), move("teleport", "any", { to: me }))] }, { option: option("steel-wind-stay", "Остаться"), do: [] })] }]);
// ── Возвращение к жизни ──
const resurrectionPenalty = debuff({ id: "raise-dead-penalty", name: "После оживления", stacks: 4,
    mods: [num(stats.attack, minus(0, of("stacks"))), num(stats.saves, minus(0, of("stacks"))), num(stats.checks, minus(0, of("stacks")))], parts: [
        { name: "Восстановиться", how: auto, on: on.longRest(bearer), do: [end(["this"], { count: 1 })] },
    ] });
const returnedSoul = [diedWithin(target, days(10)), say("Душа свободна и согласна вернуться")];
export const raiseDead = spell({ id: "raise-dead", name: "Оживление", level: 5, school: schools.necromancy, cast: long(hours(1)), components: ["v", "s", "m"], material: { gold: 500, used: true }, source: { book: books.phb, page: 249 } }, [{ name: "Оживить", how: long(hours(1)), at: creature("touch", anyone, { if: [...returnedSoul, not(isType(target, types.undead)), say("Все жизненно важные органы на месте")] }),
        do: [end("poison"), end("disease", { if: [not(magicEffect)] }), revive(1), apply(resurrectionPenalty, forever, { stacks: 4 })] }]);
// PHB, таблица «Реинкарнация». Хиты нового тела книга не задаёт.
const rebornBody = (to, race, branch, title) => {
    const name = title || race.name, id = "reincarnate-" + (branch || race.id);
    const body = form({ id, name, race, ...(branch ? { subrace: option(branch, name) } : {}) });
    return { to, name, option: option(id, name), do: [transform(body, forever), revive(byGm)] };
};
const rebornForms = [
    rebornBody(4, races.gnome, "forest-gnome", "Лесной гном"), rebornBody(10, races.gnome, "rock-gnome", "Скальный гном"),
    rebornBody(18, races.dwarf, "mountain-dwarf", "Горный дварф"), rebornBody(27, races.dwarf, "hill-dwarf", "Холмовой дварф"),
    rebornBody(31, races.dragonborn), rebornBody(35, races.halfOrc),
    rebornBody(43, races.halfling, "stout", "Коренастый полурослик"), rebornBody(51, races.halfling, "lightfoot-halfling", "Легконогий полурослик"),
    rebornBody(55, races.halfElf), rebornBody(59, races.tiefling), rebornBody(79, races.human),
    rebornBody(88, races.elf, "high-elf", "Высший эльф"), rebornBody(96, races.elf, "wood-elf", "Лесной эльф"), rebornBody(100, races.elf, "drow", "Тёмный эльф"),
];
export const reincarnate = spell({ id: "reincarnate", name: "Реинкарнация", level: 5, school: schools.transmutation, cast: long(hours(1)), components: ["v", "s", "m"], material: { gold: 1000, used: true }, source: { book: books.phb, page: 273 } }, [{ name: "Создать новое тело", how: long(hours(1)), at: creature("touch", anyone, { if: [...returnedSoul, isType(target, types.humanoid)] }),
        do: [gmPick({ option: option("reincarnate-roll", "Бросить к100"), do: [table(d(1, 100), rebornForms)] }, ...rebornForms)] }]);
