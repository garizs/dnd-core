// Действия мобов. Одно умение — одна запись, у каждого существа свои числа.
import { able, acid, acrossPlanes, action, active, actor, acts, adv, again, any, anyone, apply, area, around, asLong, at, atDistance, atNight, attack, attacked, attempt, audible, auto, awareOf, away, ban, bearer, being, bendDamage, bendRoll, beside, bestiary, better, beyond, blow, blowIs, blows, bludgeoning, bonus, books, breakFree, breathesIn, buff, canSpeak, carried, carriedBy, carries, causedBy, cha, chance, changedForm, choice, chosen, cold, con, concentration, conditions, cone, contest, control, creature, cylinder, d, damage, damageIs, dark, days, dead, dealt, dealtThisTurn, debuff, dex, diedWithin, dis, dismiss, droppedBy, each, eitherAt, end, endThis, everyoneIn, exists, feet, fire, fits, flammable, foe, forever, form, free, friends, grapples, ground, half, has, heal, hears, heldInHandBy, helper, hemisphere, holder, holding, hours, hpFrom, hpIs, hpUpTo, ignore, immuneDamage, immuneTo, inWater, inside, int, intact, isArmor, isEvil, isKind, isObject, isOne, isShield, isSide, isTree, isType, isWeapon, item, itemStep, jumpedAtLeast, kill, kinds, later, legendary, lightning, line, lit, lose, loseHp, magicHealing, maintains, master, maxHpUpTo, me, mine, minus, minutes, mobSkill, mobText, move, must, myTurn, necrotic, noFreeSpace, not, num, numberFrom, object, obscured, of, on, onPlane, oneOf, only, option, order, origin, other, passive, pause, pickBy, pickOne, piercing, place, placed, point, poison, pool, poolIs, poolLeft, psychic, radiant, reaction, recharge, recordRoll, reliesOn, resist, retainStats, rockLike, roomFor, rounds, same, samePlane, save, saveAgainst, saveEnds, say, scoreUpTo, sees, setTo, shift, sizeFrom, sizeUpTo, sizes, skills, slashing, sooner, source, speedSet, speedTimes, spellIs, spend, sphere, stabilize, stats, stop, str, sum, summon, summoned, summonedBy, target, telepathy, tell, test, thunder, times, totalCover, totalFrom, transform, turnOf, types, understands, underwater, untilActionEnd, untilLongRest, untilNextEnd, untilNextStart, untilShortRest, untilTurnEnd, useUp, uses, usesAbility, victim, violentlyKilled, wall, when, willing, wis, withAdvantage, within, worn, worse, zone } from "../kit/index.js";
import { holyWaterFlask } from "../spells/level1.js";
import { natureClub } from "../spells/level0.js";
// Бонус и урон из карточки уже включают характеристики и постоянные свойства.
const afterTurn = (n) => ({ how: free, on: on.turnEnd(other), cost: [legendary(n)] });
const escaped = (dc) => breakFree(action, test([skills.athletics, skills.acrobatics], dc));
const mobGrip = (id, dc, reach, extra = [conditions.restrained], parts = [], mods = []) => debuff({ id: "mob:grip-" + id, name: "Схвачен", with: [conditions.grappled, ...extra], needs: [able(source), within(reach, bearer, source)], mods, parts: [escaped(dc), ...parts] });
const availableGrip = (grip, count = 1) => any(mine(grip), not(beside(Infinity, me, other, { which: [mine(grip)], min: count })));
const creatureHit = (...steps) => when([not(isObject(target))], steps);
const livingHit = (...steps) => when([not(isObject(target)), not(isType(target, types.construct, types.undead))], steps);
const tripOnHit = (dc, ...more) => creatureHit(attempt(save(str, dc, { against: [conditions.prone] }), [...more, apply(conditions.prone)]));
const remorhazJaws = mobGrip("remorhaz", 17, 10), tarrasqueJaws = mobGrip("tarrasque", 20, 10);
const inJaws = (jaws, hit, reach, hurt, dc, size, extra = []) => {
    const grip = typeof jaws === "string" ? mobGrip(jaws, dc, reach) : jaws;
    return blow("Укус", "melee", hit, reach, [[hurt, piercing], ...extra], [when([not(isObject(target)), ...(size ? [sizeUpTo(target, size)] : [])], [apply(grip)])], { at: creature(reach, other, { if: [availableGrip(grip)] }) });
};
const poisonSave = (dc, halfOnSave = false) => save(con, dc, { against: [conditions.poisoned, poison], ...(halfOnSave ? { half: true } : {}) });
const paralyzingVenom = debuff({ id: "mob:paralyzing-venom", name: "Парализующий яд", nature: "poison", with: [conditions.poisoned], also: [conditions.paralyzed] });
const venomHit = (dc, n, halfOnSave = true, paralyze = false) => attempt(poisonSave(dc, halfOnSave), [damage(n, poison, { flat: true })], undefined, paralyze ? { anyway: [when([hpIs(target, "zero"), droppedBy(poison)], [stabilize(), apply(paralyzingVenom, hours(1))])] } : {});
const venomBite = (hit, reach, hurt, dc, n, halfOnSave = true, paralyze = false) => blow("Укус", "melee", hit, reach, [[hurt, piercing]], [venomHit(dc, n, halfOnSave, paralyze)]);
const contagiousBite = (animal, hit, hurt, dc) => blow("Укус", "melee", hit, 5, [[hurt, piercing]], [when([isType(target, types.humanoid)], [attempt(save(con, dc), [apply(debuff({ id: "mob:curse-" + animal.id, name: "Ликантропия: " + animal.name, nature: "curse" }), forever)])])]);
const lessMaxHp = (id) => debuff({ id, name: "Снижен максимум хитов", stacks: Infinity, mods: [num(stats.maxHp, times(-1, of("stacks")))] });
const drainMax = (id, lasts, ...extra) => [apply(lessMaxHp(id), lasts, { stacks: of("dealt") }), when([maxHpUpTo(target, 0)], [kill("dead"), ...extra])];
const vampireDrain = lessMaxHp("mob:vampire-bite"), kissDrain = lessMaxHp("mob:draining-kiss");
const moistSkin = buff({ id: "mob:moist-skin", name: "Влажная кожа" });
const abolethDisease = debuff({ id: "mob:slimy-skin", name: "Болезнь аболета", nature: "disease", minCureLevel: 6,
    mods: [ban(["heal"], undefined, not(underwater(bearer)))],
    parts: [
        { name: "Увлажнить кожу", how: auto, on: on.doused(bearer), at: at(bearer), do: [apply(moistSkin, minutes(10))] },
        { name: "Пересыхание", how: auto, on: on.every(minutes(10)), needs: [not(inWater(bearer)), not(active(moistSkin, bearer))], at: at(bearer), do: [damage(d(1, 12), acid)] },
    ] });
const abolethIncubation = debuff({ id: "mob:aboleth-incubation", name: "Заражение", nature: "disease",
    parts: [{ name: "Болезнь аболета", how: auto, on: on.passed(minutes(1)), at: at(bearer), do: [apply(abolethDisease, forever, { source }), endThis] }] });
const krakenGrip = mobGrip("kraken", 18, 30), otyughGrip = mobGrip("otyugh", 13, 10);
// Для увеличенного дуэргара на карточке есть удары уже с удвоенными костями.
const duergarLarge = buff({ id: "mob:duergar-large", name: "Увеличен", nature: "magic",
    mods: [setTo(stats.size, sizes.large.step, fits(bearer, sizes.large)), adv(stats.check(str)), adv(stats.save(str))] });
export const tentacle = mobSkill({ id: "mob:tentacle", name: "Щупальце", source: { book: books.srd } }, [
    { of: [bestiary.aboleth], parts: [blow("Щупальце", "melee", 9, 10, [[sum(d(2, 6), 5), bludgeoning]], [creatureHit(attempt(save(con, 14, { against: ["disease"] }), [apply(abolethIncubation)]))])] },
    { of: [bestiary.kraken], parts: [blow("Щупальце", "melee", 17, 30, [[sum(d(3, 6), 10), bludgeoning]], [creatureHit(when([availableGrip(krakenGrip, 10)], [apply(krakenGrip)]))])] },
    { of: [bestiary.otyugh], parts: [blow("Щупальце", "melee", 6, 10, [[sum(d(1, 8), 3), bludgeoning], [d(1, 8), piercing]], [creatureHit(when([sizeUpTo(target, sizes.medium), availableGrip(otyughGrip, 2)], [apply(otyughGrip)]))])] },
]);
const marilithTail = mobGrip("marilith", 19, 10), salamanderTail = mobGrip("salamander", 14, 10);
const grippingTail = (grip, hit, hurt, maxSize) => blow("Хвост", "melee", hit, 10, hurt, [creatureHit(when(maxSize ? [sizeUpTo(target, maxSize)] : [], [apply(grip)]))], { at: creature(10, other, { if: [availableGrip(grip)] }), check: attack("melee", "weapon", { total: hit, hits: [mine(grip)] }) });
const hornWound = (id, dc, count, medicine) => {
    const wound = debuff({ id: "mob:infernal-wound-" + id, name: "Инфернальная рана", stacks: Infinity, ends: [on.healed(bearer, anyone, magicHealing)],
        parts: [
            { name: "Кровотечение", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [loseHp(d(times(count, of("stacks")), 6))] },
            { ...breakFree(action, test(skills.medicine, medicine), { helpers: 5 }), name: "Остановить кровь" },
        ] });
    return livingHit(when([active(wound, target)], [apply(wound)], [attempt(save(con, dc), [apply(wound)])]));
};
export const tail = mobSkill({ id: "mob:tail", name: "Хвост", source: { book: books.srd } }, [
    { of: [bestiary.marilith], parts: [grippingTail(marilithTail, 9, [[sum(d(2, 10), 4), bludgeoning]], sizes.medium)] },
    { of: [bestiary.hornedDevil], parts: [blow("Хвост", "melee", 10, 10, [[sum(d(1, 8), 6), piercing]], [hornWound("horn", 17, 3, 12)])] },
    { of: [bestiary.dragonTurtle], parts: [blow("Хвост", "melee", 13, 15, [[sum(d(3, 12), 7), bludgeoning]], [tripOnHit(20, move("push", 10))])] },
    { of: [bestiary.salamander], parts: [grippingTail(salamanderTail, 7, [[sum(d(2, 6), 4), bludgeoning], [d(2, 6), fire]])] },
    { of: [bestiary.tarrasque], parts: [blow("Хвост", "melee", 19, 20, [[sum(d(4, 6), 10), bludgeoning]], [tripOnHit(20)])] },
    { of: [bestiary.giantCrocodile], parts: [blow("Хвост", "melee", 8, 10, [[sum(d(2, 8), 5), bludgeoning]], [tripOnHit(16)], { at: creature(10, other, { if: [not(grapples(me, target))] }) })] },
    { of: [bestiary.aboleth], parts: [blow("Хвост", "melee", 9, 10, [[sum(d(3, 6), 5), bludgeoning]])] },
    { of: [bestiary.cloaker], parts: [blow("Хвост", "melee", 6, 10, [[sum(d(1, 8), 3), slashing]])] },
    { of: [bestiary.barbedDevil], parts: [blow("Хвост", "melee", 6, 5, [[sum(d(2, 6), 3), piercing]])] },
    { of: [bestiary.iceDevil], parts: [blow("Хвост", "melee", 10, 10, [[sum(d(2, 6), 5), bludgeoning], [d(3, 6), cold]])] },
    { of: [bestiary.pitFiend], parts: [blow("Хвост", "melee", 14, 10, [[sum(d(3, 10), 8), bludgeoning]])] },
    { of: [bestiary.tyrannosaurusRex], parts: [blow("Хвост", "melee", 10, 10, [[sum(d(3, 8), 7), bludgeoning]])] },
    { of: [bestiary.ancientBlackDragon, bestiary.ancientGreenDragon, bestiary.ancientCopperDragon], parts: [blow("Хвост", "melee", 15, 20, [[sum(d(2, 8), 8), bludgeoning]])] },
    { of: [bestiary.adultBlackDragon, bestiary.adultGreenDragon, bestiary.adultWhiteDragon, bestiary.adultBrassDragon, bestiary.adultCopperDragon], parts: [blow("Хвост", "melee", 11, 15, [[sum(d(2, 8), 6), bludgeoning]])] },
    { of: [bestiary.ancientBlueDragon, bestiary.ancientBronzeDragon], parts: [blow("Хвост", "melee", 16, 20, [[sum(d(2, 8), 9), bludgeoning]])] },
    { of: [bestiary.adultBlueDragon, bestiary.adultBronzeDragon], parts: [blow("Хвост", "melee", 12, 15, [[sum(d(2, 8), 7), bludgeoning]])] },
    { of: [bestiary.ancientRedDragon, bestiary.ancientGoldDragon, bestiary.ancientSilverDragon], parts: [blow("Хвост", "melee", 17, 20, [[sum(d(2, 8), 10), bludgeoning]])] },
    { of: [bestiary.adultRedDragon, bestiary.adultGoldDragon], parts: [blow("Хвост", "melee", 14, 15, [[sum(d(2, 8), 8), bludgeoning]])] },
    { of: [bestiary.ancientWhiteDragon, bestiary.ancientBrassDragon], parts: [blow("Хвост", "melee", 14, 20, [[sum(d(2, 8), 8), bludgeoning]])] },
    { of: [bestiary.adultSilverDragon], parts: [blow("Хвост", "melee", 13, 15, [[sum(d(2, 8), 8), bludgeoning]])] },
]);
const enslavementSave = save(wis, 14, { magic: true, against: [conditions.charmed] });
const enslavement = debuff({ id: "mob:enslaved", name: "Порабощение", nature: "magic", with: [conditions.charmed],
    needs: [samePlane(bearer, source), not(dead(source))], mods: [control("rule", { of: source }), ban(["reaction"]), telepathy(source, "plane")],
    parts: [
        { ...saveEnds(enslavementSave, on.hurt(bearer)), how: free },
        { name: "Сбросить порабощение", how: free, cost: [uses(1, "day")], needs: [atDistance(5280, bearer, source)], at: at(bearer), check: enslavementSave, orElse: [endThis] },
    ] });
export const enslave = mobSkill({ id: "mob:enslave", name: "Порабощение", source: { book: books.srd, page: 261 } }, [{ of: [bestiary.aboleth], parts: [{ name: "Порабощение", how: action, cost: [uses(3, "day")], at: creature(30, other, { sees: true }), check: enslavementSave, do: [apply(enslavement, forever)] }] }]);
export const legendDetect = mobSkill({ id: "mob:legend-detect", name: "Обнаружение", source: { book: books.srd } }, [{ of: [bestiary.aboleth, bestiary.ancientBlackDragon, bestiary.adultBlackDragon, bestiary.ancientBlueDragon, bestiary.adultBlueDragon, bestiary.ancientGreenDragon, bestiary.adultGreenDragon, bestiary.ancientRedDragon, bestiary.adultRedDragon, bestiary.ancientWhiteDragon, bestiary.adultWhiteDragon, bestiary.ancientBrassDragon, bestiary.adultBrassDragon, bestiary.ancientBronzeDragon, bestiary.adultBronzeDragon, bestiary.ancientCopperDragon, bestiary.adultCopperDragon, bestiary.ancientGoldDragon, bestiary.adultGoldDragon, bestiary.ancientSilverDragon, bestiary.adultSilverDragon], parts: [{ name: "Обнаружение", ...afterTurn(1), do: [again(acts.check, { picks: [skills.perception] })] }] }]);
export const legendTailSwipe = mobSkill({ id: "mob:legend-tail-swipe", name: "Взмах хвостом", source: { book: books.srd, page: 261 } }, [{ of: [bestiary.aboleth], parts: [{ name: "Взмах хвостом", ...afterTurn(1), do: [again(tail)] }] }]);
export const legendPsychicDrain = mobSkill({ id: "mob:legend-psychic-drain", name: "Психический слив", source: { book: books.srd, page: 261 } }, [{ of: [bestiary.aboleth], parts: [{ name: "Психический слив", ...afterTurn(2), at: creature("any", other, { if: [mine(conditions.charmed)] }), do: [damage(d(3, 6), psychic), heal(of("dealt"), { to: me })] }] }]);
export const mace = mobSkill({ id: "mob:mace", name: "Булава", source: { book: books.srd } }, [
    { of: [bestiary.deva], parts: [blow("Булава", "melee", 8, 5, [[sum(d(1, 6), 4), bludgeoning], [d(4, 8), radiant]])] },
    { of: [bestiary.pitFiend], parts: [blow("Булава", "melee", 14, 10, [[sum(d(2, 6), 8), bludgeoning], [d(6, 6), fire]])] },
    { of: [bestiary.priest], parts: [blow("Булава", "melee", 2, 5, [[d(1, 6), bludgeoning]])] },
    { of: [bestiary.thug], parts: [blow("Булава", "melee", 4, 5, [[sum(d(1, 6), 2), bludgeoning]])] },
]);
const mobTouch = (n, add, perDay, angel = true) => ({ name: "Целительное касание", how: action, at: creature("touch", other), cost: [uses(perDay, "day")],
    do: [heal(sum(d(n, 8), add)), end("disease"), end("poison"), ...(angel ? [end("curse"), end([conditions.blinded, conditions.deafened])] : [])] });
export const healingTouch = mobSkill({ id: "mob:healing-touch", name: "Целительное касание", source: { book: books.srd } }, [
    { of: [bestiary.deva], parts: [mobTouch(4, 2, 3)] },
    { of: [bestiary.planetar], parts: [mobTouch(6, 3, 4)] },
    { of: [bestiary.solar], parts: [mobTouch(8, 4, 4)] },
    { of: [bestiary.unicorn], parts: [mobTouch(2, 2, 3, false)] },
]);
export const changeShape = mobSkill({ id: "mob:change-shape", name: "Изменение облика", source: { book: books.srd } }, [{ of: [bestiary.deva, bestiary.couatl, bestiary.ancientBrassDragon, bestiary.ancientBronzeDragon, bestiary.adultBronzeDragon, bestiary.ancientCopperDragon, bestiary.ancientGoldDragon, bestiary.adultGoldDragon, bestiary.ancientSilverDragon, bestiary.adultSilverDragon, bestiary.werebear, bestiary.wereboar, bestiary.wererat, bestiary.weretiger, bestiary.werewolf, bestiary.vampire, bestiary.nightHag, bestiary.oni], parts: [
            { name: "Изменение облика", how: action, at: at(me), do: [transform("offered")] },
            { name: "Истинный облик", how: action, at: at(me), needs: [changedForm(me)], do: [end("form")] },
            { name: "Истинный облик", how: auto, on: on.died(me), at: at(me), needs: [changedForm(me)], do: [end("form")] },
        ] }]);
const hoveringSword = being({ id: "mob:hovering-sword", name: "Летающий меч", bodiless: true, speed: { fly: 50 } });
export const greatsword = mobSkill({ id: "mob:greatsword", name: "Двуручный меч", source: { book: books.srd } }, [
    { of: [bestiary.planetar], parts: [blow("Двуручный меч", "melee", 12, 5, [[sum(d(4, 6), 7), slashing], [d(5, 8), radiant]])] },
    { of: [bestiary.solar], parts: [blow("Двуручный меч", "melee", 15, 5, [[sum(d(4, 6), 8), slashing], [d(6, 8), radiant]], [], { needs: [not(exists(hoveringSword))] })] },
    { of: [bestiary.fireGiant], parts: [blow("Двуручный меч", "melee", 11, 10, [[sum(d(6, 6), 7), slashing]])] },
    { of: [bestiary.stormGiant], parts: [blow("Двуручный меч", "melee", 14, 10, [[sum(d(6, 6), 9), slashing]])] },
    { of: [bestiary.knight], parts: [blow("Двуручный меч", "melee", 5, 5, [[sum(d(2, 6), 3), slashing]])] },
]);
export const slayingLongbow = mobSkill({ id: "mob:slaying-longbow", name: "Смертоносный длинный лук", source: { book: books.srd, page: 262 } }, [{ of: [bestiary.solar], parts: [blow("Смертоносный длинный лук", "ranged", 13, [150, 600], [[sum(d(2, 8), 6), piercing], [d(6, 8), radiant]], [creatureHit(when([hpUpTo(target, 100)], [attempt(save(con, 15), [kill("dead")])]))])] }]);
export const flyingSword = mobSkill({ id: "mob:flying-sword", name: "Летающий меч", source: { book: books.srd, page: 262 } }, [{ of: [bestiary.solar], parts: [
            { name: "Летающий меч", how: action, needs: [not(exists(hoveringSword))], at: point(5, { free: true }), do: [summon(hoveringSword, { turn: "none", under: "me", range: 5, single: true, heldBy: me, ends: [on.died(me)] })] },
            { name: "Приказ мечу", how: bonus, needs: [exists(hoveringSword), sees(me, summoned)], do: [move("slide", 50, { to: summoned }), pickOne({ option: option("sword-attack", "Удар"), do: [again(greatsword, { who: summoned, at: creature(5, other, { of: summoned }) })] }, { option: option("sword-return", "В руки"), do: [dismiss(hoveringSword)] })] },
        ] }]);
