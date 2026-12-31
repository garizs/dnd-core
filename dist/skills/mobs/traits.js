// Особенности мобов.
import { able, above, acid, action, active, actor, acts, adv, again, againstRole, airborne, ally, any, anyone, apply, armHas, armMadeOf, around, asLong, at, atLeast, attacked, attempt, aura, auto, ban, bearer, bendDamage, bendRoll, bendSpell, beside, bestiary, blowIs, blows, bonus, books, both, breathFor, breathing, buff, canChangeForm, canSmell, carriedBy, causedBy, ceiling, cha, chance, changedForm, cold, con, conditions, control, creature, critical, d, damage, damageIs, dead, debuff, dex, difficult, dis, each, eitherAt, end, endThis, evade, everyFeet, extraReactions, feet, fire, firstRound, flammable, foe, force, forever, free, from, gain, gains, ghost, grapples, ground, has, hasReaction, heal, hears, helper, hours, hpIs, hpUpTo, ignore, immuneDamage, immuneTo, inWater, int, isObject, isOne, isType, itemStep, jumpOnly, kill, later, light, lightning, lit, located, long, lose, magicDamage, magicEffect, magicSave, magical, master, me, mine, minus, minutes, mobSkill, mobText, move, movedAtLeast, movedAtMost, movedBy, myTurn, noDisadvantage, not, notActed, numberFrom, object, of, on, onPlane, oncePerTurn, only, option, order, other, passive, pickOne, piercing, place, poison, pool, poolIs, poolLeft, props, psychic, radiant, reliesOn, resist, riding, rounds, same, sameGround, samePlane, save, saveAgainst, saveEnds, saveOf, say, schools, sees, sense, sizeFrom, sizes, skills, slashing, slotFrom, source, speed, speedSet, speedTimes, spellIs, spend, sphere, stats, stop, str, succeeded, sum, suppressed, surprised, table, target, tell, test, times, totalFrom, transform, types, under, underwater, unseen, untilNextEnd, untilNextStart, untilTurnEnd, uses, victim, wasSurprised, weapon, when, willing, wis, withAdvantage, within, worn, worse, zone } from "../kit/index.js";
import { dispelMagic } from "../spells/level3.js";
import { bite, changeShape, claw, engulfOne, gore, hooves, horn, inCube, manticoreSpikes, mimicAdhesion, pike, ram, smother, stomp, tendril, tusk, tusks, wispInvisible } from "./acts.js";
import { magicMissile } from "../spells/level1.js";
export const amphibiousTrait = mobSkill({ id: "mob:amphibious", name: "Амфибия", source: { book: books.srd } }, [{ of: [bestiary.aboleth, bestiary.chuul, bestiary.ancientBlackDragon, bestiary.adultBlackDragon, bestiary.youngBlackDragon, bestiary.blackDragonWyrmling, bestiary.ancientGreenDragon, bestiary.adultGreenDragon, bestiary.youngGreenDragon, bestiary.greenDragonWyrmling, bestiary.ancientBronzeDragon, bestiary.adultBronzeDragon, bestiary.youngBronzeDragon, bestiary.bronzeDragonWyrmling, bestiary.ancientGoldDragon, bestiary.adultGoldDragon, bestiary.youngGoldDragon, bestiary.goldDragonWyrmling, bestiary.dragonTurtle, bestiary.stormGiant, bestiary.greenHag, bestiary.seaHag, bestiary.kraken, bestiary.merfolk, bestiary.merrow, bestiary.crab, bestiary.frog, bestiary.giantCrab, bestiary.giantFrog, bestiary.giantToad], parts: [passive("Амфибия", [breathing("both")])] }]);
const touchedOrHit = [on.touched(other, me), on.hit(other, me, blowIs(blows.melee), within(5, actor))];
const mucousDisease = debuff({ id: "mob:mucous-cloud", name: "Слизистая болезнь", nature: "disease", mods: [breathing("water")] });
export const mucousCloud = mobSkill({ id: "mob:mucous-cloud", name: "Слизистое облако", source: { book: books.srd, page: 261 } }, [{ of: [bestiary.aboleth], parts: [{ name: "Слизь", how: auto, on: touchedOrHit, needs: [underwater(me)], at: at(actor),
                check: save(con, 14), do: [apply(mucousDisease, hours(d(1, 4)))] }] }]);
export const probingTelepathy = mobText({ id: "mob:probing-telepathy", name: "Зондирующая телепатия", source: { book: books.srd, page: 261 } }, bestiary.aboleth);
// Излучение ангелов уже входит в урон каждого удара.
const enchantedStrikes = passive("Магическое оружие", [weapon("any", { magical: true })]);
export const angelicWeapons = mobSkill({ id: "mob:angelic-weapons", name: "Ангельское оружие", source: { book: books.srd } }, [{ of: [bestiary.deva, bestiary.planetar, bestiary.solar], parts: [enchantedStrikes] }]);
export const innateSpellcasting = mobText({ id: "mob:innate-spellcasting", name: "Врождённое колдовство", source: { book: books.srd } }, bestiary.deva, bestiary.planetar, bestiary.solar, bestiary.couatl, bestiary.glabrezu, bestiary.pitFiend, bestiary.drider, bestiary.dryad, bestiary.drow, bestiary.cloudGiant, bestiary.stormGiant, bestiary.deepGnomeSvirfneblin, bestiary.greenHag, bestiary.lamia, bestiary.dustMephit, bestiary.iceMephit, bestiary.magmaMephit, bestiary.steamMephit, bestiary.oni, bestiary.unicorn, bestiary.djinni, bestiary.efreeti, bestiary.nightHag, bestiary.rakshasa);
export const magicResistance = mobSkill({ id: "mob:magic-resistance", name: "Сопротивление магии", source: { book: books.srd } }, [{ of: [bestiary.deva, bestiary.planetar, bestiary.solar, bestiary.balor, bestiary.glabrezu, bestiary.hezrou, bestiary.marilith, bestiary.nalfeshnee, bestiary.quasit, bestiary.vrock, bestiary.barbedDevil, bestiary.beardedDevil, bestiary.boneDevil, bestiary.chainDevil, bestiary.erinyes, bestiary.hornedDevil, bestiary.iceDevil, bestiary.imp, bestiary.pitFiend, bestiary.dryad, bestiary.clayGolem, bestiary.fleshGolem, bestiary.ironGolem, bestiary.stoneGolem, bestiary.nightHag, bestiary.mummyLord, bestiary.pseudodragon, bestiary.satyr, bestiary.tarrasque, bestiary.unicorn, bestiary.archmage], parts: [passive("Сопротивление магии", [adv(stats.saves, magicSave)])] }]);
export const divineAwareness = mobText({ id: "mob:divine-awareness", name: "Божественная осведомлённость", source: { book: books.srd, page: 262 } }, bestiary.planetar, bestiary.solar);
export const antimagicSusceptibility = mobSkill({ id: "mob:antimagic-susceptibility", name: "Восприимчивость к антимагии", source: { book: books.srd } }, [{ of: [bestiary.animatedArmor, bestiary.flyingSword, bestiary.rugOfSmothering], parts: [
            passive("Антимагия", [has(conditions.incapacitated)], suppressed(me)),
            { name: "Рассеивание", how: auto, on: on.targeted(anyone, me, from(dispelMagic)), at: at(me), check: save(con, of("spellDc", actor)), do: [apply(conditions.unconscious, minutes(1))] },
        ] }]);
export const falseAppearance = mobText({ id: "mob:false-appearance", name: "Обманчивый облик", source: { book: books.srd } }, bestiary.animatedArmor, bestiary.flyingSword, bestiary.rugOfSmothering, bestiary.cloaker, bestiary.darkmantle, bestiary.shrieker, bestiary.violetFungus, bestiary.gargoyle, bestiary.iceMephit, bestiary.magmaMephit, bestiary.mimic, bestiary.grayOoze, bestiary.roper, bestiary.treant, bestiary.awakenedShrub, bestiary.awakenedTree);
const dividedHarm = debuff({ id: "mob:damage-transfer", name: "Связан с напавшим", single: true, parts: [
        { name: "Перенос урона", how: auto, by: source, on: on.damage(anyone, source), do: [bendDamage({ share: 0.5, to: bearer, up: true })] },
    ] });
const splitHarm = (attackSkill) => ({ name: "Связать урон", how: auto, on: on.applied(other, undefined, causedBy(me), from(attackSkill)),
    at: at(actor), do: [apply(dividedHarm, asLong(under(attackSkill, bearer, true)))] });
