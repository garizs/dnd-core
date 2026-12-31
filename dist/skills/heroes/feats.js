// Умения черт.
import { able, acBase, acid, action, active, actor, acts, adv, again, ally, any, anyone, apply, armHas, armorKinds, around, artificer, asLong, asSpell, at, atLeast, attack, attempt, auto, ban, bard, bearer, bendDamage, bendRoll, bendSpell, blowIs, blowMod, blows, bludgeoning, bonus, books, both, buff, card, carries, cause, causedBy, cha, choice, chosen, cleric, cold, con, concentrationSave, conditions, conscious, contest, creature, critical, d, damage, damageIs, dc, dead, debuff, dex, did, dis, druid, eitherAt, end, endThis, evade, fire, focus, foe, forever, free, friends, from, gain, heal, hears, hideIn, hitDice, holder, holding, holdingProficient, hours, hpIs, ignore, immuneTo, int, isObject, item, itemStep, knows, knowsBefore, level, light, lightning, long, me, mine, minutes, mod, mounted, move, movedAtLeast, multiply, myTurn, natural, not, num, object, of, on, oncePerTurn, option, other, ownWeapon, passive, pause, pickOne, picked, piercing, poison, pool, poolIs, prof, proficient, proficientArm, props, reaction, resist, save, saveAgainst, saveOf, say, schools, scoreFrom, sees, singleTarget, sizeVs, skill, skills, slashing, slot, slotFrom, soleWeapon, sorcerer, source, speed, speedSet, spellIs, spend, stabilize, stats, stop, str, succeeded, sum, target, telepathy, tell, tempHp, thunder, times, tools, tune, understands, unseen, untilNextEnd, untilNextStart, untilTurnEnd, useUp, uses, usesAbility, victim, warlock, weapon, weapons, wearing, when, willing, wis, withAdvantage, withThis, within, wizard } from "../kit/index.js";
import { healersKit, kitUse } from "./common.js";
import { dispelMagic, nondetection } from "../spells/level3.js";
import { blindnessDeafness, blur, detectThoughts, invisibility, levitate, mistyStep, passWithoutTrace } from "../spells/level2.js";
import { detectMagic, disguiseSelf, longstrider } from "../spells/level1.js";
import { artisanSets } from "./artificer.js";
import { mageHand, spectralHand } from "../spells/level0.js";
import { dragonBreaths, lucky, relentlessEndurance } from "./races.js";
// ── Книга игрока ──
/** Подручный предмет в роли оружия. */
export const improvisedWeapon = ownWeapon("improvised", "Подручный предмет");
export const tavernBrawler = skill({ id: "tavern-brawler", name: "Драчун", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    passive("Кость безоружного", [weapon([blows.unarmed], { die: d(1, 4) })]),
    passive("Владение подручным", [weapon([improvisedWeapon], { proficient: true })]),
    { name: "Захват", how: bonus, on: on.hit(me, anyone, any(blowIs(blows.unarmed), armHas(improvisedWeapon))), needs: [myTurn], at: at(victim), do: [again(acts.grapple, { at: at(victim) })] },
]);
const grapplerHolds = asLong(mine(conditions.grappled, target));
export const grappler = skill({ id: "grappler", name: "Борец", from: { feat: true }, source: { book: books.srd, page: 75 } }, [
    passive("Атаки по захваченному", [adv(stats.attack, mine(conditions.grappled, victim))]),
    { name: "Скрутить", how: action, at: creature("weapon", other, { if: [mine(conditions.grappled)] }), check: contest(skills.athletics, [skills.athletics, skills.acrobatics]),
        do: [apply(conditions.restrained, grapplerHolds), apply(conditions.restrained, grapplerHolds, { to: me })] },
]);
const actorPosing = say("Выдаёте себя за другого человека");
export const actorFeat = skill({ id: "actor", name: "Артистичный", from: { feat: true }, source: { book: books.phb, page: 165 } }, [
    passive("Чужая личина", [adv(stats.check(skills.deception), actorPosing), adv(stats.check(skills.performance), actorPosing)]),
    { name: "Подражать голосу", how: free, needs: [say("Слушали этот голос или звук не меньше 1 минуты")], at: creature("any", other, { if: [hears(target, me)] }), check: contest(skills.deception, skills.insight),
        orElse: [tell("Слушатель понял, что звук поддельный")] },
]);
export const alert = skill({ id: "alert", name: "Бдительный", from: { feat: true }, source: { book: books.phb, page: 165 } }, [
    passive("Инициатива", [num(stats.initiative, 5)]),
    passive("Не застать врасплох", [immuneTo("surprise")], conscious(me)),
    passive("Скрытый враг без преимущества", [ignore("hiddenAttacker")]),
]);
export const athlete = skill({ id: "athlete", name: "Атлетичный", from: { feat: true }, source: { book: books.phb, page: 165 } }, [
    passive("Быстро встать", [ignore("standCost")]),
    passive("Лазание", [ignore("climbCost")]),
    passive("Прыжок с разбега", [ignore("runUp")], movedAtLeast(5)),
]);
export const warCaster = skill({ id: "war-caster", name: "Боевой заклинатель", from: { feat: true }, source: { book: books.phb, page: 165 } }, [
    passive("Концентрация", [adv(stats.concentration)]),
    { name: "Занятые руки", how: auto, on: on.cast(me), needs: [holding(blows.armed, armorKinds.shield)], do: [bendSpell({ still: true })] },
    { name: "Заклинание вместо атаки", how: reaction, on: on.leavesReach(foe, me), needs: [sees(me, actor)], do: [again({ time: "action", single: true }, { at: at(actor) })] },
]);
export const luckPoints = pool("lucky-feat", "Очки удачи", 3, "long");
export const luckyFeat = skill({ id: "lucky-feat", name: "Везунчик", from: { feat: "lucky" }, source: { book: books.phb, page: 165 } }, [
    { name: "Свой бросок", how: free, on: [on.attackRolled(me, anyone), on.checkRolled(me), on.saveRolled(me)], cost: [spend(luckPoints)], do: [bendRoll({ reroll: "takeEither", cancelsWith: luckPoints })] },
    { name: "Атака по вам", how: free, on: on.attackRolled(other, me), cost: [spend(luckPoints)], do: [bendRoll({ reroll: "takeEither", cancelsWith: luckPoints })] },
]);
// Висит на скакуне: bearer — он, source — всадник. Садясь, всадник сам его и вешает.
const mountGuarded = buff({ id: "mounted-combatant", name: "Скакун бойца", needs: [mounted(source)], mods: [evade(dex, able(source))], parts: [
        { name: "Атака по пешему", how: auto, by: source, on: on.attack(source, anyone, blowIs(blows.melee), not(mounted(victim)), sizeVs(victim, -1, bearer)), needs: [able(source)], do: [bendRoll({ mode: "advantage" })] },
        { name: "Закрыть скакуна", how: free, by: source, on: on.attack(anyone, bearer), needs: [able(source)], do: [stop("attack", { redirect: at(source) })] },
    ] });
