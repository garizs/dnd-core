// Заклинания 2 круга.
import { able, above, acid, action, active, actor, acts, adv, again, airborne, ally, any, anyone, apply, approaching, area, around, asLong, at, atLeast, attack, attacks, attacksHalf, attempt, aura, auto, away, ban, bearer, being, bendDamage, bendRoll, bendSpell, beside, bestiary, better, blowIs, blows, bludgeoning, bonus, books, both, breakFree, breathing, buff, canSpeak, castBefore, castMod, causedBy, ceiling, cha, chance, chanceUpTo, choice, chosen, clear, climbOnly, cold, con, concentration, conditions, cone, contest, control, costly, coveredObject, creature, crosses, cube, cylinder, d, damage, dark, debuff, dex, difficult, dis, dismiss, each, eitherAt, end, endThis, everyFeet, exists, fallSpeed, fallUpTo, fire, firstTime, foe, force, forever, free, freeHands, friends, from, gain, gains, ground, half, has, hasLanguage, hasMouth, heal, hears, heldInHandBy, helper, holder, holds, hours, ignore, immuneDamage, inInventory, inReach, inorganic, inside, int, isImmune, isKind, isObject, isSide, isType, item, itemStep, kinds, later, light, lightning, line, lit, located, long, magical, master, me, mine, minutes, mod, move, multiply, must, nearZone, noLess, not, num, object, obscured, on, oneAttack, oneOf, option, order, other, ownWeapon, passive, pause, penetrates, pickOne, picked, piercing, place, point, poison, pool, poolIs, props, psychic, radiant, reachOf, resist, revealed, riding, roomFor, rounds, same, samePlane, save, saveAgainst, saveEnds, say, schools, scoreFrom, sees, sense, senseReaches, share, shift, silence, sizes, skills, slashing, slot, sooner, source, speedSet, spell, spellCard, spellDc, spellIs, spend, sphere, square, stacksFrom, stats, stop, str, sum, summon, summoned, target, telepathy, tell, tempHp, test, thunder, times, touches, turnOf, types, understands, untilNextEnd, untilNextStart, untilTurnEnd, uses, usesAbility, victim, weapon, weightUpTo, when, whileSpell, willing, wis, withThis, within, worn, worse, zone } from "../kit/index.js";
// ── Вне боя: только карточка в листе ──
export const zoneOfTruth = spellCard({ id: "zone-of-truth", name: "Область истины", level: 2, school: schools.enchantment, cast: action, components: ["v", "s"], source: { book: books.phb, page: 244 } });
export const magicMouth = spellCard({ id: "magic-mouth", name: "Волшебные уста", level: 2, school: schools.illusion, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, material: { gold: 10, used: true }, source: { book: books.phb, page: 216 } });
export const augury = spellCard({ id: "augury", name: "Гадание", level: 2, school: schools.divination, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, material: { gold: 25 }, source: { book: books.phb, page: 218 } });
export const beastSense = spellCard({ id: "beast-sense", name: "Животные чувства", level: 2, school: schools.divination, cast: action, components: ["s"], ritual: true, concentration: true, source: { book: books.phb, page: 224 } });
export const skywrite = spellCard({ id: "skywrite", name: "Небесные письмена", level: 2, school: schools.transmutation, cast: action, components: ["v", "s"], ritual: true, concentration: true, source: { book: books.xge, page: 156 } });
export const gentleRepose = spellCard({ id: "gentle-repose", name: "Нетленные останки", level: 2, school: schools.necromancy, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 243 } });
export const arcanistsMagicAura = spellCard({ id: "arcanists-magic-aura", name: "Нистулова ложная магия", level: 2, school: schools.illusion, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 243 } });
export const locateAnimalsOrPlants = spellCard({ id: "locate-animals-or-plants", name: "Поиск животных или растений", level: 2, school: schools.divination, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 259 } });
export const findTraps = spellCard({ id: "find-traps", name: "Поиск ловушек", level: 2, school: schools.divination, cast: action, components: ["v", "s"], source: { book: books.phb, page: 259 } });
export const locateObject = spellCard({ id: "locate-object", name: "Поиск предмета", level: 2, school: schools.divination, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 259 } });
export const animalMessenger = spellCard({ id: "animal-messenger", name: "Почтовое животное", level: 2, school: schools.enchantment, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 262 } });
// ── Состояния ──
const extraTarget = sum(1, above(2, 1));
const focusMinute = concentration(minutes(1)), focusHour = concentration(hours(1)), focusTen = concentration(minutes(10));
const touchWilling = creature("touch", anyone, { if: [willing(target)] });
const loseSense = (name, condition) => {
    const avoid = save(con, spellDc, { against: [condition] });
    const lostSense = debuff({ id: "blindness-deafness-" + condition.id, name: condition.name, with: [condition], parts: [saveEnds(avoid, on.turnEnd(bearer))] });
    return { name, how: action, at: creature(30, anyone, { sees: true, count: extraTarget }), check: avoid, do: [apply(lostSense, minutes(1))] };
};
export const blindnessDeafness = spell({ id: "blindness-deafness", name: "Глухота/слепота", level: 2, school: schools.necromancy, cast: action, components: ["v"], source: { book: books.phb, page: 219 } }, [loseSense("Ослепить", conditions.blinded), loseSense("Оглушить", conditions.deafened)]);
export const heldPerson = debuff({ id: "hold-person", name: "Удержание личности", with: [conditions.paralyzed],
    parts: [saveEnds(save(wis, spellDc, { against: [conditions.paralyzed] }), on.turnEnd(bearer))] });
export const holdPerson = spell({ id: "hold-person", name: "Удержание личности", level: 2, school: schools.enchantment, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 284 } }, [{ name: "Удержать", how: action, at: creature(60, anyone, { sees: true, count: extraTarget, apart: 30, if: [isType(target, types.humanoid)] }),
        check: save(wis, spellDc, { against: [conditions.paralyzed] }), do: [apply(heldPerson, focusMinute)] }]);
const reasonableSuggestion = debuff({ id: "suggestion", name: "Внушение", mods: [must("obey"), control("gm")],
    ends: [on.hurt(bearer, causedBy(friends))], parts: [{ name: "Выполнено", how: free, do: [endThis] }] });
export const suggestion = spell({ id: "suggestion", name: "Внушение", level: 2, school: schools.enchantment, cast: action, components: ["v", "m"], concentration: true, source: { book: books.phb, page: 215 } }, [{ name: "Внушить", how: action, at: creature(30, anyone, { sees: true,
            if: [hears(target, me), understands(target), not(isImmune(target, conditions.charmed))] }), check: save(wis, spellDc), do: [apply(reasonableSuggestion, concentration(hours(8)))] }]);
