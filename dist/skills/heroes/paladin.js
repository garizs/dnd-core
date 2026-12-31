// Умения паладина.
import { able, action, active, actor, acts, adv, again, ally, any, anyone, apply, armHas, armorKinds, around, at, atLeast, atMost, aura, auto, bearer, bendDamage, bendRoll, bendSpell, beside, blowIs, blows, bonus, books, both, buff, byLevel, canSpeak, carriedBy, causedBy, cha, chosen, concentration, conditions, conscious, covered, creature, d, damage, debuff, dex, each, eitherAt, end, endThis, foe, free, friends, from, gain, half, halfUp, heal, hears, heldBy, holding, hpIs, immuneTo, inside, int, isImmune, isObject, isSide, isType, jump, learn, level, light, located, me, mine, minutes, mod, move, movedAtLeast, movedBy, multiply, not, num, numberFrom, object, of, on, other, paladin, passive, place, placed, point, poison, pool, prof, props, psychic, radiant, reaction, resist, revealedForm, same, save, saveEnds, sees, sense, shift, skill, skills, slot, slotFrom, source, speed, speedSet, speedTimes, spellDc, spellIs, spend, sphere, stats, stop, str, sub, succeeded, sum, target, times, turnOf, types, untilNextEnd, untilTurnEnd, uses, victim, weapon, when, wis, withAdvantage, withThis, within, worse, zone } from "../kit/index.js";
import { clericChannelDivinity, clericSymbol, turned } from "./cleric.js";
// ── Паладин ──
// PHB с. 85, 164. При нескольких классах вместимость канала не складывается.
export const paladinChannelDivinity = { ...pool("channel-divinity-paladin", "Божественный канал", 1, "short"), sharedWith: clericChannelDivinity };
const paladinChannel = spend(paladinChannelDivinity);
const paladinCharisma = atLeast(1, mod(cha));
const paladinSensed = both(isType(bearer, types.celestial, types.fiend, types.undead), not(covered(bearer, source, "total")));
const paladinSensing = buff({ id: "divine-sense", name: "Божественное чувство", mods: [sense("hallowed", 60), sense("desecrated", 60), aura(60, anyone, [located(source, paladinSensed)])],
    parts: [
        { name: "Обнаружить", how: auto, on: [on.applied(bearer), on.moved(anyone)],
            at: around(60, anyone, { if: [not(covered(target, bearer, "total")), isType(target, types.celestial, types.fiend, types.undead)] }),
            do: [when([isType(target, types.celestial)], [learn("Небожитель")]), when([isType(target, types.fiend)], [learn("Исчадие")]), when([isType(target, types.undead)], [learn("Нежить")])] },
    ] });
