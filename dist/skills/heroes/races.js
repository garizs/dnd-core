// Умения народов.
import { acBase, acid, action, actor, acts, adv, again, ally, any, anyone, apply, area, armorKinds, around, at, atLeast, atMost, attack, attempt, aura, auto, bearer, bendDamage, bendRoll, beside, bestiary, blowIs, blowMod, blows, bonus, books, buff, byLevel, card, causedBy, cha, choice, cold, con, conditions, cone, countOf, creature, critical, d, damage, dc, dead, dex, dis, endThis, expert, failed, fire, firstRound, foe, free, friends, from, gain, gains, ground, halfUp, heal, hears, hideIn, hours, ignore, immuneDamage, immuneTo, int, isOne, isSide, item, knows, level, levelFrom, light, lightning, line, lit, long, magicSave, me, minutes, mod, move, movedAtMost, myTurn, natural, necrotic, not, num, on, oncePerTurn, option, other, passive, picked, piercing, point, poison, pool, poolIs, prof, radiant, reaction, reliesOn, resist, save, saveAgainst, say, schools, sees, sense, sizeVs, skill, skills, slashing, speedTimes, spellIs, spend, stats, sum, target, tempHp, tookDamage, tune, underwater, unseen, untilNextEnd, untilNextStart, untilTurnEnd, useUp, uses, victim, wasSurprised, weapon, wearing, when, willing, wis, within } from "../kit/index.js";
import { animalFriendship, armorOfAgathys, burningHands, charmPerson, createOrDestroyWater, detectMagic, disguiseSelf, faerieFire, floatingDisk, fogCloud, hellishRebuke, jumpSpell, magicMissile, rayOfSickness, searingSmite, shield } from "../spells/level1.js";
import { arcaneLock, brandingSmite, crownOfMadness, darkness, detectThoughts, enlargeOption, enlargeReduce, enthrall, flameBlade, gustOfWind, invisibility, levitate, mistyStep, passWithoutTrace, suggestion } from "../spells/level2.js";
import { mageHand } from "../spells/level0.js";
import { wallOfWater } from "../spells/level3.js";
// ── Аасимар Мультивселенной ──
export const mpmmHealingHands = skill({ id: "mpmm-healing-hands", name: "Исцеляющие руки", from: { race: true }, source: { book: books.mpmm, page: 7 } }, [
    { name: "Исцелить касанием", how: action, cost: [uses(1, "long")], at: creature("touch", anyone), do: [heal(d(prof, 4))] },
]);
/** Один заряд на все три облика: герой знает один из них. Срок, заряд и размер прибавки — общий текст «Небесного откровения», MPMM, с. 7. */
export const celestialRevelation = pool("mpmm-celestial-revelation", "Небесное откровение", 1, "long");
const mpmmWinged = buff({ id: "mpmm-radiant-soul", name: "Сияющая душа", mods: [gains("fly", "walk")], parts: [
        { name: "Добавить излучение", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), cost: [uses(1, "ownTurn")], do: [bendDamage({ add: prof, type: radiant })] },
        { name: "Завершить", how: bonus, do: [endThis] },
    ] });
export const mpmmRadiantSoul = skill({ id: "mpmm-radiant-soul", name: "Сияющая душа", from: { race: true }, source: { book: books.mpmm, page: 7 } }, [
    { name: "Расправить крылья", how: bonus, needs: [levelFrom(3)], cost: [spend(celestialRevelation)], do: [apply(mpmmWinged, minutes(1), { to: me })] },
]);
const mpmmBlazing = buff({ id: "mpmm-radiant-consumption", name: "Испускает сияние", mods: [light(10, 10)], parts: [
        { name: "Жар вокруг", how: auto, on: on.turnEnd(me), at: around(10, other), do: [damage(prof, radiant)] },
        { name: "Добавить излучение", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), cost: [uses(1, "ownTurn")], do: [bendDamage({ add: prof, type: radiant })] },
        { name: "Завершить", how: bonus, do: [endThis] },
    ] });
export const mpmmRadiantConsumption = skill({ id: "mpmm-radiant-consumption", name: "Испускание сияния", from: { race: true }, source: { book: books.mpmm, page: 7 } }, [
    { name: "Засиять", how: bonus, needs: [levelFrom(3)], cost: [spend(celestialRevelation)], do: [apply(mpmmBlazing, minutes(1), { to: me })] },
]);
const mpmmShrouded = buff({ id: "mpmm-necrotic-shroud", name: "Саван смерти", parts: [
        { name: "Добавить некротический", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), cost: [uses(1, "ownTurn")], do: [bendDamage({ add: prof, type: necrotic })] },
        { name: "Завершить", how: bonus, do: [endThis] },
    ] });
