// Заклинания 3 круга.
import { above, acid, action, active, actor, acts, adv, again, airborne, anchored, any, anyone, apply, area, armHas, around, at, attack, attacked, attacks, attempt, audible, auto, away, ban, bearer, being, bendDamage, bendRoll, bendSpell, beside, bestiary, blowIs, blows, bludgeoning, bodiless, bonus, books, both, breathes, buff, bySlot, castMod, cha, chance, choice, clear, cold, con, concentrating, concentration, conditions, cone, control, costly, coveredObject, creature, crosses, cube, cylinder, d, damage, damageIs, dark, debuff, dex, diedWithin, difficult, dis, each, eitherAt, end, endThis, everyoneIn, exhaustion, feet, fire, firstTime, foe, force, forever, free, friends, from, fromBook, gain, gains, ghost, ground, half, has, heal, healMax, hears, heldInHandBy, holding, hours, ignore, immuneDamage, immuneTo, inInventory, inside, int, isImmune, isKind, isSide, isType, isTypeOf, item, itemStep, kill, kinds, later, light, lightning, line, lit, long, lose, magicDamage, magical, master, me, mine, minutes, move, movedBy, myTurn, necrotic, not, num, object, obscured, of, on, onPlane, oneAttack, oneOf, option, order, other, passive, pause, pickOne, picked, piercing, place, point, poison, pool, poolIs, props, psychic, radiant, reaction, reactionOf, resist, revive, rounds, same, save, saveEnds, say, schools, sees, sense, sightUpTo, sizeFrom, sizeUpTo, sizeVs, sizes, skills, slashing, slot, sooner, source, speed, speedSet, speedTimes, spell, spellCard, spellDc, spellIs, spend, sphere, square, stats, stop, str, sum, summon, summoned, table, target, tell, test, thunder, times, turnOf, types, under, underwater, unseen, untilLongRest, untilNextEnd, untilNextStart, untilTurnEnd, uses, victim, wall, waterWalk, weapon, when, whileSpell, willing, wis, withThis, within, worn, zone } from "../kit/index.js";
import { entangle } from "./level1.js";
// Договорённость этого файла. Части в списке заклинания — способы его наложить. Всё, что доступно потом, лежит в эффекте, месте или призванном.
// В частях призванного me — оно само, master — заклинатель, а spellDc и атака заклинанием — заклинателя. order() без списка — любое действие и перемещение.
// ── Чары на разум ──
const hypnotized = debuff({ id: "hypnotic-pattern", name: "Заворожён узором", with: [conditions.charmed], also: [conditions.incapacitated], mods: [speedSet(0)],
    needs: [active(conditions.charmed, bearer)], ends: [on.hurt(bearer)], parts: [
        { name: "Встряхнуть", how: action, helpers: 5, do: [endThis] },
    ] });
export const hypnoticPattern = spell({ id: "hypnotic-pattern", name: "Гипнотический узор", level: 3, school: schools.illusion, cast: action, components: ["s", "m"], concentration: true, source: { book: books.phb, page: 219 } }, [{ name: "Наложить", how: action, at: area(cube(30), 120, anyone, { if: [not(active(conditions.blinded, target))] }), check: save(wis, spellDc),
        do: [apply(hypnotized, concentration(minutes(1)))] }]);
const slowedSpell = debuff({ id: "slow-spell", name: "Вязнущее заклинание", parts: [{ name: "Завершить заклинание", how: action, ready: "release" }] });
const slowed = debuff({ id: "slow", name: "Замедлен", mods: [speedTimes(0.5), num(stats.ac, -2), num(stats.save(dex), -2), ban(["reaction"]), oneOf("action", "bonus"),
        ban(["attack"], undefined, turnOf(bearer), attacked(bearer, anyone))], // вторая атака за свой ход запрещена
    parts: [
        { name: "Заклинание вязнет", how: auto, on: on.cast(bearer, spellIs({ time: "action" })), check: chance(d(1, 20), 11), do: [bendSpell({ delay: true }), apply(slowedSpell, untilNextEnd(bearer), { to: bearer })] },
        saveEnds(save(wis, spellDc), on.turnEnd(bearer)),
    ] });
export const slow = spell({ id: "slow", name: "Замедление", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 225 } }, [{ name: "Наложить", how: action, at: area(cube(40), 120, anyone, { count: 6 }), check: save(wis, spellDc), do: [apply(slowed, concentration(minutes(1)))] }]);
const fearStricken = debuff({ id: "fear", name: "В ужасе", with: [conditions.frightened], needs: [active(conditions.frightened, bearer)],
    mods: [control("rule", { of: source, steps: [again(acts.dash, { who: bearer }), move("flee", "speed", { to: bearer, of: source })] })],
    parts: [saveEnds(save(wis, spellDc), on.turnEnd(bearer, not(sees(bearer, source))))] });
export const fear = spell({ id: "fear", name: "Ужас", level: 3, school: schools.illusion, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 284 } }, [{ name: "Наложить", how: action, at: area(cone(30), "self", other), check: save(wis, spellDc), do: [itemStep("drop", "held"), apply(fearStricken, concentration(minutes(1)))] }]);
const enemiesEverywhere = debuff({ id: "enemies-abound", name: "Вокруг одни враги",
    mods: [control("random", { steps: [stop("act", { redirect: creature("any", anyone, { sees: true, random: true }) })] })], // случай решает только цель, остальное существо выбирает само
    parts: [
        { name: "Обязан ударить вслед", how: auto, on: on.leavesReach(anyone, bearer), needs: [sees(bearer, actor)], cost: [reactionOf(bearer)], do: [again(acts.opportunity, { who: bearer, at: at(actor) })] },
        saveEnds(save(int, spellDc), on.hurt(bearer)),
    ] });
export const enemiesAbound = spell({ id: "enemies-abound", name: "Изобилие врагов", level: 3, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 151 } }, [{ name: "Наложить", how: action, at: creature(120, other, { sees: true }),
        check: save(int, spellDc, { passes: [isImmune(target, conditions.frightened)] }), do: [apply(enemiesEverywhere, concentration(minutes(1)))] }]);
// ── Призванные ──
const undeadService = buff({ id: "animate-dead", name: "Служит заклинателю", mods: [control("player", { of: source })] }); // через 24 часа нежить остаётся, но решает за неё ГМ
const undeadMaster = buff({ id: "animate-dead-master", name: "Власть над нежитью", parts: [{ name: "Приказ", how: bonus, needs: [within(60, summoned)], at: at(summoned), do: [order()] }] });
const undeadRise = { fromTarget: true, idle: "defend", turn: "own", under: "gm", near: target };
export const animateDead = spell({ id: "animate-dead", name: "Восставший труп", level: 3, school: schools.necromancy, cast: long(minutes(1)), components: ["v", "s", "m"], source: { book: books.phb, page: 217 } }, [
    { name: "Поднять", how: long(minutes(1)), at: object(10, "corpse", { count: sum(1, above(3, 2)), if: [isType(target, types.humanoid), sizeFrom(target, sizes.small), sizeUpTo(target, sizes.medium)] }), do: [
            pickOne({ option: option("animate-dead-bones", "Груда костей: скелет"), do: [summon(bestiary.skeleton, undeadRise)] }, { option: option("animate-dead-corpse", "Труп: зомби"), do: [summon(bestiary.zombie, undeadRise)] }),
            apply(undeadService, hours(24), { to: summoned }), apply(undeadMaster, hours(24), { to: me })
        ] },
    { name: "Продлить власть", how: long(minutes(1)), at: creature(10, anyone, { count: sum(4, above(3, 2)), if: [mine(undeadService)] }), do: [apply(undeadService, hours(24)), apply(undeadMaster, hours(24), { to: me })] },
]);
const tinyServantBody = being({ id: "tiny-servant", name: "Крошечный слуга", size: sizes.tiny, type: types.construct, ac: 15, hp: 10, speed: { walk: 30, climb: 30 }, parts: [
        { name: "Удар", how: action, at: creature(5, other), check: attack("melee", "unarmed", { total: 5 }), do: [damage(5, bludgeoning)] },
    ] });
const tinyServantThing = buff({ id: "tiny-servant", name: "Ожил", parts: [
        { name: "Снова предмет", how: auto, on: on.dropped(summoned), do: [kill("destroyed", summoned), damage(of("overkill"), "blow", { to: bearer })] },
    ] });
