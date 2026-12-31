// Умения друида.
import { able, action, active, actor, acts, adv, again, any, anyone, apply, around, at, atLeast, attack, attempt, auto, bearer, being, bendDamage, bendRoll, bendSpell, bestiary, blowIs, blows, bonus, books, both, buff, byLevel, card, carries, cha, checkOf, choice, chosen, con, concentrationSave, conditions, creature, cube, d, damage, dex, druid, each, end, endThis, everyoneIn, exists, fire, focus, forever, form, free, friends, gains, half, heal, holding, hours, ignore, immuneDamage, immuneTo, inside, int, isOne, isSide, isType, item, itemStep, level, levelFrom, light, long, me, mine, minutes, mod, move, named, natural, necrotic, not, num, of, on, only, option, order, other, passive, pickOne, picked, place, placed, point, poison, pool, prof, radiant, reaction, running, same, save, saveOf, sees, sense, setTo, shift, sizeFrom, sizeUpTo, sizes, skill, skills, slot, slotFrom, source, spellDc, spellIs, spend, sphere, stats, str, sub, sum, summon, summoned, summonedBy, table, target, tempHp, tempHpFrom, terrainCause, times, transform, tune, types, untilLongRest, uses, victim, weapon, when, willing, wis, within, zone } from "../kit/index.js";
import { findFamiliar, guidingBolt } from "../spells/level1.js";
import { guidance } from "../spells/level0.js";
// ── Дикий облик ──
export const wildShapes = pool("wild-shape", "Дикий облик", 2, "short");
export const wildShapeLimit = named("wild-shape-cr", "Опасность зверя", byLevel(druid, { 2: 0.25, 4: 0.5, 8: 1 }));
const wildShapeTime = hours(half(level(druid)));
const druidShape = (id, name, from) => form({
    id, name, from, whole: true, keeps: [int, wis, cha, "mind", "skills", "features", "wearable"], cast: false,
    ends: [on.applied(me, conditions.unconscious), on.dropped(me), on.died(me)], extend: [spend(wildShapes)],
    parts: [{ name: "Вернуться", how: bonus, do: [end("form")] }],
});
const wildBeast = (id, limits, ...needs) => ({
    name: "Превратиться", how: action, needs, cost: [spend(wildShapes)],
    do: [transform(druidShape(id, "Облик зверя", { types: [types.beast], seen: true, maxCr: wildShapeLimit, ...limits }), wildShapeTime)],
});
export const wildShapeCr14OrBelowNoFlyingOrSwimSpeed = skill({ id: "wild-shape-cr-1-4-or-below-no-flying-or-swim-speed", name: "Дикий облик", from: { cls: druid, level: 2 }, source: { book: books.phb, page: 66 } }, [
    wildBeast("wild-shape-land", { noFly: true, noSwim: true }, not(levelFrom(4, druid))),
]);
export const wildShapeCr12OrBelowNoFlyingSpeed = skill({ id: "wild-shape-cr-1-2-or-below-no-flying-speed", name: "Дикий облик", from: { cls: druid, level: 4 }, source: { book: books.phb, page: 66 } }, [
    wildBeast("wild-shape-water", { noFly: true }, not(levelFrom(8, druid))),
]);
export const wildShapeCr1OrBelow = skill({ id: "wild-shape-cr-1-or-below", name: "Дикий облик", from: { cls: druid, level: 8 }, source: { book: books.phb, page: 66 } }, [wildBeast("wild-shape-air", {})]);
export const wildCompanion = skill({ id: "wild-companion", name: "Дикий спутник", from: { cls: druid, level: 2, selected: true }, source: { book: books.tce, page: 36 } }, [
    { name: "Призвать фамильяра", how: action, cost: [spend(wildShapes)], do: [again(findFamiliar, { free: true, noMaterials: true, lasts: wildShapeTime, asType: types.fey })] },
]);
// ── Круг земли ──
export const naturalRecovery = card({ id: "natural-recovery", name: "Естественное восстановление", from: { sub: sub.land, level: 2 }, source: { book: books.phb, page: 68 } }, { cost: [uses(1, "long")] });
export const druidLandsStride = skill({ id: "druid-lands-stride", name: "Тропами земли", from: { sub: sub.land, level: 6 }, source: { book: books.phb, page: 68 } }, [
    passive("Тропами земли", [ignore("difficult"), immuneDamage("all", terrainCause("plants", { magic: false })),
        adv(stats.saves, terrainCause("plants", { magic: true, impedes: true }))]),
]);
export const naturesWard = skill({ id: "natures-ward", name: "Покровительство природы", from: { sub: sub.land, level: 10 }, source: { book: books.phb, page: 68 } }, [
    passive("Покровительство природы", [immuneTo([conditions.charmed, conditions.frightened], isType(source, types.elemental, types.fey)),
        immuneDamage([poison]), immuneTo([conditions.poisoned]), immuneTo("disease")]),
]);
// ── Круг Луны ──
const druidBeastShapes = [wildShapeCr14OrBelowNoFlyingOrSwimSpeed, wildShapeCr12OrBelowNoFlyingSpeed, wildShapeCr1OrBelow];
const druidInBeastShape = any(...druidBeastShapes.map(s => running(s)));
const druidElementalShape = druidShape("moon-elemental-wild-shape", "Облик элементаля", {
    one: [bestiary.airElemental, bestiary.earthElemental, bestiary.fireElemental, bestiary.waterElemental],
});
export const moonElementalWildShape = skill({ id: "moon-elemental-wild-shape", name: "Стихийный дикий облик", from: { sub: sub.moon, level: 10 }, source: { book: books.phb, page: 69 } }, [
    { name: "Стать элементалем", how: bonus, cost: [spend(wildShapes, 2)], do: [transform(druidElementalShape, wildShapeTime)] },
]);
export const moonCombatWildShape = skill({ id: "moon-combat-wild-shape", name: "Боевой дикий облик", from: { sub: sub.moon, level: 2 }, source: { book: books.phb, page: 69 } }, [
    passive("Быстрое превращение", druidBeastShapes.map(s => tune(s, { how: "bonus" }))),
    { name: "Лечиться ячейкой", how: bonus, needs: [any(druidInBeastShape, running(moonElementalWildShape))], cost: [slotFrom()], do: [heal(d(slot, 8))] },
]);
export const moonCircleForms = skill({ id: "moon-circle-forms", name: "Облики круга", from: { sub: sub.moon, level: 2 }, source: { book: books.phb, page: 69 } }, [
    passive("Опасность зверя", [tune(wildShapeLimit, { set: byLevel(druid, { 2: 1, 6: 2, 9: 3, 12: 4 }) })]),
]);
export const moonPrimalStrike = skill({ id: "moon-primal-strike", name: "Природный удар", from: { sub: sub.moon, level: 6 }, source: { book: books.phb, page: 69 } }, [passive("Магические атаки", [weapon("any", { magical: true })], druidInBeastShape)]);
// ── Круг дикого огня ──
// Круг остаётся на прежнем месте духа, спасаются только оставшиеся в нём после переноса.
const wildfireOrigin = zone({ id: "wildfire-origin", name: "Огненная телепортация", shape: sphere(5) });
const wildfireJump = move("teleport", 15, { of: me, where: [sees(me, target)] });
export const wildfireSpirit = being({ id: "wildfire-spirit", name: "Дух дикого огня", type: types.elemental, size: sizes.small,
    ac: 13, hp: sum(10, times(5, level(druid))), speed: { walk: 30, fly: 30, hover: 30 }, scores: [10, 14, 14, 13, 15, 11],
    mods: [immuneDamage([fire]), immuneTo([conditions.grappled, conditions.frightened, conditions.restrained, conditions.charmed, conditions.prone]),
        sense("darkvision", 60), setTo(stats.passive(skills.perception), 12)],
    parts: [
        { name: "Огненное семя", how: action, at: creature(60, other), check: attack("ranged", "spell"), do: [damage(sum(d(1, 6), prof), fire)] },
        { name: "Огненная телепортация", how: action, do: [
                place(wildfireOrigin, { around: me }), each(around(5, other, { if: [willing(target)] }), wildfireJump), wildfireJump,
                attempt(save(dex, spellDc), [damage(sum(d(1, 6), prof), fire)], undefined, { at: everyoneIn(wildfireOrigin, anyone) }), end([wildfireOrigin]),
            ] },
    ] });