export const mountedCombatant = skill({ id: "mounted-combatant", name: "Верховой боец", from: { feat: true }, source: { book: books.phb, page: 166 } }, [
    { name: "В седле", how: auto, on: on.used(me, acts.mount), needs: [mounted(me)], at: at(victim), do: [apply(mountGuarded, asLong(mounted(me)))] },
]);
export const observant = skill({ id: "observant", name: "Внимательный", from: { feat: true }, source: { book: books.phb, page: 166 } }, [passive("Пассивные чувства", [num(stats.passive(skills.perception), 5), num(stats.passive(skills.investigation), 5)])]);
export const inspiringLeader = skill({ id: "inspiring-leader", name: "Воодушевляющий лидер", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    { name: "Воодушевить", how: long(minutes(10)), cost: [uses(1, "short", "target")], at: creature(30, friends, { count: 6, if: [any(sees(target, me), hears(target, me)), understands(target)] }), do: [tempHp(sum(level(), mod(cha)))] },
]);
export const savageAttacker = skill({ id: "savage-attacker", name: "Дикий атакующий", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    { name: "Перебросить урон", how: free, on: on.damage(me, anyone, blowIs(blows.melee, blows.weapon)), cost: [oncePerTurn], do: [bendDamage({ reroll: "takeEither", only: "weapon" })] },
]);
export const dualWielder = skill({ id: "dual-wielder", name: "Использование двух оружий", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    passive("КД", [num(stats.ac, 1)], holding(blows.meleeWeapon), not(soleWeapon), not(holding(blows.twoHanded)), not(holding(blows.rangedWeapon))),
    passive("Два нелёгких оружия", [ignore("offhandLight")]),
    { name: "Сменить оружие", how: free, needs: [myTurn], cost: [oncePerTurn], do: [pickOne({ option: option("draw-both", "Достать оба"), do: [itemStep("draw", "weapons", { count: 2, oneHanded: true, to: me })] }, { option: option("stow-both", "Убрать оба"), do: [itemStep("stow", "weapons", { count: 2, oneHanded: true, to: me })] })] },
]);
const delverTrap = say("Это ловушка"), delverDoor = say("Ищете потайную дверь");
export const dungeonDelver = skill({ id: "dungeon-delver", name: "Исследователь подземелий", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    passive("Потайные двери", [adv(stats.check(skills.perception), delverDoor), adv(stats.check(skills.investigation), delverDoor)]),
    passive("Спасброски от ловушек", [adv(stats.saves, delverTrap)]),
    passive("Сопротивление ловушкам", [resist("all", delverTrap)]),
]);
export const tough = skill({ id: "tough", name: "Крепкий", from: { feat: true }, source: { book: books.phb, page: 167 } }, [passive("Максимум хитов", [num(stats.maxHp, times(2, level()))])]);
export const healer = skill({ id: "healer", name: "Лекарь", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    { name: "Поднять умирающего", how: action, needs: [carries(healersKit)], cost: [kitUse], at: creature("touch", anyone, { if: [hpIs(target, "zero"), not(dead(target))] }), do: [stabilize(), heal(1)] },
    { name: "Подлечить", how: action, needs: [carries(healersKit)], cost: [kitUse, uses(1, "short", "target")], at: creature("touch", anyone), do: [heal(sum(d(1, 6), 4, of("hitDice", target)))] },
]);
const cleaveReady = buff({ id: "great-weapon-master-cleave", name: "Удар вдогонку", parts: [{ name: "Ударить ещё раз", how: bonus, do: [again(acts.meleeStrike), endThis] }] });
const heavySwing = buff({ id: "great-weapon-master-swing", name: "Размах", ends: [on.miss(bearer, anyone)], parts: [
        { name: "+10 к урону", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon)), do: [bendDamage({ add: 10 }), endThis] },
    ] });