export const divineSense = skill({ id: "divine-sense", name: "Божественное чувство", from: { cls: paladin, level: 1 }, source: { book: books.phb, page: 84 } }, [
    { name: "Открыть чувства", how: action, cost: [uses(sum(1, mod(cha)), "long")], do: [
            apply(paladinSensing, untilNextEnd(me)),
        ] },
]);
export const layOnHandsPool = pool("lay-on-hands", "Наложение рук", times(5, level(paladin)), "long");
const layOnHandsTarget = creature("touch", anyone, { if: [not(isType(target, types.undead, types.construct))] });
export const layOnHands = skill({ id: "lay-on-hands", name: "Наложение рук", from: { cls: paladin, level: 1 }, source: { book: books.phb, page: 84 } }, [
    { name: "Исцелить", how: action, at: layOnHandsTarget, cost: [spend(layOnHandsPool, 1, of("pool"))], do: [heal(of("spent"))] },
    { name: "Снять яды и болезни", how: action, at: layOnHandsTarget, cost: [spend(layOnHandsPool, 5, of("pool"), 5)], do: [end("afflictions", { count: times(of("spent"), 0.2) })] },
]);
export const fightingStyleGreatWeaponFighting = skill({ id: "fighting-style-great-weapon-fighting", name: "Боевой стиль: Сражение большим оружием", from: { cls: paladin, level: 2, selected: true }, source: { book: books.phb, page: 84 } }, [
    { name: "Переброс урона", how: free, on: on.damage(me, anyone, blowIs(blows.meleeWeapon, blows.twoHanded), armHas(props.twoHanded, props.versatile)),
        do: [bendDamage({ reroll: "onesAndTwos", only: "weapon" })] },
]);
export const fightingStyleBlindFighting = skill({ id: "fighting-style-blind-fighting", name: "Сражение вслепую", from: { cls: paladin, level: 2, selected: true }, source: { book: books.tce, page: 53 } }, [passive("Слепое зрение", [sense("blindsight", 10)])]);
export const fightingStyleInterception = skill({ id: "fighting-style-interception", name: "Перехват", from: { cls: paladin, level: 2, selected: true }, source: { book: books.tce, page: 52 } }, [
    { name: "Перехватить удар", how: reaction, on: on.damage(anyone, other, any(blowIs(blows.melee), blowIs(blows.ranged)), sees(me, actor), within(5, victim)),
        needs: [holding(armorKinds.shield, blows.simple, blows.martial)], do: [bendDamage({ less: sum(d(1, 10), prof) })] },
]);
export const divineSmite = skill({ id: "divine-smite", name: "Божественная кара", from: { cls: paladin, level: 2 }, source: { book: books.phb, page: 85 } }, [
    { name: "Божественная кара", how: free, on: on.damage(me, anyone, blowIs(blows.melee, blows.weapon), not(blowIs(blows.unarmed)), not(isObject(victim))), cost: [slotFrom()], do: [
            bendDamage({ add: d(atMost(5, sum(slot, 1)), 8), type: radiant }),
            when([isType(victim, types.fiend, types.undead)], [bendDamage({ add: d(1, 8), type: radiant })]),
        ] },
]);
export const divineHealth = skill({ id: "divine-health", name: "Божественное здоровье", from: { cls: paladin, level: 3 }, source: { book: books.phb, page: 85 } }, [passive("Божественное здоровье", [immuneTo("disease")])]);
export const paladinHarnessDivinePower = skill({ id: "paladin-harness-divine-power", name: "Праведное восстановление", from: { cls: paladin, level: 3, selected: true }, source: { book: books.tce, page: 53 } }, [
    { name: "Вернуть ячейку", how: bonus, needs: [clericSymbol], cost: [paladinChannel, uses(byLevel(paladin, { 3: 1, 7: 2 }), "long")], do: [gain("slot", 1, halfUp(prof))] },
]);
const paladinAura = (name, change) => passive(name, [aura(10, friends, [change])], conscious(me));
export const auraOfProtection = skill({ id: "aura-of-protection", name: "Аура защиты", from: { cls: paladin, level: 6 }, source: { book: books.phb, page: 85 } }, [paladinAura("Аура защиты", num(stats.saves, paladinCharisma))]);
export const auraOfCourage = skill({ id: "aura-of-courage", name: "Аура отваги", from: { cls: paladin, level: 10 }, source: { book: books.phb, page: 85 } }, [paladinAura("Аура отваги", immuneTo([conditions.frightened]))]);
export const improvedDivineSmite = skill({ id: "improved-divine-smite", name: "Улучшенная божественная кара", from: { cls: paladin, level: 11 }, source: { book: books.phb, page: 85 } }, [
    { name: "Урон излучением", how: auto, on: on.damage(me, anyone, blowIs(blows.meleeWeapon), not(isObject(victim))), do: [bendDamage({ add: d(1, 8), type: radiant })] },
]);
// ── Клятва преданности ──
const paladinSacredWeapon = buff({ id: "channel-divinity-sacred-weapon", name: "Священное оружие", needs: [conscious(source), carriedBy(source)],
    mods: [weapon("any", { attack: paladinCharisma, magical: true }, withThis, same(actor, source)), light(20, 20)],
    parts: [{ name: "Погасить", how: free, by: source, on: on.acted(source, action), needs: [turnOf(source)], do: [endThis] }] });