export const legendSearingBurst = mobSkill({ id: "mob:legend-searing-burst", name: "Палящая вспышка", source: { book: books.srd, page: 262 } }, [{ of: [bestiary.solar], parts: [{ name: "Палящая вспышка", ...afterTurn(2), at: around(10, chosen), check: save(dex, 23, { half: true, magic: true, against: [fire, radiant] }), do: [damage(d(4, 6), fire, { magic: true }), damage(d(4, 6), radiant, { magic: true })] }] }]);
export const legendBlindingGaze = mobSkill({ id: "mob:legend-blinding-gaze", name: "Ослепляющий взор", source: { book: books.srd, page: 262 } }, [{ of: [bestiary.solar], parts: [{ name: "Ослепляющий взор", ...afterTurn(3), at: creature(30, other, { sees: true, if: [sees(target, me)] }), check: save(con, 15, { against: [conditions.blinded] }), do: [apply(conditions.blinded, forever)] }] }]);
export const slam = mobSkill({ id: "mob:slam", name: "Удар", source: { book: books.srd } }, [
    { of: [bestiary.clayGolem], parts: [blow("Удар", "melee", 8, 5, [[sum(d(2, 10), 5), bludgeoning]], [creatureHit(attempt(save(con, 15), drainMax("mob:clay-slam", forever)))])] },
    { of: [bestiary.animatedArmor], parts: [blow("Удар", "melee", 4, 5, [[sum(d(1, 6), 2), bludgeoning]])] },
    { of: [bestiary.doppelganger], parts: [blow("Удар", "melee", 6, 5, [[sum(d(1, 6), 4), bludgeoning]])] },
    { of: [bestiary.airElemental], parts: [blow("Удар", "melee", 8, 5, [[sum(d(2, 8), 5), bludgeoning]])] },
    { of: [bestiary.earthElemental], parts: [blow("Удар", "melee", 8, 10, [[sum(d(2, 8), 5), bludgeoning]])] },
    { of: [bestiary.waterElemental, bestiary.fleshGolem, bestiary.shamblingMound], parts: [blow("Удар", "melee", 7, 5, [[sum(d(2, 8), 4), bludgeoning]])] },
    { of: [bestiary.ironGolem], parts: [blow("Удар", "melee", 13, 5, [[sum(d(3, 8), 7), bludgeoning]])] },
    { of: [bestiary.stoneGolem], parts: [blow("Удар", "melee", 10, 5, [[sum(d(3, 8), 6), bludgeoning]])] },
    { of: [bestiary.invisibleStalker], parts: [blow("Удар", "melee", 6, 5, [[sum(d(2, 6), 3), bludgeoning]])] },
    { of: [bestiary.treant], parts: [blow("Удар", "melee", 10, 5, [[sum(d(3, 6), 6), bludgeoning]])] },
    { of: [bestiary.zombie], parts: [blow("Удар", "melee", 3, 5, [[sum(d(1, 6), 1), bludgeoning]])] },
    { of: [bestiary.awakenedTree], parts: [blow("Удар", "melee", 6, 10, [[sum(d(3, 6), 4), bludgeoning]])] },
]);
const versatileBlow = (name, hit, one, two, type, extra = [], needs) => blow(name, "melee", hit, 5, [], [
    when([blowIs(blows.twoHanded)], [damage(two, type)], [damage(one, type)]),
    ...extra.map(([n, t]) => damage(n, t)),
], needs ? { needs } : {});
const versatileLongsword = (hit, add, ...extra) => versatileBlow("Длинный меч", hit, sum(d(1, 8), add), sum(d(1, 10), add), slashing, extra);
export const longsword = mobSkill({ id: "mob:longsword", name: "Длинный меч", source: { book: books.srd } }, [
    { of: [bestiary.balor], parts: [blow("Длинный меч", "melee", 14, 10, [[sum(d(3, 8), 8), slashing], [d(3, 8), lightning]], [], { check: attack("melee", "weapon", { total: 14, critDice: 3 }) })] },
    { of: [bestiary.flyingSword], parts: [blow("Длинный меч", "melee", 3, 5, [[sum(d(1, 8), 1), slashing]])] },
    { of: [bestiary.hobgoblin], parts: [versatileLongsword(3, 1)] },
    { of: [bestiary.marilith], parts: [blow("Длинный меч", "melee", 9, 5, [[sum(d(2, 8), 4), slashing]])] },
    { of: [bestiary.erinyes], parts: [versatileLongsword(8, 4, [d(3, 8), poison])] },
    { of: [bestiary.drider], parts: [versatileLongsword(6, 3)] },
    { of: [bestiary.halfRedDragonVeteran, bestiary.veteran], parts: [versatileLongsword(5, 3)] },
    { of: [bestiary.sprite], parts: [blow("Длинный меч", "melee", 2, 5, [[1, slashing]])] },
    { of: [bestiary.wight], parts: [versatileLongsword(4, 2)] },
]);
const rugGrip = mobGrip("rug", 13, 5, [conditions.restrained, conditions.blinded], [
    { name: "Удушение", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(sum(d(2, 6), 3), bludgeoning)] },
], [ban(["breathe"])]);
export const smother = mobSkill({ id: "mob:smother", name: "Удушение", source: { book: books.srd, page: 264 } }, [{ of: [bestiary.rugOfSmothering], parts: [blow("Удушение", "melee", 5, 5, [], [apply(rugGrip)], { at: creature(5, other, { if: [sizeUpTo(target, sizes.medium), availableGrip(rugGrip)] }) })] }]);
const ankhegGrip = mobGrip("ankheg", 13, 5, []);
const clung = debuff({ id: "mob:cloaker-clinging", name: "Прикреплённый плащевик", single: true,
    parts: [
        { ...breakFree(action, test(str, 16), { helpers: 5 }), name: "Отсоединить" },
        { name: "Отцепиться", how: free, by: source, cost: [feet(5)], do: [endThis] },
    ] });
const cloakedHead = debuff({ id: "mob:cloaked-head", name: "Голова накрыта", needs: [active(clung, bearer)],
    with: [conditions.blinded], mods: [ban(["breathe"])] });
const clingingBite = (grip, total) => ({
    at: creature(5, other, { if: [availableGrip(grip)] }), check: attack("melee", "weapon", { total, edges: [better(mine(grip))] })
});
const cockatriceSave = save(con, 11, { magic: true, against: [conditions.petrified] });
const cockatriceStone = debuff({ id: "mob:cockatrice-stone", name: "Окаменение", with: [conditions.restrained], nature: "magic",
    parts: [{ name: "Окаменение", how: auto, on: on.turnStart(bearer), do: [
                later(on.turnEnd(bearer), attempt(cockatriceSave, [apply(conditions.petrified, hours(24), { source })], [], { at: at(bearer) }), endThis)
            ] }] });
const couatlVenom = debuff({ id: "mob:couatl-venom", name: "Яд коатля", nature: "poison", with: [conditions.poisoned] });
const couatlSleep = debuff({ id: "mob:couatl-sleep", name: "Сон", with: [conditions.unconscious], needs: [active(couatlVenom, bearer)],
    parts: [{ name: "Разбудить", how: action, by: helper, helpers: 5, do: [endThis] }] });
const pitVenom = debuff({ id: "mob:pit-venom", name: "Яд исчадия преисподней", nature: "poison", with: [conditions.poisoned],
    mods: [ban(["heal"])], parts: [
        { name: "Яд", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(d(6, 6), poison)] },
        saveEnds(poisonSave(21), on.turnEnd(bearer)),
    ] });
const lastingPoison = (dc, id) => debuff({ id: "mob:" + id, name: "Отравление", nature: "poison",
    with: [conditions.poisoned], parts: [saveEnds(poisonSave(dc), on.turnEnd(bearer))] });
const sleepingVenom = debuff({ id: "mob:sleeping-venom", name: "Снотворный яд", nature: "poison", with: [conditions.poisoned], also: [conditions.unconscious] });
const illnessBite = (id, total, hurt, dc, endsOnSave) => {
    const check = save(con, dc, { against: ["disease"] });
    const lost = debuff({ id: "mob:" + id + "-lost", name: "Истощение от болезни", nature: "disease", stacks: Infinity,
        mods: [num(stats.maxHp, times(-1, of("stacks")))] });
    const disease = debuff({ id: "mob:" + id + "-illness", name: "Болезнь", nature: "disease", with: [conditions.poisoned], parts: [
            { name: "Развитие болезни", how: auto, on: on.every(hours(24)), at: at(bearer), check,
                do: [apply(lost, forever, { stacks: d(1, 10), source }), when([maxHpUpTo(bearer, 0)], [kill("dead")])],
                ...(endsOnSave ? { orElse: [end([lost]), endThis] } : {}) },
        ] });
    return blow("Укус", "melee", total, 5, [[hurt, piercing]], [creatureHit(attempt(check, [apply(disease, forever)]))]);
};
const vampireCharmSave = save(wis, 17, { magic: true, against: [conditions.charmed] });
const vampireCharm = debuff({ id: "mob:vampire-charm", name: "Очарован вампиром", nature: "magic", with: [conditions.charmed],
    needs: [not(dead(source)), samePlane(bearer, source)], parts: [
        { ...saveEnds(vampireCharmSave, on.hurtBy(friends, bearer)), how: free },
        { name: "Прекратить очарование", how: bonus, by: source, do: [endThis] },
    ] });
const bloodBite = (total, add, dice, raises) => {
    const rise = later(on.night(bearer), when([dead(bearer), say("Тело погребено")], [summon(bestiary.vampireSpawn, { turn: "own", under: "me", near: bearer })]));
    return blow("Укус", "melee", total, 5, [[sum(d(1, 6), add), piercing]], [
        damage(d(dice, 6), necrotic), apply(vampireDrain, untilLongRest, { stacks: dealt(necrotic) }), heal(dealt(necrotic), { to: me }),
        when([maxHpUpTo(target, 0)], [kill("dead"), ...(raises ? [when([isType(target, types.humanoid)], [rise])] : [])]),
    ], { at: creature(5, other, { if: [any(willing(target), grapples(me, target), not(able(target)), active(conditions.restrained, target), ...(raises ? [mine(vampireCharm)] : []))] }) });
};
const inBelly = debuff({ id: "mob:in-belly", name: "Проглочен", with: [conditions.blinded],
    mods: [has(conditions.restrained, not(dead(source))), carried(source), totalCover] });
const stomach = (id, acidDice, leave, threshold, dc) => debuff({ id: "mob:swallowed-" + id, name: "Проглочен", with: [inBelly], parts: [
        { name: "Кислота", how: auto, on: on.turnStart(source), at: at(bearer), do: [damage(acidDice, acid)] },
        ...(threshold && dc ? [{ name: "Извергнуть", how: auto, on: on.turnEnd(anyone), needs: [numberFrom(dealtThisTurn(bearer, source), threshold)],
                by: source, at: at(source), check: save(con, dc), do: [each(around(0, other, { of: source, if: [mine(inBelly)] }), end(["this"], { to: target, source }), move("beside", 10, { near: source }), apply(conditions.prone))] }] : []),
        { name: "Выбраться", how: free, cost: [feet(leave)], needs: [dead(source)], at: at(bearer), do: [endThis, move("beside", 5, { near: source }), apply(conditions.prone)] },
    ] });
const ingest = (belly) => [end([conditions.grappled], { source: me }), apply(belly)];
export const bite = mobSkill({ id: "mob:bite", name: "Укус", source: { book: books.srd } }, [
    { of: [bestiary.ankheg], parts: [blow("Укус", "melee", 5, 5, [[sum(d(2, 6), 3), slashing], [d(1, 6), acid]], [creatureHit(when([sizeUpTo(target, sizes.large)], [apply(ankhegGrip)]))], clingingBite(ankhegGrip, 5))] },
    { of: [bestiary.cloaker], parts: [blow("Укус", "melee", 6, 5, [[sum(d(2, 6), 3), piercing]], [when([sizeUpTo(target, sizes.large)], [apply(clung), when([withAdvantage], [apply(cloakedHead)])])], clingingBite(clung, 6))] },
    { of: [bestiary.cockatrice], parts: [blow("Укус", "melee", 3, 5, [[sum(d(1, 4), 1), piercing]], [attempt(cockatriceSave, [apply(cockatriceStone)])])] },
    { of: [bestiary.couatl], parts: [blow("Укус", "melee", 8, 5, [[sum(d(1, 6), 5), piercing]], [attempt(poisonSave(13), [apply(couatlVenom, hours(24)), apply(couatlSleep, hours(24))])])] },
    { of: [bestiary.pitFiend], parts: [blow("Укус", "melee", 14, 5, [[sum(d(4, 6), 8), piercing]], [attempt(poisonSave(21), [apply(pitVenom)])])] },
    { of: [bestiary.tyrannosaurusRex], parts: [inJaws("tyrannosaurus", 10, 10, sum(d(4, 12), 7), 17, sizes.medium)] },
    { of: [bestiary.ettercap], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 8), 2), piercing], [d(1, 8), poison]], [attempt(poisonSave(11), [apply(lastingPoison(11, "ettercap"), minutes(1))])])] },
    { of: [bestiary.homunculus], parts: [blow("Укус", "melee", 4, 5, [[1, piercing]], [attempt(poisonSave(10), [when([totalFrom(6)], [apply(conditions.poisoned, minutes(1))], [apply(sleepingVenom, minutes(d(1, 10)))])])])] },
    { of: [bestiary.kraken], parts: [blow("Укус", "melee", 17, 5, [[sum(d(3, 8), 10), piercing]], [
                when([grapples(me, target), sizeUpTo(target, sizes.large)], ingest(stomach("kraken", d(12, 6), 15, 50, 25)))
            ])] },
    { of: [bestiary.werebear], parts: [contagiousBite(bestiary.werebear, 7, sum(d(2, 10), 4), 14)] },
    { of: [bestiary.wererat], parts: [contagiousBite(bestiary.wererat, 4, sum(d(1, 4), 2), 11)] },
    { of: [bestiary.weretiger], parts: [contagiousBite(bestiary.weretiger, 5, sum(d(1, 10), 3), 13)] },
    { of: [bestiary.werewolf], parts: [contagiousBite(bestiary.werewolf, 4, sum(d(1, 8), 2), 12)] },
    { of: [bestiary.guardianNaga], parts: [venomBite(8, 10, sum(d(1, 8), 4), 15, d(10, 8))] },
    { of: [bestiary.spiritNaga], parts: [venomBite(7, 10, sum(d(1, 6), 4), 13, d(7, 8))] },
    { of: [bestiary.otyugh], parts: [illnessBite("otyugh", 6, sum(d(2, 8), 3), 15, true)] },
    { of: [bestiary.purpleWorm], parts: [blow("Укус", "melee", 9, 10, [[sum(d(3, 8), 9), piercing]], [creatureHit(when([sizeUpTo(target, sizes.large)], [attempt(save(dex, 19), [apply(stomach("purple-worm", d(6, 6), 20, 30, 21))])]))])] },
    { of: [bestiary.remorhaz], parts: [inJaws(remorhazJaws, 11, 10, sum(d(6, 10), 7), 17, undefined, [[d(3, 6), fire]])] },
    { of: [bestiary.tarrasque], parts: [inJaws(tarrasqueJaws, 19, 10, sum(d(4, 12), 10), 20)] },
    { of: [bestiary.vampire], parts: [bloodBite(9, 4, 3, true)] },
    { of: [bestiary.vampireSpawn], parts: [bloodBite(6, 3, 2, false)] },
    { of: [bestiary.crocodile], parts: [inJaws("crocodile", 4, 5, sum(d(1, 10), 2), 12)] },
    { of: [bestiary.deathDog], parts: [illnessBite("death-dog", 4, sum(d(1, 6), 2), 12, false)] },
    { of: [bestiary.direWolf, bestiary.worg], parts: [blow("Укус", "melee", 5, 5, [[sum(d(2, 6), 3), piercing]], [tripOnHit(13)])] },
    { of: [bestiary.giantCentipede], parts: [venomBite(4, 5, sum(d(1, 4), 2), 11, d(3, 6), false, true)] },
    { of: [bestiary.giantCrocodile], parts: [inJaws("giant-crocodile", 8, 5, sum(d(3, 10), 5), 16)] },
    { of: [bestiary.giantFrog], parts: [inJaws("giant-frog", 3, 5, sum(d(1, 6), 1), 11)] },
    { of: [bestiary.giantPoisonousSnake], parts: [venomBite(6, 10, sum(d(1, 4), 4), 11, d(3, 6))] },
    { of: [bestiary.giantSpider], parts: [venomBite(5, 5, sum(d(1, 8), 3), 11, d(2, 8), true, true)] },
    { of: [bestiary.giantToad], parts: [inJaws("giant-toad", 4, 5, sum(d(1, 10), 2), 13, undefined, [[d(1, 10), poison]])] },
    { of: [bestiary.giantWolfSpider], parts: [venomBite(3, 5, sum(d(1, 6), 1), 11, d(2, 6), true, true)] },
    { of: [bestiary.mastiff], parts: [blow("Укус", "melee", 3, 5, [[sum(d(1, 6), 1), piercing]], [tripOnHit(11)])] },
    { of: [bestiary.phaseSpider], parts: [venomBite(4, 5, sum(d(1, 10), 2), 11, d(4, 8), true, true)] },
    { of: [bestiary.poisonousSnake], parts: [venomBite(5, 5, 1, 10, d(2, 4))] },
    { of: [bestiary.spider], parts: [venomBite(4, 5, 1, 9, d(1, 4), false)] },
    { of: [bestiary.winterWolf], parts: [blow("Укус", "melee", 6, 5, [[sum(d(2, 6), 4), piercing]], [tripOnHit(14)])] },
    { of: [bestiary.wolf], parts: [blow("Укус", "melee", 4, 5, [[sum(d(2, 4), 2), piercing]], [tripOnHit(11)])] },
    { of: [bestiary.basilisk], parts: [blow("Укус", "melee", 5, 5, [[sum(d(2, 6), 3), piercing], [d(2, 6), poison]])] },
    { of: [bestiary.behir], parts: [blow("Укус", "melee", 10, 10, [[sum(d(3, 10), 6), piercing]])] },
    { of: [bestiary.bulette], parts: [blow("Укус", "melee", 7, 5, [[sum(d(4, 12), 4), piercing]])] },
    { of: [bestiary.chimera], parts: [blow("Укус", "melee", 7, 5, [[sum(d(2, 6), 4), piercing]])] },
    { of: [bestiary.dretch, bestiary.hyena], parts: [blow("Укус", "melee", 2, 5, [[d(1, 6), piercing]])] },
    { of: [bestiary.hezrou], parts: [blow("Укус", "melee", 7, 5, [[sum(d(2, 10), 4), piercing]])] },
    { of: [bestiary.nalfeshnee], parts: [blow("Укус", "melee", 10, 5, [[sum(d(5, 10), 5), piercing]])] },
    { of: [bestiary.iceDevil], parts: [blow("Укус", "melee", 10, 5, [[sum(d(2, 6), 5), piercing], [d(3, 6), cold]])] },
    { of: [bestiary.plesiosaurus], parts: [blow("Укус", "melee", 6, 10, [[sum(d(3, 6), 4), piercing]])] },
    { of: [bestiary.ancientBlackDragon], parts: [blow("Укус", "melee", 15, 15, [[sum(d(2, 10), 8), piercing], [d(2, 8), acid]])] },
    { of: [bestiary.adultBlackDragon], parts: [blow("Укус", "melee", 11, 10, [[sum(d(2, 10), 6), piercing], [d(1, 8), acid]])] },
    { of: [bestiary.youngBlackDragon], parts: [blow("Укус", "melee", 7, 10, [[sum(d(2, 10), 4), piercing], [d(1, 8), acid]])] },
    { of: [bestiary.blackDragonWyrmling], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 10), 2), piercing], [d(1, 4), acid]])] },
    { of: [bestiary.ancientBlueDragon], parts: [blow("Укус", "melee", 16, 15, [[sum(d(2, 10), 9), piercing], [d(2, 10), lightning]])] },
    { of: [bestiary.adultBlueDragon], parts: [blow("Укус", "melee", 12, 10, [[sum(d(2, 10), 7), piercing], [d(1, 10), lightning]])] },
    { of: [bestiary.youngBlueDragon], parts: [blow("Укус", "melee", 9, 10, [[sum(d(2, 10), 5), piercing], [d(1, 10), lightning]])] },
    { of: [bestiary.blueDragonWyrmling], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 10), 3), piercing], [d(1, 6), lightning]])] },
    { of: [bestiary.ancientGreenDragon], parts: [blow("Укус", "melee", 15, 15, [[sum(d(2, 10), 8), piercing], [d(3, 6), poison]])] },
    { of: [bestiary.adultGreenDragon], parts: [blow("Укус", "melee", 11, 10, [[sum(d(2, 10), 6), piercing], [d(2, 6), poison]])] },
    { of: [bestiary.youngGreenDragon], parts: [blow("Укус", "melee", 7, 10, [[sum(d(2, 10), 4), piercing], [d(2, 6), poison]])] },
    { of: [bestiary.greenDragonWyrmling], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 10), 2), piercing], [d(1, 6), poison]])] },
    { of: [bestiary.ancientRedDragon], parts: [blow("Укус", "melee", 17, 15, [[sum(d(2, 10), 10), piercing], [d(4, 6), fire]])] },
    { of: [bestiary.adultRedDragon], parts: [blow("Укус", "melee", 14, 10, [[sum(d(2, 10), 8), piercing], [d(2, 6), fire]])] },
    { of: [bestiary.youngRedDragon], parts: [blow("Укус", "melee", 10, 10, [[sum(d(2, 10), 6), piercing], [d(1, 6), fire]])] },
    { of: [bestiary.redDragonWyrmling], parts: [blow("Укус", "melee", 6, 5, [[sum(d(1, 10), 4), piercing], [d(1, 6), fire]])] },
    { of: [bestiary.ancientWhiteDragon], parts: [blow("Укус", "melee", 14, 15, [[sum(d(2, 10), 8), piercing], [d(2, 8), cold]])] },
    { of: [bestiary.adultWhiteDragon], parts: [blow("Укус", "melee", 11, 10, [[sum(d(2, 10), 6), piercing], [d(1, 8), cold]])] },
    { of: [bestiary.youngWhiteDragon], parts: [blow("Укус", "melee", 7, 10, [[sum(d(2, 10), 4), piercing], [d(1, 8), cold]])] },
    { of: [bestiary.whiteDragonWyrmling], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 10), 2), piercing], [d(1, 4), cold]])] },
    { of: [bestiary.ancientBrassDragon], parts: [blow("Укус", "melee", 14, 15, [[sum(d(2, 10), 8), piercing]])] },
    { of: [bestiary.adultBrassDragon, bestiary.adultCopperDragon], parts: [blow("Укус", "melee", 11, 10, [[sum(d(2, 10), 6), piercing]])] },
    { of: [bestiary.youngBrassDragon, bestiary.youngCopperDragon], parts: [blow("Укус", "melee", 7, 10, [[sum(d(2, 10), 4), piercing]])] },
    { of: [bestiary.brassDragonWyrmling, bestiary.copperDragonWyrmling], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 10), 2), piercing]])] },
    { of: [bestiary.ancientBronzeDragon], parts: [blow("Укус", "melee", 16, 15, [[sum(d(2, 10), 9), piercing]])] },
    { of: [bestiary.adultBronzeDragon], parts: [blow("Укус", "melee", 12, 10, [[sum(d(2, 10), 7), piercing]])] },
    { of: [bestiary.youngBronzeDragon], parts: [blow("Укус", "melee", 8, 10, [[sum(d(2, 10), 5), piercing]])] },
    { of: [bestiary.bronzeDragonWyrmling, bestiary.tiger], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 10), 3), piercing]])] },
    { of: [bestiary.ancientCopperDragon], parts: [blow("Укус", "melee", 15, 15, [[sum(d(2, 10), 8), piercing]])] },
    { of: [bestiary.ancientGoldDragon, bestiary.ancientSilverDragon], parts: [blow("Укус", "melee", 17, 15, [[sum(d(2, 10), 10), piercing]])] },
    { of: [bestiary.adultGoldDragon], parts: [blow("Укус", "melee", 14, 10, [[sum(d(2, 10), 8), piercing]])] },
    { of: [bestiary.youngGoldDragon, bestiary.youngSilverDragon], parts: [blow("Укус", "melee", 10, 10, [[sum(d(2, 10), 6), piercing]])] },
    { of: [bestiary.goldDragonWyrmling, bestiary.silverDragonWyrmling], parts: [blow("Укус", "melee", 6, 5, [[sum(d(1, 10), 4), piercing]])] },
    { of: [bestiary.adultSilverDragon], parts: [blow("Укус", "melee", 13, 10, [[sum(d(2, 10), 8), piercing]])] },
    { of: [bestiary.dragonTurtle], parts: [blow("Укус", "melee", 13, 15, [[sum(d(3, 12), 7), piercing]])] },
    { of: [bestiary.drider], parts: [blow("Укус", "melee", 6, 5, [[d(1, 4), piercing], [d(2, 8), poison]])] },
    { of: [bestiary.gargoyle, bestiary.lizardfolk, bestiary.constrictorSnake, bestiary.giantBat, bestiary.panther], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.ghast], parts: [blow("Укус", "melee", 3, 5, [[sum(d(2, 8), 3), piercing]])] },
    { of: [bestiary.ghoul], parts: [blow("Укус", "melee", 2, 5, [[sum(d(2, 6), 2), piercing]])] },
    { of: [bestiary.gnoll, bestiary.pseudodragon, bestiary.giantRat], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.hellHound], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 8), 3), piercing], [d(2, 6), fire]])] },
    { of: [bestiary.hydra], parts: [blow("Укус", "melee", 8, 10, [[sum(d(1, 10), 5), piercing]])] },
    { of: [bestiary.manticore, bestiary.lion], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 8), 3), piercing]])] },
    { of: [bestiary.merrow], parts: [blow("Укус", "melee", 6, 5, [[sum(d(1, 8), 4), piercing]])] },
    { of: [bestiary.mimic], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 8), 3), piercing], [d(1, 8), acid]])] },
    { of: [bestiary.roper], parts: [blow("Укус", "melee", 7, 5, [[sum(d(4, 8), 4), piercing]])] },
    { of: [bestiary.rustMonster], parts: [blow("Укус", "melee", 3, 5, [[sum(d(1, 8), 1), piercing]])] },
    { of: [bestiary.sahuagin], parts: [blow("Укус", "melee", 3, 5, [[sum(d(1, 4), 1), piercing]])] },
    { of: [bestiary.troll], parts: [blow("Укус", "melee", 7, 5, [[sum(d(1, 6), 4), piercing]])] },
    { of: [bestiary.wyvern], parts: [blow("Укус", "melee", 7, 10, [[sum(d(2, 6), 4), piercing]])] },
    { of: [bestiary.xorn], parts: [blow("Укус", "melee", 6, 5, [[sum(d(3, 6), 3), piercing]])] },
    { of: [bestiary.baboon, bestiary.jackal], parts: [blow("Укус", "melee", 1, 5, [[sum(d(1, 4), -1), piercing]])] },
    { of: [bestiary.badger], parts: [blow("Укус", "melee", 2, 5, [[1, piercing]])] },
    { of: [bestiary.bat, bestiary.lizard, bestiary.rat], parts: [blow("Укус", "melee", 0, 5, [[1, piercing]])] },
    { of: [bestiary.blackBear], parts: [blow("Укус", "melee", 3, 5, [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.blinkDog, bestiary.giantBadger], parts: [blow("Укус", "melee", 3, 5, [[sum(d(1, 6), 1), piercing]])] },
    { of: [bestiary.brownBear], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 8), 4), piercing]])] },
    { of: [bestiary.camel], parts: [blow("Укус", "melee", 5, 5, [[d(1, 4), bludgeoning]])] },
    { of: [bestiary.deer], parts: [blow("Укус", "melee", 2, 5, [[d(1, 4), piercing]])] },
    { of: [bestiary.flyingSnake], parts: [blow("Укус", "melee", 6, 5, [[1, piercing], [d(3, 4), poison]])] },
    { of: [bestiary.giantConstrictorSnake], parts: [blow("Укус", "melee", 6, 10, [[sum(d(2, 6), 4), piercing]])] },
    { of: [bestiary.giantFireBeetle], parts: [blow("Укус", "melee", 1, 5, [[sum(d(1, 6), -1), slashing]])] },
    { of: [bestiary.giantHyena], parts: [blow("Укус", "melee", 5, 5, [[sum(d(2, 6), 3), piercing]])] },
    { of: [bestiary.giantLizard, bestiary.reefShark], parts: [blow("Укус", "melee", 4, 5, [[sum(d(1, 8), 2), piercing]])] },
    { of: [bestiary.giantShark], parts: [blow("Укус", "melee", 9, 5, [[sum(d(3, 10), 6), piercing]])] },
    { of: [bestiary.giantWeasel], parts: [blow("Укус", "melee", 5, 5, [[sum(d(1, 4), 3), piercing]])] },
    { of: [bestiary.hunterShark], parts: [blow("Укус", "melee", 6, 5, [[sum(d(2, 8), 4), piercing]])] },
    { of: [bestiary.killerWhale], parts: [blow("Укус", "melee", 6, 5, [[sum(d(5, 6), 4), piercing]])] },
    { of: [bestiary.polarBear], parts: [blow("Укус", "melee", 7, 5, [[sum(d(1, 8), 5), piercing]])] },
    { of: [bestiary.quipper, bestiary.weasel], parts: [blow("Укус", "melee", 5, 5, [[1, piercing]])] },
    { of: [bestiary.saberToothedTiger], parts: [blow("Укус", "melee", 6, 5, [[sum(d(1, 10), 5), piercing]])] },
]);
const blink = move("teleport", 40, { to: me });
const teleport120 = (price) => ({ name: "Телепортация", how: action, ...(price ? afterTurn(price) : {}),
    at: point(120, { sees: true, free: true }), do: [move("teleport", 120, { to: me })] });