// Спасбросок стоит шагом, а не броском части: облик принимают и тогда, когда пугать некого.
export const mpmmNecroticShroud = skill({ id: "mpmm-necrotic-shroud", name: "Саван смерти", from: { race: true }, source: { book: books.mpmm, page: 7 } }, [
    { name: "Превратиться", how: bonus, needs: [levelFrom(3)], cost: [spend(celestialRevelation)], do: [
            apply(mpmmShrouded, minutes(1), { to: me }),
            attempt(save(cha, dc(cha)), [apply(conditions.frightened, untilNextEnd(me))], undefined, { at: around(10, other, { if: [not(isSide(target, ally)), sees(target, me)] }) }),
        ] },
]);
// ── Дварф и эльф ──
export const darkvision = skill({ id: "darkvision", name: "Тёмное зрение", from: { race: true }, source: { book: books.srd, page: 3 } }, [passive("Тёмное зрение", [sense("darkvision", 60)])]);
export const dwarvenResilience = skill({ id: "dwarven-resilience", name: "Дварфская устойчивость", from: { race: true }, source: { book: books.srd, page: 3 } }, [
    passive("Спасброски от яда", [adv(stats.saves, saveAgainst(conditions.poisoned, poison))]),
    passive("Сопротивление яду", [resist([poison])]),
]);
export const stonecunning = skill({ id: "stonecunning", name: "Знание камня", from: { race: true }, source: { book: books.srd, page: 3 } }, [passive("История камня", [expert(stats.check(skills.history), say("Проверка о происхождении каменной кладки"))])]);
export const dwarvenToughness = skill({ id: "dwarven-toughness", name: "Дварфская выдержка", from: { race: true }, source: { book: books.srd, page: 4 } }, [passive("Максимум хитов", [num(stats.maxHp, level())])]);
export const feyAncestry = skill({ id: "fey-ancestry", name: "Наследие фей", from: { race: true }, source: { book: books.srd, page: 4 } }, [
    passive("Спасброски от очарования", [adv(stats.saves, saveAgainst(conditions.charmed))]),
    passive("Магия не усыпляет", [immuneTo("magicSleep")]),
]);
export const trance = card({ id: "trance", name: "Транс", from: { race: true }, source: { book: books.srd, page: 4 } }, { how: long(hours(4)) });
// ── Полурослик ──
export const lucky = skill({ id: "lucky", name: "Везучий", from: { race: true }, source: { book: books.srd, page: 4 } }, [
    { name: "Перебросить единицу", how: free, on: [on.attackRolled(me, anyone), on.checkRolled(me), on.saveRolled(me), on.initiative(me)], needs: [natural(1)], do: [bendRoll({ reroll: "takeNew" })] },
]);
// target здесь — чьё пространство на пути или кто закрывает; «крупнее вас» — это «не вашего размера и не мельче».
export const halflingNimbleness = skill({ id: "halfling-nimbleness", name: "Проворство полуросликов", from: { race: true }, source: { book: books.srd, page: 5 } }, [passive("Пройти сквозь", [ignore("passing", not(sizeVs(target, 0)))])]);
export const naturallyStealthy = skill({ id: "naturally-stealthy", name: "Естественная скрытность", from: { race: true }, source: { book: books.srd, page: 5 } }, [passive("Прятаться за другими", [hideIn("behindCreature")])]);
// ── Драконорождённый ──
const dragonBlack = option("dragon-black", "Чёрный: кислота, линия"), dragonBlue = option("dragon-blue", "Синий: электричество, линия"), dragonBrass = option("dragon-brass", "Латунный: огонь, линия"), dragonBronze = option("dragon-bronze", "Бронзовый: электричество, линия"), dragonCopper = option("dragon-copper", "Медный: кислота, линия"), dragonGold = option("dragon-gold", "Золотой: огонь, конус"), dragonGreen = option("dragon-green", "Зелёный: яд, конус"), dragonRed = option("dragon-red", "Красный: огонь, конус"), dragonSilver = option("dragon-silver", "Серебряный: холод, конус"), dragonWhite = option("dragon-white", "Белый: холод, конус");
/** Вид дракона: от него форма, спасбросок и урон выдоха и сопротивление. Таблица «Наследие драконов», SRD 5.1, с. 5. */
export const dragonAncestry = choice("draconic-ancestry", "Наследие драконов", [dragonBlack, dragonBlue, dragonBrass, dragonBronze, dragonCopper, dragonGold, dragonGreen, dragonRed, dragonSilver, dragonWhite], { kept: "level" });
/** Заряд выдоха: им же платят черты драконорождённых. */
export const dragonBreaths = pool("breath-weapon", "Оружие дыхания", 1, "short");
const dragonBreathDice = byLevel({ 1: d(2, 6), 6: d(3, 6), 11: d(4, 6) });
export const breathWeapon = skill({ id: "breath-weapon", name: "Оружие дыхания", from: { race: true }, source: { book: books.srd } }, [
    { name: "Выдохнуть линией", how: action, needs: [picked(dragonAncestry, dragonBlack, dragonBlue, dragonBrass, dragonBronze, dragonCopper)], cost: [spend(dragonBreaths)], at: area(line(30, 5), "self", other), check: save(dex, dc(con), { half: true }), do: [
            when([picked(dragonAncestry, dragonBlack, dragonCopper)], [damage(dragonBreathDice, acid)]),
            when([picked(dragonAncestry, dragonBlue, dragonBronze)], [damage(dragonBreathDice, lightning)]),
            when([picked(dragonAncestry, dragonBrass)], [damage(dragonBreathDice, fire)]),
        ] },
    { name: "Выдохнуть конусом огня", how: action, needs: [picked(dragonAncestry, dragonGold, dragonRed)], cost: [spend(dragonBreaths)], at: area(cone(15), "self", other), check: save(dex, dc(con), { half: true }), do: [damage(dragonBreathDice, fire)] },
    { name: "Выдохнуть конусом яда", how: action, needs: [picked(dragonAncestry, dragonGreen)], cost: [spend(dragonBreaths)], at: area(cone(15), "self", other), check: save(con, dc(con), { half: true }), do: [damage(dragonBreathDice, poison)] },
    { name: "Выдохнуть конусом холода", how: action, needs: [picked(dragonAncestry, dragonSilver, dragonWhite)], cost: [spend(dragonBreaths)], at: area(cone(15), "self", other), check: save(con, dc(con), { half: true }), do: [damage(dragonBreathDice, cold)] },
], { choose: [dragonAncestry] });
export const damageResistance = skill({ id: "damage-resistance", name: "Сопротивление урону", from: { race: true }, source: { book: books.srd, page: 6 } }, [
    passive("Сопротивление кислоте", [resist([acid])], picked(dragonAncestry, dragonBlack, dragonCopper)),
    passive("Сопротивление электричеству", [resist([lightning])], picked(dragonAncestry, dragonBlue, dragonBronze)),
    passive("Сопротивление огню", [resist([fire])], picked(dragonAncestry, dragonBrass, dragonGold, dragonRed)),
    passive("Сопротивление яду", [resist([poison])], picked(dragonAncestry, dragonGreen)),
    passive("Сопротивление холоду", [resist([cold])], picked(dragonAncestry, dragonSilver, dragonWhite)),
]);
// ── Гном ──
export const gnomeCunning = skill({ id: "gnome-cunning", name: "Гномья хитрость", from: { race: true }, source: { book: books.srd, page: 6 } }, [passive("Спасброски от магии", [adv(stats.save(int), magicSave), adv(stats.save(wis), magicSave), adv(stats.save(cha), magicSave)])]);
export const artificersLore = card({ id: "artificers-lore", name: "Ремесленные знания", from: { race: true }, source: { book: books.srd, page: 6 } });
export const tinker = card({ id: "tinker", name: "Жестянщик", from: { race: true }, source: { book: books.srd, page: 6 } }, { how: long(hours(1)), cost: [useUp(item("tinker-parts", "Материалы на 10 зм"))] });
// ── Полуорк ──
export const relentlessEndurance = skill({ id: "relentless-endurance", name: "Непоколебимая стойкость", from: { race: true }, source: { book: books.srd, page: 7 } }, [
    { name: "Остаться с 1 хитом", how: free, on: on.dropped(me), needs: [not(dead(me))], cost: [uses(1, "long")], do: [heal(1, { to: me })] },
]);
export const savageAttacks = skill({ id: "savage-attacks", name: "Свирепые атаки", from: { race: true }, source: { book: books.srd, page: 7 } }, [
    { name: "Ещё кость урона", how: free, on: on.damage(me, anyone, blowIs(blows.melee, blows.weapon), critical), do: [bendDamage({ diceMore: 1 })] },
]);
// ── Тифлинг ──
export const hellishResistance = skill({ id: "hellish-resistance", name: "Адское сопротивление", from: { race: true }, source: { book: books.srd, page: 7 } }, [passive("Сопротивление огню", [resist([fire])])]);
// Стоит раньше «Дьявольского наследия»: оно смотрит, не заменено ли возмездие.
export const hellfire = skill({ id: "hellfire", name: "Адское пламя", from: { race: true }, source: { book: books.scag, page: 118 } }, [
    { name: "Огненные ладони", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(burningHands, { free: true, ability: cha, level: 2 })] },
]);
export const infernalLegacy = skill({ id: "infernal-legacy", name: "Дьявольское наследие", from: { race: true }, source: { book: books.srd, page: 7 } }, [
    { name: "Адское возмездие", how: reaction, on: on.hurtBy(other, me, sees(me, actor), within(60, actor)), needs: [levelFrom(3), not(knows(hellfire))], cost: [uses(1, "long")], do: [again(hellishRebuke, { free: true, ability: cha, level: 2, at: at(actor) })] },
    { name: "Тьма", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(darkness, { free: true, ability: cha })] },
]);
// ── Ааракокра ──
export const aarakocraFlight = skill({ id: "aarakocra-flight", name: "Полёт", from: { race: true }, source: { book: books.eepc, page: 5 } }, [passive("Полёт", [gains("fly", 50)], not(wearing(armorKinds.medium, armorKinds.heavy)))]);
export const aarakocraTalons = skill({ id: "aarakocra-talons", name: "Когти", from: { race: true }, source: { book: books.eepc, page: 5 } }, [passive("Когти", [weapon([blows.unarmed], { die: d(1, 4), type: slashing })])]);
// ── Дженази ──
export const unendingBreath = card({ id: "unending-breath", name: "Бесконечное дыхание", from: { race: true }, source: { book: books.eepc, page: 9 } });
export const mingleWithTheWind = skill({ id: "mingle-with-the-wind", name: "Общение с ветром", from: { race: true }, source: { book: books.eepc, page: 9 } }, [
    { name: "Левитация", how: action, cost: [uses(1, "long")], do: [again(levitate, { free: true, ability: con, noMaterials: true })] },
]);
export const earthWalk = skill({ id: "earth-walk", name: "Хождение по земле", from: { race: true }, source: { book: books.eepc, page: 9 } }, [passive("По земле и камню", [ignore("difficult", any(ground("earth"), ground("stone")))])]);
export const mergeWithStone = skill({ id: "merge-with-stone", name: "Слияние с камнем", from: { race: true }, source: { book: books.eepc, page: 9 } }, [
    { name: "Бесследное передвижение", how: action, cost: [uses(1, "long")], do: [again(passWithoutTrace, { free: true, ability: con, noMaterials: true })] },
]);
export const reachToTheBlaze = skill({ id: "reach-to-the-blaze", name: "Выброс пламени", from: { race: true }, source: { book: books.eepc, page: 10 } }, [
    { name: "Огненные ладони", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(burningHands, { free: true, ability: con, level: 1 })] },
]);
export const acidResistanceGenasi = skill({ id: "acid-resistance-genasi", name: "Сопротивление кислоте", from: { race: true }, source: { book: books.eepc, page: 10 } }, [passive("Сопротивление кислоте", [resist([acid])])]);
export const amphibious = card({ id: "amphibious", name: "Амфибия", from: { race: true }, source: { book: books.eepc, page: 10 } });
export const genasiSwimmer = skill({ id: "genasi-swimmer", name: "Пловец", from: { race: true }, source: { book: books.eepc, page: 10 } }, [passive("Плавание", [gains("swim", 30)])]);
export const callToTheWave = card({ id: "call-to-the-wave", name: "Призыв волны", from: { race: true }, source: { book: books.eepc, page: 10 } }, { parts: [
        { name: "Сотворение или уничтожение воды", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(createOrDestroyWater, { free: true, ability: con, level: 2 })] },
    ] });