const tinyServantMaster = buff({ id: "tiny-servant-master", name: "Хозяин слуг", parts: [{ name: "Приказ", how: bonus, needs: [within(120, summoned)], at: at(summoned), do: [order()] }] });
export const tinyServant = spell({ id: "tiny-servant", name: "Крошечный слуга", level: 3, school: schools.transmutation, cast: long(minutes(1)), components: ["v", "s"], source: { book: books.xge, page: 153 } }, [{ name: "Оживить", how: long(minutes(1)),
        at: object("touch", "any", { count: sum(1, above(3, 2)), if: [sizeUpTo(target, sizes.tiny), not(magical(target)), not(worn(target)), not(inInventory(target)), not(anchored(target))] }),
        do: [summon(tinyServantBody, { lasts: hours(8), idle: "defend", turn: "own", under: "me", near: target }), apply(tinyServantThing, hours(8)), apply(tinyServantMaster, hours(8), { to: me })] }]);
const phantomFading = buff({ id: "phantom-steed-fading", name: "Тает", parts: [{ name: "Исчезнуть", how: auto, on: on.ended(bearer), do: [kill("destroyed", bearer)] }] });
const phantomBond = buff({ id: "phantom-steed", name: "Призрачный скакун", mods: [speedSet(100, "walk")], ends: [on.hurt(bearer)], parts: [
        { name: "Развеять", how: action, by: source, do: [endThis] },
        { name: "Таять", how: auto, on: on.ended(bearer), do: [apply(phantomFading, minutes(1), { to: bearer })] }, // минута всаднику, чтобы спешиться
    ] });
export const phantomSteed = spell({ id: "phantom-steed", name: "Призрачный скакун", level: 3, school: schools.illusion, cast: long(minutes(1)), components: ["v", "s"], ritual: true, source: { book: books.phb, page: 267 } }, [{ name: "Призвать", how: long(minutes(1)), at: point(30, { free: true }), do: [
            summon(bestiary.ridingHorse, { idle: "nothing", turn: "none", under: "me", near: target }), // ходит под всадником, а всадником может быть любой, кого вы пустите
            apply(phantomBond, hours(1), { to: summoned }),
            tell("В дороге скакун проходит 10 миль в час, быстрым шагом 13. Сбруя исчезает, если унести её дальше 10 футов от него")
        ] }]);
const undeadSpirit = { size: sizes.medium, type: types.undead, ac: sum(11, slot), scores: [12, 16, 15, 4, 10, 9],
    mods: [immuneDamage([necrotic, poison]), immuneTo([conditions.frightened, exhaustion, conditions.poisoned, conditions.paralyzed]), sense("darkvision", 60)] };
const undeadSpiritParts = [
    { name: "Приказ", how: free, by: master, needs: [turnOf(master), hears(me, master)], do: [order()] },
    passive("Мультиатака", [attacks(half(slot))]),
    { name: "Исчезнуть", how: auto, on: on.dropped(me), do: [kill("destroyed", me)] },
];
const undeadGhostly = being({ ...undeadSpirit, id: "undead-spirit-ghostly", name: "Призрачный дух", hp: sum(30, above(3, 10)), speed: { walk: 30, fly: 40, hover: 40 }, parts: [...undeadSpiritParts,
        passive("Бестелесное перемещение", [ghost]),
        // Стоит на свободном месте — сдвиг ноль футов и урона нет
        { name: "Вытолкнут из предмета", how: auto, on: on.turnEnd(me), do: [move("beside", "any", { to: me, near: me }), damage(d(times(of("feetMoved"), 1 / 5), 10), force, { to: me })] },
        { name: "Смертельное прикосновение", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"),
            do: [damage(sum(d(1, 8), 3, slot), necrotic), attempt(save(wis, spellDc), [apply(conditions.frightened, untilNextEnd(target))])] },
    ] });
const undeadPutrid = being({ ...undeadSpirit, id: "undead-spirit-putrid", name: "Гнилой дух", hp: sum(30, above(3, 10)), speed: { walk: 30 }, parts: [...undeadSpiritParts,
        { name: "Гнойная аура", how: auto, on: on.turnStart(other, within(5, victim, me), not(same(victim, master))), at: at(victim), check: save(con, spellDc), do: [apply(conditions.poisoned, untilNextStart(target))] },
        { name: "Гниющие когти", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"),
            do: [damage(sum(d(1, 6), 3, slot), slashing), when([active(conditions.poisoned, target)], [attempt(save(con, spellDc), [apply(conditions.paralyzed, untilNextEnd(target))])])] },
    ] });
const undeadSkeletal = being({ ...undeadSpirit, id: "undead-spirit-skeletal", name: "Скелетный дух", hp: sum(20, above(3, 10)), speed: { walk: 30 }, parts: [...undeadSpiritParts,
        { name: "Могильный снаряд", how: free, cost: [oneAttack], at: creature(150, other), check: attack("ranged", "spell"), do: [damage(sum(d(2, 4), 3, slot), necrotic)] },
    ] });
const spiritCall = { lasts: concentration(hours(1)), idle: "dodge", turn: "afterMe", under: "me", near: target };
export const summonUndead = spell({ id: "summon-undead", name: "Призыв духа нежити", level: 3, school: schools.necromancy, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 300 }, source: { book: books.tce, page: 112 } }, [{ name: "Призвать", how: action, at: point(90, { free: true, sees: true }), do: [pickOne({ option: option("undead-ghostly", "Призрачный"), do: [summon(undeadGhostly, spiritCall)] }, { option: option("undead-putrid", "Гнилой"), do: [summon(undeadPutrid, spiritCall)] }, { option: option("undead-skeletal", "Скелетный"), do: [summon(undeadSkeletal, spiritCall)] })] }]);
const shadowFury = option("shadow-fury", "Ярость"), shadowDespair = option("shadow-despair", "Уныние"), shadowFear = option("shadow-fear", "Страх");
const shadowEmotion = choice("summon-shadowspawn", "Эмоция духа", [shadowFury, shadowDespair, shadowFear]);
const shadowGrief = debuff({ id: "summon-shadowspawn-grief", name: "Тяжесть печали", mods: [speed(-20, "all")] });
const shadowScared = debuff({ id: "summon-shadowspawn-scream", name: "Испуган криком", with: [conditions.frightened], parts: [saveEnds(save(wis, spellDc), on.turnEnd(bearer))] });
const shadowSpirit = being({ id: "shadow-spirit", name: "Дух тени", size: sizes.medium, type: types.monstrosity, ac: sum(11, slot), hp: sum(35, above(3, 15)), speed: { walk: 40 }, scores: [13, 16, 15, 4, 10, 16],
    mods: [resist([necrotic]), immuneTo([conditions.frightened]), sense("darkvision", 120)], parts: [
        { name: "Приказ", how: free, by: master, needs: [turnOf(master), hears(me, master)], do: [order()] },
        passive("Мультиатака", [attacks(half(slot))]),
        passive("Безумный ужас", [adv(stats.attack, active(conditions.frightened, target))], picked(shadowEmotion, shadowFury)),
        { name: "Тяжесть печали", how: auto, on: on.turnStart(other, within(5, victim, me), not(same(victim, master))), needs: [picked(shadowEmotion, shadowDespair)], at: at(victim), do: [apply(shadowGrief, untilNextStart(target))] },
        { name: "Леденящее растерзание", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"), do: [damage(sum(d(1, 12), 3, slot), cold)] },
        { name: "Ужасающий крик", how: action, cost: [uses(1, "long")], at: around(30, other), check: save(wis, spellDc), do: [apply(shadowScared, minutes(1))] },
        { name: "Скрытность в тени", how: bonus, needs: [picked(shadowEmotion, shadowFear), lit(me, "dim", "dark")], do: [again(acts.hide)] },
        { name: "Исчезнуть", how: auto, on: on.dropped(me), do: [kill("destroyed", me)] },
    ] });
export const summonShadowspawn = spell({ id: "summon-shadowspawn", name: "Призыв духа тени", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 300 }, source: { book: books.tce, page: 113 } }, [{ name: "Призвать", how: action, choose: [shadowEmotion], at: point(90, { free: true, sees: true }), do: [summon(shadowSpirit, spiritCall)] }]);
const feyFuming = option("fey-fuming", "Сердитое"), feyMirthful = option("fey-mirthful", "Довольное"), feyTricksy = option("fey-tricksy", "Лукавое");
const feyMood = choice("summon-fey", "Настроение духа", [feyFuming, feyMirthful, feyTricksy]);
const feyAngry = buff({ id: "summon-fey-fuming", name: "Сердитый шаг", mods: [adv(stats.attack)], ends: [on.attackRolled(bearer, anyone)] });
const feyCharmed = debuff({ id: "summon-fey-mirthful", name: "Очарован феей", with: [conditions.charmed], mods: [ban(["attack"], master)], needs: [active(conditions.charmed, bearer)], ends: [on.hurt(bearer)] }); // очарован и феей, и заклинателем
const feyDarkness = zone({ id: "summon-fey-tricksy", name: "Тьма феи", shape: cube(5), mods: [dark(true)] });
const feySpirit = being({ id: "fey-spirit", name: "Дух феи", size: sizes.small, type: types.fey, ac: sum(12, slot), hp: sum(30, above(3, 10)), speed: { walk: 40 }, scores: [13, 16, 14, 14, 11, 16],
    mods: [immuneTo([conditions.charmed]), sense("darkvision", 60)], parts: [
        { name: "Приказ", how: free, by: master, needs: [turnOf(master), hears(me, master)], do: [order()] },
        passive("Мультиатака", [attacks(half(slot))]),
        { name: "Короткий меч", how: free, cost: [oneAttack], at: creature(5, other), check: attack("melee", "spell"), do: [damage(sum(d(1, 6), 3, slot), piercing), damage(d(1, 6), force)] },
        { name: "Фейский шаг", how: bonus, at: point(30, { free: true, sees: true }), do: [move("teleport", 30, { to: me }),
                when([picked(feyMood, feyFuming)], [apply(feyAngry, untilTurnEnd(me), { to: me })]),
                when([picked(feyMood, feyMirthful)], [attempt(save(wis, spellDc), [apply(feyCharmed, minutes(1))], undefined, { at: creature(10, other, { sees: true }) })]),
                when([picked(feyMood, feyTricksy)], [place(feyDarkness, { lasts: untilNextEnd(me), range: 5 })])] },
        { name: "Исчезнуть", how: auto, on: on.dropped(me), do: [kill("destroyed", me)] },
    ] });