export const greatWeaponMaster = skill({ id: "great-weapon-master", name: "Мастер большого оружия", from: { feat: true }, source: { book: books.phb, page: 167 } }, [
    { name: "Открыть удар вдогонку", how: auto, on: [on.hit(me, anyone, blowIs(blows.meleeWeapon), critical), on.dropped(anyone, me, blowIs(blows.meleeWeapon))], needs: [myTurn], do: [apply(cleaveReady, untilTurnEnd(me), { to: me })] },
    { name: "Штраф −5, урон +10", how: free, on: on.attack(me, anyone, blowIs(blows.melee, blows.weapon), armHas(props.heavy), proficientArm), do: [bendRoll({ sub: 5 }), apply(heavySwing, untilTurnEnd(me), { to: me })] },
]);
const poleArms = [weapons.halberd, weapons.quarterstaff, weapons.glaive];
export const polearmMaster = skill({ id: "polearm-master", name: "Мастер древкового оружия", from: { feat: true }, source: { book: books.phb, page: 168 } }, [
    // Условие про оружие относится ко всем ударам действия, а не к одному из них.
    { name: "Удар древком", how: bonus, on: on.used(me, acts.attack, armHas(...poleArms)), needs: [holding(...poleArms), armHas(...poleArms)], at: creature("weapon", other), check: attack("melee", "weapon"), do: [damage(sum(d(1, 4), blowMod), bludgeoning)] },
    { name: "Вход в досягаемость", how: reaction, on: on.entersReach(foe, me), needs: [holding(...poleArms, weapons.pike), sees(me, actor)], do: [again(acts.opportunity, { at: at(actor) })] },
]);
export const mediumArmorMaster = skill({ id: "medium-armor-master", name: "Мастер средних доспехов", from: { feat: true }, source: { book: books.phb, page: 168 } }, [
    passive("Скрытность без помехи", [ignore("armorStealth")], wearing(armorKinds.medium)),
    passive("КД", [num(stats.ac, 1)], wearing(armorKinds.medium), scoreFrom(me, dex, 16)),
]);
export const heavyArmorMaster = skill({ id: "heavy-armor-master", name: "Мастер тяжёлых доспехов", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    { name: "Убавить урон", how: auto, on: on.damage(anyone, me, blowIs(blows.weapon), not(blowIs(blows.magical)), damageIs(bludgeoning, piercing, slashing)), needs: [wearing(armorKinds.heavy)], do: [bendDamage({ less: 3 })] },
]);
const shieldInHand = holding(armorKinds.shield);
export const shieldMaster = skill({ id: "shield-master", name: "Мастер щитов", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    { name: "Толкнуть щитом", how: bonus, needs: [did(acts.attack), shieldInHand], at: creature(5, other), do: [again(acts.shove, { at: at(target) })] },
    passive("Щит к спасброскам", [num(stats.save(dex), of("shieldAc"), singleTarget)], able(me), shieldInHand),
    // Урон после пройденного спасброска бывает только половинный.
    { name: "Прикрыться щитом", how: reaction, on: on.damage(anyone, me, saveOf(dex), succeeded), needs: [shieldInHand], do: [bendDamage({ none: true })] },
]);
const spellcastingClasses = [bard, cleric, druid, sorcerer, warlock, wizard];
const sniperClass = choice("spell-sniper-class", "Класс", spellcastingClasses, { kept: "level" });
const sniperCantrip = choice("spell-sniper-cantrip", "Заговор с броском атаки", { cantrip: true, attack: true, cls: sniperClass }, { kept: "level" });
export const spellSniper = skill({ id: "spell-sniper", name: "Меткие заклинания", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    passive("Дистанция вдвое", [multiply(stats.castRange, 2, spellIs({ attack: true }))]),
    passive("Сквозь укрытие", [ignore("cover", blowIs(blows.ranged, blows.spell))]),
    { name: "Заговор", how: asSpell, do: [again(sniperCantrip, { free: true, ability: sniperClass })] },
], { choose: [sniperClass, sniperCantrip] });
const sharpShot = buff({ id: "sharpshooter", name: "Прицельный выстрел", ends: [on.miss(bearer, anyone)], parts: [
        { name: "+10 к урону", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon)), do: [bendDamage({ add: 10 }), endThis] },
    ] });