export const legendTeleport = mobSkill({ id: "mob:legend-teleport", name: "Телепортация", source: { book: books.srd } }, [
    { of: [bestiary.solar], parts: [teleport120(1)] },
    { of: [bestiary.balor, bestiary.marilith, bestiary.nalfeshnee], parts: [teleport120()] },
    { of: [bestiary.androsphinx, bestiary.gynosphinx], parts: [teleport120(2)] },
    { of: [bestiary.unicorn], parts: [{ name: "Телепортация", how: action, cost: [uses(1, "day")], at: point(5280, { if: [say("Знакомое место")] }),
                do: [move("teleport", 5280, { to: me, companions: creature(5, other, { sees: true, count: 3, if: [willing(target)] }) })] }] },
    { of: [bestiary.blinkDog], parts: [{ name: "Телепортация", how: action, cost: [recharge(4)], at: point(40, { sees: true, free: true }), do: [pickOne({ option: option("blink-before", "Укус до"), do: [again(bite), blink] }, { option: option("blink-after", "Укус после"), do: [blink, again(bite)] }, { option: option("blink-only", "Без укуса"), do: [blink] })] }] },
]);
export const acidSpray = mobSkill({ id: "mob:acid-spray", name: "Брызги кислоты", source: { book: books.srd, page: 264 } }, [{ of: [bestiary.ankheg], parts: [{ name: "Брызги кислоты", how: action, cost: [recharge(6)], needs: [not(beside(5, me, other, { which: [grapples(me, target)] }))], at: area(line(30, 5), "self", other),
                check: save(dex, 13, { half: true, against: [acid] }), do: [damage(d(3, 6), acid)] }] }]);