const bewilderedCrown = buff({ id: "crown-of-madness-maintained", name: "Контроль сохранён" });
const crowned = debuff({ id: "crown-of-madness", name: "Корона безумия", with: [conditions.charmed], needs: [active(conditions.charmed, bearer)], parts: [
        { name: "Удар", how: free, by: source, on: on.turnStart(bearer), at: creature("weapon", anyone, { of: bearer, if: [not(same(target, bearer)), inReach(target, bearer)] }),
            cost: [{ c: "actionOf", who: bearer }], do: [again(acts.meleeStrike, { who: bearer, at: at(target) })] },
        { name: "Поддержать", how: action, by: source, needs: [not(castBefore({ same: true })), not(active(bewilderedCrown, source))],
            do: [apply(bewilderedCrown, untilTurnEnd(source), { to: source })] },
        { name: "Утрата контроля", how: auto, by: source, on: on.turnEnd(source), needs: [not(castBefore({ same: true })), not(active(bewilderedCrown, source))], do: [endThis] },
        saveEnds(save(wis, spellDc, { against: [conditions.charmed] }), on.turnEnd(bearer)),
    ] });
export const crownOfMadness = spell({ id: "crown-of-madness", name: "Корона безумия", level: 2, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 233 } }, [{ name: "Подчинить", how: action, at: creature(120, other, { sees: true, if: [isType(target, types.humanoid)] }),
        check: save(wis, spellDc, { against: [conditions.charmed] }), do: [apply(crowned, focusMinute)] }]);
// ── Духи ──
export const steedForms = choice("find-steed-form", "Скакун", [bestiary.warhorse, bestiary.pony, bestiary.camel, bestiary.elk, bestiary.mastiff]);
const steedKind = choice("find-steed-kind", "Дух", [types.celestial, types.fey, types.fiend]);
const steedReturned = buff({ id: "find-steed-present", name: "Скакун рядом", mods: [telepathy(summoned, 5280)], ends: [on.dropped(summoned)], parts: [
        { name: "Заклинание на двоих", how: free, on: on.targeted(bearer, bearer, spellIs({ single: true })), needs: [riding(me, summoned)],
            do: [bendSpell({ alsoTo: summoned })] },
        { name: "Отослать", how: action, do: [dismiss(steedForms), endThis] },
    ] });
const steedLink = buff({ id: "find-steed", name: "Связь со скакуном", single: true, parts: [
        { name: "Освободить", how: action, do: [when([active(steedReturned)], [dismiss(steedForms), end([steedReturned])]), endThis] },
    ] });
const callSteed = [summon(steedForms, { asType: steedKind, turn: "own", under: "me", single: true, ends: [on.dropped(summoned)],
        also: [noLess(stats.score(int), 6)] }), apply(steedReturned, forever, { to: me })];
export const findSteed = spell({ id: "find-steed", name: "Поиск скакуна", level: 2, school: schools.conjuration, cast: long(minutes(10)), components: ["v", "s"], source: { book: books.phb, page: 260 } }, [
    { name: "Призвать", how: long(minutes(10)), needs: [not(active(steedLink))], at: point(30, { free: true }), choose: [steedForms, steedKind],
        do: [apply(steedLink, forever, { to: me }), ...callSteed] },
    { name: "Вернуть", how: long(minutes(10)), needs: [active(steedLink), not(active(steedReturned))], at: point(30, { free: true }), do: callSteed },
]);
const summonedMaul = { name: "Растерзание", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"), do: [damage(sum(d(1, 8), 4, slot), piercing)] };
const beastPack = adv(stats.attack, beside(5, victim, ally, { able: true, except: [me] }));
const spiritAnimal = (id, name, hp, speed, ...mods) => being({
    id, name, size: sizes.small, type: types.beast, ac: sum(11, slot), hp: sum(hp, above(2, 5)), speed: { walk: 30, ...speed }, scores: [18, 11, 16, 4, 14, 5],
    mods: [sense("darkvision", 60), ...mods], parts: [
        { name: "Приказ", how: free, by: master, needs: [turnOf(master), hears(me, master)], do: [order()] },
        passive("Мультиатака", [attacks(half(slot))]), summonedMaul,
    ],
});
const animalCall = (what) => ({ name: what.name, how: action, at: point(90, { free: true, sees: true }),
    do: [summon(what, { turn: "afterMe", under: "me", idle: "dodge", lasts: focusHour, ends: [on.dropped(summoned)] })] });
export const summonBeast = spell({ id: "summon-beast", name: "Призыв духа зверя", level: 2, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 200 }, source: { book: books.tce, page: 109 } }, [
    animalCall(spiritAnimal("summon-beast-air", "Дух воздуха", 20, { fly: 60 }, ignore("opportunity", airborne(me)))),
    animalCall(spiritAnimal("summon-beast-land", "Дух земли", 30, { climb: 30 }, beastPack)),
    animalCall(spiritAnimal("summon-beast-water", "Дух воды", 30, { swim: 30 }, beastPack, breathing("water"))),
]);
// ── Внешность и оружие ──
const aquaticBody = buff({ id: "alter-self-aquatic", name: "Жабры", mods: [breathing("both"), gains("swim", "walk")] });
const changedAppearance = buff({ id: "alter-self-appearance", name: "Изменённая внешность" });
const naturalArmament = (type) => buff({ id: "alter-self-" + type.id, name: type.name,
    mods: [weapon([blows.unarmed], { die: d(1, 6), type, proficient: true, magical: true, attack: 1, damage: 1 })] });
const bodyOptions = [aquaticBody, changedAppearance, naturalArmament(bludgeoning), naturalArmament(piercing), naturalArmament(slashing)];
const alteredBody = choice("alter-self", "Облик", bodyOptions);
const altering = buff({ id: "alter-self", name: "Смена обличья", parts: [
        { name: "Сменить облик", how: action, choose: [alteredBody], do: [end(bodyOptions), apply(alteredBody, whileSpell)] },
    ] });
export const alterSelf = spell({ id: "alter-self", name: "Смена обличья", level: 2, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 277 } }, [{ name: "Измениться", how: action, choose: [alteredBody], do: [apply(altering, focusHour), apply(alteredBody, whileSpell)] }]);
const flamingBlade = item("flame-blade", "Горящий клинок");
const bladeInHand = buff({ id: "flame-blade-hand", name: "Горящий клинок", needs: [holds(bearer, flamingBlade)], mods: [light(10, 10)], parts: [
        { name: "Удар", how: action, at: creature(5, other), check: attack("melee", "spell"), do: [damage(sum(d(3, 6), above(2, d(1, 6), 2)), fire)] },
        { name: "Исчезнуть", how: auto, on: on.ended(bearer), do: [itemStep("destroy", flamingBlade)] },
    ] });
const igniteBlade = [itemStep("make", flamingBlade, { lasts: whileSpell, oneHanded: true }), apply(bladeInHand, whileSpell)];
const fireEdge = buff({ id: "flame-blade", name: "Горящий клинок", parts: [
        { name: "Вернуть клинок", how: bonus, needs: [freeHands(1), not(active(bladeInHand))], do: igniteBlade },
    ] });
export const flameBlade = spell({ id: "flame-blade", name: "Горящий клинок", level: 2, school: schools.evocation, cast: bonus, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 220 } }, [{ name: "Зажечь клинок", how: bonus, needs: [freeHands(1)], do: [apply(fireEdge, focusTen), ...igniteBlade] }]);
const dragonEnergy = choice("dragons-breath", "Стихия", [acid, cold, fire, lightning, poison]);
const breathGiven = buff({ id: "dragons-breath", name: "Дыхание дракона", parts: [
        { name: "Выдох", how: action, needs: [hasMouth(bearer)], at: area(cone(15), "self", anyone),
            check: save(dex, spellDc, { half: true }), do: [damage(sum(d(3, 6), above(2, d(1, 6))), dragonEnergy)] },
    ] });
