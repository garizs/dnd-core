// Умения варвара.
import { able, acBase, acid, action, active, actor, acts, adv, again, ally, any, anyone, apply, armHas, armorKinds, armors, around, asLong, at, atLeast, attack, attacked, attempt, aura, auto, ban, barbarian, bearer, bendDamage, bendRoll, beyond, blowIs, blows, bludgeoning, bonus, books, buff, byLevel, card, ceiling, cha, choice, chosen, cold, con, conditions, covered, creature, cube, d, damage, dc, dead, debuff, dex, did, difficult, dis, each, end, endThis, everyoneIn, exhaustion, fire, firstTime, flammable, foe, force, free, freeHands, friends, from, gain, gains, ground, half, hasReaction, heal, hears, hours, hpIs, ignore, immuneTo, isSide, itemStep, jump, jumpOnly, later, level, lightning, long, lose, me, mine, minutes, mod, move, multiply, myTurn, named, necrotic, not, num, numberFrom, object, of, on, oncePerTurn, option, other, ownWeapon, passive, pause, physical, pickOne, picked, piercing, poolLeft, place, point, poison, pool, prof, props, psychic, radiant, reaction, resist, same, save, say, sees, seesCause, skill, skills, slashing, source, speed, spend, sphere, stats, str, sub, succeeded, sum, surprised, table, target, tell, tempHp, test, thunder, times, tookDamage, touches, underwater, untilNextEnd, untilNextStart, untilShortRest, untilTurnEnd, uses, usesAbility, victim, weapon, wearing, when, wis, withThis, within, worn, zone } from "../kit/index.js";
// ── Варвар ──
export const rages = pool("rage", "Ярость", byLevel(barbarian, { 1: 2, 3: 3, 6: 4, 12: 5 }), "long");
export const rageBonus = named("rage-damage", "Урон ярости", byLevel(barbarian, { 1: 2, 9: 3 }));
const noHeavy = not(wearing(armorKinds.heavy));
export const raging = buff({ id: "rage", name: "Ярость", ends: [on.applied(me, conditions.unconscious)],
    mods: [adv(stats.check(str), noHeavy), adv(stats.save(str), noHeavy), resist(physical, noHeavy), ban(["cast", "concentrate"])],
    parts: [
        { name: "Урон ярости", how: auto, on: on.damage(me, anyone, blowIs(blows.melee, blows.weapon), usesAbility(str)), needs: [noHeavy], do: [bendDamage({ add: rageBonus })] },
        { name: "Гаснет", how: auto, on: on.turnEnd(me), needs: [not(attacked(me, foe, "sinceMyTurn")), not(tookDamage(me, { when: "sinceMyTurn" }))], do: [endThis] },
        { name: "Закончить", how: bonus, do: [endThis] },
    ] });
export const rage = skill({ id: "rage", name: "Ярость", from: { cls: barbarian, level: 1 }, source: { book: books.phb, page: 48 } }, [{ name: "Впасть в ярость", how: bonus, cost: [spend(rages)], do: [apply(raging, minutes(1), { to: me })] }]);
export const barbarianUnarmoredDefense = skill({ id: "barbarian-unarmored-defense", name: "Защита без доспехов", from: { cls: barbarian, level: 1 }, source: { book: books.phb, page: 48 } }, [passive("КД", [acBase(sum(10, mod(dex), mod(con)))], not(wearing(armorKinds.any)))]);
// Преимущество своё — только в этот ход, а открыт герой до следующего: срок один, свой ход проверяет условие.
export const recklessNow = buff({ id: "reckless-attack", name: "Безрассудно", mods: [adv(stats.attack, blowIs(blows.melee, blows.weapon), usesAbility(str), myTurn), adv(stats.incoming)] });
export const recklessAttack = skill({ id: "reckless-attack", name: "Безрассудная атака", from: { cls: barbarian, level: 2 }, source: { book: books.phb, page: 48 } }, [
    { name: "Атаковать безрассудно", how: free, on: on.attack(me, anyone), needs: [myTurn, firstTime("turn")], do: [apply(recklessNow, untilNextStart(me), { to: me })] },
]);
export const dangerSense = skill({ id: "danger-sense", name: "Чувство опасности", from: { cls: barbarian, level: 2 }, source: { book: books.phb, page: 48 } }, [
    passive("Преимущество", [adv(stats.save(dex), seesCause())], not(active(conditions.blinded)), not(active(conditions.deafened)), able(me)),
]);
const frenzied = buff({ id: "frenzy", name: "Бешенство", parts: [
        { name: "Удар в бешенстве", how: bonus, needs: [not(did(rage))], do: [again(acts.meleeStrike)] },
        { name: "Истощение", how: auto, on: on.ended(bearer), do: [apply(exhaustion, undefined, { to: bearer, stacks: 1 })] },
    ] });