export const summonFey = spell({ id: "summon-fey", name: "Призыв духа феи", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { gold: 300 }, source: { book: books.tce, page: 114 } }, [{ name: "Призвать", how: action, choose: [feyMood], at: point(90, { free: true, sees: true }), do: [summon(feySpirit, spiritCall)] }]);
const conjuredHerd = buff({ id: "conjure-animals", name: "Призванные звери", parts: [
        { name: "Приказ", how: free, needs: [myTurn, hears(summoned, me)], at: at(summoned), do: [order()] },
        { name: "Исчезнуть", how: auto, on: on.dropped(summoned), do: [kill("destroyed", summoned)] },
    ] });
const conjuredCall = { lasts: concentration(hours(1)), idle: "defend", asType: types.fey, turn: "own", under: "me", near: target }, conjuredTimes = sum(1, above(3, 1, 2)); // вдвое больше с ячейкой V круга
export const conjureAnimals = spell({ id: "conjure-animals", name: "Призыв животных", level: 3, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 264 } }, [{ name: "Призвать", how: action, at: point(60, { free: true, sees: true }), do: [pickOne({ option: option("conjure-one", "Один, опасность до 2"), do: [summon(fromBook({ types: [types.beast], maxCr: 2 }), { count: conjuredTimes, ...conjuredCall })] }, { option: option("conjure-two", "Два, опасность до 1"), do: [summon(fromBook({ types: [types.beast], maxCr: 1 }), { count: times(2, conjuredTimes), ...conjuredCall })] }, { option: option("conjure-four", "Четыре, опасность до 1/2"), do: [summon(fromBook({ types: [types.beast], maxCr: 0.5 }), { count: times(4, conjuredTimes), ...conjuredCall })] }, { option: option("conjure-eight", "Восемь, опасность до 1/4"), do: [summon(fromBook({ types: [types.beast], maxCr: 0.25 }), { count: times(8, conjuredTimes), ...conjuredCall })] }),
            apply(conjuredHerd, whileSpell, { to: me })] }]);
export const demonBlood = item("demon-blood", "Кровь гуманоида");
const demonCircle = zone({ id: "summon-lesser-demons", name: "Круг крови", shape: square(5), blocks: ["move"], lets: [not(same(target, summoned))] }); // не пускает только этих демонов; размер книга не даёт, лишь «вмещает вас»
const demonHorde = { lasts: concentration(hours(1)), idle: "attackNearest", turn: "own", under: "itself", hostile: true, near: target, also: [ban(["attack"], undefined, any(inside(demonCircle, target), isKind(target, kinds.demon)))] };
const demonTimes = sum(1, above(4, 1, 2)); // вдвое больше с ячейкой VI круга
const demonsGone = buff({ id: "summon-lesser-demons", name: "Демоны призваны", parts: [{ name: "Исчезнуть", how: auto, on: on.dropped(summoned), do: [kill("destroyed", summoned)] }] });
export const summonLesserDemons = spell({ id: "summon-lesser-demons", name: "Призыв низших демонов", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 161 } }, [{ name: "Призвать", how: action, at: point(60, { free: true, sees: true }), do: [
            pickOne({ option: option("demons-circle", "Начертить круг кровью"), do: [place(demonCircle, { lasts: whileSpell, around: me }), later(on.ended(anyone, demonCircle), itemStep("destroy", demonBlood, { to: me }))] }, { option: option("demons-no-circle", "Без круга"), do: [] }),
            table(d(1, 6), [
                { to: 2, name: "Два демона, опасность до 1", do: [summon(fromBook({ kinds: [kinds.demon], maxCr: 1, by: "gm" }), { count: times(2, demonTimes), ...demonHorde })] },
                { to: 4, name: "Четыре демона, опасность до 1/2", do: [summon(fromBook({ kinds: [kinds.demon], maxCr: 0.5, by: "gm" }), { count: times(4, demonTimes), ...demonHorde })] },
                { to: 6, name: "Восемь демонов, опасность до 1/4", do: [summon(fromBook({ kinds: [kinds.demon], maxCr: 0.25, by: "gm" }), { count: times(8, demonTimes), ...demonHorde })] }
            ]),
            apply(demonsGone, whileSpell, { to: me })
        ] }]);
// ── Усиления ──
const gasCloud = buff({ id: "gaseous-form", name: "Туманное облако", ends: [on.dropped(bearer)], mods: [speedSet(0), gains("fly", 10), gains("hover", 10), ignore("fall"), ignore("creatures"), waterWalk, // жидкость для облака твёрдая
        resist("all", not(magicDamage)), adv(stats.save(str)), adv(stats.save(dex)), adv(stats.save(con)), ban(["speak", "useItems", "dropItem", "attack", "cast"])] });
export const gaseousForm = spell({ id: "gaseous-form", name: "Газообразная форма", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 219 } }, [{ name: "Превратить", how: action, at: creature("touch", anyone, { if: [willing(target), not(bodiless(target))] }), do: [apply(gasCloud, concentration(hours(1)))] }]);
const energyKind = choice("protection-from-energy", "Вид урона", [acid, cold, fire, lightning, thunder]);
const energyWard = buff({ id: "protection-from-energy", name: "Защита от энергии", mods: [resist(energyKind)] });
export const protectionFromEnergy = spell({ id: "protection-from-energy", name: "Защита от энергии", level: 3, school: schools.abjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 227 } }, [{ name: "Защитить", how: action, choose: [energyKind], at: creature("touch", friends, { if: [willing(target)] }), do: [apply(energyWard, concentration(hours(1)))] }]);
const mindFortress = buff({ id: "intellect-fortress", name: "Крепость интеллекта", mods: [resist([psychic]), adv(stats.save(int)), adv(stats.save(wis)), adv(stats.save(cha))] });
export const intellectFortress = spell({ id: "intellect-fortress", name: "Крепость интеллекта", level: 3, school: schools.abjuration, cast: action, components: ["v"], concentration: true, source: { book: books.tce, page: 107 } }, [{ name: "Защитить", how: action, at: creature(30, friends, { count: sum(1, above(3, 1)), apart: 30, if: [willing(target)], sees: true }), do: [apply(mindFortress, concentration(hours(1)))] }]);
const beaconHope = buff({ id: "beacon-of-hope", name: "Маяк надежды", mods: [adv(stats.save(wis)), adv(stats.death), healMax] });
export const beaconOfHope = spell({ id: "beacon-of-hope", name: "Маяк надежды", level: 3, school: schools.abjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 237 } }, [{ name: "Наложить", how: action, at: around(30, anyone, { spare: "chosen" }), do: [apply(beaconHope, concentration(minutes(1)))] }]);
const meteors = pool("melfs-minute-meteors", "Метеоры", sum(6, above(3, 2)), "never");
// Каждый метеор взрывается в своей точке: своя область и свой спасбросок
const meteorBlast = attempt(save(dex, spellDc, { half: true }), [damage(d(2, 6), fire)], undefined, { at: area(sphere(5), 120, anyone) });
const meteorLaunch = [meteorBlast, when([poolIs(meteors, "left")], [pickOne({ option: option("meteor-second", "Пустить и второй"), do: [lose(meteors, 1, me), meteorBlast] }, { option: option("meteor-enough", "Хватит одного"), do: [] })])];
const meteorsAround = buff({ id: "melfs-minute-meteors", name: "Вокруг парят метеоры", needs: [poolIs(meteors, "left")], parts: [
        { name: "Пустить сразу", how: free, on: on.applied(me), cost: [spend(meteors)], do: meteorLaunch },
        { name: "Пустить метеоры", how: bonus, cost: [spend(meteors)], do: meteorLaunch },
    ] });
