// Умения изобретателя.
import { able, acid, action, active, actor, adv, again, any, anyone, apply, area, armHas, around, artificer, asLong, at, atLeast, attack, attempt, attunedBy, audible, auto, bearer, being, bendDamage, bendRoll, bendSpell, blowIs, blows, bonus, books, both, buff, byLevel, card, carried, carries, checkOf, choice, cold, con, concentrationSave, conditions, cone, creature, d, damage, damageIs, debuff, dex, diedWithin, dis, dismiss, each, either, eitherAt, end, endThis, evade, exists, fire, focus, force, forever, free, freeHands, from, gain, gains, ground, heal, heldInHandBy, holder, holding, holds, hours, ignore, immuneDamage, immuneTo, int, interaction, isArmor, isObject, isType, item, itemStep, kill, later, level, light, lightning, long, madeBy, master, me, mine, minutes, mod, move, named, necrotic, not, num, object, of, on, oncePerTurn, option, order, other, ownWeapon, passive, pickOne, picked, point, poison, pool, poolIs, prof, props, psychic, radiant, reaction, resist, same, save, saveOf, sees, sense, sizeUpTo, sizes, skill, skills, slotFrom, source, speed, spellDc, spellIs, spend, stats, stop, str, sub, sum, summon, summoned, table, target, tempHp, thunder, times, tools, touches, tune, types, untilLongRest, untilNextEnd, untilNextStart, uses, usesAbility, usingFocus, victim, visitedThisTurn, weapon, when, withThis, within, worn, wornBy } from "../kit/index.js";
import { alterSelf, lesserRestoration } from "../spells/level2.js";
import { mending } from "../spells/level0.js";
// ── Изобретатель ──
const artificerBonus = atLeast(mod(int), 1);
export const artisanSets = [
    tools.alchemistsSupplies, tools.brewersSupplies, tools.calligraphersSupplies, tools.carpentersTools, tools.cartographersTools,
    tools.cobblersTools, tools.cooksUtensils, tools.glassblowersTools, tools.jewelersTools, tools.leatherworkersTools,
    tools.masonsTools, tools.paintersSupplies, tools.pottersTools, tools.smithsTools, tools.tinkersTools, tools.weaversTools, tools.woodcarversTools,
];
const tinkeringTools = holding(tools.thievesTools, ...artisanSets);
const tinkeringGlow = option("tinkering-light", "Свет"), tinkeringVoice = option("tinkering-voice", "Запись до 6 секунд");
const tinkeringScent = option("tinkering-scent", "Запах или звук"), tinkeringPicture = option("tinkering-picture", "Рисунок или надпись до 25 слов");
const tinkering = choice("artificer-magical-tinkering", "Свойство", [tinkeringGlow, tinkeringVoice, tinkeringScent, tinkeringPicture]);
const tinkered = buff({ id: "artificer-magical-tinkering", name: "Магическое свойство", single: artificerBonus, nature: "magic",
    mods: [light(5, 5, picked(tinkering, tinkeringGlow)), audible(10, picked(tinkering, tinkeringScent))], parts: [
        { name: "Запись", how: auto, on: on.touched(anyone, bearer), needs: [picked(tinkering, tinkeringVoice)], audible: 10 },
    ] });
export const artificerMagicalTinkering = card({ id: "artificer-magical-tinkering", name: "Магический мастеровой", from: { cls: artificer, level: 1 }, source: { book: books.tce, page: 11 } }, { parts: [
        { name: "Наделить свойством", how: action, choose: [tinkering], needs: [tinkeringTools],
            at: object("touch", "any", { mundane: true, if: [sizeUpTo(target, sizes.tiny), not(active(tinkered, target))] }), do: [apply(tinkered, forever)] },
        { name: "Снять свойство", how: action, at: object("touch", "any", { if: [mine(tinkered)] }), do: [end([tinkered])] },
    ] });
const chosenToolSet = choice("artificer-the-right-tool-for-the-job", "Инструменты", artisanSets.map(set => option(set.id, set.name)));
const createdTools = item("artificer-the-right-tool-for-the-job", "Инструменты ремесленника");
export const artificerTheRightToolForTheJob = card({ id: "artificer-the-right-tool-for-the-job", name: "Подходящий инструмент", from: { cls: artificer, level: 3 }, source: { book: books.tce, page: 13 } }, { parts: [
        { name: "Собрать набор", how: long(hours(1)), needs: [tinkeringTools], at: point(5, { free: true }), choose: [chosenToolSet],
            do: [itemStep("destroy", createdTools), itemStep("make", createdTools, { like: chosenToolSet, mundane: true })] },
    ] });
