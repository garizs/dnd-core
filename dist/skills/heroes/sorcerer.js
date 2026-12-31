// Умения чародея.
import { able, acBase, acid, action, actor, adv, again, any, anyone, apply, armorKinds, around, at, atLeast, attempt, auto, away, ban, bearer, bendDamage, bendRoll, bendSpell, bestiary, blowIs, blows, bonus, books, both, buff, card, carriedBy, causedBy, cha, chanceUpTo, choice, cold, conditions, creature, critical, d, damage, damageIs, days, debuff, dex, dis, each, endThis, fire, flammable, force, forever, free, friends, from, gain, ghost, gmPick, ground, half, has, heal, hours, immuneTo, isObject, itemStep, level, levelFrom, light, lightning, located, lose, me, metamagicUsed, minutes, mod, move, myTurn, necrotic, not, num, of, on, oncePerTurn, option, other, passive, picked, piercing, place, point, poison, pool, poolIs, poolLeft, prof, psychic, radiant, reaction, recordRoll, reliesOn, resist, same, save, saveAgainst, sees, sense, silence, sizes, skill, skills, slot, slotFrom, sorcerer, source, spellIs, spend, sphere, stats, sub, sum, summon, summoned, table, target, telepathy, tempHp, thunder, times, types, understands, unspecifiedCreature, untilLongRest, untilNextEnd, untilNextStart, untilTurnEnd, uses, victim, weakTo, wearing, when, withAdvantage, withDisadvantage, within, worn, zone } from "../kit/index.js";
import { fogCloud, grease, magicMissile } from "../spells/level1.js";
import { reincarnate } from "../spells/level5.js";
import { fireball, fly } from "../spells/level3.js";
import { confusion, polymorph } from "../spells/level4.js";
import { darkness, levitate, mirrorImage } from "../spells/level2.js";
// ── Источник магии ──
// PHB, с. 101, таблица создания ячеек. Новые ячейки исчезают после долгого отдыха.
export const sorceryPoints = pool("sorcery-points", "Единицы чародейства", level(sorcerer), "long");
const createSlot = (circle, price) => ({
    name: "Ячейка " + circle + " круга", how: bonus, cost: [spend(sorceryPoints, price)], do: [gain("newSlot", circle)],
});
export const flexibleCastingCreatingSpellSlots = skill({ id: "flexible-casting-creating-spell-slots", name: "Свободное заклинательство: Создание ячеек заклинаний", from: { cls: sorcerer, level: 2 }, source: { book: books.phb, page: 101 } }, [
    createSlot(1, 2), createSlot(2, 3), createSlot(3, 5), createSlot(4, 6), createSlot(5, 7),
]);
export const flexibleCastingConvertingSpellSlot = skill({ id: "flexible-casting-converting-spell-slot", name: "Свободное заклинательство: Преобразование ячейки заклинаний", from: { cls: sorcerer, level: 2 }, source: { book: books.phb, page: 101 } }, [
    { name: "Вернуть единицы чародейства", how: bonus, needs: [poolIs(sorceryPoints, "notFull")], cost: [slotFrom()], do: [gain(sorceryPoints, slot)] },
]);
export const magicalGuidance = skill({ id: "magical-guidance", name: "Волшебное указание", from: { cls: sorcerer, level: 5, selected: true }, source: { book: books.tce, page: 66 } }, [
    { name: "Перебросить проверку", how: free, on: on.checkFailed(me), cost: [spend(sorceryPoints)], do: [bendRoll({ reroll: "takeNew" })] },
]);
// ── Метамагия ──
const sorcerousLimit = atLeast(mod(cha), 1);
const noOtherMetamagic = not(metamagicUsed);
export const metamagicCarefulSpell = skill({ id: "metamagic-careful-spell", name: "Метамагия: Аккуратное заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 101 } }, [
    { name: "Защитить от заклинания", how: free, metamagic: true, on: on.cast(me, spellIs({ save: true }), noOtherMetamagic), cost: [spend(sorceryPoints)],
        do: [bendSpell({ spare: sorcerousLimit, spareIf: [not(same(target, me))] })] },
]);
export const metamagicDistantSpell = skill({ id: "metamagic-distant-spell", name: "Метамагия: Далёкое заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Удвоить дистанцию", how: free, metamagic: true, on: on.cast(me, spellIs({ minRange: 5 }), noOtherMetamagic),
        cost: [spend(sorceryPoints)], do: [bendSpell({ rangeTimes: 2 })] },
    { name: "Касание на расстоянии", how: free, metamagic: true, on: on.cast(me, spellIs({ range: "touch" }), noOtherMetamagic),
        cost: [spend(sorceryPoints)], do: [bendSpell({ range: 30 })] },
]);
export const metamagicEmpoweredSpell = skill({ id: "metamagic-empowered-spell", name: "Метамагия: Усиленное заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Перебросить урон", how: free, metamagic: true, on: on.damage(me, anyone, spellIs({})), cost: [spend(sorceryPoints), uses(1, "never", "cast")],
        do: [bendDamage({ reroll: "takeNew", dice: sorcerousLimit })] },
]);
export const metamagicExtendedSpell = skill({ id: "metamagic-extended-spell", name: "Метамагия: Продлённое заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Продлить", how: free, metamagic: true, on: on.cast(me, spellIs({ minMinutes: 1 }), noOtherMetamagic),
        cost: [spend(sorceryPoints)], do: [bendSpell({ lasts: "double", limit: hours(24) })] },
]);
export const metamagicHeightenedSpell = skill({ id: "metamagic-heightened-spell", name: "Метамагия: Непреодолимое заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Помеха на первый спасбросок", how: free, metamagic: true, on: on.cast(me, spellIs({ save: true }), noOtherMetamagic),
        cost: [spend(sorceryPoints, 3)], do: [bendSpell({ firstSave: "disadvantage", affects: 1 })] },
]);
export const metamagicQuickenedSpell = skill({ id: "metamagic-quickened-spell", name: "Метамагия: Ускоренное заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Ускорить", how: free, metamagic: true, on: on.cast(me, spellIs({ time: "action" }), noOtherMetamagic),
        cost: [spend(sorceryPoints, 2)], do: [bendSpell({ time: "bonus" })] },
]);
export const metamagicSubtleSpell = skill({ id: "metamagic-subtle-spell", name: "Метамагия: Неуловимое заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Без жестов и слов", how: free, metamagic: true, on: on.cast(me, noOtherMetamagic),
        cost: [spend(sorceryPoints)], do: [bendSpell({ silent: true, still: true })] },
]);
export const metamagicTwinnedSpell = skill({ id: "metamagic-twinned-spell", name: "Метамагия: Удвоенное заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.phb, page: 102 } }, [
    { name: "Вторая цель", how: free, metamagic: true, on: on.cast(me, spellIs({ single: true, maxTargets: 1 }), not(spellIs({ range: "self" })), noOtherMetamagic),
        cost: [spend(sorceryPoints, atLeast(of("slotLevel"), 1))], do: [bendSpell({ targets: 1 })] },
]);
export const metamagicSeekingSpell = skill({ id: "metamagic-seeking-spell", name: "Ищущее заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.tce, page: 66 } }, [
    { name: "Перебросить атаку", how: free, metamagic: true, on: on.miss(me, anyone, blowIs(blows.spell)),
        cost: [spend(sorceryPoints, 2), uses(1, "never", "cast")], do: [bendRoll({ reroll: "takeNew" })] },
]);
const mutableElements = [thunder, acid, fire, cold, lightning, poison];
const transmute = (element) => {
    const replacement = choice("metamagic-transmuted-" + element.id, "Новая стихия", mutableElements.filter(type => type !== element));
    return { name: "Заменить " + element.name, how: free, metamagic: true, on: on.cast(me, spellIs({ damage: [element] }), noOtherMetamagic),
        cost: [spend(sorceryPoints)], choose: [replacement], do: [bendSpell({ retypeFrom: element, retype: replacement })] };
};
export const metamagicTransmutedSpell = skill({ id: "metamagic-transmuted-spell", name: "Преобразованное заклинание", from: { cls: sorcerer, level: 3, selected: true }, source: { book: books.tce, page: 66 } }, mutableElements.map(transmute));
// ── Драконий предок ──
export const draconicResilience = skill({ id: "draconic-resilience", name: "Драконья устойчивость", from: { sub: sub.draconic, level: 1 }, source: { book: books.phb, page: 102 } }, [
    passive("Драконья устойчивость", [num(stats.maxHp, level(sorcerer)), acBase(sum(13, mod(dex)), not(wearing(armorKinds.any)))]),
]);
// Вид урона предка чародея может отличаться от вида урона расового дыхания.
const lineageElements = [acid, cold, fire, lightning, poison];
const lineageElement = choice("elemental-affinity", "Стихия предка", lineageElements, { kept: "level" });
const lineageSpell = any(...lineageElements.map(element => both(picked(lineageElement, element), spellIs({ damage: [element] }))));
const lineageResistance = buff({ id: "elemental-affinity", name: "Родство со стихией", mods: [resist(lineageElement)] });
export const elementalAffinity = skill({ id: "elemental-affinity", name: "Родство со стихией", from: { sub: sub.draconic, level: 6 }, source: { book: books.phb, page: 102 } }, [
    { name: "Усилить урон", how: free, on: on.damage(me, anyone, lineageSpell), cost: [uses(1, "never", "cast")], do: [bendDamage({ add: mod(cha) })] },
    { name: "Сопротивление стихии", how: free, on: on.cast(me, lineageSpell), cost: [spend(sorceryPoints)], at: at(me), do: [apply(lineageResistance, hours(1))] },
], { choose: [lineageElement] });
// ── Дикая магия. PHB, с. 103–104 ──
const surgeMinute = minutes(1);
const surgeSpell = { free: true, noConcentration: true, noMetamagic: true, noComponents: true };
const surgeOnMe = { ...surgeSpell, at: at(me) };
const surgeSight = buff({ id: "wild-magic-sight", name: "Видение невидимого", mods: [sense("seeInvisible", Infinity)] });
const surgeRegen = buff({ id: "wild-magic-regen", name: "Восстановление", parts: [
        { name: "Восстановить хиты", how: auto, on: on.turnStart(bearer), do: [heal(5)] },
    ] });