// ── Гиты ──
export const githyankiPsionics = skill({ id: "githyanki-psionics", name: "Псионика гитъянки", from: { race: true }, source: { book: books.mtf, page: 96 } }, [
    passive("Рука невидима", [tune(mageHand, { also: [unseen()] })]),
    { name: "Прыжок", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(jumpSpell, { free: true, ability: int, noMaterials: true })] },
    { name: "Туманный шаг", how: bonus, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(mistyStep, { free: true, ability: int, noMaterials: true })] },
]);
export const mentalDiscipline = skill({ id: "mental-discipline", name: "Ментальная дисциплина", from: { race: true }, source: { book: books.mtf, page: 96 } }, [passive("Спасброски от очарования и испуга", [adv(stats.saves, saveAgainst(conditions.charmed, conditions.frightened))])]);
export const githzeraiPsionics = skill({ id: "githzerai-psionics", name: "Псионика гитцераев", from: { race: true }, source: { book: books.mtf, page: 96 } }, [
    passive("Рука невидима", [tune(mageHand, { also: [unseen()] })]),
    { name: "Щит", how: reaction, on: [on.hit(anyone, me), on.targeted(anyone, me, from(magicMissile))], needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(shield, { free: true, ability: wis, noMaterials: true })] },
    { name: "Обнаружение мыслей", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(detectThoughts, { free: true, ability: wis, noMaterials: true })] },
]);
// ── Эладрин ──
const feySteps = pool("fey-step", "Фейский шаг", 1, "short");
export const feyStep = skill({ id: "fey-step", name: "Фейский шаг", from: { race: true }, source: { book: books.mtf, page: 62 } }, [
    { name: "Фейский шаг", how: bonus, cost: [spend(feySteps)], at: point(30, { free: true, sees: true }), do: [move("teleport", 30, { to: me })] },
]);
export const eladrinAutumn = skill({ id: "eladrin-autumn", name: "Осень", from: { race: true }, source: { book: books.mtf, page: 62 } }, [
    { name: "Очаровать", how: free, on: on.used(me, feyStep), needs: [levelFrom(3)], at: creature(10, other, { count: 2 }), check: save(wis, dc(cha)), do: [apply(conditions.charmed, minutes(1), { ends: [on.hurt(bearer, isSide(actor, friends))] })] },
]);
// Цель берут до прыжка, поэтому это тот же Фейский шаг с тем же зарядом, в который вложен испуг, а не отклик после него.
export const eladrinWinter = skill({ id: "eladrin-winter", name: "Зима", from: { race: true }, source: { book: books.mtf, page: 62 } }, [
    { name: "Напугать и шагнуть", how: bonus, needs: [levelFrom(3)], cost: [spend(feySteps)], at: creature(5, other), check: save(wis, dc(cha)), do: [apply(conditions.frightened, untilNextEnd(me))], anyway: [again(feyStep, { free: true, asPartOf: true })] },
]);
export const eladrinSpring = skill({ id: "eladrin-spring", name: "Весна", from: { race: true }, source: { book: books.mtf, page: 62 } }, [
    { name: "Отправить другого", how: bonus, needs: [levelFrom(3)], cost: [spend(feySteps)], at: creature("touch", other, { if: [willing(target)] }), do: [move("teleport", 30, { of: me, where: [sees(me, target)] })] },
]);
export const eladrinSummer = skill({ id: "eladrin-summer", name: "Лето", from: { race: true }, source: { book: books.mtf, page: 62 } }, [
    { name: "Обжечь", how: free, on: on.used(me, feyStep), needs: [levelFrom(3)], at: around(5, other, { spare: "chosen" }), do: [damage(atLeast(mod(cha), 1), fire)] },
]);
// ── Морской эльф и шадар-кай ──
export const childOfTheSea = skill({ id: "child-of-the-sea", name: "Дитя морей", from: { race: true }, source: { book: books.mtf, page: 62 } }, [passive("Плавание", [gains("swim", 30)]), passive("Дыхание под водой", [immuneTo("suffocation")], underwater(me))]);
export const friendOfTheSea = card({ id: "friend-of-the-sea", name: "Морские побратимы", from: { race: true }, source: { book: books.mtf, page: 62 } });
export const shadarKaiNecroticResistance = skill({ id: "shadar-kai-necrotic-resistance", name: "Некротическое сопротивление", from: { race: true }, source: { book: books.mtf, page: 63 } }, [passive("Сопротивление некротическому", [resist([necrotic])])]);
const ravenGhost = buff({ id: "blessing-of-the-raven-queen", name: "Призрачный облик", mods: [resist("all")] });
export const blessingOfTheRavenQueen = skill({ id: "blessing-of-the-raven-queen", name: "Благословение Королевы Воронов", from: { race: true }, source: { book: books.mtf, page: 63 } }, [
    { name: "Телепорт", how: bonus, cost: [uses(1, "long")], at: point(30, { free: true, sees: true }), do: [move("teleport", 30, { to: me }), when([levelFrom(3)], [apply(ravenGhost, untilNextStart(me), { to: me })])] },
]);
// ── Тифлинги Девяти преисподних ──
export const legacyOfMaladomini = skill({ id: "legacy-of-maladomini", name: "Наследие Маладомини", from: { race: true }, source: { book: books.mtf, page: 21 } }, [
    { name: "Луч болезни", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(rayOfSickness, { free: true, ability: cha, level: 2 })] },
    { name: "Корона безумия", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(crownOfMadness, { free: true, ability: cha })] },
]);
export const legacyOfDis = card({ id: "legacy-of-dis", name: "Наследие Диса", from: { race: true }, source: { book: books.mtf, page: 21 } }, { parts: [
        { name: "Маскировка", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(disguiseSelf, { free: true, ability: cha })] },
        { name: "Обнаружение мыслей", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(detectThoughts, { free: true, ability: cha })] },
    ] });