export const dragonsBreath = spell({ id: "dragons-breath", name: "Дыхание дракона", level: 2, school: schools.transmutation, cast: bonus, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 149 } }, [{ name: "Даровать дыхание", how: bonus, choose: [dragonEnergy], at: touchWilling, do: [apply(breathGiven, focusMinute)] }]);
const shiningBrand = debuff({ id: "branding-smite-light", name: "Клеймо", mods: [light(0, 5), revealed(), ban(["invisible"])] });
const brandReady = buff({ id: "branding-smite", name: "Клеймящая кара", parts: [
        { name: "Поставить клеймо", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon), not(isObject(victim)), firstTime("effect")), at: at(victim),
            do: [bendDamage({ add: sum(d(2, 6), above(2, d(1, 6))), type: radiant }), apply(shiningBrand, concentration(whileSpell)), endThis] },
    ] });
export const brandingSmite = spell({ id: "branding-smite", name: "Клеймящая кара", level: 2, school: schools.evocation, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 233 } }, [{ name: "Подготовить", how: bonus, do: [apply(brandReady, focusMinute)] }]);
const weaponEnchantment = buff({ id: "magic-weapon", name: "Магическое оружие",
    mods: [weapon("any", { magical: true }, withThis), num(stats.attack, half(slot), withThis), num(stats.damage, half(slot), withThis)] });
export const magicWeapon = spell({ id: "magic-weapon", name: "Магическое оружие", level: 2, school: schools.transmutation, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 237 } }, [{ name: "Зачаровать", how: bonus, at: object("touch", "weapon", { mundane: true, equipment: true }), do: [apply(weaponEnchantment, focusHour)] }]);
// ── Защита и изменение свойств ──
const unpoisoned = buff({ id: "protection-from-poison", name: "Защита от яда", mods: [adv(stats.saves, saveAgainst(conditions.poisoned)), resist([poison])] });
export const protectionFromPoison = spell({ id: "protection-from-poison", name: "Защита от яда", level: 2, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 227 } }, [{ name: "Обезвредить яд", how: action, at: creature("touch", anyone), do: [end("poison", { count: 1 }), apply(unpoisoned, hours(1))] }]);
const barkArmor = buff({ id: "barkskin", name: "Дубовая кора", mods: [noLess(stats.ac, 16)] });
export const barkskin = spell({ id: "barkskin", name: "Дубовая кора", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 224 } }, [{ name: "Защитить", how: action, at: touchWilling, do: [apply(barkArmor, focusHour)] }]);
const enfeebled = debuff({ id: "ray-of-enfeeblement", name: "Луч слабости", mods: [attacksHalf(blowIs(blows.weapon), usesAbility(str))],
    parts: [saveEnds(save(con, spellDc), on.turnEnd(bearer))] });
export const rayOfEnfeeblement = spell({ id: "ray-of-enfeeblement", name: "Луч слабости", level: 2, school: schools.necromancy, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 236 } }, [{ name: "Ослабить", how: action, at: creature(60, anyone), check: attack("ranged", "spell"), do: [apply(enfeebled, focusMinute)] }]);
const wardingPair = buff({ id: "warding-bond", name: "Охраняющая связь", needs: [within(60, bearer, source)],
    ends: [on.dropped(source), on.targeted(anyone, bearer, spellIs({ same: true })), on.targeted(anyone, source, spellIs({ same: true }))],
    mods: [num(stats.ac, 1), num(stats.saves, 1), resist("all"), share(source)],
    parts: [{ name: "Развеять", how: action, by: source, do: [endThis] }] });
export const wardingBond = spell({ id: "warding-bond", name: "Охраняющая связь", level: 2, school: schools.abjuration, cast: action, components: ["v", "s", "m"], material: { gold: 50, worn: [me, target] }, source: { book: books.phb, page: 252 } }, [{ name: "Связать", how: action, at: creature("touch", other, { if: [willing(target)] }), do: [apply(wardingPair, hours(1))] }]);
const changeHeight = pickOne({ option: option("levitate-up", "Вверх"), do: [move("up", 20, { to: bearer, where: [within(60, bearer, source)] })] }, { option: option("levitate-down", "Вниз"), do: [move("down", 20, { to: bearer, where: [within(60, bearer, source)] })] });
const levitating = buff({ id: "levitate", name: "Левитация", mods: [climbOnly, ignore("fall")], parts: [
        { name: "Изменить высоту", how: action, by: source, needs: [not(same(source, bearer))], do: [changeHeight] },
        { name: "Изменить высоту", how: free, needs: [same(source, bearer), turnOf(bearer)], cost: [uses(1, "ownTurn")], do: [pickOne({ option: option("levitate-self-up", "Вверх"), do: [move("up", 20, { to: bearer, spendsMovement: true })] }, { option: option("levitate-self-down", "Вниз"), do: [move("down", 20, { to: bearer, spendsMovement: true })] })] },
        { name: "Опуститься", how: auto, on: on.ended(bearer), needs: [airborne(bearer)], do: [move("down", "any", { to: bearer, quiet: true })] },
    ] });
export const levitate = spell({ id: "levitate", name: "Левитация", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 234 } }, [{ name: "Поднять", how: action,
        at: eitherAt(creature(60, anyone, { sees: true, if: [weightUpTo(target, 500)] }), object(60, "any", { sees: true, maxWeight: 500 })),
        check: save(con, spellDc, { mayAccept: true, fails: [isObject(target)] }), do: [apply(levitating, focusTen), move("up", 20)] }]);
// ── Восприятие и иллюзии ──
const sightOfUnseen = buff({ id: "see-invisibility", name: "Видение невидимого", mods: [sense("seeInvisible", Infinity), sense("ethereal", Infinity)] });
export const seeInvisibility = spell({ id: "see-invisibility", name: "Видение невидимого", level: 2, school: schools.divination, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 214 } }, [{ name: "Видеть", how: action, do: [apply(sightOfUnseen, hours(1))] }]);
const vanished = buff({ id: "invisibility", name: "Невидимость", with: [conditions.invisible], ends: [on.struck(bearer, anyone), on.cast(bearer)] });
export const invisibility = spell({ id: "invisibility", name: "Невидимость", level: 2, school: schools.illusion, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 242 } }, [{ name: "Скрыть", how: action, at: creature("touch", anyone, { count: extraTarget }), do: [apply(vanished, focusHour)] }]);
const tricked = debuff({ id: "phantasmal-force-target", name: "Воображаемая сила", parts: [breakFree(action, test(skills.investigation, spellDc))] });
const imaginedDanger = zone({ id: "phantasmal-force", name: "Иллюзия", shape: cube(10), visibleOnlyTo: target, parts: [
        { name: "Мнимая опасность", how: free, by: source, needs: [turnOf(source)], cost: [uses(1, "ownTurn")],
            at: creature("any", anyone, { if: [mine(tricked), nearZone("this", 5, target)] }), do: [damage(d(1, 6), psychic)] },
    ] });