export const artificerFlashOfGenius = skill({ id: "artificer-flash-of-genius", name: "Проблеск гениальности", from: { cls: artificer, level: 7 }, source: { book: books.tce, page: 13 } }, [
    { name: "Подсказать", how: reaction, on: [on.checkRolled(anyone), on.saveRolled(anyone)],
        needs: [any(same(actor, me), both(sees(me, actor), within(30, actor)))], cost: [uses(artificerBonus, "long")], do: [bendRoll({ add: mod(int) })] },
]);
const suitableWeapon = any(blowIs(blows.simple), blowIs(blows.martial));
const storedSpell = choice("artificer-spell-storing-item", "Заклинание", { cls: artificer, minLevel: 1, maxLevel: 2, time: "action" });
const spellCharges = pool("artificer-stored-spell", "Заряды заклинания", times(2, artificerBonus), "effect");
const spellStorage = buff({ id: "artificer-spell-storing-item", name: "Хранящий заклинания предмет", single: true, parts: [
        { name: "Выпустить заклинание", how: action, by: holder, needs: [heldInHandBy(holder)], cost: [spend(spellCharges)], do: [
                again(storedSpell, { free: true, who: holder, abilityFrom: source, noComponents: true }), when([poolIs(spellCharges, "empty")], [endThis]),
            ] },
    ] });
export const artificerSpellStoringItem = skill({ id: "artificer-spell-storing-item", name: "Хранящий заклинания предмет", from: { cls: artificer, level: 11 }, source: { book: books.tce, page: 14 } }, [
    { name: "Сохранить заклинание", how: free, on: on.longRest(me), choose: [storedSpell],
        at: eitherAt(object("touch", "weapon", { if: [suitableWeapon] }), object("touch", "focus")), do: [apply(spellStorage, forever)] },
]);
// ── Алхимик ──
export const experimentalElixir = item("alchemist-experimental-elixir", "Экспериментальный эликсир");
const elixirHaste = buff({ id: "alchemist-elixir-haste", name: "Скорость", mods: [speed(10, "all")] });
const elixirArmor = buff({ id: "alchemist-elixir-armor", name: "Устойчивость", mods: [num(stats.ac, 1)] });
const elixirBoldness = buff({ id: "alchemist-elixir-boldness", name: "Смелость", mods: [num(stats.attack, of("power")), num(stats.saves, of("power"))] });
const elixirFlight = buff({ id: "alchemist-elixir-flight", name: "Полёт", mods: [gains("fly", 10)] });
const elixirEffects = [
    { option: option("elixir-heal", "Лечение"), do: [heal(sum(d(2, 4), mod(int, source)))] },
    { option: option("elixir-haste", "Скорость"), do: [apply(elixirHaste, hours(1))] },
    { option: option("elixir-armor", "Устойчивость"), do: [apply(elixirArmor, minutes(10))] },
    { option: option("elixir-boldness", "Смелость"), do: [apply(elixirBoldness, minutes(1), { power: d(1, 4) })] },
    { option: option("elixir-flight", "Полёт"), do: [apply(elixirFlight, minutes(10))] },
    { option: option("elixir-form", "Превращение"), do: [again(alterSelf, { who: target, at: at(target), free: true, noComponents: true, noConcentration: true, lasts: minutes(10) })] },
];
const bottleElixir = (steps) => itemStep("make", experimentalElixir, { lasts: untilLongRest, parts: [
        { name: "Выпить или влить", how: action, by: holder, at: eitherAt(at(holder), creature("touch", other, { if: [not(able(target))] })),
            do: [...steps, itemStep("drink", "this", { to: target })] },
    ] });