export const warhammer = mobSkill({ id: "mob:warhammer", name: "Боевой молот", source: { book: books.srd, page: 265 } }, [
    { of: [bestiary.azer], parts: [versatileBlow("Боевой молот", 5, sum(d(1, 8), 3), sum(d(1, 10), 3), bludgeoning, [[d(1, 6), fire]])] },
]);
const behirGrip = mobGrip("behir", 16, 5);
const squeeze = (id, hit, reach, n, dc, size) => {
    const grip = mobGrip(id, dc, reach);
    return blow("Сдавливание", "melee", hit, reach, [[n, bludgeoning]], [apply(grip)], { at: creature(reach, other, { if: [availableGrip(grip), ...(size ? [sizeUpTo(target, size)] : [])] }) });
};
export const constrict = mobSkill({ id: "mob:constrict", name: "Сдавливание", source: { book: books.srd } }, [
    { of: [bestiary.behir], parts: [blow("Сдавливание", "melee", 10, 5, [[sum(d(2, 10), 6), bludgeoning], [sum(d(2, 10), 6), slashing]], [when([availableGrip(behirGrip)], [apply(behirGrip)])], { at: creature(5, other, { if: [sizeUpTo(target, sizes.large)] }) })] },
    { of: [bestiary.couatl], parts: [squeeze("couatl", 6, 10, sum(d(2, 6), 3), 15, sizes.medium)] },
    { of: [bestiary.constrictorSnake], parts: [squeeze("snake", 4, 5, sum(d(1, 8), 2), 14)] },
    { of: [bestiary.giantConstrictorSnake], parts: [squeeze("giant-snake", 6, 5, sum(d(2, 8), 4), 16)] },
]);
// Общая перезарядка для двух видов дыхания у металлических драконов.
const dragonBreathPool = pool("mob:breaths", "Дыхание", 1, "never");
const breathAttack = (name, shape, ability, dc, n, type, cost = recharge(5, dragonBreathPool)) => ({ name, how: action, cost: [cost], at: area(shape, "self", other), check: save(ability, dc, { half: true, against: [type] }), do: [damage(n, type)] });
const lightningLine = (feet, width, dc, n) => breathAttack("Дыхание молнией", line(feet, width), dex, dc, d(n, 10), lightning);
export const lightningBreath = mobSkill({ id: "mob:lightning-breath", name: "Дыхание молнией", source: { book: books.srd } }, [
    { of: [bestiary.behir], parts: [breathAttack("Электрическое дыхание", line(20, 5), dex, 16, d(12, 10), lightning)] },
    { of: [bestiary.ancientBlueDragon, bestiary.ancientBronzeDragon], parts: [lightningLine(120, 10, 23, 16)] },
    { of: [bestiary.adultBlueDragon, bestiary.adultBronzeDragon], parts: [lightningLine(90, 5, 19, 12)] },
    { of: [bestiary.youngBlueDragon], parts: [lightningLine(60, 5, 16, 10)] },
    { of: [bestiary.blueDragonWyrmling], parts: [lightningLine(30, 5, 12, 4)] },
    { of: [bestiary.youngBronzeDragon], parts: [lightningLine(60, 5, 15, 10)] },
    { of: [bestiary.bronzeDragonWyrmling], parts: [lightningLine(40, 5, 12, 3)] },
]);
const gulp = (id, size, reach, dice, leave, held, threshold, dc) => ({
    name: "Проглатывание", how: action, at: creature(reach, other, { if: [grapples(me, target), sizeUpTo(target, size), ...(held === true ? [] : [availableGrip(held)])] }),
    ...(held === true ? { needs: [not(beside(0, me, other, { which: [mine(inBelly)] }))] } : {}),
    do: [again(bite, { at: at(target), onHit: ingest(stomach(id, dice, leave, threshold, dc)) })],
});
export const swallow = mobSkill({ id: "mob:swallow", name: "Проглатывание", source: { book: books.srd } }, [
    { of: [bestiary.behir], parts: [gulp("behir", sizes.medium, 10, d(6, 6), 15, true, 30, 14)] },
    { of: [bestiary.remorhaz], parts: [gulp("remorhaz", sizes.medium, 10, d(6, 6), 15, remorhazJaws, 30, 15)] },
    { of: [bestiary.tarrasque], parts: [gulp("tarrasque", sizes.large, 10, d(16, 6), 30, tarrasqueJaws, 60, 20)] },
    { of: [bestiary.giantFrog], parts: [gulp("frog", sizes.small, 5, d(2, 4), 5, true)] },
    { of: [bestiary.giantToad], parts: [gulp("toad", sizes.medium, 5, d(3, 6), 5, true)] },
]);
export const morningstar = mobSkill({ id: "mob:morningstar", name: "Моргенштерн", source: { book: books.srd } }, [
    { of: [bestiary.bugbear], parts: [blow("Моргенштерн", "melee", 4, 5, [[sum(d(2, 8), 2), piercing]])] },
    { of: [bestiary.ettin], parts: [blow("Моргенштерн", "melee", 7, 5, [[sum(d(2, 8), 5), piercing]])] },
    { of: [bestiary.cloudGiant], parts: [blow("Моргенштерн", "melee", 12, 10, [[sum(d(3, 8), 8), piercing]])] },
    { of: [bestiary.ogreZombie], parts: [blow("Моргенштерн", "melee", 6, 5, [[sum(d(2, 8), 4), bludgeoning]])] },
]);
export const javelin = mobSkill({ id: "mob:javelin", name: "Метательное копьё", source: { book: books.srd } }, [
    { of: [bestiary.bugbear], parts: [blow("Метательное копьё", "melee", 4, 5, [[sum(d(2, 6), 2), piercing]])] },
    { of: [bestiary.bugbear, bestiary.lizardfolk], parts: [blow("Метательное копьё", "ranged", 4, [30, 120], [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.duergar], parts: [blow("Метательное копьё", "ranged", 4, [30, 120], [[sum(d(1, 6), 2), piercing]], [], { needs: [not(active(duergarLarge))] })] },
    { of: [bestiary.lizardfolk], parts: [blow("Метательное копьё", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.duergar], parts: [blow("Метательное копьё", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]], [], { needs: [not(active(duergarLarge))] })] },
    { of: [bestiary.ogre], parts: [blow("Метательное копьё", "melee", 6, 5, [[sum(d(2, 6), 4), piercing]])] },
    { of: [bestiary.ogre], parts: [blow("Метательное копьё", "ranged", 6, [30, 120], [[sum(d(2, 6), 4), piercing]])] },
    { of: [bestiary.orc], parts: [blow("Метательное копьё", "melee", 5, 5, [[sum(d(1, 6), 3), piercing]])] },
    { of: [bestiary.orc], parts: [blow("Метательное копьё", "ranged", 5, [30, 120], [[sum(d(1, 6), 3), piercing]])] },
    { of: [bestiary.duergar], parts: [blow("Метательное копьё (увеличен)", "melee", 4, 5, [[sum(d(2, 6), 2), piercing]], [], { needs: [active(duergarLarge)] })] },
    { of: [bestiary.duergar], parts: [blow("Метательное копьё (увеличен)", "ranged", 4, [30, 120], [[sum(d(2, 6), 2), piercing]], [], { needs: [active(duergarLarge)] })] },
]);
export const deadlyLeap = mobSkill({ id: "mob:deadly-leap", name: "Смертельный прыжок", source: { book: books.srd, page: 266 } }, [{ of: [bestiary.bulette], parts: [{ name: "Смертельный прыжок", how: action, needs: [jumpedAtLeast(15), beside(0, me, other)], at: around(0, other),
                check: save([str, dex], 16, { half: true, against: [conditions.prone] }), do: [apply(conditions.prone), damage(sum(d(3, 6), 4), bludgeoning), damage(sum(d(3, 6), 4), slashing)],
                orElse: [when([noFreeSpace(5, target)], [apply(conditions.prone)], [move("slide", 5, { by: target })])] }] }]);
export const pike = mobSkill({ id: "mob:pike", name: "Пика", source: { book: books.srd, page: 267 } }, [
    { of: [bestiary.centaur], parts: [blow("Пика", "melee", 6, 10, [[sum(d(1, 10), 4), piercing]])] },
]);
export const hooves = mobSkill({ id: "mob:hooves", name: "Копыта", source: { book: books.srd } }, [
    { of: [bestiary.elk], parts: [blow("Копыта", "melee", 5, 5, [[sum(d(2, 4), 3), bludgeoning]], [], { at: creature(5, other, { if: [active(conditions.prone, target)] }) })] },
    { of: [bestiary.giantElk], parts: [blow("Копыта", "melee", 6, 5, [[sum(d(4, 8), 4), bludgeoning]], [], { at: creature(5, other, { if: [active(conditions.prone, target)] }) })] },
    { of: [bestiary.centaur, bestiary.pegasus, bestiary.warhorseSkeleton, bestiary.warhorse], parts: [blow("Копыта", "melee", 6, 5, [[sum(d(2, 6), 4), bludgeoning]])] },
    { of: [bestiary.gorgon], parts: [blow("Копыта", "melee", 8, 5, [[sum(d(2, 10), 5), bludgeoning]])] },
    { of: [bestiary.nightmare], parts: [blow("Копыта", "melee", 6, 5, [[sum(d(2, 8), 4), bludgeoning], [d(2, 6), fire]])] },
    { of: [bestiary.unicorn], parts: [blow("Копыта", "melee", 7, 5, [[sum(d(2, 6), 4), bludgeoning]])] },
    { of: [bestiary.draftHorse], parts: [blow("Копыта", "melee", 6, 5, [[sum(d(2, 4), 4), bludgeoning]])] },
    { of: [bestiary.mule], parts: [blow("Копыта", "melee", 2, 5, [[sum(d(1, 4), 2), bludgeoning]])] },
    { of: [bestiary.pony], parts: [blow("Копыта", "melee", 4, 5, [[sum(d(2, 4), 2), bludgeoning]])] },
    { of: [bestiary.ridingHorse], parts: [blow("Копыта", "melee", 5, 5, [[sum(d(2, 4), 3), bludgeoning]])] },
]);
export const longbow = mobSkill({ id: "mob:longbow", name: "Длинный лук", source: { book: books.srd } }, [
    { of: [bestiary.erinyes], parts: [blow("Длинный лук", "ranged", 7, [150, 600], [[sum(d(1, 8), 3), piercing], [d(3, 8), poison]], [attempt(poisonSave(14), [apply(conditions.poisoned, forever)])])] },
    { of: [bestiary.centaur, bestiary.weretiger, bestiary.wight, bestiary.scout], parts: [blow("Длинный лук", "ranged", 4, [150, 600], [[sum(d(1, 8), 2), piercing]])] },
    { of: [bestiary.drider], parts: [blow("Длинный лук", "ranged", 6, [150, 600], [[sum(d(1, 8), 3), piercing], [d(1, 8), poison]])] },
    { of: [bestiary.gnoll, bestiary.hobgoblin], parts: [blow("Длинный лук", "ranged", 3, [150, 600], [[sum(d(1, 8), 1), piercing]])] },
    { of: [bestiary.medusa], parts: [blow("Длинный лук", "ranged", 5, [150, 600], [[sum(d(1, 8), 2), piercing], [d(2, 6), poison]])] },
]);
export const horns = mobSkill({ id: "mob:horns", name: "Рога", source: { book: books.srd } }, [
    { of: [bestiary.chimera], parts: [blow("Рога", "melee", 7, 5, [[sum(d(1, 12), 4), bludgeoning]])] },
    { of: [bestiary.tarrasque], parts: [blow("Рога", "melee", 19, 10, [[sum(d(4, 10), 10), piercing]])] },
]);
const paralyzeSave = save(con, 10, { against: [conditions.paralyzed] });
const ghoulParalysis = debuff({ id: "mob:ghoul-paralysis", name: "Паралич", with: [conditions.paralyzed], parts: [saveEnds(paralyzeSave, on.turnEnd(bearer))] });
const ghoulClaws = (hit, n, ...more) => blow("Когти", "melee", hit, 5, [[n, slashing]], [creatureHit(when([not(isType(target, types.undead)), ...more], [attempt(paralyzeSave, [apply(ghoulParalysis, minutes(1))])]))]);
const rocGrip = mobGrip("roc", 19, 5);
export const claws = mobSkill({ id: "mob:claws", name: "Когти", source: { book: books.srd } }, [
    { of: [bestiary.quasit], parts: [blow("Когти", "melee", 4, 5, [[sum(d(1, 4), 3), piercing]], [attempt(poisonSave(10), [damage(d(2, 4), poison, { flat: true }), apply(lastingPoison(10, "quasit"), minutes(1))])])] },
    { of: [bestiary.ghast], parts: [ghoulClaws(5, sum(d(2, 6), 3))] },
    { of: [bestiary.ghoul], parts: [ghoulClaws(4, sum(d(2, 4), 2), not(isKind(target, kinds.elf)))] },
    { of: [bestiary.roc], parts: [blow("Когти", "melee", 13, 5, [[sum(d(4, 6), 9), slashing]], [apply(rocGrip)], { at: creature(5, other, { if: [availableGrip(rocGrip)] }) })] },
    { of: [bestiary.chimera], parts: [blow("Когти", "melee", 7, 5, [[sum(d(2, 6), 4), slashing]])] },
    { of: [bestiary.dretch], parts: [blow("Когти", "melee", 2, 5, [[d(2, 4), slashing]])] },
    { of: [bestiary.vrock], parts: [blow("Когти", "melee", 6, 5, [[sum(d(2, 10), 3), slashing]])] },
    { of: [bestiary.iceDevil], parts: [blow("Когти", "melee", 10, 5, [[sum(d(2, 4), 5), slashing], [d(3, 6), cold]])] },
    { of: [bestiary.ettercap, bestiary.werewolf], parts: [blow("Когти", "melee", 4, 5, [[sum(d(2, 4), 2), slashing]])] },
    { of: [bestiary.gargoyle], parts: [blow("Когти", "melee", 4, 5, [[sum(d(1, 6), 2), slashing]])] },
    { of: [bestiary.griffon], parts: [blow("Когти", "melee", 6, 5, [[sum(d(2, 6), 4), slashing]])] },
    { of: [bestiary.greenHag], parts: [blow("Когти", "melee", 6, 5, [[sum(d(2, 8), 4), slashing]])] },
    { of: [bestiary.nightHag, bestiary.wyvern], parts: [blow("Когти", "melee", 7, 5, [[sum(d(2, 8), 4), slashing]])] },
    { of: [bestiary.seaHag, bestiary.hippogriff, bestiary.giantEagle], parts: [blow("Когти", "melee", 5, 5, [[sum(d(2, 6), 3), slashing]])] },
    { of: [bestiary.harpy, bestiary.giantBadger], parts: [blow("Когти", "melee", 3, 5, [[sum(d(2, 4), 1), slashing]])] },
    { of: [bestiary.lamia], parts: [blow("Когти", "melee", 5, 5, [[sum(d(2, 10), 3), slashing]])] },
    { of: [bestiary.dustMephit, bestiary.eagle], parts: [blow("Когти", "melee", 4, 5, [[sum(d(1, 4), 2), slashing]])] },
    { of: [bestiary.iceMephit], parts: [blow("Когти", "melee", 3, 5, [[sum(d(1, 4), 1), slashing], [d(1, 4), cold]])] },
    { of: [bestiary.magmaMephit], parts: [blow("Когти", "melee", 3, 5, [[sum(d(1, 4), 1), slashing], [d(1, 4), fire]])] },
    { of: [bestiary.steamMephit], parts: [blow("Когти", "melee", 2, 5, [[d(1, 4), slashing], [d(1, 4), fire]])] },
    { of: [bestiary.merrow], parts: [blow("Когти", "melee", 6, 5, [[sum(d(2, 4), 4), slashing]])] },
    { of: [bestiary.owlbear], parts: [blow("Когти", "melee", 7, 5, [[sum(d(2, 8), 5), slashing]])] },
    { of: [bestiary.sahuagin], parts: [blow("Когти", "melee", 3, 5, [[sum(d(1, 4), 1), slashing]])] },
    { of: [bestiary.vampireSpawn], parts: [blow("Когти", "melee", 6, 5, [], [pickOne({ option: option("spawn-slash", "Рассечь"), do: [damage(sum(d(2, 4), 3), slashing)] }, { option: option("spawn-grip", "Схватить"), do: [apply(mobGrip("spawn", 13, 5, []))] })])] },
    { of: [bestiary.blackBear], parts: [blow("Когти", "melee", 3, 5, [[sum(d(2, 4), 2), slashing]])] },
    { of: [bestiary.brownBear], parts: [blow("Когти", "melee", 5, 5, [[sum(d(2, 6), 4), slashing]])] },
    { of: [bestiary.cat], parts: [blow("Когти", "melee", 0, 5, [[1, slashing]])] },
    { of: [bestiary.giantOwl], parts: [blow("Когти", "melee", 3, 5, [[sum(d(2, 6), 1), slashing]])] },
    { of: [bestiary.giantVulture], parts: [blow("Когти", "melee", 4, 5, [[sum(d(2, 6), 2), slashing]])] },
    { of: [bestiary.hawk], parts: [blow("Когти", "melee", 5, 5, [[1, slashing]])] },
    { of: [bestiary.owl], parts: [blow("Когти", "melee", 3, 5, [[1, slashing]])] },
    { of: [bestiary.polarBear], parts: [blow("Когти", "melee", 7, 5, [[sum(d(2, 6), 5), slashing]])] },
]);
const flame = (shape, dc, n, cost) => breathAttack("Огненное дыхание", shape, dex, dc, n, fire, cost);
export const fireBreath = mobSkill({ id: "mob:fire-breath", name: "Огненное дыхание", source: { book: books.srd } }, [
    { of: [bestiary.chimera], parts: [flame(cone(15), 15, d(7, 8))] },
    { of: [bestiary.ancientRedDragon], parts: [flame(cone(90), 24, d(26, 6))] },
    { of: [bestiary.adultRedDragon], parts: [flame(cone(60), 21, d(18, 6))] },
    { of: [bestiary.youngRedDragon], parts: [flame(cone(30), 17, d(16, 6))] },
    { of: [bestiary.redDragonWyrmling], parts: [flame(cone(15), 13, d(7, 6))] },
    { of: [bestiary.ancientBrassDragon], parts: [flame(line(90, 10), 21, d(16, 6))] },
    { of: [bestiary.adultBrassDragon], parts: [flame(line(60, 5), 18, d(13, 6))] },
    { of: [bestiary.youngBrassDragon], parts: [flame(line(40, 5), 14, d(12, 6))] },
    { of: [bestiary.brassDragonWyrmling], parts: [flame(line(20, 5), 11, d(4, 6))] },
    { of: [bestiary.ancientGoldDragon], parts: [flame(cone(90), 24, d(13, 10))] },
    { of: [bestiary.adultGoldDragon], parts: [flame(cone(60), 21, d(12, 10))] },
    { of: [bestiary.youngGoldDragon], parts: [flame(cone(30), 17, d(10, 10))] },
    { of: [bestiary.goldDragonWyrmling], parts: [flame(cone(15), 13, d(4, 10))] },
    { of: [bestiary.halfRedDragonVeteran], parts: [flame(cone(15), 15, d(7, 6))] },
    { of: [bestiary.hellHound], parts: [flame(cone(15), 12, d(6, 6))] },
    { of: [bestiary.magmaMephit], parts: [flame(cone(15), 11, d(2, 6), recharge(6))] },
]);
const twoPincers = (id, total, reach, n, dc, size) => {
    const grip = mobGrip(id, dc, reach, []);
    return blow("Клешня", "melee", total, reach, [[n, bludgeoning]], [creatureHit(when([availableGrip(grip, 2), ...(size ? [sizeUpTo(target, size)] : [])], [apply(grip)]))]);
};
export const pincer = mobSkill({ id: "mob:pincer", name: "Клешня", source: { book: books.srd } }, [
    { of: [bestiary.chuul], parts: [twoPincers("chuul", 6, 10, sum(d(2, 6), 4), 14, sizes.large)] },
    { of: [bestiary.glabrezu], parts: [twoPincers("glabrezu", 9, 10, sum(d(2, 10), 5), 15, sizes.medium)] },
    { of: [bestiary.giantCrab], parts: [twoPincers("crab", 3, 5, sum(d(1, 6), 1), 11)] },
    { of: [bestiary.giantScorpion], parts: [twoPincers("scorpion", 4, 5, sum(d(1, 8), 2), 12)] },
    { of: [bestiary.crab], parts: [blow("Клешня", "melee", 0, 5, [[1, bludgeoning]])] },
]);
const chuulVenom = debuff({ id: "mob:chuul-venom", name: "Яд чууля", nature: "poison", with: [conditions.poisoned], also: [conditions.paralyzed], parts: [saveEnds(poisonSave(13), on.turnEnd(bearer))] });
const octopusArms = (hit, reach, hurt, grip) => blow("Щупальца", "melee", hit, reach, [[hurt, bludgeoning]], [creatureHit(apply(grip))], { at: creature(reach, other, { if: [availableGrip(grip)] }) });
export const tentacles = mobSkill({ id: "mob:tentacles", name: "Щупальца", source: { book: books.srd } }, [
    { of: [bestiary.chuul], parts: [{ name: "Щупальца", how: action, at: creature("any", other, { if: [grapples(me, target)] }), check: poisonSave(13), do: [apply(chuulVenom, minutes(1))] }] },
    { of: [bestiary.giantOctopus], parts: [octopusArms(5, 15, sum(d(2, 6), 3), mobGrip("giant-octopus", 16, 15))] },
    { of: [bestiary.octopus], parts: [octopusArms(4, 5, 1, mobGrip("octopus", 10, 5, []))] },
    { of: [bestiary.grick], parts: [blow("Щупальца", "melee", 4, 5, [[sum(d(2, 6), 2), slashing]])] },
]);
const moanWard = buff({ id: "mob:moan-ward", name: "Иммунитет к стону" });
export const moan = mobSkill({ id: "mob:moan", name: "Стон", source: { book: books.srd, page: 268 } }, [{ of: [bestiary.cloaker], parts: [{ name: "Стон", how: action,
                at: around(60, other, { if: [hears(target, me), not(isType(target, types.aberration)), not(mine(moanWard))] }),
                check: save(wis, 13, { against: [conditions.frightened] }), do: [apply(conditions.frightened, untilNextEnd(me))], orElse: [apply(moanWard, hours(24))] }] }]);
const cloakerCopies = buff({ id: "mob:cloaker-copies", name: "Фантомы", stacks: 3, nature: "magic", needs: [not(lit(bearer, "bright"))], parts: [
        { name: "Отвлечь", how: auto, on: on.targeted(other, bearer, any(blowIs(blows.melee), blowIs(blows.ranged), spellIs({ harmful: true }))),
            needs: [sees(actor, bearer), reliesOn("sight")], check: chance(d(1, sum(1, of("stacks"))), 2),
            do: [stop("act", { decoyAc: of("ac", bearer), loseStackOnHit: true, useSavesOf: bearer, loseStackOnDamageFail: true })] },
    ] });
export const phantasms = mobSkill({ id: "mob:phantasms", name: "Фантомы", source: { book: books.srd, page: 268 } }, [{ of: [bestiary.cloaker], parts: [{ name: "Фантомы", how: action, cost: [uses(1, "short")], needs: [not(lit(me, "bright"))], do: [apply(cloakerCopies, forever, { stacks: 3, to: me })] }] }]);
const mantleClung = debuff({ id: "mob:mantle-clinging", name: "Прикреплена тёмная мантия", single: true,
    parts: [{ ...breakFree(action, test(str, 13), { helpers: 5 }), name: "Снять мантию" },
        { name: "Отцепиться", how: free, by: source, needs: [myTurn], cost: [feet(5)], do: [endThis] }] });
const mantleRide = buff({ id: "mob:mantle-ride", name: "На цели", mods: [speedSet(0), carried(source), ban(["attack"], undefined, not(same(target, source))), adv(stats.attack, same(target, source))] });
const mantleBlind = debuff({ id: "mob:mantle-blind", name: "Голова накрыта", needs: [active(mantleClung, bearer)], with: [conditions.blinded], mods: [ban(["breathe"])] });
export const crush = mobSkill({ id: "mob:crush", name: "Раздавливание", source: { book: books.srd, page: 269 } }, [{ of: [bestiary.darkmantle], parts: [blow("Раздавливание", "melee", 5, 5, [[sum(d(1, 6), 3), bludgeoning]], [
                apply(mantleClung), apply(mantleRide, asLong(active(mantleClung, source)), { to: me, source: target }),
                when([sizeUpTo(target, sizes.medium), withAdvantage], [apply(mantleBlind)])
            ], clingingBite(mantleClung, 5))] }]);
const mantleDark = zone({ id: "mob:mantle-dark", name: "Аура тьмы", shape: sphere(15), corners: true, follows: me, mods: [dark(true)], parts: [
        { name: "Рассеять свет", how: auto, on: on.overlaps(), do: [end("magicLight", { maxLevel: 2 })] },
    ] });
export const darknessAura = mobSkill({ id: "mob:darkness-aura", name: "Аура тьмы", source: { book: books.srd, page: 269 } }, [{ of: [bestiary.darkmantle], parts: [{ name: "Аура тьмы", how: action, cost: [uses(1, "day")], do: [place(mantleDark, { lasts: concentration(minutes(10)), around: me })] }] }]);
export const whip = mobSkill({ id: "mob:whip", name: "Кнут", source: { book: books.srd, page: 270 } }, [{ of: [bestiary.balor], parts: [blow("Кнут", "melee", 14, 30, [[sum(d(2, 6), 8), slashing], [d(3, 6), fire]], [attempt(save(str, 20), [move("pull", 25)])])] }]);
const gasSickness = debuff({ id: "mob:gas-sickness", name: "Отравление газом", nature: "poison", with: [conditions.poisoned], mods: [oneOf("action", "bonus"), ban(["reaction"])] });
const reekZone = zone({ id: "mob:fetid-cloud", name: "Зловонное облако", shape: sphere(10), corners: true, mods: [obscured("light")], ends: [on.wind(20)], parts: [
        { name: "Вдохнуть газ", how: auto, on: on.turnStart(anyone, inside("this", actor)), at: at(actor), check: poisonSave(11), do: [apply(gasSickness, untilNextStart(actor))] },
    ] });
export const fetidCloud = mobSkill({ id: "mob:fetid-cloud", name: "Зловонное облако", source: { book: books.srd, page: 270 } }, [{ of: [bestiary.dretch], parts: [{ name: "Зловонное облако", how: action, cost: [uses(1, "day")], do: [place(reekZone, { around: me, lasts: minutes(1) })] }] }]);
export const fist = mobSkill({ id: "mob:fist", name: "Кулак", source: { book: books.srd } }, [
    { of: [bestiary.glabrezu], parts: [blow("Кулак", "melee", 9, 5, [[sum(d(2, 4), 2), bludgeoning]])] },
    { of: [bestiary.lemure], parts: [blow("Кулак", "melee", 3, 5, [[d(1, 4), bludgeoning]])] },
    { of: [bestiary.shieldGuardian], parts: [blow("Кулак", "melee", 7, 5, [[sum(d(2, 6), 4), bludgeoning]])] },
    { of: [bestiary.ape], parts: [blow("Кулак", "melee", 5, 5, [[sum(d(1, 6), 3), bludgeoning]])] },
    { of: [bestiary.giantApe], parts: [blow("Кулак", "melee", 9, 10, [[sum(d(3, 10), 6), bludgeoning]])] },
]);
const nightmares = debuff({ id: "mob:rakshasa-nightmares", name: "Кошмары ракшаса", nature: "curse", mods: [ban(["rest"])] });
export const claw = mobSkill({ id: "mob:claw", name: "Коготь", source: { book: books.srd } }, [
    { of: [bestiary.rakshasa], parts: [blow("Коготь", "melee", 7, 5, [[sum(d(2, 6), 2), slashing]], [creatureHit(apply(nightmares, forever))])] },
    { of: [bestiary.hezrou, bestiary.youngBlackDragon, bestiary.youngGreenDragon, bestiary.youngWhiteDragon, bestiary.youngBrassDragon, bestiary.youngCopperDragon, bestiary.troll], parts: [blow("Коготь", "melee", 7, 5, [[sum(d(2, 6), 4), slashing]])] },
    { of: [bestiary.nalfeshnee], parts: [blow("Коготь", "melee", 10, 10, [[sum(d(3, 6), 5), slashing]])] },
    { of: [bestiary.barbedDevil], parts: [blow("Коготь", "melee", 6, 5, [[sum(d(1, 6), 3), piercing]])] },
    { of: [bestiary.boneDevil], parts: [blow("Коготь", "melee", 8, 10, [[sum(d(1, 8), 4), slashing]])] },
    { of: [bestiary.pitFiend], parts: [blow("Коготь", "melee", 14, 10, [[sum(d(2, 8), 8), slashing]])] },
    { of: [bestiary.ancientBlackDragon, bestiary.ancientCopperDragon], parts: [blow("Коготь", "melee", 15, 10, [[sum(d(2, 6), 8), slashing]])] },
    { of: [bestiary.adultBlackDragon, bestiary.adultGreenDragon, bestiary.adultWhiteDragon, bestiary.adultBrassDragon, bestiary.adultCopperDragon], parts: [blow("Коготь", "melee", 11, 5, [[sum(d(2, 6), 6), slashing]])] },
    { of: [bestiary.ancientBlueDragon, bestiary.ancientBronzeDragon], parts: [blow("Коготь", "melee", 16, 10, [[sum(d(2, 6), 9), slashing]])] },
    { of: [bestiary.adultBlueDragon, bestiary.adultBronzeDragon], parts: [blow("Коготь", "melee", 12, 5, [[sum(d(2, 6), 7), slashing]])] },
    { of: [bestiary.youngBlueDragon], parts: [blow("Коготь", "melee", 9, 5, [[sum(d(2, 6), 5), slashing]])] },
    { of: [bestiary.ancientGreenDragon], parts: [blow("Коготь", "melee", 15, 10, [[sum(d(4, 6), 8), slashing]])] },
    { of: [bestiary.ancientRedDragon, bestiary.ancientGoldDragon, bestiary.ancientSilverDragon], parts: [blow("Коготь", "melee", 17, 10, [[sum(d(2, 6), 10), slashing]])] },
    { of: [bestiary.adultRedDragon, bestiary.adultGoldDragon], parts: [blow("Коготь", "melee", 14, 5, [[sum(d(2, 6), 8), slashing]])] },
    { of: [bestiary.youngRedDragon, bestiary.youngGoldDragon, bestiary.youngSilverDragon], parts: [blow("Коготь", "melee", 10, 5, [[sum(d(2, 6), 6), slashing]])] },
    { of: [bestiary.ancientWhiteDragon, bestiary.ancientBrassDragon], parts: [blow("Коготь", "melee", 14, 10, [[sum(d(2, 6), 8), slashing]])] },
    { of: [bestiary.youngBronzeDragon], parts: [blow("Коготь", "melee", 8, 5, [[sum(d(2, 6), 5), slashing]])] },
    { of: [bestiary.adultSilverDragon], parts: [blow("Коготь", "melee", 13, 5, [[sum(d(2, 6), 8), slashing]])] },
    { of: [bestiary.dragonTurtle], parts: [blow("Коготь", "melee", 13, 10, [[sum(d(2, 8), 7), slashing]])] },
    { of: [bestiary.werebear], parts: [blow("Коготь", "melee", 7, 5, [[sum(d(2, 8), 4), slashing]])] },
    { of: [bestiary.weretiger, bestiary.tiger], parts: [blow("Коготь", "melee", 5, 5, [[sum(d(1, 8), 3), slashing]])] },
    { of: [bestiary.manticore, bestiary.succubusIncubus, bestiary.lion], parts: [blow("Коготь", "melee", 5, 5, [[sum(d(1, 6), 3), slashing]])] },
    { of: [bestiary.oni], parts: [blow("Коготь", "melee", 7, 5, [[sum(d(1, 8), 4), slashing]])] },
    { of: [bestiary.androsphinx], parts: [blow("Коготь", "melee", 12, 5, [[sum(d(2, 10), 6), slashing]])] },
    { of: [bestiary.gynosphinx], parts: [blow("Коготь", "melee", 8, 5, [[sum(d(2, 8), 4), slashing]])] },
    { of: [bestiary.tarrasque], parts: [blow("Коготь", "melee", 19, 15, [[sum(d(4, 8), 10), slashing]])] },
    { of: [bestiary.xorn], parts: [blow("Коготь", "melee", 6, 5, [[sum(d(1, 6), 3), slashing]])] },
    { of: [bestiary.panther], parts: [blow("Коготь", "melee", 4, 5, [[sum(d(1, 4), 2), slashing]])] },
    { of: [bestiary.saberToothedTiger], parts: [blow("Коготь", "melee", 6, 5, [[sum(d(2, 6), 5), slashing]])] },
]);
const mobParry = (bonus) => ({ name: "Парирование", how: reaction, on: on.hit(other, me, blowIs(blows.melee)),
    needs: [sees(me, actor), holding(blows.meleeWeapon)], do: [bendRoll({ addAc: bonus })] });
export const parry = mobSkill({ id: "mob:parry", name: "Парирование", source: { book: books.srd } }, [
    { of: [bestiary.marilith], parts: [mobParry(5)] },
    { of: [bestiary.erinyes], parts: [mobParry(4)] },
    { of: [bestiary.gladiator], parts: [mobParry(3)] },
    { of: [bestiary.banditCaptain, bestiary.knight, bestiary.noble], parts: [mobParry(2)] },
]);
const immuneAfter = (ward) => ({ name: "Иммунитет", how: auto, on: on.ended(bearer), at: at(bearer), do: [apply(ward, hours(24), { source })] });
const nimbusSave = save(wis, 15, { magic: true, against: [conditions.frightened] });
const nimbusWard = buff({ id: "mob:nimbus-ward", name: "Иммунитет к нимбу" });
const nimbusFear = debuff({ id: "mob:nimbus-fear", name: "Ужас", nature: "magic", with: [conditions.frightened],
    parts: [saveEnds(nimbusSave, on.turnEnd(bearer)), immuneAfter(nimbusWard)] });
export const horrorNimbus = mobSkill({ id: "mob:horror-nimbus", name: "Нимб ужаса", source: { book: books.srd, page: 272 } }, [{ of: [bestiary.nalfeshnee], parts: [{ name: "Нимб ужаса", how: action, cost: [recharge(5)], at: around(15, other, { if: [sees(target, me), not(mine(nimbusWard))] }),
                check: nimbusSave, do: [apply(nimbusFear, minutes(1))], orElse: [apply(nimbusWard, hours(24))] }] }]);
const quasitFear = debuff({ id: "mob:quasit-fear", name: "Испуг", with: [conditions.frightened], parts: [
        saveEnds(save(wis, 10, { against: [conditions.frightened], edges: [worse(sees(bearer, source))] }), on.turnEnd(bearer)),
    ] });
export const scare = mobSkill({ id: "mob:scare", name: "Испуг", source: { book: books.srd, page: 273 } }, [{ of: [bestiary.quasit], parts: [{ name: "Испуг", how: action, at: creature(20, other), cost: [uses(1, "day")],
                check: save(wis, 10, { against: [conditions.frightened] }), do: [apply(quasitFear, minutes(1))] }] }]);
export const enlarge = mobSkill({ id: "mob:enlarge", name: "Увеличение", source: { book: books.srd, page: 305 } }, [{ of: [bestiary.duergar], parts: [{ name: "Увеличение", how: action, cost: [uses(1, "short")], at: at(me), do: [apply(duergarLarge, minutes(1))] }] }]);
export const wispInvisible = buff({ id: "mob:invisible-wisp", name: "Невидимый огонёк", with: [conditions.invisible], nature: "magic" });
const vanish = (ends, lasts = forever, cost = [], effect = conditions.invisible) => ({
    name: "Невидимость", how: action, cost, at: at(me), do: [apply(effect, concentration(lasts), { ends: [on.struck(bearer, anyone), ...ends] })],
});
export const invisibilityMob = mobSkill({ id: "mob:invisibility-20052", name: "Невидимость", source: { book: books.srd } }, [
    { of: [bestiary.quasit], parts: [vanish([on.used(bearer, scare)])] },
    { of: [bestiary.imp], parts: [vanish([])] },
    { of: [bestiary.duergar], parts: [vanish([on.cast(bearer), on.used(bearer, enlarge)], hours(1), [uses(1, "short")])] },
    { of: [bestiary.sprite], parts: [vanish([on.cast(bearer)])] },
    { of: [bestiary.willOWisp], parts: [vanish([], forever, [], wispInvisible)] },
]);
export const beak = mobSkill({ id: "mob:beak", name: "Клюв", source: { book: books.srd } }, [
    { of: [bestiary.vrock], parts: [blow("Клюв", "melee", 6, 5, [[sum(d(2, 6), 3), piercing]])] },
    { of: [bestiary.grick], parts: [blow("Клюв", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.griffon], parts: [blow("Клюв", "melee", 6, 5, [[sum(d(1, 8), 4), piercing]])] },
    { of: [bestiary.hippogriff], parts: [blow("Клюв", "melee", 5, 5, [[sum(d(1, 10), 3), piercing]])] },
    { of: [bestiary.owlbear], parts: [blow("Клюв", "melee", 7, 5, [[sum(d(1, 10), 5), piercing]])] },
    { of: [bestiary.roc], parts: [blow("Клюв", "melee", 13, 10, [[sum(d(4, 8), 9), piercing]])] },
    { of: [bestiary.axeBeak], parts: [blow("Клюв", "melee", 4, 5, [[sum(d(1, 8), 2), slashing]])] },
    { of: [bestiary.bloodHawk], parts: [blow("Клюв", "melee", 4, 5, [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.giantEagle], parts: [blow("Клюв", "melee", 5, 5, [[sum(d(1, 6), 3), piercing]])] },
    { of: [bestiary.giantVulture], parts: [blow("Клюв", "melee", 4, 5, [[sum(d(2, 4), 2), piercing]])] },
    { of: [bestiary.raven], parts: [blow("Клюв", "melee", 4, 5, [[1, piercing]])] },
    { of: [bestiary.vulture], parts: [blow("Клюв", "melee", 2, 5, [[d(1, 4), piercing]])] },
]);
const vrockSpores = debuff({ id: "mob:vrock-spores", name: "Споры", nature: "poison", with: [conditions.poisoned], parts: [
        { name: "Споры", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(d(1, 10), poison)] },
        saveEnds(poisonSave(14), on.turnEnd(bearer)),
        { name: "Смыть святой водой", how: action, helpers: 5, cost: [useUp(holyWaterFlask)], do: [endThis] },
    ] });
export const spores = mobSkill({ id: "mob:spores", name: "Споры", source: { book: books.srd, page: 273 } }, [{ of: [bestiary.vrock], parts: [{ name: "Споры", how: action, cost: [recharge(6)], at: area(sphere(15), "self", other, { corners: true }), check: poisonSave(14), do: [apply(vrockSpores)] }] }]);
export const stunningScreech = mobSkill({ id: "mob:stunning-screech", name: "Оглушающий визг", source: { book: books.srd, page: 273 } }, [{ of: [bestiary.vrock], parts: [{ name: "Оглушающий визг", how: action, cost: [uses(1, "day")], at: around(20, other, { if: [hears(target, me), not(isKind(target, kinds.demon))] }),
                check: save(con, 14, { against: [conditions.stunned] }), do: [apply(conditions.stunned, untilNextEnd(me))] }] }]);
export const hurlFlame = mobSkill({ id: "mob:hurl-flame", name: "Метание пламени", source: { book: books.srd } }, [
    { of: [bestiary.barbedDevil], parts: [blow("Метание пламени", "ranged", 5, 150, [[d(3, 6), fire]])] },
    { of: [bestiary.hornedDevil], parts: [blow("Метание пламени", "ranged", 7, 150, [[d(4, 6), fire]])] },
    { of: [bestiary.efreeti], parts: [blow("Метание пламени", "ranged", 7, 120, [[d(5, 6), fire]])] },
]);
const beardPoison = debuff({ id: "mob:beard-poison", name: "Ядовитая борода", nature: "poison", with: [conditions.poisoned], mods: [ban(["heal"])], parts: [saveEnds(poisonSave(12), on.turnEnd(bearer))] });
export const beard = mobSkill({ id: "mob:beard", name: "Борода", source: { book: books.srd, page: 274 } }, [{ of: [bestiary.beardedDevil], parts: [blow("Борода", "melee", 5, 5, [[sum(d(1, 8), 2), piercing]], [attempt(poisonSave(12), [apply(beardPoison, minutes(1))])])] }]);
const infernalWound = debuff({ id: "infernal-wound", name: "Адская рана", stacks: Infinity, ends: [on.healing(anyone, bearer, magicHealing)], parts: [
        { name: "Кровь", how: auto, on: on.turnStart(bearer), do: [loseHp(d(of("stacks"), 10), bearer)] },
        breakFree(action, test(skills.medicine, 12), { helpers: 5 }),
    ] });
export const glaive = mobSkill({ id: "mob:glaive", name: "Глефа", source: { book: books.srd } }, [
    { of: [bestiary.oni], parts: [blow("Глефа", "melee", 7, 10, [[sum(d(2, 10), 4), slashing]], [], { needs: [sizeFrom(me, sizes.large)] })] },
    { of: [bestiary.oni], parts: [blow("Глефа", "melee", 7, 10, [[sum(d(1, 10), 4), slashing]], [], { needs: [sizeUpTo(me, sizes.medium)] })] }, // в облике Маленького и Среднего
    { of: [bestiary.beardedDevil], parts: [blow("Глефа", "melee", 5, 10, [[sum(d(1, 10), 3), slashing]], [when([not(isType(target, types.undead, types.construct))], [
                    when([active(infernalWound, target)], [apply(infernalWound)], [attempt(save(con, 12), [apply(infernalWound)])])
                ])])] }, // новое попадание углубляет рану уже без спасброска
]);
const knockedOutByVenom = debuff({ id: "mob:knocked-out-by-venom", name: "Беспамятство", with: [conditions.unconscious], ends: [on.hurt(bearer)],
    parts: [{ name: "Растормошить", how: action, helpers: 5, by: helper, do: [endThis] }] });
export const sting = mobSkill({ id: "mob:sting", name: "Жало", source: { book: books.srd } }, [
    { of: [bestiary.boneDevil], parts: [blow("Жало", "melee", 8, 10, [[sum(d(2, 8), 4), piercing], [d(5, 6), poison]], [attempt(poisonSave(14), [apply(lastingPoison(14, "bone-devil"), minutes(1))])])] },
    { of: [bestiary.imp], parts: [blow("Жало", "melee", 5, 5, [[sum(d(1, 4), 3), piercing]], [venomHit(11, d(3, 6))])] },
    { of: [bestiary.pseudodragon], parts: [blow("Жало", "melee", 4, 5, [[sum(d(1, 4), 2), piercing]], [attempt(poisonSave(11), [apply(conditions.poisoned, hours(1)), when([not(totalFrom(7))], [apply(knockedOutByVenom, hours(1))])])])] },
    { of: [bestiary.wyvern], parts: [blow("Жало", "melee", 7, 10, [[sum(d(2, 6), 4), piercing]], [venomHit(15, d(7, 6))])] },
    { of: [bestiary.giantScorpion], parts: [blow("Жало", "melee", 4, 5, [[sum(d(1, 10), 2), piercing]], [venomHit(12, d(4, 10))])] },
    { of: [bestiary.giantWasp], parts: [blow("Жало", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]], [venomHit(11, d(3, 6), true, true)])] },
    { of: [bestiary.scorpion], parts: [blow("Жало", "melee", 2, 5, [[1, piercing]], [venomHit(9, d(1, 8))])] },
]);
const chainGrip = mobGrip("chain", 14, 10, [conditions.restrained], [
    { name: "Шипы", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(d(2, 6), piercing)] },
]);
export const chain = mobSkill({ id: "mob:chain", name: "Цепь", source: { book: books.srd, page: 275 } }, [{ of: [bestiary.chainDevil], parts: [blow("Цепь", "melee", 8, 10, [[sum(d(2, 6), 4), slashing]], [creatureHit(when([not(beside(10, me, other, { which: [grapples(me, target)] }))], [apply(chainGrip)]))])] }]);
const devilChain = item("chain", "Цепь");
const animatedChain = buff({ id: "mob:animated-chain", name: "Оживлённая цепь", nature: "magic",
    needs: [able(source), not(dead(source)), not(hpIs(bearer, "zero"))], parts: [
        { name: "Ударить цепью", how: free, by: source, on: on.used(source, acts.multiattack), needs: [myTurn, not(beside(10, bearer, other, { which: [grapples(bearer, target)] }))],
            do: [again(chain, { who: bearer, at: creature(10, other, { of: bearer }) })] },
    ] });