export const melfsMinuteMeteors = spell({ id: "melfs-minute-meteors", name: "Мельфовы маленькие метеоры", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 154 } }, [{ name: "Наложить", how: action, do: [gain(meteors, "all"), apply(meteorsAround, concentration(minutes(10)), { to: me })] }]);
const lightningArrowDamage = sum(d(4, 8), above(3, d(1, 8)));
const lightningArrowBurst = attempt(save(dex, spellDc, { half: true }), [damage(sum(d(2, 8), above(3, d(1, 8))), lightning)], undefined, { at: around(10, anyone, { of: victim }) });
const lightningArrowReady = buff({ id: "lightning-arrow", name: "Молниевая стрела", parts: [
        // Обычный урон снят целиком, вместо него молния. На промахе её половина
        { name: "Попал молнией", how: auto, on: on.damage(me, anyone, blowIs(blows.ranged, blows.weapon), not(from("this"))), do: [bendDamage({ none: true, add: lightningArrowDamage, type: lightning }), lightningArrowBurst, endThis] },
        { name: "Молния вскользь", how: auto, on: on.miss(me, anyone, blowIs(blows.ranged, blows.weapon)), do: [damage(half(lightningArrowDamage), lightning, { to: victim }), lightningArrowBurst, endThis] },
    ] });
export const lightningArrow = spell({ id: "lightning-arrow", name: "Молниевая стрела", level: 3, school: schools.transmutation, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 240 } }, [{ name: "Наложить", how: bonus, do: [apply(lightningArrowReady, concentration(minutes(1)), { to: me })] }]);
const smiteBlinded = debuff({ id: "blinding-smite-blind", name: "Ослеплён карой", with: [conditions.blinded], parts: [saveEnds(save(con, spellDc), on.turnEnd(bearer))] });
const blindingSmiteReady = buff({ id: "blinding-smite", name: "Ослепляющая кара", parts: [
        // Удар один, но заклинание держится дальше: от него зависит слепота
        { name: "Ослепляющий удар", how: auto, on: on.damage(me, anyone, blowIs(blows.melee, blows.weapon)), needs: [firstTime("effect")],
            do: [bendDamage({ add: d(3, 8), type: radiant }), attempt(save(con, spellDc), [apply(smiteBlinded, concentration(whileSpell))], undefined, { at: at(victim) }), endThis] },
    ] });
export const blindingSmite = spell({ id: "blinding-smite", name: "Ослепляющая кара", level: 3, school: schools.evocation, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 250 } }, [{ name: "Наложить", how: bonus, do: [apply(blindingSmiteReady, concentration(minutes(1)), { to: me })] }]);
const shroudKind = choice("spirit-shroud", "Вид урона", [radiant, necrotic, cold]);
const shroudWound = debuff({ id: "spirit-shroud-wound", name: "Раны не затягиваются", mods: [ban(["heal"])] });
const shroudDrag = debuff({ id: "spirit-shroud-drag", name: "Духи тормозят", mods: [speed(-10, "all")] });
const shrouded = buff({ id: "spirit-shroud", name: "Покров духа", parts: [
        { name: "Удар духов", how: auto, on: on.damage(me, other, any(blowIs(blows.melee), blowIs(blows.ranged)), within(10, victim, me)), do: [bendDamage({ add: sum(d(1, 8), above(3, d(1, 8), 2)), type: shroudKind }), apply(shroudWound, untilNextStart(me), { to: victim })] },
        { name: "Духи тормозят", how: free, on: on.turnStart(other, within(10, victim, me), sees(me, victim)), at: at(victim), do: [apply(shroudDrag, untilNextStart(me))] },
    ] });
export const spiritShroud = spell({ id: "spirit-shroud", name: "Покров духа", level: 3, school: schools.necromancy, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.tce, page: 107 } }, [{ name: "Наложить", how: bonus, choose: [shroudKind], do: [apply(shrouded, concentration(minutes(1)), { to: me })] }]);
const flying = buff({ id: "fly", name: "Летит", mods: [gains("fly", 60)], parts: [
        { name: "Падает", how: auto, on: on.ended(bearer), needs: [airborne(bearer)], do: [move("drop", "any", { to: bearer })] }, // урон от падения — общее правило
    ] });
export const fly = spell({ id: "fly", name: "Полёт", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 261 } }, [{ name: "Наложить", how: action, at: creature("touch", friends, { count: sum(1, above(3, 1)), if: [willing(target)] }), do: [apply(flying, concentration(minutes(10)))] }]);
const vampiricBite = { at: creature("touch", other), check: attack("melee", "spell"), do: [damage(sum(d(3, 6), above(3, d(1, 6))), necrotic), heal(half(of("dealt")), { to: me })] };
const vampiricHands = buff({ id: "vampiric-touch", name: "Прикосновение вампира", parts: [{ name: "Коснуться снова", how: action, ...vampiricBite }] });
export const vampiricTouch = spell({ id: "vampiric-touch", name: "Прикосновение вампира", level: 3, school: schools.necromancy, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 267 } }, [{ name: "Коснуться", how: action, ...vampiricBite, anyway: [apply(vampiricHands, concentration(minutes(1)), { to: me })] }]);
// ── Проклятия и оружие ──
const curseAbility = choice("bestow-curse-ability", "Характеристика", [str, dex, con, int, wis, cha]);
const curseWeak = option("curse-weak", "Помеха одной характеристике"), curseMiss = option("curse-miss", "Помеха атакам по вам"), curseIdle = option("curse-idle", "Теряет действия"), curseWounds = option("curse-wounds", "Лишний урон от вас"), curseOther = option("curse-other", "Другое, решает ГМ");
const curseNature = choice("bestow-curse", "Природа проклятия", [curseWeak, curseMiss, curseIdle, curseWounds, curseOther]);
export const cursed = debuff({ id: "bestow-curse", name: "Проклят", nature: "curse", mods: [
        dis(stats.check(curseAbility), picked(curseNature, curseWeak)), dis(stats.save(curseAbility), picked(curseNature, curseWeak)),
        dis(stats.attack, picked(curseNature, curseMiss), same(target, source)),
    ], parts: [
        { name: "Теряет действие", how: auto, on: on.turnStart(bearer), needs: [picked(curseNature, curseIdle)], at: at(bearer), check: save(wis, spellDc), do: [lose("action", 1, bearer)] },
        { name: "Лишний урон", how: auto, by: source, on: on.damage(source, bearer, any(blowIs(blows.melee), blowIs(blows.ranged), spellIs({}))), needs: [picked(curseNature, curseWounds)], do: [bendDamage({ add: d(1, 8), type: necrotic })] },
    ] });
export const bestowCurse = spell({ id: "bestow-curse", name: "Проклятие", level: 3, school: schools.necromancy, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 268 } }, [{ name: "Проклясть", how: action, choose: [curseNature, curseAbility], at: creature("touch", other), check: save(wis, spellDc), do: [
            apply(cursed, bySlot({ 3: concentration(minutes(1)), 4: concentration(minutes(10)), 5: hours(8) })),
            when([picked(curseNature, curseOther)], [tell("Действие проклятия назначает ГМ, не сильнее остальных четырёх")])
        ] }]);
