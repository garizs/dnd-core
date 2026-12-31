// Умения монаха.
import { able, acBase, acid, action, active, actor, acts, adv, again, any, anyone, apply, area, armHas, armorKinds, around, asLong, at, atLeast, attack, attacks, attempt, auto, ban, bearer, bendDamage, bendRoll, bendSpell, blowIs, blows, bludgeoning, bonus, books, both, buff, byLevel, canSpeak, card, checkOf, choice, cold, con, conditions, creature, cylinder, d, damage, damageIs, dc, dealtUpTo, debuff, dex, each, end, endThis, evade, fire, force, forever, free, freeHands, from, gains, ground, half, hasBonus, heal, hears, heldBy, holding, holdingOnly, holdsAs, ignore, immuneDamage, immuneTo, itemStep, jump, level, levelFrom, lightning, lit, me, minus, minutes, mod, monk, move, myTurn, named, necrotic, not, num, object, of, on, oncePerTurn, oneAttack, oneAttackOf, option, other, passive, pickOne, place, point, poison, pool, prof, proficientWith, props, radiant, reaction, same, save, saveOf, say, sees, sense, skill, skills, speed, spend, spentThisTurn, sphere, square, stats, stop, str, sub, sum, target, tell, thunder, times, touches, tune, untilLongRest, untilNextEnd, untilNextStart, untilTurnEnd, uses, victim, wall, waterWalk, weapon, weapons, wearing, when, wis, withDisadvantage, withThis, zone } from "../kit/index.js";
import { burningHands, sanctuary, thunderwave } from "../spells/level1.js";
import { darkness, darkvisionSpell, gustOfWind, holdPerson, passWithoutTrace, shatter, silenceSpell } from "../spells/level2.js";
import { fireball, fly, gaseousForm } from "../spells/level3.js";
// ── Монах ──
export const ki = pool("ki", "Ци", level(monk), "short");
export const kiDc = named("ki-dc", "Сложность ци", dc(wis));
/** Кость боевых искусств. */
export const martialDie = named("martial-arts-die", "Кость боевых искусств", byLevel(monk, { 1: d(1, 4), 5: d(1, 6), 11: d(1, 8) }));
const monkBare = both(not(wearing(armorKinds.any)), not(holding(armorKinds.shield)));
const monkReady = both(monkBare, holdingOnly(blows.monk));
const monkBlow = any(blowIs(blows.unarmed), blowIs(blows.monk));
export const monkUnarmoredDefense = skill({ id: "monk-unarmored-defense", name: "Защита без доспехов", from: { cls: monk, level: 1 }, source: { book: books.phb, page: 77 } }, [passive("КД", [acBase(sum(10, mod(dex), mod(wis)))], monkBare)]);
// Оружие монаха — короткий меч и простое рукопашное без «двуручное» и «тяжёлое»: это знает сам признак blows.monk.
const martialArtsOpen = buff({ id: "martial-arts", name: "Открыт безоружный удар", parts: [
        { name: "Безоружный удар", how: bonus, needs: [monkReady], do: [again(acts.unarmedStrike), endThis] },
    ] });
export const martialArts = skill({ id: "martial-arts", name: "Боевые искусства", from: { cls: monk, level: 1 }, source: { book: books.phb, page: 78 } }, [
    // Ловкость и кость — «можно вместо обычных»: у удара остаётся то, что лучше.
    passive("Ловкость вместо Силы", [weapon([blows.unarmed, blows.monk], { ability: dex, optionalAbility: true })], monkReady),
    passive("Кость боевых искусств", [weapon([blows.unarmed, blows.monk], { die: martialDie })], monkReady),
    { name: "Открыть безоружный удар", how: auto, on: on.attack(me, anyone, from(acts.attack), monkBlow), needs: [myTurn, monkReady], do: [apply(martialArtsOpen, untilTurnEnd(me), { to: me })] },
]);
export const flurryOfBlows = skill({ id: "flurry-of-blows", name: "Шквал ударов", from: { cls: monk, level: 2 }, source: { book: books.phb, page: 78 } }, [
    { name: "Два безоружных удара", how: bonus, on: on.used(me, acts.attack), needs: [myTurn], cost: [spend(ki)], do: [again(acts.unarmedStrike), again(acts.unarmedStrike, { optional: true })] },
]);
export const patientDefense = skill({ id: "patient-defense", name: "Терпеливая оборона", from: { cls: monk, level: 2 }, source: { book: books.phb, page: 78 } }, [{ name: "Уклонение", how: bonus, cost: [spend(ki)], do: [again(acts.dodge)] }]);
const windStepping = buff({ id: "step-of-the-wind", name: "Поступь ветра", mods: [jump("times", 2)] });
export const stepOfTheWind = skill({ id: "step-of-the-wind", name: "Поступь ветра", from: { cls: monk, level: 2 }, source: { book: books.phb, page: 78 } }, [
    { name: "Отход или Рывок", how: bonus, cost: [spend(ki)], do: [again([acts.disengage, acts.dash]), apply(windStepping, untilTurnEnd(me), { to: me })] },
]);
export const unarmoredMovement1 = skill({ id: "unarmored-movement-1", name: "Движение без доспехов", from: { cls: monk, level: 2 }, source: { book: books.phb, page: 78 } }, [passive("Скорость", [speed(byLevel(monk, { 2: 10, 6: 15, 10: 20 }))], monkBare)]);
export const unarmoredMovement2 = skill({ id: "unarmored-movement-2", name: "Движение без доспехов", from: { cls: monk, level: 9 }, source: { book: books.phb, page: 78 } }, [
    // Только в свой ход: кто закончил его на стене или посреди озера, падает.
    passive("По стенам и воде", [gains("climb", "walk"), waterWalk], monkBare, myTurn),
]);
const missileCaught = buff({ id: "deflect-missiles", name: "Снаряд пойман", parts: [
        // Бросает то, что поймал: стрелу, дротик, кинжал. Момент — сразу, пока идёт та же реакция.
        { name: "Бросить обратно", how: free, on: on.applied(bearer), cost: [spend(ki)], at: creature(20, other, { long: 60 }),
            do: [again(acts.rangedStrike, { at: at(target), asPartOf: true, arm: "same", also: [weapon("any", { as: [blows.monk], proficient: true, range: [20, 60] })] })] },
    ] });