const elixirsOnRest = table(d(1, 6), elixirEffects.map(({ option, do: steps }, i) => ({ to: i + 1, name: option.name, do: [bottleElixir(steps)] })));
const elixirsByChoice = pickOne(...elixirEffects.map(({ option, do: steps }) => ({ option, do: [bottleElixir(steps)] })));
const emptyVial = object("touch", "container", { empty: true });
export const alchemistExperimentalElixir = skill({ id: "alchemist-experimental-elixir", name: "Экспериментальный эликсир", from: { sub: sub.alchemist, level: 3 }, source: { book: books.tce, page: 14 } }, [
    { name: "Эликсир после отдыха", how: free, on: on.longRest(me), needs: [carries(tools.alchemistsSupplies)],
        at: object("touch", "container", { empty: true, count: byLevel(artificer, { 3: 1, 6: 2 }) }), do: [elixirsOnRest] },
    { name: "Приготовить эликсир", how: action, needs: [carries(tools.alchemistsSupplies)], at: emptyVial, cost: [slotFrom()], do: [elixirsByChoice] },
]);
export const alchemistAlchemicalSavant = skill({ id: "alchemist-alchemical-savant", name: "Учёный алхимик", from: { sub: sub.alchemist, level: 5 }, source: { book: books.tce, page: 15 } }, [
    { name: "Усилить заклинание", how: auto, needs: [usingFocus(tools.alchemistsSupplies)], cost: [uses(1, "never", "cast")],
        on: [on.damage(me, anyone, spellIs({}), damageIs(acid, fire, necrotic, poison)), on.beforeHeal(me, anyone, spellIs({ heals: true }))],
        do: [bendDamage({ add: artificerBonus })] },
]);
export const alchemistRestorativeReagents = skill({ id: "alchemist-restorative-reagents", name: "Восстанавливающие реагенты", from: { sub: sub.alchemist, level: 9 }, source: { book: books.tce, page: 15 } }, [
    { name: "Временные хиты", how: auto, on: on.drunk(anyone, experimentalElixir, me), at: at(actor), do: [tempHp(atLeast(sum(d(2, 6), mod(int)), 1), actor)] },
    { name: "Малое восстановление", how: action, needs: [holding(tools.alchemistsSupplies)], cost: [uses(artificerBonus, "long")],
        do: [again(lesserRestoration, { cls: artificer, free: true })] },
]);
// ── Артиллерист ──
export const eldritchCannon = item("artillerist-eldritch-cannon", "Мистическая пушка");
const cannonDamage = named("eldritch-cannon-damage", "Урон пушки", d(2, 8));
const cannonFlames = option("cannon-flames", "Огнемёт"), cannonBolt = option("cannon-ballista", "Силовая баллиста");
const cannonWard = option("cannon-protector", "Защитник");
const cannonType = choice("eldritch-cannon-type", "Устройство", [cannonFlames, cannonBolt, cannonWard]);
const cannonReach = within(60, source, bearer);
const mendConstruct = (who) => ({ name: "Починка", how: auto, on: on.targeted(anyone, who, from(mending)), at: at(who), do: [heal(d(2, 6))] });
const cannonTemp = sum(d(1, 8), artificerBonus);
const cannonBody = { ac: 18, hp: times(5, level(artificer)), scores: [10, 10, 10, 10, 10, 10], immune: [poison, psychic] };
const heldCannon = buff({ id: "artillerist-held-cannon", name: "Пушка в руке", mods: [carried(source)] });
const cannonInHand = [
    { name: "Взять в руку", how: free, cost: [interaction], by: source, needs: [not(active(heldCannon, bearer)), within(5, bearer, source)], do: [apply(heldCannon, forever, { to: bearer }), move("beside", 0, { to: bearer, near: source })] },
    { name: "Поставить на землю", how: free, cost: [interaction], by: source, needs: [active(heldCannon, bearer)], at: point(5, { free: true, of: source }), do: [end([heldCannon], { to: bearer }), move("beside", 5, { to: bearer, near: source })] },
];
const buildCannon = (size, legs) => {
    const walkCannon = legs ? [pickOne({ option: option("cannon-hold", "На месте"), do: [] }, { option: option("cannon-move", "Передвинуть"), do: [move("walk", 15, { to: bearer })] }, { option: option("cannon-climb", "Подняться"), do: [move("walk", 15, { way: "climb", to: bearer })] })] : [];
    return itemStep("make", eldritchCannon, { lasts: hours(1), ends: [on.dropped(bearer)],
        body: { ...cannonBody, size }, parts: [
            ...(size === sizes.tiny ? cannonInHand : []),
            mendConstruct(bearer),
            { name: "Убрать пушку", how: action, by: source, do: [itemStep("destroy", "this")] },
            { name: "Огнемёт", how: bonus, by: source, needs: [cannonReach, picked(cannonType, cannonFlames)],
                at: area(cone(15), bearer, anyone), check: save(dex, spellDc, { half: true }),
                do: [damage(cannonDamage, fire)], anyway: [itemStep("ignite"), ...walkCannon] },
            { name: "Силовая баллиста", how: bonus, by: source, needs: [cannonReach, picked(cannonType, cannonBolt)],
                at: eitherAt(creature(120, anyone, { of: bearer }), object(120, "any", { of: bearer })), check: attack("ranged", "spell"),
                do: [damage(cannonDamage, force), when([not(isObject(target))], [move("push", 5, { of: bearer })])], anyway: walkCannon },
            { name: "Защитник", how: bonus, by: source, needs: [cannonReach, picked(cannonType, cannonWard)],
                at: around(10, anyone, { of: bearer, spare: "chosen" }), do: [tempHp(cannonTemp, target)], anyway: [tempHp(cannonTemp, bearer), ...walkCannon] },
        ] });
};
export const artilleristEldritchCannon = skill({ id: "artillerist-eldritch-cannon", name: "Мистическая пушка", from: { sub: sub.artillerist, level: 3 }, source: { book: books.tce, page: 16 } }, [
    { name: "Создать пушку", how: action, needs: [not(exists(eldritchCannon)), holding(tools.woodcarversTools, tools.smithsTools)],
        at: point(5, { free: true, if: [ground("horizontal", target)] }), cost: [either([uses(1, "long")], [slotFrom()])], choose: [cannonType], do: [pickOne({ option: option("small-cannon", "Маленькая"), do: [buildCannon(sizes.small, false)] }, { option: option("small-cannon-legs", "Маленькая на ножках"), do: [buildCannon(sizes.small, true)] }, { option: option("tiny-cannon", "Крошечная"), do: [buildCannon(sizes.tiny, false)] }, { option: option("tiny-cannon-legs", "Крошечная на ножках"), do: [buildCannon(sizes.tiny, true)] })] },
]);
const carvedFocus = buff({ id: "artillerist-arcane-firearm", name: "Магическое огнестрельное оружие", single: true, nature: "magic",
    mods: [focus(artificer, "this", same(holder, source))], parts: [
        { name: "Усилить урон", how: auto, by: source, on: on.damage(source, anyone, spellIs({ cls: artificer }), usingFocus("this")),
            cost: [uses(1, "never", "cast")], do: [bendDamage({ add: d(1, 8) })] },
    ] });