export const wildfireSummonWildfireSpirit = skill({ id: "wildfire-summon-wildfire-spirit", name: "Призыв духа дикого огня", from: { sub: sub.wildfire, level: 2 }, source: { book: books.tce, page: 36 } }, [
    { name: "Призвать духа", how: action, cost: [spend(wildShapes)], at: point(30, { free: true, sees: true }), do: [
            summon(wildfireSpirit, { turn: "afterMe", under: "me", idle: "dodge", freeWhenMasterUnable: true, lasts: hours(1), single: true, ends: [on.died(me), on.dropped(summoned)] }),
            attempt(save(dex, spellDc), [damage(d(2, 6), fire)], undefined, { at: around(10, other, { of: summoned, if: [not(same(target, summoned))] }) }),
        ] },
    { name: "Приказ", how: bonus, needs: [exists(wildfireSpirit)], do: [order()] },
]);
export const wildfireEnhancedBond = skill({ id: "wildfire-enhanced-bond", name: "Усиленная связь", from: { sub: sub.wildfire, level: 6 }, source: { book: books.tce, page: 37 } }, [
    { name: "Усилить бросок", how: free, needs: [exists(wildfireSpirit)], cost: [uses(1, "never", "cast")],
        on: [on.damage(me, anyone, spellIs({ damage: [fire] })), on.healing(me, anyone, spellIs({ heals: true }))], do: [bendDamage({ add: d(1, 8) })] },
    { name: "Колдовать от духа", how: free, on: on.cast(me, not(spellIs({ range: "self" }))), needs: [exists(wildfireSpirit)], do: [bendSpell({ fromPlace: wildfireSpirit })] },
]);
const wildfireFlameAmount = sum(d(2, 10), mod(wis));
const wildfireCinders = zone({ id: "wildfire-cauterizing-flames", name: "Прижигающее пламя", shape: sphere(0), parts: [
        { name: "Погасить", how: reaction, by: source, on: on.entered(anyone), needs: [inside("this"), sees(source, victim)], cost: [uses(prof, "long")],
            at: at(victim), do: [endThis, pickOne({ option: option("wildfire-heal", "Исцелить"), do: [heal(wildfireFlameAmount)] }, { option: option("wildfire-harm", "Обжечь"), do: [damage(wildfireFlameAmount, fire)] })] },
    ] });