export const phantasmalForce = spell({ id: "phantasmal-force", name: "Воображаемая сила", level: 2, school: schools.illusion, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 217 } }, [{ name: "Внушить иллюзию", how: action, at: creature(60, anyone, { sees: true, if: [not(isType(target, types.undead, types.construct))] }),
        check: save(int, spellDc), do: [apply(tricked, focusMinute), place(imaginedDanger, { lasts: whileSpell })] }]);
const readableMind = [scoreFrom(target, int, 4), hasLanguage(target), not(isImmune(target, "readMind"))];
const mindFound = debuff({ id: "detect-thoughts-found", name: "Обнаружен разум", mods: [located(source)] });
const mindProbed = debuff({ id: "detect-thoughts-probe", name: "Вторжение в разум", single: true, parts: [
        { name: "Вытолкнуть", how: action, at: at(source), check: contest(int, int), do: [end("concentration", { to: source })] },
    ] });
const mindFocus = debuff({ id: "detect-thoughts-focus", name: "Чтение мыслей", single: true, parts: [
        { name: "Проникнуть глубже", how: action, by: source, needs: [within(30, bearer, source)], at: at(bearer), check: save(wis, spellDc),
            do: [apply(mindProbed, whileSpell), tell("Ход мыслей и чувства")], orElse: [end("concentration", { to: source })] },
        { name: "Переключение", how: auto, on: on.ended(bearer), do: [end([mindProbed], { to: bearer })] },
    ] });
const thoughtSearch = each(area(sphere(30), "self", other, { through: true, if: [...readableMind, penetrates(target, { stone: 24, metal: 2, lead: true })] }), apply(mindFound, whileSpell));
const thoughtRead = each(creature(30, other, { if: [...readableMind, any(sees(me, target), mine(mindFound))] }), apply(mindFocus, whileSpell), tell("Поверхностные мысли"));
const mindReading = buff({ id: "detect-thoughts", name: "Обнаружение мыслей", parts: [
        { name: "Искать", how: action, do: [thoughtSearch] }, { name: "Читать мысли", how: action, do: [thoughtRead] },
    ] });
export const detectThoughts = spell({ id: "detect-thoughts", name: "Обнаружение мыслей", level: 2, school: schools.divination, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 245 } }, [{ name: "Обнаружить", how: action, do: [apply(mindReading, focusMinute),
            pickOne({ option: option("detect-thoughts-search", "Искать"), do: [thoughtSearch] }, { option: option("detect-thoughts-read", "Читать"), do: [thoughtRead] })] }]);
const mirrorRedirect = (threshold, ...conditions) => ({
    name: "Удар по двойнику", how: auto, on: on.targeted(anyone, bearer, any(blowIs(blows.melee), blowIs(blows.ranged))),
    needs: [sees(actor, bearer), not(senseReaches(actor, bearer, "blindsight")), not(senseReaches(actor, bearer, "truesight")), ...conditions],
    check: chance(d(1, 20), threshold), do: [stop("attack", { decoyAc: sum(10, mod(dex)), loseStackOnHit: true })],
});
const mirrorCopies = buff({ id: "mirror-image", name: "Двойники", stacks: 3, parts: [
        mirrorRedirect(6, stacksFrom(3)), mirrorRedirect(8, stacksFrom(2), not(stacksFrom(3))), mirrorRedirect(11, not(stacksFrom(2))),
        { name: "Рассеять", how: action, do: [endThis] },
    ] });
export const mirrorImage = spell({ id: "mirror-image", name: "Отражения", level: 2, school: schools.illusion, cast: action, components: ["v", "s"], source: { book: books.phb, page: 252 } }, [{ name: "Создать двойников", how: action, do: [apply(mirrorCopies, minutes(1), { stacks: 3 })] }]);
// ── Усиление и ослабление ──
const wallCrawler = buff({ id: "spider-climb", name: "Паук", mods: [ceiling, gains("climb", "walk")] });
export const spiderClimb = spell({ id: "spider-climb", name: "Паук", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 255 } }, [{ name: "Коснуться", how: action, at: touchWilling, do: [apply(wallCrawler, focusHour)] }]);
const aidedHp = sum(5, above(2, 5));
const aided = buff({ id: "aid", name: "Подмога", mods: [num(stats.maxHp, aidedHp), num(stats.hp, aidedHp)] });
export const aid = spell({ id: "aid", name: "Подмога", level: 2, school: schools.abjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 257 } }, [{ name: "Укрепить", how: action, at: creature(30, anyone, { count: 3 }), do: [apply(aided, hours(8))] }]);
const nightSight = buff({ id: "darkvision", name: "Тёмное зрение", mods: [sense("darkvision", 60)] });
export const darkvisionSpell = spell({ id: "darkvision", name: "Тёмное зрение", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 282 } }, [{ name: "Даровать зрение", how: action, at: touchWilling, do: [apply(nightSight, hours(8))] }]);
const unseenTracks = buff({ id: "pass-without-trace", name: "Бесследное передвижение",
    mods: [aura(30, chosen, [num(stats.check(skills.stealth), 10)])] });
export const passWithoutTrace = spell({ id: "pass-without-trace", name: "Бесследное передвижение", level: 2, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 212 } }, [{ name: "Скрыть следы", how: action, do: [apply(unseenTracks, focusHour)] }]);
export const enlargeOption = option("enlarge-reduce-enlarge", "Увеличение");
export const reduceOption = option("enlarge-reduce-reduce", "Уменьшение");
const sizeChange = choice("enlarge-reduce", "Размер", [enlargeOption, reduceOption]);
const enlarged = buff({ id: "enlarge-reduce-large", name: "Увеличение", mods: [
        num(stats.size, 1), multiply(stats.weight, 8), adv(stats.check(str)), adv(stats.save(str)), num(stats.damage, d(1, 4), blowIs(blows.armed)),
    ] });
const reduced = debuff({ id: "enlarge-reduce-small", name: "Уменьшение", mods: [
        num(stats.size, -1), multiply(stats.weight, 1 / 8), dis(stats.check(str)), dis(stats.save(str)),
        num(stats.damage, times(d(1, 4), -1), blowIs(blows.armed)), noLess(stats.damage, 1, blowIs(blows.armed)),
    ] });
export const enlargeReduce = spell({ id: "enlarge-reduce", name: "Увеличение/уменьшение", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 284 } }, [{ name: "Изменить размер", how: action, choose: [sizeChange],
        at: eitherAt(creature(30, anyone, { sees: true }), object(30, "any", { sees: true, if: [not(worn(target))] })),
        check: save(con, spellDc, { mayAccept: true, fails: [isObject(target)] }),
        do: [when([picked(sizeChange, enlargeOption)], [apply(enlarged, focusMinute)], [apply(reduced, focusMinute)])] }]);
const grounded = debuff({ id: "earthbind", name: "Узы земли", mods: [speedSet(0, "fly"), fallSpeed(60), ignore("fall")] });
export const earthbind = spell({ id: "earthbind", name: "Узы земли", level: 2, school: schools.transmutation, cast: action, components: ["v"], concentration: true, source: { book: books.xge, page: 168 } }, [{ name: "Приземлить", how: action, at: creature(300, anyone, { sees: true }), check: save(str, spellDc), do: [apply(grounded, focusMinute)] }]);
const improvedAbility = choice("enhance-ability", "Характеристика", [con, str, dex, cha, int, wis]);
const enhanced = buff({ id: "enhance-ability", name: "Улучшение характеристики", mods: [
        adv(stats.check(improvedAbility)), multiply(stats.carry, 2, picked(improvedAbility, str)),
        ignore("fall", picked(improvedAbility, dex), able(bearer), fallUpTo(20)),
    ] });