const rodStaffOrWand = (mundane) => eitherAt(object("touch", "rod", mundane ? { mundane } : {}), object("touch", "staff", mundane ? { mundane } : {}), object("touch", "wand", mundane ? { mundane } : {}));
export const artilleristArcaneFirearm = skill({ id: "artillerist-arcane-firearm", name: "Магическое огнестрельное оружие", from: { sub: sub.artillerist, level: 5 }, source: { book: books.tce, page: 16 } }, [
    { name: "Нанести символы", how: free, on: on.longRest(me), needs: [carries(tools.woodcarversTools)],
        at: rodStaffOrWand(), do: [apply(carvedFocus, forever)] },
]);
export const artilleristExplosiveCannon = skill({ id: "artillerist-explosive-cannon", name: "Взрывоопасная пушка", from: { sub: sub.artillerist, level: 9 }, source: { book: books.tce, page: 16 } }, [
    passive("Ещё 1к8 урона", [tune(cannonDamage, { add: d(1, 8) })]),
    { name: "Взорвать пушку", how: action, at: object(60, eldritchCannon, { if: [madeBy(target, me)] }),
        do: [itemStep("destroy", eldritchCannon), each(around(20, anyone, { of: target }), attempt(save(dex, spellDc, { half: true }), [damage(d(3, 8), force)]))] },
]);
// ── Боевой кузнец ──
export const battleSmithBattleReady = skill({ id: "battle-smith-battle-ready", name: "Боевая готовность", from: { sub: sub.battleSmith, level: 3 }, source: { book: books.tce, page: 17 } }, [
    passive("Владение воинским оружием", [weapon([blows.martial], { proficient: true })]),
    passive("Удары магическим оружием", [weapon("any", { ability: int, optionalAbility: true }, blowIs(blows.weapon, blows.magical), any(usesAbility(str), usesAbility(dex)))]),
]);
const constructOrder = { name: "Приказ", how: bonus, by: master, needs: [able(master)], at: at(me), do: [order()] };
const artificerCompanion = { turn: "afterMe", under: "me", idle: "dodge", freeWhenMasterUnable: true, single: true, ends: [on.died(me)] };
const constructDefenses = [immuneDamage([poison]), immuneTo("exhaustion"), immuneTo([conditions.poisoned]), sense("darkvision", 60)];
const defenderHp = sum(2, mod(int), times(5, level(artificer)));
export const steelDefender = being({ id: "battle-smith-steel-defender", name: "Стальной защитник", size: sizes.medium, type: types.construct,
    ac: 15, hp: defenderHp, speed: { walk: 40 }, scores: [14, 12, 14, 4, 10, 6],
    mods: [...constructDefenses, immuneTo([conditions.charmed]), immuneTo("surprise"), num(stats.save(dex), prof), num(stats.save(con), prof),
        num(stats.check(skills.athletics), prof), num(stats.check(skills.perception), times(2, prof))], parts: [
        constructOrder, mendConstruct(me),
        { name: "Исполненный силы удар", how: action, at: creature(5, other), check: attack("melee", "weapon", { castingBy: master }),
            do: [damage(sum(d(1, 8), prof), force)] },
        { name: "Ремонт", how: action, cost: [uses(3, "day")], at: eitherAt(creature(5, anyone, { if: [isType(target, types.construct)] }), object(5)),
            do: [heal(sum(d(2, 8), prof))] },
        { name: "Отражение атаки", how: reaction, on: on.attack(other, other, within(5, actor)), do: [bendRoll({ mode: "disadvantage" })] },
        { name: "Погибнуть с хозяином", how: auto, on: on.died(master), do: [kill("dead", me)] },
    ] });