export const wildfireCauterizingFlames = skill({ id: "wildfire-cauterizing-flames", name: "Прижигающее пламя", from: { sub: sub.wildfire, level: 10 }, source: { book: books.tce, page: 37 } }, [
    { name: "Пламя", how: auto, on: on.died(anyone), needs: [sizeFrom(victim, sizes.small), any(within(30, victim), both(exists(wildfireSpirit), within(30, victim, summoned)))],
        do: [place(wildfireCinders, { around: victim, lasts: minutes(1) })] },
]);
// ── Круг звёзд ──
export const starChart = item("stars-star-map", "Звёздная карта");
export const starsStarMap = skill({ id: "stars-star-map", name: "Звёздная карта", from: { sub: sub.stars, level: 2 }, source: { book: books.tce, page: 38 } }, [
    passive("Фокусировка", [focus(druid, starChart)]),
    { name: "Указание", how: action, needs: [holding(starChart)], do: [again(guidance, { cls: druid, free: true })] },
    { name: "Направленный снаряд", how: action, needs: [holding(starChart)], cost: [slotFrom()], do: [again(guidingBolt, { cls: druid, level: slot, free: true })] },
    { name: "Направленный снаряд без ячейки", how: action, needs: [holding(starChart)], cost: [uses(prof, "long")], do: [again(guidingBolt, { cls: druid, free: true })] },
    { name: "Создать карту", how: long(hours(1)), needs: [not(carries(starChart))], do: [itemStep("destroy", starChart), itemStep("make", starChart)] },
], { gives: [{ what: starChart, held: true }] });
export const starDie = named("starry-die", "Кость созвездия", d(1, 8));
const starArcher = option("stars-archer", "Лучник"), starChalice = option("stars-chalice", "Чаша"), starDragon = option("stars-dragon", "Дракон");
export const constellation = choice("stars-constellation", "Созвездие", [starArcher, starChalice, starDragon]);
const starShot = { name: "Лучник", needs: [picked(constellation, starArcher)], at: creature(60, other), check: attack("ranged", "spell"),
    do: [damage(sum(starDie, mod(wis)), radiant)] };