const featherBeard = buff({ id: "wild-magic-beard", name: "Борода из перьев", parts: [
        { name: "Чихнуть", how: free, do: [endThis] },
    ] });
const surgeSaves = buff({ id: "wild-magic-saves", name: "Помеха на спасброски", parts: [
        { name: "Следующее заклинание", how: auto, on: on.cast(bearer, spellIs({ save: true })), do: [bendSpell({ saves: "disadvantage" }), endThis] },
    ] });
const surgeBlue = debuff({ id: "wild-magic-skin", name: "Синяя кожа", nature: "curse" });
const thirdEye = buff({ id: "wild-magic-eye", name: "Третий глаз", mods: [adv(stats.check(skills.perception), reliesOn("sight"))] });
const surgeQuick = buff({ id: "wild-magic-quick", name: "Быстрые заклинания", parts: [
        { name: "Ускорить", how: free, on: on.cast(bearer, spellIs({ time: "action" })), do: [bendSpell({ time: "bonus" })] },
    ] });
const surgeAstral = buff({ id: "wild-magic-astral", name: "Астральный план", mods: [away("astral")], parts: [
        { name: "Вернуться", how: auto, on: on.ended(bearer), do: [move("back", "any")] },
    ] });
const surgeMaximum = buff({ id: "wild-magic-maximum", name: "Наибольший урон", parts: [
        { name: "Следующее заклинание", how: auto, on: on.cast(bearer, spellIs({ damage: "any" })), do: [bendSpell({ max: true }), endThis] },
    ] });