export const damageTransfer = mobSkill({ id: "mob:damage-transfer", name: "Перенос урона", source: { book: books.srd } }, [
    { of: [bestiary.rugOfSmothering], parts: [splitHarm(smother)] },
    { of: [bestiary.cloaker], parts: [splitHarm(bite)] },
]);
const burnOnContact = (n) => ({ name: "Ожог", how: auto, on: touchedOrHit, at: at(actor), do: [damage(n, fire)] });
export const heatedBody = mobSkill({ id: "mob:heated-body", name: "Раскалённое тело", source: { book: books.srd } }, [
    { of: [bestiary.azer], parts: [burnOnContact(d(1, 10))] },
    { of: [bestiary.remorhaz], parts: [burnOnContact(d(3, 6))] },
    { of: [bestiary.salamander], parts: [burnOnContact(d(2, 6))] },
]);
export const heatedWeapons = mobText({ id: "mob:heated-weapons", name: "Раскалённое оружие", source: { book: books.srd } }, bestiary.azer, bestiary.salamander);
export const illumination = mobSkill({ id: "mob:illumination", name: "Свечение", source: { book: books.srd } }, [
    { of: [bestiary.azer, bestiary.nightmare, bestiary.giantFireBeetle], parts: [passive("Свет", [light(10, 10)])] },
    { of: [bestiary.fireElemental], parts: [passive("Свет", [light(30, 30)])] },
]);
const stoneGaze = (id, dc, margin) => {
    const check = save(con, dc, { magic: true, against: [conditions.petrified] });
    const stage = debuff({ id: "mob:stone-" + id, name: "Обращается в камень", nature: "magic", with: [conditions.restrained], parts: [
            { name: "Окаменение", how: auto, on: on.turnStart(bearer), do: [later(on.turnEnd(bearer), attempt(check, [apply(conditions.petrified, forever, { to: bearer, source })], [], { at: at(bearer) }), endThis)] },
        ] });
    const failedSave = margin === undefined ? apply(stage) : when([totalFrom(dc - margin + 1)], [apply(stage)], [apply(conditions.petrified, forever)]);
    const averted = debuff({ id: "mob:averted-" + id, name: "Отвёл взгляд", mods: [ban(["see"], source)], parts: [
            { name: "Посмотреть", how: free, needs: [sees(bearer, source, { ignoreThis: true })], at: at(bearer), do: [endThis, attempt(check, [failedSave])] },
        ] });
    // SRD. Заставить бросать решает само чудовище, своих оно взглядом не трогает.
    const encounter = on.turnStart(foe, within(30, actor), sees(me, actor), sees(actor, me), able(me));
    return [
        { name: "Отвести взгляд", how: free, by: actor, on: encounter, needs: [not(surprised(actor))], at: at(actor), do: [apply(averted, untilNextStart(actor), { source: me })] },
        { name: "Окаменяющий взгляд", how: free, on: encounter, needs: [not(mine(averted, actor))], at: at(actor), check, do: [failedSave] },
        { name: "Своё отражение", how: auto, on: on.turnStart(me), needs: [lit(me, "bright", "sun"), not(active(conditions.blinded)), say("Видит своё отражение в 30 футах")], at: at(me), check, do: [failedSave] },
    ];
};
export const petrifyingGaze = mobSkill({ id: "mob:petrifying-gaze", name: "Окаменяющий взгляд", source: { book: books.srd } }, [
    { of: [bestiary.basilisk], parts: stoneGaze("basilisk", 12) },
    { of: [bestiary.medusa], parts: stoneGaze("medusa", 14, 5) },
]);
export const brute = mobText({ id: "mob:brute", name: "Грубая сила", source: { book: books.srd } }, bestiary.bugbear, bestiary.gladiator);
const ambushDamage = (add) => ({ name: "Врасплох", how: auto, on: on.damage(me, other, any(blowIs(blows.melee), blowIs(blows.ranged))),
    needs: [firstRound, wasSurprised(victim)], do: [bendDamage({ add })] });
export const surpriseAttackTrait = mobSkill({ id: "mob:surprise-attack", name: "Внезапная атака", source: { book: books.srd } }, [
    { of: [bestiary.bugbear], parts: [ambushDamage(d(2, 6))] },
    { of: [bestiary.doppelganger], parts: [ambushDamage(d(3, 6))] },
]);
const fixedLeap = (length, height) => passive("Прыжок с места", [ignore("runUp"), jumpOnly("long", "set", length), jumpOnly("high", "set", height)]);
export const standingLeap = mobSkill({ id: "mob:standing-leap", name: "Прыжок с места", source: { book: books.srd } }, [
    { of: [bestiary.bulette], parts: [fixedLeap(30, 15)] },
    { of: [bestiary.frog], parts: [fixedLeap(10, 5)] },
    { of: [bestiary.giantFrog, bestiary.giantToad], parts: [fixedLeap(20, 10)] },
]);
// Удар с разбега: прибавка к урону без спасброска, спасбросок только от падения
const runUp = (feet, arm, add, dc, fail = [apply(conditions.prone)]) => ({ name: "С разбега", how: auto,
    on: on.damage(me, anyone, from(...[arm].flat()), movedAtLeast(feet, me, true, victim)), ...(dc ? { at: at(victim), check: save(str, dc), do: fail, anyway: [bendDamage({ add })] } : { do: [bendDamage({ add })] }) });
export const charge = mobSkill({ id: "mob:charge", name: "Натиск", source: { book: books.srd } }, [
    { of: [bestiary.centaur], parts: [runUp(30, pike, d(3, 6))] },
    { of: [bestiary.wereboar], parts: [runUp(15, tusks, d(2, 6), 13)] },
    { of: [bestiary.minotaur, bestiary.minotaurSkeleton], parts: [runUp(10, gore, d(2, 8), 14, [move("push", 10), apply(conditions.prone)])] },
    { of: [bestiary.unicorn], parts: [runUp(20, horn, d(2, 8), 15)] },
    { of: [bestiary.rhinoceros], parts: [runUp(20, gore, d(2, 8), 15)] },
    { of: [bestiary.boar], parts: [runUp(20, tusk, d(1, 6), 11)] },
    { of: [bestiary.giantBoar], parts: [runUp(20, tusk, d(2, 6), 13)] },
    { of: [bestiary.elk], parts: [runUp(20, ram, d(2, 6), 13)] },
    { of: [bestiary.giantElk], parts: [runUp(20, ram, d(2, 6), 14)] },
    { of: [bestiary.giantGoat], parts: [runUp(20, ram, d(2, 4), 13)] },
    { of: [bestiary.goat], parts: [runUp(20, ram, d(1, 4), 10)] },
    { of: [bestiary.giantSeaHorse], parts: [runUp(20, ram, d(2, 6), 11)] },
]);
export const senseMagic = mobSkill({ id: "mob:sense-magic", name: "Ощущение магии", source: { book: books.srd, page: 267 } }, [{ of: [bestiary.chuul], parts: [passive("Ощущение магии", [sense("magic", 120)])] }]);
const sensitiveEyes = (level) => passive("Чувствительность к свету", [dis(stats.attack), dis(stats.check(skills.perception), reliesOn("sight"))], lit(me, level));
export const lightSensitivity = mobSkill({ id: "mob:light-sensitivity", name: "Чувствительность к свету", source: { book: books.srd, page: 268 } }, [{ of: [bestiary.cloaker], parts: [sensitiveEyes("bright")] }]);
export const magicWeapons = mobSkill({ id: "mob:magic-weapons", name: "Магическое оружие", source: { book: books.srd } }, [{ of: [bestiary.couatl, bestiary.balor, bestiary.marilith, bestiary.pitFiend, bestiary.clayGolem, bestiary.fleshGolem, bestiary.ironGolem, bestiary.stoneGolem, bestiary.oni, bestiary.androsphinx, bestiary.gynosphinx, bestiary.unicorn], parts: [enchantedStrikes] }]);
export const shieldedMind = mobSkill({ id: "mob:shielded-mind", name: "Защищённый разум", source: { book: books.srd, page: 269 } }, [{ of: [bestiary.couatl], parts: [passive("Защищённый разум", [immuneTo("readMind"), immuneTo("divination")])] }]);
export const echolocation = mobSkill({ id: "mob:echolocation", name: "Эхолокация", source: { book: books.srd } }, [{ of: [bestiary.darkmantle, bestiary.bat, bestiary.giantBat, bestiary.killerWhale, bestiary.swarmOfBats], parts: [passive("Эхолокация", [ban(["blindsight"])], active(conditions.deafened))] }]);
const setAlight = (radius, onWhen) => ({ name: "Поджечь", how: auto, on: onWhen,
    at: object(radius, "any", { count: Infinity, if: [flammable(target), not(worn(target)), not(carriedBy(target))] }), do: [itemStep("ignite")] });
export const deathThroes = mobSkill({ id: "mob:death-throes", name: "Предсмертная агония", source: { book: books.srd, page: 270 } }, [{ of: [bestiary.balor], parts: [{ name: "Взрыв", how: auto, on: on.died(me), at: around(30, other), check: save(dex, 20, { half: true }),
                do: [damage(d(20, 6), fire)] }, setAlight(30, on.died(me)),
            { name: "Уничтожить оружие", how: auto, on: on.died(me), do: [itemStep("destroy", "weapons", { to: me })] }] }]);
export const fireAura = mobSkill({ id: "mob:fire-aura", name: "Огненная аура", source: { book: books.srd, page: 270 } }, [{ of: [bestiary.balor], parts: [
            { name: "Жар", how: auto, on: on.turnStart(me), at: around(5, other), do: [damage(d(3, 6), fire)] }, setAlight(5, on.turnStart(me)),
            burnOnContact(d(3, 6)),
        ] }]);
const usedToStench = buff({ id: "used-to-stench", name: "Привык к вони" });
const reeks = (feet, dc) => ({ name: "Вонь", how: auto, on: on.turnStart(other), needs: [within(feet, actor), not(mine(usedToStench, actor))], at: at(actor),
    check: save(con, dc), do: [apply(conditions.poisoned, untilNextStart(actor))], orElse: [apply(usedToStench, hours(24))] });
export const stench = mobSkill({ id: "mob:stench", name: "Зловоние", source: { book: books.srd } }, [
    { of: [bestiary.hezrou], parts: [reeks(10, 14)] },
    { of: [bestiary.ghast], parts: [reeks(5, 10)] },
]);
export const reactive = mobSkill({ id: "mob:reactive", name: "Быстрая реакция", source: { book: books.srd, page: 272 } }, [{ of: [bestiary.marilith], parts: [{ name: "Быстрая реакция", how: auto, on: on.turnStart(anyone), needs: [not(hasReaction(me))], do: [gain("reaction")] }] }]);
export const shapechanger = mobText({ id: "mob:shapechanger", name: "Перевёртыш", source: { book: books.srd } }, bestiary.quasit, bestiary.imp, bestiary.doppelganger, bestiary.werebear, bestiary.wereboar, bestiary.wererat, bestiary.weretiger, bestiary.werewolf, bestiary.mimic, bestiary.succubusIncubus, bestiary.vampire);
export const barbedHide = mobSkill({ id: "mob:barbed-hide", name: "Шипастая шкура", source: { book: books.srd, page: 274 } }, [{ of: [bestiary.barbedDevil], parts: [{ name: "Шипы", how: auto, on: on.turnStart(me), at: around(Infinity, other, { if: [grapples(target, me)] }), do: [damage(d(1, 10), piercing)] }] }]);
export const devilsSight = mobSkill({ id: "mob:devils-sight", name: "Зрение дьявола", source: { book: books.srd } }, [{ of: [bestiary.barbedDevil, bestiary.beardedDevil, bestiary.boneDevil, bestiary.chainDevil, bestiary.hornedDevil, bestiary.iceDevil, bestiary.imp, bestiary.lemure], parts: [passive("Зрение дьявола", [sense("throughMagicDark", of("darkvision", me))])] }]);
export const steadfast = mobSkill({ id: "mob:steadfast", name: "Стойкость", source: { book: books.srd, page: 274 } }, [{ of: [bestiary.beardedDevil], parts: [passive("Стойкость", [immuneTo([conditions.frightened])], beside(30, me, ally, { which: [sees(me, target)] }))] }]);
export const hellishWeapons = mobSkill({ id: "mob:hellish-weapons", name: "Адское оружие", source: { book: books.srd, page: 276 } }, [{ of: [bestiary.erinyes], parts: [enchantedStrikes] }]);
export const hellishRejuvenation = mobText({ id: "mob:hellish-rejuvenation", name: "Адское перерождение", source: { book: books.srd, page: 278 } }, bestiary.lemure);
const fearAuraWard = buff({ id: "mob:fear-aura-ward", name: "Защита от ауры страха" });
export const fearAura = mobSkill({ id: "mob:fear-aura", name: "Аура страха", source: { book: books.srd, page: 278 } }, [{ of: [bestiary.pitFiend], parts: [{ name: "Аура страха", how: auto, on: on.turnStart(foe),
                needs: [able(me), within(20, actor), not(mine(fearAuraWard, actor))], at: at(actor),
                check: save(wis, 21, { against: [conditions.frightened] }), do: [apply(conditions.frightened, untilNextStart(actor))], orElse: [apply(fearAuraWard, hours(24))] }] }]);