export const legacyOfPhlegethos = skill({ id: "legacy-of-phlegethos", name: "Наследие Флегетоса", from: { race: true }, source: { book: books.mtf, page: 21 } }, [
    { name: "Очарование личности", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(charmPerson, { free: true, ability: cha, level: 2 })] },
    { name: "Внушение", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(suggestion, { free: true, ability: cha })] },
]);
export const legacyOfMalbolge = skill({ id: "legacy-of-malbolge", name: "Наследие Малболга", from: { race: true }, source: { book: books.mtf, page: 22 } }, [
    { name: "Маскировка", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(disguiseSelf, { free: true, ability: cha })] },
    { name: "Невидимость", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(invisibility, { free: true, ability: cha })] },
]);
export const legacyOfStygia = skill({ id: "legacy-of-stygia", name: "Наследие Стигии", from: { race: true }, source: { book: books.mtf, page: 22 } }, [
    { name: "Доспех Агатиса", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(armorOfAgathys, { free: true, ability: cha, level: 2 })] },
    { name: "Тьма", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(darkness, { free: true, ability: cha })] },
]);
export const legacyOfMinauros = card({ id: "legacy-of-minauros", name: "Наследие Минауроса", from: { race: true }, source: { book: books.mtf, page: 22 } }, { parts: [
        { name: "Парящий диск", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(floatingDisk, { free: true, ability: cha })] },
        { name: "Волшебный замок", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(arcaneLock, { free: true, ability: cha })] },
    ] });