const flowerPot = debuff({ id: "wild-magic-pot", name: "Цветочный горшок", with: [conditions.incapacitated], mods: [weakTo("all")], ends: [on.dropped(bearer)] });
const surgeSteps = buff({ id: "wild-magic-steps", name: "Телепортация", parts: [
        { name: "Перенестись", how: bonus, at: point(20, { free: true }), do: [move("teleport", 20, { to: bearer })] },
    ] });
const surgeBubbles = debuff({ id: "wild-magic-bubbles", name: "Пузыри вместо слов", mods: [ban(["speak", "verbal"])] });
const surgeShield = buff({ id: "wild-magic-shield", name: "Парящий щит", mods: [num(stats.ac, 2), immuneTo("spell", from(magicMissile))] });
const surgeSober = buff({ id: "wild-magic-sober", name: "Иммунитет к опьянению" });
const surgeBald = debuff({ id: "wild-magic-bald", name: "Облысение" });
const burningTouch = buff({ id: "wild-magic-touch", name: "Огненное касание", parts: [
        { name: "Поджечь", how: auto, on: on.touched(bearer, anyone, isObject(victim), flammable(victim), not(worn(victim)), not(carriedBy(victim))), at: at(victim), do: [itemStep("ignite")] },
    ] });
const surgeShout = debuff({ id: "wild-magic-shout", name: "Речь только криком" });
const invisibilityEnds = [on.struck(bearer, anyone), on.cast(bearer)];
const surgeHidden = buff({ id: "wild-magic-hidden", name: "Невидимость", with: [conditions.invisible], ends: invisibilityEnds });
const surgeResistance = buff({ id: "wild-magic-resist", name: "Сопротивление урону", mods: [resist("all")] });
const surgeGlare = buff({ id: "wild-magic-light", name: "Ослепительное сияние", mods: [light(30, 0)], parts: [
        { name: "Ослепить", how: auto, on: on.turnEnd(other, within(5, actor, bearer)), at: at(actor), do: [apply(conditions.blinded, untilNextEnd(actor))] },
    ] });