const breatheFor = (lasts, ...needs) => passive("Задержка дыхания", [breathFor(lasts, ...needs)]);
export const holdBreathTrait = mobSkill({ id: "mob:hold-breath", name: "Задержка дыхания", source: { book: books.srd } }, [
    { of: [bestiary.plesiosaurus, bestiary.hydra], parts: [breatheFor(hours(1))] },
    { of: [bestiary.lizardfolk, bestiary.crocodile], parts: [breatheFor(minutes(15))] },
    { of: [bestiary.giantCrocodile, bestiary.killerWhale], parts: [breatheFor(minutes(30))] },
    { of: [bestiary.giantOctopus], parts: [breatheFor(hours(1), not(inWater(me)))] },
    { of: [bestiary.octopus], parts: [breatheFor(minutes(30), not(inWater(me)))] },
]);
// Вторая атака доступна и при успешном спасброске, если цель уже лежала.
const followUp = (follow) => debuff({ id: "mob:opened-" + follow.id, name: "Под ударом", parts: [
        { name: follow.name, how: bonus, by: source, needs: [active(conditions.prone, bearer)], do: [again(follow, { at: at(bearer) }), endThis] },
    ] });
const nextStomp = followUp(stomp), nextHooves = followUp(hooves), nextBite = followUp(bite);
const knockDown = (distance, arm, dc, opened) => {
    return { name: "Сбить с ног", how: auto, on: on.hit(me, other, from(arm), movedAtLeast(distance, me, true, victim)),
        at: at(victim), check: save(str, dc, { against: [conditions.prone] }), do: [apply(conditions.prone)], anyway: [when([active(conditions.prone, target)], [apply(opened, untilTurnEnd(me))])] };
};
export const tramplingCharge = mobSkill({ id: "mob:trampling-charge", name: "Затаптывающий натиск", source: { book: books.srd } }, [
    { of: [bestiary.triceratops], parts: [knockDown(20, gore, 13, nextStomp)] },
    { of: [bestiary.gorgon], parts: [knockDown(20, gore, 16, nextHooves)] },
    { of: [bestiary.elephant], parts: [knockDown(20, gore, 12, nextStomp)] },
    { of: [bestiary.mammoth], parts: [knockDown(20, gore, 18, nextStomp)] },
    { of: [bestiary.warhorse], parts: [knockDown(20, hooves, 14, nextHooves)] },
]);
export const ambusher = mobSkill({ id: "mob:ambusher", name: "Засадник", source: { book: books.srd, page: 279 } }, [{ of: [bestiary.doppelganger], parts: [passive("Засадник", [adv(stats.attack, firstRound, wasSurprised(victim))])] }]);
export const legendaryResistance = mobSkill({ id: "mob:legendary-resistance", name: "Легендарное сопротивление", source: { book: books.srd } }, [{ of: [bestiary.ancientBlackDragon, bestiary.adultBlackDragon, bestiary.ancientBlueDragon, bestiary.adultBlueDragon, bestiary.ancientGreenDragon, bestiary.adultGreenDragon, bestiary.ancientRedDragon, bestiary.adultRedDragon, bestiary.ancientWhiteDragon, bestiary.adultWhiteDragon, bestiary.ancientBrassDragon, bestiary.adultBrassDragon, bestiary.ancientBronzeDragon, bestiary.adultBronzeDragon, bestiary.ancientCopperDragon, bestiary.adultCopperDragon, bestiary.ancientGoldDragon, bestiary.adultGoldDragon, bestiary.ancientSilverDragon, bestiary.adultSilverDragon, bestiary.lich, bestiary.tarrasque, bestiary.vampire], parts: [{ name: "Успех", how: free, on: on.saveFailed(me), cost: [uses(3, "day")], do: [bendRoll({ becomes: "success" })] }] }]);
export const iceWalk = mobSkill({ id: "mob:ice-walk", name: "Хождение по льду", source: { book: books.srd } }, [{ of: [bestiary.ancientWhiteDragon, bestiary.adultWhiteDragon, bestiary.youngWhiteDragon], parts: [passive("Хождение по льду", [ignore("climbCheck", ground("ice")), ignore("difficult", any(ground("ice"), ground("snow")))])] }]);
export const feyAncestryTrait = mobSkill({ id: "mob:fey-ancestry", name: "Наследие фей", source: { book: books.srd } }, [{ of: [bestiary.drider, bestiary.drow], parts: [passive("Наследие фей", [adv(stats.saves, saveAgainst(conditions.charmed)), immuneTo("magicSleep")])] }]);
export const spiderClimbTrait = mobSkill({ id: "mob:spider-climb", name: "Паучье лазание", source: { book: books.srd } }, [{ of: [bestiary.drider, bestiary.ettercap, bestiary.blackPudding, bestiary.ochreJelly, bestiary.roper, bestiary.vampire, bestiary.vampireSpawn, bestiary.giantSpider, bestiary.giantWolfSpider, bestiary.phaseSpider, bestiary.spider], parts: [passive("Паучье лазание", [ceiling, ignore("climbCheck")])] }]);
export const sunlightSensitivityTrait = mobSkill({ id: "mob:sunlight-sensitivity", name: "Чувствительность к солнечному свету", source: { book: books.srd } }, [{ of: [bestiary.drider, bestiary.duergar, bestiary.drow, bestiary.kobold, bestiary.specter, bestiary.wight, bestiary.wraith], parts: [sensitiveEyes("sun")] }]);
export const webWalker = mobSkill({ id: "mob:web-walker", name: "Хождение по паутине", source: { book: books.srd } }, [{ of: [bestiary.drider, bestiary.ettercap, bestiary.giantSpider, bestiary.giantWolfSpider, bestiary.phaseSpider, bestiary.spider], parts: [passive("Паутинный ходок", [ignore("web")])] }]);
export const speakWithBeastsAndPlants = mobText({ id: "mob:speak-with-beasts-and-plants", name: "Разговор со зверями и растениями", source: { book: books.srd, page: 304 } }, bestiary.dryad);
const livingTree = [ground("tree", target), sizeFrom(target, sizes.large), not(dead(target))];
export const treeStrideTrait = mobSkill({ id: "mob:tree-stride", name: "Шаг сквозь деревья", source: { book: books.srd, page: 304 } }, [{ of: [bestiary.dryad], parts: [{ name: "Шаг сквозь деревья", how: free,
                needs: [myTurn], cost: [uses(1, "ownTurn"), feet(10)], at: object("weapon", "any", { if: livingTree }),
                do: [each(object(60, "any", { of: target, if: livingTree }), move("teleport", "any", { to: me, near: target }))] }] }]);
export const duergarResilienceTrait = mobSkill({ id: "mob:duergar-resilience", name: "Стойкость дуэргара", source: { book: books.srd, page: 305 } }, [{ of: [bestiary.duergar], parts: [passive("Стойкость дуэргара", [adv(stats.saves, any(saveAgainst(poison, conditions.poisoned, conditions.charmed, conditions.paralyzed), spellIs({}), saveAgainst("illusion")))])] }]);
const fluidBody = passive("Текучая форма", [ignore("creatures")]);
export const airForm = mobSkill({ id: "mob:air-form", name: "Воздушная форма", source: { book: books.srd, page: 305 } }, [{ of: [bestiary.airElemental], parts: [fluidBody] }]);
export const earthGlide = mobSkill({ id: "mob:earth-glide", name: "Скольжение сквозь землю", source: { book: books.srd } }, [{ of: [bestiary.earthElemental, bestiary.xorn], parts: [passive("Скольжение сквозь землю", [ignore("walls", ground("natural"), any(ground("earth"), ground("stone")), not(magical(target)))])] }]);
export const siegeMonster = mobSkill({ id: "mob:siege-monster", name: "Осадное чудовище", source: { book: books.srd } }, [{ of: [bestiary.earthElemental, bestiary.kraken, bestiary.tarrasque, bestiary.treant], parts: [{ name: "Осадный урон", how: auto, on: on.damage(me, anyone, isObject(victim)), do: [bendDamage({ twice: true })] }] }]);
const elementalFlames = debuff({ id: "mob:fire-form", name: "Горит", parts: [
        { name: "Огонь", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(d(1, 10), fire)] },
        { name: "Потушить", how: action, helpers: 5, do: [endThis] },
    ] });
export const fireForm = mobSkill({ id: "mob:fire-form", name: "Огненная форма", source: { book: books.srd, page: 306 } }, [{ of: [bestiary.fireElemental], parts: [
            fluidBody, burnOnContact(d(1, 10)),
            { name: "Поджечь", how: auto, on: on.near(me, other, 0), cost: [uses(1, "turn", "target")], at: at(victim), do: [damage(d(1, 10), fire), apply(elementalFlames)] },
        ] }]);