export const starryForm = buff({ id: "stars-starry-form", name: "Звёздная форма", single: true,
    needs: [able(bearer)], ends: [on.died(bearer)], mods: [light(10, 10)], parts: [
        { ...starShot, how: free, on: on.applied(bearer) }, { ...starShot, how: bonus },
        { name: "Чаша", how: auto, on: on.casted(bearer, spellIs({ heals: true, slot: true })), needs: [picked(constellation, starChalice)],
            at: creature(30, anyone), do: [heal(sum(starDie, mod(wis)))] },
        { name: "Дракон", how: free, on: [on.checkRolled(bearer, checkOf(int, wis)), on.saveRolled(bearer, saveOf(con), concentrationSave)],
            needs: [picked(constellation, starDragon), natural(1, 9)], do: [bendRoll({ atLeastDie: 10 })] },
    ] });
export const starsStarryForm = skill({ id: "stars-starry-form", name: "Звёздная форма", from: { sub: sub.stars, level: 2 }, source: { book: books.tce, page: 38 } }, [
    { name: "Принять форму", how: bonus, cost: [spend(wildShapes)], choose: [constellation], do: [apply(starryForm, minutes(10))] },
]);
const starOmens = pool("stars-cosmic-omen", "Космическое знамение", prof, "long");
const starOmen = (id, name, change) => buff({ id, name, parts: [
        { name, how: reaction, on: [on.attack(other, anyone), on.check(other), on.save(other)], needs: [within(30, actor, bearer), sees(bearer, actor)], cost: [spend(starOmens)], do: [change] },
    ] });
const starWeal = starOmen("stars-weal", "Благо", bendRoll({ add: d(1, 6) }));
const starWoe = starOmen("stars-woe", "Горе", bendRoll({ sub: d(1, 6) }));
export const starsCosmicOmen = skill({ id: "stars-cosmic-omen", name: "Космическое знамение", from: { sub: sub.stars, level: 6 }, source: { book: books.tce, page: 39 } }, [
    { name: "Узнать знамение", how: free, on: on.longRest(me), needs: [carries(starChart)], do: [
            table(d(1, 6), [1, 2, 3, 4, 5, 6].map(to => {
                const omen = to % 2 ? starWoe : starWeal;
                return { to, name: omen.name, do: [apply(omen, untilLongRest)] };
            })),
        ] },
]);
export const starsTwinklingConstellations = skill({ id: "stars-twinkling-constellations", name: "Мерцающие созвездия", from: { sub: sub.stars, level: 10 }, source: { book: books.tce, page: 39 } }, [
    passive("Кость созвездия", [tune(starDie, { set: d(2, 8) })]),
    passive("Полёт Дракона", [gains("fly", 20), gains("hover", 20)], active(starryForm), picked(constellation, starDragon)),
    { name: "Сменить созвездие", how: free, on: on.turnStart(me), needs: [active(starryForm)], choose: [constellation] },
]);
// ── Круг спор ──
export const haloDice = named("spores-halo-dice", "Кости ореола спор", 1);
const druidHaloHarm = damage(byLevel(druid, { 2: d(haloDice, 4), 6: d(haloDice, 6), 10: d(haloDice, 8) }), necrotic);
const druidSymbiosis = buff({ id: "spores-symbiotic-entity", name: "Симбиотическая сущность", single: true, needs: [tempHpFrom("this", bearer)],
    ends: [on.spent(bearer, wildShapes)],
    mods: [tune(haloDice, { set: 2 })], parts: [
        { name: "Удар со спорами", how: auto, on: on.damage(bearer, anyone, blowIs(blows.melee, blows.weapon)), do: [bendDamage({ add: d(1, 6), type: necrotic })] },
    ] });