const surgeButterflies = zone({ id: "wild-magic-butterflies", name: "Бабочки и лепестки", shape: sphere(10), follows: me });
const unseenAndSilent = buff({ id: "wild-magic-unheard", name: "Невидим и неслышим", with: [conditions.invisible], mods: [silence], ends: invisibilityEnds });
const surgeRebirth = buff({ id: "wild-magic-rebirth", name: "Возрождение", parts: [
        { name: "Реинкарнация", how: auto, on: on.died(bearer), do: [again(reincarnate, surgeOnMe), endThis] },
    ] });
const surgeLarge = buff({ id: "wild-magic-large", name: "Увеличение", mods: [num(stats.size, 1)] });
const surgeVulnerable = debuff({ id: "wild-magic-vulnerable", name: "Уязвимость к колющему урону", mods: [weakTo([piercing])] });
const surgeMusic = buff({ id: "wild-magic-music", name: "Неземная музыка" });
const surgeRows = [
    { to: 4, name: "Видение невидимого", do: [apply(surgeSight, surgeMinute)] },
    { to: 6, name: "Модрон", do: [summon(unspecifiedCreature("modron", "Модрон"), { range: 5, turn: "own", under: "gm", lasts: surgeMinute })] },
    { to: 8, name: "Огненный шар", do: [again(fireball, { ...surgeOnMe, level: 3 })] },
    { to: 10, name: "Волшебная стрела", do: [again(magicMissile, { ...surgeSpell, level: 5 })] },
    { to: 12, name: "Рост", do: [recordRoll("height", d(1, 10), { oddNegative: true })] },
    { to: 14, name: "Смятение", do: [again(confusion, surgeOnMe)] },
    { to: 16, name: "Восстановление", do: [apply(surgeRegen, surgeMinute)] },
    { to: 18, name: "Борода из перьев", do: [apply(featherBeard, forever)] },
    { to: 20, name: "Скольжение", do: [again(grease, surgeOnMe)] },
    { to: 22, name: "Помеха на спасброски", do: [apply(surgeSaves, surgeMinute)] },
    { to: 24, name: "Синяя кожа", do: [apply(surgeBlue, forever)] },
    { to: 26, name: "Третий глаз", do: [apply(thirdEye, surgeMinute)] },
    { to: 28, name: "Быстрые заклинания", do: [apply(surgeQuick, surgeMinute)] },
    { to: 30, name: "Телепортация", at: point(60, { sees: true, free: true }), do: [move("teleport", 60, { to: me })] },
    { to: 32, name: "Астральный план", do: [apply(surgeAstral, untilNextEnd(me))] },
    { to: 34, name: "Наибольший урон", do: [apply(surgeMaximum, surgeMinute)] },
    { to: 36, name: "Возраст", do: [recordRoll("age", d(1, 10), { oddNegative: true })] },
    { to: 38, name: "Испуганные флампы", do: [summon(unspecifiedCreature("flumph", "Фламп"), { count: d(1, 6), range: 60,
                turn: "own", under: "gm", lasts: surgeMinute, also: [has(conditions.frightened)] })] },
    { to: 40, name: "Лечение", do: [heal(d(2, 10))] },
    { to: 42, name: "Цветочный горшок", do: [apply(flowerPot, untilNextStart(me))] },
    { to: 44, name: "Телепортация бонусным действием", do: [apply(surgeSteps, surgeMinute)] },
    { to: 46, name: "Левитация", do: [again(levitate, surgeOnMe)] },
    { to: 48, name: "Единорог", do: [summon(bestiary.unicorn, { range: 5, turn: "own", under: "gm", lasts: surgeMinute })] },
    { to: 50, name: "Пузыри вместо слов", do: [apply(surgeBubbles, surgeMinute)] },
    { to: 52, name: "Парящий щит", do: [apply(surgeShield, surgeMinute)] },
    { to: 54, name: "Иммунитет к опьянению", do: [apply(surgeSober, days(d(5, 6)))] },
    { to: 56, name: "Облысение", do: [apply(surgeBald, hours(24))] },
    { to: 58, name: "Огненное касание", do: [apply(burningTouch, surgeMinute)] },
    { to: 60, name: "Возврат младшей ячейки", do: [gain("lowestSlot")] },
    { to: 62, name: "Речь криком", do: [apply(surgeShout, surgeMinute)] },
    { to: 64, name: "Туманное облако", do: [again(fogCloud, surgeOnMe)] },
    { to: 66, name: "Электричество", at: creature(30, anyone, { count: 3 }), do: [damage(d(4, 10), lightning)] },
    { to: 68, name: "Испуг", at: creature("any", other, { nearest: true }), do: [apply(conditions.frightened, untilNextEnd(me), { to: me, source: target })] },
    { to: 70, name: "Невидимость", at: around(30, anyone), do: [apply(surgeHidden, surgeMinute)] },
    { to: 72, name: "Сопротивление", do: [apply(surgeResistance, surgeMinute)] },
    { to: 74, name: "Отравление", at: creature(60, anyone, { random: true }), do: [apply(conditions.poisoned, hours(d(1, 4)))] },
    { to: 76, name: "Ослепительное сияние", do: [apply(surgeGlare, surgeMinute)] },
    { to: 78, name: "Овца", do: [again(polymorph, { ...surgeOnMe, form: unspecifiedCreature("sheep", "Овца") })] },
    { to: 80, name: "Бабочки и лепестки", do: [place(surgeButterflies, { lasts: surgeMinute, around: me })] },
    { to: 82, name: "Дополнительное действие", do: [gain("action")] },
    { to: 84, name: "Вытягивание жизни", do: [each(around(30, anyone), damage(d(1, 10), necrotic)), heal(of("totalDealt"), { to: me })] },
    { to: 86, name: "Отражения", do: [again(mirrorImage, surgeOnMe)] },
    { to: 88, name: "Полёт", do: [again(fly, { ...surgeSpell, at: creature(60, anyone, { random: true }) })] },
    { to: 90, name: "Невидим и неслышим", do: [apply(unseenAndSilent, surgeMinute)] },
    { to: 92, name: "Реинкарнация", do: [apply(surgeRebirth, surgeMinute)] },
    { to: 94, name: "Увеличение", do: [apply(surgeLarge, surgeMinute)] },
    { to: 96, name: "Уязвимость к колющему урону", at: around(30, anyone), do: [apply(surgeVulnerable, surgeMinute)] },
    { to: 98, name: "Неземная музыка", do: [apply(surgeMusic, surgeMinute)] },
    { to: 100, name: "Возврат единиц чародейства", do: [gain(sorceryPoints, "all")] },
];
const surgeCount = pool("wild-magic-surge", "Волна дикой магии", 1, "turn");
const maySurge = poolIs(surgeCount, "left");
const recordedSurges = surgeRows.map(row => ({ ...row, do: [lose(surgeCount, 1, me), ...row.do] }));
const repeatingSurge = buff({ id: "wild-magic-repeat", name: "Повторная волна", parts: [
        { name: "Волна", how: auto, on: on.turnStart(bearer), needs: [maySurge], do: [table(d(1, 100), [{ to: 2, name: "Без эффекта", do: [] }, ...recordedSurges])] },
    ] });