export const legacyOfCania = skill({ id: "legacy-of-cania", name: "Наследие Кании", from: { race: true }, source: { book: books.mtf, page: 22 } }, [
    { name: "Огненные ладони", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(burningHands, { free: true, ability: cha, level: 2 })] },
    { name: "Горящий клинок", how: bonus, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(flameBlade, { free: true, ability: cha })] },
]);
export const legacyOfAvernus = skill({ id: "legacy-of-avernus", name: "Наследие Авернуса", from: { race: true }, source: { book: books.mtf, page: 23 } }, [
    { name: "Палящая кара", how: bonus, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(searingSmite, { free: true, ability: cha, level: 2 })] },
    { name: "Клеймящая кара", how: bonus, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(brandingSmite, { free: true, ability: cha })] },
]);
// ── Лесной эльф, дроу, глубинные народы ──
// Те же 35 футов уже стоят в скорости подрасы: gains ставит скорость не ниже, второй раз не прибавляет.
export const fleetOfFoot = skill({ id: "fleet-of-foot", name: "Быстрые ноги", from: { race: true }, source: { book: books.phb, page: 24 } }, [passive("Скорость", [gains("walk", 35)])]);
export const maskOfTheWild = skill({ id: "mask-of-the-wild", name: "Маскировка в дикой местности", from: { race: true }, source: { book: books.phb, page: 24 } }, [passive("Прятаться в природе", [hideIn("naturalCover")])]);
export const superiorDarkvision = skill({ id: "superior-darkvision", name: "Превосходное тёмное зрение", from: { race: true }, source: { book: books.phb, page: 24 } }, [passive("Тёмное зрение", [sense("darkvision", 120)])]);
export const sunlightSensitivity = skill({ id: "sunlight-sensitivity", name: "Чувствительность к солнцу", from: { race: true }, source: { book: books.phb, page: 24 } }, [
    passive("Помеха на солнце", [
        dis(stats.attack, any(lit(me, "sun"), lit(victim, "sun"))),
        dis(stats.check(skills.perception), reliesOn("sight"), any(lit(me, "sun"), lit(target, "sun"))),
    ]),
]);
export const drowMagic = skill({ id: "drow-magic", name: "Магия дроу", from: { race: true }, source: { book: books.phb, page: 24 } }, [
    { name: "Огонь фей", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(faerieFire, { free: true, ability: cha })] },
    { name: "Тьма", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(darkness, { free: true, ability: cha })] },
]);
export const speakWithSmallBeasts = card({ id: "speak-with-small-beasts", name: "Общение с маленькими зверями", from: { race: true }, source: { book: books.phb, page: 37 } });
export const duergarResilience = skill({ id: "duergar-resilience", name: "Дуэргарская стойкость", from: { race: true }, source: { book: books.scag, page: 104 } }, [
    passive("Стойкие спасброски", [adv(stats.saves, saveAgainst(conditions.charmed, conditions.paralyzed)), adv(stats.saves, spellIs({ school: schools.illusion }))]),
]);
// Тот же вариант, что в самом заклинании: сверяются по id.
export const duergarMagic = skill({ id: "duergar-magic", name: "Магия дуэргаров", from: { race: true }, source: { book: books.scag, page: 104 } }, [
    { name: "Увеличение", how: action, needs: [levelFrom(3), not(lit(me, "sun"))], cost: [uses(1, "long")], do: [again(enlargeReduce, { free: true, ability: int, picks: [enlargeOption], at: at(me), noMaterials: true })] },
    { name: "Невидимость", how: action, needs: [levelFrom(5), not(lit(me, "sun"))], cost: [uses(1, "long")], do: [again(invisibility, { free: true, ability: int, at: at(me), noMaterials: true })] },
]);
export const silentSpeech = card({ id: "silent-speech", name: "Бесшумная речь", from: { race: true }, source: { book: books.scag, page: 110 } });
export const stoneCamouflage = skill({ id: "stone-camouflage", name: "Каменный камуфляж", from: { race: true }, source: { book: books.scag, page: 115 } }, [passive("Прятаться среди камней", [adv(stats.check(skills.stealth), ground("stone"))])]);
// ── Варианты тифлинга ──
export const devilsTongue = skill({ id: "devils-tongue", name: "Дьявольский язык", from: { race: true }, source: { book: books.scag, page: 118 } }, [
    { name: "Очарование личности", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(charmPerson, { free: true, ability: cha, level: 2 })] },
    { name: "Речь златоуста", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(enthrall, { free: true, ability: cha })] },
]);
export const tieflingWinged = skill({ id: "tiefling-winged", name: "Крылатый", from: { race: true }, source: { book: books.scag, page: 118 } }, [passive("Полёт", [gains("fly", 30)], not(wearing(armorKinds.heavy)))]);
// ── Аасимар ──
export const celestialResistance = skill({ id: "celestial-resistance", name: "Небесное сопротивление", from: { race: true }, source: { book: books.vgm, page: 105 } }, [passive("Сопротивления", [resist([necrotic, radiant])])]);
export const healingHands = skill({ id: "healing-hands", name: "Исцеляющие руки", from: { race: true }, source: { book: books.vgm, page: 105 } }, [
    { name: "Исцелить касанием", how: action, cost: [uses(1, "long")], at: creature("touch", anyone), do: [heal(level())] },
]);
const radiantWinged = buff({ id: "radiant-soul", name: "Сияющая душа", mods: [gains("fly", 30)], parts: [
        { name: "Добавить излучение", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), cost: [oncePerTurn], do: [bendDamage({ add: level(), type: radiant })] },
        { name: "Завершить", how: bonus, do: [endThis] },
    ] });