export const enhanceAbility = spell({ id: "enhance-ability", name: "Улучшение характеристики", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 285 } }, [{ name: "Улучшить", how: action, choose: [improvedAbility], at: creature("touch", anyone, { count: extraTarget }),
        do: [apply(enhanced, focusHour), when([picked(improvedAbility, con)], [tempHp(d(2, 6), target, { lasts: whileSpell })])] }]);
const obfuscated = buff({ id: "blur", name: "Размытый образ", mods: [
        dis(stats.incoming, sees(actor, bearer), not(senseReaches(actor, bearer, "blindsight")), not(senseReaches(actor, bearer, "truesight"))),
    ] });
export const blur = spell({ id: "blur", name: "Размытый образ", level: 2, school: schools.illusion, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 272 } }, [{ name: "Размыть", how: action, do: [apply(obfuscated, focusMinute)] }]);
// XGE, с. 162, исправления к Mind Spike: дополнительная кость тоже к8.
const psychicMark = debuff({ id: "mind-spike", name: "Пронзание разума", mods: [
        located(source, samePlane(bearer, source)), ban(["conceal"], source, samePlane(bearer, source)),
        revealed(samePlane(bearer, source), any(same(actor, source), same(victim, source))),
    ] });
export const mindSpike = spell({ id: "mind-spike", name: "Пронзание разума", level: 2, school: schools.divination, cast: action, components: ["s"], concentration: true, source: { book: books.xge, page: 162 } }, [{ name: "Пронзить", how: action, at: creature(60, anyone, { sees: true }), check: save(wis, spellDc, { half: true }),
        do: [damage(sum(d(3, 8), above(2, d(1, 8))), psychic), apply(psychicMark, focusHour)] }]);
const whippedMind = debuff({ id: "tashas-mind-whip", name: "Психическая плеть", mods: [ban(["reaction"]), oneOf("action", "bonus", "move")] });
export const tashasMindWhip = spell({ id: "tashas-mind-whip", name: "Психическая плеть Таши", level: 2, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.tce, page: 114 } }, [{ name: "Хлестнуть", how: action, at: creature(90, anyone, { count: extraTarget, sees: true, apart: 30 }),
        check: save(int, spellDc, { half: true }), do: [damage(d(3, 6), psychic), apply(whippedMind, untilNextEnd(target))] }]);
const distractedListeners = debuff({ id: "enthrall", name: "Заслушался", needs: [hears(bearer, source), canSpeak(source), able(source)],
    mods: [dis(stats.check(skills.perception), not(same(target, source)))] });
export const enthrall = spell({ id: "enthrall", name: "Речь златоуста", level: 2, school: schools.enchantment, cast: action, components: ["v", "s"], source: { book: books.phb, page: 273 } }, [{ name: "Завлечь", how: action, at: around(60, other, { sees: true, spare: "chosen", if: [hears(target, me)] }),
        check: save(wis, spellDc, { passes: [isImmune(target, conditions.charmed)], edges: [better(isSide(target, foe))] }), do: [apply(distractedListeners, minutes(1))] }]);
const feelingsPaused = buff({ id: "calm-emotions-pause", name: "Умиротворение", mods: [pause([conditions.charmed, conditions.frightened])] });
const indifferent = debuff({ id: "calm-emotions-peace", name: "Безразличен", mods: [ban(["attack"], undefined, isSide(victim, chosen))],
    ends: [on.attack(anyone, bearer), on.hurt(bearer, spellIs({})), on.hurt(ally, sees(bearer, victim))] });
export const calmEmotions = spell({ id: "calm-emotions", name: "Умиротворение", level: 2, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 285 } }, [{ name: "Успокоить", how: action, at: area(sphere(20), 60, anyone, { if: [isType(target, types.humanoid)] }),
        check: save(cha, spellDc, { mayAccept: true }), do: [pickOne({ option: option("calm-emotions-still", "Подавить эмоции"), do: [apply(feelingsPaused, focusMinute)] }, { option: option("calm-emotions-neutral", "Прекратить вражду"), do: [apply(indifferent, focusMinute)] })] }]);
// ── Предметы ──
const scaldedHands = debuff({ id: "heat-metal-pain", name: "Ожог", mods: [dis(stats.attack), dis(stats.checks)] });
const hotMetal = debuff({ id: "heat-metal", name: "Раскалённый металл", parts: [
        { name: "Нагреть", how: auto, by: source, on: on.applied(bearer), at: around(0, anyone, { of: bearer, if: [touches(target, bearer)] }),
            do: [damage(sum(d(2, 8), above(2, d(1, 8))), fire)] },
        { name: "Нагреть снова", how: bonus, by: source, needs: [not(castBefore({ same: true }))],
            at: around(0, anyone, { of: bearer, if: [touches(target, bearer)] }), do: [damage(sum(d(2, 8), above(2, d(1, 8))), fire)] },
        { name: "Выронить", how: auto, by: source, on: on.hurt(holder, from("this")), at: at(holder), check: save(con, spellDc),
            do: [itemStep("drop", "this")], anyway: [when([worn(bearer)], [apply(scaldedHands, untilNextStart(source))])] },
    ] });
export const heatMetal = spell({ id: "heat-metal", name: "Раскалённый металл", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 272 } }, [{ name: "Раскалить", how: action, at: object(60, "any", { sees: true, material: "metal", equipment: true }), do: [apply(hotMetal, focusMinute)] }]);
export const shadowSword = ownWeapon("shadow-blade", "Теневой клинок");
const shadowInHand = itemStep("make", shadowSword, { oneHanded: true, lasts: whileSpell,
    also: [weapon([shadowSword], { die: d(sum(2, above(1, 1, 2)), 8), type: psychic, magical: true,
            as: [blows.simple, blows.meleeWeapon], proficient: true, props: [props.light, props.finesse, props.thrown], range: [20, 60] }),
        adv(stats.attack, withThis, lit(victim, "dim", "dark"))],
    parts: [{ name: "Рассеяться", how: auto, on: on.released(anyone, withThis), do: [later(on.turnEnd(anyone), itemStep("destroy", shadowSword))] }],
});
const wieldingShadow = buff({ id: "shadow-blade", name: "Теневой клинок", parts: [
        { name: "Создать заново", how: bonus, needs: [freeHands(1), not(exists(shadowSword))], do: [shadowInHand] },
    ] });
export const shadowBlade = spell({ id: "shadow-blade", name: "Теневой клинок", level: 2, school: schools.illusion, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 167 } }, [{ name: "Создать клинок", how: bonus, needs: [freeHands(1)], do: [apply(wieldingShadow, focusMinute), shadowInHand] }]);
// ── Места и повторные действия ──
const spiritSwing = each(creature("any", anyone, { min: 0, if: [nearZone("this", 5, target)] }), attempt(attack("melee", "spell"), [damage(sum(d(1, 8), above(2, d(1, 8), 2), castMod), force)]));
const floatingWeapon = zone({ id: "spiritual-weapon", name: "Божественное оружие", shape: sphere(0), single: true, parts: [
        { name: "Переместить и ударить", how: bonus, by: source, do: [shift("this", 20), spiritSwing] },
    ] });