export const wildSurge = table(d(1, 100), [{ to: 2, name: "Повторная волна", do: [apply(repeatingSurge, surgeMinute)] }, ...surgeRows]);
const afterSorcererSpell = on.casted(me, spellIs({ cls: sorcerer, minLevel: 1 }));
const noSurge = { option: option("wild-magic-pass", "Пропустить"), do: [] };
export const wildMagicWildMagicSurge = skill({ id: "wild-magic-wild-magic-surge", name: "Волна дикой магии", from: { sub: sub.wildMagic, level: 1 }, source: { book: books.phb, page: 103 } }, [
    { name: "Проверить волну", how: auto, on: afterSorcererSpell, needs: [maySurge], cost: [uses(1, "never", "cast")], do: [gmPick({ option: option("wild-magic-check", "Бросить к20"), do: [attempt(chanceUpTo(d(1, 20), 1), [when([maySurge], [lose(surgeCount, 1), wildSurge])])] }, noSurge)] },
]);
const chaosTide = pool("wild-magic-tides-of-chaos", "Поток хаоса", 1, "long");
export const wildMagicTidesOfChaos = skill({ id: "wild-magic-tides-of-chaos", name: "Поток хаоса", from: { sub: sub.wildMagic, level: 1 }, source: { book: books.phb, page: 103 } }, [
    { name: "Преимущество", how: free, on: [on.attack(me, anyone), on.check(me), on.save(me)], cost: [spend(chaosTide)], do: [bendRoll({ mode: "advantage" })] },
    { name: "Вернуть поток", how: auto, on: afterSorcererSpell, needs: [maySurge, poolIs(chaosTide, "empty")], cost: [uses(1, "never", "cast")], do: [gmPick({ option: option("wild-magic-surge", "Волна дикой магии"), do: [when([maySurge], [lose(surgeCount, 1), wildSurge, gain(chaosTide)])] }, noSurge)] },
]);
export const wildMagicBendLuck = skill({ id: "wild-magic-bend-luck", name: "Подчинение удачи", from: { sub: sub.wildMagic, level: 6 }, source: { book: books.phb, page: 103 } }, [
    { name: "Изменить удачу", how: reaction, on: [on.attackRolled(anyone, anyone), on.checkRolled(anyone), on.saveRolled(anyone)],
        needs: [sees(me, actor)], cost: [spend(sorceryPoints, 2)], do: [bendRoll({ plusOrMinus: d(1, 4) })] },
]);
// ── Аберрантный разум ──
const psychicLink = buff({ id: "aberrant-mind-telepathic-speech", name: "Телепатическая речь", single: true, needs: [able(source)], ends: [on.died(source)],
    mods: [telepathy(source, times(5280, sorcerousLimit), understands(bearer), understands(source))] });