export const battleSmithSteelDefender = skill({ id: "battle-smith-steel-defender", name: "Стальной защитник", from: { sub: sub.battleSmith, level: 3 }, source: { book: books.tce, page: 17 } }, [
    { name: "Собрать защитника", how: free, on: on.longRest(me), needs: [carries(tools.smithsTools)],
        do: [when([exists(steelDefender)], [kill("dead", summoned)]), summon(steelDefender, artificerCompanion)] },
    { name: "Оживить защитника", how: action, needs: [carries(tools.smithsTools), within(5, summoned), diedWithin(summoned, hours(1))],
        at: at(summoned), cost: [slotFrom()], do: [later(on.passed(minutes(1)), heal(defenderHp, { to: summoned, revives: true }))] },
]);
const arcaneJoltUses = pool("battle-smith-arcane-jolt", "Магическая встряска", artificerBonus, "long");
export const battleSmithArcaneJolt = skill({ id: "battle-smith-arcane-jolt", name: "Магическая встряска", from: { sub: sub.battleSmith, level: 9 }, source: { book: books.tce, page: 18 } }, [
    { name: "Пустить магию через удар", how: free, on: [on.hit(me, anyone, blowIs(blows.weapon, blows.magical)), on.hit(summoned, anyone, from(battleSmithSteelDefender))],
        cost: [spend(arcaneJoltUses), oncePerTurn], at: at(victim), do: [pickOne({ option: option("arcane-jolt-force", "Урон"), do: [bendDamage({ add: d(2, 6), type: force })] }, { option: option("arcane-jolt-heal", "Лечение"), do: [each(eitherAt(creature(30, anyone, { of: victim }), object(30, "any", { of: victim })), heal(d(2, 6)))] })] },
]);
// ── Бронник ──
const foldedHelm = buff({ id: "armorer-folded-helm", name: "Шлем сложен" });
const armorOnMaker = wornBy(source);
const arcaneSuit = buff({ id: "armorer-arcane-armor", name: "Магический доспех", single: true, nature: "magic",
    ends: [on.died(source), on.worn(source, isArmor(target), not(withThis))],
    mods: [ignore("armorStrength", armorOnMaker), immuneTo("undress", armorOnMaker), focus(artificer, "this", armorOnMaker)], parts: [
        { name: "Надеть", how: action, by: source, needs: [not(worn(bearer)), touches(source, bearer)], do: [itemStep("wear", "this", { to: source })] },
        { name: "Снять", how: action, by: source, needs: [armorOnMaker], do: [itemStep("takeOff", "this", { to: source })] },
        { name: "Сложить или развернуть шлем", how: bonus, by: source, needs: [armorOnMaker], at: at(bearer),
            do: [when([active(foldedHelm, bearer)], [end([foldedHelm])], [apply(foldedHelm, forever)])] },
        { name: "Развернуть шлем", how: auto, on: on.ended(bearer), do: [end([foldedHelm], { to: bearer })] },
    ] });
export const armorerArcaneArmor = skill({ id: "armorer-arcane-armor", name: "Магический доспех", from: { sub: sub.armorer, level: 3 }, source: { book: books.tce, page: 18 } }, [
    { name: "Изменить доспех", how: action, needs: [holding(tools.smithsTools)], at: object("touch", "armor", { if: [wornBy(me)] }), do: [apply(arcaneSuit, forever)] },
]);
export const thunderGauntlets = ownWeapon("armorer-thunder-gauntlets", "Громовые перчатки");
export const lightningLauncher = ownWeapon("armorer-lightning-launcher", "Метатель молний");
const distractedByThunder = debuff({ id: "armorer-thunder", name: "Громовые перчатки", mods: [dis(stats.attack, not(same(victim, source)))] });
const suitActive = active(arcaneSuit, bearer);
const guardianSuit = buff({ id: "armorer-guardian", name: "Страж", needs: [suitActive],
    mods: [weapon([thunderGauntlets], { as: [blows.simple, blows.meleeWeapon], type: thunder, die: d(1, 8), ability: int, proficient: true }, armorOnMaker, freeHands(1))],
    parts: [
        { name: "Отвлечь", how: auto, by: source, on: on.hit(source, anyone, armHas(thunderGauntlets), not(isObject(victim))), needs: [armorOnMaker],
            at: at(victim), do: [apply(distractedByThunder, untilNextStart(source), { source })] },
        { name: "Защитное поле", how: bonus, by: source, needs: [armorOnMaker], cost: [uses(prof, "long")],
            do: [tempHp(level(artificer), source, { lasts: asLong(armorOnMaker) })] },
    ] });