export const spiritualWeapon = spell({ id: "spiritual-weapon", name: "Божественное оружие", level: 2, school: schools.evocation, cast: bonus, components: ["v", "s"], source: { book: books.phb, page: 212 } }, [{ name: "Создать оружие", how: bonus, at: point(60), do: [place(floatingWeapon, { lasts: minutes(1) }),
            each(creature(5, anyone, { of: target, min: 0 }), attempt(attack("melee", "spell"), [damage(sum(d(1, 8), above(2, d(1, 8), 2), castMod), force)]))] }]);
const salvoCount = sum(4, above(2, 2));
const arrowStock = pool("cordon-of-arrows", "Боеприпасы", salvoCount, "never");
const arrowField = zone({ id: "cordon-of-arrows", name: "Завеса стрел", shape: reachOf(30), spare: "chosen", parts: [
        { name: "Стрела", how: auto, by: source, on: [on.entered(anyone), on.turnEnd(anyone)], needs: [inside("this"), not(same(victim, source))],
            cost: [spend(arrowStock)], at: at(victim), check: save(dex, spellDc), do: [damage(d(1, 6), piercing)],
            anyway: [itemStep("destroy", "ammo", { count: 1 }), when([poolIs(arrowStock, "empty")], [endThis])] },
    ] });
export const cordonOfArrows = spell({ id: "cordon-of-arrows", name: "Завеса стрел", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 225 } }, [{ name: "Установить", how: action, at: point(5, { if: [ground("ground", target)] }),
        do: [itemStep("take", "ammo", { mundane: true, count: salvoCount, to: me }), gain(arrowStock, "all"), place(arrowField, { lasts: hours(8) })] }]);
const windShield = zone({ id: "warding-wind", name: "Защитный ветер", shape: sphere(10), follows: me, wind: 20, shell: true, mods: [
        has(conditions.deafened), difficult(not(same(bearer, source))),
    ], parts: [
        { name: "Помеха стрелкам", how: auto, on: on.attack(anyone, anyone, blowIs(blows.ranged, blows.weapon), crosses("this")), do: [bendRoll({ mode: "disadvantage" })] },
    ] });
export const wardingWind = spell({ id: "warding-wind", name: "Защитный ветер", level: 2, school: schools.evocation, cast: action, components: ["v"], concentration: true, source: { book: books.xge, page: 150 } }, [{ name: "Поднять ветер", how: action, do: [place(windShield, { lasts: focusTen, around: me }), itemStep("douse")] }]);
const caughtByEarth = debuff({ id: "maximilians-earthen-grasp", name: "Схвачен рукой", single: true,
    with: [conditions.restrained], parts: [breakFree(action, test(str, spellDc))] });
const earthGrip = attempt(save(str, spellDc), [damage(d(2, 6), bludgeoning), apply(caughtByEarth, whileSpell)]);
const releaseHeld = each(creature("any", anyone, { if: [mine(caughtByEarth)] }), end([caughtByEarth]));
const graspingHand = zone({ id: "maximilians-earthen-grasp", name: "Земляная рука", shape: cube(5), parts: [
        { name: "Сдавить", how: action, by: source, at: creature("any", anyone, { if: [mine(caughtByEarth)] }),
            check: save(str, spellDc, { half: true }), do: [damage(d(2, 6), bludgeoning)] },
        { name: "Схватить", how: action, by: source, at: creature("any", anyone, { if: [nearZone("this", 5, target)] }), do: [releaseHeld, earthGrip] },
        { name: "Переместить", how: action, by: source, at: point(30, { free: true, if: [ground("ground", target)] }),
            do: [releaseHeld, shift("this", 30)] },
    ] });
export const maximiliansEarthenGrasp = spell({ id: "maximilians-earthen-grasp", name: "Земляная хватка Максимилиана", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 150 } }, [{ name: "Схватить", how: action, at: point(30, { free: true, if: [ground("ground", target)] }),
        do: [place(graspingHand, { lasts: focusMinute }), each(creature(5, anyone, { of: target }), earthGrip)] }]);
const enteringOrStarting = [on.entered(anyone), on.turnStart(anyone)];
// XGE, с. 152, исправления к Healing Spirit: число исцелений за заклинание.
const spiritHeals = pool("healing-spirit", "Исцеления", atLeast(sum(1, castMod), 2), "never");
const healingCube = zone({ id: "healing-spirit", name: "Исцеляющий дух", shape: cube(5), parts: [
        { name: "Исцелить", how: free, by: source, on: enteringOrStarting,
            needs: [inside("this"), any(same(victim, source), sees(source, victim)), not(isType(victim, types.undead, types.construct))],
            cost: [spend(spiritHeals)], at: at(victim), do: [heal(sum(d(1, 6), above(2, d(1, 6)))), when([poolIs(spiritHeals, "empty")], [endThis])] },
        { name: "Переместить", how: bonus, by: source, do: [shift("this", 30, { sees: true })] },
    ] });
export const healingSpirit = spell({ id: "healing-spirit", name: "Исцеляющий дух", level: 2, school: schools.conjuration, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 152 } }, [{ name: "Призвать", how: bonus, at: point(60, { sees: true }),
        do: [gain(spiritHeals, "all"), place(healingCube, { lasts: focusMinute })] }]);
const fixedShape = debuff({ id: "moonbeam-form", name: "Истинный облик", mods: [ban(["changeForm"])] });
const moonLight = zone({ id: "moonbeam", name: "Лунный луч", shape: cylinder(5, 40), mods: [light(0, 5)], parts: [
        { name: "Сияние", how: auto, on: enteringOrStarting, needs: [inside("this")], at: at(victim),
            check: save(con, spellDc, { half: true, edges: [worse(isKind(target, kinds.shapechanger))] }),
            do: [damage(sum(d(2, 10), above(2, d(1, 10))), radiant), when([isKind(target, kinds.shapechanger)], [end("form"), apply(fixedShape, sooner(whileSpell, asLong(inside("this", bearer))))])] },
        { name: "Переместить", how: action, by: source, needs: [not(castBefore({ same: true }))], do: [shift("this", 60)] },
    ] });
export const moonbeam = spell({ id: "moonbeam", name: "Лунный луч", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 235 } }, [{ name: "Направить луч", how: action, at: point(120), do: [place(moonLight, { lasts: focusMinute })] }]);
const daggerCube = zone({ id: "cloud-of-daggers", name: "Облако кинжалов", shape: cube(5), parts: [
        { name: "Кинжалы", how: auto, on: enteringOrStarting, needs: [inside("this")], at: at(victim), do: [damage(sum(d(4, 4), above(2, d(2, 4))), slashing)] },
    ] });