export const waterSusceptibility = mobSkill({ id: "mob:water-susceptibility", name: "Чувствительность к воде", source: { book: books.srd, page: 306 } }, [{ of: [bestiary.fireElemental], parts: [
            { name: "В воде", how: auto, on: on.moved(me, inWater(me), everyFeet(5)), at: at(me), do: [damage(1, cold)] },
            { name: "Облили водой", how: auto, on: on.doused(me), at: at(me), do: [damage(of("count"), cold)] },
        ] }]);
export const waterForm = mobSkill({ id: "mob:water-form", name: "Водяная форма", source: { book: books.srd, page: 307 } }, [{ of: [bestiary.waterElemental], parts: [fluidBody] }]);
const frozenWater = debuff({ id: "mob:freeze", name: "Частично замёрз", mods: [speed(-20, "all")] });
export const freeze = mobSkill({ id: "mob:freeze", name: "Замерзание", source: { book: books.srd, page: 307 } }, [{ of: [bestiary.waterElemental], parts: [{ name: "Замёрзнуть", how: auto, on: on.hurt(me, damageIs(cold)), do: [apply(frozenWater, untilNextEnd(me))] }] }]);
export const webSense = mobSkill({ id: "mob:web-sense", name: "Чувство паутины", source: { book: books.srd } }, [{ of: [bestiary.ettercap, bestiary.giantSpider, bestiary.giantWolfSpider, bestiary.spider], parts: [passive("Чувство паутины", [aura(Infinity, other, [located(source, sameGround("web", source, bearer))])], ground("web"))] }]);
const manyEyes = passive("Несколько голов", [adv(stats.check(skills.perception)), adv(stats.saves, saveAgainst(conditions.blinded, conditions.charmed, conditions.deafened, conditions.frightened, conditions.stunned, conditions.unconscious))]);
export const twoHeads = mobSkill({ id: "mob:two-heads", name: "Две головы", source: { book: books.srd, page: 308 } }, [{ of: [bestiary.ettin], parts: [manyEyes] }]);
export const wakeful = mobSkill({ id: "mob:wakeful", name: "Бдительность", source: { book: books.srd } }, [{ of: [bestiary.ettin, bestiary.hydra], parts: [passive("Бдительность", [ignore("sleepSenses")])] }]);
export const elementalDemise = mobSkill({ id: "mob:elemental-demise", name: "Стихийная гибель", source: { book: books.srd, page: 310 } }, [{ of: [bestiary.djinni, bestiary.efreeti], parts: [{ name: "Распад тела", how: auto, on: on.died(me), do: [itemStep("destroy", "corpse", { to: me })] }] }]);
export const etherealSight = mobSkill({ id: "mob:ethereal-sight", name: "Эфирное зрение", source: { book: books.srd, page: 311 } }, [{ of: [bestiary.ghost], parts: [passive("Эфирное зрение", [sense("ethereal", 60)])] }]);
export const incorporealMovement = mobSkill({ id: "mob:incorporeal-movement", name: "Бестелесное перемещение", source: { book: books.srd } }, [{ of: [bestiary.ghost, bestiary.specter, bestiary.willOWisp, bestiary.wraith], parts: [
            passive("Бестелесное перемещение", [ghost]),
            { name: "Внутри предмета", how: auto, on: on.turnEnd(me, ground("object")), at: at(me), do: [damage(d(1, 10), force)] },
        ] }]);
export const turningDefiance = mobSkill({ id: "mob:turning-defiance", name: "Стойкость к изгнанию", source: { book: books.srd, page: 311 } }, [{ of: [bestiary.ghast], parts: [passive("Стойкость к изгнанию", [adv(stats.saves, saveAgainst("turning")), aura(30, other, [adv(stats.saves, isOne(bearer, bestiary.ghoul), saveAgainst("turning"))])])] }]);
const keen = (...senses) => passive("Обострённые чувства", [adv(stats.check(skills.perception), any(...senses.map(s => reliesOn(s))))]);
export const keenSmell = mobSkill({ id: "mob:keen-smell", name: "Острый нюх", source: { book: books.srd } }, [{ of: [bestiary.cloudGiant, bestiary.werebear, bestiary.wererat, bestiary.troll, bestiary.badger, bestiary.blackBear, bestiary.brownBear, bestiary.cat, bestiary.giantBadger, bestiary.giantRat, bestiary.lion, bestiary.panther, bestiary.polarBear, bestiary.rat, bestiary.saberToothedTiger, bestiary.swarmOfRats, bestiary.tiger], parts: [keen("smell")] }]);
export const stoneCamouflageTrait = mobSkill({ id: "mob:stone-camouflage", name: "Каменный камуфляж", source: { book: books.srd } }, [{ of: [bestiary.stoneGiant, bestiary.deepGnomeSvirfneblin, bestiary.grick, bestiary.grimlock, bestiary.xorn], parts: [passive("Каменный камуфляж", [adv(stats.check(skills.stealth), ground("stone"))])] }]);
const stuckInMud = debuff({ id: "mob:aberrant-ground", name: "Увяз в земле", mods: [speedSet(0)] });
export const aberrantGround = mobSkill({ id: "mob:aberrant-ground", name: "Искажённая почва", source: { book: books.srd, page: 314 } }, [{ of: [bestiary.gibberingMouther], parts: [
            passive("Искажённая почва", [aura(10, other, [difficult(not(airborne(bearer)))])]),
            { name: "Увязнуть", how: auto, on: on.turnStart(other, within(10, actor), not(airborne(actor))), at: at(actor),
                check: save(str, 10), do: [apply(stuckInMud, untilNextStart(actor))] },
        ] }]);
const gibberingLost = debuff({ id: "mob:gibbering", name: "Сбит с толку", mods: [ban(["reaction"])] });
const gibberingIdle = debuff({ id: "mob:gibbering-idle", name: "В оцепенении", mods: [ban(["move", "action", "bonus"])] });
export const gibbering = mobSkill({ id: "mob:gibbering", name: "Бормотание", source: { book: books.srd, page: 314 } }, [{ of: [bestiary.gibberingMouther], parts: [{ name: "Бормотание", how: auto, on: on.turnStart(other, within(20, actor), hears(actor, me)),
                needs: [able(me), beside(Infinity, me, other, { which: [sees(me, target)] })], at: at(actor), check: save(wis, 10),
                do: [apply(gibberingLost, untilNextStart(actor)), table(d(1, 8), [
                        { to: 4, name: "Замереть", do: [apply(gibberingIdle, untilTurnEnd(actor))] },
                        { to: 6, name: "Идти наугад", do: [move("walk", "speed", { direction: "random" }), apply(gibberingIdle, untilTurnEnd(actor))] },
                        { to: 8, name: "Атаковать", do: [when([beside(of("reach", actor), actor, anyone)], [again(acts.meleeStrike, { who: actor, at: creature("weapon", other, { of: actor, random: true }) })]), apply(gibberingIdle, untilTurnEnd(actor))] },
                    ])] }] }]);
export const rampage = mobSkill({ id: "mob:rampage", name: "Бесчинство", source: { book: books.srd } }, [{ of: [bestiary.gnoll, bestiary.giantHyena], parts: [{ name: "Бесчинство", how: bonus, on: on.dropped(other, me, blowIs(blows.melee)), needs: [myTurn], do: [move("walk", "half", { to: me }), again(bite)] }] }]);
export const gnomeCunningTrait = mobSkill({ id: "mob:gnome-cunning", name: "Гномья хитрость", source: { book: books.srd, page: 315 } }, [{ of: [bestiary.deepGnomeSvirfneblin], parts: [passive("Гномья хитрость", [adv(stats.saves, saveOf(int, wis, cha), magicSave)])] }]);
export const nimbleEscapeTrait = mobSkill({ id: "mob:nimble-escape", name: "Ловкий побег", source: { book: books.srd, page: 315 } }, [{ of: [bestiary.goblin], parts: [{ name: "Ловкий побег", how: bonus, do: [again([acts.disengage, acts.hide])] }] }]);
const absorbHit = (type) => ({ name: "Поглотить урон", how: auto, on: on.damage(anyone, me, damageIs(type)),
    do: [heal(of("rolled"), { to: me }), bendDamage({ none: true })] });
export const acidAbsorption = mobSkill({ id: "mob:acid-absorption", name: "Поглощение кислоты", source: { book: books.srd, page: 315 } }, [{ of: [bestiary.clayGolem], parts: [absorbHit(acid)] }]);
const visibleReach = sum(of("speed", bearer), of("reach", bearer));
const berserkBlow = [move("approach", "speed", { to: bearer, near: target }), again(acts.meleeStrike, { who: bearer, at: at(target) })];
const golemFury = (id, ...parts) => debuff({ id, name: "Берсерк", ends: [on.died(bearer)], needs: [not(hpIs(bearer, "full"))],
    mods: [control("rule", { steps: [
                when([beside(visibleReach, bearer, anyone, { which: [sees(bearer, target)] })], [each(creature(visibleReach, other, { nearest: true, sees: true }), ...berserkBlow)], [each(object(visibleReach, "any", { preferSmaller: true }), ...berserkBlow)]),
            ] })], parts });
const clayFury = golemFury("mob:berserk-clay");
const fleshFury = golemFury("mob:berserk-flesh", { name: "Успокоить", how: action, by: master, needs: [within(60, master, bearer), hears(bearer, master)],
    check: test(skills.persuasion, 15), do: [endThis] });
const loseControl = (hp, fury) => ({ name: "Впасть в ярость", how: auto, on: on.turnStart(me, hpUpTo(me, hp), not(active(fury))),
    check: chance(d(1, 6), 6), do: [apply(fury)] });