export const channelDivinitySacredWeapon = skill({ id: "channel-divinity-sacred-weapon", name: "Божественный канал: Священное оружие", from: { sub: sub.devotion, level: 3 }, source: { book: books.phb, page: 86 } }, [
    { name: "Освятить", how: action, cost: [paladinChannel], at: object("touch", "weapon", { if: [heldBy(me)] }), do: [apply(paladinSacredWeapon, minutes(1))] },
]);
const paladinTurning = (name, effect, targets, awareness, ...needs) => ({
    name, how: action, needs: [clericSymbol, ...needs], cost: [paladinChannel],
    at: around(30, other, { if: [isType(target, ...targets), awareness] }), check: save(wis, spellDc, { against: ["turning"] }), do: [apply(effect, minutes(1))],
});
export const channelDivinityTurnTheUnholy = skill({ id: "channel-divinity-turn-the-unholy", name: "Божественный канал: Изгнать нечистого", from: { sub: sub.devotion, level: 3 }, source: { book: books.phb, page: 86 } }, [paladinTurning("Изгнать нечистого", turned, [types.fiend, types.undead], any(sees(target, me), hears(target, me)), canSpeak(me))]);
export const auraOfDevotion = skill({ id: "aura-of-devotion", name: "Аура преданности", from: { sub: sub.devotion, level: 7 }, source: { book: books.phb, page: 86 } }, [paladinAura("Аура преданности", immuneTo([conditions.charmed]))]);
// ── Клятва Древних ──
const ancientsVinesSave = save([str, dex], spellDc, { against: [conditions.restrained] });
const ancientsVines = debuff({ id: "ancients-natures-wrath", name: "Опутан лозами", with: [conditions.restrained],
    parts: [saveEnds(ancientsVinesSave, on.turnEnd(bearer))] });
export const ancientsNaturesWrath = skill({ id: "ancients-natures-wrath", name: "Гнев природы", from: { sub: sub.ancients, level: 3 }, source: { book: books.phb, page: 87 } }, [
    { name: "Опутать", how: action, cost: [paladinChannel], at: creature(10, other, { sees: true }), check: ancientsVinesSave, do: [apply(ancientsVines)] },
]);
const ancientsTurned = debuff({ id: "ancients-turn-the-faithless", name: "Изгнан", mods: [...turned.mods, revealedForm()], ends: turned.ends });
export const ancientsTurnTheFaithless = skill({ id: "ancients-turn-the-faithless", name: "Изгнать неверного", from: { sub: sub.ancients, level: 3 }, source: { book: books.phb, page: 87 } }, [paladinTurning("Изгнать неверного", ancientsTurned, [types.fiend, types.fey], hears(target, me))]);
export const ancientsAuraOfWarding = skill({ id: "ancients-aura-of-warding", name: "Аура опеки", from: { sub: sub.ancients, level: 7 }, source: { book: books.phb, page: 87 } }, [passive("Аура опеки", [aura(10, friends, [resist("all", spellIs({}))])])]);
// ── Клятва мести ──
const vengeanceTerrified = debuff({ id: "vengeance-abjure-enemy", name: "Скован страхом", with: [conditions.frightened], mods: [speedSet(0)], needs: [active(conditions.frightened, bearer)], ends: [on.hurt(bearer)] });
const vengeanceSlowed = debuff({ id: "vengeance-abjure-enemy-slow", name: "Замедлен", mods: [speedTimes(0.5)], ends: [on.hurt(bearer)] });
export const vengeanceAbjureEnemy = skill({ id: "vengeance-abjure-enemy", name: "Порицание врага", from: { sub: sub.vengeance, level: 3 }, source: { book: books.phb, page: 88 } }, [
    { name: "Порицать", how: action, needs: [clericSymbol, canSpeak()], cost: [paladinChannel], at: creature(60, other, { sees: true, if: [not(isImmune(target, conditions.frightened))] }),
        check: save(wis, spellDc, { edges: [worse(isType(target, types.fiend, types.undead))], against: [conditions.frightened] }),
        do: [apply(vengeanceTerrified, minutes(1))], orElse: [apply(vengeanceSlowed, minutes(1))] },
]);
const vengeanceEnemy = debuff({ id: "vengeance-vow-of-enmity", name: "Обет вражды", mods: [adv(stats.incoming, same(actor, source))],
    ends: [on.dropped(bearer), on.applied(bearer, conditions.unconscious)] });