export const animateChains = mobSkill({ id: "mob:animate-chains", name: "Оживление цепей", source: { book: books.srd, page: 275 } }, [{ of: [bestiary.chainDevil], parts: [{ name: "Оживление цепей", how: action, cost: [uses(1, "short")], at: object(60, devilChain, { count: 4, sees: true, if: [not(worn(target)), not(carriedBy(target))] }),
                do: [itemStep("enchant", devilChain, { body: { ac: 20, hp: 20, immune: [psychic, thunder] }, also: [resist([piercing])] }), apply(animatedChain, forever)] }] }]);
export const unnervingMask = mobSkill({ id: "mob:unnerving-mask", name: "Пугающая маска", source: { book: books.srd, page: 275 } }, [{ of: [bestiary.chainDevil], parts: [{ name: "Пугающая маска", how: reaction, on: on.turnStart(other, within(30, actor), sees(me, actor), sees(actor, me)),
                at: at(actor), check: save(wis, 14, { against: [conditions.frightened, "illusion"] }), do: [apply(conditions.frightened, untilTurnEnd(actor))] }] }]);
export const fork = mobSkill({ id: "mob:fork", name: "Вилы", source: { book: books.srd, page: 276 } }, [
    { of: [bestiary.hornedDevil], parts: [blow("Вилы", "melee", 10, 10, [[sum(d(2, 8), 6), piercing]])] },
]);
const frostScreen = zone({ id: "mob:frost-screen", name: "Морозный воздух", shape: wall(10, 10, 1), parts: [
        { name: "Мороз", how: auto, on: on.left(anyone), at: at(actor), check: save(con, 17, { half: true, against: [cold] }), do: [damage(d(5, 6), cold)] },
    ] });
const devilIce = (id, shape) => zone({ id: "mob:ice-" + id, name: "Стена льда", shape,
    blocks: ["move", "sight", "shots"], body: { ac: 5, hp: 30, per: "10 фт", weak: [fire], immune: [acid, cold, necrotic, poison, psychic] },
    onBreak: frostScreen, ends: [on.died(source), on.applied(source, conditions.incapacitated)] });
const devilIceWall = devilIce("wall", wall(30, 10, 1)), devilIceDome = devilIce("dome", hemisphere(10, 1));
const placeDevilIce = (ice) => [place(ice, { lasts: minutes(1) }), each(everyoneIn(ice, anyone), when([able(target)], [move("outside", 0, { of: ice, by: target })], [move("outside", 0, { of: ice })]), attempt(save(dex, 17, { half: true, against: [cold] }), [damage(d(10, 6), cold)]))];
export const wallOfIceMob = mobSkill({ id: "mob:wall-of-ice", name: "Стена льда", source: { book: books.srd, page: 277 } }, [{ of: [bestiary.iceDevil], parts: [{ name: "Стена льда", how: action, cost: [recharge(6)], at: point(60, { sees: true, if: [ground("ground", target)] }), do: [pickOne({ option: option("ice-devil-wall", "Стена"), do: placeDevilIce(devilIceWall) }, { option: option("ice-devil-dome", "Купол"), do: placeDevilIce(devilIceDome) })] }] }]);
export const gore = mobSkill({ id: "mob:gore", name: "Удар рогами", source: { book: books.srd } }, [
    { of: [bestiary.triceratops], parts: [blow("Удар рогами", "melee", 9, 5, [[sum(d(4, 8), 6), piercing]])] },
    { of: [bestiary.gorgon], parts: [blow("Удар рогами", "melee", 8, 5, [[sum(d(2, 12), 5), piercing]])] },
    { of: [bestiary.minotaur, bestiary.minotaurSkeleton], parts: [blow("Удар рогами", "melee", 6, 5, [[sum(d(2, 8), 4), piercing]])] },
    { of: [bestiary.rhinoceros], parts: [blow("Удар рогами", "melee", 7, 5, [[sum(d(2, 8), 5), bludgeoning]])] },
    { of: [bestiary.elephant], parts: [blow("Удар бивнями", "melee", 8, 5, [[sum(d(3, 8), 6), piercing]])] },
    { of: [bestiary.mammoth], parts: [blow("Удар бивнями", "melee", 10, 10, [[sum(d(4, 8), 7), piercing]])] },
]);
const stompProne = (hit, n) => blow("Топот", "melee", hit, 5, [[n, bludgeoning]], [], { at: creature(5, other, { if: [active(conditions.prone, target)] }) });
export const stomp = mobSkill({ id: "mob:stomp", name: "Топот", source: { book: books.srd } }, [
    { of: [bestiary.triceratops], parts: [stompProne(9, sum(d(3, 10), 6))] },
    { of: [bestiary.elephant], parts: [stompProne(8, sum(d(3, 10), 6))] },
    { of: [bestiary.mammoth], parts: [stompProne(10, sum(d(4, 10), 7))] },
]);
export const readThoughts = mobText({ id: "mob:read-thoughts", name: "Чтение мыслей", source: { book: books.srd, page: 279 } }, bestiary.doppelganger);
const presenceWard = buff({ id: "mob:presence-ward", name: "Иммунитет к присутствию" });
const terrify = (dc, harder = false) => {
    const check = save(wis, dc, { against: [conditions.frightened] });
    const repeat = harder ? save(wis, dc, { against: [conditions.frightened], edges: [worse(sees(bearer, source))] }) : check;
    const fear = debuff({ id: "mob:presence-" + dc + (harder ? "-visible" : ""), name: "Испуган", with: [conditions.frightened],
        parts: [saveEnds(repeat, on.turnEnd(bearer)), immuneAfter(presenceWard)] });
    return { name: "Ужасающее присутствие", how: action, at: around(120, chosen, { excludeCenter: true, if: [awareOf(target, me), not(mine(presenceWard))] }),
        check, do: [apply(fear, minutes(1))], orElse: [apply(presenceWard, hours(24))] };
};
export const frightfulPresence = mobSkill({ id: "mob:frightful-presence", name: "Ужасающее присутствие", source: { book: books.srd } }, [
    { of: [bestiary.ancientBlackDragon, bestiary.ancientGreenDragon, bestiary.adultRedDragon, bestiary.ancientCopperDragon], parts: [terrify(19)] },
    { of: [bestiary.adultBlackDragon, bestiary.adultGreenDragon, bestiary.ancientWhiteDragon, bestiary.adultBrassDragon, bestiary.adultCopperDragon], parts: [terrify(16)] },
    { of: [bestiary.ancientBlueDragon, bestiary.ancientBronzeDragon], parts: [terrify(20)] },
    { of: [bestiary.adultBlueDragon, bestiary.adultBronzeDragon], parts: [terrify(17)] },
    { of: [bestiary.tarrasque], parts: [terrify(17, true)] },
    { of: [bestiary.ancientRedDragon, bestiary.adultGoldDragon, bestiary.ancientSilverDragon], parts: [terrify(21)] },
    { of: [bestiary.adultWhiteDragon], parts: [terrify(14)] },
    { of: [bestiary.ancientBrassDragon, bestiary.adultSilverDragon], parts: [terrify(18)] },
    { of: [bestiary.ancientGoldDragon], parts: [terrify(24)] },
]);
const acidLine = (feet, width, dc, n) => breathAttack("Кислотное дыхание", line(feet, width), dex, dc, d(n, 8), acid);
export const acidBreath = mobSkill({ id: "mob:acid-breath", name: "Кислотное дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientBlackDragon], parts: [acidLine(90, 10, 22, 15)] },
    { of: [bestiary.adultBlackDragon, bestiary.adultCopperDragon], parts: [acidLine(60, 5, 18, 12)] },
    { of: [bestiary.youngBlackDragon], parts: [acidLine(30, 5, 14, 11)] },
    { of: [bestiary.blackDragonWyrmling], parts: [acidLine(15, 5, 11, 5)] },
    { of: [bestiary.ancientCopperDragon], parts: [acidLine(90, 10, 22, 14)] },
    { of: [bestiary.youngCopperDragon], parts: [acidLine(40, 5, 14, 9)] },
    { of: [bestiary.copperDragonWyrmling], parts: [acidLine(20, 5, 11, 4)] },
]);
export const legendTailAttack = mobSkill({ id: "mob:legend-tail-attack", name: "Атака хвостом", source: { book: books.srd } }, [{ of: [bestiary.ancientBlackDragon, bestiary.adultBlackDragon, bestiary.ancientBlueDragon, bestiary.adultBlueDragon, bestiary.ancientGreenDragon, bestiary.adultGreenDragon, bestiary.ancientRedDragon, bestiary.adultRedDragon, bestiary.ancientWhiteDragon, bestiary.adultWhiteDragon, bestiary.ancientBrassDragon, bestiary.adultBrassDragon, bestiary.ancientBronzeDragon, bestiary.adultBronzeDragon, bestiary.ancientCopperDragon, bestiary.adultCopperDragon, bestiary.ancientGoldDragon, bestiary.adultGoldDragon, bestiary.ancientSilverDragon, bestiary.adultSilverDragon], parts: [{ name: "Атака хвостом", ...afterTurn(1), do: [again(tail)] }] }]);
const beatWings = (radius, dc, add) => ({
    name: "Атака крыльями", ...afterTurn(2), do: [
        each(around(radius, other), attempt(save(dex, dc, { against: [conditions.prone] }), [damage(sum(d(2, 6), add), bludgeoning), apply(conditions.prone)])),
        move("walk", "half", { way: "fly", to: me }),
    ],
});
export const legendWingAttack = mobSkill({ id: "mob:legend-wing-attack", name: "Атака крыльями", source: { book: books.srd } }, [
    { of: [bestiary.ancientBlackDragon, bestiary.ancientGreenDragon, bestiary.ancientCopperDragon], parts: [beatWings(15, 23, 8)] },
    { of: [bestiary.adultBlackDragon, bestiary.adultGreenDragon, bestiary.adultWhiteDragon, bestiary.adultBrassDragon, bestiary.adultCopperDragon], parts: [beatWings(10, 19, 6)] },
    { of: [bestiary.ancientBlueDragon, bestiary.ancientBronzeDragon], parts: [beatWings(15, 24, 9)] },
    { of: [bestiary.adultBlueDragon, bestiary.adultBronzeDragon], parts: [beatWings(10, 20, 7)] },
    { of: [bestiary.ancientRedDragon, bestiary.ancientGoldDragon, bestiary.ancientSilverDragon], parts: [beatWings(15, 25, 10)] },
    { of: [bestiary.adultRedDragon, bestiary.adultGoldDragon], parts: [beatWings(10, 22, 8)] },
    { of: [bestiary.ancientWhiteDragon, bestiary.ancientBrassDragon], parts: [beatWings(15, 22, 8)] },
    { of: [bestiary.adultSilverDragon], parts: [beatWings(10, 21, 8)] },
]);
export const poisonBreath = mobSkill({ id: "mob:poison-breath", name: "Ядовитое дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientGreenDragon], parts: [breathAttack("Ядовитое дыхание", cone(90), con, 22, d(22, 6), poison)] },
    { of: [bestiary.adultGreenDragon], parts: [breathAttack("Ядовитое дыхание", cone(60), con, 18, d(16, 6), poison)] },
    { of: [bestiary.youngGreenDragon], parts: [breathAttack("Ядовитое дыхание", cone(30), con, 14, d(12, 6), poison)] },
    { of: [bestiary.greenDragonWyrmling], parts: [breathAttack("Ядовитое дыхание", cone(15), con, 11, d(6, 6), poison)] },
    { of: [bestiary.ironGolem], parts: [breathAttack("Ядовитое дыхание", cone(15), con, 19, d(10, 8), poison, recharge(6))] },
]);
const frostCone = (feet, dc, n) => breathAttack("Морозное дыхание", cone(feet), con, dc, d(n, 8), cold);
export const coldBreath = mobSkill({ id: "mob:cold-breath", name: "Морозное дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientWhiteDragon], parts: [frostCone(90, 22, 16)] },
    { of: [bestiary.adultWhiteDragon], parts: [frostCone(60, 19, 12)] },
    { of: [bestiary.youngWhiteDragon], parts: [frostCone(30, 15, 10)] },
    { of: [bestiary.whiteDragonWyrmling], parts: [frostCone(15, 12, 5)] },
    { of: [bestiary.ancientSilverDragon], parts: [frostCone(90, 24, 15)] },
    { of: [bestiary.adultSilverDragon], parts: [frostCone(60, 20, 13)] },
    { of: [bestiary.youngSilverDragon], parts: [frostCone(30, 17, 12)] },
    { of: [bestiary.silverDragonWyrmling], parts: [frostCone(15, 13, 4)] },
    { of: [bestiary.iceMephit], parts: [breathAttack("Морозное дыхание", cone(15), dex, 10, d(2, 4), cold, recharge(6))] },
    { of: [bestiary.winterWolf], parts: [breathAttack("Морозное дыхание", cone(15), dex, 12, d(4, 8), cold)] },
]);
const dragonExhale = (name, length, check, ...steps) => ({
    name, how: action, cost: [recharge(5, dragonBreathPool)], at: area(cone(length), "self", other), check, do: steps,
});
const sleepingGas = debuff({ id: "mob:sleeping-gas", name: "Усыплён", with: [conditions.unconscious], ends: [on.hurt(bearer)],
    parts: [{ name: "Разбудить", how: action, by: helper, helpers: 5, do: [endThis] }] });
const sleepGas = (length, dc, n) => dragonExhale("Усыпляющее дыхание", length, save(con, dc, { against: [conditions.unconscious] }), apply(sleepingGas, minutes(n)));
export const sleepBreath = mobSkill({ id: "mob:sleep-breath", name: "Усыпляющее дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientBrassDragon], parts: [sleepGas(90, 21, 10)] },
    { of: [bestiary.adultBrassDragon], parts: [sleepGas(60, 18, 10)] },
    { of: [bestiary.youngBrassDragon], parts: [sleepGas(30, 14, 5)] },
    { of: [bestiary.brassDragonWyrmling], parts: [sleepGas(15, 11, 1)] },
]);
const repel = (dc, distance) => dragonExhale("Отталкивающее дыхание", 30, save(str, dc), move("push", distance));
export const repulsionBreath = mobSkill({ id: "mob:repulsion-breath", name: "Отталкивающее дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientBronzeDragon], parts: [repel(23, 60)] },
    { of: [bestiary.adultBronzeDragon], parts: [repel(19, 60)] },
    { of: [bestiary.youngBronzeDragon], parts: [repel(15, 40)] },
    { of: [bestiary.bronzeDragonWyrmling], parts: [repel(12, 30)] },
]);
const retryGas = (name, id, length, dc, ability, mods, states = []) => {
    const check = save(ability, dc, { against: states });
    const gas = debuff({ id: "mob:gas-" + id + "-" + dc, name, with: states, mods, parts: [saveEnds(check, on.turnEnd(bearer))] });
    return dragonExhale(name, length, check, apply(gas, minutes(1)));
};
const slowGas = (length, dc) => retryGas("Замедляющее дыхание", "slow", length, dc, con, [
    ban(["reaction"]), speedTimes(0.5), ban(["attack"], undefined, turnOf(bearer), attacked(bearer, anyone)), oneOf("action", "bonus"),
]);
export const slowingBreath = mobSkill({ id: "mob:slowing-breath", name: "Замедляющее дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientCopperDragon], parts: [slowGas(90, 22)] },
    { of: [bestiary.adultCopperDragon], parts: [slowGas(60, 18)] },
    { of: [bestiary.youngCopperDragon], parts: [slowGas(30, 14)] },
    { of: [bestiary.copperDragonWyrmling], parts: [slowGas(15, 11)] },
]);
const weakGas = (length, dc) => retryGas("Ослабляющее дыхание", "weak", length, dc, str, [
    dis(stats.attack, usesAbility(str)), dis(stats.check(str)), dis(stats.save(str)),
]);
export const weakeningBreath = mobSkill({ id: "mob:weakening-breath", name: "Ослабляющее дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientGoldDragon], parts: [weakGas(90, 24)] },
    { of: [bestiary.adultGoldDragon], parts: [weakGas(60, 21)] },
    { of: [bestiary.youngGoldDragon], parts: [weakGas(30, 17)] },
    { of: [bestiary.goldDragonWyrmling], parts: [weakGas(15, 13)] },
]);
const paralyzeGas = (length, dc) => retryGas("Парализующее дыхание", "paralyze", length, dc, con, [], [conditions.paralyzed]);
export const paralyzingBreath = mobSkill({ id: "mob:paralyzing-breath", name: "Парализующее дыхание", source: { book: books.srd } }, [
    { of: [bestiary.ancientSilverDragon], parts: [paralyzeGas(90, 24)] },
    { of: [bestiary.adultSilverDragon], parts: [paralyzeGas(60, 20)] },
    { of: [bestiary.youngSilverDragon], parts: [paralyzeGas(30, 17)] },
    { of: [bestiary.silverDragonWyrmling], parts: [paralyzeGas(15, 13)] },
]);
export const steamBreath = mobSkill({ id: "mob:steam-breath", name: "Паровое дыхание", source: { book: books.srd } }, [
    { of: [bestiary.dragonTurtle], parts: [dragonExhale("Паровое дыхание", 60, save(con, 18, { half: true, against: [fire] }), damage(d(15, 6), fire, { ignores: "underwater" }))] },
    { of: [bestiary.steamMephit], parts: [breathAttack("Паровое дыхание", cone(15), dex, 10, d(1, 8), fire, recharge(6))] },
]);
export const club = mobSkill({ id: "mob:club", name: "Дубинка", source: { book: books.srd } }, [
    { of: [bestiary.acolyte, bestiary.commoner], parts: [blow("Дубинка", "melee", 2, 5, [[d(1, 4), bludgeoning]])] },
    { of: [bestiary.harpy], parts: [blow("Дубинка", "melee", 3, 5, [[sum(d(1, 4), 1), bludgeoning]])] },
    { of: [bestiary.dryad], parts: [
            blow("Дубинка", "melee", 2, 5, [[d(1, 4), bludgeoning]], [], { needs: [not(maintains(natureClub))] }),
            blow("Дубинка (с заклинанием «Дубинка»)", "melee", 6, 5, [[sum(d(1, 8), 4), bludgeoning]], [], { needs: [maintains(natureClub)] }),
        ] },
]);
const dryadWard = buff({ id: "mob:dryad-ward", name: "Иммунитет к очарованию фей" });
const dryadSave = save(wis, 14, { magic: true, against: [conditions.charmed] });
const dryadFriend = (id, n) => debuff({ id: "mob:dryad-" + id, name: "Друг дриады", nature: "magic", single: n,
    with: [conditions.charmed], needs: [samePlane(bearer, source), not(dead(source))], parts: [
        { name: "Сопротивляться", how: free, on: on.hurtBy(friends, bearer), at: at(bearer), check: dryadSave, orElse: [apply(dryadWard, hours(24), { source }), endThis] },
        { name: "Отпустить", how: bonus, by: source, do: [endThis] },
    ] });
export const feyCharm = mobSkill({ id: "mob:fey-charm", name: "Очарование фей", source: { book: books.srd, page: 304 } }, [{ of: [bestiary.dryad], parts: [{ name: "Очарование фей", how: action, at: creature(30, other, { sees: true,
                    if: [sees(target, me), any(isType(target, types.humanoid), isType(target, types.beast)), not(mine(dryadWard))] }),
                check: dryadSave, do: [when([isType(target, types.humanoid)], [apply(dryadFriend("humanoid", 1), hours(24))], [apply(dryadFriend("beast", 3), hours(24))])],
                orElse: [apply(dryadWard, hours(24))] }] }]);
export const warPick = mobSkill({ id: "mob:war-pick", name: "Боевая кирка", source: { book: books.srd } }, [
    { of: [bestiary.deepGnomeSvirfneblin], parts: [blow("Боевая кирка", "melee", 4, 5, [[sum(d(1, 8), 2), piercing]])] },
    { of: [bestiary.duergar], parts: [blow("Боевая кирка", "melee", 4, 5, [[sum(d(1, 8), 2), piercing]], [], { needs: [not(active(duergarLarge))] })] },
    { of: [bestiary.duergar], parts: [blow("Боевая кирка (увеличен)", "melee", 4, 5, [[sum(d(2, 8), 2), piercing]], [], { needs: [active(duergarLarge)] })] },
]);
export const whirlwind = mobSkill({ id: "mob:whirlwind", name: "Вихрь", source: { book: books.srd, page: 305 } }, [{ of: [bestiary.airElemental], parts: [{ name: "Вихрь", how: action, cost: [recharge(4)], at: around(0, other), check: save(str, 13, { half: true, against: [conditions.prone] }),
                do: [damage(sum(d(3, 8), 2), bludgeoning), move("push", 20, { direction: "random",
                        collision: { per: 10, dice: d(1, 6), type: bludgeoning, save: save(dex, 13), prone: true } }), apply(conditions.prone)] }] }]);