export const frenzy = skill({ id: "frenzy", name: "Бешенство", from: { sub: sub.berserker, level: 3 }, source: { book: books.phb, page: 49 } }, [
    { name: "Впасть в бешенство", how: free, on: on.applied(me, raging), do: [apply(frenzied, asLong(active(raging)), { to: me })] },
]);
export const fastMovement = skill({ id: "fast-movement", name: "Быстрое передвижение", from: { cls: barbarian, level: 5 }, source: { book: books.phb, page: 49 } }, [passive("Скорость", [speed(10)], noHeavy)]);
const mindlessStates = [conditions.charmed, conditions.frightened];
export const mindlessRage = skill({ id: "mindless-rage", name: "Бездумная ярость", from: { sub: sub.berserker, level: 6 }, source: { book: books.phb, page: 49 } }, [passive("Не очаровать, не испугать", [immuneTo(mindlessStates), pause(mindlessStates)], active(raging))]);
export const feralInstinct = skill({ id: "feral-instinct", name: "Дикий инстинкт", from: { cls: barbarian, level: 7 }, source: { book: books.phb, page: 49 } }, [
    passive("Инициатива", [adv(stats.initiative)]),
    // Застигнутый врасплох ничего другого в этот ход всё равно не может, поэтому «прежде всего остального» выполняется само.
    { name: "Ярость врасплох", how: auto, on: on.turnStart(me), needs: [surprised(me), not(active(conditions.incapacitated, me)), numberFrom(poolLeft(rages), 1), not(active(raging))], do: [end([conditions.surprised], { to: me }), again(rage)] },
]);
export const brutalCritical1Die = skill({ id: "brutal-critical-1-die", name: "Сильный критический удар (1 кость)", from: { cls: barbarian, level: 9 }, source: { book: books.phb, page: 49 } }, [passive("Лишняя кость крита", [weapon([blows.melee], { critDice: 1 })])]);
const presenceFear = debuff({ id: "intimidating-presence", name: "Запуган присутствием", with: [conditions.frightened], parts: [
        { name: "Испуг проходит", how: auto, on: on.turnEnd(bearer), needs: [any(not(sees(bearer, source)), beyond(60, bearer, source))], do: [endThis] },
    ] });
const presenceResisted = buff({ id: "intimidating-presence-resisted", name: "Не поддался запугиванию" });
export const intimidatingPresence = skill({ id: "intimidating-presence", name: "Пугающее присутствие", from: { sub: sub.berserker, level: 10 }, source: { book: books.phb, page: 49 } }, [
    { name: "Запугать", how: action, at: creature(30, other, { sees: true, if: [any(sees(target, me), hears(target, me)), not(mine(presenceResisted))] }), check: save(wis, dc(cha)),
        do: [apply(presenceFear, untilNextEnd(me))], orElse: [apply(presenceResisted, hours(24))] },
    { name: "Продлить испуг", how: action, at: creature("any", other, { if: [mine(presenceFear)] }), do: [apply(presenceFear, untilNextEnd(me))] },
]);
// Ступени копит сам эффект: первая ступень — Сл 10, каждое применение добавляет ещё одну, отдых снимает все.
const relentlessStand = buff({ id: "relentless-rage", name: "Непреклонная ярость", stacks: Infinity, parts: [
        { name: "Устоять на 1 хите", how: free, on: on.dropped(bearer), needs: [active(raging), not(dead(bearer))], at: at(bearer), check: save(con, sum(5, times(5, of("stacks")))), orElse: [heal(1, { to: bearer })] },
    ] });