export const berserk = mobSkill({ id: "mob:berserk", name: "Берсерк", source: { book: books.srd } }, [
    { of: [bestiary.clayGolem], parts: [loseControl(60, clayFury)] },
    { of: [bestiary.fleshGolem], parts: [loseControl(40, fleshFury)] },
]);
export const immutableForm = mobSkill({ id: "mob:immutable-form", name: "Неизменная форма", source: { book: books.srd } }, [{ of: [bestiary.clayGolem, bestiary.fleshGolem, bestiary.ironGolem, bestiary.stoneGolem], parts: [passive("Неизменная форма", [ban(["changeForm"])])] }]);
const recoilingFromFire = debuff({ id: "mob:aversion-of-fire", name: "Отвращение к огню", mods: [dis(stats.attack), dis(stats.checks)] });
export const aversionOfFire = mobSkill({ id: "mob:aversion-of-fire", name: "Отвращение к огню", source: { book: books.srd, page: 316 } }, [{ of: [bestiary.fleshGolem], parts: [{ name: "Отвращение к огню", how: auto, on: on.hurt(me, damageIs(fire)), do: [apply(recoilingFromFire, untilNextEnd(me))] }] }]);
export const lightningAbsorption = mobSkill({ id: "mob:lightning-absorption", name: "Поглощение электричества", source: { book: books.srd } }, [{ of: [bestiary.fleshGolem, bestiary.shamblingMound], parts: [absorbHit(lightning)] }]);
export const fireAbsorption = mobSkill({ id: "mob:fire-absorption", name: "Поглощение огня", source: { book: books.srd, page: 317 } }, [{ of: [bestiary.ironGolem], parts: [absorbHit(fire)] }]);
export const keenSight = mobSkill({ id: "mob:keen-sight", name: "Острое зрение", source: { book: books.srd } }, [{ of: [bestiary.griffon, bestiary.hippogriff, bestiary.roc, bestiary.bloodHawk, bestiary.eagle, bestiary.giantEagle, bestiary.hawk], parts: [keen("sight")] }]);
export const blindSenses = mobSkill({ id: "mob:blind-senses", name: "Слепые чувства", source: { book: books.srd, page: 318 } }, [{ of: [bestiary.grimlock], parts: [passive("Слепые чувства", [ban(["blindsight"])], active(conditions.deafened), not(canSmell(me)))] }]);
export const keenHearingAndSmell = mobSkill({ id: "mob:keen-hearing-and-smell", name: "Острый слух и нюх", source: { book: books.srd } }, [{ of: [bestiary.grimlock, bestiary.hellHound, bestiary.weretiger, bestiary.werewolf, bestiary.blinkDog, bestiary.direWolf, bestiary.giantWeasel, bestiary.jackal, bestiary.mastiff, bestiary.weasel, bestiary.winterWolf, bestiary.wolf, bestiary.worg], parts: [keen("hearing", "smell")] }]);
export const mimicryTrait = mobText({ id: "mob:mimicry", name: "Мимикрия", source: { book: books.srd } }, bestiary.greenHag, bestiary.raven);
const hagWard = buff({ id: "mob:horrific-ward", name: "Привык к облику карги" });
const hagAverted = debuff({ id: "mob:horrific-averted", name: "Отвёл взгляд", mods: [dis(stats.attack, same(victim, source))] });
const hagFright = debuff({ id: "mob:horrific-appearance", name: "В ужасе от карги", with: [conditions.frightened], parts: [
        { ...saveEnds(save(wis, 11, { against: [conditions.frightened], edges: [worse(sees(bearer, source))] }), on.turnEnd(bearer)), how: free },
        { name: "Привыкнуть", how: auto, on: on.ended(bearer), do: [apply(hagWard, hours(24), { to: bearer, source })] },
    ] });
const hagSeen = on.turnStart(other, within(30, actor), isType(actor, types.humanoid), sees(actor, me), not(changedForm(me)), not(mine(hagWard, actor)), not(mine(hagFright, actor)));
export const horrificAppearance = mobSkill({ id: "mob:horrific-appearance", name: "Ужасная внешность", source: { book: books.srd, page: 320 } }, [{ of: [bestiary.seaHag], parts: [
            { name: "Отвести взгляд", how: free, by: actor, on: hagSeen, needs: [not(surprised(actor)), not(say("Облик карги открылся внезапно"))],
                at: at(actor), do: [apply(hagAverted, untilNextStart(actor), { source: me })] },
            { name: "Ужасная внешность", how: auto, on: hagSeen, needs: [not(mine(hagAverted, actor))], at: at(actor),
                check: save(wis, 11, { against: [conditions.frightened] }), do: [apply(hagFright, minutes(1))], orElse: [apply(hagWard, hours(24))] },
        ] }]);
const packMate = beside(5, victim, ally, { able: true });
export const packTactics = mobSkill({ id: "mob:pack-tactics", name: "Тактика стаи", source: { book: books.srd } }, [{ of: [bestiary.hellHound, bestiary.kobold, bestiary.baboon, bestiary.bloodHawk, bestiary.direWolf, bestiary.giantRat, bestiary.giantVulture, bestiary.hyena, bestiary.jackal, bestiary.lion, bestiary.reefShark, bestiary.vulture, bestiary.winterWolf, bestiary.wolf, bestiary.thug, bestiary.tribalWarrior], parts: [passive("Тактика стаи", [adv(stats.attack, packMate)])] }]);
export const martialAdvantage = mobSkill({ id: "mob:martial-advantage", name: "Воинское превосходство", source: { book: books.srd, page: 322 } }, [{ of: [bestiary.hobgoblin], parts: [{ name: "Воинское превосходство", how: free, on: on.damage(me, other, blowIs(blows.weapon), packMate),
                cost: [oncePerTurn], do: [bendDamage({ add: d(2, 6) })] }] }]);
export const telepathicBondTrait = mobText({ id: "mob:telepathic-bond", name: "Телепатическая связь", source: { book: books.srd } }, bestiary.homunculus, bestiary.succubusIncubus);
export const hydraHeads = pool("mob:heads", "Головы", Infinity, "never", undefined, 5);
const lostHeads = pool("mob:lost-heads", "Погибшие головы", Infinity, "never", undefined, 0);
const newHeads = times(2, poolLeft(lostHeads));
const headsBurned = debuff({ id: "mob:heads-burned", name: "Прижжённые раны" });
export const multipleHeads = mobSkill({ id: "mob:multiple-heads", name: "Множество голов", source: { book: books.srd, page: 323 } }, [{ of: [bestiary.hydra], parts: [
            passive("Множество голов", [adv(stats.saves, saveAgainst(conditions.blinded, conditions.charmed, conditions.deafened, conditions.frightened, conditions.stunned, conditions.unconscious))], numberFrom(poolLeft(hydraHeads), 2)),
            { name: "Потерять голову", how: auto, on: on.hurt(me, numberFrom(of("damageThisTurn", me), 25)), cost: [oncePerTurn],
                do: [lose(hydraHeads, 1), gain(lostHeads), when([poolIs(hydraHeads, "empty")], [kill("dead", me)])] },
            { name: "Отрастить головы", how: auto, on: on.turnEnd(me), needs: [not(dead(me)), any(active(headsBurned), poolIs(lostHeads, "left"))],
                do: [when([not(active(headsBurned))], [gain(hydraHeads, newHeads), heal(times(10, newHeads))]), lose(lostHeads, "all"), end([headsBurned])] },
            { name: "Прижечь", how: auto, on: on.hurt(me, damageIs(fire)), do: [apply(headsBurned)] },
        ] }]);
export const reactiveHeads = mobSkill({ id: "mob:reactive-heads", name: "Реактивные головы", source: { book: books.srd, page: 323 } }, [{ of: [bestiary.hydra], parts: [passive("Реактивные головы", [extraReactions(acts.opportunity, atLeast(minus(poolLeft(hydraHeads), 1), 0))])] }]);
export const invisibilityTrait = mobSkill({ id: "mob:invisibility", name: "Невидимость", source: { book: books.srd, page: 323 } }, [{ of: [bestiary.invisibleStalker], parts: [passive("Невидимость", [has(conditions.invisible)])] }]);
const stalkerPrey = debuff({ id: "mob:faultless-tracker", name: "Добыча охотника", single: true, ends: [on.died(source)], mods: [located(source, samePlane(bearer, source))] });
export const faultlessTracker = mobSkill({ id: "mob:faultless-tracker", name: "Безупречный следопыт", source: { book: books.srd, page: 323 } }, [{ of: [bestiary.invisibleStalker], parts: [
            { name: "Назвать добычу", how: auto, by: master, on: on.summoned(me), at: creature("any", anyone),
                do: [apply(stalkerPrey, forever, { source: me })] },
            passive("Призвавший", [aura(Infinity, other, [located(source, same(bearer, master))])]),
        ] }]);
export const freedomOfMovementTrait = mobSkill({ id: "mob:freedom-of-movement", name: "Свобода перемещения", source: { book: books.srd, page: 324 } }, [{ of: [bestiary.kraken], parts: [
            passive("Свобода перемещения", [ignore("difficult"), ignore("magicDifficult"), ignore("magicSlow"), immuneTo([conditions.restrained], magicEffect)]),
            { name: "Освободиться", how: free, cost: [feet(5)], needs: [any(active(conditions.grappled), active(conditions.restrained))],
                do: [end([conditions.grappled, conditions.restrained], { count: 1, if: [not(magicEffect)] })] },
        ] }]);
export const rejuvenation = mobText({ id: "mob:rejuvenation", name: "Возрождение", source: { book: books.srd } }, bestiary.lich, bestiary.mummyLord, bestiary.guardianNaga, bestiary.spiritNaga);
export const spellcasting = mobText({ id: "mob:spellcasting", name: "Использование заклинаний", source: { book: books.srd } }, bestiary.lich, bestiary.mummyLord, bestiary.archmage, bestiary.guardianNaga, bestiary.gynosphinx, bestiary.spiritNaga, bestiary.mage, bestiary.androsphinx, bestiary.acolyte, bestiary.druid, bestiary.cultFanatic, bestiary.priest);
export const turnResistance = mobSkill({ id: "mob:turn-resistance", name: "Сопротивление изгнанию", source: { book: books.srd, page: 325 } }, [{ of: [bestiary.lich], parts: [passive("Сопротивление изгнанию", [adv(stats.saves, saveAgainst("turning"))])] }]);
const surviveHit = (limit) => ({ name: "Неумолимость", how: auto, on: on.dropped(me, undefined, numberFrom(limit, of("dealt"))), cost: [uses(1, "short")], do: [heal(1, { to: me })] });
export const relentless = mobSkill({ id: "mob:relentless", name: "Неумолимость", source: { book: books.srd } }, [
    { of: [bestiary.wereboar], parts: [surviveHit(14)] },
    { of: [bestiary.boar], parts: [surviveHit(7)] },
    { of: [bestiary.giantBoar], parts: [surviveHit(10)] },
]);
export const pounce = mobSkill({ id: "mob:pounce", name: "Прыжок", source: { book: books.srd } }, [
    { of: [bestiary.weretiger], parts: [knockDown(15, claw, 14, nextBite)] },
    { of: [bestiary.lion, bestiary.tiger], parts: [knockDown(20, claw, 13, nextBite)] },
    { of: [bestiary.panther], parts: [knockDown(20, claw, 12, nextBite)] },
    { of: [bestiary.saberToothedTiger], parts: [knockDown(20, claw, 14, nextBite)] },
]);
const blindingDust = debuff({ id: "mob:death-burst", name: "Ослеплён пылью", with: [conditions.blinded], parts: [
        { ...saveEnds(save(con, 10, { against: [conditions.blinded] }), on.turnEnd(bearer)), how: free },
    ] });