const igniteTouch = (hit, hurt, event, tick) => {
    const flames = debuff({ id: "mob:flames-" + event.at, name: "Горит", parts: [
            { name: "Огонь", how: auto, on: event, at: at(bearer), do: [damage(tick, fire)] },
            { name: "Потушить", how: action, helpers: 5, do: [endThis] },
        ] });
    return blow("Касание", "melee", hit, 5, [[hurt, fire]], [when([any(not(isObject(target)), flammable(target))], [apply(flames)])], { at: eitherAt(creature(5, other), object(5)) });
};
export const touch = mobSkill({ id: "mob:touch", name: "Касание", source: { book: books.srd } }, [
    { of: [bestiary.fireElemental], parts: [igniteTouch(6, sum(d(2, 6), 3), on.turnStart(bearer), d(1, 10))] },
    { of: [bestiary.magmin], parts: [igniteTouch(4, d(2, 6), on.turnEnd(bearer), d(1, 6))] },
]);
const waterGrip = mobGrip("water-elemental", 14, 0, [conditions.restrained], [
    { name: "Сдавливание", how: auto, on: on.turnStart(source), at: at(bearer), do: [damage(sum(d(2, 8), 4), bludgeoning)] },
], [ban(["breathe"], undefined, not(breathesIn("water", bearer)))]);
export const inCube = debuff({ id: "mob:ooze-cube", name: "Внутри куба", with: [conditions.restrained], mods: [totalCover, ban(["breathe"]), carried(source)],
    parts: [
        { name: "Кислота", how: auto, on: on.turnStart(source), at: at(bearer), do: [damage(d(6, 6), acid)] },
        { name: "Вырваться", how: action, at: at(bearer), check: test(str, 12), do: [endThis, move("beside", 5, { near: source })] },
    ] });
const cubeHit = [damage(d(3, 6), acid), apply(inCube, forever, { source: me })];
// Одна и та же проверка при движении куба и входе в него. Входящий бросает с помехой.
export const engulfOne = (who, enters) => ({
    name: "Поглотить", how: auto, on: enters ? on.near(other, me, 0) : on.near(me, other, 0), at: at(who),
    needs: [not(mine(inCube, who)), sizeUpTo(who, sizes.large), roomFor(me, inCube, { large: 1, medium: 4 })],
    check: save(dex, 12, { edges: enters ? [worse()] : [] }), do: cubeHit,
    orElse: [pickBy(who, { option: option("cube-back", "Отступить"), do: [move("push", 5)] }, { option: option("cube-side", "Шаг в сторону"), do: [move("slide", 5)] }, { option: option("cube-stay", "Остаться"), do: cubeHit })],
});
const rollingCube = buff({ id: "mob:rolling-cube", name: "Поглощение", mods: [ignore("creatures", sizeUpTo(target, sizes.large))], parts: [engulfOne(victim, false)] });
export const moundGrip = mobGrip("mound", 14, 5, []);
const inMound = debuff({ id: "mob:in-mound", name: "Поглощён насыпью", single: true, with: [conditions.blinded, conditions.restrained],
    mods: [ban(["breathe"]), carried(source)], parts: [{ name: "Раздавливание", how: auto, on: on.turnStart(source), at: at(bearer),
            check: save(con, 14), do: [damage(sum(d(2, 8), 4), bludgeoning)] }] });