const infiltratorSuit = buff({ id: "armorer-infiltrator", name: "Лазутчик", needs: [suitActive],
    mods: [weapon([lightningLauncher], { as: [blows.simple, blows.rangedWeapon], range: [90, 300], type: lightning, die: d(1, 6), ability: int, proficient: true }, armorOnMaker),
        speed(5, "walk", armorOnMaker), adv(stats.check(skills.stealth), armorOnMaker)], parts: [
        { name: "Усилить молнию", how: auto, by: source, on: on.hit(source, anyone, armHas(lightningLauncher)), cost: [oncePerTurn], needs: [armorOnMaker],
            do: [bendDamage({ add: d(1, 6), type: lightning })] },
    ] });
const suitModel = choice("armorer-armor-model", "Модель доспеха", [guardianSuit, infiltratorSuit]);
/** Доспех, который мастер уже сделал магическим дома: в листе записаны сам доспех и его модель. */
export const fileSuit = { base: arcaneSuit, models: { guardian: guardianSuit, infiltrator: infiltratorSuit }, from: { sub: sub.armorer, level: 3 } };
export const armorerArmorModel = skill({ id: "armorer-armor-model", name: "Модель доспеха", from: { sub: sub.armorer, level: 3 }, source: { book: books.tce, page: 19 } }, [
    passive("Модель", [tune(arcaneSuit, { parts: [
                { name: "Выбрать модель", how: auto, by: source, on: on.applied(bearer), at: at(bearer), choose: [suitModel], do: [apply(suitModel, forever, { source })] },
                { name: "Сменить модель", how: free, by: source, on: [on.shortRest(source), on.longRest(source)], needs: [holds(source, tools.smithsTools)],
                    at: at(bearer), choose: [suitModel], do: [end([guardianSuit, infiltratorSuit]), apply(suitModel, forever, { source })] },
            ] })]),
]);
// ── Инфузии. Общий предел из таблицы изобретателя, TCE, с. 10, 13 ──
export const infusedItems = pool("artificer-infuse-item", "Инфузированные предметы", byLevel(artificer, { 2: 2, 6: 3, 10: 4 }), "never");
const infused = { single: true, limit: infusedItems, nature: "magic" };
const attunedInfusion = { ...infused, attune: true };
const infuse = (what, at, ...choose) => ({
    name: "Инфузировать", how: free, on: on.longRest(me), at, choose, do: [apply(what, forever)],
});
const infusionWeapon = (...needs) => object("touch", "weapon", { mundane: true, if: [suitableWeapon, ...needs] });
const infusionArmor = object("touch", "armor", { mundane: true });
const infusedShield = object("touch", "shield", { mundane: true });
const wornAndAttuned = both(wornBy(holder), attunedBy(holder));
const heldAndAttuned = both(heldInHandBy(holder), attunedBy(holder));
const imbuedWeapon = (bonus, ...needs) => weapon("any", { magical: true, attack: bonus, damage: bonus }, withThis, ...needs);
const refill = (charges, sides) => ({
    name: "Вернуть заряды", how: auto, on: on.dawn(bearer), do: [gain(charges, d(1, sides), undefined, bearer)],
});
const returningArm = buff({ ...infused, id: "infusion-returning-weapon", name: "Возвращающееся оружие", mods: [imbuedWeapon(1)],
    parts: [{ name: "Вернуться в руку", how: auto, on: on.struck(anyone, anyone, blowIs(blows.ranged), withThis), do: [itemStep("call", "this", { to: actor })] }] });
export const infusionReturningWeapon = skill({ id: "infusion-returning-weapon", name: "Возвращающееся оружие", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 20 } }, [infuse(returningArm, infusionWeapon(armHas(props.thrown)))]);
const strengthCharges = pool("infusion-armor-of-magical-strength", "Доспех магической силы", 6, "never");
const strengthArmor = buff({ ...attunedInfusion, id: "infusion-armor-of-magical-strength", name: "Доспех магической силы", parts: [
        refill(strengthCharges, 6),
        { name: "Усилить бросок", how: free, by: holder, on: [on.check(holder, checkOf(str)), on.save(holder, saveOf(str))], needs: [wornAndAttuned],
            cost: [spend(strengthCharges)], do: [bendRoll({ add: mod(int, source) })] },
        { name: "Устоять", how: reaction, by: holder, on: on.applying(anyone, holder, conditions.prone), needs: [wornAndAttuned],
            cost: [spend(strengthCharges)], do: [stop("effect")] },
    ] });