const flameAmmo = pool("flame-arrows", "Горящие стрелы", sum(12, above(3, 2)), "never");
const flameQuiver = buff({ id: "flame-arrows", name: "Пылающие стрелы", needs: [poolIs(flameAmmo, "left")], parts: [
        { name: "Горящая стрела", how: auto, on: on.damage(bearer, anyone, blowIs(blows.ranged, blows.weapon), armHas(props.ammunition)), cost: [spend(flameAmmo)], do: [bendDamage({ add: d(1, 6), type: fire })] },
        { name: "Стрела погасла", how: auto, on: on.miss(bearer, anyone, blowIs(blows.ranged, blows.weapon), armHas(props.ammunition)), do: [lose(flameAmmo, 1, bearer)] },
    ] });
export const flameArrows = spell({ id: "flame-arrows", name: "Пылающие стрелы", level: 3, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 162 } }, [{ name: "Зажечь колчан", how: action, at: creature("touch", friends), do: [gain(flameAmmo, "all"), apply(flameQuiver, concentration(hours(1)))] }]); // цель — тот, у кого колчан
const weaponElement = choice("elemental-weapon", "Стихия", [thunder, acid, fire, cold, lightning]);
// Эффект висит на самом оружии: bearer — оно
const elementalBlade = buff({ id: "elemental-weapon", name: "Стихийное оружие", mods: [weapon("any", { magical: true, attack: sum(1, above(3, 1, 2)) })], parts: [
        { name: "Стихия", how: auto, on: on.damage(anyone, anyone, withThis), do: [bendDamage({ add: sum(d(1, 4), above(3, d(1, 4), 2)), type: weaponElement })] },
    ] });
export const elementalWeapon = spell({ id: "elemental-weapon", name: "Стихийное оружие", level: 3, school: schools.transmutation, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 280 } }, [{ name: "Наложить", how: action, choose: [weaponElement], at: object("touch", "weapon", { mundane: true, equipment: true }), do: [apply(elementalBlade, concentration(hours(1)))] }]);
// ── На союзников ──
const hasteLethargy = debuff({ id: "haste-end", name: "Вялость", mods: [speedSet(0), ban(["action", "move"])] });
export const hasted = buff({ id: "haste", name: "Ускорение", mods: [speedTimes(2), num(stats.ac, 2), adv(stats.save(dex))], parts: [
        { name: "Лишнее действие", how: free, needs: [turnOf(bearer)], cost: [uses(1, "ownTurn")], do: [again([acts.strike, acts.dash, acts.disengage, acts.hide, acts.useObject])] },
        { name: "Вялость", how: auto, on: on.ended(bearer), do: [apply(hasteLethargy, untilNextEnd(bearer), { to: bearer })] },
    ] });
export const haste = spell({ id: "haste", name: "Ускорение", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 285 } }, [{ name: "Ускорить", how: action, at: creature(30, friends, { if: [willing(target)], sees: true }), do: [apply(hasted, concentration(minutes(1)))] }]);
const liquidWalking = buff({ id: "water-walk", name: "Ходит по воде", mods: [waterWalk], parts: [
        { name: "Всплывает", how: auto, on: [on.applied(bearer), on.turnStart(bearer)], needs: [underwater(bearer)], do: [move("up", 60, { to: bearer })] }, // 60 футов за раунд
    ] });
export const waterWalkSpell = spell({ id: "water-walk", name: "Хождение по воде", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 287 } }, [{ name: "Наложить", how: action, at: creature(30, friends, { count: 10, if: [willing(target)], sees: true }), do: [apply(liquidWalking, hours(1))] }]);
const vitalityAura = buff({ id: "aura-of-vitality", name: "Аура живучести", parts: [{ name: "Лечить", how: bonus, at: creature(30, anyone), do: [heal(d(2, 6))] }] });
export const auraOfVitality = spell({ id: "aura-of-vitality", name: "Аура живучести", level: 3, school: schools.evocation, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 211 } }, [{ name: "Наложить", how: action, do: [apply(vitalityAura, concentration(minutes(1)), { to: me })] }]);
const crusaderAura = buff({ id: "crusaders-mantle", name: "Мантия крестоносца", parts: [
        { name: "Свет в ударе", how: auto, on: on.damage(anyone, anyone, blowIs(blows.weapon), within(30, actor, me), not(isSide(actor, foe))), do: [bendDamage({ add: d(1, 4), type: radiant })] },
    ] });
export const crusadersMantle = spell({ id: "crusaders-mantle", name: "Мантия крестоносца", level: 3, school: schools.evocation, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 237 } }, [{ name: "Наложить", how: action, do: [apply(crusaderAura, concentration(minutes(1)), { to: me })] }]);
const napRested = debuff({ id: "catnap-rested", name: "Уже дремал" });
const napping = buff({ id: "catnap", name: "Дремлет", with: [conditions.unconscious], ends: [on.hurt(bearer)], parts: [
        { name: "Встряхнуть или ударить", how: action, helpers: 5, do: [endThis] },
        { name: "Выспался", how: auto, on: on.passed(minutes(10)), do: [gain("shortRest"), apply(napRested, untilLongRest, { to: bearer })] },
    ] });
export const catnap = spell({ id: "catnap", name: "Дрёма", level: 3, school: schools.enchantment, cast: action, components: ["s", "m"], source: { book: books.xge, page: 149 } }, [{ name: "Усыпить", how: action, at: creature(30, friends, { count: sum(3, above(3, 1)), if: [willing(target), not(active(napRested, target))], sees: true }), do: [apply(napping, minutes(10))] }]);
const seemsDead = buff({ id: "feign-death", name: "Притворная смерть", with: [conditions.blinded, conditions.incapacitated], mods: [speedSet(0), resist("all", not(damageIs(psychic))), pause([conditions.poisoned, "disease", "poison"])], parts: [
        { name: "Снять касанием", how: action, by: source, needs: [within(5, source, bearer)], do: [endThis] },
    ] });
export const feignDeath = spell({ id: "feign-death", name: "Притворная смерть", level: 3, school: schools.necromancy, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 267 } }, [{ name: "Наложить", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(seemsDead, hours(1)), tell("При осмотре и для заклинаний, что узнают состояние, цель мертва")] }]);
export const massHealingWord = spell({ id: "mass-healing-word", name: "Множественное лечащее слово", level: 3, school: schools.evocation, cast: bonus, components: ["v"], source: { book: books.phb, page: 240 } }, [{ name: "Исцелить", how: bonus, at: creature(60, anyone, { count: 6, sees: true, if: [not(isType(target, types.undead, types.construct))] }), do: [heal(sum(d(1, 4), castMod, above(3, d(1, 4))))] }]);
export const lifeTransference = spell({ id: "life-transference", name: "Передача жизни", level: 3, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.xge, page: 158 } }, [{ name: "Отдать жизнь", how: action, at: creature(30, other, { sees: true }), do: [damage(sum(d(4, 8), above(3, d(1, 8))), necrotic, { to: me }), heal(times(of("dealt"), 2))] }]);
export const revivify = spell({ id: "revivify", name: "Возрождение", level: 3, school: schools.necromancy, cast: action, components: ["v", "s", "m"], material: { gold: 300, used: true }, source: { book: books.phb, page: 215 } }, [{ name: "Вернуть к жизни", how: action, at: creature("touch", anyone, { if: [diedWithin(target, minutes(1)), say("Умер не от старости")] }), do: [revive(1), tell("Отсутствующие части тела не отрастают")] }]);
// ── Стены, облака, круги ──
const frozenWater = zone({ id: "wall-of-water-ice", name: "Замёрзший участок", shape: wall(5, 5, 1), body: { ac: 5, hp: 15, per: "участок 5 на 5 футов" }, blocks: ["move", "shots"] }); // разбит — вода не возвращается
const waterWallNature = { mods: [difficult()], parts: [
        { name: "Помеха стрелкам", how: auto, on: on.attack(anyone, anyone, blowIs(blows.ranged, blows.weapon), crosses()), do: [bendRoll({ mode: "disadvantage" })] },
        { name: "Ослабить огонь", how: auto, on: on.damage(anyone, anyone, damageIs(fire), crosses()), do: [bendDamage({ half: true })] },
        { name: "Замёрзнуть", how: auto, on: on.casted(anyone, spellIs({ damage: [cold] }), crosses()), do: [clear("this", 5, { crossed: true, leaves: frozenWater, lasts: whileSpell })] },
    ] };