export const sharpshooter = skill({ id: "sharpshooter", name: "Меткий стрелок", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    passive("Большая дистанция без помехи", [ignore("longRange", blowIs(blows.ranged))]),
    passive("Сквозь укрытие", [ignore("cover", blowIs(blows.ranged, blows.weapon))]),
    { name: "Штраф −5, урон +10", how: free, on: on.attack(me, anyone, blowIs(blows.ranged, blows.rangedWeapon), proficientArm), do: [bendRoll({ sub: 5 }), apply(sharpShot, untilTurnEnd(me), { to: me })] },
]);
const chargeRun = movedAtLeast(10, me, true);
export const charger = skill({ id: "charger", name: "Налётчик", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    { name: "Удар или толчок с разбега", how: bonus, needs: [did(acts.dash)], do: [pickOne({ option: option("charger-strike", "Ударить"), do: [when([chargeRun], [again(acts.meleeStrike, { also: [num(stats.damage, 5)] })], [again(acts.meleeStrike)])] }, { option: option("charger-shove", "Толкнуть"), do: [when([chargeRun], [attempt(contest(skills.athletics, [skills.athletics, skills.acrobatics]), [pickOne({ option: option("charger-away", "Оттолкнуть на 10 футов"), do: [move("push", 10)] }, { option: option("charger-down", "Сбить с ног"), do: [apply(conditions.prone)] })], undefined, { at: creature("weapon", other, { if: [sizeVs(target, 1)] }) })], [again(acts.shove)])] })] },
]);
export const defensiveDuelist = skill({ id: "defensive-duelist", name: "Оборонительный дуэлянт", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    { name: "Парировать", how: reaction, on: on.hit(other, me, blowIs(blows.melee)), needs: [holdingProficient(props.finesse)], do: [bendRoll({ addAc: prof })] },
]);
export const keenMind = card({ id: "keen-mind", name: "Отличная память", from: { feat: true }, source: { book: books.phb, page: 169 } });
const mobileSlipped = debuff({ id: "mobile", name: "Не достанет вслед", mods: [ban(["opportunity"], source)] });
export const mobile = skill({ id: "mobile", name: "Подвижный", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    passive("Скорость", [speed(10)]),
    passive("Рывок по бездорожью", [ignore("difficult")], did(acts.dash)),
    { name: "Ударил и отошёл", how: auto, on: [on.hit(me, anyone, blowIs(blows.melee)), on.miss(me, anyone, blowIs(blows.melee))], at: at(victim), do: [apply(mobileSlipped, untilTurnEnd(me))] },
]);
// ── Заклинания от черт ──
// Характеристику даёт черта, а не класс: ability ставит её на одно это наложение.
const initiateClass = choice("magic-initiate-class", "Класс", spellcastingClasses, { kept: "level" });
const initiateCantrips = choice("magic-initiate-cantrips", "Заговоры", { cantrip: true, cls: initiateClass }, { kept: "level", count: 2 });
const initiateKnown = choice("magic-initiate-first", "Заклинание", { minLevel: 1, maxLevel: 1, cls: initiateClass }, { kept: "level" });
const initiateSpell = pool("magic-initiate", "Заклинание посвящённого", 1, "long");
export const magicInitiate = skill({ id: "magic-initiate", name: "Посвящённый в магию", from: { feat: true }, source: { book: books.phb, page: 169 } }, [
    { name: "Заговор", how: asSpell, do: [again(initiateCantrips, { free: true, ability: initiateClass })] },
    { name: "Заклинание 1 уровня", how: asSpell, cost: [spend(initiateSpell)], do: [again(initiateKnown, { free: true, level: 1, ability: initiateClass })] },
], { choose: [initiateClass, initiateCantrips, initiateKnown] });
export const skulker = skill({ id: "skulker", name: "Проныра", from: { feat: true }, source: { book: books.phb, page: 170 } }, [
    passive("Прятаться в лёгком укрытии", [hideIn("lightObscured")]),
    passive("Промах не выдаёт", [ignore("missReveals", blowIs(blows.ranged))]),
    passive("Тусклый свет без помехи", [ignore("dimLight")]),
]);
const ritualClass = choice("ritual-caster-class", "Класс", spellcastingClasses, { kept: "level" });
const initialRituals = choice("ritual-caster-book", "Ритуалы в книге", { ritual: true, minLevel: 1, maxLevel: 1, cls: ritualClass }, { count: 2, kept: "level" });
export const ritualCaster = card({ id: "ritual-caster", name: "Ритуальный заклинатель", from: { feat: true }, source: { book: books.phb, page: 170 } }, { choose: [ritualClass, initialRituals] });
const adeptElement = choice("elemental-adept", "Вид урона", [thunder, acid, fire, cold, lightning], { kept: "level" });
const adeptDamage = any(both(picked(adeptElement, thunder), damageIs(thunder)), both(picked(adeptElement, acid), damageIs(acid)), both(picked(adeptElement, fire), damageIs(fire)), both(picked(adeptElement, cold), damageIs(cold)), both(picked(adeptElement, lightning), damageIs(lightning)));
export const elementalAdept = skill({ id: "elemental-adept", name: "Стихийный адепт", from: { feat: true }, source: { book: books.phb, page: 170 } }, [
    { name: "Сквозь сопротивление", how: auto, on: on.damage(me, anyone, spellIs({}), adeptDamage), do: [bendDamage({ ignoreResist: true })] },
    { name: "Единицы как двойки", how: auto, on: on.damage(me, anyone, spellIs({}), adeptDamage), do: [bendDamage({ atLeastDie: 2 })] },
], { choose: [adeptElement] });
export const durable = skill({ id: "durable", name: "Стойкий", from: { feat: true }, source: { book: books.phb, page: 170 } }, [
    { name: "Кость Хитов не меньше", how: auto, on: on.healing(me, me, from(acts.hitDie)),
        do: [bendDamage({ atLeastDie: atLeast(times(2, mod(con)), 2) })] },
]);
const sentinelStopped = debuff({ id: "sentinel", name: "Остановлен", mods: [speedSet(0)] });
export const sentinel = skill({ id: "sentinel", name: "Страж", from: { feat: true }, source: { book: books.phb, page: 170 } }, [
    { name: "Остановить", how: auto, on: on.hit(me, anyone, blowIs(blows.opportunity)), at: at(victim), do: [apply(sentinelStopped, untilTurnEnd(me))] },
    { name: "Отход не спасает", how: reaction, on: on.leavesReach(foe, me, did(acts.disengage, actor)), needs: [sees(me, actor)], do: [again(acts.opportunity, { at: at(actor) })] },
    { name: "Наказать за союзника", how: reaction, on: on.struck(other, other, within(5, actor), not(knows("this", victim))), do: [again(acts.meleeStrike, { at: at(actor) })] },
]);
export const mageSlayer = skill({ id: "mage-slayer", name: "Убийца магов", from: { feat: true }, source: { book: books.phb, page: 170 } }, [
    { name: "Удар по заклинателю", how: reaction, on: on.casted(other, within(5, actor)), do: [again(acts.meleeStrike, { at: at(actor) })] },
    { name: "Сбить концентрацию", how: auto, on: on.save(anyone, concentrationSave, causedBy(me)), do: [bendRoll({ mode: "disadvantage" })] },
    passive("Спасброски вблизи", [adv(stats.saves, spellIs({ save: true }), within(5, cause))]),
]);
export const crossbowExpert = skill({ id: "crossbow-expert", name: "Эксперт в арбалетах", from: { feat: true }, source: { book: books.phb, page: 170 } }, [
    passive("Без перезарядки", [ignore("loading", proficientArm, armHas(weapons.crossbowLight, weapons.crossbowHeavy, weapons.crossbowHand))]),
    passive("Стрелять вблизи", [ignore("closeRanged")]),
    { name: "Ручной арбалет", how: bonus, on: on.used(me, acts.attack, blowIs(blows.armed, blows.oneHanded)), needs: [holding(weapons.crossbowHand)], do: [again(acts.rangedStrike, { arm: [weapons.crossbowHand] })] },
]);
export const linguist = card({ id: "linguist", name: "Языковед", from: { feat: true }, source: { book: books.phb, page: 170 } });
export const svirfneblinMagic = skill({ id: "svirfneblin-magic", name: "Магия свирфнеблинов", from: { feat: true }, source: { book: books.scag, page: 115 } }, [
    { name: "Необнаружимость", how: action, do: [again(nondetection, { free: true, ability: int, noMaterials: true, at: at(me) })] },
    { name: "Слепота или глухота", how: action, cost: [uses(1, "long")], do: [again(blindnessDeafness, { free: true, ability: int })] },
    { name: "Размытый образ", how: action, cost: [uses(1, "long")], do: [again(blur, { free: true, ability: int })] },
    { name: "Маскировка", how: action, cost: [uses(1, "long")], do: [again(disguiseSelf, { free: true, ability: int })] },
]);
// ── Котёл Таши ──
/** Характеристика, которую подняла черта: от неё сложность и атака её заклинаний. */
const shadowAbility = choice("shadow-touched-ability", "Характеристика черты", [int, wis, cha], { kept: "level" }), feyAbility = choice("fey-touched-ability", "Характеристика черты", [int, wis, cha], { kept: "level" });
const shadowSpell = pool("shadow-touched", "Заклинание тени", 1, "long"), feySpell = pool("fey-touched", "Заклинание фей", 1, "long");
const shadowKnown = choice("shadow-touched-first", "Заклинание 1 уровня", { minLevel: 1, maxLevel: 1, school: [schools.illusion, schools.necromancy] }, { kept: "level" });
const feyKnown = choice("fey-touched-first", "Заклинание 1 уровня", { minLevel: 1, maxLevel: 1, school: [schools.divination, schools.enchantment] }, { kept: "level" });
export const shadowTouched = skill({ id: "shadow-touched", name: "Затронутый тенью", from: { feat: true }, source: { book: books.tce, page: 79 } }, [
    { name: "Невидимость без ячейки", how: action, cost: [uses(1, "long")], do: [again(invisibility, { free: true, ability: shadowAbility })] },
    { name: "Невидимость за ячейку", how: action, cost: [slotFrom(2)], do: [again(invisibility, { free: true, level: slot, ability: shadowAbility })] },
    { name: "Заклинание без ячейки", how: asSpell, cost: [spend(shadowSpell)], do: [again(shadowKnown, { free: true, level: 1, ability: shadowAbility })] },
    { name: "Заклинание за ячейку", how: asSpell, cost: [slotFrom()], do: [again(shadowKnown, { free: true, level: slot, ability: shadowAbility })] },
], { choose: [shadowAbility, shadowKnown] });
export const feyTouched = skill({ id: "fey-touched", name: "Затронутый феями", from: { feat: true }, source: { book: books.tce, page: 79 } }, [
    { name: "Туманный шаг без ячейки", how: bonus, cost: [uses(1, "long")], do: [again(mistyStep, { free: true, ability: feyAbility })] },
    { name: "Туманный шаг за ячейку", how: bonus, cost: [slotFrom(2)], do: [again(mistyStep, { free: true, level: slot, ability: feyAbility })] },
    { name: "Заклинание без ячейки", how: asSpell, cost: [spend(feySpell)], do: [again(feyKnown, { free: true, level: 1, ability: feyAbility })] },
    { name: "Заклинание за ячейку", how: asSpell, cost: [slotFrom()], do: [again(feyKnown, { free: true, level: slot, ability: feyAbility })] },
], { choose: [feyAbility, feyKnown] });
export const gunner = skill({ id: "gunner", name: "Знаток огнестрельного оружия", from: { feat: true }, source: { book: books.tce, page: 79 } }, [
    passive("Огнестрельное оружие", [weapon([blows.firearm], { proficient: true }), ignore("loading", blowIs(blows.firearm))]),
    passive("Стрелять вблизи", [ignore("closeRanged")]),
]);
const crushed = debuff({ id: "crusher", name: "Уязвим для атак", mods: [adv(stats.incoming)] });
export const crusher = skill({ id: "crusher", name: "Крушитель", from: { feat: true }, source: { book: books.tce, page: 80 } }, [
    { name: "Сдвинуть", how: free, on: on.hit(me, anyone, damageIs(bludgeoning), sizeVs(victim, 1)), cost: [oncePerTurn],
        at: at(victim), do: [move("slide", 5, { quiet: true })] },
    { name: "Критическое попадание", how: auto, on: on.hit(me, anyone, damageIs(bludgeoning), critical),
        at: at(victim), do: [apply(crushed, untilNextStart(me))] },
]);
const poisonersTools = { kind: "tool", id: "poisoners-kit", name: "Набор отравителя" };
const poisonMaterials = item("poisoner-materials", "Материалы для яда на 1 зм");
export const potentPoison = item("poisoner-dose", "Сильный яд");
const coatedInPoison = buff({ id: "poisoner", name: "Сильный яд", nature: "poison", parts: [
        { name: "Яд при попадании", how: auto, by: actor, on: on.hit(anyone, anyone, withThis), at: at(victim), do: [
                when([not(isObject(victim))], [attempt(save(con, 14, { against: [poison, conditions.poisoned] }), [damage(d(2, 8), poison), apply(conditions.poisoned, untilNextEnd(source))])]), endThis,
            ] },
    ] });