export const infusionArmorOfMagicalStrength = skill({ id: "infusion-armor-of-magical-strength", name: "Доспех магической силы", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 21 } }, [infuse(strengthArmor, infusionArmor)]);
const armorResistance = choice("infusion-resistant-armor", "Сопротивление", [acid, cold, fire, force, lightning, necrotic, poison, psychic, radiant, thunder]);
const resistantArmor = buff({ ...attunedInfusion, id: "infusion-resistant-armor", name: "Доспех сопротивления", mods: [resist(armorResistance, wornAndAttuned)] });
export const infusionResistantArmor = skill({ id: "infusion-resistant-armor", name: "Доспех сопротивления", from: { cls: artificer, level: 6, selected: true }, source: { book: books.tce, page: 21 } }, [infuse(resistantArmor, infusionArmor, armorResistance)]);
const radiantCharges = pool("infusion-radiant-weapon", "Излучающее свет оружие", 4, "never");
const radiantGlow = buff({ id: "infusion-radiant-weapon-light", name: "Свет оружия", mods: [light(30, 30)] });
const radiantArm = buff({ ...attunedInfusion, id: "infusion-radiant-weapon", name: "Излучающее свет оружие", mods: [imbuedWeapon(1, heldAndAttuned)], parts: [
        refill(radiantCharges, 4),
        { name: "Погасить свет", how: auto, on: on.ended(bearer), do: [end([radiantGlow], { to: bearer })] },
        { name: "Свет оружия", how: bonus, by: holder, needs: [heldAndAttuned], at: at(bearer),
            do: [when([active(radiantGlow, bearer)], [end([radiantGlow])], [apply(radiantGlow, forever)])] },
        { name: "Ослепить", how: reaction, by: holder, on: on.hit(other, holder), needs: [heldAndAttuned], cost: [spend(radiantCharges)],
            at: at(actor), check: save(con, of("spellDc", source), { against: [conditions.blinded] }), do: [apply(conditions.blinded, untilNextEnd(actor))] },
    ] });
export const infusionRadiantWeapon = skill({ id: "infusion-radiant-weapon", name: "Излучающее свет оружие", from: { cls: artificer, level: 6, selected: true }, source: { book: books.tce, page: 21 } }, [infuse(radiantArm, infusionWeapon())]);
const spellRing = buff({ ...attunedInfusion, id: "infusion-spell-refueling-ring", name: "Кольцо восстановления заклинаний", parts: [
        { name: "Вернуть ячейку", how: action, by: holder, needs: [wornAndAttuned], cost: [uses(1, "dawn")], do: [gain("slot", 1, 3, holder)] },
    ] });
export const infusionSpellRefuelingRing = skill({ id: "infusion-spell-refueling-ring", name: "Кольцо восстановления заклинаний", from: { cls: artificer, level: 6, selected: true }, source: { book: books.tce, page: 21 } }, [infuse(spellRing, object("touch", "ring", { mundane: true }))]);
const repulsionCharges = pool("infusion-repulsion-shield", "Отталкивающий щит", 4, "never");
const repulsionShield = buff({ ...attunedInfusion, id: "infusion-repulsion-shield", name: "Отталкивающий щит", mods: [num(stats.ac, 1, wornAndAttuned)], parts: [
        refill(repulsionCharges, 4),
        { name: "Оттолкнуть", how: reaction, by: holder, on: on.hit(other, holder, blowIs(blows.weapon)), needs: [wornAndAttuned],
            cost: [spend(repulsionCharges)], at: at(actor), do: [move("push", 15, { of: holder })] },
    ] });
export const infusionRepulsionShield = skill({ id: "infusion-repulsion-shield", name: "Отталкивающий щит", from: { cls: artificer, level: 6, selected: true }, source: { book: books.tce, page: 22 } }, [infuse(repulsionShield, infusedShield)]);
// Созданный при выстреле боеприпас существует только для этого удара и не попадает в инвентарь.
const repeatingShot = buff({ ...attunedInfusion, id: "infusion-repeating-shot", name: "Повторный выстрел", mods: [
        imbuedWeapon(1, heldAndAttuned, blowIs(blows.ranged)), ignore("loading", heldAndAttuned, withThis), ignore("ammo", heldAndAttuned, withThis),
    ] });
export const infusionRepeatingShot = skill({ id: "infusion-repeating-shot", name: "Повторный выстрел", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 22 } }, [infuse(repeatingShot, infusionWeapon(armHas(props.ammunition)))]);
const windingBoots = buff({ ...attunedInfusion, id: "infusion-boots-of-the-winding-path", name: "Сапоги извилистого пути", parts: [
        { name: "Вернуться", how: bonus, by: holder, needs: [wornAndAttuned], at: point(15, { of: holder, free: true, sees: true, if: [visitedThisTurn(target)] }),
            do: [move("teleport", 15, { to: holder })] },
    ] });