const burst = (radius, check, fail) => ({ name: "Взрыв", how: auto, on: on.died(me), at: around(radius, other), check, do: [fail] });
export const deathBurst = mobSkill({ id: "mob:death-burst", name: "Предсмертный взрыв", source: { book: books.srd } }, [
    { of: [bestiary.magmin], parts: [burst(10, save(dex, 11, { half: true }), damage(d(2, 6), fire)), setAlight(10, on.died(me))] },
    { of: [bestiary.dustMephit], parts: [burst(5, save(con, 10, { against: [conditions.blinded] }), apply(blindingDust, minutes(1)))] },
    { of: [bestiary.iceMephit], parts: [burst(5, save(dex, 10, { half: true }), damage(d(1, 8), slashing))] },
    { of: [bestiary.magmaMephit], parts: [burst(5, save(dex, 11, { half: true }), damage(d(2, 6), fire))] },
    { of: [bestiary.steamMephit], parts: [burst(5, save(dex, 10), damage(d(1, 8), fire))] },
]);
const magminLight = buff({ id: "mob:ignited-illumination", name: "Горит", mods: [light(10, 10)], parts: [{ name: "Погаснуть", how: bonus, do: [endThis] }] });
export const ignitedIllumination = mobSkill({ id: "mob:ignited-illumination", name: "Огненное свечение", source: { book: books.srd, page: 329 } }, [{ of: [bestiary.magmin], parts: [{ name: "Вспыхнуть", how: bonus, needs: [not(active(magminLight))], do: [apply(magminLight)] }] }]);
export const tailSpikeRegrowth = mobSkill({ id: "mob:tail-spike-regrowth", name: "Отрастание хвостовых шипов", source: { book: books.srd, page: 329 } }, [{ of: [bestiary.manticore], parts: [{ name: "Отрастить шипы", how: auto, on: on.longRest(me), do: [gain(manticoreSpikes, "all")] }] }]);
export const adhesive = mobSkill({ id: "mob:adhesive", name: "Клейкость", source: { book: books.srd, page: 332 } }, [{ of: [bestiary.mimic], parts: [{ name: "Прилипнуть", how: auto, on: on.touched(other, me), needs: [changedForm(me)], at: at(actor),
                do: [mimicAdhesion] }] }]);
export const grapplerTrait = mobSkill({ id: "mob:grappler", name: "Борец", source: { book: books.srd, page: 332 } }, [{ of: [bestiary.mimic], parts: [passive("Борец", [adv(stats.attack, grapples(me, victim))])] }]);
export const labyrinthineRecall = mobText({ id: "mob:labyrinthine-recall", name: "Память лабиринта", source: { book: books.srd, page: 333 } }, bestiary.minotaur);
const mobReckless = buff({ id: "mob:reckless", name: "Безрассудство", mods: [adv(stats.attack, myTurn, blowIs(blows.melee, blows.weapon)), adv(stats.incoming)] });
export const reckless = mobSkill({ id: "mob:reckless", name: "Безрассудство", source: { book: books.srd } }, [{ of: [bestiary.minotaur, bestiary.berserker], parts: [{ name: "Безрассудство", how: free, on: on.turnStart(me), do: [apply(mobReckless, untilNextStart(me))] }] }]);
const fireproofRider = buff({ id: "mob:confer-fire-resistance", name: "Защита кошмара", mods: [resist([fire])] });
export const conferFireResistance = mobSkill({ id: "mob:confer-fire-resistance", name: "Дарование сопротивления огню", source: { book: books.srd, page: 336 } }, [{ of: [bestiary.nightmare], parts: [{ name: "Защитить всадника", how: free, at: creature("any", other, { if: [riding(target, me)] }),
                do: [apply(fireproofRider, asLong(riding(bearer, source)))] }] }]);
const growthStopped = debuff({ id: "mob:regeneration-blocked", name: "Регенерация подавлена" });
const suppressGrowth = (...types) => ({ name: "Подавить регенерацию", how: auto, on: on.hurt(me, damageIs(...types)), do: [apply(growthStopped)] });
const regrow = (n, ...needs) => ({ name: "Регенерация", how: auto, on: on.turnStart(me), needs: [hpIs(me, "positive"), ...needs], do: [heal(n)] });
const vampireGrowth = (n) => [suppressGrowth(radiant),
    { name: "Регенерация", how: auto, on: on.turnStart(me), do: [when([active(growthStopped)], [end([growthStopped])], [when([hpIs(me, "positive"), not(lit(me, "sun")), not(ground("runningWater"))], [heal(n)])])] },
];
export const regeneration = mobSkill({ id: "mob:regeneration", name: "Регенерация", source: { book: books.srd } }, [
    { of: [bestiary.oni, bestiary.shieldGuardian], parts: [regrow(10)] },
    { of: [bestiary.troll], parts: [
            passive("Живучесть", [ignore("deathAtZero")]), suppressGrowth(acid, fire),
            { name: "Регенерация", how: auto, on: on.turnStart(me), do: [
                    when([active(growthStopped)], [end([growthStopped]), when([hpIs(me, "zero")], [kill("dead", me)])], [heal(10)]),
                ] },
        ] },
    { of: [bestiary.vampire], parts: vampireGrowth(20) },
    { of: [bestiary.vampireSpawn], parts: vampireGrowth(10) },
]);
export const amorphous = mobText({ id: "mob:amorphous", name: "Аморфность", source: { book: books.srd } }, bestiary.blackPudding, bestiary.grayOoze, bestiary.ochreJelly, bestiary.shadow);
const rustWeapon = (wood = false) => ({ name: "Разъедание оружия", how: auto, on: on.struck(other, me, succeeded, blowIs(blows.weapon), not(blowIs(blows.magical))),
    needs: [wood ? any(armMadeOf("metal"), armMadeOf("wood")) : armMadeOf("metal")], at: at(actor),
    do: [when([armHas(props.ammunition)], [itemStep("destroy", "ammo")], [itemStep("corrode", "arm", { penalty: 1, limit: 5 })])] });
const eatThrough = (material) => ({ name: "Проесть насквозь", how: long(rounds(1)), at: object("touch", "any", { mundane: true, material }),
    do: [itemStep("pierce", "any"), tell("За раунд проедает насквозь 2 дюйма")] });
export const corrosiveForm = mobSkill({ id: "mob:corrosive-form", name: "Разъедающая форма", source: { book: books.srd, page: 337 } }, [{ of: [bestiary.blackPudding], parts: [{ name: "Ожог кислотой", how: auto, on: touchedOrHit, at: at(actor), do: [damage(d(1, 8), acid)] }, rustWeapon(true), eatThrough("metal"), eatThrough("wood")] }]);
export const oozeCube = mobSkill({ id: "mob:ooze-cube", name: "Куб слизи", source: { book: books.srd, page: 337 } }, [{ of: [bestiary.gelatinousCube], parts: [
            passive("Войти в куб", [aura(0, other, [ignore("creatures", same(target, source))])]),
            engulfOne(actor, true),
            { name: "Вытащить", how: action, by: helper, helpers: 5, at: eitherAt(creature(0, other, { of: me, if: [mine(inCube)] }), object(0, "any", { of: me })),
                check: test(str, 12), do: [end([inCube]), move("beside", 5, { near: me })], anyway: [damage(d(3, 6), acid, { to: helper })] },
        ] }]);
const cubeNoticed = buff({ id: "mob:transparent", name: "Заметил куб" });
const unnoticedCube = both(movedAtMost(0), not(attacked(me, anyone, "sinceMyTurn")));
export const transparent = mobSkill({ id: "mob:transparent", name: "Прозрачность", source: { book: books.srd, page: 337 } }, [{ of: [bestiary.gelatinousCube], parts: [
            passive("Прозрачность", [unseen(not(mine(cubeNoticed, actor)))], unnoticedCube),
            { name: "Заметить куб", how: auto, by: actor, on: on.initiative(other), needs: [unnoticedCube], at: at(actor),
                check: test(skills.perception, 15), do: [apply(cubeNoticed, forever, { source: me })] },
            { name: "Врасплох", how: auto, on: on.near(other, me, 0, unnoticedCube, not(mine(cubeNoticed, actor))),
                at: at(actor), do: [apply(conditions.surprised, untilTurnEnd(actor))] },
        ] }]);
export const corrodeMetal = mobSkill({ id: "mob:corrode-metal", name: "Разъедание металла", source: { book: books.srd, page: 338 } }, [{ of: [bestiary.grayOoze], parts: [rustWeapon(), eatThrough("metal")] }]);
export const aggressiveTrait = mobSkill({ id: "mob:aggressive", name: "Агрессивность", source: { book: books.srd, page: 339 } }, [{ of: [bestiary.orc], parts: [{ name: "Сблизиться", how: bonus, at: creature("sight", foe, { sees: true }), do: [move("approach", "speed", { near: target, to: me })] }] }]);
export const limitedTelepathy = mobText({ id: "mob:limited-telepathy", name: "Ограниченная телепатия", source: { book: books.srd } }, bestiary.otyugh, bestiary.pseudodragon);
export const keenSightAndSmell = mobSkill({ id: "mob:keen-sight-and-smell", name: "Острое зрение и нюх", source: { book: books.srd } }, [{ of: [bestiary.owlbear, bestiary.giantVulture, bestiary.vulture], parts: [keen("sight", "smell")] }]);
export const keenSensesTrait = mobSkill({ id: "mob:keen-senses", name: "Острые чувства", source: { book: books.srd, page: 340 } }, [{ of: [bestiary.pseudodragon], parts: [keen("sight", "hearing", "smell")] }]);
export const tunneler = mobSkill({ id: "mob:tunneler", name: "Прокладчик тоннелей", source: { book: books.srd, page: 340 } }, [{ of: [bestiary.purpleWorm], parts: [
            passive("Прорыть скалу", [ignore("walls", ground("stone")), speedTimes(0.5, "burrow", ground("stone"))]),
            { name: "Оставить тоннель", how: auto, on: on.moved(me, ground("stone"), movedBy("own")), do: [tell("За червём остаётся тоннель шириной 10 футов")] },
        ] }]);