export const whelm = mobSkill({ id: "mob:whelm", name: "Поглощение", source: { book: books.srd } }, [
    { of: [bestiary.waterElemental], parts: [
            { name: "Поглощение", how: action, cost: [recharge(4)], at: around(0, other), check: save(str, 15),
                do: [damage(sum(d(2, 8), 4), bludgeoning), when([sizeUpTo(target, sizes.large), roomFor(me, waterGrip, { large: 1, medium: 2 })], [apply(waterGrip)])],
                orElse: [move("beside", 5, { near: me })] },
            { name: "Вытащить", how: action, by: helper, helpers: 5, at: eitherAt(creature(0, other, { of: me, if: [mine(waterGrip)] }), object(0, "any", { of: me })),
                check: test(str, 14), do: [end([waterGrip]), move("beside", 5, { near: me })] },
        ] },
    { of: [bestiary.gelatinousCube], parts: [{ name: "Поглощение", how: action, at: at(me),
                do: [apply(rollingCube, untilActionEnd), move("walk", "speed")] }] },
    { of: [bestiary.shamblingMound], parts: [{ name: "Поглощение", how: action, needs: [not(beside(0, me, other, { which: [mine(inMound)] }))],
                at: creature("any", other, { if: [sizeUpTo(target, sizes.medium), grapples(me, target)] }), do: [apply(inMound)] }] },
]);
export const shortsword = mobSkill({ id: "mob:shortsword", name: "Короткий меч", source: { book: books.srd } }, [
    { of: [bestiary.assassin], parts: [blow("Короткий меч", "melee", 6, 5, [[sum(d(1, 6), 3), piercing]], [venomHit(15, d(7, 6))])] },
    { of: [bestiary.drow, bestiary.wererat, bestiary.skeleton, bestiary.scout, bestiary.spy], parts: [blow("Короткий меч", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.halfRedDragonVeteran, bestiary.satyr, bestiary.veteran], parts: [blow("Короткий меч", "melee", 5, 5, [[sum(d(1, 6), 3), piercing]])] },
    { of: [bestiary.medusa], parts: [blow("Короткий меч", "melee", 5, 5, [[sum(d(1, 6), 2), piercing]])] },
]);
export const handCrossbow = mobSkill({ id: "mob:hand-crossbow", name: "Ручной арбалет", source: { book: books.srd } }, [
    { of: [bestiary.drow], parts: [blow("Ручной арбалет", "ranged", 4, [30, 120], [[sum(d(1, 6), 2), piercing]], [attempt(poisonSave(13), [apply(conditions.poisoned, hours(1)), when([not(totalFrom(9))], [apply(knockedOutByVenom, asLong(active(conditions.poisoned, bearer)))])])])] },
    { of: [bestiary.wererat, bestiary.spy], parts: [blow("Ручной арбалет", "ranged", 4, [30, 120], [[sum(d(1, 6), 2), piercing]])] },
]);
const webShot = (hit, dc, ...limits) => {
    const net = debuff({ id: "mob:snared-" + dc, name: "Паутина", with: [conditions.restrained], parts: [breakFree(action, test(str, dc))],
        body: { ac: 10, hp: 5, weak: [fire], immune: [bludgeoning, poison, psychic] } });
    return blow("Паутина", "ranged", hit, [30, 60], [], [apply(net)], { at: creature(30, other, { long: 60, if: limits }), cost: [recharge(5)] });
};
export const webMob = mobSkill({ id: "mob:web", name: "Паутина", source: { book: books.srd } }, [
    { of: [bestiary.ettercap], parts: [webShot(4, 11, sizeUpTo(target, sizes.large))] },
    { of: [bestiary.giantSpider], parts: [webShot(5, 12)] },
]);
export const battleaxe = mobSkill({ id: "mob:battleaxe", name: "Боевой топор", source: { book: books.srd, page: 308 } }, [
    { of: [bestiary.ettin], parts: [blow("Боевой топор", "melee", 7, 5, [[sum(d(2, 8), 5), slashing]])] },
]);
const lingeringShriek = buff({ id: "mob:shriek-fading", name: "Визг", mods: [audible(300)], ends: [on.disturbed(bearer, 30, "brightOrCreature")] });
const shrieking = buff({ id: "mob:shriek", name: "Визг", mods: [audible(300)], parts: [
        { name: "Затихнуть", how: auto, on: on.quiet(bearer, 30, "brightOrCreature"), at: at(bearer), do: [endThis, apply(lingeringShriek, rounds(d(1, 4)))] },
    ] });
export const shriek = mobSkill({ id: "mob:shriek", name: "Визг", source: { book: books.srd, page: 309 } }, [{ of: [bestiary.shrieker], parts: [{ name: "Визг", how: reaction, on: on.disturbed(me, 30, "brightOrCreature"), at: at(me), do: [apply(shrieking)] }] }]);
export const rottingTouch = mobSkill({ id: "mob:rotting-touch", name: "Гнилостное касание", source: { book: books.srd, page: 309 } }, [
    { of: [bestiary.violetFungus], parts: [blow("Гнилостное касание", "melee", 2, 10, [[d(1, 8), necrotic]])] },
]);
const djinniElement = choice("mob:djinni-damage", "Вид урона", [lightning, thunder]);
export const scimitar = mobSkill({ id: "mob:scimitar", name: "Скимитар", source: { book: books.srd } }, [
    { of: [bestiary.djinni], parts: [blow("Скимитар", "melee", 9, 5, [[sum(d(2, 6), 5), slashing]], [damage(d(1, 6), djinniElement)], { choose: [djinniElement] })] },
    { of: [bestiary.efreeti], parts: [blow("Скимитар", "melee", 10, 5, [[sum(d(2, 6), 6), slashing], [d(2, 6), fire]])] },
    { of: [bestiary.goblin], parts: [blow("Скимитар", "melee", 4, 5, [[sum(d(1, 6), 2), slashing]])] },
    { of: [bestiary.weretiger, bestiary.banditCaptain], parts: [blow("Скимитар", "melee", 5, 5, [[sum(d(1, 6), 3), slashing]])] },
    { of: [bestiary.bandit, bestiary.cultist], parts: [blow("Скимитар", "melee", 3, 5, [[sum(d(1, 6), 1), slashing]])] },
]);
const whirled = debuff({ id: "mob:whirled", name: "Подхвачен вихрем", with: [conditions.restrained], needs: [inside("this", bearer)],
    parts: [{ name: "Освободить", how: action, helpers: 5, check: test(str, 18), at: at(bearer), do: [move("outside", 0, { of: "this" }), endThis] }] });
const whirlingAir = zone({ id: "mob:whirling-air", name: "Вихрь", shape: cylinder(5, 30), carries: whirled, needs: [sees(source, "this")],
    parts: [{ name: "Затянуть", how: auto, on: on.entered(other, undefined, not(same(actor, source))), at: at(actor), check: save(str, 18, { magic: true, against: [conditions.restrained] }), do: [apply(whirled)] }] });
export const createWhirlwind = mobSkill({ id: "mob:create-whirlwind", name: "Создание вихря", source: { book: books.srd, page: 310 } }, [{ of: [bestiary.djinni], parts: [
            { name: "Создание вихря", how: action, at: point(120, { sees: true }), do: [place(whirlingAir, { lasts: concentration(forever) })] },
            { name: "Сместить вихрь", how: action, needs: [placed(whirlingAir)], do: [shift(whirlingAir, 60)] },
        ] }]);
export const witheringTouch = mobSkill({ id: "mob:withering-touch", name: "Иссушающее касание", source: { book: books.srd, page: 311 } }, [
    { of: [bestiary.ghost], parts: [blow("Иссушающее касание", "melee", 5, 5, [[sum(d(4, 6), 3), necrotic]])] },
]);
const heartstone = item("mob:heartstone", "Камень сердца");
const etherealShift = buff({ id: "mob:ethereal", name: "На Эфирном плане", nature: "magic", mods: [away("ethereal")] });
const visibleSpirit = buff({ id: "mob:visible-spirit", name: "Пограничный Эфирный", mods: [away("ethereal")] });
const etherealWalk = (plane, ...needs) => [
    { name: "На Эфирный план", how: action, needs: [onPlane(me, "material"), ...needs], at: at(me), do: [apply(plane, forever)] },
    { name: "На Материальный план", how: action, needs: [onPlane(me, "ethereal"), ...needs], at: at(me), do: [end([plane]), move("back", "any")] },
];
export const etherealness = mobSkill({ id: "mob:etherealness", name: "Эфирность", source: { book: books.srd } }, [
    { of: [bestiary.ghost], parts: [passive("Видимость между планами", [acrossPlanes("material", "ethereal")]), ...etherealWalk(visibleSpirit)] },
    { of: [bestiary.nightHag], parts: etherealWalk(etherealShift, carries(heartstone)), gives: [{ what: heartstone }] },
    { of: [bestiary.succubusIncubus], parts: etherealWalk(etherealShift) },
]);
const visageWard = buff({ id: "mob:visage-ward", name: "Иммунитет к облику" });
const visageSave = save(wis, 13, { against: [conditions.frightened] });
const visageFear = debuff({ id: "mob:visage-fear", name: "Испуг", with: [conditions.frightened], parts: [saveEnds(visageSave, on.turnEnd(bearer)), immuneAfter(visageWard)] });
export const horrifyingVisage = mobSkill({ id: "mob:horrifying-visage", name: "Ужасающий облик", source: { book: books.srd, page: 311 } }, [{ of: [bestiary.ghost], parts: [{ name: "Ужасающий облик", how: action, at: around(60, other, { if: [sees(target, me), not(isType(target, types.undead)), not(mine(visageWard))] }),
                check: visageSave, do: [apply(visageFear, minutes(1)), when([not(totalFrom(9))], [recordRoll("age", times(d(1, 4), 10)), tell("Старение снимает Высшее восстановление, но только в первые сутки")])],
                orElse: [apply(visageWard, hours(24))] }] }]);
const possessionWard = buff({ id: "mob:possession-ward", name: "Иммунитет к одержимости" });
const possessedBody = debuff({ id: "mob:possessed-body", name: "Одержимость", nature: "possession", single: true,
    mods: [control("rule", { of: source }), pause(["training"]), ban(["concentrate"]), retainStats(source, int, wis, cha), immuneTo([conditions.charmed, conditions.frightened])],
    ends: [on.dropped(bearer), on.saveFailed(source, saveAgainst("turning"))], parts: [
        { name: "Выйти", how: bonus, by: source, do: [endThis] }, immuneAfter(possessionWard),
    ] });
const hidingGhost = buff({ id: "mob:hiding-ghost", name: "В чужом теле", nature: "possession", needs: [active(possessedBody, source)], mods: [away("elsewhere", undefined, not(saveAgainst("turning")))],
    parts: [{ name: "Вернуться", how: auto, on: on.ended(bearer), do: [move("beside", 5, { to: bearer, near: source })] }] });
export const possession = mobSkill({ id: "mob:possession", name: "Одержимость", source: { book: books.srd, page: 311 } }, [{ of: [bestiary.ghost], parts: [{ name: "Одержимость", how: action, cost: [recharge(6)], at: creature(5, other, { sees: true, if: [isType(target, types.humanoid), not(mine(possessionWard))] }),
                check: save(cha, 13, { against: ["possession"] }), do: [apply(possessedBody, forever), apply(hidingGhost, forever, { to: me, source: target })],
                orElse: [apply(possessionWard, hours(24))] }] }]);
const thrownRock = (total, range, n, then = []) => blow("Камень", "ranged", total, range, [[n, bludgeoning]], then, { check: attack("ranged", "weapon", { total, tags: [blows.rock] }) });
export const rock = mobSkill({ id: "mob:rock", name: "Камень", source: { book: books.srd } }, [
    { of: [bestiary.stoneGiant], parts: [thrownRock(9, [60, 240], sum(d(4, 10), 6), [tripOnHit(17)])] },
    { of: [bestiary.cloudGiant], parts: [thrownRock(12, [60, 240], sum(d(4, 10), 8))] },
    { of: [bestiary.fireGiant], parts: [thrownRock(11, [60, 240], sum(d(4, 10), 7))] },
    { of: [bestiary.frostGiant], parts: [thrownRock(9, [60, 240], sum(d(4, 10), 6))] },
    { of: [bestiary.hillGiant], parts: [thrownRock(8, [60, 240], sum(d(3, 10), 5))] },
    { of: [bestiary.stormGiant], parts: [thrownRock(14, [60, 240], sum(d(4, 12), 9))] },
    { of: [bestiary.treant], parts: [thrownRock(10, [60, 180], sum(d(4, 10), 6))] },
    { of: [bestiary.ape], parts: [thrownRock(5, [25, 50], sum(d(1, 6), 3))] },
    { of: [bestiary.giantApe], parts: [thrownRock(9, [50, 100], sum(d(7, 6), 6))] },
]);
export const greataxe = mobSkill({ id: "mob:greataxe", name: "Секира", source: { book: books.srd } }, [
    { of: [bestiary.frostGiant], parts: [blow("Секира", "melee", 9, 10, [[sum(d(3, 12), 6), slashing]])] },
    { of: [bestiary.werebear], parts: [blow("Секира", "melee", 7, 5, [[sum(d(1, 12), 4), slashing]])] },
    { of: [bestiary.minotaur, bestiary.minotaurSkeleton], parts: [blow("Секира", "melee", 6, 5, [[sum(d(2, 12), 4), slashing]])] },
    { of: [bestiary.orc, bestiary.berserker], parts: [blow("Секира", "melee", 5, 5, [[sum(d(1, 12), 3), slashing]])] },
]);
export const greatclub = mobSkill({ id: "mob:greatclub", name: "Палица", source: { book: books.srd } }, [
    { of: [bestiary.hillGiant], parts: [blow("Палица", "melee", 8, 10, [[sum(d(3, 8), 5), bludgeoning]])] },
    { of: [bestiary.stoneGiant], parts: [blow("Палица", "melee", 9, 15, [[sum(d(3, 8), 6), bludgeoning]])] },
    { of: [bestiary.ogre], parts: [blow("Палица", "melee", 6, 5, [[sum(d(2, 8), 4), bludgeoning]])] },
]);
export const rockCatching = mobSkill({ id: "mob:rock-catching", name: "Ловля камня", source: { book: books.srd, page: 313 } }, [{ of: [bestiary.stoneGiant], parts: [{ name: "Ловля камня", how: reaction, on: on.damage(other, me, rockLike, damageIs(bludgeoning)),
                at: at(me), check: save(dex, 10), orElse: [bendDamage({ none: true }), itemStep("catch", "ammo")] }] }]);
export const lightningStrike = mobSkill({ id: "mob:lightning-strike", name: "Удар молнии", source: { book: books.srd, page: 313 } }, [{ of: [bestiary.stormGiant], parts: [{ name: "Удар молнии", how: action, cost: [recharge(5)], at: area(sphere(10), 500, anyone, { sees: true }),
                check: save(dex, 17, { half: true, magic: true, against: [lightning] }), do: [damage(d(12, 8), lightning, { magic: true })] }] }]);
export const bites = mobSkill({ id: "mob:bites", name: "Укусы", source: { book: books.srd } }, [
    { of: [bestiary.gibberingMouther], parts: [blow("Укусы", "melee", 2, 5, [[d(5, 6), piercing]], [
                when([sizeUpTo(target, sizes.medium)], [tripOnHit(10)]), when([dead(target)], [itemStep("destroy", "corpse")])
            ])] },
    { of: [bestiary.swarmOfPoisonousSnakes], parts: [blow("Укусы", "melee", 6, 0, [], [
                when([hpIs(me, "atMostHalf")], [damage(d(1, 6), piercing)], [damage(d(2, 6), piercing)]), venomHit(10, d(4, 6))
            ])] },
    { of: [bestiary.swarmOfBats], parts: [blow("Укусы", "melee", 4, 0, [[d(2, 4), piercing]], [], { needs: [not(hpIs(me, "atMostHalf"))] })] },
    { of: [bestiary.swarmOfInsects], parts: [blow("Укусы", "melee", 3, 0, [[d(4, 4), piercing]], [], { needs: [not(hpIs(me, "atMostHalf"))] })] },
    { of: [bestiary.swarmOfQuippers], parts: [blow("Укусы", "melee", 5, 0, [[d(4, 6), piercing]], [], { needs: [not(hpIs(me, "atMostHalf"))] })] },
    { of: [bestiary.swarmOfRats], parts: [blow("Укусы", "melee", 2, 0, [[d(2, 6), piercing]], [], { needs: [not(hpIs(me, "atMostHalf"))] })] },
    { of: [bestiary.swarmOfBats], parts: [blow("Укусы (половина стаи)", "melee", 4, 0, [[d(1, 4), piercing]], [], { needs: [hpIs(me, "atMostHalf")] })] },
    { of: [bestiary.swarmOfInsects], parts: [blow("Укусы (половина стаи)", "melee", 3, 0, [[d(2, 4), piercing]], [], { needs: [hpIs(me, "atMostHalf")] })] },
    { of: [bestiary.swarmOfQuippers], parts: [blow("Укусы (половина стаи)", "melee", 5, 0, [[d(2, 6), piercing]], [], { needs: [hpIs(me, "atMostHalf")] })] },
    { of: [bestiary.swarmOfRats], parts: [blow("Укусы (половина стаи)", "melee", 2, 0, [[d(1, 6), piercing]], [], { needs: [hpIs(me, "atMostHalf")] })] },
]);
export const blindingSpittle = mobSkill({ id: "mob:blinding-spittle", name: "Ослепляющая слюна", source: { book: books.srd, page: 314 } }, [{ of: [bestiary.gibberingMouther], parts: [{ name: "Ослепляющая слюна", how: action, cost: [recharge(5)], at: area(sphere(5), 15, anyone, { sees: true }),
                check: save(dex, 13, { against: [conditions.blinded] }), do: [apply(conditions.blinded, untilNextEnd(me))] }] }]);
export const spear = mobSkill({ id: "mob:spear", name: "Копьё", source: { book: books.srd } }, [
    { of: [bestiary.gnoll, bestiary.werewolf], parts: [
            versatileBlow("Копьё", 4, sum(d(1, 6), 2), sum(d(1, 8), 2), piercing),
            blow("Копьё", "ranged", 4, [20, 60], [[sum(d(1, 6), 2), piercing]]),
        ] },
    { of: [bestiary.merfolk], parts: [
            versatileBlow("Копьё", 2, d(1, 6), d(1, 8), piercing),
            blow("Копьё", "ranged", 2, [20, 60], [[d(1, 6), piercing]]),
        ] },
    { of: [bestiary.sahuagin, bestiary.guard, bestiary.tribalWarrior], parts: [
            versatileBlow("Копьё", 3, sum(d(1, 6), 1), sum(d(1, 8), 1), piercing),
            blow("Копьё", "ranged", 3, [20, 60], [[sum(d(1, 6), 1), piercing]]),
        ] },
    { of: [bestiary.salamander], parts: [
            versatileBlow("Копьё", 7, sum(d(2, 6), 4), sum(d(2, 8), 4), piercing, [[d(1, 6), fire]]),
            blow("Копьё", "ranged", 7, [20, 60], [[sum(d(2, 6), 4), piercing], [d(1, 6), fire]]),
        ] },
    { of: [bestiary.gladiator], parts: [
            versatileBlow("Копьё", 7, sum(d(2, 6), 4), sum(d(2, 8), 4), piercing),
            blow("Копьё", "ranged", 7, [20, 60], [[sum(d(2, 6), 4), piercing]]),
        ] },
]);
export const poisonedDart = mobSkill({ id: "mob:poisoned-dart", name: "Отравленный дротик", source: { book: books.srd, page: 315 } }, [{ of: [bestiary.deepGnomeSvirfneblin], parts: [blow("Отравленный дротик", "ranged", 4, [30, 120], [[sum(d(1, 4), 2), piercing]], [attempt(poisonSave(12), [apply(lastingPoison(12, "svirfneblin"), minutes(1))])])] }]);
export const shortbow = mobSkill({ id: "mob:shortbow", name: "Короткий лук", source: { book: books.srd } }, [
    { of: [bestiary.sprite], parts: [blow("Короткий лук", "ranged", 6, [40, 160], [[1, piercing]], [attempt(poisonSave(10), [apply(conditions.poisoned, minutes(1)), when([not(totalFrom(6))], [apply(knockedOutByVenom, minutes(1))])])])] },
    { of: [bestiary.goblin, bestiary.skeleton], parts: [blow("Короткий лук", "ranged", 4, [80, 320], [[sum(d(1, 6), 2), piercing]])] },
    { of: [bestiary.satyr], parts: [blow("Короткий лук", "ranged", 5, [80, 320], [[sum(d(1, 6), 3), piercing]])] },
]);
const clayHaste = buff({ id: "mob:clay-haste", name: "Ускорен", nature: "magic", mods: [num(stats.ac, 2), adv(stats.save(dex))],
    parts: [{ name: "Удар", how: bonus, do: [again(slam)] }] });
export const hasteMob = mobSkill({ id: "mob:haste", name: "Ускорение", source: { book: books.srd, page: 315 } }, [{ of: [bestiary.clayGolem], parts: [{ name: "Ускорение", how: action, at: at(me), cost: [recharge(5)], do: [apply(clayHaste, untilNextEnd(me))] }] }]);
export const sword = mobSkill({ id: "mob:sword", name: "Меч", source: { book: books.srd, page: 317 } }, [
    { of: [bestiary.ironGolem], parts: [blow("Меч", "melee", 13, 10, [[sum(d(3, 10), 7), slashing]])] },
]);
const stoneSlowSave = save(wis, 17, { magic: true });
const stoneSlow = debuff({ id: "mob:stone-slow", name: "Замедлен", nature: "magic",
    mods: [ban(["reaction"]), speedTimes(0.5), oneOf("action", "bonus"), ban(["attack"], undefined, turnOf(bearer), attacked(bearer, anyone))],
    parts: [saveEnds(stoneSlowSave, on.turnEnd(bearer))] });
export const slowMob = mobSkill({ id: "mob:slow", name: "Замедление", source: { book: books.srd, page: 317 } }, [{ of: [bestiary.stoneGolem], parts: [{ name: "Замедление", how: action, cost: [recharge(5)], at: around(10, chosen, { excludeCenter: true, sees: true }), check: stoneSlowSave, do: [apply(stoneSlow, minutes(1))] }] }]);
const gorgonSave = save(con, 13, { against: [conditions.petrified] });
const gorgonGas = debuff({ id: "mob:gorgon-gas", name: "Окаменение", with: [conditions.restrained], parts: [
        { name: "Окаменеть", how: auto, on: on.turnStart(bearer), do: [later(on.turnEnd(bearer), attempt(gorgonSave, [apply(conditions.petrified, forever, { source })], [], { at: at(bearer) }), endThis)] },
    ] });
export const petrifyingBreath = mobSkill({ id: "mob:petrifying-breath", name: "Окаменяющее дыхание", source: { book: books.srd, page: 317 } }, [{ of: [bestiary.gorgon], parts: [{ name: "Окаменяющее дыхание", how: action, cost: [recharge(5)], at: area(cone(30), "self", other), check: gorgonSave, do: [apply(gorgonGas)] }] }]);
export const spikedBoneClub = mobSkill({ id: "mob:spiked-bone-club", name: "Шипастая костяная дубинка", source: { book: books.srd, page: 318 } }, [
    { of: [bestiary.grimlock], parts: [blow("Шипастая костяная дубинка", "melee", 5, 5, [[sum(d(1, 4), 3), bludgeoning], [d(1, 4), piercing]])] },
]);
export const illusoryAppearance = mobText({ id: "mob:illusory-appearance", name: "Иллюзорная внешность", source: { book: books.srd } }, bestiary.greenHag, bestiary.seaHag);
const noTracks = buff({ id: "mob:invisible-passage", name: "Невидимый проход", with: [conditions.invisible], mods: [ban(["traces"])], nature: "magic" });
export const invisiblePassage = mobSkill({ id: "mob:invisible-passage", name: "Невидимый проход", source: { book: books.srd, page: 319 } }, [{ of: [bestiary.greenHag], parts: [{ ...vanish([on.cast(bearer)], forever, [], noTracks), name: "Невидимый проход" }] }]);
export const nightmareHaunting = mobText({ id: "mob:nightmare-haunting", name: "Кошмарное преследование", source: { book: books.srd, page: 319 } }, bestiary.nightHag);
export const deathGlare = mobSkill({ id: "mob:death-glare", name: "Смертельный взгляд", source: { book: books.srd, page: 320 } }, [{ of: [bestiary.seaHag], parts: [{ name: "Смертельный взгляд", how: action, at: creature(30, other, { sees: true, if: [sees(target, me), active(conditions.frightened, target)] }),
                check: save(wis, 11, { magic: true }), do: [kill("zero")] }] }]);
export const heavyCrossbow = mobSkill({ id: "mob:heavy-crossbow", name: "Тяжёлый арбалет", source: { book: books.srd } }, [
    { of: [bestiary.halfRedDragonVeteran, bestiary.veteran], parts: [blow("Тяжёлый арбалет", "ranged", 3, [100, 400], [[sum(d(1, 10), 1), piercing]])] },
    { of: [bestiary.knight, bestiary.thug], parts: [blow("Тяжёлый арбалет", "ranged", 2, [100, 400], [[d(1, 10), piercing]])] },
]);
const songWard = buff({ id: "mob:song-ward", name: "Иммунитет к песне" });
const sungThisTurn = buff({ id: "mob:sung-this-turn", name: "Поёт" });
const harpySinging = buff({ id: "mob:singing", name: "Песня гарпии", needs: [able(bearer), canSpeak(bearer)], parts: [
        { name: "Продолжать петь", how: bonus, at: at(bearer), needs: [not(active(sungThisTurn, bearer))], do: [apply(sungThisTurn, untilTurnEnd(bearer))] },
        { name: "Оборвать песню", how: free, do: [endThis] },
        { name: "Песня стихает", how: auto, on: on.turnEnd(bearer, not(active(sungThisTurn, bearer))), do: [endThis] },
    ] });
const songSave = save(wis, 11, { magic: true, against: [conditions.charmed] });
const lured = debuff({ id: "mob:lured", name: "Манящая песнь", nature: "magic", with: [conditions.charmed], also: [conditions.incapacitated], needs: [active(harpySinging, source)],
    mods: [must("approach", turnOf(bearer), beyond(5, bearer, source))], parts: [
        { name: "Сопротивляться", how: free, on: [on.beforeDanger(bearer), on.hurt(bearer, not(causedBy(source))), on.turnEnd(bearer)],
            at: at(bearer), check: songSave, orElse: [apply(songWard, hours(24), { source }), endThis] },
    ] });
export const luringSong = mobSkill({ id: "mob:luring-song", name: "Манящая песнь", source: { book: books.srd, page: 321 } }, [{ of: [bestiary.harpy], parts: [
            { name: "Манящая песнь", how: action, needs: [canSpeak(me)], do: [apply(harpySinging, forever, { to: me }), apply(sungThisTurn, untilTurnEnd(me), { to: me }),
                    each(around(300, other, { if: [isType(target, types.humanoid, types.giant), hears(target, me), not(mine(songWard)), not(active(lured, target))] }), attempt(songSave, [apply(lured)], [apply(songWard, hours(24))]))] },
        ] }]);
export const dagger = mobSkill({ id: "mob:dagger", name: "Кинжал", source: { book: books.srd } }, [
    { of: [bestiary.kobold, bestiary.cultFanatic], parts: [blow("Кинжал", "melee", 4, 5, [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.lamia, bestiary.banditCaptain], parts: [blow("Кинжал", "melee", 5, 5, [[sum(d(1, 4), 3), piercing]])] },
    { of: [bestiary.archmage], parts: [blow("Кинжал", "melee", 6, 5, [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.archmage], parts: [blow("Кинжал", "ranged", 6, [20, 60], [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.banditCaptain], parts: [blow("Кинжал", "ranged", 5, [20, 60], [[sum(d(1, 4), 3), piercing]])] },
    { of: [bestiary.cultFanatic], parts: [blow("Кинжал", "ranged", 4, [20, 60], [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.mage], parts: [blow("Кинжал", "melee", 5, 5, [[sum(d(1, 4), 2), piercing]])] },
    { of: [bestiary.mage], parts: [blow("Кинжал", "ranged", 5, [20, 60], [[sum(d(1, 4), 2), piercing]])] },
]);
export const sling = mobSkill({ id: "mob:sling", name: "Праща", source: { book: books.srd, page: 324 } }, [
    { of: [bestiary.kobold], parts: [blow("Праща", "ranged", 4, [30, 120], [[sum(d(1, 4), 2), bludgeoning]])] },
]);
export const fling = mobSkill({ id: "mob:fling", name: "Швыряние", source: { book: books.srd, page: 324 } }, [{ of: [bestiary.kraken], parts: [{ name: "Швыряние", how: action, at: eitherAt(object("any", "any", { if: [heldInHandBy(me)] }), creature("any", other, { if: [grapples(me, target), sizeUpTo(target, sizes.large)] })),
                do: [end([conditions.grappled], { source: me }), move("push", 60, { direction: "chosen",
                        collision: { per: 10, dice: d(1, 6), type: bludgeoning, save: save(dex, 18), prone: true } }), creatureHit(apply(conditions.prone))] }] }]);
export const lightningStorm = mobSkill({ id: "mob:lightning-storm", name: "Грозовой шторм", source: { book: books.srd, page: 324 } }, [{ of: [bestiary.kraken], parts: [{ name: "Грозовой шторм", how: action, at: eitherAt(creature(120, other, { sees: true, count: 3, repeat: true }), object(120, "any", { sees: true, count: 3, repeat: true })),
                check: save(dex, 23, { half: true, magic: true, against: [lightning] }), do: [damage(d(4, 10), lightning, { magic: true })] }] }]);
export const legendTentacleAttackOrFling = mobSkill({ id: "mob:legend-tentacle-attack-or-fling", name: "Атака щупальцем или швыряние", source: { book: books.srd, page: 324 } }, [{ of: [bestiary.kraken], parts: [{ name: "Атака щупальцем или швыряние", ...afterTurn(1), do: [again([tentacle, fling])] }] }]);
const krakenInk = zone({ id: "mob:kraken-ink", name: "Чернила кракена", shape: sphere(60), corners: true,
    mods: [obscured("heavy", not(same(bearer, source)))], parts: [
        { name: "Яд", how: auto, on: on.turnEnd(other, not(same(actor, source)), inside("this", actor)), at: at(actor), check: poisonSave(23, true), do: [damage(d(3, 10), poison)] },
    ] });
const inkInCurrent = tell("Сильное течение уносит чернила раньше срока");
const afterInk = buff({ id: "mob:ink-escape", name: "Рывок", parts: [{ name: "Рывок", how: bonus, do: [again(acts.dash), endThis] }] });
const inkJet = (radius) => {
    const ink = zone({ id: "mob:ink-" + radius, name: "Чернила", shape: sphere(radius), mods: [obscured("heavy")] });
    return { name: "Чернильное облако", how: action, cost: [uses(1, "short")], needs: [underwater(me)],
        do: [place(ink, { around: me, lasts: minutes(1) }), inkInCurrent, apply(afterInk, untilTurnEnd(me), { to: me })] };
};
export const legendInkCloud = mobSkill({ id: "mob:legend-ink-cloud", name: "Чернильное облако", source: { book: books.srd } }, [
    { of: [bestiary.kraken], parts: [{ name: "Чернильное облако", ...afterTurn(3), needs: [underwater(me)],
                do: [place(krakenInk, { lasts: untilNextEnd(me), around: me }), inkInCurrent] }] },
    { of: [bestiary.giantOctopus], parts: [inkJet(20)] },
    { of: [bestiary.octopus], parts: [inkJet(5)] },
]);
const lamiaCurse = debuff({ id: "mob:lamia-curse", name: "Одурманен", nature: "curse", mods: [dis(stats.save(wis)), dis(stats.checks)] });
export const intoxicatingTouch = mobSkill({ id: "mob:intoxicating-touch", name: "Одурманивающее касание", source: { book: books.srd, page: 325 } }, [{ of: [bestiary.lamia], parts: [{ name: "Одурманивающее касание", how: action, at: creature(5, other), check: attack("melee", "spell", { total: 5 }), do: [apply(lamiaCurse, hours(1))] }] }]);
const lichSave = save(con, 18, { against: [conditions.paralyzed], magic: true });
const lichParalysis = debuff({ id: "mob:lich-paralysis", name: "Паралич", with: [conditions.paralyzed], parts: [saveEnds(lichSave, on.turnEnd(bearer))] });
export const paralyzingTouch = mobSkill({ id: "mob:paralyzing-touch", name: "Парализующее касание", source: { book: books.srd, page: 325 } }, [{ of: [bestiary.lich], parts: [{ name: "Парализующее касание", how: action, at: creature(5, other), check: attack("melee", "spell", { total: 12 }),
                do: [damage(d(3, 6), cold, { magic: true }), attempt(lichSave, [apply(lichParalysis, minutes(1))])] }] }]);
export const legendCantrip = mobSkill({ id: "mob:legend-cantrip", name: "Заговор", source: { book: books.srd, page: 325 } }, [{ of: [bestiary.lich], parts: [{ name: "Заговор", ...afterTurn(1), do: [again({ cantrip: true })] }] }]);
const lichWard = buff({ id: "mob:lich-ward", name: "Иммунитет к взгляду" });
const lichGazeSave = save(wis, 18, { magic: true, against: [conditions.frightened] });
const lichFear = debuff({ id: "mob:lich-fear", name: "Испуган", nature: "magic", with: [conditions.frightened], parts: [saveEnds(lichGazeSave, on.turnEnd(bearer)), immuneAfter(lichWard)] });
export const legendFrighteningGaze = mobSkill({ id: "mob:legend-frightening-gaze", name: "Пугающий взгляд", source: { book: books.srd, page: 325 } }, [{ of: [bestiary.lich], parts: [{ name: "Пугающий взгляд", ...afterTurn(2), at: creature(10, other, { sees: true, if: [not(mine(lichWard))] }),
                check: lichGazeSave, do: [apply(lichFear, minutes(1))], orElse: [apply(lichWard, hours(24))] }] }]);
export const legendDisruptLife = mobSkill({ id: "mob:legend-disrupt-life", name: "Разрушение жизни", source: { book: books.srd, page: 325 } }, [{ of: [bestiary.lich], parts: [{ name: "Разрушение жизни", ...afterTurn(3), at: around(20, other, { if: [not(isType(target, types.undead))] }),
                check: save(con, 18, { magic: true, half: true, against: [necrotic] }), do: [damage(d(6, 6), necrotic, { magic: true })] }] }]);
export const heavyClub = mobSkill({ id: "mob:heavy-club", name: "Тяжёлая дубинка", source: { book: books.srd, page: 326 } }, [
    { of: [bestiary.lizardfolk], parts: [blow("Тяжёлая дубинка", "melee", 4, 5, [[sum(d(1, 6), 2), bludgeoning]])] },
]);
export const spikedShield = mobSkill({ id: "mob:spiked-shield", name: "Шипастый щит", source: { book: books.srd, page: 326 } }, [
    { of: [bestiary.lizardfolk], parts: [blow("Шипастый щит", "melee", 4, 5, [[sum(d(1, 6), 2), piercing]])] },
]);
export const maul = mobSkill({ id: "mob:maul", name: "Молот", source: { book: books.srd, page: 327 } }, [
    { of: [bestiary.wereboar], parts: [blow("Молот", "melee", 5, 5, [[sum(d(2, 6), 3), bludgeoning]])] },
]);
export const tusks = mobSkill({ id: "mob:tusks", name: "Клыки", source: { book: books.srd, page: 327 } }, [{ of: [bestiary.wereboar], parts: [blow("Клыки", "melee", 5, 5, [[sum(d(2, 6), 3), slashing]], [when([isType(target, types.humanoid)], [
                    attempt(save(con, 12), [apply(debuff({ id: "mob:curse-wereboar", name: "Ликантропия кабана-оборотня", nature: "curse" }), forever)])
                ])])] }]);
export const manticoreSpikes = pool("mob:tail-spikes", "Шипы хвоста", 24, "never");
export const tailSpike = mobSkill({ id: "mob:tail-spike", name: "Шип хвоста", source: { book: books.srd, page: 329 } }, [
    { of: [bestiary.manticore], parts: [blow("Шип хвоста", "ranged", 5, [100, 200], [[sum(d(1, 8), 3), piercing]], [], { cost: [spend(manticoreSpikes)] })] },
]);
export const snakeHair = mobSkill({ id: "mob:snake-hair", name: "Змеиные волосы", source: { book: books.srd, page: 330 } }, [
    { of: [bestiary.medusa], parts: [blow("Змеиные волосы", "melee", 5, 5, [[sum(d(1, 4), 2), piercing], [d(4, 6), poison]])] },
]);
const dustSave = save(dex, 10, { against: [conditions.blinded] });
const dustInEyes = debuff({ id: "mob:dust-in-eyes", name: "Пыль в глазах", with: [conditions.blinded], parts: [saveEnds(dustSave, on.turnEnd(bearer))] });
export const blindingBreath = mobSkill({ id: "mob:blinding-breath", name: "Ослепляющее дыхание", source: { book: books.srd, page: 330 } }, [{ of: [bestiary.dustMephit], parts: [{ name: "Ослепляющее дыхание", how: action, cost: [recharge(6)], at: area(cone(15), "self", other),
                check: dustSave, do: [apply(dustInEyes, minutes(1))] }] }]);
const harpoonPull = creatureHit(when([sizeUpTo(target, sizes.huge)], [attempt(contest(str, str), [move("pull", 20)])]));
export const harpoon = mobSkill({ id: "mob:harpoon", name: "Гарпун", source: { book: books.srd, page: 332 } }, [{ of: [bestiary.merrow], parts: [blow("Гарпун", "melee", 6, 5, [[sum(d(2, 6), 4), piercing]], [harpoonPull]),
            blow("Гарпун", "ranged", 6, [20, 60], [[sum(d(2, 6), 4), piercing]], [harpoonPull])] }]);
const mimicGlue = debuff({ id: "mob:adhesive", name: "Прилип", needs: [changedForm(source)], mods: [ban(["leave"], source)] });
const mimicGrapple = debuff({ id: "mob:adhesive-grip", name: "Схвачен мимиком", with: [conditions.grappled], needs: [changedForm(source), able(source), within(5, bearer, source)],
    parts: [breakFree(action, test([skills.athletics, skills.acrobatics], 13, { edges: [worse()] }))] });
export const mimicAdhesion = when([isObject(target)], [itemStep("stick", "any")], [when([sizeUpTo(target, sizes.huge)], [apply(mimicGrapple)], [apply(mimicGlue)])]);
export const pseudopod = mobSkill({ id: "mob:pseudopod", name: "Ложноножка", source: { book: books.srd } }, [
    { of: [bestiary.mimic], parts: [blow("Ложноножка", "melee", 5, 5, [[sum(d(1, 8), 3), bludgeoning]], [when([changedForm(me)], [mimicAdhesion])], { at: eitherAt(creature(5, other), object(5)) })] },
    { of: [bestiary.blackPudding], parts: [blow("Ложноножка", "melee", 5, 5, [[sum(d(1, 6), 3), bludgeoning], [d(4, 8), acid]], [itemStep("corrode", "armor", { mundane: true, penalty: 1, limit: 10 })])] },
    { of: [bestiary.grayOoze], parts: [blow("Ложноножка", "melee", 3, 5, [[sum(d(1, 6), 1), bludgeoning], [d(2, 6), acid]], [itemStep("corrode", "armor", { mundane: true, material: "metal", penalty: 1, limit: 10 })])] },
    { of: [bestiary.gelatinousCube], parts: [blow("Ложноножка", "melee", 4, 5, [[d(3, 6), acid]])] },
    { of: [bestiary.ochreJelly], parts: [blow("Ложноножка", "melee", 4, 5, [[sum(d(2, 6), 2), bludgeoning], [d(1, 6), acid]])] },
]);
const rotLoss = debuff({ id: "mob:rot-loss", name: "Истощение от гнили", nature: "curse", stacks: Infinity, mods: [num(stats.maxHp, times(-1, of("stacks")))] });
const mummyRot = debuff({ id: "mob:mummy-rot", name: "Гниль мумии", nature: "curse", mods: [ban(["heal"])], parts: [
        { name: "Гниение", how: auto, on: on.every(hours(24)), at: at(bearer), do: [apply(rotLoss, forever, { source, stacks: d(3, 6) }),
                when([maxHpUpTo(bearer, 0)], [kill("dead"), itemStep("destroy", "corpse")])] },
        { name: "Восстановить максимум", how: auto, on: on.ended(bearer), at: at(bearer), do: [end([rotLoss], { source })] },
    ] });
const mummyFist = (hit, physical, rot, dc) => blow("Гниющий кулак", "melee", hit, 5, [[physical, bludgeoning], [rot, necrotic]], [creatureHit(attempt(save(con, dc), [apply(mummyRot, forever)]))]);
export const rottingFist = mobSkill({ id: "mob:rotting-fist", name: "Гниющий кулак", source: { book: books.srd } }, [
    { of: [bestiary.mummy], parts: [mummyFist(5, sum(d(2, 6), 3), d(3, 6), 12)] },
    { of: [bestiary.mummyLord], parts: [mummyFist(9, sum(d(3, 6), 4), d(6, 6), 16)] },
]);
const mummyWard = buff({ id: "mob:mummy-ward", name: "Иммунитет к взору мумий" });
const mummyLordWard = buff({ id: "mob:mummy-lord-ward", name: "Иммунитет к взору владык", with: [mummyWard] });
const mummyGlare = (dc, ward) => ({ name: "Ужасающий взор", how: action,
    at: creature(60, other, { sees: true, if: [sees(target, me), not(active(ward, target))] }), check: save(wis, dc, { magic: true, against: [conditions.frightened] }),
    do: [apply(conditions.frightened, untilNextEnd(me)), when([not(totalFrom(dc - 4))], [apply(conditions.paralyzed, untilNextEnd(me))])],
    orElse: [apply(ward, hours(24))] });
export const dreadfulGlare = mobSkill({ id: "mob:dreadful-glare", name: "Ужасающий взор", source: { book: books.srd } }, [
    { of: [bestiary.mummy], parts: [mummyGlare(11, mummyWard)] },
    { of: [bestiary.mummyLord], parts: [mummyGlare(16, mummyLordWard)] },
]);
export const legendAttack = mobSkill({ id: "mob:legend-attack", name: "Атака", source: { book: books.srd } }, [
    { of: [bestiary.mummyLord], parts: [{ name: "Атака", ...afterTurn(1), do: [again([rottingFist, dreadfulGlare])] }] },
    { of: [bestiary.tarrasque], parts: [{ name: "Атака", ...afterTurn(1), do: [again([claw, tail])] }] },
]);
export const legendBlindingDust = mobSkill({ id: "mob:legend-blinding-dust", name: "Ослепляющая пыль", source: { book: books.srd, page: 334 } }, [{ of: [bestiary.mummyLord], parts: [{ name: "Ослепляющая пыль", ...afterTurn(1), at: around(5, other), check: save(con, 16, { magic: true, against: [conditions.blinded] }), do: [apply(conditions.blinded, untilNextEnd(target))] }] }]);
export const legendBlasphemousWord = mobSkill({ id: "mob:legend-blasphemous-word", name: "Богохульное слово", source: { book: books.srd, page: 334 } }, [{ of: [bestiary.mummyLord], parts: [{ name: "Богохульное слово", ...afterTurn(2), at: around(10, other, { if: [hears(target, me), not(isType(target, types.undead))] }),
                check: save(con, 16, { magic: true, against: [conditions.stunned] }), do: [apply(conditions.stunned, untilNextEnd(me))] }] }]);
const negativeEnergy = debuff({ id: "mob:negative-energy", name: "Отрицательная энергия", nature: "magic", mods: [ban(["heal"])] });
export const legendChannelNegativeEnergy = mobSkill({ id: "mob:legend-channel-negative-energy", name: "Высвобождение отрицательной энергии", source: { book: books.srd, page: 334 } }, [{ of: [bestiary.mummyLord], parts: [{ name: "Высвобождение отрицательной энергии", ...afterTurn(2), at: area(sphere(60), "self", anyone, { corners: true, through: true }), do: [apply(negativeEnergy, untilNextEnd(me))] }] }]);
const sandstorm = form({ id: "mob:sandstorm", name: "Песчаный вихрь", mods: [
        immuneDamage("all"), immuneTo([conditions.grappled, conditions.petrified, conditions.prone, conditions.restrained, conditions.stunned]),
    ] });
export const legendWhirlwindOfSand = mobSkill({ id: "mob:legend-whirlwind-of-sand", name: "Песчаный вихрь", source: { book: books.srd, page: 334 } }, [{ of: [bestiary.mummyLord], parts: [{ name: "Песчаный вихрь", ...afterTurn(2), at: at(me), do: [transform(sandstorm, untilActionEnd), move("walk", 60), end("form")] }] }]);
export const spitPoison = mobSkill({ id: "mob:spit-poison", name: "Плевок ядом", source: { book: books.srd, page: 335 } }, [{ of: [bestiary.guardianNaga], parts: [blow("Плевок ядом", "ranged", 8, [15, 30], [], [venomHit(15, d(10, 8))])] }]);
const etherealCompanions = creature(5, other, { if: [willing(target), samePlane(target)], count: 3 });
export const etherealStride = mobSkill({ id: "mob:ethereal-stride", name: "Эфирный шаг", source: { book: books.srd, page: 336 } }, [{ of: [bestiary.nightmare], parts: [
            { name: "На Эфирный план", how: action, at: at(me), needs: [onPlane(me, "material")], do: [each(etherealCompanions, apply(etherealShift)), apply(etherealShift)] },
            { name: "На Материальный план", how: action, at: at(me), needs: [onPlane(me, "ethereal")], do: [
                    each(etherealCompanions, end([etherealShift]), move("back", "any")), end([etherealShift]), move("back", "any")
                ] },
        ] }]);
const divideOoze = (kind) => ({ name: "Разделение", how: reaction, on: on.damage(anyone, me, damageIs(lightning, slashing)),
    needs: [sizeFrom(me, sizes.medium), hpFrom(me, 10)], do: [
        summon(kind, { count: 2, near: me, turn: "own", under: "itself", hp: half(of("hp", me)), also: [setTo(stats.size, minus(of("size", me), 1))] }),
        dismiss("self"),
    ] });
export const split = mobSkill({ id: "mob:split", name: "Разделение", source: { book: books.srd } }, [
    { of: [bestiary.blackPudding], parts: [divideOoze(bestiary.blackPudding)] },
    { of: [bestiary.ochreJelly], parts: [divideOoze(bestiary.ochreJelly)] },
]);
export const tentacleSlam = mobSkill({ id: "mob:tentacle-slam", name: "Удар щупальцами", source: { book: books.srd, page: 339 } }, [{ of: [bestiary.otyugh], parts: [{ name: "Удар щупальцами", how: action, at: around(10, other, { if: [mine(otyughGrip)] }),
                check: save(con, 14, { half: true, against: [conditions.stunned] }), do: [damage(sum(d(2, 6), 3), bludgeoning), apply(conditions.stunned, untilNextEnd(me))] }] }]);
export const tailStinger = mobSkill({ id: "mob:tail-stinger", name: "Жало хвоста", source: { book: books.srd, page: 340 } }, [{ of: [bestiary.purpleWorm], parts: [blow("Жало хвоста", "melee", 9, 10, [[sum(d(3, 6), 9), piercing]], [venomHit(19, d(12, 6))])] }]);
const roperGrip = mobGrip("roper", 15, 50, [conditions.restrained], [], [dis(stats.check(str)), dis(stats.save(str))]);
export const tendril = mobSkill({ id: "mob:tendril", name: "Отросток", source: { book: books.srd, page: 342 } }, [{ of: [bestiary.roper], parts: [{ name: "Отросток", how: action, at: creature(50, other), check: attack("melee", "weapon", { total: 7 }), do: [apply(roperGrip)] }] }]);
export const reel = mobSkill({ id: "mob:reel", name: "Подтягивание", source: { book: books.srd, page: 342 } }, [{ of: [bestiary.roper], parts: [{ name: "Подтягивание", how: action, at: around(50, other, { if: [grapples(me, target)] }), do: [move("pull", 25)] }] }]);
const rustEquipment = [
    when([isArmor(target)], [itemStep("corrode", "armor", { penalty: 1, limit: 10 })]),
    when([isShield(target)], [itemStep("corrode", "shield", { penalty: 1, limit: 0 })]),
    when([isWeapon(target), heldInHandBy(holder)], [itemStep("corrode", "arm", { penalty: 1, limit: 5 })]),
];
export const antennae = mobSkill({ id: "mob:antennae", name: "Усики", source: { book: books.srd, page: 343 } }, [{ of: [bestiary.rustMonster], parts: [{ name: "Усики", how: action, at: object(5, "any", { sees: true, material: "iron", mundane: true }),
                do: [when([any(worn(target), carriedBy(target))], [attempt(save(dex, 11), [each(at(origin), ...rustEquipment)], undefined, { at: at(holder) })], [itemStep("corrode", "any", { cube: 1 })])] }] }]);
export const ram = mobSkill({ id: "mob:ram", name: "Таран", source: { book: books.srd } }, [
    { of: [bestiary.satyr], parts: [blow("Таран", "melee", 3, 5, [[sum(d(2, 4), 1), bludgeoning]])] },
    { of: [bestiary.elk], parts: [blow("Таран", "melee", 5, 5, [[sum(d(1, 6), 3), bludgeoning]])] },
    { of: [bestiary.giantElk], parts: [blow("Таран", "melee", 6, 10, [[sum(d(2, 6), 4), bludgeoning]])] },
    { of: [bestiary.giantGoat], parts: [blow("Таран", "melee", 5, 5, [[sum(d(2, 4), 3), bludgeoning]])] },
    { of: [bestiary.giantSeaHorse], parts: [blow("Таран", "melee", 3, 5, [[sum(d(1, 6), 1), bludgeoning]])] },
    { of: [bestiary.goat], parts: [blow("Таран", "melee", 3, 5, [[sum(d(1, 4), 1), bludgeoning]])] },
]);
const shadowLoss = debuff({ id: "mob:shadow-loss", name: "Вытягивание Силы", stacks: Infinity, mods: [num(stats.score(str), times(-1, of("stacks")))] });
export const strengthDrain = mobSkill({ id: "mob:strength-drain", name: "Вытягивание Силы", source: { book: books.srd, page: 344 } }, [{ of: [bestiary.shadow], parts: [{ name: "Вытягивание Силы", how: action, at: creature(5, other), check: attack("melee", "weapon", { total: 4 }),
                do: [damage(sum(d(2, 6), 2), necrotic), apply(shadowLoss, untilShortRest, { stacks: d(1, 4) }), when([scoreUpTo(target, str, 0)], [kill("dead")]),
                    when([dead(target), isType(target, types.humanoid), not(isEvil(target))], [later(on.passed(hours(d(1, 4))), when([dead(target), intact(target)], [summon(bestiary.shadow, { near: target, turn: "own", under: "itself" })]))])] }] }]);
export const shieldMob = mobSkill({ id: "mob:shield", name: "Щит", source: { book: books.srd, page: 345 } }, [{ of: [bestiary.shieldGuardian], parts: [{ name: "Щит", how: reaction, on: on.attack(anyone, master), needs: [within(5, master, me)], do: [bendRoll({ addAc: 2 })] }] }]);
const drainingTouch = (kind, total, n, dc, ...extra) => ({
    name: "Вытягивание жизни", how: action, at: creature(5, other), check: attack("melee", kind, { total }),
    do: [damage(n, necrotic), attempt(save(con, dc), drainMax("mob:life-drain-" + dc, untilLongRest)), ...extra],
});
export const lifeDrain = mobSkill({ id: "mob:life-drain", name: "Вытягивание жизни", source: { book: books.srd } }, [
    { of: [bestiary.specter], parts: [drainingTouch("spell", 4, d(3, 6), 10)] },
    { of: [bestiary.wight], parts: [drainingTouch("weapon", 4, sum(d(1, 6), 2), 13, when([dead(target), isType(target, types.humanoid)], [later(on.passed(hours(24)), when([dead(target), intact(target)], [summon(bestiary.zombie, { turn: "own", near: target, under: "me", limit: 12 })]))]))] },
    { of: [bestiary.wraith], parts: [drainingTouch("weapon", 6, sum(d(4, 8), 3), 14)] },
]);
const roars = pool("mob:roars", "Рёв", 3, "long");
const roarSave = save(wis, 18, { magic: true, against: [conditions.frightened] });
const roarFear = debuff({ id: "mob:roar-fear", name: "Испуган", nature: "magic", with: [conditions.frightened], parts: [saveEnds(roarSave, on.turnEnd(bearer))] });
const roarShock = debuff({ id: "mob:roar-shock", name: "Второй рёв", nature: "magic", with: [conditions.deafened, conditions.frightened],
    mods: [has(conditions.paralyzed, active(conditions.frightened, bearer))], parts: [{ ...saveEnds(roarSave, on.turnEnd(bearer)), needs: [active(conditions.frightened, bearer)] }] });
export const roar = mobSkill({ id: "mob:roar", name: "Рёв", source: { book: books.srd, page: 347 } }, [{ of: [bestiary.androsphinx], parts: [{ name: "Рёв", how: action, cost: [uses(3, "day"), spend(roars)], at: around(500, other, { if: [hears(target, me)] }),
                do: [when([numberFrom(poolLeft(roars), 2)], [attempt(roarSave, [apply(roarFear, minutes(1))])], [when([poolIs(roars, "left")], [attempt(roarSave, [apply(roarShock, minutes(1))])], [attempt(save(con, 18, { magic: true, half: true, against: [thunder, conditions.prone] }), [damage(d(8, 10), thunder, { magic: true }), apply(conditions.prone)])])])] }] }]);
export const legendClawAttack = mobSkill({ id: "mob:legend-claw-attack", name: "Атака когтями", source: { book: books.srd } }, [{ of: [bestiary.androsphinx, bestiary.gynosphinx], parts: [{ name: "Атака когтями", ...afterTurn(1), do: [again(claw)] }] }]);
export const legendCastASpell = mobSkill({ id: "mob:legend-cast-a-spell", name: "Наложение заклинания", source: { book: books.srd } }, [{ of: [bestiary.androsphinx, bestiary.gynosphinx], parts: [{ name: "Наложение заклинания", ...afterTurn(3), do: [again({})] }] }]);
export const heartSight = mobText({ id: "mob:heart-sight", name: "Чтение сердца", source: { book: books.srd, page: 348 } }, bestiary.sprite);
const bloodTaken = pool("mob:stirge-blood", "До насыщения", 10, "effect");
const attachedStirge = buff({ id: "mob:stirge", name: "Присосалась", mods: [carried(source), ban(["attack"])],
    needs: [not(dead(source))], parts: [
        { name: "Потеря крови", how: auto, on: on.turnStart(bearer), at: at(source),
            do: [loseHp(sum(d(1, 4), 3)), lose(bloodTaken, of("dealt"), bearer), when([poolIs(bloodTaken, "empty")], [endThis])] },
        { name: "Отцепиться", how: free, by: bearer, cost: [feet(5)], do: [endThis] },
        { name: "Отцепить", how: action, by: source, helpers: 5, do: [endThis] },
    ] });
export const bloodDrain = mobSkill({ id: "mob:blood-drain", name: "Высасывание крови", source: { book: books.srd, page: 349 } }, [{ of: [bestiary.stirge], parts: [{ name: "Высасывание крови", how: action, at: creature(5, other), check: attack("melee", "weapon", { total: 5 }),
                do: [damage(sum(d(1, 4), 3), piercing), apply(attachedStirge, forever, { to: me, source: target })] }] }]);
const fiendsWard = buff({ id: "mob:fiends-ward", name: "Иммунитет к очарованию" });
const fiendsSave = save(wis, 15, { magic: true, against: [conditions.charmed] });
const fiendsCharm = debuff({ id: "mob:fiends-charm", name: "Очарован исчадием", nature: "magic", single: true, with: [conditions.charmed], mods: [must("obey")],
    parts: [{ ...saveEnds(fiendsSave, [on.hurt(bearer)]), how: free }, immuneAfter(fiendsWard),
        // MM 285. Приказ отдают словами, поэтому о гибельном сообщает тот, кто его отдал.
        { name: "Гибельный приказ", how: free, by: source, at: at(bearer), check: fiendsSave, orElse: [endThis] }] });
export const charm = mobSkill({ id: "mob:charm", name: "Очарование", source: { book: books.srd } }, [
    { of: [bestiary.succubusIncubus], parts: [{ name: "Очарование", how: action, at: creature(30, other, { sees: true, if: [isType(target, types.humanoid), not(mine(fiendsWard))] }),
                check: fiendsSave, do: [apply(fiendsCharm, days(1))], orElse: [apply(fiendsWard, hours(24))] }] },
    { of: [bestiary.vampire], parts: [{ name: "Очарование", how: action, at: creature(30, other, { sees: true, if: [isType(target, types.humanoid), sees(target, me)] }),
                check: vampireCharmSave, do: [apply(vampireCharm, hours(24))] }] },
]);
export const drainingKiss = mobSkill({ id: "mob:draining-kiss", name: "Иссушающий поцелуй", source: { book: books.srd, page: 349 } }, [{ of: [bestiary.succubusIncubus], parts: [{ name: "Иссушающий поцелуй", how: action, at: creature("touch", other, { if: [any(mine(conditions.charmed), willing(target))] }),
                check: save(con, 15, { magic: true, half: true, against: [psychic] }), do: [damage(sum(d(5, 10), 5), psychic, { magic: true })],
                anyway: [apply(kissDrain, untilLongRest, { stacks: dealt(psychic) }), when([maxHpUpTo(target, 0)], [kill("dead")])] }] }]);
export const legendMove = mobSkill({ id: "mob:legend-move", name: "Перемещение", source: { book: books.srd } }, [
    { of: [bestiary.tarrasque], parts: [{ name: "Перемещение", ...afterTurn(1), do: [move("walk", "half", { to: me })] }] },
    { of: [bestiary.vampire], parts: [{ name: "Перемещение", ...afterTurn(1), do: [move("walk", "speed", { quiet: true, to: me })] }] },
]);
export const legendChomp = mobSkill({ id: "mob:legend-chomp", name: "Хватка", source: { book: books.srd, page: 350 } }, [{ of: [bestiary.tarrasque], parts: [{ name: "Хватка", ...afterTurn(2), do: [again([bite, swallow])] }] }]);
export const animateTrees = mobSkill({ id: "mob:animate-trees", name: "Оживление деревьев", source: { book: books.srd, page: 351 } }, [{ of: [bestiary.treant], parts: [{ name: "Оживление деревьев", how: action, cost: [uses(1, "day")], at: object(60, "any", { count: 2, sees: true, if: [isTree(target)] }),
                do: [summon(bestiary.treant, { fromTarget: true, turn: "own", under: "itself", near: target, lasts: sooner(days(1), asLong(within(120, summoned, me))),
                        ends: [on.died(me), on.died(summoned)], also: [setTo(stats.score(int), 1), setTo(stats.score(cha), 1), ban(["speak"]), only([slam])] })] },
            { name: "Укоренить", how: bonus, at: creature(120, other, { if: [summonedBy(target), isOne(target, bestiary.treant)] }), do: [dismiss(target)] }] }]);
export const horn = mobSkill({ id: "mob:horn", name: "Рог", source: { book: books.srd, page: 351 } }, [
    { of: [bestiary.unicorn], parts: [blow("Рог", "melee", 7, 5, [[sum(d(1, 8), 4), piercing]])] },
]);
const unicornShield = buff({ id: "mob:unicorn-shield", name: "Мерцающий щит", nature: "magic", mods: [num(stats.ac, 2)] });
export const legendShimmeringShield = mobSkill({ id: "mob:legend-shimmering-shield", name: "Мерцающий щит", source: { book: books.srd, page: 351 } }, [{ of: [bestiary.unicorn], parts: [{ name: "Мерцающий щит", ...afterTurn(2), at: eitherAt(at(me), creature(60, other, { sees: true })), do: [apply(unicornShield, untilNextEnd(me))] }] }]);
export const legendHealSelf = mobSkill({ id: "mob:legend-heal-self", name: "Самоисцеление", source: { book: books.srd, page: 351 } }, [{ of: [bestiary.unicorn], parts: [{ name: "Самоисцеление", ...afterTurn(3), at: at(me), do: [heal(sum(d(2, 8), 2))] }] }]);
export const unarmedStrike = mobSkill({ id: "mob:unarmed-strike", name: "Безоружный удар", source: { book: books.srd, page: 352 } }, [
    { of: [bestiary.vampire], parts: [blow("Безоружный удар", "melee", 9, 5, [], [pickOne({ option: option("vampire-hit", "Удар"), do: [damage(sum(d(1, 8), 4), bludgeoning)] }, { option: option("vampire-grip", "Захват"), do: [apply(mobGrip("vampire", 18, 5, []))] })], { check: attack("melee", "unarmed", { total: 9 }) })] },
]);
const nightCallUse = pool("mob:night-call", "Дети ночи", 1, "day");
const nightCall = (kind, count, ...needs) => ({ name: kind.name, how: action, needs: [atNight, ...needs],
    cost: [spend(nightCallUse)], do: [later(on.passed(rounds(d(1, 4))), when([not(dead(me))], [
            summon(kind, { count, near: me, under: "me", turn: "own", lasts: hours(1), ends: [on.died(me)] })
        ]))] });
export const childrenOfTheNight = mobSkill({ id: "mob:children-of-the-night", name: "Дети ночи", source: { book: books.srd, page: 352 } }, [{ of: [bestiary.vampire], parts: [nightCall(bestiary.swarmOfBats, d(2, 4)), nightCall(bestiary.swarmOfRats, d(2, 4)), nightCall(bestiary.wolf, d(3, 6), ground("outdoors")),
            { name: "Приказ", how: free, needs: [canSpeak(me)], at: creature("any", other, { count: Infinity, if: [hears(target, me), summonedBy(target), isOne(target, bestiary.swarmOfBats, bestiary.swarmOfRats, bestiary.wolf)] }), do: [order()] },
            { name: "Отпустить", how: bonus, needs: [beside("any", me, other, { which: [summonedBy(target), isOne(target, bestiary.swarmOfBats, bestiary.swarmOfRats, bestiary.wolf)] })],
                do: [dismiss(bestiary.swarmOfBats), dismiss(bestiary.swarmOfRats), dismiss(bestiary.wolf)] }] }]);
export const shock = mobSkill({ id: "mob:shock", name: "Разряд", source: { book: books.srd, page: 355 } }, [
    { of: [bestiary.willOWisp], parts: [blow("Разряд", "melee", 4, 5, [[d(2, 8), lightning]])] },
]);
export const createSpecter = mobSkill({ id: "mob:create-specter", name: "Создание спектра", source: { book: books.srd, page: 355 } }, [{ of: [bestiary.wraith], parts: [{ name: "Создание спектра", how: action, at: object(10, "corpse", { if: [isType(target, types.humanoid), violentlyKilled(target), diedWithin(target, minutes(1))] }),
                do: [summon(bestiary.specter, { near: target, turn: "own", under: "me", limit: 7 })] }] }]);
export const rake = mobSkill({ id: "mob:rake", name: "Рвущий удар", source: { book: books.srd, page: 366 } }, [
    { of: [bestiary.awakenedShrub], parts: [blow("Рвущий удар", "melee", 1, 5, [[sum(d(1, 4), -1), slashing]])] },
]);
export const tusk = mobSkill({ id: "mob:tusk", name: "Бивень", source: { book: books.srd } }, [
    { of: [bestiary.boar], parts: [blow("Бивень", "melee", 3, 5, [[sum(d(1, 6), 1), slashing]])] },
    { of: [bestiary.giantBoar], parts: [blow("Бивень", "melee", 5, 5, [[sum(d(2, 6), 3), slashing]])] },
]);
export const beaks = mobSkill({ id: "mob:beaks", name: "Клювы", source: { book: books.srd, page: 391 } }, [
    { of: [bestiary.swarmOfRavens], parts: [blow("Клювы", "melee", 4, 5, [[d(2, 6), piercing]], [], { at: creature(5, other, { if: [within(0, target)] }), needs: [not(hpIs(me, "atMostHalf"))] })] },
    { of: [bestiary.swarmOfRavens], parts: [blow("Клювы (половина стаи)", "melee", 4, 5, [[d(1, 6), piercing]], [], { at: creature(5, other, { if: [within(0, target)] }), needs: [hpIs(me, "atMostHalf")] })] },
]);
export const lightCrossbow = mobSkill({ id: "mob:light-crossbow", name: "Лёгкий арбалет", source: { book: books.srd, page: 396 } }, [
    { of: [bestiary.assassin], parts: [blow("Лёгкий арбалет", "ranged", 6, [80, 320], [[sum(d(1, 8), 3), piercing]], [venomHit(15, d(7, 6))])] },
    { of: [bestiary.bandit], parts: [blow("Лёгкий арбалет", "ranged", 3, [80, 320], [[sum(d(1, 8), 1), piercing]])] },
]);
export const quarterstaff = mobSkill({ id: "mob:quarterstaff", name: "Боевой посох", source: { book: books.srd, page: 398 } }, [
    { of: [bestiary.druid], parts: [
            versatileBlow("Боевой посох", 2, d(1, 6), d(1, 8), bludgeoning, [], [not(maintains(natureClub))]),
            blow("Боевой посох (с заклинанием «Дубинка»)", "melee", 4, 5, [[sum(d(1, 8), 2), bludgeoning]], [], { needs: [maintains(natureClub)] }),
        ] },
]);
export const shieldBash = mobSkill({ id: "mob:shield-bash", name: "Удар щитом", source: { book: books.srd, page: 399 } }, [{ of: [bestiary.gladiator], parts: [blow("Удар щитом", "melee", 7, 5, [[sum(d(2, 4), 4), bludgeoning]], [when([sizeUpTo(target, sizes.medium)], [tripOnHit(15)])], { at: creature(5, other) })] }]);
const knightLeadership = buff({ id: "mob:knight-leadership", name: "Лидерство", needs: [able(bearer)], parts: [
        { name: "Команда", how: free, by: bearer, on: [on.attack(anyone, anyone), on.save(anyone)],
            needs: [canSpeak(bearer), not(isSide(actor, foe)), within(30, actor, bearer), sees(bearer, actor), hears(actor, bearer), understands(actor)],
            do: [pickBy(actor, { option: option("leadership-die", "Добавить к4"), do: [bendRoll({ add: d(1, 4) })] }, { option: option("leadership-skip", "Отказаться"), do: [] })] },
    ] });
export const leadership = mobSkill({ id: "mob:leadership", name: "Лидерство", source: { book: books.srd, page: 400 } }, [{ of: [bestiary.knight], parts: [{ name: "Лидерство", how: action, cost: [uses(1, "short")], do: [apply(knightLeadership, minutes(1))] }] }]);
export const rapier = mobSkill({ id: "mob:rapier", name: "Рапира", source: { book: books.srd, page: 401 } }, [
    { of: [bestiary.noble], parts: [blow("Рапира", "melee", 3, 5, [[sum(d(1, 8), 1), piercing]])] },
]);