export const radiantSoul = skill({ id: "radiant-soul", name: "Сияющая душа", from: { race: true }, source: { book: books.vgm, page: 105 } }, [
    { name: "Расправить крылья", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [apply(radiantWinged, minutes(1), { to: me })] },
]);
// Жар бьёт и самого героя: anyone, а не other.
const radiantBlazing = buff({ id: "radiant-consumption", name: "Испускает сияние", mods: [light(10, 10)], parts: [
        { name: "Жар вокруг", how: auto, on: on.turnEnd(me), at: around(10, anyone), do: [damage(halfUp(level()), radiant)] },
        { name: "Добавить излучение", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), cost: [oncePerTurn], do: [bendDamage({ add: level(), type: radiant })] },
        { name: "Завершить", how: bonus, do: [endThis] },
    ] });
export const radiantConsumption = skill({ id: "radiant-consumption", name: "Испускание сияния", from: { race: true }, source: { book: books.vgm, page: 105 } }, [
    { name: "Засиять", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [apply(radiantBlazing, minutes(1), { to: me })] },
]);
const necroticShrouded = buff({ id: "necrotic-shroud", name: "Саван смерти", parts: [
        { name: "Добавить некротический", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), cost: [oncePerTurn], do: [bendDamage({ add: level(), type: necrotic })] },
        { name: "Завершить", how: bonus, do: [endThis] },
    ] });