export const limitedMagicImmunity = mobSkill({ id: "mob:limited-magic-immunity", name: "Ограниченный иммунитет к магии", source: { book: books.srd, page: 341 } }, [{ of: [bestiary.rakshasa], parts: [passive("Ограниченный иммунитет", [immuneTo("spell", spellIs({ maxLevel: 6 }), not(willing(me))), adv(stats.saves, magicSave, not(spellIs({ maxLevel: 6 })))])] }]);
const tendrilsReady = pool("mob:tendrils-ready", "Свободные отростки", 6, "never");
const severedTendrils = pool("mob:tendrils-severed", "Отсечённые отростки", 6, "never", undefined, 0);
const severTendril = [gain(severedTendrils, 1, undefined, source), endThis, end([tendril], { to: target })];
const tendrilBody = zone({ id: "mob:tendril-body", name: "Отросток", shape: sphere(0), follows: target, body: { ac: 20, hp: 10, immune: [poison, psychic] },
    parts: [
        { name: "Разорвать", how: action, by: helper, helpers: 5, check: test(str, 15), do: severTendril },
        { name: "Отсечь", how: auto, on: on.dropped(anyone, undefined, from("this")), do: severTendril },
        { name: "Высвободиться", how: auto, on: on.ended(target, undefined, from(tendril)), do: [gain(tendrilsReady, 1, undefined, source), endThis] },
    ] });
export const graspingTendrils = mobSkill({ id: "mob:grasping-tendrils", name: "Хватающие щупальца", source: { book: books.srd, page: 342 } }, [{ of: [bestiary.roper], parts: [
            passive("Свободные отростки", [ban(["attack"], undefined, from(tendril), poolIs(tendrilsReady, "empty"))]),
            { name: "Выпустить отросток", how: auto, on: on.hit(me, other, from(tendril)), needs: [poolIs(tendrilsReady, "left")], cost: [spend(tendrilsReady)], at: at(victim), do: [place(tendrilBody, { around: victim })] },
            { name: "Отрастить отросток", how: free, on: on.turnStart(me), needs: [poolIs(severedTendrils, "left")], cost: [spend(severedTendrils)], do: [gain(tendrilsReady)] },
        ] }]);
export const ironScent = mobSkill({ id: "mob:iron-scent", name: "Чутьё на железо", source: { book: books.srd, page: 343 } }, [{ of: [bestiary.rustMonster], parts: [passive("Чутьё на железо", [sense("iron", 30)])] }]);
export const rustMetal = mobSkill({ id: "mob:rust-metal", name: "Ржавление металла", source: { book: books.srd, page: 343 } }, [{ of: [bestiary.rustMonster], parts: [rustWeapon()] }]);
export const bloodFrenzy = mobSkill({ id: "mob:blood-frenzy", name: "Кровавое безумие", source: { book: books.srd } }, [{ of: [bestiary.sahuagin, bestiary.giantShark, bestiary.hunterShark, bestiary.quipper, bestiary.swarmOfQuippers], parts: [passive("Кровавое безумие", [adv(stats.attack, blowIs(blows.melee), hpIs(victim, "hurt"))])] }]);
export const limitedAmphibiousness = mobSkill({ id: "mob:limited-amphibiousness", name: "Ограниченная амфибийность", source: { book: books.srd, page: 343 } }, [{ of: [bestiary.sahuagin], parts: [passive("Ограниченная амфибийность", [breathing("both"), breathFor(hours(4), not(inWater(me)))])] }]);
export const sharkTelepathy = mobSkill({ id: "mob:shark-telepathy", name: "Акулья телепатия", source: { book: books.srd, page: 343 } }, [{ of: [bestiary.sahuagin], parts: [{ name: "Приказ акуле", how: free, at: creature(120, other, { if: [isOne(target, bestiary.giantShark, bestiary.hunterShark, bestiary.reefShark)] }), do: [order()] }] }]);
export const shadowStealth = mobSkill({ id: "mob:shadow-stealth", name: "Теневая скрытность", source: { book: books.srd, page: 344 } }, [{ of: [bestiary.shadow], parts: [{ name: "Скрыться", how: bonus, needs: [lit(me, "dim", "dark")], do: [again(acts.hide)] }] }]);
export const sunlightWeakness = mobSkill({ id: "mob:sunlight-weakness", name: "Слабость к солнечному свету", source: { book: books.srd, page: 344 } }, [{ of: [bestiary.shadow], parts: [passive("Слабость на солнце", [dis(stats.attack), dis(stats.checks), dis(stats.saves)], lit(me, "sun"))] }]);
export const bound = mobSkill({ id: "mob:bound", name: "Привязка", source: { book: books.srd, page: 345 } }, [{ of: [bestiary.shieldGuardian], parts: [
            { name: "Позвать", how: free, by: master, needs: [samePlane(master, me)], at: at(me), do: [order(acts.move)] },
            passive("Чувствовать амулет", [aura(Infinity, other, [located(source, same(bearer, master), samePlane(master, source))])]),
            { name: "Разделить урон", how: auto, on: on.damage(anyone, master, within(60, master)), do: [bendDamage({ share: 0.5, to: me, up: true })] },
        ] }]);
const guardianCasts = [again({ stored: true }, { who: bearer, free: true, noComponents: true }), endThis];
const storedInGuardian = buff({ id: "mob:spell-storing", name: "Хранит заклинание", parts: [
        { name: "По команде", how: free, by: master, do: guardianCasts },
        { name: "По условию", how: free, by: bearer, do: guardianCasts },
    ] });
export const spellStoring = mobSkill({ id: "mob:spell-storing", name: "Хранение заклинания", source: { book: books.srd, page: 345 } }, [{ of: [bestiary.shieldGuardian], parts: [{ name: "Сохранить заклинание", how: free, by: master,
                on: on.targeted(master, me, spellIs({ maxLevel: 4 })), at: at(me), do: [end([storedInGuardian]), bendSpell({ store: true }), apply(storedInGuardian, forever, { source: master })] }] }]);
export const inscrutable = mobSkill({ id: "mob:inscrutable", name: "Непостижимость", source: { book: books.srd } }, [{ of: [bestiary.androsphinx, bestiary.gynosphinx], parts: [passive("Непостижимость", [immuneTo("readMind"), immuneTo("spell", spellIs({ school: schools.divination }), not(willing(me))),
                aura(Infinity, other, [dis(stats.check(skills.insight), againstRole(source))])])] }]);
export const reflectiveCarapace = mobSkill({ id: "mob:reflective-carapace", name: "Отражающий панцирь", source: { book: books.srd, page: 350 } }, [{ of: [bestiary.tarrasque], parts: [{ name: "Отразить заклинание", how: auto,
                on: on.targeted(other, me, any(from(magicMissile), spellIs({ shape: "line" }), spellIs({ rangedAttack: true }))), do: [table(d(1, 6), [
                        { to: 5, name: "Без эффекта", do: [stop("effect")] },
                        { to: 6, name: "Отразить", do: [stop("effect", { redirect: at(actor) })] },
                    ])] }] }]);
export const vampireMist = { kind: "form", parts: [], actions: [changeShape], speeds: { walk: 0, fly: 20, hover: 20 }, id: "mob:vampire-mist", name: "Облако тумана", size: sizes.medium, ends: [on.died(me)], mods: [
        only([changeShape]), ban(["bonus", "speak", "useItems"]), speedSet(0, "walk"), gains("fly", 20), gains("hover", 20),
        ignore("creatures"), ban(["enter"], undefined, ground("water", target)),
        adv(stats.saves, saveOf(str, dex, con)), immuneDamage("all", not(magicDamage), not(both(lit(me, "sun"), damageIs(radiant)))),
    ] };
const recoveringVampire = debuff({ id: "mob:misty-rest", name: "В месте упокоения", with: [conditions.paralyzed], needs: [hpIs(bearer, "zero")],
    mods: [ignore("deathAtZero"), ignore("unconsciousAtZero")], parts: [
        { name: "Восстановиться", how: auto, on: on.passed(hours(1)), needs: [ground("restingPlace", bearer)], do: [heal(1, { to: bearer })] },
    ] });
const fleeingMist = buff({ id: "mob:misty-escape", name: "Туманный побег", needs: [hpIs(bearer, "zero")],
    mods: [ignore("deathAtZero"), ignore("unconsciousAtZero"), ban(["changeForm"])], parts: [
        { name: "Время вышло", how: auto, on: on.passed(hours(2)), needs: [not(ground("restingPlace", bearer))], do: [kill("destroyed", bearer)] },
        { name: "Вернуться", how: auto, on: on.moved(bearer, ground("restingPlace", bearer)), do: [endThis, end("form", { to: bearer }), apply(recoveringVampire, forever, { to: bearer })] },
    ] });
export const mistyEscape = mobSkill({ id: "mob:misty-escape", name: "Туманный побег", source: { book: books.srd, page: 352 } }, [{ of: [bestiary.vampire], parts: [{ name: "Туманный побег", how: auto, on: on.dropped(me, undefined, not(ground("restingPlace"))),
                do: [when([not(lit(me, "sun")), not(ground("runningWater")), canChangeForm(me)], [transform(vampireMist), apply(fleeingMist)], [kill("destroyed", me)])] }] }]);
const stakedVampire = debuff({ id: "mob:stake", name: "Кол в сердце", with: [conditions.paralyzed], parts: [
        { name: "Вынуть кол", how: free, by: helper, helpers: 5, do: [endThis] },
    ] });