export const cloudOfDaggers = spell({ id: "cloud-of-daggers", name: "Облако кинжалов", level: 2, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 244 } }, [{ name: "Создать облако", how: action, at: point(60), do: [place(daggerCube, { lasts: focusMinute })] }]);
// ── Преграды и погода ──
const webCaught = debuff({ id: "web-restrained", name: "Опутан паутиной", with: [conditions.restrained], parts: [breakFree(action, test(str, spellDc))] });
const webFire = zone({ id: "web-burning", name: "Горящая паутина", shape: cube(5), parts: [
        { name: "Огонь", how: auto, on: on.turnStart(anyone), needs: [inside("this")], at: at(victim), do: [damage(d(2, 4), fire)] },
    ] });
// Уже опутанному новый спасбросок ничего не меняет: успех пут не снимает (PHB 255), кость не просим.
const strands = (id, shape) => zone({ id, name: "Паутина", shape, mods: [difficult(), obscured("light")], parts: [
        { name: "Запутаться", how: auto, on: [on.turnStart(anyone), on.entered(anyone, undefined, turnOf(victim))], needs: [inside("this"), not(active(webCaught, victim))], at: at(victim),
            check: save(dex, spellDc), do: [apply(webCaught, sooner(whileSpell, asLong(inside("this", bearer))))] },
        { name: "Вспыхнуть", how: auto, on: on.casted(anyone, spellIs({ damage: [fire] }), crosses("this")), do: [clear("this", 5, { crossed: true, burns: true, leaves: webFire, lasts: rounds(1) })] },
    ] });
const webCube = strands("web", cube(20)), webLayer = strands("web-layer", square(20, 5));
export const web = spell({ id: "web", name: "Паутина", level: 2, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 255 } }, [
    { name: "Между опорами", how: action, at: point(60), do: [place(webCube, { lasts: focusHour })] },
    { name: "На поверхности", how: action, at: point(60), do: [place(webLayer, { lasts: focusHour })] },
    { name: "Без опоры", how: action, at: point(60), do: [place(webCube, { lasts: concentration(untilNextStart(me)) })] },
]);
const blackSmoke = zone({ id: "pyrotechnics", name: "Дымовая завеса", shape: sphere(20), corners: true, mods: [obscured("heavy")], ends: [on.wind(20)] });
const pyre = object(60, "any", { burning: true, mundane: true, maxSize: 5 });
export const pyrotechnics = spell({ id: "pyrotechnics", name: "Пиротехника", level: 2, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.xge, page: 158 } }, [
    { name: "Дым", how: action, at: pyre, do: [itemStep("douse"), place(blackSmoke, { lasts: minutes(1) })] },
    { name: "Фейерверк", how: action, at: pyre, do: [itemStep("douse"), each(around(10, anyone, { of: target }), attempt(save(con, spellDc, { against: [conditions.blinded] }), [apply(conditions.blinded, untilNextEnd(me))]))] },
]);
const snuffLights = [itemStep("douse", "any", { open: true }), attempt(chanceUpTo(d(1, 100), 50), [itemStep("douse", "any", { closed: true })])];
/** Дует на одном месте и не идёт за заклинателем. */
export const steadyGust = zone({ id: "gust-of-wind-fixed", name: "Постоянный ветер", shape: line(60, 10), wind: 20, parts: [
        { name: "Сдуть", how: auto, on: on.turnStart(anyone), needs: [inside("this")], at: at(victim), check: save(str, spellDc), do: [move("push", 15, { of: "this" })] },
    ] });
const windLine = zone({ id: "gust-of-wind", name: "Порыв ветра", shape: line(60, 10), follows: me, wind: 20,
    mods: [costly(2, approaching(source))], parts: [
        { name: "Сдуть", how: auto, on: on.turnStart(anyone), needs: [inside("this"), not(same(victim, source))], at: at(victim),
            check: save(str, spellDc), do: [move("push", 15, { of: source })] },
        { name: "Повернуть", how: bonus, by: source, do: [shift("this", 0, { rotate: true }), ...snuffLights] },
    ] });
export const gustOfWind = spell({ id: "gust-of-wind", name: "Порыв ветра", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 262 } }, [{ name: "Поднять ветер", how: action, do: [place(windLine, { lasts: focusMinute, around: me }), ...snuffLights] }]);
const sphereBurn = { at: at(victim), check: save(dex, spellDc, { half: true }), do: [damage(sum(d(2, 6), above(2, d(1, 6))), fire)] };
const rollingFire = zone({ id: "flaming-sphere", name: "Пылающий шар", shape: sphere(2.5), mods: [light(20, 20)], parts: [
        { name: "Ожог", how: auto, on: on.turnEnd(anyone), needs: [nearZone("this", 5)], ...sphereBurn },
        { name: "Таран", how: auto, on: on.contact(anyone), ...sphereBurn, anyway: [stop("move")] },
        { name: "Катить", how: bonus, by: source, do: [shift("this", 30, { stopOnContact: true }), itemStep("ignite")] },
    ] });
export const flamingSphere = spell({ id: "flaming-sphere", name: "Пылающий шар", level: 2, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 269 } }, [{ name: "Создать шар", how: action, at: point(60, { free: true }), do: [place(rollingFire, { lasts: focusMinute }), itemStep("ignite")] }]);
const dustCloud = zone({ id: "dust-devil-cloud", name: "Пыль", shape: sphere(10), mods: [obscured("heavy")] });
const dustTwister = zone({ id: "dust-devil", name: "Пылевой вихрь", shape: cube(5), parts: [
        { name: "Вихрь", how: auto, on: on.turnEnd(anyone), needs: [nearZone("this", 5)], at: at(victim),
            check: save(str, spellDc, { half: true }), do: [damage(sum(d(1, 8), above(2, d(1, 8))), bludgeoning), move("push", 10, { of: "this" })] },
        { name: "Переместить", how: bonus, by: source, do: [shift("this", 30)] },
        { name: "Поднять пыль", how: auto, on: on.shifted(), needs: [any(ground("sand", target), ground("earth", target))],
            do: [place(dustCloud, { lasts: untilNextStart(source) })] },
    ] });
export const dustDevil = spell({ id: "dust-devil", name: "Пылевой вихрь", level: 2, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 162 } }, [{ name: "Поднять вихрь", how: action, at: point(60, { free: true }), do: [place(dustTwister, { lasts: focusMinute })] }]);
const quietSphere = zone({ id: "silence", name: "Тишина", shape: sphere(20), mods: [silence, immuneDamage([thunder], inside("this", bearer, true)), has(conditions.deafened, inside("this", bearer, true)), ban(["verbal"])] });
export const silenceSpell = spell({ id: "silence", name: "Тишина", level: 2, school: schools.illusion, cast: action, components: ["v", "s"], ritual: true, concentration: true, source: { book: books.phb, page: 283 } }, [{ name: "Заглушить", how: action, at: point(120), do: [place(quietSphere, { lasts: focusTen })] }]);
const darkSphere = zone({ id: "darkness", name: "Тьма", shape: sphere(15), follows: target, corners: true,
    mods: [dark(true, not(coveredObject(target)))], parts: [
        { name: "Рассеять свет", how: auto, on: on.overlaps(), needs: [not(coveredObject(target))], do: [end("magicLight", { maxLevel: 2 })] },
    ] });