export const poisoner = skill({ id: "poisoner", name: "Отравитель", from: { feat: true }, source: { book: books.tce, page: 80 } }, [
    passive("Отравитель", [proficient(stats.check(poisonersTools)), tune(acts.applyPoison, { how: "bonus" })]),
    { name: "Сквозь сопротивление яду", how: auto, on: on.damage(me, anyone, damageIs(poison)), do: [bendDamage({ ignoreResist: true })] },
    { name: "Изготовить яд", how: long(hours(1)), needs: [carries(poisonersTools)], cost: [useUp(poisonMaterials, 50)],
        do: [itemStep("make", potentPoison, { count: prof, to: me })] },
    { name: "Нанести сильный яд", how: bonus, cost: [useUp(potentPoison)], at: eitherAt(object("touch", "weapon"), object("touch", "ammo")),
        do: [apply(coatedInPoison, minutes(1))] },
]);
const initiateArtisan = choice("artificer-initiate-tools", "Инструменты", artisanSets.map(t => option(t.id, t.name)), { kept: "level" });
const initiateArtificerCantrip = choice("artificer-initiate-cantrip", "Заговор", { cantrip: true, cls: artificer }, { kept: "level" });
const initiateArtificerSpell = choice("artificer-initiate-spell", "Заклинание", { minLevel: 1, maxLevel: 1, cls: artificer }, { kept: "level" });
export const artificerInitiate = skill({ id: "artificer-initiate", name: "Посвящённый в изобретательство", from: { feat: true }, source: { book: books.tce, page: 80 } }, [
    passive("Инструменты ремесленника", [proficient(stats.check(initiateArtisan)), focus(int, initiateArtisan)]),
    { name: "Заговор", how: asSpell, do: [again(initiateArtificerCantrip, { free: true, ability: int })] },
    { name: "Заклинание без ячейки", how: asSpell, cost: [uses(1, "long")], do: [again(initiateArtificerSpell, { free: true, ability: int, level: 1 })] },
    { name: "Заклинание за ячейку", how: asSpell, cost: [slotFrom()], do: [again(initiateArtificerSpell, { free: true, ability: int, level: slot })] },
], { choose: [initiateArtisan, initiateArtificerCantrip, initiateArtificerSpell] });
export const piercer = skill({ id: "piercer", name: "Пронзатель", from: { feat: true }, source: { book: books.tce, page: 80 } }, [
    { name: "Перебросить кость урона", how: free, on: on.damage(me, anyone, damageIs(piercing), any(blowIs(blows.melee), blowIs(blows.ranged))),
        cost: [oncePerTurn], do: [bendDamage({ reroll: "takeNew", dice: 1 })] },
    { name: "Ещё кость урона", how: auto, on: on.damage(me, anyone, damageIs(piercing), critical), do: [bendDamage({ diceMore: 1 })] },
]);
const slasherSlow = debuff({ id: "slasher-slow", name: "Скорость снижена", mods: [speed(-10, "all")] });
const slasherWound = debuff({ id: "slasher-wound", name: "Помеха атакам", mods: [dis(stats.attack)] });
export const slasher = skill({ id: "slasher", name: "Рубака", from: { feat: true }, source: { book: books.tce, page: 80 } }, [
    { name: "Замедлить", how: free, on: on.hit(me, anyone, damageIs(slashing)), cost: [oncePerTurn], at: at(victim), do: [apply(slasherSlow, untilNextStart(me))] },
    { name: "Критическое попадание", how: auto, on: on.hit(me, anyone, damageIs(slashing), critical), at: at(victim), do: [apply(slasherWound, untilNextStart(me))] },
]);
const telekineticAbility = choice("telekinetic-ability", "Характеристика черты", [int, wis, cha], { kept: "level" });
const telekineticShove = pickOne({ option: option("telekinetic-push", "От себя"), do: [move("push", 5)] }, { option: option("telekinetic-pull", "К себе"), do: [move("pull", 5)] });
export const telekinetic = skill({ id: "telekinetic", name: "Телекинетик", from: { feat: true }, source: { book: books.tce, page: 80 } }, [
    passive("Увеличенная дистанция", [tune(mageHand, { range: 60 }), tune(spectralHand, { range: 60 })], knowsBefore(mageHand)),
    { name: "Волшебная рука", how: action, do: [again(mageHand, { free: true, noComponents: true, ability: telekineticAbility })] },
    { name: "Невидимая рука", how: action, do: [again(mageHand, { free: true, noComponents: true, ability: telekineticAbility, also: [tune(spectralHand, { also: [unseen()] })] })] },
    { name: "Толчок", how: bonus, at: creature(30, anyone, { sees: true }), do: [int, wis, cha].map(ability => when([picked(telekineticAbility, ability)], [attempt(save(str, dc(ability), { mayAccept: true }), [telekineticShove])])) },
], { choose: [telekineticAbility] });
const telepathicAbility = choice("telepathic-ability", "Характеристика черты", [int, wis, cha], { kept: "level" });
export const telepathic = card({ id: "telepathic", name: "Телепат", from: { feat: true }, source: { book: books.tce, page: 81 } }, { choose: [telepathicAbility], parts: [
        passive("Передать мысль", [telepathy(target, 60, sees(me, target), understands(target))]),
        { name: "Обнаружение мыслей без ячейки", how: action, cost: [uses(1, "long")], do: [again(detectThoughts, { ability: telepathicAbility, free: true, noComponents: true })] },
        { name: "Обнаружение мыслей за ячейку", how: action, cost: [slotFrom(2)], do: [again(detectThoughts, { ability: telepathicAbility, level: slot, free: true })] },
    ] });