export const relentlessRage = skill({ id: "relentless-rage", name: "Непреклонная ярость", from: { cls: barbarian, level: 11 }, source: { book: books.phb, page: 49 } }, [
    { name: "Готов устоять", how: auto, on: on.applied(me, raging), needs: [not(active(relentlessStand))], do: [apply(relentlessStand, untilShortRest, { to: me, stacks: 1 })] },
    { name: "Устоять труднее", how: auto, on: on.used(me, relentlessStand), do: [apply(relentlessStand, untilShortRest, { to: me, stacks: 1 })] },
]);
// ── Путь тотемного воина ──
export const totemWarriorSpiritSeeker = card({ id: "totem-warrior-spirit-seeker", name: "Искатель духов", from: { sub: sub.totemWarrior, level: 3 }, source: { book: books.phb, page: 50 } }, { how: long(minutes(10)) });
export const totemWarriorTotemSpiritBear = skill({ id: "totem-warrior-totem-spirit-bear", name: "Медведь", from: { sub: sub.totemWarrior, level: 3, selected: true }, source: { book: books.phb, page: 50 } }, [
    passive("Сопротивление всему", [resist([acid, bludgeoning, cold, fire, force, lightning, necrotic, piercing, poison, radiant, slashing, thunder])], active(raging)),
]);
export const totemWarriorTotemSpiritEagle = skill({ id: "totem-warrior-totem-spirit-eagle", name: "Орёл", from: { sub: sub.totemWarrior, level: 3, selected: true }, source: { book: books.phb, page: 50 } }, [
    passive("Помеха ударам вслед", [dis(stats.incoming, blowIs(blows.opportunity))], active(raging), noHeavy),
    { name: "Рывок", how: bonus, needs: [active(raging), noHeavy], do: [again(acts.dash)] },
]);
export const totemWarriorTotemSpiritWolf = skill({ id: "totem-warrior-totem-spirit-wolf", name: "Волк", from: { sub: sub.totemWarrior, level: 3, selected: true }, source: { book: books.phb, page: 50 } }, [
    passive("Стая", [aura(5, foe, [adv(stats.incoming, blowIs(blows.melee), isSide(actor, ally))])], active(raging)),
]);
export const totemWarriorTotemSpiritElk = skill({ id: "totem-warrior-totem-spirit-elk", name: "Тотемный дух: лось", from: { sub: sub.totemWarrior, level: 3, selected: true }, source: { book: books.scag, page: 122 } }, [passive("Скорость", [speed(15)], active(raging), noHeavy)]);
export const totemWarriorTotemSpiritTiger = skill({ id: "totem-warrior-totem-spirit-tiger", name: "Тотемный дух: тигр", from: { sub: sub.totemWarrior, level: 3, selected: true }, source: { book: books.scag, page: 122 } }, [passive("Прыжок", [jumpOnly("long", "add", 10), jumpOnly("high", "add", 3)], active(raging))]);
export const totemWarriorAspectOfTheBeastBear = skill({ id: "totem-warrior-aspect-of-the-beast-bear", name: "Медведь", from: { sub: sub.totemWarrior, level: 6, selected: true }, source: { book: books.phb, page: 50 } }, [
    passive("Сила медведя", [multiply(stats.carry, 2), adv(stats.check(str), say("Толкаете, тянете, поднимаете или ломаете предмет"))]),
]);
export const totemWarriorAspectOfTheBeastEagle = skill({ id: "totem-warrior-aspect-of-the-beast-eagle", name: "Орёл", from: { sub: sub.totemWarrior, level: 6, selected: true }, source: { book: books.phb, page: 50 } }, [
    passive("Тусклый свет не мешает", [ignore("dimLight")]),
    { name: "Орлиный взор", how: free, do: [tell("Видит ясно на милю, мелкие детали — за сто футов")] },
]);
export const totemWarriorAspectOfTheBeastElk = card({ id: "totem-warrior-aspect-of-the-beast-elk", name: "Аспект зверя: лось", from: { sub: sub.totemWarrior, level: 6, selected: true }, source: { book: books.scag, page: 122 } });
export const totemWarriorAspectOfTheBeastWolf = card({ id: "totem-warrior-aspect-of-the-beast-wolf", name: "Волк", from: { sub: sub.totemWarrior, level: 6, selected: true }, source: { book: books.phb, page: 50 } });
export const totemWarriorSpiritWalker = card({ id: "totem-warrior-spirit-walker", name: "Гуляющий с духами", from: { sub: sub.totemWarrior, level: 10 }, source: { book: books.phb, page: 50 } }, { how: long(minutes(11)) });
export const instinctivePounce = skill({ id: "instinctive-pounce", name: "Инстинктивный бросок", from: { cls: barbarian, level: 7, selected: true }, source: { book: books.tce, page: 24 } }, [{ name: "Рвануть вперёд", how: free, on: on.used(me, rage), do: [move("walk", "half", { to: me })] }]);
// ── Путь дикой магии ──
export const pathOfWildMagicMagicAwareness = card({ id: "path-of-wild-magic-magic-awareness", name: "Магическая осведомлённость", from: { sub: sub.pathOfWildMagic, level: 3 }, source: { book: books.tce, page: 24 } }, { how: action, cost: [uses(prof, "long")] });
const wildSurgeDc = dc(con), wildUntilRageEnds = asLong(active(raging));
const wildBlink = move("teleport", 30, { to: me }), wildBlinkTo = point(30, { free: true, sees: true });
const wildBlinking = buff({ id: "wild-surge-teleport", name: "Дикая магия: телепорт", parts: [{ name: "Телепорт", how: bonus, at: wildBlinkTo, do: [wildBlink] }] });
const wildSpirit = zone({ id: "wild-surge-spirit", name: "Дух дикой магии", shape: sphere(5) });
const wildSpiritNear = creature(30, anyone, { sees: true });
const wildSpiritCall = [
    place(wildSpirit, { range: 5, around: target }),
    later(on.turnEnd(anyone), each(everyoneIn(wildSpirit, anyone), attempt(save(dex, wildSurgeDc), [damage(d(1, 6), force)])), end([wildSpirit])),
];
const wildSpirits = buff({ id: "wild-surge-spirits", name: "Дикая магия: духи", parts: [{ name: "Новый дух", how: bonus, at: wildSpiritNear, do: wildSpiritCall }] });
// Висит на самом оружии: носитель — оно, source — варвар.
const wildWeapon = buff({ id: "wild-surge-weapon", name: "Дикая магия: оружие", mods: [weapon("any", { type: force, props: [props.light, props.thrown], range: [20, 60] }, withThis)], parts: [
        { name: "Вернуть в руку", how: auto, on: on.turnEnd(anyone), needs: [not(touches(source, bearer))], do: [itemStep("call", "any", { to: source })] },
    ] });