export const sporesSymbioticEntity = skill({ id: "spores-symbiotic-entity", name: "Симбиотическая сущность", from: { sub: sub.spores, level: 2 }, source: { book: books.tce, page: 40 } }, [
    { name: "Пробудить споры", how: action, cost: [spend(wildShapes)], do: [tempHp(times(4, level(druid))), apply(druidSymbiosis, minutes(10))] },
]);
const druidSpores = zone({ id: "spores-spreading-spores", name: "Облако спор", shape: cube(10), single: true, ends: [on.ended(me, druidSymbiosis)], parts: [
        { name: "Урон в облаке", how: auto, on: [on.entered(anyone), on.turnStart(anyone)], needs: [inside("this")], at: at(victim),
            cost: [uses(1, "turn", "target")], check: save(con, spellDc), do: [druidHaloHarm] },
    ] });
export const sporesHaloOfSpores = skill({ id: "spores-halo-of-spores", name: "Ореол спор", from: { sub: sub.spores, level: 2 }, source: { book: books.tce, page: 40 } }, [
    { name: "Ореол спор", how: reaction, on: [on.near(other, me, 10), on.turnStart(other, within(10, actor))], needs: [not(placed(druidSpores)), sees(me, actor)],
        at: at(actor), check: save(con, spellDc), do: [druidHaloHarm] },
]);
export const sporesFungalInfestation = skill({ id: "spores-fungal-infestation", name: "Грибковая инфекция", from: { sub: sub.spores, level: 6 }, source: { book: books.tce, page: 40 } }, [
    { name: "Поднять зомби", how: reaction, on: on.died(other), needs: [within(10, victim), isType(victim, types.beast, types.humanoid), sizeFrom(victim, sizes.small), sizeUpTo(victim, sizes.medium)],
        cost: [uses(atLeast(mod(wis), 1), "long")], at: at(victim), do: [summon(bestiary.zombie, { turn: "afterMe", under: "me", hp: 1, lasts: hours(1), also: [only([acts.meleeStrike])] })] },
    { name: "Приказ зомби", how: free, on: on.turnStart(summoned), needs: [isOne(summoned, bestiary.zombie)], do: [order(acts.meleeStrike)] },
]);
export const sporesSpreadingSpores = skill({ id: "spores-spreading-spores", name: "Распространение спор", from: { sub: sub.spores, level: 10 }, source: { book: books.tce, page: 40 } }, [
    { name: "Выпустить споры", how: bonus, needs: [active(druidSymbiosis)], at: point(30), do: [place(druidSpores, { lasts: minutes(1) })] },
    { name: "Убрать споры", how: bonus, needs: [placed(druidSpores)], do: [end([druidSpores])] },
]);
// ── Круг пастыря ──
export const shepherdSpeechOfTheWoods = card({ id: "shepherd-speech-of-the-woods", name: "Речь лесов", from: { sub: sub.shepherd, level: 2 }, source: { book: books.xge, page: 26 } });
const shepherdBear = option("shepherd-bear", "Медведь"), shepherdHawk = option("shepherd-hawk", "Ястреб"), shepherdUnicorn = option("shepherd-unicorn", "Единорог");
const shepherdSpirit = choice("shepherd-spirit", "Дух", [shepherdBear, shepherdHawk, shepherdUnicorn]);
const shepherdStrength = both(isSide(bearer, friends), picked(shepherdSpirit, shepherdBear));
export const shepherdTotem = zone({ id: "shepherd-spirit-totem", name: "Тотем духов", shape: sphere(30), ends: [on.applied(me, conditions.incapacitated)],
    mods: [adv(stats.check(str), shepherdStrength), adv(stats.save(str), shepherdStrength),
        adv(stats.check(skills.perception), isSide(bearer, friends), picked(shepherdSpirit, shepherdHawk)),
        adv(stats.check(skills.perception), isSide(bearer, friends), picked(shepherdSpirit, shepherdUnicorn), inside("this", target))],
    parts: [
        { name: "Дух ястреба", how: reaction, by: source, on: on.attack(anyone, anyone, inside("this", victim)), needs: [picked(shepherdSpirit, shepherdHawk)], do: [bendRoll({ mode: "advantage" })] },
        { name: "Дух единорога", how: auto, by: source, on: on.casted(source, spellIs({ slot: true, heals: true })), needs: [picked(shepherdSpirit, shepherdUnicorn)],
            at: everyoneIn("this", chosen), do: [heal(level(druid))] },
    ] });