export const deflectMissiles = skill({ id: "deflect-missiles", name: "Отражение снарядов", from: { cls: monk, level: 3 }, source: { book: books.phb, page: 78 } }, [
    { name: "Ослабить снаряд", how: reaction, on: on.damage(anyone, me, blowIs(blows.ranged, blows.weapon)), do: [
            bendDamage({ less: sum(d(1, 10), mod(dex), level(monk)) }),
            when([dealtUpTo(0), freeHands(1), say("снаряд умещается в одной руке")], [itemStep("catch", "any", { to: me }), apply(missileCaught, untilTurnEnd(actor), { to: me })]),
        ] },
]);
export const slowFall = skill({ id: "slow-fall", name: "Медленное падение", from: { cls: monk, level: 4 }, source: { book: books.phb, page: 78 } }, [{ name: "Смягчить падение", how: reaction, on: on.fell(me), do: [bendDamage({ less: times(level(monk), 5) })] }]);
export const monkExtraAttack = skill({ id: "monk-extra-attack", name: "Дополнительная атака", from: { cls: monk, level: 5 }, source: { book: books.phb, page: 78 } }, [passive("Две атаки", [attacks(2)], myTurn)]);
export const stunningStrike = skill({ id: "stunning-strike", name: "Ошеломляющий удар", from: { cls: monk, level: 5 }, source: { book: books.phb, page: 78 } }, [
    { name: "Ошеломить", how: free, on: on.hit(me, other, blowIs(blows.melee, blows.weapon)), cost: [spend(ki)], at: at(victim), check: save(con, kiDc), do: [apply(conditions.stunned, untilNextEnd(me))] },
]);
export const kiEmpoweredStrikes = skill({ id: "ki-empowered-strikes", name: "Энергетические удары", from: { cls: monk, level: 6 }, source: { book: books.phb, page: 79 } }, [passive("Магические удары", [weapon([blows.unarmed], { magical: true })])]);
export const monkEvasion = skill({ id: "monk-evasion", name: "Увёртливость", from: { cls: monk, level: 7 }, source: { book: books.phb, page: 79 } }, [passive("Увёртливость", [evade(dex)])]);
export const stillnessOfMind = skill({ id: "stillness-of-mind", name: "Спокойствие разума", from: { cls: monk, level: 7 }, source: { book: books.phb, page: 79 } }, [
    { name: "Снять очарование или испуг", how: action, needs: [any(active(conditions.charmed), active(conditions.frightened))], do: [end([conditions.charmed, conditions.frightened], { count: 1, to: me })] },
]);
export const purityOfBody = skill({ id: "purity-of-body", name: "Чистота тела", from: { cls: monk, level: 10 }, source: { book: books.phb, page: 79 } }, [passive("Невосприимчивость", [immuneTo("disease"), immuneTo([conditions.poisoned]), immuneDamage([poison])])]);
// ── Монах: «Котёл Таши» ──
const monkDedicated = buff({ id: "dedicated-weapon", name: "Оружие монаха", single: true, mods: [weapon("any", { as: [blows.monk] }, withThis)] });
export const dedicatedWeapon = skill({ id: "dedicated-weapon", name: "Выбранное оружие", from: { cls: monk, level: 2, selected: true }, source: { book: books.tce, page: 48 } }, [
    { name: "Вложить ци в оружие", how: free, on: [on.shortRest(me), on.longRest(me)], at: object("touch", "weapon", { if: [any(blowIs(blows.simple), blowIs(blows.martial)), not(armHas(props.heavy, props.special)), proficientWith(target)] }),
        do: [apply(monkDedicated, forever)] },
]);
export const kiFueledAttack = skill({ id: "ki-fueled-attack", name: "Атака, наделённая ци", from: { cls: monk, level: 3, selected: true }, source: { book: books.tce, page: 48 } }, [
    { name: "Удар после траты ци", how: bonus, needs: [myTurn, spentThisTurn(ki, action)], do: [again([acts.unarmedStrike, acts.strike], { arm: [blows.unarmed, blows.monk] })] },
]);
export const quickenedHealing = skill({ id: "quickened-healing", name: "Ускоренное исцеление", from: { cls: monk, level: 4, selected: true }, source: { book: books.tce, page: 48 } }, [{ name: "Исцелить себя", how: action, cost: [spend(ki, 2)], do: [heal(sum(martialDie, prof), { to: me })] }]);
export const focusedAim = skill({ id: "focused-aim", name: "Фокусировка на цели", from: { cls: monk, level: 5, selected: true }, source: { book: books.tce, page: 48 } }, [
    { name: "Дотянуть бросок", how: free, on: on.miss(me, anyone), cost: [spend(ki, 1, 3)], do: [bendRoll({ add: times(of("spent"), 2) })] },
]);
// ── Путь открытой ладони ──
const openHandStaggered = debuff({ id: "open-hand-technique", name: "Без реакций", mods: [ban(["reaction"])] });
export const openHandTechnique = skill({ id: "open-hand-technique", name: "Техники открытой ладони", from: { sub: sub.openHand, level: 3 }, source: { book: books.phb, page: 79 } }, [
    { name: "Приём открытой ладони", how: free, on: on.hit(me, anyone, from(flurryOfBlows)), at: at(victim), do: [pickOne({ option: option("open-hand-prone", "Сбить с ног"), do: [attempt(save(dex, kiDc), [apply(conditions.prone)])] }, { option: option("open-hand-push", "Оттолкнуть"), do: [attempt(save(str, kiDc), [move("push", 15)])] }, { option: option("open-hand-no-reactions", "Лишить реакций"), do: [apply(openHandStaggered, untilNextEnd(me))] })] },
]);
export const wholenessOfBody = skill({ id: "wholeness-of-body", name: "Исцеление тела", from: { sub: sub.openHand, level: 6 }, source: { book: books.phb, page: 79 } }, [{ name: "Исцелить себя", how: action, cost: [uses(1, "long")], do: [heal(times(level(monk), 3), { to: me })] }]);
export const tranquility = skill({ id: "tranquility", name: "Умиротворение", from: { sub: sub.openHand, level: 11 }, source: { book: books.phb, page: 79 } }, [
    { name: "Убежище", how: auto, on: on.longRest(me), do: [again(sanctuary, { at: at(me), free: true, ability: wis, also: [tune(sanctuary, { lasts: untilLongRest })] })] },
]);
// ── Путь тени ──
export const shadowShadowArts = skill({ id: "shadow-shadow-arts", name: "Техника тени", from: { sub: sub.shadow, level: 3 }, source: { book: books.phb, page: 80 } }, [
    { name: "Заклинание тени", how: action, cost: [spend(ki, 2)], do: [again([passWithoutTrace, darkvisionSpell, silenceSpell, darkness], { free: true, noMaterials: true })] },
]);
const shadowStepped = buff({ id: "shadow-step", name: "Удар из тени", mods: [adv(stats.attack, blowIs(blows.melee))], ends: [on.attackRolled(bearer, anyone, blowIs(blows.melee))] });
export const shadowShadowStep = skill({ id: "shadow-shadow-step", name: "Шаг тени", from: { sub: sub.shadow, level: 6 }, source: { book: books.phb, page: 80 } }, [
    { name: "Шагнуть в тень", how: bonus, needs: [lit(me, "dim", "dark")], at: point(60, { free: true, sees: true, if: [lit(target, "dim", "dark")] }), do: [move("teleport", 60, { to: me }), apply(shadowStepped, untilTurnEnd(me), { to: me })] },
]);
// Сама атака ещё получает преимущество невидимого: эффект кончается, когда кость уже выпала.
const shadowCloaked = buff({ id: "cloak-of-shadows", name: "Плащ теней", with: [conditions.invisible], ends: [on.attackRolled(bearer, anyone), on.cast(bearer)], needs: [not(lit(bearer, "bright", "sun"))] });
export const shadowCloakOfShadows = skill({ id: "shadow-cloak-of-shadows", name: "Плащ теней", from: { sub: sub.shadow, level: 11 }, source: { book: books.phb, page: 80 } }, [
    { name: "Стать невидимым", how: action, needs: [lit(me, "dim", "dark")], do: [apply(shadowCloaked, forever, { to: me })] },
]);
// ── Путь четырёх стихий ──
/** Предел ци на одно заклинание практики вместе с её ценой. До 5 уровня усиливать нельзя. */
export const elementalKiCap = named("elemental-ki-cap", "Предел ци на заклинание стихий", byLevel(monk, { 3: 0, 5: 3, 9: 4 }));
// Предел выше — только для заклинаний. Здесь лишние очки ограничены самим запасом.
export const disciplineWaterWhip = skill({ id: "discipline-water-whip", name: "Водяной кнут", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 80 } }, [
    { name: "Хлестнуть водой", how: action, cost: [spend(ki, 2, level(monk))], at: creature(30, other, { sees: true }), check: save(dex, kiDc, { half: true }), do: [
            damage(sum(d(3, 10), d(minus(of("spent"), 2), 10)), bludgeoning),
            pickOne({ option: option("water-whip-prone", "Сбить с ног"), do: [apply(conditions.prone)] }, { option: option("water-whip-pull", "Подтянуть к себе"), do: [move("pull", 25)] }),
        ] },
]);
export const disciplineGongOfTheSummit = skill({ id: "discipline-gong-of-the-summit", name: "Гонг на вершине горы", from: { sub: sub.fourElements, level: 6, selected: true }, source: { book: books.phb, page: 80 } }, [{ name: "Дребезги", how: action, cost: [spend(ki, 3)], do: [again(shatter, { free: true, noMaterials: true })] }]);
const fireSnakeFists = buff({ id: "fangs-of-the-fire-snake", name: "Зубы огненной змеи", mods: [num(stats.reach, 10, blowIs(blows.unarmed)), weapon([blows.unarmed], { type: fire })], parts: [
        { name: "Урон огнём", how: free, on: on.hit(bearer, anyone, blowIs(blows.unarmed)), cost: [spend(ki), uses(1, "attack")], do: [bendDamage({ add: d(1, 10), type: fire })] },
    ] });