const wildRetort = buff({ id: "wild-surge-retort", name: "Дикая магия: ответ", parts: [{ name: "Ответный урон", how: auto, on: on.hit(anyone, bearer), at: at(actor), do: [damage(d(1, 6), force)] }] });
const wildLights = buff({ id: "wild-surge-lights", name: "Дикая магия: огни", mods: [aura(10, friends, [num(stats.ac, 1)])] });
const wildThicket = buff({ id: "wild-surge-thicket", name: "Дикая магия: заросли", mods: [aura(15, foe, [difficult()])] });
const wildBolt = attempt(save(con, wildSurgeDc), [damage(d(1, 6), radiant), apply(conditions.blinded, untilNextStart(me))], undefined, { at: creature(30, other, { sees: true }) });
const wildBolts = buff({ id: "wild-surge-bolts", name: "Дикая магия: лучи", parts: [{ name: "Луч света", how: bonus, do: [wildBolt] }] });
const wildSurgeTable = table(d(1, 8), [
    { to: 1, name: "Щупальца", do: [attempt(save(con, wildSurgeDc), [damage(d(1, 12), necrotic)], undefined, { at: around(30, other, { sees: true, spare: "chosen" }) }), tempHp(d(1, 12), me)] },
    { to: 2, name: "Телепорт", at: wildBlinkTo, do: [wildBlink, apply(wildBlinking, wildUntilRageEnds, { to: me })] },
    { to: 3, name: "Взрывной дух", at: wildSpiritNear, do: [...wildSpiritCall, apply(wildSpirits, wildUntilRageEnds, { to: me })] },
    { to: 4, name: "Силовое оружие", at: object("touch", "weapon", { if: [touches(me, target)] }), do: [apply(wildWeapon, wildUntilRageEnds)] },
    { to: 5, name: "Ответный урон", do: [apply(wildRetort, wildUntilRageEnds, { to: me })] },
    { to: 6, name: "Защитные огни", do: [apply(wildLights, wildUntilRageEnds, { to: me })] },
    { to: 7, name: "Заросли", do: [apply(wildThicket, wildUntilRageEnds, { to: me })] },
    { to: 8, name: "Луч света", do: [wildBolt, apply(wildBolts, wildUntilRageEnds, { to: me })] },
]);
export const pathOfWildMagicWildSurge = skill({ id: "path-of-wild-magic-wild-surge", name: "Всплеск дикости", from: { sub: sub.pathOfWildMagic, level: 3 }, source: { book: books.tce, page: 24 } }, [{ name: "Всплеск", how: auto, on: on.applied(me, raging), do: [wildSurgeTable] }]);
export const bolsteringMagics = pool("bolstering-magic", "Поддерживающая магия", prof, "long");
const bolstered = buff({ id: "bolstering-magic", name: "Поддержан магией", mods: [num(stats.attack, d(1, 3)), num(stats.checks, d(1, 3))] });
export const pathOfWildMagicBolsteringMagic = skill({ id: "path-of-wild-magic-bolstering-magic", name: "Поддерживающая магия", from: { sub: sub.pathOfWildMagic, level: 6 }, source: { book: books.tce, page: 25 } }, [
    { name: "Добавка к броскам", how: action, cost: [spend(bolsteringMagics)], at: creature("touch", anyone), do: [apply(bolstered, minutes(10))] },
    { name: "Вернуть ячейку", how: action, cost: [spend(bolsteringMagics), uses(1, "long", "target")], at: creature("touch", anyone), do: [gain("slot", 1, d(1, 3))] },
]);
export const pathOfWildMagicUnstableBacklash = skill({ id: "path-of-wild-magic-unstable-backlash", name: "Нестабильная отдача", from: { sub: sub.pathOfWildMagic, level: 10 }, source: { book: books.tce, page: 25 } }, [
    { name: "Новый всплеск", how: reaction, on: [on.hurt(me), on.saveFailed(me)], needs: [active(raging)],
        do: [end([wildBlinking, wildSpirits, wildRetort, wildLights, wildThicket, wildBolts], { to: me }), each(object("any", "weapon", { if: [mine(wildWeapon)] }), end([wildWeapon])), wildSurgeTable] },
]);
// ── Путь зверя ──
export const beastBite = ownWeapon("beast-bite", "Укус зверя");
export const beastClaws = ownWeapon("beast-claws", "Когти зверя");
export const beastTail = ownWeapon("beast-tail", "Хвост зверя");
const beastBiting = buff({ id: "form-of-the-beast-bite", name: "Форма зверя: укус", mods: [weapon([beastBite], { die: d(1, 8), type: piercing, ability: str, proficient: true })], parts: [
        // Половину хитов смотрим до попадания, лечим, когда урон уже нанесён.
        { name: "Укус лечит", how: auto, on: on.hit(me, anyone, armHas(beastBite)), needs: [hpIs(me, "belowHalf")], cost: [oncePerTurn], do: [later(on.hurt(victim), heal(prof, { to: me }))] },
    ] });