export const infusionBootsOfTheWindingPath = skill({ id: "infusion-boots-of-the-winding-path", name: "Сапоги извилистого пути", from: { cls: artificer, level: 6, selected: true }, source: { book: books.tce, page: 23 } }, [infuse(windingBoots, object("touch", "boots", { mundane: true }))]);
export const homunculusServant = being({ id: "infusion-homunculus-servant", name: "Слуга-гомункул", size: sizes.tiny, type: types.construct,
    ac: 13, hp: sum(1, mod(int), level(artificer)), speed: { walk: 20, fly: 30 }, scores: [4, 15, 12, 10, 10, 7],
    mods: [...constructDefenses, evade(dex)], parts: [
        constructOrder, mendConstruct(me),
        { name: "Силовой удар", how: action, at: creature(30, other), check: attack("ranged", "spell", { castingBy: master }),
            do: [damage(sum(d(1, 4), prof), force)] },
        { name: "Канал магии", how: reaction, on: on.cast(master, spellIs({ range: "touch" })), needs: [within(120, master)], do: [bendSpell({ fromPlace: me })] },
    ] });
const homunculusHeart = buff({ ...infused, id: "infusion-homunculus-heart", name: "Сердце гомункула",
    ends: [on.died(source), on.died(summoned)], parts: [
        { name: "Оживить", how: auto, by: source, on: on.applied(bearer), at: at(bearer), do: [summon(homunculusServant, { ...artificerCompanion, near: bearer })] },
        { name: "Оставить сердце", how: auto, by: source, on: on.ended(bearer), do: [move("beside", "any", { to: bearer, near: summoned }), dismiss(homunculusServant)] },
    ] });
export const infusionHomunculusServant = skill({ id: "infusion-homunculus-servant", name: "Слуга-гомункул", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 23 } }, [
    infuse(homunculusHeart, eitherAt(object("touch", "gem", { minGold: 100, mundane: true }), object("touch", "crystal", { minGold: 100, mundane: true }))),
]);
const enhancement = byLevel(artificer, { 2: 1, 10: 2 });
const enhancedArmor = buff({ ...infused, id: "infusion-enhanced-defense", name: "Улучшенная защита", mods: [num(stats.ac, enhancement, wornBy(holder))] });
export const infusionEnhancedDefense = skill({ id: "infusion-enhanced-defense", name: "Улучшенная защита", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 23 } }, [infuse(enhancedArmor, eitherAt(infusionArmor, infusedShield))]);
const enhancedFocus = buff({ ...attunedInfusion, id: "infusion-enhanced-arcane-focus", name: "Улучшенная магическая фокусировка", mods: [
        num(stats.spellAttack, enhancement, heldAndAttuned), ignore("halfCover", heldAndAttuned, blowIs(blows.spell)),
    ] });
export const infusionEnhancedArcaneFocus = skill({ id: "infusion-enhanced-arcane-focus", name: "Улучшенная магическая фокусировка", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 23 } }, [infuse(enhancedFocus, rodStaffOrWand(true))]);
const enhancedArm = buff({ ...infused, id: "infusion-enhanced-weapon", name: "Улучшенное оружие", mods: [imbuedWeapon(enhancement)] });
export const infusionEnhancedWeapon = skill({ id: "infusion-enhanced-weapon", name: "Улучшенное оружие", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 23 } }, [infuse(enhancedArm, infusionWeapon())]);
const mindCharges = pool("infusion-mind-sharpener", "Усилитель разума", 4, "never");
const mindSharpener = buff({ ...infused, id: "infusion-mind-sharpener", name: "Усилитель разума", parts: [
        refill(mindCharges, 4),
        { name: "Удержать концентрацию", how: reaction, by: holder, on: on.saveFailed(holder, concentrationSave, saveOf(con)), needs: [wornBy(holder)],
            cost: [spend(mindCharges)], do: [bendRoll({ becomes: "success" })] },
    ] });
export const infusionMindSharpener = skill({ id: "infusion-mind-sharpener", name: "Усилитель разума", from: { cls: artificer, level: 2, selected: true }, source: { book: books.tce, page: 23 } }, [infuse(mindSharpener, eitherAt(infusionArmor, object("touch", "robe", { mundane: true })))]);
const awareHelm = buff({ ...attunedInfusion, id: "infusion-helm-of-awareness", name: "Шлем осведомлённости",
    mods: [adv(stats.initiative, wornAndAttuned), immuneTo("surprise", wornAndAttuned, able(holder))] });
export const infusionHelmOfAwareness = skill({ id: "infusion-helm-of-awareness", name: "Шлем осведомлённости", from: { cls: artificer, level: 10, selected: true }, source: { book: books.tce, page: 23 } }, [infuse(awareHelm, object("touch", "helm", { mundane: true }))]);