export const darkness = spell({ id: "darkness", name: "Тьма", level: 2, school: schools.evocation, cast: action, components: ["v", "m"], concentration: true, source: { book: books.phb, page: 284 } }, [{ name: "Погрузить во тьму", how: action, at: eitherAt(point(60), object(0, "any", { if: [heldInHandBy(me)] }), object(60, "any", { if: [not(worn(target)), not(inInventory(target))] })),
        do: [place(darkSphere, { lasts: focusTen, around: target })] }]);
export const thornField = zone({ id: "spike-growth", name: "Шипы", shape: cylinder(20, 5), hidden: test(skills.perception, spellDc),
    mods: [difficult()], parts: [
        { name: "Шипы", how: auto, on: on.moved(anyone, everyFeet(5)), needs: [inside("this"), not(airborne(victim))], at: at(victim), do: [damage(d(2, 4), piercing)] },
    ] });
export const spikeGrowth = spell({ id: "spike-growth", name: "Шипы", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 288 } }, [{ name: "Вырастить шипы", how: action, at: point(150, { if: [ground("ground", target)] }), do: [place(thornField, { lasts: focusTen })] }]);
// Яркость факела — PHB, с. 153.
const undyingLight = buff({ id: "continual-flame", name: "Вечный огонь", mods: [light(20, 20, not(coveredObject(bearer)))] });
export const continualFlame = spell({ id: "continual-flame", name: "Вечный огонь", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], material: { gold: 50, used: true }, source: { book: books.phb, page: 214 } }, [{ name: "Зажечь", how: action, at: object("touch"), do: [apply(undyingLight, forever)] }]);
// ── Замки и перемещение ──
const passwordAccepted = buff({ id: "arcane-lock-open", name: "Пароль принят" });
export const lockedByMagic = buff({ id: "arcane-lock", name: "Волшебный замок", mods: [
        ban(["open"], undefined, not(same(actor, source)), not(isSide(actor, chosen))), num(stats.lockDc, 10), num(stats.breakDc, 10),
        pause(["this"], active(passwordAccepted, bearer)),
    ], parts: [
        { name: "Пароль", how: free, by: helper, helpers: 5, needs: [canSpeak(helper), say("Произнесён пароль")], do: [apply(passwordAccepted, minutes(1), { to: bearer })] },
    ] });
export const arcaneLock = spell({ id: "arcane-lock", name: "Волшебный замок", level: 2, school: schools.abjuration, cast: action, components: ["v", "s", "m"], material: { gold: 25, used: true }, source: { book: books.phb, page: 216 } }, [{ name: "Запереть", how: action, at: object("touch", "lock", { closed: true }), do: [apply(lockedByMagic, forever)] }]);
export const knock = spell({ id: "knock", name: "Открывание", level: 2, school: schools.transmutation, cast: action, components: ["v"], source: { book: books.phb, page: 252 } }, [{ name: "Отпереть", how: action, at: object(60, "lock", { sees: true }), audible: 300,
        do: [when([active(lockedByMagic, target)], [apply(passwordAccepted, minutes(10))], [itemStep("unlock", "any", { count: 1 })])] }]);
const aboveRope = buff({ id: "rope-trick-inside", name: "В карманном измерении", mods: [away("demiplane")], parts: [{ name: "Спуститься", how: free, do: [endThis] }] });
const ropePocket = zone({ id: "rope-trick", name: "Карманное измерение", shape: reachOf(5), parts: [
        { name: "Забраться", how: free, needs: [inside("this", me), roomFor(me, aboveRope, { tiny: 8, small: 8, medium: 8 })], do: [apply(aboveRope, whileSpell)] },
    ] });
export const ropeTrick = spell({ id: "rope-trick", name: "Трюк с верёвкой", level: 2, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 283 } }, [{ name: "Поднять верёвку", how: action, at: object("touch", "rope", { maxSize: 60 }), do: [place(ropePocket, { lasts: hours(1), around: target })] }]);
export const mistyStep = spell({ id: "misty-step", name: "Туманный шаг", level: 2, school: schools.conjuration, cast: bonus, components: ["v"], source: { book: books.phb, page: 284 } }, [{ name: "Перенестись", how: bonus, at: point(30, { sees: true, free: true }), do: [move("teleport", 30, { to: me })] }]);
// ── Урон и лечение ──
const upcastTwo = (count, sides) => sum(d(count, sides), above(2, d(1, sides)));
export const shatter = spell({ id: "shatter", name: "Дребезги", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 223 } }, [{ name: "Расколоть", how: action, at: area(sphere(10), 60, anyone, { objects: true,
            if: [any(not(isObject(target)), both(not(worn(target)), not(magical(target))))] }),
        check: save(con, spellDc, { half: true, edges: [worse(inorganic(target))], fails: [isObject(target)] }), do: [damage(upcastTwo(3, 8), thunder)] }]);
export const lesserRestoration = spell({ id: "lesser-restoration", name: "Малое восстановление", level: 2, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 237 } }, [{ name: "Исцелить", how: action, at: creature("touch", anyone), do: [pickOne({ option: option("lesser-restoration-disease", "Болезнь"), do: [end("disease", { count: 1 })] }, { option: option("lesser-restoration-state", "Состояние"), do: [end([conditions.blinded, conditions.deafened, conditions.paralyzed, conditions.poisoned], { count: 1 })] })] }]);
const acidSplashLater = debuff({ id: "acid-arrow", name: "Кислотная стрела", parts: [
        { name: "Кислота", how: auto, on: on.turnEnd(bearer), at: at(bearer), do: [damage(upcastTwo(2, 4), acid), endThis] },
    ] });
export const acidArrow = spell({ id: "acid-arrow", name: "Мельфова кислотная стрела", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 237 } }, [{ name: "Выпустить стрелу", how: action, at: eitherAt(creature(90, anyone), object(90)), check: attack("ranged", "spell", { half: true }),
        do: [damage(upcastTwo(4, 4), acid), apply(acidSplashLater, untilNextEnd(target))] }]);
export const prayerOfHealing = spell({ id: "prayer-of-healing", name: "Молебен лечения", level: 2, school: schools.evocation, cast: long(minutes(10)), components: ["v"], source: { book: books.phb, page: 240 } }, [{ name: "Исцелить", how: long(minutes(10)), at: creature(30, anyone, { count: 6, sees: true, if: [not(isType(target, types.construct, types.undead))] }),
        do: [heal(sum(upcastTwo(2, 8), castMod))] }]);
export const scorchingRay = spell({ id: "scorching-ray", name: "Палящий луч", level: 2, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 255 } }, [{ name: "Луч", how: action, at: creature(120, anyone, { count: sum(3, above(2, 1)), repeat: true }),
        check: attack("ranged", "spell"), do: [damage(d(2, 6), fire)] }]);
export const aganazzarsScorcher = spell({ id: "aganazzars-scorcher", name: "Пекло Аганаззара", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 158 } }, [{ name: "Пекло", how: action, at: area(line(30, 5), "self", other), check: save(dex, spellDc, { half: true }), do: [damage(upcastTwo(3, 8), fire)] }]);
export const snilloccsSnowballSwarm = spell({ id: "snilloccs-snowball-swarm", name: "Снежный шквал Сниллока", level: 2, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 165 } }, [{ name: "Шквал", how: action, at: area(sphere(5), 90, anyone), check: save(dex, spellDc, { half: true }), do: [damage(upcastTwo(3, 6), cold)] }]);