const beastClawed = buff({ id: "form-of-the-beast-claws", name: "Форма зверя: когти", mods: [weapon([beastClaws], { die: d(1, 6), type: slashing, ability: str, proficient: true }, freeHands(1))], parts: [
        { name: "Ещё удар когтями", how: free, on: on.attack(me, anyone, armHas(beastClaws), from(acts.attack)), cost: [oncePerTurn], do: [again(acts.meleeStrike, { arm: [beastClaws], asPartOf: true })] },
    ] });
const beastTailed = buff({ id: "form-of-the-beast-tail", name: "Форма зверя: хвост", mods: [weapon([beastTail], { die: d(1, 8), type: piercing, ability: str, proficient: true, props: [props.reach] })], parts: [
        { name: "Отбить хвостом", how: reaction, on: on.hit(other, me), needs: [sees(me, actor), within(10, actor)], do: [bendRoll({ addAc: d(1, 8) })] },
    ] });
export const beastForm = choice("form-of-the-beast", "Форма зверя", [beastBiting, beastClawed, beastTailed]);
export const pathOfTheBeastFormOfTheBeast = skill({ id: "path-of-the-beast-form-of-the-beast", name: "Форма зверя", from: { sub: sub.pathOfTheBeast, level: 3 }, source: { book: books.tce, page: 25 } }, [
    { name: "Преобразиться", how: free, on: on.applied(me, raging), choose: [beastForm], do: [apply(beastForm, asLong(active(raging)), { to: me })] },
]);
const soulSwim = option("swim", "Плавание"), soulClimb = option("climb", "Лазание"), soulJump = option("jump", "Прыжок");
const bestialSoul = choice("bestial-soul", "Звериная душа", [soulSwim, soulClimb, soulJump], { kept: "shortRest" });
const beastLeap = buff({ id: "bestial-soul-leap", name: "Звериный прыжок", mods: [jump("add", of("power"))], ends: [on.used(me, acts.jump)] });
export const pathOfTheBeastBestialSoul = skill({ id: "path-of-the-beast-bestial-soul", name: "Звериная душа", from: { sub: sub.pathOfTheBeast, level: 6 }, source: { book: books.tce, page: 26 } }, [
    passive("Магическое оружие", [weapon([beastBite, beastClaws, beastTail], { magical: true })]),
    { name: "Выбрать облик", how: auto, on: [on.shortRest(me), on.longRest(me)], choose: [bestialSoul] },
    passive("Плавание", [gains("swim", "walk"), immuneTo("suffocation", underwater(me))], picked(bestialSoul, soulSwim)),
    passive("Лазание", [gains("climb", "walk"), ceiling], picked(bestialSoul, soulClimb)),
    { name: "Дальний прыжок", how: free, needs: [picked(bestialSoul, soulJump)], cost: [oncePerTurn], check: test(skills.athletics, 0), do: [apply(beastLeap, untilTurnEnd(me), { to: me, power: of("checkTotal") })] },
]);
// Без реакции натравить нельзя, остаётся только боль.
const furyLash = option("lash-out", "Натравить"), furyPain = option("pain", "Психический урон"), furyHurts = damage(d(2, 12), psychic);
export const pathOfTheBeastInfectiousFury = skill({ id: "path-of-the-beast-infectious-fury", name: "Заразная ярость", from: { sub: sub.pathOfTheBeast, level: 10 }, source: { book: books.tce, page: 26 } }, [
    { name: "Заразить яростью", how: free, on: on.hit(me, anyone, blowIs(blows.natural)), needs: [active(raging)], cost: [uses(prof, "long")], at: at(victim), check: save(wis, dc(con)), do: [when([hasReaction(target)], [pickOne({ option: furyLash, do: [lose("reaction", 1, target), again(acts.meleeStrike, { who: target, at: creature("weapon", other, { sees: true }) })] }, { option: furyPain, do: [furyHurts] })], [furyHurts])] },
]);
// ── Путь бушующего в бою ──
export const battleragerArmor = skill({ id: "battlerager-armor", name: "Броня бушующего в бою", from: { sub: sub.battlerager, level: 3 }, source: { book: books.scag, page: 121 } }, [
    { name: "Удар шипами", how: bonus, needs: [active(raging), wearing(armors.spikedArmor)], at: creature(5, other), check: attack("melee", str), do: [damage(sum(d(1, 4), mod(str)), piercing)] },
    { name: "Шипы при захвате", how: auto, on: on.used(me, acts.grapple, from(acts.attack), succeeded), needs: [wearing(armors.spikedArmor)], at: at(victim), do: [damage(3, piercing)] },
]);
export const battleragerRecklessAbandon = skill({ id: "battlerager-reckless-abandon", name: "Полное безрассудство", from: { sub: sub.battlerager, level: 6 }, source: { book: books.scag, page: 121 } }, [
    { name: "Временные хиты", how: auto, on: on.used(me, recklessAttack), needs: [active(raging)], do: [tempHp(atLeast(mod(con), 1), me, { lasts: asLong(active(raging)) })] },
]);
export const battleragerCharge = skill({ id: "battlerager-charge", name: "Налёт бушующего в бою", from: { sub: sub.battlerager, level: 10 }, source: { book: books.scag, page: 121 } }, [{ name: "Рывок", how: bonus, needs: [active(raging)], do: [again(acts.dash)] }]);
// ── Путь буревестника ──
export const stormDesert = option("desert", "Пустыня"), stormSea = option("sea", "Море"), stormTundra = option("tundra", "Тундра");
export const stormEnvironment = choice("storm-environment", "Среда бури", [stormDesert, stormSea, stormTundra], { kept: "level" });
const stormOpen = not(covered(target, me, "total")), stormGrowth = byLevel(barbarian, { 3: 2, 5: 3, 10: 4 });
const stormScorch = { at: around(10, other, { if: [stormOpen] }), do: [damage(stormGrowth, fire)] };
const stormShock = { at: creature(10, other, { sees: true, if: [stormOpen] }), check: save(dex, dc(con), { half: true }), do: [damage(byLevel(barbarian, { 3: d(1, 6), 10: d(2, 6) }), lightning)] };
const stormShelter = { at: around(10, anyone, { if: [stormOpen], spare: "chosen" }), do: [tempHp(stormGrowth)] };
export const stormHeraldStormAura = skill({ id: "storm-herald-storm-aura", name: "Аура бури", from: { sub: sub.stormHerald, level: 3 }, source: { book: books.xge, page: 14 } }, [
    { name: "Пустыня: ярость", how: auto, on: on.applied(me, raging), needs: [picked(stormEnvironment, stormDesert)], ...stormScorch },
    { name: "Пустыня", how: bonus, needs: [active(raging), picked(stormEnvironment, stormDesert)], ...stormScorch },
    { name: "Море: ярость", how: free, on: on.applied(me, raging), needs: [picked(stormEnvironment, stormSea)], ...stormShock },
    { name: "Море", how: bonus, needs: [active(raging), picked(stormEnvironment, stormSea)], ...stormShock },
    { name: "Тундра: ярость", how: free, on: on.applied(me, raging), needs: [picked(stormEnvironment, stormTundra)], ...stormShelter },
    { name: "Тундра", how: bonus, needs: [active(raging), picked(stormEnvironment, stormTundra)], ...stormShelter },
], { choose: [stormEnvironment] });
const stormIce = zone({ id: "storm-soul-ice", name: "Ледяной куб", shape: cube(5), blocks: ["move"] });
export const stormHeraldStormSoul = skill({ id: "storm-herald-storm-soul", name: "Душа бури", from: { sub: sub.stormHerald, level: 6 }, source: { book: books.xge, page: 15 } }, [
    passive("Пустыня: стойкость", [resist([fire]), immuneTo("extremeHeat")], picked(stormEnvironment, stormDesert)),
    { name: "Поджечь предмет", how: action, needs: [picked(stormEnvironment, stormDesert)], at: object("touch", "any", { if: [not(worn(target)), flammable(target)] }), do: [itemStep("ignite")] },
    passive("Море: стойкость", [resist([lightning]), immuneTo("suffocation", underwater(me)), gains("swim", 30)], picked(stormEnvironment, stormSea)),
    passive("Тундра: стойкость", [resist([cold]), immuneTo("extremeCold")], picked(stormEnvironment, stormTundra)),
    { name: "Заморозить воду", how: action, needs: [picked(stormEnvironment, stormTundra)], at: point("touch", { free: true, if: [ground("water", target)] }), do: [place(stormIce, { lasts: minutes(1) })] },
]);
const stormSheltered = not(covered(bearer, me, "total"));
export const stormHeraldShieldingStorm = skill({ id: "storm-herald-shielding-storm", name: "Ограждающая буря", from: { sub: sub.stormHerald, level: 10 }, source: { book: books.xge, page: 15 } }, [
    passive("Пустыня", [aura(10, chosen, [resist([fire], stormSheltered)])], active(raging), picked(stormEnvironment, stormDesert)),
    passive("Море", [aura(10, chosen, [resist([lightning], stormSheltered)])], active(raging), picked(stormEnvironment, stormSea)),
    passive("Тундра", [aura(10, chosen, [resist([cold], stormSheltered)])], active(raging), picked(stormEnvironment, stormTundra)),
]);
// ── Путь предка-хранителя ──
// Именно сопротивление, а не половина: со своим сопротивлением цели оно не складывается.
const ancestorsWard = buff({ id: "ancestral-protectors-ward", name: "Прикрыт предками", mods: [resist("all")], ends: [on.hurt(bearer)] });
const ancestorsHaunt = debuff({ id: "ancestral-protectors", name: "Призраки предков", mods: [dis(stats.attack, not(same(victim, source)))], ends: [on.ended(source, raging)], parts: [
        { name: "Защита других", how: auto, on: on.hit(bearer, anyone), needs: [not(same(victim, source))], at: at(victim), do: [apply(ancestorsWard, untilTurnEnd(actor))] },
    ] });