export const aberrantMindTelepathicSpeech = card({ id: "aberrant-mind-telepathic-speech", name: "Телепатическая речь", from: { sub: sub.aberrantMind, level: 1 }, source: { book: books.tce, page: 67 } }, { parts: [
        { name: "Связаться", how: bonus, at: creature(30, other, { sees: true }), do: [apply(psychicLink, minutes(level(sorcerer)))] },
    ] });
export const aberrantMindPsionicSorcery = skill({ id: "aberrant-mind-psionic-sorcery", name: "Псионическое чародейство", from: { sub: sub.aberrantMind, level: 6 }, source: { book: books.tce, page: 68 } }, [
    { name: "Без ячейки", how: free, on: on.cast(me, spellIs({ minLevel: 1, own: true, cls: sorcerer })),
        cost: [spend(sorceryPoints, of("slotLevel"))], do: [bendSpell({ free: true, silent: true, still: true, noReusableMaterials: true })] },
]);
export const aberrantMindPsychicDefenses = skill({ id: "aberrant-mind-psychic-defenses", name: "Психическая защита", from: { sub: sub.aberrantMind, level: 6 }, source: { book: books.tce, page: 68 } }, [
    passive("Психическая защита", [resist([psychic]), adv(stats.saves, saveAgainst(conditions.charmed, conditions.frightened))]),
]);
// ── Заводная душа ──
export const clockworkSoulRestoreBalance = skill({ id: "clockwork-soul-restore-balance", name: "Восстановление баланса", from: { sub: sub.clockworkSoul, level: 1 }, source: { book: books.tce, page: 69 } }, [
    { name: "Уравновесить бросок", how: reaction, on: [on.attack(anyone, anyone), on.check(anyone), on.save(anyone)],
        needs: [any(withAdvantage, withDisadvantage), within(60, actor), sees(me, actor)], cost: [uses(prof, "long")], do: [bendRoll({ mode: "cancelBoth" })] },
]);
const bastionDice = pool("clockwork-soul-bastion-of-law", "Кости бастиона", of("power"), "effect", d(1, 8));
const clockworkWard = buff({ id: "clockwork-soul-bastion-of-law", name: "Бастион закона", single: true, parts: [
        { name: "Уменьшить урон", how: free, on: on.damage(anyone, bearer), cost: [spend(bastionDice, 1, poolLeft(bastionDice))],
            do: [bendDamage({ less: d(of("spent"), 8) }), when([poolIs(bastionDice, "empty")], [endThis])] },
    ] });