const sunlightAndWater = (stake) => [
    passive("Запрет входа", [ban(["enter"], undefined, ground("dwelling", target), not(say("Кто-то из жильцов пригласил вампира")))]),
    passive("Солнечный свет", [dis(stats.attack), dis(stats.checks)], lit(me, "sun")),
    { name: "Проточная вода", how: auto, on: on.turnEnd(me, ground("runningWater")), at: at(me), do: [damage(20, acid)] },
    { name: "Кол в сердце", how: auto, on: on.damage(other, me, damageIs(piercing), armMadeOf("wood")),
        needs: [ground("restingPlace"), not(able(me)), say("Оружие вонзили в сердце")], do: [stake] },
    { name: "Ожог солнцем", how: auto, on: on.turnStart(me, lit(me, "sun")), at: at(me), do: [damage(20, radiant)] },
];
export const vampireWeaknesses = mobSkill({ id: "mob:vampire-weaknesses", name: "Слабости вампира", source: { book: books.srd } }, [
    { of: [bestiary.vampire], parts: [...sunlightAndWater(apply(stakedVampire, forever, { to: me })),
            passive("Запрет смены облика", [ban(["changeForm"])], any(lit(me, "sun"), ground("runningWater")))] },
    { of: [bestiary.vampireSpawn], parts: sunlightAndWater(kill("destroyed", me)) },
]);
export const consumeLife = mobSkill({ id: "mob:consume-life", name: "Поглощение жизни", source: { book: books.srd, page: 355 } }, [{ of: [bestiary.willOWisp], parts: [{ name: "Поглотить жизнь", how: bonus, at: creature(5, other, { sees: true, if: [hpIs(target, "zero"), not(dead(target))] }),
                check: save(con, 10, { magic: true }), do: [kill("dead"), when([dead(target)], [heal(d(3, 6), { to: me })])], anyway: [end([wispInvisible], { to: me })] }] }]);
export const ephemeral = mobSkill({ id: "mob:ephemeral", name: "Бестелесность", source: { book: books.srd, page: 355 } }, [{ of: [bestiary.willOWisp], parts: [passive("Бестелесность", [ban(["carry"])])] }]);
const wispGlow = buff({ id: "mob:variable-illumination", name: "Свечение", single: true, mods: [light(of("power"), of("power"), not(active(wispInvisible, bearer)))] });
const changeGlow = pickOne(...[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(power => ({
    option: option("wisp-" + power, power + " фт"), do: [apply(wispGlow, forever, { power })],
})));
export const variableIllumination = mobSkill({ id: "mob:variable-illumination", name: "Переменное свечение", source: { book: books.srd, page: 355 } }, [{ of: [bestiary.willOWisp], parts: [
            { name: "Свет", how: auto, on: on.initiative(me), needs: [not(active(wispGlow))], do: [changeGlow] },
            { name: "Сменить радиус", how: bonus, do: [changeGlow] },
        ] }]);
export const treasureSense = mobSkill({ id: "mob:treasure-sense", name: "Чутьё на сокровища", source: { book: books.srd, page: 356 } }, [{ of: [bestiary.xorn], parts: [passive("Чутьё на сокровища", [sense("treasure", 60)])] }]);
export const undeadFortitude = mobSkill({ id: "mob:undead-fortitude", name: "Стойкость нежити", source: { book: books.srd } }, [{ of: [bestiary.zombie, bestiary.ogreZombie], parts: [{ name: "Стойкость нежити", how: auto, on: on.dropped(me, undefined, not(damageIs(radiant)), not(critical)),
                at: at(me), check: save(con, sum(5, of("dealt"))), orElse: [heal(1, { to: me })] }] }]);
export const keenHearing = mobSkill({ id: "mob:keen-hearing", name: "Острый слух", source: { book: books.srd } }, [{ of: [bestiary.bat, bestiary.giantBat, bestiary.killerWhale, bestiary.swarmOfBats], parts: [keen("hearing")] }]);
export const twoHeaded = mobSkill({ id: "mob:two-headed", name: "Двуглавый", source: { book: books.srd, page: 370 } }, [{ of: [bestiary.deathDog], parts: [manyEyes] }]);
export const flyby = mobSkill({ id: "mob:flyby", name: "Пролёт", source: { book: books.srd } }, [{ of: [bestiary.flyingSnake, bestiary.giantOwl, bestiary.owl], parts: [passive("Пролёт", [ignore("opportunity", airborne(me))])] }]);
export const sureFooted = mobSkill({ id: "mob:sure-footed", name: "Устойчивость", source: { book: books.srd } }, [{ of: [bestiary.giantGoat, bestiary.goat, bestiary.mule], parts: [passive("Устойчивость", [adv(stats.saves, saveOf(str, dex), saveAgainst(conditions.prone))])] }]);
export const underwaterCamouflage = mobSkill({ id: "mob:underwater-camouflage", name: "Подводная маскировка", source: { book: books.srd } }, [{ of: [bestiary.giantOctopus, bestiary.octopus], parts: [passive("Подводная маскировка", [adv(stats.check(skills.stealth), underwater(me))])] }]);
export const waterBreathingTrait = mobSkill({ id: "mob:water-breathing", name: "Подводное дыхание", source: { book: books.srd } }, [{ of: [bestiary.giantOctopus, bestiary.giantSeaHorse, bestiary.giantShark, bestiary.hunterShark, bestiary.octopus, bestiary.quipper, bestiary.reefShark, bestiary.seaHorse, bestiary.swarmOfQuippers], parts: [passive("Подводное дыхание", [breathing("water")])] }]);
export const keenHearingAndSight = mobSkill({ id: "mob:keen-hearing-and-sight", name: "Острый слух и зрение", source: { book: books.srd } }, [{ of: [bestiary.giantOwl, bestiary.owl, bestiary.scout], parts: [keen("hearing", "sight")] }]);
export const runningLeap = mobSkill({ id: "mob:running-leap", name: "Прыжок с разбега", source: { book: books.srd, page: 383 } }, [{ of: [bestiary.lion], parts: [passive("Прыжок с разбега", [jumpOnly("long", "set", 25)], movedAtLeast(10, me, true))] }]);
export const beastOfBurden = mobText({ id: "mob:beast-of-burden", name: "Вьючное животное", source: { book: books.srd, page: 384 } }, bestiary.mule);
export const etherealJaunt = mobSkill({ id: "mob:ethereal-jaunt", name: "Эфирный прыжок", source: { book: books.srd, page: 385 } }, [{ of: [bestiary.phaseSpider], parts: [{ name: "Эфирный прыжок", how: bonus, needs: [any(onPlane(me, "material"), onPlane(me, "ethereal"))],
                do: [when([onPlane(me, "ethereal")], [move("plane", 0, { where: [onPlane(target, "material")] })], [move("plane", 0, { where: [onPlane(target, "ethereal")] })])] }] }]);
export const swarm = mobSkill({ id: "mob:swarm", name: "Рой", source: { book: books.srd } }, [{ of: [bestiary.swarmOfBats, bestiary.swarmOfInsects, bestiary.swarmOfPoisonousSnakes, bestiary.swarmOfQuippers, bestiary.swarmOfRats, bestiary.swarmOfRavens], parts: [passive("Рой", [ignore("creatures"), aura(0, other, [ignore("creatures", same(target, source))]),
                ignore("squeezeAsTiny"), ban(["heal", "tempHp"])])] }]);
export const snowCamouflage = mobSkill({ id: "mob:snow-camouflage", name: "Снежная маскировка", source: { book: books.srd, page: 392 } }, [{ of: [bestiary.winterWolf], parts: [passive("Снежная маскировка", [adv(stats.check(skills.stealth), ground("snow"))])] }]);
export const assassinate = mobSkill({ id: "mob:assassinate", name: "Убийство", source: { book: books.srd, page: 396 } }, [{ of: [bestiary.assassin], parts: [
            passive("Первая атака", [adv(stats.attack, firstRound, myTurn, notActed(victim))]),
            { name: "Критическое попадание", how: auto, on: on.hit(me, other, surprised(victim)), do: [bendRoll({ becomes: "crit" })] },
        ] }]);
export const evasion = mobSkill({ id: "mob:evasion", name: "Уклонение", source: { book: books.srd, page: 396 } }, [{ of: [bestiary.assassin], parts: [passive("Уклонение", [evade(dex)])] }]);
const ambushWeapon = (add) => ({ name: "Скрытая атака", how: auto, on: on.damage(me, other, blowIs(blows.weapon)),
    needs: [any(withAdvantage, both(noDisadvantage, packMate))], cost: [oncePerTurn], do: [bendDamage({ add })] });
export const sneakAttackTrait = mobSkill({ id: "mob:sneak-attack", name: "Скрытая атака", source: { book: books.srd } }, [
    { of: [bestiary.assassin], parts: [ambushWeapon(d(4, 6))] },
    { of: [bestiary.spy], parts: [ambushWeapon(d(2, 6))] },
]);
export const darkDevotion = mobSkill({ id: "mob:dark-devotion", name: "Тёмная преданность", source: { book: books.srd, page: 398 } }, [{ of: [bestiary.cultist, bestiary.cultFanatic], parts: [passive("Тёмная преданность", [adv(stats.saves, saveAgainst(conditions.charmed, conditions.frightened))])] }]);
export const brave = mobSkill({ id: "mob:brave", name: "Храбрость", source: { book: books.srd } }, [{ of: [bestiary.gladiator, bestiary.knight], parts: [passive("Храбрость", [adv(stats.saves, saveAgainst(conditions.frightened))])] }]);
const holyStrikes = buff({ id: "mob:divine-eminence", name: "Божественное превосходство", nature: "magic", parts: [
        { name: "Освящённый удар", how: auto, on: on.damage(bearer, other, blowIs(blows.melee, blows.weapon)),
            do: [bendDamage({ add: sum(d(3, 6), above(1, d(1, 6))), type: radiant })] },
    ] });
export const divineEminence = mobSkill({ id: "mob:divine-eminence", name: "Божественное превосходство", source: { book: books.srd, page: 401 } }, [{ of: [bestiary.priest], parts: [{ name: "Освятить оружие", how: bonus, cost: [slotFrom()], do: [apply(holyStrikes, untilTurnEnd(me))] }] }]);
export const cunningActionTrait = mobSkill({ id: "mob:cunning-action", name: "Хитрое действие", source: { book: books.srd, page: 402 } }, [{ of: [bestiary.spy], parts: [{ name: "Хитрое действие", how: bonus, do: [again([acts.dash, acts.disengage, acts.hide])] }] }]);