export const shepherdSpiritTotem = skill({ id: "shepherd-spirit-totem", name: "Тотем духов", from: { sub: sub.shepherd, level: 2 }, source: { book: books.xge, page: 26 } }, [
    { name: "Призвать тотем", how: bonus, cost: [uses(1, "short")], at: point(60, { sees: true }), choose: [shepherdSpirit], do: [
            place(shepherdTotem, { lasts: minutes(1) }), when([picked(shepherdSpirit, shepherdBear)], [each(everyoneIn(shepherdTotem, chosen), tempHp(sum(5, level(druid))))]),
        ] },
    { name: "Передвинуть тотем", how: bonus, needs: [placed(shepherdTotem)], at: point("sight", { sees: true }), do: [shift(shepherdTotem, 60)] },
]);
const shepherdMight = buff({ id: "shepherd-mighty-summoner", name: "Могущественный призыватель",
    mods: [num(stats.maxHp, times(2, of("hitDice", bearer))), weapon([blows.natural], { magical: true })] });
export const shepherdMightySummoner = skill({ id: "shepherd-mighty-summoner", name: "Могущественный призыватель", from: { sub: sub.shepherd, level: 6 }, source: { book: books.xge, page: 27 } }, [
    { name: "Крепче и сильнее", how: auto, on: on.summoned(anyone, summonedBy(victim, me), isType(victim, types.beast, types.fey), spellIs({})),
        at: at(victim), do: [apply(shepherdMight, forever)] },
]);
export const shepherdGuardianSpirit = skill({ id: "shepherd-guardian-spirit", name: "Дух защитник", from: { sub: sub.shepherd, level: 10 }, source: { book: books.xge, page: 27 } }, [
    { name: "Лечение в ауре", how: auto, on: on.turnEnd(anyone, inside(shepherdTotem, victim), mine(shepherdMight, victim)), at: at(victim), do: [heal(half(level(druid)))] },
]);
// ── Круг снов ──
export const summerCourtDice = pool("dreams-balm-of-the-summer-court", "Утешение Летнего Двора", level(druid), "long", d(1, 6));
export const dreamsBalmOfTheSummerCourt = skill({ id: "dreams-balm-of-the-summer-court", name: "Утешение Летнего Двора", from: { sub: sub.dreams, level: 2 }, source: { book: books.xge, page: 27 } }, [
    { name: "Исцелить", how: bonus, cost: [spend(summerCourtDice, 1, half(level(druid)))], at: creature(120, anyone, { sees: true }),
        do: [heal(d(of("spent"), 6)), tempHp(of("spent"))] },
]);
export const dreamsHearthOfMoonlightAndShadow = card({ id: "dreams-hearth-of-moonlight-and-shadow", name: "Очаг лунного света и тени", from: { sub: sub.dreams, level: 6 }, source: { book: books.xge, page: 28 } });
export const dreamPaths = pool("dreams-hidden-paths", "Скрытые пути", atLeast(mod(wis), 1), "long");
export const dreamsHiddenPaths = skill({ id: "dreams-hidden-paths", name: "Скрытые пути", from: { sub: sub.dreams, level: 10 }, source: { book: books.xge, page: 28 } }, [
    { name: "Перенестись", how: bonus, cost: [spend(dreamPaths)], at: point(60, { sees: true, free: true }), do: [move("teleport", 60, { to: me })] },
    { name: "Перенести другого", how: action, cost: [spend(dreamPaths)], at: creature("touch", other, { if: [willing(target)] }), do: [move("teleport", 30, { of: me, where: [sees(me, target)] })] },
]);