export const vengeanceVowOfEnmity = skill({ id: "vengeance-vow-of-enmity", name: "Обет вражды", from: { sub: sub.vengeance, level: 3 }, source: { book: books.phb, page: 88 } }, [
    { name: "Объявить врагом", how: bonus, needs: [canSpeak()], cost: [paladinChannel], at: creature(10, other, { sees: true }), do: [apply(vengeanceEnemy, minutes(1))] },
]);
export const vengeanceRelentlessAvenger = skill({ id: "vengeance-relentless-avenger", name: "Неумолимый мститель", from: { sub: sub.vengeance, level: 7 }, source: { book: books.phb, page: 88 } }, [
    { name: "Переместиться", how: free, on: on.struck(me, anyone, blowIs(blows.opportunity), succeeded), do: [move("walk", "half", { quiet: true })] },
]);
// ── Клятва вероломства ──
const treacheryDouble = zone({ id: "treachery-duplicate", name: "Двойник", shape: sphere(5) });
export const treacheryDuplicate = skill({ id: "treachery-duplicate", name: "Божественный канал · Двойник", from: { sub: sub.treachery, level: 3 }, source: { book: books.ua, page: 2 } }, [
    { name: "Создать двойника", how: action, cost: [paladinChannel], at: point(30, { free: true, sees: true }), do: [place(treacheryDouble, { lasts: concentration(minutes(1)) })] },
    { name: "Переместить двойника", how: bonus, needs: [placed(treacheryDouble)], at: point(120, { sees: true }), do: [shift(treacheryDouble, 30)] },
    { name: "Колдовать от двойника", how: free, on: on.cast(me), needs: [placed(treacheryDouble)], do: [bendSpell({ fromPlace: treacheryDouble })] },
    passive("Преимущество у двойника", [adv(stats.attack, within(5, victim), inside(treacheryDouble, victim), sees(victim, treacheryDouble))], placed(treacheryDouble)),
]);
const treacheryPoisoned = buff({ id: "treachery-poison", name: "Ядовитый удар", parts: [
        { name: "Ядовитый удар", how: auto, on: on.struck(anyone, anyone, withThis, succeeded), at: at(victim),
            do: [when([withAdvantage], [damage(sum(20, level(paladin)), poison, { flat: true })], [damage(sum(d(2, 10), level(paladin)), poison, { flat: true })]), endThis] },
    ] });
export const treacheryPoison = skill({ id: "treachery-poison", name: "Божественный канал · Ядовитый удар", from: { sub: sub.treachery, level: 3 }, source: { book: books.ua, page: 2 } }, [
    { name: "Отравить", how: bonus, cost: [paladinChannel], at: eitherAt(object("touch", "weapon"), object("touch", "ammo")), do: [apply(treacheryPoisoned, minutes(1))] },
]);
export const treacheryAura = skill({ id: "treachery-aura", name: "Аура вероломства", from: { sub: sub.treachery, level: 7 }, source: { book: books.ua, page: 3 } }, [
    passive("Преимущество вблизи", [adv(stats.attack, blowIs(blows.melee), any(both(isSide(victim, foe), beside(5, victim, foe)), both(isSide(victim, friends), beside(5, victim, friends))))]),
    { name: "Вероломный удар", how: reaction, on: on.miss(other, me, blowIs(blows.melee), within(5, actor)), cost: [uses(3, "short")],
        at: creature(5, anyone, { of: actor, if: [not(same(target, actor))] }),
        do: [when([not(isImmune(actor, conditions.charmed))], [again(acts.strike, { who: actor, repeatAttack: true, at: at(target) })])] },
]);
// ── Клятва славы ──
const gloryAthlete = buff({ id: "glory-channel-divinity-peerless-athlete", name: "Несравненный спортсмен", mods: [
        adv(stats.check(skills.athletics)), adv(stats.check(skills.acrobatics)), multiply(stats.carry, 2),
        jump("add", 10, movedAtLeast(10, bearer, true)), // Разбег — PHB с. 182.
    ] });