export const clockworkSoulBastionOfLaw = skill({ id: "clockwork-soul-bastion-of-law", name: "Бастион закона", from: { sub: sub.clockworkSoul, level: 6 }, source: { book: books.tce, page: 69 } }, [
    { name: "Создать бастион", how: action, at: creature(30, anyone, { if: [any(same(target, me), sees(me, target))] }),
        cost: [spend(sorceryPoints, 1, 5)], do: [apply(clockworkWard, untilLongRest, { power: of("spent") })] },
]);
// ── Божественная душа ──
export const divineSoulFavoredByTheGods = skill({ id: "divine-soul-favored-by-the-gods", name: "Любимчик богов", from: { sub: sub.divineSoul, level: 1 }, source: { book: books.xge, page: 58 } }, [
    { name: "Прибавить 2к4", how: free, on: [on.saveFailed(me), on.miss(me, anyone)], cost: [uses(1, "short")], do: [bendRoll({ add: d(2, 4) })] },
]);
export const divineSoulEmpoweredHealing = skill({ id: "divine-soul-empowered-healing", name: "Усиленное лечение", from: { sub: sub.divineSoul, level: 6 }, source: { book: books.xge, page: 58 } }, [
    { name: "Перебросить лечение", how: free, on: on.healing(friends, anyone, spellIs({ heals: true })), needs: [able(me), within(5, actor)],
        cost: [oncePerTurn, spend(sorceryPoints)], do: [bendDamage({ reroll: "takeNew" })] },
]);
// ── Теневая магия ──
export const shadowMagicEyesOfTheDark = skill({ id: "shadow-magic-eyes-of-the-dark", name: "Глаза тьмы", from: { sub: sub.shadowMagic, level: 1 }, source: { book: books.xge, page: 58 } }, [
    passive("Тёмное зрение", [sense("darkvision", 120)]),
    { name: "Тьма за единицы чародейства", how: action, needs: [levelFrom(3, sorcerer)], cost: [spend(sorceryPoints, 2)],
        do: [again(darkness, { free: true, cls: sorcerer, also: [sense("throughMagicDark", Infinity, from("this"))] })] },
]);
const shadowSurvival = pool("shadow-magic-strength-of-the-grave", "Сила могилы", 1, "long");
export const shadowMagicStrengthOfTheGrave = skill({ id: "shadow-magic-strength-of-the-grave", name: "Сила могилы", from: { sub: sub.shadowMagic, level: 1 }, source: { book: books.xge, page: 59 } }, [
    { name: "Устоять", how: free, on: on.dropped(me, undefined, not(damageIs(radiant)), not(critical)), needs: [poolIs(shadowSurvival, "left")],
        at: at(me), check: save(cha, sum(5, of("dealt"))), orElse: [lose(shadowSurvival, 1), bendDamage({ leaveHp: 1 })] },
]);
const houndScent = debuff({ id: "shadow-magic-hound-scent", name: "На следу", mods: [located(summoned), ban(["conceal"], summoned)] });
const shadowQuarry = debuff({ id: "shadow-magic-hound-of-ill-omen", name: "Добыча гончей", ends: [on.dropped(summoned), on.dropped(bearer)],
    mods: [dis(stats.saves, within(5, bearer, summoned), spellIs({}), causedBy(source))], parts: [
        { name: "Взять след", how: auto, on: on.turnStart(summoned), at: at(bearer), do: [apply(houndScent, untilTurnEnd(summoned))] },
        { name: "Внутри предмета", how: auto, on: on.turnEnd(summoned, ground("object", summoned)), at: at(summoned), do: [damage(5, force)] },
    ] });