export const disciplineFangsOfTheFireSnake = skill({ id: "discipline-fangs-of-the-fire-snake", name: "Зубы огненной змеи", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, [
    { name: "Огненные удары", how: free, on: on.declared(me, acts.attack), needs: [myTurn], cost: [spend(ki)], do: [apply(fireSnakeFists, untilTurnEnd(me), { to: me })] },
]);
export const disciplineSweepingCinderStrike = skill({ id: "discipline-sweeping-cinder-strike", name: "Испепеляющий удар", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Огненные ладони", how: action, cost: [spend(ki, 2)], do: [again(burningHands, { free: true, noMaterials: true })] }]);
export const disciplineFistOfFourThunders = skill({ id: "discipline-fist-of-four-thunders", name: "Кулак четырёх громов", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Волна грома", how: action, cost: [spend(ki, 2)], do: [again(thunderwave, { free: true, noMaterials: true })] }]);
export const disciplineRushOfTheGaleSpirits = skill({ id: "discipline-rush-of-the-gale-spirits", name: "Натиск штормовых духов", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Порыв ветра", how: action, cost: [spend(ki, 2)], do: [again(gustOfWind, { free: true, noMaterials: true })] }]);
export const disciplineFistOfUnbrokenAir = skill({ id: "discipline-fist-of-unbroken-air", name: "Несокрушимый воздушный кулак", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, [
    { name: "Воздушный кулак", how: action, cost: [spend(ki, 2, level(monk))], at: creature(30, other), check: save(str, kiDc, { half: true }),
        do: [damage(sum(d(3, 10), d(minus(of("spent"), 2), 10)), bludgeoning), move("push", 20), apply(conditions.prone)] },
]);
export const disciplineClenchOfTheNorthWind = skill({ id: "discipline-clench-of-the-north-wind", name: "Объятья северного ветра", from: { sub: sub.fourElements, level: 6, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Удержание личности", how: action, cost: [spend(ki, 3)], do: [again(holdPerson, { free: true, noMaterials: true })] }]);
export const disciplineRideTheWind = skill({ id: "discipline-ride-the-wind", name: "Осёдланный ветер", from: { sub: sub.fourElements, level: 11, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Полёт", how: action, cost: [spend(ki, 4)], do: [again(fly, { at: at(me), free: true, noMaterials: true })] }]);
export const disciplineFlamesOfThePhoenix = skill({ id: "discipline-flames-of-the-phoenix", name: "Пламя феникса", from: { sub: sub.fourElements, level: 11, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Огненный шар", how: action, cost: [spend(ki, 4)], do: [again(fireball, { free: true, noMaterials: true })] }]);
export const disciplineElementalAttunement = card({ id: "discipline-elemental-attunement", name: "Родство со стихией", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, { how: action });
export const disciplineMistStance = skill({ id: "discipline-mist-stance", name: "Туманная стойка", from: { sub: sub.fourElements, level: 11, selected: true }, source: { book: books.phb, page: 81 } }, [{ name: "Газообразная форма", how: action, cost: [spend(ki, 4)], do: [again(gaseousForm, { at: at(me), free: true, noMaterials: true })] }]);
const riverIce = zone({ id: "shape-the-flowing-river-ice", name: "Вода стала льдом", ground: "ice", shape: square(30) });
const riverWater = zone({ id: "shape-the-flowing-river-water", name: "Лёд стал водой", ground: "water", shape: square(30) });
const riverRise = zone({ id: "shape-the-flowing-river-level", name: "Приподнятый лёд", shape: square(30) });
const riverDip = zone({ id: "shape-the-flowing-river-dip", name: "Углубление во льду", shape: square(30) });
const riverWall = zone({ id: "shape-the-flowing-river-wall", name: "Ледяная стена", shape: wall(30, 15, 5), blocks: ["move", "shots"] });
const riverPillar = zone({ id: "shape-the-flowing-river-pillar", name: "Ледяной столб", shape: cylinder(5, 15), blocks: ["move", "shots"] });
const riverSpot = point(120, { if: [any(ground("ice", target), ground("water", target))] }), riverFree = point(120, { free: true, if: [any(ground("ice", target), ground("water", target))] });
export const disciplineShapeTheFlowingRiver = skill({ id: "discipline-shape-the-flowing-river", name: "Формирование текущей реки", from: { sub: sub.fourElements, level: 3, selected: true }, source: { book: books.phb, page: 81 } }, [
    // Перемена не больше половины стороны: для полной области в 30 футов это 15. Стену и столб ставят только на свободное место, поэтому заключить в лёд никого нельзя.
    { name: "Лепить лёд и воду", how: action, cost: [spend(ki)], at: riverSpot, do: [pickOne({ option: option("river-freeze", "Воду в лёд"), do: [place(riverIce, { lasts: forever })] }, { option: option("river-thaw", "Лёд в воду"), do: [place(riverWater, { lasts: forever })] }, { option: option("river-level", "Поднять до 15 футов"), do: [place(riverRise, { lasts: forever })] }, { option: option("river-dip", "Опустить до 15 футов"), do: [place(riverDip, { lasts: forever })] }, { option: option("river-wall", "Поставить стену"), do: [each(riverFree, place(riverWall, { lasts: forever }))] }, { option: option("river-pillar", "Поставить столб"), do: [each(riverFree, place(riverPillar, { lasts: forever }))] }, { option: option("river-wall-end", "Сровнять стену или столб"), do: [end([riverWall, riverPillar], { count: 1 })] })] },
]);
const elementalSpellcasting = from(disciplineGongOfTheSummit, disciplineSweepingCinderStrike, disciplineFistOfFourThunders, disciplineClenchOfTheNorthWind, disciplineRideTheWind, disciplineFlamesOfThePhoenix);
export const fourElementsElementalAdept = skill({ id: "four-elements-elemental-adept", name: "Адепт стихий", from: { sub: sub.fourElements, level: 3 }, source: { book: books.phb, page: 80 } }, [
    // Только те заклинания практик, которым ячейка выше что-то даёт. Своя цена у них — круг и ещё одно очко, остальное до предела можно доплатить.
    { name: "Усилить практику", how: free, on: on.cast(me, elementalSpellcasting), needs: [levelFrom(5, monk)], cost: [spend(ki, 1, minus(elementalKiCap, sum(of("slotLevel"), 1)))], do: [bendSpell({ levelUp: of("spent") })] },
]);
// ── Путь астрального «я» ──
// Недееспособный и мёртвый их теряют: обоих ловит able.
export const astralArms = buff({ id: "arms-of-the-astral-self", name: "Астральные руки", needs: [able(bearer)],
    mods: [num(stats.reach, 5, blowIs(blows.unarmed)), weapon([blows.unarmed], { ability: wis, type: force, optionalAbility: true })], parts: [
        { name: "Мудрость вместо Силы", how: free, on: [on.check(bearer, checkOf(str)), on.save(bearer, saveOf(str))], do: [bendRoll({ ability: wis })] },
    ] });
export const astralSelfArmsOfTheAstralSelf = skill({ id: "astral-self-arms-of-the-astral-self", name: "Руки астрального «я»", from: { sub: sub.astralSelf, level: 3 }, source: { book: books.tce, page: 49 } }, [
    { name: "Призвать руки", how: bonus, cost: [spend(ki)], do: [
            apply(astralArms, minutes(10), { to: me }),
            each(around(10, other, { sees: true, spare: "chosen" }), attempt(save(dex, kiDc), [damage(sum(martialDie, martialDie), force)])),
        ] },
]);
export const astralVisage = buff({ id: "visage-of-the-astral-self", name: "Астральный лик", needs: [able(bearer)],
    mods: [sense("darkvision", 120), sense("throughMagicDark", 120), adv(stats.check(skills.insight)), adv(stats.check(skills.intimidation))], parts: [
        { name: "Шепнуть одному", how: free, needs: [canSpeak(bearer)], at: creature(60, other, { sees: true, if: [hears(target, bearer)] }), do: [tell("Эти слова слышит только он")] },
        { name: "Усилить голос", how: free, needs: [canSpeak(bearer)], audible: 600 },
    ] });
export const astralSelfVisageOfTheAstralSelf = skill({ id: "astral-self-visage-of-the-astral-self", name: "Лик астрального «я»", from: { sub: sub.astralSelf, level: 6 }, source: { book: books.tce, page: 49 } }, [
    { name: "Призвать лик", how: bonus, cost: [spend(ki)], do: [apply(astralVisage, minutes(10), { to: me })] },
    { name: "Лик вместе с руками", how: free, on: on.used(me, astralSelfArmsOfTheAstralSelf), cost: [spend(ki)], do: [apply(astralVisage, minutes(10), { to: me })] },
]);
const astralBody = buff({ id: "body-of-the-astral-self", name: "Астральный торс", parts: [
        { name: "Отражение энергии", how: reaction, on: on.damage(anyone, bearer, damageIs(thunder, acid, lightning, fire, force, cold)), do: [bendDamage({ less: atLeast(sum(d(1, 10), mod(wis)), 1) })] },
        { name: "Усиленные руки", how: free, on: on.hit(bearer, anyone, blowIs(blows.unarmed)), cost: [oncePerTurn], do: [bendDamage({ add: martialDie })] },
    ] });
export const astralSelfBodyOfTheAstralSelf = skill({ id: "astral-self-body-of-the-astral-self", name: "Торс астрального «я»", from: { sub: sub.astralSelf, level: 11 }, source: { book: books.tce, page: 50 } }, [
    { name: "Призвать торс", how: free, needs: [myTurn, active(astralArms), active(astralVisage)], do: [apply(astralBody, asLong(active(astralArms), active(astralVisage)), { to: me })] },
]);
// ── Путь милосердия ──
const mercyInFlurry = on.attackNext(me, flurryOfBlows);
const flurryHeals = named("flurry-heals", "Исцелений в Шквале", 1);
export const mercyHandOfHealing = skill({ id: "mercy-hand-of-healing", name: "Исцеляющая рука", from: { sub: sub.mercy, level: 3 }, source: { book: books.tce, page: 50 } }, [
    { name: "Исцелить касанием", how: action, cost: [spend(ki)], at: creature("touch", anyone), do: [heal(sum(martialDie, mod(wis)))] },
    { name: "Исцелить в Шквале", how: free, on: mercyInFlurry, cost: [oneAttackOf(flurryOfBlows), uses(flurryHeals, "action")], at: creature("touch", anyone), do: [heal(sum(martialDie, mod(wis)))] },
]);
/** Счёт «раз в ход» общий у платного и бесплатного применения. */
const mercyHarmTurn = pool("hand-of-harm-turn", "Повреждающая рука в этом ходу", 1, "turn");
export const mercyHandOfHarm = skill({ id: "mercy-hand-of-harm", name: "Повреждающая рука", from: { sub: sub.mercy, level: 3 }, source: { book: books.tce, page: 51 } }, [
    { name: "Некротический удар", how: free, on: on.hit(me, anyone, blowIs(blows.unarmed)), cost: [spend(ki), spend(mercyHarmTurn)], at: at(victim), do: [bendDamage({ add: sum(martialDie, mod(wis)), type: necrotic })] },
]);
export const mercyPhysiciansTouch = skill({ id: "mercy-physicians-touch", name: "Прикосновение целителя", from: { sub: sub.mercy, level: 6 }, source: { book: books.tce, page: 51 } }, [
    passive("Снять недуг", [tune(mercyHandOfHealing, { adds: [pickOne({ option: option("physician-disease", "Болезнь"), do: [end("disease", { count: 1 })] }, { option: option("physician-condition", "Состояние"), do: [end([conditions.deafened, conditions.poisoned, conditions.stunned, conditions.paralyzed, conditions.blinded], { count: 1 })] })] })]),
    passive("Отравить", [tune(mercyHandOfHarm, { adds: [apply(conditions.poisoned, untilNextEnd(me))] })]),
]);
export const mercyFlurryOfHealingAndHarm = skill({ id: "mercy-flurry-of-healing-and-harm", name: "Шквал исцеления и повреждения", from: { sub: sub.mercy, level: 11 }, source: { book: books.tce, page: 51 } }, [
    passive("Лечить вместо ударов", [tune(flurryHeals, { set: 2 })]),
    { name: "Повредить без ци", how: free, on: on.hit(me, anyone, blowIs(blows.unarmed), from(flurryOfBlows)), cost: [spend(mercyHarmTurn)], do: [again(mercyHandOfHarm, { at: at(victim), free: true })] },
]);
// ── Путь Долгой Смерти ──
export const longDeathHourOfReaping = skill({ id: "long-death-hour-of-reaping", name: "Час жатвы", from: { sub: sub.longDeath, level: 6 }, source: { book: books.scag, page: 130 } }, [
    { name: "Излучать ужас", how: action, at: around(30, other, { if: [sees(target, me)] }), check: save(wis, kiDc), do: [apply(conditions.frightened, untilNextEnd(me))] },
]);
export const longDeathMasteryOfDeath = skill({ id: "long-death-mastery-of-death", name: "Мастерство смерти", from: { sub: sub.longDeath, level: 11 }, source: { book: books.scag, page: 130 } }, [
    { name: "Остаться с 1 хитом", how: free, on: on.dropped(me), cost: [spend(ki)], do: [heal(1, { to: me })] },
]);
// ── Путь кенсэя ──
// PHB, с. 149 и XGE, с. 41. Одно рукопашное, одно дальнобойное, затем любое из обоих списков.
const kenseiClose = [weapons.club, weapons.dagger, weapons.greatclub, weapons.handaxe, weapons.javelin, weapons.lightHammer, weapons.mace,
    weapons.quarterstaff, weapons.sickle, weapons.spear, weapons.battleaxe, weapons.flail, weapons.longsword, weapons.morningstar, weapons.rapier,
    weapons.scimitar, weapons.shortsword, weapons.trident, weapons.warPick, weapons.warhammer, weapons.whip];
const kenseiFar = [weapons.crossbowLight, weapons.shortbow, weapons.dart, weapons.sling, weapons.blowgun, weapons.crossbowHand, weapons.longbow];
const kenseiMelee = choice("kensei-weapon-melee", "Рукопашное оружие кенсэя", kenseiClose, { kept: "level" });
const kenseiRanged = choice("kensei-weapon-ranged", "Дальнобойное оружие кенсэя", kenseiFar, { kept: "level" });
const kenseiExtra = choice("kensei-weapon-more", "Дополнительное оружие кенсэя", [...kenseiClose, ...kenseiFar], { kept: "level", count: byLevel(monk, { 1: 0, 6: 1, 11: 2 }), except: [kenseiMelee, kenseiRanged] });
const kenseiArms = [kenseiMelee, kenseiRanged, kenseiExtra];
const kenseiBlow = armHas(...kenseiArms);
const parryArm = (who) => holdsAs(who, blows.meleeWeapon, ...kenseiArms);
const kenseiParrying = buff({ id: "kensei-agile-parry", name: "Ловкое парирование", mods: [num(stats.ac, 2, able(bearer), parryArm(bearer))] });
const kenseiShooting = buff({ id: "kensei-shot", name: "Выстрел кенсэя", parts: [
        { name: "Урон выстрела", how: auto, on: on.damage(bearer, anyone, blowIs(blows.ranged, blows.weapon), kenseiBlow), do: [bendDamage({ add: d(1, 4), type: "blow" })] },
    ] });
export const kenseiPathOfTheKensei = skill({ id: "kensei-path-of-the-kensei", name: "Путь кенсэя", from: { sub: sub.kensei, level: 3 }, source: { book: books.xge, page: 41 } }, [
    passive("Оружие кенсэя", [weapon(kenseiArms, { as: [blows.monk], proficient: true })]),
    { name: "Ловкое парирование", how: auto, on: on.attack(me, anyone, blowIs(blows.unarmed), from(acts.attack)), needs: [myTurn, parryArm(me)], do: [apply(kenseiParrying, untilNextStart(me), { to: me })] },
    { name: "Выстрел кенсэя", how: bonus, do: [apply(kenseiShooting, untilTurnEnd(me), { to: me })] },
], { choose: kenseiArms });
export const kenseiOneWithTheBlade = skill({ id: "kensei-one-with-the-blade", name: "Единство с клинком", from: { sub: sub.kensei, level: 6 }, source: { book: books.xge, page: 42 } }, [
    passive("Магическое оружие", [weapon(kenseiArms, { magical: true })]),
    { name: "Ловкий удар", how: free, on: on.hit(me, anyone, kenseiBlow), cost: [spend(ki), oncePerTurn], do: [bendDamage({ add: martialDie, type: "blow" })] },
]);
const kenseiSharpened = buff({ id: "sharpen-the-blade", name: "Заострено", single: true, mods: [weapon("any", { attack: of("power"), damage: of("power") }, withThis)] });
export const kenseiSharpenTheBlade = skill({ id: "kensei-sharpen-the-blade", name: "Заострённый клинок", from: { sub: sub.kensei, level: 11 }, source: { book: books.xge, page: 42 } }, [
    { name: "Заострить", how: bonus, needs: [holding(...kenseiArms)], cost: [spend(ki, 1, 3)], at: object("touch", "weapon", { if: [heldBy(me), touches(me, target), kenseiBlow, not(hasBonus(target))] }),
        do: [apply(kenseiSharpened, minutes(1), { power: of("spent") })] },
]);
// ── Путь пьяного мастера ──
const drunkenStepping = buff({ id: "drunken-technique", name: "Техника пьяницы", mods: [ignore("opportunity"), speed(10)] });
export const drunkenMasterDrunkenTechnique = skill({ id: "drunken-master-drunken-technique", name: "Техника пьяницы", from: { sub: sub.drunkenMaster, level: 3 }, source: { book: books.xge, page: 42 } }, [
    { name: "Отход и скорость", how: auto, on: on.used(me, flurryOfBlows), do: [apply(drunkenStepping, untilTurnEnd(me), { to: me })] },
]);
export const drunkenMasterTipsySway = skill({ id: "drunken-master-tipsy-sway", name: "Пьяная походка", from: { sub: sub.drunkenMaster, level: 6 }, source: { book: books.xge, page: 42 } }, [
    passive("Вскочить на ноги", [ignore("standCost")]),
    { name: "Перенаправить атаку", how: reaction, on: on.miss(other, me, blowIs(blows.melee)), cost: [spend(ki)], at: creature(5, other, { sees: true, if: [not(same(target, actor))] }),
        do: [stop("attack", { redirect: at(target) }), bendRoll({ becomes: "hit" })] },
]);
export const drunkenMasterDrunkardsLuck = skill({ id: "drunken-master-drunkards-luck", name: "Удача пьяницы", from: { sub: sub.drunkenMaster, level: 11 }, source: { book: books.xge, page: 42 } }, [
    // Преимущество поверх помехи даёт ровно обычный бросок, это и есть отмена.
    { name: "Отменить помеху", how: free, on: [on.check(me), on.attack(me, anyone), on.save(me)], needs: [withDisadvantage], cost: [spend(ki, 2)], do: [bendRoll({ mode: "advantage" })] },
]);
// ── Путь солнечной души ──
const sunBoltDamage = sum(martialDie, mod(dex));
const sunBoltThrown = buff({ id: "radiant-sun-bolt", name: "Луч брошен", parts: [
        { name: "Ещё два луча", how: bonus, cost: [spend(ki)], at: creature(30, other, { count: 2, repeat: true }), check: attack("ranged", "spell", { ability: dex }), do: [damage(sunBoltDamage, radiant)], anyway: [endThis] },
    ] });
export const sunSoulRadiantSunBolt = skill({ id: "sun-soul-radiant-sun-bolt", name: "Луч сияющего солнца", from: { sub: sub.sunSoul, level: 3 }, source: { book: books.xge, page: 43 } }, [
    { name: "Луч", how: free, cost: [oneAttack], at: creature(30, other), check: attack("ranged", "spell", { ability: dex }), do: [damage(sunBoltDamage, radiant)], anyway: [when([myTurn], [apply(sunBoltThrown, untilTurnEnd(me), { to: me })])] },
]);
export const sunSoulSearingArcStrike = skill({ id: "sun-soul-searing-arc-strike", name: "Удар пылающей дуги", from: { sub: sub.sunSoul, level: 6 }, source: { book: books.xge, page: 43 } }, [
    { name: "Огненные ладони", how: bonus, on: on.used(me, acts.attack), needs: [myTurn], cost: [spend(ki, 2, half(level(monk)))], do: [again(burningHands, { free: true, level: minus(of("spent"), 1) })] },
]);
export const sunSoulSearingSunburst = skill({ id: "sun-soul-searing-sunburst", name: "Пылающий солнечный взрыв", from: { sub: sub.sunSoul, level: 11 }, source: { book: books.xge, page: 43 } }, [
    // Полное укрытие от точки взрыва и так закрывает от области. Прозрачная преграда здесь не спасает, это единственное отличие, оно не записано.
    { name: "Солнечный взрыв", how: action, cost: [spend(ki, 0, 3)], at: area(sphere(20), 150, anyone), check: save(con, kiDc), do: [damage(d(sum(2, times(of("spent"), 2)), 6), radiant)] },
]);