const waterWallLine = zone({ id: "wall-of-water", name: "Водяная стена", shape: wall(30, 10, 1), ...waterWallNature }), waterWallRing = zone({ id: "wall-of-water-ring", name: "Водяное кольцо", shape: wall(20, 20, 1, 20), ...waterWallNature });
export const wallOfWater = spell({ id: "wall-of-water", name: "Водяная стена", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 147 } }, [{ name: "Поставить стену", how: action, at: point(60, { sees: true, if: [ground("ground", target)] }), do: [pickOne({ option: option("water-line", "Стена 30 на 10 футов"), do: [place(waterWallLine, { lasts: concentration(minutes(10)) })] }, { option: option("water-ring", "Кольцо 20 футов"), do: [place(waterWallRing, { lasts: concentration(minutes(10)) })] })] }]);
const hadarVoid = zone({ id: "hunger-of-hadar", name: "Голод Хадара", shape: sphere(20), mods: [dark(true), difficult(), audible(30), has(conditions.blinded, inside("this", bearer, true))], parts: [
        { name: "Холод", how: auto, on: on.turnStart(anyone), at: at(victim), do: [damage(d(2, 6), cold)] },
        { name: "Кислота", how: auto, on: on.turnEnd(anyone), at: at(victim), check: save(dex, spellDc), do: [damage(d(2, 6), acid)] },
    ] });
export const hungerOfHadar = spell({ id: "hunger-of-hadar", name: "Голод Хадара", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 220 } }, [{ name: "Открыть врата", how: action, at: point(150), do: [place(hadarVoid, { lasts: concentration(minutes(1)) })] }]);
const daylightSphere = zone({ id: "daylight", name: "Дневной свет", shape: sphere(60), follows: target, mods: [light(60, 60, not(coveredObject(target)))], parts: [
        { name: "Рассеять тьму", how: auto, on: on.overlaps(), needs: [not(coveredObject(target))], do: [end("magicDark", { maxLevel: 3 })] },
    ] });
export const daylight = spell({ id: "daylight", name: "Дневной свет", level: 3, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 222 } }, [{ name: "Зажечь", how: action, at: eitherAt(point(60), object(0, "any", { if: [heldInHandBy(me)] }), object(60, "any", { if: [not(worn(target)), not(inInventory(target))] })), do: [place(daylightSphere, { lasts: hours(1), around: target })] }]); // object(0) — вещь у вас в руках
const guardianKind = choice("spirit-guardians", "Облик духов", [radiant, necrotic]); // вы добры или нейтральны — излучение, злы — некротическая энергия
export const guardianSpirits = zone({ id: "spirit-guardians", name: "Духовные стражи", shape: sphere(15), follows: me, spare: "chosen", mods: [speedTimes(0.5, "all", not(same(victim, me)))], parts: [
        { name: "Удар духов", how: auto, on: [on.entered(other), on.turnStart(other)], at: at(victim), check: save(wis, spellDc, { half: true }), do: [damage(sum(d(3, 8), above(3, d(1, 8))), guardianKind)] },
    ] });
export const spiritGuardians = spell({ id: "spirit-guardians", name: "Духовные стражи", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 224 } }, [{ name: "Призвать духов", how: action, choose: [guardianKind], do: [place(guardianSpirits, { lasts: concentration(minutes(10)), around: me })] }]);
export const stinkCloud = zone({ id: "stinking-cloud", name: "Зловонное облако", shape: sphere(20), corners: true, mods: [obscured("heavy")], parts: [
        { name: "Тошнота", how: auto, on: on.turnStart(anyone, inside("this", actor, true)), at: at(actor), check: save(con, spellDc, { against: [poison], passes: [any(not(breathes(target)), isImmune(target, poison))] }), do: [lose("action", 1, actor)] },
        { name: "Умеренный ветер", how: free, by: source, needs: [say("Подул ветер от 10 миль в час")], do: [later(on.passed(rounds(4)), endThis)] },
        { name: "Сильный ветер", how: auto, on: on.wind(20), do: [later(on.passed(rounds(1)), endThis)] },
        { name: "Ветер", how: auto, on: on.wind(10), do: [later(on.passed(rounds(4)), endThis)] },
    ] });
export const stinkingCloud = spell({ id: "stinking-cloud", name: "Зловонное облако", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 228 } }, [{ name: "Выпустить газ", how: action, at: point(90), do: [place(stinkCloud, { lasts: concentration(minutes(1)) })] }]);
const hutDim = zone({ id: "tiny-hut-dim", name: "Тусклый свет в хижине", shape: sphere(10), mods: [light(0, 10)] }), hutDark = zone({ id: "tiny-hut-dark", name: "Темно в хижине", shape: sphere(10), mods: [dark()] });
const hutGuest = buff({ id: "tiny-hut-guest", name: "Свой в хижине" }); // сам и его вещи проходят сквозь купол, а магия не проходит ни у кого
const hutDome = zone({ id: "tiny-hut", name: "Леомундова хижина", shape: sphere(10), blocks: ["move", "sight", "shots", "magic"], lets: { move: [active(hutGuest, target)], shots: [active(hutGuest, target)] }, seeThrough: "inside", ends: [on.left(source)], parts: [
        { name: "Свет внутри", how: free, by: source, do: [end([hutDim, hutDark]), pickOne({ option: option("hut-dim", "Тускло"), do: [place(hutDim, { lasts: whileSpell })] }, { option: option("hut-dark", "Темно"), do: [place(hutDark, { lasts: whileSpell })] }, { option: option("hut-off", "Как было"), do: [] })] },
    ] });
export const tinyHut = spell({ id: "tiny-hut", name: "Леомундова хижина", level: 3, school: schools.evocation, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 235 } }, [{ name: "Поставить купол", how: long(minutes(1)),
        needs: [not(beside(10, me, anyone, { min: 10 })), not(beside(10, me, anyone, { which: [sizeFrom(target, sizes.large)] }))], // вы и не больше девяти
        do: [place(hutDome, { lasts: hours(8), around: me }), each(everyoneIn(hutDome, anyone), apply(hutGuest, whileSpell))] }]);
const circleTypes = choice("magic-circle-types", "От кого", [types.celestial, types.elemental, types.fey, types.fiend, types.undead], { count: 5, atLeast: 1 });
const circleOut = option("circle-out", "Не впускать"), circleIn = option("circle-in", "Не выпускать"), circleWay = choice("magic-circle-way", "Куда действует", [circleOut, circleIn]);
const wardingCircle = zone({ id: "magic-circle", name: "Магический круг", shape: cylinder(10, 20), blocks: ["move"], lets: [any(not(movedBy("own")), picked(circleWay, circleIn), not(isTypeOf(target, circleTypes)))],
    mods: [ban(["leave"], undefined, picked(circleWay, circleIn), movedBy("own"), isTypeOf(bearer, circleTypes)), dis(stats.incoming, picked(circleWay, circleOut), isTypeOf(actor, circleTypes)),
        immuneTo([conditions.charmed, conditions.frightened], picked(circleWay, circleOut), isTypeOf(actor, circleTypes)), immuneTo("possession", picked(circleWay, circleOut), isTypeOf(actor, circleTypes))], parts: [
        { name: "Войти телепортом", how: auto, on: on.entered(anyone, undefined, isTypeOf(actor, circleTypes), movedBy("teleport")), needs: [picked(circleWay, circleOut)], at: at(actor), check: save(cha, spellDc), do: [stop("move")] },
        { name: "Выйти телепортом", how: auto, on: on.left(anyone, undefined, isTypeOf(actor, circleTypes), movedBy("teleport")), needs: [picked(circleWay, circleIn)], at: at(actor), check: save(cha, spellDc), do: [stop("move")] },
        { name: "Помеха запертому", how: auto, on: on.attack(anyone, anyone, isTypeOf(actor, circleTypes), inside("this", actor), not(inside("this", victim))), needs: [picked(circleWay, circleIn)], do: [bendRoll({ mode: "disadvantage" })] },
        { name: "Чары не выходят", how: auto, on: [on.applying(anyone, anyone, conditions.charmed), on.applying(anyone, anyone, conditions.frightened), on.applying(anyone, anyone, "possession")], needs: [picked(circleWay, circleIn), isTypeOf(actor, circleTypes), inside("this", actor), not(inside("this", victim))], do: [stop("effect")] },
    ] });