export const ancestralGuardianAncestralProtectors = skill({ id: "ancestral-guardian-ancestral-protectors", name: "Древние защитники", from: { sub: sub.ancestralGuardian, level: 3 }, source: { book: books.xge, page: 15 } }, [
    { name: "Призраки мешают", how: auto, on: on.hit(me, anyone), needs: [active(raging), myTurn, firstTime("turn")], at: at(victim), do: [apply(ancestorsHaunt, untilNextStart(me))] },
]);
export const ancestralGuardianSpiritShield = skill({ id: "ancestral-guardian-spirit-shield", name: "Щит предков", from: { sub: sub.ancestralGuardian, level: 6 }, source: { book: books.xge, page: 15 } }, [
    { name: "Щит предков", how: reaction, on: on.damage(anyone, other), needs: [active(raging), sees(me, victim), within(30, victim)], do: [bendDamage({ less: byLevel(barbarian, { 6: d(2, 6), 10: d(3, 6) }) })] },
]);
export const ancestralGuardianConsultTheSpirits = card({ id: "ancestral-guardian-consult-the-spirits", name: "Совет предков", from: { sub: sub.ancestralGuardian, level: 10 }, source: { book: books.xge, page: 15 } }, { cost: [uses(1, "short")] });
// ── Путь фанатика ──
const divineFuryType = choice("divine-fury", "Вид божественного гнева", [necrotic, radiant], { kept: "level" });
export const zealotDivineFury = skill({ id: "zealot-divine-fury", name: "Божественный гнев", from: { sub: sub.zealot, level: 3 }, source: { book: books.xge, page: 16 } }, [
    { name: "Божественный гнев", how: auto, on: on.damage(me, anyone, blowIs(blows.weapon)), needs: [active(raging), myTurn, firstTime("turn")], do: [bendDamage({ add: sum(d(1, 6), half(level(barbarian))), type: divineFuryType })] },
], { choose: [divineFuryType] });
export const zealotWarriorOfTheGods = card({ id: "zealot-warrior-of-the-gods", name: "Воин богов", from: { sub: sub.zealot, level: 3 }, source: { book: books.xge, page: 16 } });
const fanaticFocused = buff({ id: "fanatical-focus", name: "Концентрация фанатика", parts: [
        { name: "Перебросить спасбросок", how: free, on: on.saveFailed(bearer), do: [bendRoll({ reroll: "takeNew" }), endThis] },
    ] });
export const zealotFanaticalFocus = skill({ id: "zealot-fanatical-focus", name: "Концентрация фанатика", from: { sub: sub.zealot, level: 6 }, source: { book: books.xge, page: 16 } }, [{ name: "Собраться", how: auto, on: on.applied(me, raging), do: [apply(fanaticFocused, asLong(active(raging)), { to: me })] }]);
const zealousCry = buff({ id: "zealous-presence", name: "Клич фанатика", mods: [adv(stats.attack), adv(stats.saves)] });
export const zealotZealousPresence = skill({ id: "zealot-zealous-presence", name: "Фанатичное присутствие", from: { sub: sub.zealot, level: 10 }, source: { book: books.xge, page: 16 } }, [
    { name: "Боевой клич", how: bonus, cost: [uses(1, "long")], at: creature(60, other, { count: 10, if: [hears(target, me)] }), do: [apply(zealousCry, untilNextStart(me))] },
]);