const chefSnack = item("chef-treat", "Угощение");
const chefPortions = itemStep("make", chefSnack, { count: prof, lasts: hours(8), to: me, parts: [
        { name: "Съесть", how: bonus, by: holder, at: at(holder), do: [tempHp(of("prof", source), holder), itemStep("destroy", "this")] },
    ] });
export const chef = skill({ id: "chef", name: "Шеф-повар", from: { feat: true }, source: { book: books.tce, page: 81 } }, [
    passive("Поварские принадлежности", [proficient(stats.check(tools.cooksUtensils))]),
    { name: "Обед", how: free, on: on.shortRest(me), at: creature("any", anyone, { count: sum(4, prof), if: [willing(target), did(acts.hitDie, target, "rest")] }),
        do: [heal(d(1, 8))] },
    { name: "Приготовить угощение", how: long(hours(1)), do: [chefPortions] },
    { name: "Угощение после отдыха", how: free, on: on.longRest(me), do: [chefPortions] },
]);
// ── Руководство Занатара ──
const bountifulLuckSpent = debuff({ id: "bountiful-luck", name: "Удача отдана", mods: [pause([lucky])] });
export const bountifulLuck = skill({ id: "bountiful-luck", name: "Бездонная удача", from: { feat: true }, source: { book: books.xge, page: 73 } }, [
    { name: "Отдать удачу", how: reaction, on: [on.attackRolled(ally, anyone), on.checkRolled(ally), on.saveRolled(ally), on.initiative(ally)],
        needs: [natural(1), sees(me, actor), within(30, actor)],
        do: [bendRoll({ reroll: "takeNew" }), apply(bountifulLuckSpent, untilNextEnd(me), { to: me })] },
]);
const secondChanceUse = pool("second-chance", "Второй шанс", 1, "short");
export const secondChance = skill({ id: "second-chance", name: "Второй шанс", from: { feat: true }, source: { book: books.xge, page: 73 } }, [
    { name: "Переброс атаки", how: reaction, on: on.hit(other, me, sees(me, actor)), cost: [spend(secondChanceUse)], do: [bendRoll({ reroll: "takeNew" })] },
    { name: "Вернуть второй шанс", how: auto, on: on.initiative(me), needs: [poolIs(secondChanceUse, "empty")], do: [gain(secondChanceUse)] },
]);
export const drowHighMagic = skill({ id: "drow-high-magic", name: "Высшая магия дроу", from: { feat: true }, source: { book: books.xge, page: 73 } }, [
    { name: "Обнаружение магии", how: action, do: [again(detectMagic, { free: true, ability: cha })] },
    { name: "Левитация", how: action, cost: [uses(1, "long")], do: [again(levitate, { free: true, ability: cha })] },
    { name: "Рассеивание магии", how: action, cost: [uses(1, "long")], do: [again(dispelMagic, { free: true, ability: cha })] },
]);
export const dwarvenFortitude = skill({ id: "dwarven-fortitude", name: "Дварфийская стойкость", from: { feat: true }, source: { book: books.xge, page: 73 } }, [
    { name: "Лечение при уклонении", how: free, on: on.used(me, acts.dodge), cost: [hitDice(1)], do: [heal(atLeast(sum(of("spentHitDice"), mod(con)), 1))] },
]);
const dragonRoarFright = debuff({ id: "dragon-fear", name: "Драконий страх", with: [conditions.frightened], parts: [
        { name: "Перебороть страх", how: free, on: on.hurt(bearer), at: at(bearer), check: save(wis, of("power"), { against: [conditions.frightened] }), orElse: [endThis] },
    ] });