export const magicCircle = spell({ id: "magic-circle", name: "Магический круг", level: 3, school: schools.abjuration, cast: long(minutes(1)), components: ["v", "s", "m"], material: { gold: 100, used: true }, source: { book: books.phb, page: 236 } }, [{ name: "Начертить круг", how: long(minutes(1)), choose: [circleTypes, circleWay], at: point(10, { sees: true, if: [ground("ground", target)] }), do: [place(wardingCircle, { lasts: hours(sum(1, above(3, 1))) })] }]);
const sleetArea = zone({ id: "sleet-storm", name: "Метель", shape: cylinder(40, 20), mods: [obscured("heavy"), difficult()], parts: [
        { name: "Поскользнуться", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], at: at(victim), check: save(dex, spellDc), do: [apply(conditions.prone)] },
        // Книга не говорит, когда бросать. Берём те же моменты: вошёл или начал ход
        { name: "Сбить концентрацию", how: auto, on: [on.entered(anyone, undefined, concentrating(victim)), on.turnStart(anyone, concentrating(victim))], at: at(victim), check: save(con, spellDc), do: [end("concentration")] },
    ] });
export const sleetStorm = spell({ id: "sleet-storm", name: "Метель", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 238 } }, [{ name: "Вызвать метель", how: action, at: point(150), do: [place(sleetArea, { lasts: concentration(minutes(1)) }), itemStep("douse", "any", { within: sleetArea })] }]);
const glyphRunes = option("glyph-runes", "Взрывные руны"), glyphSpell = option("glyph-spell", "Знак заклинания"), glyphKind = choice("glyph-of-warding", "Что в знаке", [glyphRunes, glyphSpell]);
const glyphDamage = choice("glyph-of-warding-damage", "Вид урона", [acid, cold, fire, lightning, thunder]);
const manualGlyph = option("glyph-manual", "По решению мастера"), enemyGlyph = option("glyph-foe", "Противник");
const creatureGlyph = option("glyph-creature", "Существо"), humanoidGlyph = option("glyph-humanoid", "Гуманоид");
const glyphTrigger = choice("glyph-of-warding-trigger", "Кто активирует", [enemyGlyph, creatureGlyph, humanoidGlyph, manualGlyph]);
const glyphEvents = [
    on.entered(anyone, undefined, any(picked(glyphTrigger, creatureGlyph), both(picked(glyphTrigger, humanoidGlyph), isType(actor, types.humanoid)), both(picked(glyphTrigger, enemyGlyph), isSide(actor, foe)))),
    { ...on.triggered(anyone), if: [picked(glyphTrigger, manualGlyph)] },
];
const wardingGlyph = zone({ id: "glyph-of-warding", name: "Охранные руны", shape: square(10), follows: target, maxTravel: 10, hidden: test(skills.investigation, spellDc), parts: [
        { name: "Взрывные руны", how: auto, by: source, on: glyphEvents, needs: [picked(glyphKind, glyphRunes)],
            at: area(sphere(20), "self", anyone, { corners: true }), check: save(dex, spellDc, { half: true }), do: [damage(sum(d(5, 8), above(3, d(1, 8))), glyphDamage)], anyway: [endThis] },
        { name: "Знак заклинания", how: auto, by: source, on: glyphEvents, needs: [picked(glyphKind, glyphSpell)],
            at: at(actor), do: [again({ stored: true }, { at: at(target), free: true, noConcentration: true }), endThis] },
    ] });
export const glyphOfWarding = spell({ id: "glyph-of-warding", name: "Охранные руны", level: 3, school: schools.abjuration, cast: long(hours(1)), components: ["v", "s", "m"], material: { gold: 200, used: true }, source: { book: books.phb, page: 252 } }, [{ name: "Начертать знак", how: long(hours(1)), choose: [glyphKind, glyphTrigger, glyphDamage], at: eitherAt(point("touch"), object("touch")), do: [
            when([picked(glyphKind, glyphSpell)], [again([{ maxLevel: slot, single: true }, { maxLevel: slot, area: true }], { asPartOf: true }), bendSpell({ store: true })]),
            place(wardingGlyph, { lasts: forever, around: target })
        ] }]);
const sandWall = zone({ id: "wall-of-sand", name: "Песчаная стена", shape: wall(30, 10, 10), blocks: ["sight"], mods: [costly(3), has(conditions.blinded)] });
export const wallOfSand = spell({ id: "wall-of-sand", name: "Песчаная стена", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 158 } }, [{ name: "Поднять песок", how: action, at: point(90, { sees: true, if: [ground("ground", target)] }), do: [place(sandWall, { lasts: concentration(minutes(10)) })] }]);
const stormOwned = buff({ id: "call-lightning-storm", name: "Своя буря" });
const boltStrike = attempt(save(dex, spellDc, { half: true }), [damage(sum(d(3, 10), above(3, d(1, 10))), lightning), when([active(stormOwned, me)], [damage(d(1, 10), lightning)])], undefined, { at: area(sphere(5), 120, anyone, { sees: true }) });
const stormCloud = zone({ id: "call-lightning", name: "Грозовая туча", shape: cylinder(60, 10) }); // висит в 100 футах над землёй, на тех, кто внизу, не действует
const stormCalled = buff({ id: "call-lightning", name: "Призвана гроза", parts: [{ name: "Ударить молнией", how: action, cost: [uses(1, "ownTurn")], do: [boltStrike] }] });
export const callLightning = spell({ id: "call-lightning", name: "Призыв молнии", level: 3, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 265 } }, [{ name: "Призвать грозу", how: action, needs: [say("Над вами видно место для тучи на высоте 100 футов")], do: [
            apply(stormCalled, concentration(minutes(10)), { to: me }), place(stormCloud, { lasts: whileSpell, around: me }), when([ground("outdoors"), ground("storm")], [apply(stormOwned, whileSpell, { to: me })]), boltStrike
        ] }]);
const overgrowth = zone({ id: "plant-growth", name: "Заросли", shape: cylinder(100, 5), mods: [costly(4)] });
export const plantGrowth = spell({ id: "plant-growth", name: "Рост растений", level: 3, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 274 } }, [
    { name: "Вырастить заросли", how: action, at: point(150, { if: [ground("plants", target)] }), do: [place(overgrowth, { lasts: forever }), tell("Любые участки можно оставить чистыми: сотрите их на карте")] },
    { name: "Обогатить землю", how: long(hours(8)), at: point(150), do: [tell("Растения в полумиле вокруг год дают вдвое больше урожая")] },
]);
export const windBarrier = zone({ id: "wind-wall", name: "Стена ветров", shape: wall(50, 15, 1, undefined, true), blocks: ["move"], lets: [not(any(active(gasCloud, target), both(airborne(target), sizeUpTo(target, sizes.small))))], parts: [
        { name: "Отклонить снаряд", how: auto, on: on.attackRolled(anyone, anyone, blowIs(blows.ranged, blows.weapon), armHas(props.ammunition, props.thrown), crosses()), do: [bendRoll({ becomes: "miss" })] }, // валуны великанов — не такое оружие
    ] });
export const windWall = spell({ id: "wind-wall", name: "Стена ветров", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 280 } }, [{ name: "Поднять ветер", how: action, at: point(120, { if: [ground("ground", target)] }), do: [place(windBarrier, { lasts: concentration(minutes(1)) }),
            attempt(save(str, spellDc, { half: true }), [damage(d(3, 8), bludgeoning)], undefined, { at: everyoneIn(windBarrier, anyone) }), tell("Туман, дым и газ за стену не проходят, лёгкое сыпучее взлетает вверх")] }]);
const eruptedGround = zone({ id: "erupting-earth", name: "Взрытая земля", shape: square(20, 5), mods: [difficult()], parts: [{ name: "Расчистить клетку", how: long(minutes(1)), helpers: 5, do: [clear("this", 5)] }] });
export const eruptingEarth = spell({ id: "erupting-earth", name: "Извержение земли", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 151 } }, [{ name: "Извергнуть землю", how: action, at: point(120, { sees: true, if: [ground("ground", target)] }), do: [place(eruptedGround, { lasts: forever }),
            attempt(save(dex, spellDc, { half: true }), [damage(sum(d(3, 12), above(3, d(1, 12))), bludgeoning)], undefined, { at: everyoneIn(eruptedGround, anyone) })] }]);