export const gloryChannelDivinityPeerlessAthlete = skill({ id: "glory-channel-divinity-peerless-athlete", name: "Божественный канал: Несравненный спортсмен", from: { sub: sub.glory, level: 3 }, source: { book: books.tce, page: 54 } }, [
    { name: "Несравненный спортсмен", how: bonus, cost: [paladinChannel], do: [apply(gloryAthlete, minutes(10))] },
]);
export const gloryChannelDivinityInspiringSmite = skill({ id: "glory-channel-divinity-inspiring-smite", name: "Божественный канал: Впечатляющий удар", from: { sub: sub.glory, level: 3 }, source: { book: books.tce, page: 54 } }, [
    { name: "Вдохновить", how: bonus, on: on.hurt(anyone, causedBy(me), from(divineSmite)), cost: [paladinChannel],
        at: around(30, chosen), do: [heal(sum(d(2, 8), level(paladin)), { temp: true, divide: true })] },
]);
const gloryQuickened = buff({ id: "glory-aura-of-alacrity", name: "Аура рвения", mods: [speed(10)] });
export const gloryAuraOfAlacrity = skill({ id: "glory-aura-of-alacrity", name: "Аура рвения", from: { sub: sub.glory, level: 7 }, source: { book: books.tce, page: 54 } }, [
    passive("Скорость", gloryQuickened.mods),
    { name: "Ускорить союзника", how: auto, on: on.turnStart(ally, within(5, victim)), needs: [able(me)], at: at(victim), do: [apply(gloryQuickened, untilTurnEnd(victim))] },
]);
// ── Клятва смотрителей ──
const watcherWill = buff({ id: "watchers-channel-divinity-watchers-will", name: "Воля смотрителей", mods: [adv(stats.save(int)), adv(stats.save(wis)), adv(stats.save(cha))] });
export const watchersChannelDivinityWatchersWill = skill({ id: "watchers-channel-divinity-watchers-will", name: "Божественный канал: Воля смотрителей", from: { sub: sub.watchers, level: 3 }, source: { book: books.tce, page: 55 } }, [
    { name: "Воля смотрителей", how: action, cost: [paladinChannel],
        do: [apply(watcherWill, minutes(1), { to: me }), each(creature(30, other, { sees: true, count: paladinCharisma }), apply(watcherWill, minutes(1)))] },
]);
// У этой клятвы изгнанный сохраняет реакции.
const watchersTurned = debuff({ id: "watchers-channel-divinity-abjure-the-extraplanar", name: "Изгнан", ends: turned.ends,
    mods: turned.mods.filter(m => m.m !== "ban" || !m.what.includes("reaction")) });
export const watchersChannelDivinityAbjureTheExtraplanar = skill({ id: "watchers-channel-divinity-abjure-the-extraplanar", name: "Божественный канал: Изгнание экстрапланара", from: { sub: sub.watchers, level: 3 }, source: { book: books.tce, page: 55 } }, [
    paladinTurning("Изгнать экстрапланара", watchersTurned, [types.aberration, types.celestial, types.elemental, types.fey, types.fiend], hears(target, me)),
]);
export const watchersAuraOfTheSentinel = skill({ id: "watchers-aura-of-the-sentinel", name: "Аура стража", from: { sub: sub.watchers, level: 7 }, source: { book: books.tce, page: 55 } }, [passive("Аура стража", [num(stats.initiative, prof), aura(10, chosen, [num(stats.initiative, prof, not(same(bearer, me)))])], able(me))]);
// ── Клятва короны ──
const crownChallenged = debuff({ id: "crown-champion-challenge", name: "Вызов чемпиона", needs: [able(bearer), within(30, bearer, source)],
    ends: [on.died(bearer)], parts: [{ name: "Остаться в пределах вызова", how: auto, on: on.leavesRadius(bearer, source, 30, movedBy("own")), do: [stop("move")] }] });