export const dragonFear = skill({ id: "dragon-fear", name: "Драконий страх", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    { name: "Зарычать", how: action, cost: [spend(dragonBreaths)], at: around(30, chosen),
        check: save(wis, dc(cha), { against: [conditions.frightened], passes: [both(not(sees(target, me)), not(hears(target, me)))] }),
        do: [apply(dragonRoarFright, minutes(1), { power: dc(cha) })] },
]);
const dragonClaws = buff({ id: "dragon-hide", name: "Когти", mods: [weapon([blows.unarmed], { die: d(1, 4), type: slashing, ability: str, as: [blows.natural] })] });
export const dragonHide = skill({ id: "dragon-hide", name: "Драконья шкура", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    passive("Чешуя", [acBase(sum(13, mod(dex)))], not(wearing(armorKinds.any))),
    { name: "Выпустить или втянуть когти", how: free, do: [when([active(dragonClaws)], [end([dragonClaws])], [apply(dragonClaws, forever)])] },
]);
export const infernalConstitution = skill({ id: "infernal-constitution", name: "Инфернальное телосложение", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    passive("Сопротивление холоду и яду", [resist([cold, poison]), adv(stats.saves, saveAgainst(conditions.poisoned))]),
]);
const fadingAway = buff({ id: "fade-away", name: "Исчезновение", with: [conditions.invisible], ends: [
        on.struck(bearer, anyone), on.hurtBy(bearer, anyone), on.save(anyone, causedBy(bearer)),
    ] });