export const necroticShroud = skill({ id: "necrotic-shroud", name: "Саван смерти", from: { race: true }, source: { book: books.vgm, page: 105 } }, [
    { name: "Превратиться", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [
            apply(necroticShrouded, minutes(1), { to: me }),
            attempt(save(cha, dc(cha)), [apply(conditions.frightened, untilNextEnd(me))], undefined, { at: around(10, other, { if: [sees(target, me)] }) }),
        ] },
]);
// ── Фирболг и голиаф ──
export const firbolgMagic = card({ id: "firbolg-magic", name: "Магия фирболгов", from: { race: true }, source: { book: books.vgm, page: 107 } }, { parts: [
        { name: "Обнаружение магии", how: action, cost: [uses(1, "short")], do: [again(detectMagic, { free: true, ability: wis })] },
        { name: "Маскировка", how: action, cost: [uses(1, "short")], do: [again(disguiseSelf, { free: true, ability: wis })] },
    ] });
export const hiddenStep = skill({ id: "hidden-step", name: "Незримая поступь", from: { race: true }, source: { book: books.vgm, page: 107 } }, [
    { name: "Исчезнуть", how: bonus, cost: [uses(1, "short")], do: [apply(conditions.invisible, untilNextStart(me), { to: me, ends: [on.attack(me, anyone), on.damage(me, anyone), on.save(anyone, causedBy(me))] })] },
]);
export const powerfulBuild = card({ id: "powerful-build", name: "Мощное телосложение", from: { race: true }, source: { book: books.vgm, page: 107 } });
export const speechOfBeastAndLeaf = card({ id: "speech-of-beast-and-leaf", name: "Язык зверей и листвы", from: { race: true }, source: { book: books.vgm, page: 107 } });
export const stonesEndurance = skill({ id: "stones-endurance", name: "Выносливость камня", from: { race: true }, source: { book: books.vgm, page: 109 } }, [
    { name: "Убавить урон", how: reaction, on: on.damage(anyone, me), cost: [uses(1, "short")], do: [bendDamage({ less: sum(d(1, 12), mod(con)) })] },
]);
export const mountainBorn = skill({ id: "mountain-born", name: "Рождённый в горах", from: { race: true }, source: { book: books.vgm, page: 109 } }, [passive("Сопротивление холоду", [resist([cold])])]); // привычка к высоте — вне боя
// ── Кенку и людоящер ──
export const expertForgery = card({ id: "expert-forgery", name: "Мастер подделок", from: { race: true }, source: { book: books.vgm, page: 111 } });
export const mimicry = card({ id: "mimicry", name: "Имитирование", from: { race: true }, source: { book: books.vgm, page: 111 } });
// Сила в укусе и когтях — обычная для безоружного удара, поэтому отдельно не записана.
const lizardfolkBiteDie = d(1, 6);
export const lizardfolkBite = skill({ id: "lizardfolk-bite", name: "Укус", from: { race: true }, source: { book: books.vgm, page: 113 } }, [passive("Укус", [weapon([blows.unarmed], { die: lizardfolkBiteDie, type: piercing })])]);
export const cunningArtisan = card({ id: "cunning-artisan", name: "Умелый ремесленник", from: { race: true }, source: { book: books.vgm, page: 113 } });
export const holdBreath = card({ id: "hold-breath", name: "Задержка дыхания", from: { race: true }, source: { book: books.vgm, page: 113 } });
export const lizardfolkNaturalArmor = skill({ id: "lizardfolk-natural-armor", name: "Природная броня", from: { race: true }, source: { book: books.vgm, page: 113 } }, [passive("КД", [acBase(sum(13, mod(dex)))])]); // без условия: в слабом доспехе лучшим остаётся этот способ
export const hungryJaws = skill({ id: "hungry-jaws", name: "Голодная пасть", from: { race: true }, source: { book: books.vgm, page: 113 } }, [
    { name: "Укус", how: bonus, cost: [uses(1, "short")], at: creature("weapon", other), check: attack("melee", "unarmed"), do: [
            damage(sum(lizardfolkBiteDie, blowMod), piercing),
            when([tookDamage(target, { types: [piercing], by: me })], [tempHp(atLeast(mod(con), 1), me)]),
        ] },
]);
// ── Табакси и тритон ──
const felineBursts = pool("feline-agility", "Кошачье проворство", 1, "never");
const felineSprint = buff({ id: "feline-agility", name: "Кошачий рывок", mods: [speedTimes(2)] });
export const felineAgility = skill({ id: "feline-agility", name: "Кошачье проворство", from: { race: true }, source: { book: books.vgm, page: 115 } }, [
    { name: "Удвоить скорость", how: free, needs: [myTurn], cost: [spend(felineBursts)], do: [apply(felineSprint, untilTurnEnd(me), { to: me })] },
    { name: "Вернуть рывок", how: auto, on: on.turnEnd(me, movedAtMost(0)), needs: [poolIs(felineBursts, "empty")], do: [gain(felineBursts, 1)] },
]);
export const catsClaws = skill({ id: "cats-claws", name: "Кошачьи когти", from: { race: true }, source: { book: books.vgm, page: 115 } }, [
    passive("Лазание", [gains("climb", 20)]),
    passive("Когти", [weapon([blows.unarmed], { die: d(1, 4), type: slashing })]),
]);
export const controlAirAndWater = skill({ id: "control-air-and-water", name: "Управление воздухом и водой", from: { race: true }, source: { book: books.vgm, page: 118 } }, [
    { name: "Туманное облако", how: action, cost: [uses(1, "long")], do: [again(fogCloud, { free: true, ability: cha })] },
    { name: "Порыв ветра", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(gustOfWind, { free: true, ability: cha })] },
    { name: "Стена воды", how: action, needs: [levelFrom(5)], cost: [uses(1, "long")], do: [again(wallOfWater, { free: true, ability: cha })] },
]);
export const emissaryOfTheSea = card({ id: "emissary-of-the-sea", name: "Посланник моря", from: { race: true }, source: { book: books.vgm, page: 118 } });
export const guardiansOfTheDepths = skill({ id: "guardians-of-the-depths", name: "Стражи глубин", from: { race: true }, source: { book: books.vgm, page: 118 } }, [passive("Сопротивление холоду", [resist([cold])])]);
// ── Багбир, гоблин, кобольд, орк, хобгоблин ──
export const longLimbed = skill({ id: "long-limbed", name: "Длинные конечности", from: { race: true }, source: { book: books.vgm, page: 119 } }, [passive("Длинные руки", [num(stats.reach, 5, myTurn, blowIs(blows.melee))])]);
export const surpriseAttack = skill({ id: "surprise-attack", name: "Внезапное нападение", from: { race: true }, source: { book: books.vgm, page: 119 } }, [
    { name: "Удар врасплох", how: auto, on: on.damage(me, anyone, blowIs()), needs: [wasSurprised(victim), firstRound, myTurn], cost: [uses(1, "initiative")], do: [bendDamage({ add: d(2, 6) })] },
]);
export const furyOfTheSmall = skill({ id: "fury-of-the-small", name: "Разъярённая мелкота", from: { race: true }, source: { book: books.vgm, page: 119 } }, [
    { name: "Доп. урон", how: free, on: on.damage(me, anyone, any(blowIs(), spellIs({}))), needs: [not(sizeVs(victim, 0))], cost: [uses(1, "short")], do: [bendDamage({ add: level() })] },
]);
export const nimbleEscape = skill({ id: "nimble-escape", name: "Шустрый побег", from: { race: true }, source: { book: books.vgm, page: 119 } }, [{ name: "Отход или Засада", how: bonus, do: [again([acts.disengage, acts.hide])] }]);
const grovelling = buff({ id: "grovel-cower-and-beg", name: "Молит о пощаде", mods: [aura(10, foe, [adv(stats.incoming, isSide(actor, ally), sees(victim, me))])] });
export const grovelCowerAndBeg = skill({ id: "grovel-cower-and-beg", name: "Склонись, съёжься и умоляй", from: { race: true }, source: { book: books.vgm, page: 119 } }, [
    { name: "Умолять", how: action, cost: [uses(1, "short")], do: [apply(grovelling, untilNextEnd(me), { to: me })] },
]);
export const koboldPackTactics = skill({ id: "kobold-pack-tactics", name: "Тактика стаи", from: { race: true }, source: { book: books.vgm, page: 119 } }, [passive("Преимущество стаи", [adv(stats.attack, beside(5, victim, ally, { able: true }))])]);
export const aggressive = skill({ id: "aggressive", name: "Агрессивный", from: { race: true }, source: { book: books.vgm, page: 119 } }, [
    { name: "Броситься к врагу", how: bonus, at: creature("any", foe, { if: [any(sees(me, target), hears(me, target))] }), do: [move("approach", "speed", { to: me, of: target })] },
]);
export const savingFace = skill({ id: "saving-face", name: "Сохранить лицо", from: { race: true }, source: { book: books.vgm, page: 120 } }, [
    { name: "Бонус за союзников", how: free, on: [on.miss(me, anyone), on.checkRolled(me, failed), on.saveFailed(me)], cost: [uses(1, "short")], do: [bendRoll({ add: atMost(countOf(30, me, ally, sees(me, target)), 5) })] },
]);
// ── Юань-ти ──
export const yuanTiInnateSpellcasting = skill({ id: "yuan-ti-innate-spellcasting", name: "Врождённая магия", from: { race: true }, source: { book: books.vgm, page: 120 } }, [
    // Своя цель вместо цели заклинания, поэтому «видит и слышит вас» повторено; порог Интеллекта змеи проходят все.
    { name: "Дружба со змеями", how: action, do: [again(animalFriendship, { free: true, ability: cha, at: creature(30, other, { sees: true, if: [isOne(target, bestiary.constrictorSnake, bestiary.flyingSnake, bestiary.giantConstrictorSnake, bestiary.giantPoisonousSnake, bestiary.poisonousSnake, bestiary.swarmOfPoisonousSnakes), sees(target, me), hears(target, me)] }) })] },
    { name: "Внушение", how: action, needs: [levelFrom(3)], cost: [uses(1, "long")], do: [again(suggestion, { free: true, ability: cha })] },
]);
export const yuanTiMagicResistance = skill({ id: "yuan-ti-magic-resistance", name: "Сопротивление магии", from: { race: true }, source: { book: books.vgm, page: 120 } }, [passive("Спасброски от магии", [adv(stats.saves, magicSave)])]);
export const poisonImmunity = skill({ id: "poison-immunity", name: "Иммунитет к яду", from: { race: true }, source: { book: books.vgm, page: 120 } }, [passive("Иммунитет к яду", [immuneDamage([poison]), immuneTo([conditions.poisoned])])]);