export const crownChampionChallenge = skill({ id: "crown-champion-challenge", name: "Божественный канал: вызов чемпиона", from: { sub: sub.crown, level: 3 }, source: { book: books.scag, page: 133 } }, [
    { name: "Бросить вызов", how: bonus, cost: [paladinChannel], at: around(30, other, { spare: "chosen", if: [sees(target, me)] }), check: save(wis, spellDc), do: [apply(crownChallenged)] },
]);
export const crownTurnTheTide = skill({ id: "crown-turn-the-tide", name: "Божественный канал: повернуть вспять", from: { sub: sub.crown, level: 3 }, source: { book: books.scag, page: 133 } }, [
    { name: "Повернуть вспять", how: bonus, cost: [paladinChannel], at: around(30, anyone, { spare: "chosen", if: [hears(target, me), hpIs(target, "belowHalf")] }), do: [heal(atLeast(sum(d(1, 6), mod(cha)), 1))] },
]);
const paladinTakeDamage = (feet) => ({ name: "Принять урон", how: reaction, on: on.damage(anyone, other, within(feet, victim)),
    do: [bendDamage({ toMe: true, ignores: "reductions" })] });
export const crownDivineAllegiance = skill({ id: "crown-divine-allegiance", name: "Божественная преданность", from: { sub: sub.crown, level: 7 }, source: { book: books.scag, page: 133 } }, [paladinTakeDamage(5)]);
// ── Клятва искупления ──
const peaceEnvoy = buff({ id: "redemption-channel-divinity", name: "Посол мира", mods: [num(stats.check(skills.persuasion), 5)] });
export const redemptionChannelDivinity = skill({ id: "redemption-channel-divinity", name: "Божественный канал", from: { sub: sub.redemption, level: 3 }, source: { book: books.xge, page: 46 } }, [
    { name: "Посол мира", how: bonus, cost: [paladinChannel], do: [apply(peaceEnvoy, minutes(10))] },
    { name: "Возмездие жестокости", how: reaction, on: on.struck(other, other, within(30, actor), numberFrom(of("dealt"), 1)),
        cost: [paladinChannel], at: at(actor), check: save(wis, spellDc, { half: true }), do: [damage(of("dealt"), radiant, { flat: true })] },
]);
export const redemptionAuraOfTheGuardian = skill({ id: "redemption-aura-of-the-guardian", name: "Аура стража", from: { sub: sub.redemption, level: 7 }, source: { book: books.xge, page: 46 } }, [paladinTakeDamage(10)]);
// ── Клятва покорения ──
const conquestFearSave = save(wis, spellDc, { against: [conditions.frightened] });
const conquestFright = debuff({ id: "conquest-channel-divinity", name: "Покоряющее присутствие", with: [conditions.frightened],
    needs: [active(conditions.frightened, bearer)], parts: [saveEnds(conquestFearSave, on.turnEnd(bearer))] });
export const conquestChannelDivinity = skill({ id: "conquest-channel-divinity", name: "Божественный канал", from: { sub: sub.conquest, level: 3 }, source: { book: books.xge, page: 47 } }, [
    { name: "Покоряющее присутствие", how: action, cost: [paladinChannel], at: around(30, other, { spare: "chosen" }), check: conquestFearSave, do: [apply(conquestFright, minutes(1))] },
    { name: "Направленный удар", how: free, on: on.attackRolled(me, anyone), cost: [paladinChannel], do: [bendRoll({ add: 10 })] },
]);
const fearsPaladin = (who) => both(mine(conditions.frightened, who), not(covered(who, me, "total")));
export const conquestAuraOfConquest = skill({ id: "conquest-aura-of-conquest", name: "Аура покорения", from: { sub: sub.conquest, level: 7 }, source: { book: books.xge, page: 47 } }, [
    passive("Аура покорения", [aura(10, other, [speedSet(0, "all", fearsPaladin(bearer))])], able(me)),
    { name: "Урон испуганному", how: auto, on: on.turnStart(other, within(10, victim), fearsPaladin(victim)), needs: [able(me)], at: at(victim), do: [damage(half(level(paladin)), psychic)] },
]);