export const shadowMagicHoundOfIllOmen = skill({ id: "shadow-magic-hound-of-ill-omen", name: "Гончая дурного знамения", from: { sub: sub.shadowMagic, level: 6 }, source: { book: books.xge, page: 59 } }, [
    { name: "Призвать гончую", how: bonus, cost: [spend(sorceryPoints, 3)], at: creature(120, other, { sees: true }), do: [
            summon(bestiary.direWolf, { size: sizes.medium, asType: types.monstrosity, turn: "own", under: "itself", quarry: target, near: target,
                range: 30, also: [ghost], lasts: minutes(5), ends: [on.dropped(summoned), on.dropped(target)] }),
            tempHp(half(level(sorcerer)), summoned), apply(shadowQuarry, minutes(5)),
        ] },
]);
// ── Штормовое колдовство ──
const leveledSpell = spellIs({ minLevel: 1 });
export const stormSorceryTempestuousMagic = skill({ id: "storm-sorcery-tempestuous-magic", name: "Бурная магия", from: { sub: sub.stormSorcery, level: 1 }, source: { book: books.xge, page: 60 } }, [
    { name: "Взлететь", how: bonus, on: [on.cast(me, leveledSpell), on.casted(me, leveledSpell)], needs: [myTurn], do: [move("walk", 10, { way: "fly", quiet: true, to: me })] },
]);
const tempestTypes = [lightning, thunder];
const tempestType = choice("storm-sorcery-heart-of-the-storm", "Вид урона", tempestTypes);
export const stormSorceryHeartOfTheStorm = skill({ id: "storm-sorcery-heart-of-the-storm", name: "Сердце шторма", from: { sub: sub.stormSorcery, level: 6 }, source: { book: books.xge, page: 60 } }, [
    passive("Сопротивление", [resist(tempestTypes)]),
    { name: "Всплеск", how: free, on: on.cast(me, spellIs({ minLevel: 1, damage: tempestTypes })), choose: [tempestType],
        at: around(10, other, { spare: "chosen" }), do: [damage(half(level(sorcerer)), tempestType)] },
]);
const stormShelter = zone({ id: "storm-sorcery-storm-guide-rain", name: "Без дождя", follows: me, shape: sphere(20), parts: [
        { name: "Вернуть дождь", how: bonus, by: source, do: [endThis] },
    ] });
const stormWind = zone({ id: "storm-sorcery-storm-guide-wind", name: "Направление ветра", current: "chosen", shape: sphere(100), follows: me, single: true });
export const stormSorceryStormGuide = card({ id: "storm-sorcery-storm-guide", name: "Управление штормом", from: { sub: sub.stormSorcery, level: 6 }, source: { book: books.xge, page: 60 } }, { parts: [
        { name: "Остановить дождь", how: action, needs: [ground("rain")], do: [place(stormShelter, { around: me, lasts: forever })] },
        { name: "Повернуть ветер", how: bonus, needs: [ground("wind")], cost: [uses(1, "round")], do: [place(stormWind, { around: me, lasts: untilNextEnd(me) })] },
    ] });