// ── Мгновенные ──
export const thunderStep = spell({ id: "thunder-step", name: "Громовой шаг", level: 3, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.xge, page: 149 } }, [{ name: "Шагнуть", how: action, audible: 300, at: point(90, { free: true, sees: true }), do: [
            move("teleport", 90, { to: me, companions: creature(5, other, { if: [willing(target), sizeVs(target, 0)] }),
                departure: { at: around(10, other), check: save(con, spellDc, { half: true }),
                    do: [damage(sum(d(3, 10), above(3, d(1, 10))), thunder)] } })
        ] }]);
export const counterspell = spell({ id: "counterspell", name: "Контрзаклинание", level: 3, school: schools.abjuration, cast: reaction, components: ["s"], source: { book: books.phb, page: 233 } }, [{ name: "Сорвать", how: reaction, on: on.cast(other), needs: [within(60, actor), sees(me, actor)], do: [
            when([spellIs({ maxLevel: slot })], [stop("spell")], [attempt(test("casting", sum(10, of("slotLevel"))), [stop("spell")])])
        ] }]); // slot — ваша ячейка, slotLevel — круг чужого заклинания
const inEther = buff({ id: "blink-ethereal", name: "На Эфирном плане", mods: [away("ethereal"), sightUpTo(60)], parts: [
        { name: "Вернуться", how: auto, on: on.ended(bearer), do: [move("back", 10, { to: bearer, where: [sees(bearer, target)] })] }, // нет места в 10 футах — ближайшее
    ] });
const blinking = buff({ id: "blink", name: "Мерцание", parts: [
        { name: "Мерцнуть", how: auto, on: on.turnEnd(bearer), check: chance(d(1, 20), 11), do: [apply(inEther, sooner(untilNextStart(bearer), whileSpell), { to: bearer })] },
        { name: "Прекратить", how: action, do: [endThis] },
    ] });
export const blink = spell({ id: "blink", name: "Мерцание", level: 3, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 238 } }, [{ name: "Наложить", how: action, do: [when([not(onPlane(me, "ethereal"))], [apply(blinking, minutes(1), { to: me })])] }]); // наложено на Эфирном плане — ячейка пропала впустую
export const lightningBolt = spell({ id: "lightning-bolt", name: "Молния", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 241 } }, [{ name: "Ударить", how: action, at: area(line(100), "self", other), check: save(dex, spellDc, { half: true }), do: [damage(sum(d(8, 6), above(3, d(1, 6))), lightning)],
        anyway: [itemStep("ignite", "any")] }]);
export const fireball = spell({ id: "fireball", name: "Огненный шар", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 248 } }, [{ name: "Взорвать", how: action, at: area(sphere(20), 150, anyone, { corners: true }), check: save(dex, spellDc, { half: true }), do: [damage(sum(d(8, 6), above(3, d(1, 6))), fire)],
        anyway: [itemStep("ignite", "any")] }]);
// "blow" — вид урона оружия или боеприпаса, которым наложили
export const conjureBarrage = spell({ id: "conjure-barrage", name: "Призыв заграждения", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 265 } }, [{ name: "Выстрелить", how: action, needs: [holding(props.ammunition, props.thrown)], at: area(cone(60), "self", other), check: save(dex, spellDc, { half: true }), do: [damage(d(3, 8), "blow")] }]);
export const tidalWave = spell({ id: "tidal-wave", name: "Приливная волна", level: 3, school: schools.conjuration, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 162 } }, [{ name: "Обрушить волну", how: action, at: area(line(30, 10), 120, anyone), check: save(dex, spellDc, { half: true }), do: [damage(d(4, 8), bludgeoning), apply(conditions.prone)],
        anyway: [itemStep("douse", "any", { range: 30 })] }]);
const plantsParted = zone({ id: "speak-with-plants-parted", name: "Растения расступились", shape: sphere(30), mods: [ignore("difficult", ground("plants", victim))] });
const plantsTangled = zone({ id: "speak-with-plants-tangled", name: "Растения мешают", shape: sphere(30), mods: [difficult(ground("plants", victim))] });
const plantsAwake = buff({ id: "speak-with-plants", name: "Говорит с растениями", parts: [
        { name: "Раздвинуть заросли", how: free, needs: [ground("plants")], do: [place(plantsParted, { lasts: whileSpell, around: me })] },
        { name: "Сплести заросли", how: free, needs: [ground("plants")], do: [place(plantsTangled, { lasts: whileSpell, around: me })] },
        { name: "Отпустить опутанного", how: free, at: creature(30, anyone, { if: [under(entangle)] }), do: [end([entangle])] },
    ] });
export const speakWithPlants = spell({ id: "speak-with-plants", name: "Разговор с растениями", level: 3, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 272 } }, [{ name: "Пробудить растения", how: action, do: [apply(plantsAwake, minutes(10), { to: me }), tell("Растения в 30 футах помнят последний день и отвечают вам. Другие поручения решает ГМ, сдвинуться с места они не могут")] }]);
export const dispelMagic = spell({ id: "dispel-magic", name: "Рассеивание магии", level: 3, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 273 } }, [{ name: "Рассеять", how: action, at: eitherAt(creature(120, anyone), object(120), point(120)), do: [end("spells", { maxLevel: slot, check: test("casting", sum(10, of("slotLevel"))) })] }]);
const stoneMelded = buff({ id: "meld-into-stone", name: "Слился с камнем", mods: [away("elsewhere"), unseen(), ban(["see", "move"]), dis(stats.check(skills.perception)), ban(["cast"], undefined, not(same(target, bearer)))], parts: [
        { name: "Выйти", how: free, needs: [turnOf(bearer)], cost: [feet("all")], do: [endThis] },
        { name: "Вернуться", how: auto, on: on.ended(bearer), do: [move("back", "any", { to: bearer })] }, // туда, где вошёл
        { name: "Вытолкнуло", how: free, needs: [say("Камень частично разрушен или вы в нём больше не помещаетесь")], do: [endThis, damage(d(6, 6), bludgeoning, { to: bearer }), apply(conditions.prone, undefined, { to: bearer })] },
        { name: "Камень уничтожен", how: free, needs: [say("Камень разрушен целиком или стал другим веществом")], do: [endThis, damage(50, bludgeoning, { to: bearer }), apply(conditions.prone, undefined, { to: bearer })] },
    ] });
export const meldIntoStone = spell({ id: "meld-into-stone", name: "Слияние с камнем", level: 3, school: schools.transmutation, cast: action, components: ["v", "s"], ritual: true, source: { book: books.phb, page: 276 } }, [{ name: "Войти в камень", how: action, cost: [feet("all")], at: object("touch", "any", { if: [ground("stone", target), say("Камень вмещает вас целиком")] }), do: [apply(stoneMelded, hours(8), { to: me })] }]);
export const removeCurse = spell({ id: "remove-curse", name: "Снятие проклятья", level: 3, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 278 } }, [{ name: "Снять", how: action, at: eitherAt(creature("touch", anyone), object("touch")), do: [when([magical(target)], [itemStep("unattune")], [end("curse")])] }]); // проклятая магическая вещь остаётся проклятой
// ── Вне боя: только карточка в листе ──
export const nondetection = spellCard({ id: "nondetection", name: "Необнаружимость", level: 3, school: schools.abjuration, cast: action, components: ["v", "s", "m"], material: { gold: 25, used: true }, source: { book: books.phb, page: 243 } });
export const majorImage = spellCard({ id: "major-image", name: "Образ", level: 3, school: schools.illusion, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 245 } });
export const waterBreathing = spellCard({ id: "water-breathing", name: "Подводное дыхание", level: 3, school: schools.transmutation, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 257 } });
export const clairvoyance = spellCard({ id: "clairvoyance", name: "Подсматривание", level: 3, school: schools.divination, cast: long(minutes(10)), components: ["v", "s", "m"], concentration: true, material: { gold: 100 }, source: { book: books.phb, page: 257 } });
export const sending = spellCard({ id: "sending", name: "Послание", level: 3, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 262 } });
export const speakWithDead = spellCard({ id: "speak-with-dead", name: "Разговор с мёртвыми", level: 3, school: schools.necromancy, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 271 } });
export const createFoodAndWater = spellCard({ id: "create-food-and-water", name: "Сотворение пищи и воды", level: 3, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 279 } });
export const tongues = spellCard({ id: "tongues", name: "Языки", level: 3, school: schools.divination, cast: action, components: ["v", "m"], source: { book: books.phb, page: 289 } });