export const fadeAway = skill({ id: "fade-away", name: "Исчезновение", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    { name: "Исчезнуть", how: reaction, on: on.hurt(me), cost: [uses(1, "short")], do: [apply(fadingAway, untilNextEnd(me))] },
]);
const forestCantrip = choice("wood-elf-magic", "Заговор друида", { cantrip: true, cls: druid }, { kept: "level" });
export const woodElfMagic = skill({ id: "wood-elf-magic", name: "Магия лесных эльфов", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    { name: "Заговор друида", how: asSpell, do: [again(forestCantrip, { free: true, ability: wis })] },
    { name: "Скороход", how: action, cost: [uses(1, "long")], do: [again(longstrider, { free: true, ability: wis })] },
    { name: "Бесследное передвижение", how: action, cost: [uses(1, "long")], do: [again(passWithoutTrace, { free: true, ability: wis })] },
], { choose: [forestCantrip] });
const squatProficiency = choice("squat-nimbleness", "Навык", [skills.acrobatics, skills.athletics], { kept: "level" });
const squatEscaping = both(from(acts.escape), active(conditions.grappled));
export const squatNimbleness = skill({ id: "squat-nimbleness", name: "Низкорослое проворство", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    passive("Проворство", [speed(5), proficient(stats.check(squatProficiency))]),
    passive("Вырваться из захвата", [adv(stats.check(skills.athletics), squatEscaping, usesAbility(str)), adv(stats.check(skills.acrobatics), squatEscaping, usesAbility(dex))]),
], { choose: [squatProficiency] });
export const orcishFury = skill({ id: "orcish-fury", name: "Орочье буйство", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    { name: "Ещё кость оружия", how: free, on: on.damage(me, anyone, any(blowIs(blows.simple), blowIs(blows.martial))),
        cost: [uses(1, "short")], do: [bendDamage({ only: "weapon", diceMore: 1 })] },
    { name: "Ударить в ответ", how: reaction, on: on.used(me, relentlessEndurance), do: [again(acts.strike)] },
]);
const phlegethosFlames = buff({ id: "flames-of-phlegethos", name: "Пламя Флегетоса", mods: [light(30, 30)], parts: [
        { name: "Обжечь нападающего", how: auto, on: on.hit(other, bearer, blowIs(blows.melee), within(5, actor, bearer)), at: at(actor), do: [damage(d(1, 4), fire)] },
    ] });
export const flamesOfPhlegethos = skill({ id: "flames-of-phlegethos", name: "Пламя Флегетоса", from: { feat: true }, source: { book: books.xge, page: 74 } }, [
    { name: "Перебросить единицы", how: free, on: on.damage(me, anyone, damageIs(fire), spellIs({})), do: [bendDamage({ reroll: "ones" })] },
    { name: "Окутаться пламенем", how: free, on: on.cast(me, spellIs({ damage: [fire] })), do: [apply(phlegethosFlames, untilNextEnd(me), { to: me })] },
]);
export const feyTeleportation = skill({ id: "fey-teleportation", name: "Телепортация фей", from: { feat: true }, source: { book: books.xge, page: 75 } }, [
    { name: "Туманный шаг", how: bonus, cost: [uses(1, "short")], do: [again(mistyStep, { free: true, ability: int })] },
]);
export const elvenAccuracy = skill({ id: "elven-accuracy", name: "Эльфийская точность", from: { feat: true }, source: { book: books.xge, page: 75 } }, [
    { name: "Перебросить одну кость", how: free, on: on.attackRolled(me, anyone, withAdvantage, any(usesAbility(dex), usesAbility(int), usesAbility(wis), usesAbility(cha))),
        cost: [uses(1, "attack")], do: [bendRoll({ reroll: "takeNew", dice: 1 })] },
]);
