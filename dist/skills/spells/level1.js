// Заклинания 1 круга.
import { above, acBase, acid, action, active, actor, acts, adv, again, airborne, ally, any, anyone, apply, area, armorKinds, around, at, atMost, attack, attempt, auto, away, ban, bearer, being, bendDamage, bendRoll, bendSpell, beside, bestiary, better, beyond, blowIs, blows, bludgeoning, bonus, books, both, breakFree, buff, bySlot, canSee, castMod, cause, causedBy, cha, choice, clear, cold, con, concentration, conditions, cone, conscious, control, covered, creature, cube, cylinder, d, damage, damageIs, days, debuff, dex, difficult, dis, dismiss, each, end, endThis, everyoneIn, fallSpeed, falling, fire, firstTime, foe, force, forever, free, friends, from, ground, hasReaction, heal, hears, hours, hpIs, ignore, immuneDamage, immuneTo, inside, int, isImmune, isObject, isSide, isType, item, itemStep, jump, later, lifted, light, lightning, line, linked, long, lose, me, mine, minutes, mod, move, must, myTurn, necrotic, not, num, object, obscured, of, on, option, order, other, passive, picked, piercing, place, point, poison, psychic, radiant, reaction, reactionOf, resist, revealed, same, save, saveAgainst, saveEnds, say, schools, scoreFrom, scoreUpTo, sees, setTo, sizeFrom, sizeUpTo, sizes, skills, slot, source, speed, speedZero, spell, spellCard, spellDc, spellIs, sphere, square, stats, stop, str, sum, summon, summoned, target, tell, tempHp, tempHpFrom, test, through, thunder, times, transform, turnOf, types, understands, unseen, untilNextEnd, untilNextStart, untilTurnEnd, useUp, uses, victim, wears, when, whileSpell, willing, wis, within, worn, zone } from "../kit/index.js";
// ── Вне боя: только карточка в листе ──
export const alarm = spellCard({ id: "alarm", name: "Сигнал тревоги", level: 1, school: schools.abjuration, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 275 } });
export const silentImage = spellCard({ id: "silent-image", name: "Безмолвный образ", level: 1, school: schools.illusion, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 212 } });
export const disguiseSelf = spellCard({ id: "disguise-self", name: "Маскировка", level: 1, school: schools.illusion, cast: action, components: ["v", "s"], source: { book: books.phb, page: 237 } });
export const illusoryScript = spellCard({ id: "illusory-script", name: "Невидимое письмо", level: 1, school: schools.illusion, cast: long(minutes(1)), components: ["s", "m"], ritual: true, material: { gold: 10, used: true }, source: { book: books.phb, page: 242 } });
export const detectPoisonAndDisease = spellCard({ id: "detect-poison-and-disease", name: "Обнаружение болезней и яда", level: 1, school: schools.divination, cast: action, components: ["v", "s", "m"], ritual: true, concentration: true, source: { book: books.phb, page: 244 } });
export const detectEvilAndGood = spellCard({ id: "detect-evil-and-good", name: "Обнаружение добра и зла", level: 1, school: schools.divination, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 244 } });
export const detectMagic = spellCard({ id: "detect-magic", name: "Обнаружение магии", level: 1, school: schools.divination, cast: action, components: ["v", "s"], ritual: true, concentration: true, source: { book: books.phb, page: 244 } });
export const identify = spellCard({ id: "identify", name: "Опознание", level: 1, school: schools.divination, cast: long(minutes(1)), components: ["v", "s", "m"], ritual: true, material: { gold: 100 }, source: { book: books.phb, page: 250 } });
export const purifyFoodAndDrink = spellCard({ id: "purify-food-and-drink", name: "Очищение пищи и питья", level: 1, school: schools.transmutation, cast: action, components: ["v", "s"], ritual: true, source: { book: books.phb, page: 253 } });
export const comprehendLanguages = spellCard({ id: "comprehend-languages", name: "Понимание языков", level: 1, school: schools.divination, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 261 } });
export const speakWithAnimals = spellCard({ id: "speak-with-animals", name: "Разговор с животными", level: 1, school: schools.divination, cast: action, components: ["v", "s"], ritual: true, source: { book: books.phb, page: 271 } });
// ── Фамильяр ──
export const familiarForms = choice("find-familiar-form", "Облик", [bestiary.bat, bestiary.cat, bestiary.crab, bestiary.frog,
    bestiary.hawk, bestiary.lizard, bestiary.octopus, bestiary.owl, bestiary.poisonousSnake, bestiary.quipper,
    bestiary.rat, bestiary.raven, bestiary.seaHorse, bestiary.spider, bestiary.weasel]);
const familiarNature = choice("find-familiar-type", "Дух", [types.celestial, types.fey, types.fiend]);
const familiarSenses = buff({ id: "find-familiar-senses", name: "Чувства фамильяра", mods: [through(summoned), ban(["see", "hear"])] });
const pocketed = buff({ id: "find-familiar-pocket", name: "Карманное измерение", mods: [away("demiplane")] });
const familiarHere = not(active(pocketed, summoned));
export const familiarAttackBan = ban(["attack"]);
export const familiarSpirit = buff({ id: "find-familiar-spirit", name: "Фамильяр", parts: [
        passive("Без атак", [familiarAttackBan]),
    ] });
export const familiarBond = buff({ id: "find-familiar", name: "Связь с фамильяром", single: true, ends: [on.dropped(summoned)], parts: [
        { name: "Приказ", how: free, on: on.turnStart(summoned), needs: [familiarHere], do: [order()] },
        { name: "Чувства фамильяра", how: action, needs: [familiarHere, within(100, summoned)], do: [apply(familiarSenses, untilNextStart(me))] },
        { name: "Касание", how: free, on: on.cast(bearer, spellIs({ range: "touch" })), needs: [familiarHere, within(100, summoned)],
            cost: [reactionOf(summoned)], do: [bendSpell({ fromPlace: summoned })] },
        { name: "Временно отослать", how: action, needs: [familiarHere], do: [apply(pocketed, whileSpell, { to: summoned })] },
        { name: "Вернуть", how: action, needs: [active(pocketed, summoned)], at: point(30, { free: true }),
            do: [end([pocketed], { to: summoned }), move("teleport", 30, { to: summoned, of: bearer })] },
        { name: "Отпустить", how: action, do: [dismiss(familiarForms), endThis] },
    ] });
export const findFamiliar = spell({ id: "find-familiar", name: "Поиск фамильяра", level: 1, school: schools.conjuration, cast: long(hours(1)), components: ["v", "s", "m"], ritual: true, material: { gold: 10, used: true }, source: { book: books.phb, page: 260 } }, [
    { name: "Призвать", how: long(hours(1)), needs: [not(active(familiarBond))], at: point(10, { free: true }), choose: [familiarForms, familiarNature],
        do: [apply(familiarBond, forever, { to: me }), summon(familiarForms, { asType: familiarNature, turn: "own", under: "me", lasts: whileSpell }),
            apply(familiarSpirit, whileSpell, { to: summoned })] },
    { name: "Сменить облик", how: long(hours(1)), needs: [active(familiarBond)], choose: [familiarForms], do: [transform(familiarForms, forever, summoned)] },
]);
// ── Заклинания на существо ──
const minuteFocus = concentration(minutes(1));
const unarmoredCreature = not(wears(target, armorKinds.any));
const willingTouch = creature("touch", anyone, { if: [willing(target)] });
const laughing = debuff({ id: "hideous-laughter", name: "Приступ хохота", with: [conditions.incapacitated], mods: [ban(["stand"])],
    parts: [saveEnds(save(wis, spellDc), on.turnEnd(bearer)), saveEnds(save(wis, spellDc, { edges: [better()] }), on.hurt(bearer))] });
export const hideousLaughter = spell({ id: "hideous-laughter", name: "Жуткий смех Таши", level: 1, school: schools.enchantment, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 224 } }, [{ name: "Рассмешить", how: action, at: creature(30, anyone, { sees: true, if: [scoreFrom(target, int, 5)] }),
        check: save(wis, spellDc), do: [apply(conditions.prone), apply(laughing, minuteFocus)] }]);
const blessed = buff({ id: "bless", name: "Благословение", mods: [num(stats.attack, d(1, 4)), num(stats.saves, d(1, 4))] });
export const bless = spell({ id: "bless", name: "Благословение", level: 1, school: schools.enchantment, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 212 } }, [{ name: "Благословить", how: action, at: creature(30, anyone, { count: sum(3, above(1, 1)) }), do: [apply(blessed, minuteFocus)] }]);
export const magicBerry = item("goodberry", "Чудо-ягода");
export const goodberry = spell({ id: "goodberry", name: "Чудо-ягоды", level: 1, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 288 } }, [{ name: "Создать ягоды", how: action, do: [itemStep("make", magicBerry, { count: 10, lasts: hours(24), parts: [
                    { name: "Съесть", how: action, cost: [useUp(magicBerry)], do: [heal(1)] },
                ] })] }]);
const duelistFree = buff({ id: "compelled-duel-free", name: "Свободное движение" });
const duelist = debuff({ id: "compelled-duel", name: "Вызван на дуэль", mods: [dis(stats.attack, not(same(victim, source)))],
    ends: [on.attack(source, anyone, not(same(victim, bearer))), on.targeted(source, foe, spellIs({}), not(same(victim, bearer))),
        on.hurt(bearer, causedBy(ally)), on.targeted(ally, bearer, spellIs({ harmful: true })), on.turnEnd(source, beyond(30, bearer, source))],
    parts: [{ name: "Отойти", how: auto, on: on.leavesRadius(bearer, source, 30), needs: [not(active(duelistFree, bearer))], at: at(bearer),
            check: save(wis, spellDc), do: [stop("move")], orElse: [apply(duelistFree, untilTurnEnd(bearer))] }] });
export const compelledDuel = spell({ id: "compelled-duel", name: "Вызов на дуэль", level: 1, school: schools.enchantment, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 218 } }, [{ name: "Вызвать", how: bonus, at: creature(30, other, { sees: true }), check: save(wis, spellDc), do: [apply(duelist, minuteFocus)] }]);
const mortalTarget = not(isType(target, types.construct, types.undead));
const terror = debuff({ id: "cause-fear", name: "Вызов страха", with: [conditions.frightened], parts: [saveEnds(save(wis, spellDc), on.turnEnd(bearer))] });
export const causeFear = spell({ id: "cause-fear", name: "Вызов страха", level: 1, school: schools.necromancy, cast: action, components: ["v"], concentration: true, source: { book: books.xge, page: 148 } }, [{ name: "Испугать", how: action, at: creature(60, anyone, { sees: true, count: slot, apart: 30, if: [mortalTarget] }),
        check: save(wis, spellDc), do: [apply(terror, minuteFocus)] }]);
const heroic = buff({ id: "heroism", name: "Героизм", mods: [immuneTo([conditions.frightened])], parts: [
        { name: "Отвага", how: auto, on: on.turnStart(bearer), do: [tempHp(castMod, bearer, { lasts: whileSpell })] },
    ] });
export const heroism = spell({ id: "heroism", name: "Героизм", level: 1, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 219 } }, [{ name: "Вдохновить", how: action, at: creature("touch", anyone, { count: slot, if: [willing(target)] }), do: [apply(heroic, minuteFocus)] }]);
const agathysFrost = buff({ id: "armor-of-agathys", name: "Доспех Агатиса", parts: [
        { name: "Ответный холод", how: auto, on: on.hit(anyone, bearer, blowIs(blows.melee)), needs: [tempHpFrom("this", bearer)],
            at: at(actor), do: [damage(times(slot, 5), cold)] },
    ] });
export const armorOfAgathys = spell({ id: "armor-of-agathys", name: "Доспех Агатиса", level: 1, school: schools.abjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 222 } }, [{ name: "Надеть доспех", how: action, do: [apply(agathysFrost, hours(1)), tempHp(times(slot, 5), me, { lasts: whileSpell })] }]);
export const armoredByMagic = buff({ id: "mage-armor", name: "Доспехи мага", needs: [not(wears(bearer, armorKinds.any))],
    mods: [acBase(sum(13, mod(dex)))], parts: [{ name: "Отменить", by: source, how: action, do: [endThis] }] });
export const mageArmor = spell({ id: "mage-armor", name: "Доспехи мага", level: 1, school: schools.abjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 222 } }, [{ name: "Защитить", how: action, at: creature("touch", anyone, { if: [unarmoredCreature, willing(target)] }), do: [apply(armoredByMagic, hours(8))] }]);
const friendlyBeast = debuff({ id: "animal-friendship", name: "Дружба с животными", with: [conditions.charmed], ends: [on.hurt(bearer, causedBy(friends))] });
export const animalFriendship = spell({ id: "animal-friendship", name: "Дружба с животными", level: 1, school: schools.enchantment, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 224 } }, [{ name: "Подружиться", how: action, at: creature(30, anyone, { sees: true, count: slot,
            if: [isType(target, types.beast), scoreUpTo(target, int, 3), sees(target, me), hears(target, me)] }),
        check: save(wis, spellDc), do: [apply(friendlyBeast, hours(24))] }]);
const bondedBeast = buff({ id: "beast-bond", name: "Звериные узы", parts: [
        passive("Атака рядом с хозяином", [adv(stats.attack, within(5, victim, source), sees(source, victim))], sees(bearer, source), sees(source, bearer)),
    ] });
export const beastBond = spell({ id: "beast-bond", name: "Звериные узы", level: 1, school: schools.divination, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.xge, page: 150 } }, [{ name: "Связать", how: action, at: creature("touch", anyone, { if: [isType(target, types.beast),
                scoreUpTo(target, int, 3), any(isSide(target, ally), mine(conditions.charmed))] }), do: [apply(bondedBeast, concentration(minutes(10)))] }]);
const alienKind = (who) => isType(who, types.aberration, types.celestial, types.elemental, types.fey, types.fiend, types.undead);
const protectedFromAliens = buff({ id: "protection-from-evil-and-good", name: "Защита от добра и зла",
    mods: [dis(stats.incoming, alienKind(actor)), immuneTo([conditions.charmed, conditions.frightened], alienKind(cause)), immuneTo("possession", alienKind(cause))],
    parts: [passive("Повторный спасбросок", [adv(stats.saves, alienKind(cause), saveAgainst(conditions.charmed, conditions.frightened, "possession"))])] });
export const protectionFromEvilAndGood = spell({ id: "protection-from-evil-and-good", name: "Защита от добра и зла", level: 1, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, material: { used: true }, source: { book: books.phb, page: 227 } }, [{ name: "Защитить", how: action, at: willingTouch, do: [apply(protectedFromAliens, concentration(minutes(10)))] }]);
// ── Удары и кары ──
const divineLight = buff({ id: "divine-favor", name: "Божественное благоволение", parts: [
        { name: "Сияние", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon)), do: [bendDamage({ add: d(1, 4), type: radiant })] },
    ] });
export const divineFavor = spell({ id: "divine-favor", name: "Божественное благоволение", level: 1, school: schools.evocation, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 212 } }, [{ name: "Наполнить сиянием", how: bonus, do: [apply(divineLight, minuteFocus)] }]);
const firstWeaponHit = (mode) => on.damage(bearer, anyone, blowIs(blows.weapon, mode), firstTime("effect"));
const wrathFear = debuff({ id: "wrathful-smite-fear", name: "Гневная кара", with: [conditions.frightened], parts: [
        { name: "Успокоиться", how: action, check: test(wis, spellDc), do: [endThis, end("concentration", { to: source })] },
    ] });
const wrathReadied = buff({ id: "wrathful-smite", name: "Гневная кара", parts: [
        { name: "Гневный удар", how: auto, on: firstWeaponHit(blows.melee), at: at(victim),
            do: [bendDamage({ add: d(1, 6), type: psychic }), when([not(isObject(target))], [attempt(save(wis, spellDc), [apply(wrathFear, concentration(whileSpell))])]), endThis] },
    ] });
export const wrathfulSmite = spell({ id: "wrathful-smite", name: "Гневная кара", level: 1, school: schools.evocation, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 220 } }, [{ name: "Подготовить", how: bonus, do: [apply(wrathReadied, minuteFocus)] }]);
const thunderReadied = buff({ id: "thunderous-smite", name: "Громовая кара", parts: [
        { name: "Громовой удар", how: auto, on: firstWeaponHit(blows.melee), at: at(victim), audible: 300,
            do: [bendDamage({ add: d(2, 6), type: thunder }), when([not(isObject(target))], [attempt(save(str, spellDc), [move("push", 10), apply(conditions.prone)])]), endThis] },
    ] });
export const thunderousSmite = spell({ id: "thunderous-smite", name: "Громовая кара", level: 1, school: schools.evocation, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 221 } }, [{ name: "Подготовить", how: bonus, do: [apply(thunderReadied, minuteFocus)] }]);
const thornsReadied = buff({ id: "hail-of-thorns", name: "Град шипов", parts: [
        { name: "Шипы", how: auto, on: on.hit(bearer, anyone, blowIs(blows.weapon, blows.ranged)), at: around(5, anyone, { of: victim }),
            check: save(dex, spellDc, { half: true }), do: [damage(d(atMost(slot, 6), 10), piercing, { flat: true })], anyway: [endThis] },
    ] });
export const hailOfThorns = spell({ id: "hail-of-thorns", name: "Град шипов", level: 1, school: schools.conjuration, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 220 } }, [{ name: "Подготовить", how: bonus, do: [apply(thornsReadied, minuteFocus)] }]);
// ── Метки и заклинания с повторным действием ──
const witchArc = debuff({ id: "witch-bolt", name: "Ведьмин снаряд", needs: [within(30, bearer, source), not(covered(bearer, source, "total"))], parts: [
        { name: "Разряд", how: action, by: source, at: at(bearer), do: [damage(d(1, 12), lightning)] },
        { name: "Разрыв дуги", how: auto, on: on.acted(source, action), needs: [not(from("this"))], do: [endThis] },
    ] });
export const witchBolt = spell({ id: "witch-bolt", name: "Ведьмин снаряд", level: 1, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 213 } }, [{ name: "Удар", how: action, at: creature(30, anyone), check: attack("ranged", "spell"),
        do: [damage(sum(d(1, 12), above(1, d(1, 12))), lightning), apply(witchArc, minuteFocus)] }]);
const preyLasts = bySlot({ 1: concentration(hours(1)), 3: concentration(hours(8)), 5: concentration(hours(24)) });
const markTransfer = (id, mark, aim) => {
    const transfer = buff({ id: id + "-transfer", name: "Перенос метки", parts: [
            { name: "Перенести", how: bonus, at: aim, do: [apply(mark, concentration(whileSpell)), endThis] },
        ] });
    return { name: "Новая цель", how: auto, on: on.dropped(anyone, undefined, mine(mark, actor)), at: at(bearer),
        do: [end([mark], { to: actor }), later(on.turnStart(bearer), apply(transfer, whileSpell, { to: bearer }))] };
};
const preyMark = debuff({ id: "hunters-mark", name: "Добыча", single: true });
const preyTarget = creature(90, anyone, { sees: true });
const hunting = buff({ id: "hunters-mark-caster", name: "Метка охотника", parts: [
        { name: "Урон по добыче", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon), mine(preyMark, victim)), do: [bendDamage({ add: d(1, 6), type: "blow" })] },
        passive("Выслеживание", [adv(stats.check(skills.perception), mine(preyMark)), adv(stats.check(skills.survival), mine(preyMark))]),
        markTransfer("hunters-mark", preyMark, preyTarget),
    ] });
export const huntersMark = spell({ id: "hunters-mark", name: "Метка охотника", level: 1, school: schools.divination, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 239 } }, [{ name: "Пометить", how: bonus, at: preyTarget, do: [apply(hunting, preyLasts, { to: me }), apply(preyMark, whileSpell)] }]);
const acidCoating = debuff({ id: "tashas-caustic-brew", name: "Облит кислотой", parts: [
        { name: "Кислота", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(sum(d(2, 4), above(1, d(2, 4))), acid)] },
        { name: "Смыть", how: action, helpers: 5, do: [endThis] },
    ] });
export const tashasCausticBrew = spell({ id: "tashas-caustic-brew", name: "Едкое варево Таши", level: 1, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.tce, page: 106 } }, [{ name: "Выплеснуть", how: action, at: area(line(30, 5), "self", other), check: save(dex, spellDc), do: [apply(acidCoating, minuteFocus)] }]);
const guidingLight = debuff({ id: "guiding-bolt", name: "Направленный снаряд", mods: [adv(stats.incoming)], ends: [on.attackRolled(anyone, bearer)] });
export const guidingBolt = spell({ id: "guiding-bolt", name: "Направленный снаряд", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 242 } }, [{ name: "Снаряд", how: action, at: creature(120, anyone), check: attack("ranged", "spell"),
        do: [damage(sum(d(4, 6), above(1, d(1, 6))), radiant), apply(guidingLight, untilNextEnd(me))] }]);
const fairyGlow = debuff({ id: "faerie-fire", name: "Огонь фей", mods: [light(0, 10), adv(stats.incoming, sees(actor, bearer)), revealed()] });
export const faerieFire = spell({ id: "faerie-fire", name: "Огонь фей", level: 1, school: schools.evocation, cast: action, components: ["v"], concentration: true, source: { book: books.phb, page: 249 } }, [{ name: "Подсветить", how: action, at: area(cube(20), 60, anyone, { objects: true }),
        check: save(dex, spellDc, { fails: [isObject(target)] }), do: [apply(fairyGlow, minuteFocus)] }]);
// ── Следующее попадание ──
const ensnared = debuff({ id: "ensnaring-strike-vines", name: "Опутан лозами", with: [conditions.restrained], parts: [
        { name: "Шипы", how: auto, on: on.turnStart(bearer), at: at(bearer), do: [damage(d(slot, 6), piercing)] },
        breakFree(action, test(str, spellDc), { helpers: 5 }),
    ] });
// PHB, с. 250: любая атака оружием, включая дальнобойную.
const ensnaringVines = buff({ id: "ensnaring-strike", name: "Опутывающий удар", parts: [
        { name: "Лозы", how: auto, on: on.hit(bearer, anyone, blowIs(blows.weapon), firstTime("effect")), at: at(victim),
            check: save(str, spellDc, { edges: [better(sizeFrom(target, sizes.large))] }), do: [apply(ensnared, whileSpell)], orElse: [endThis] },
    ] });
export const ensnaringStrike = spell({ id: "ensnaring-strike", name: "Опутывающий удар", level: 1, school: schools.conjuration, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 250 } }, [{ name: "Подготовить", how: bonus, do: [apply(ensnaringVines, minuteFocus)] }]);
const smiteFlames = debuff({ id: "searing-smite-fire", name: "Горит", ends: [on.doused(bearer)], parts: [
        saveEnds(save(con, spellDc), on.turnStart(bearer), [damage(d(1, 6), fire)]),
        { name: "Потушить", how: action, helpers: 5, do: [endThis] },
        { name: "Огонь погас", how: auto, on: on.ended(bearer), do: [end("concentration", { to: source })] },
    ] });
const smiteReadied = buff({ id: "searing-smite", name: "Палящая кара", parts: [
        { name: "Палящий удар", how: auto, on: firstWeaponHit(blows.melee), at: at(victim),
            do: [bendDamage({ add: d(slot, 6), type: fire }), apply(smiteFlames, concentration(whileSpell)), endThis] },
    ] });
export const searingSmite = spell({ id: "searing-smite", name: "Палящая кара", level: 1, school: schools.evocation, cast: bonus, components: ["v"], concentration: true, source: { book: books.phb, page: 255 } }, [{ name: "Подготовить", how: bonus, do: [apply(smiteReadied, minuteFocus)] }]);
const zephyrSpeed = buff({ id: "zephyr-strike-speed", name: "Скорость Зефира", mods: [speed(30)] });
const zephyrBlow = buff({ id: "zephyr-strike-blow", name: "Удар Зефира", ends: [on.struck(bearer, anyone)], parts: [
        { name: "Урон", how: auto, on: on.damage(bearer, anyone, blowIs(blows.weapon)), do: [bendDamage({ add: d(1, 8), type: force })] },
    ] });
const zephyrWind = buff({ id: "zephyr-strike", name: "Ветер Зефира", mods: [ignore("opportunity")], parts: [
        { name: "Усилить удар", how: free, on: on.attack(bearer, anyone, blowIs(blows.weapon)), needs: [myTurn], cost: [uses(1, "never", "effect")],
            do: [bendRoll({ mode: "advantage" }), apply(zephyrBlow, untilTurnEnd(me), { to: bearer }), later(on.struck(me, anyone), apply(zephyrSpeed, untilTurnEnd(me), { to: me }))] },
    ] });
export const zephyrStrike = spell({ id: "zephyr-strike", name: "Удар Зефира", level: 1, school: schools.transmutation, cast: bonus, components: ["v"], concentration: true, source: { book: books.xge, page: 168 } }, [{ name: "Подготовить", how: bonus, do: [apply(zephyrWind, minuteFocus)] }]);
// ── Реакции ──
const absorbType = (type) => {
    const charged = buff({ id: "absorb-elements-hit-" + type.id, name: "Заряженный удар", parts: [
            { name: "Разряд", how: auto, on: on.damage(bearer, anyone, blowIs(blows.melee)), do: [bendDamage({ add: d(slot, 6), type }), endThis] },
        ] });
    const protectedSelf = buff({ id: "absorb-elements-" + type.id, name: "Поглощение стихий", mods: [resist([type])] });
    return { name: type.name, how: reaction, on: on.damage(anyone, me, damageIs(type)), do: [apply(protectedSelf, untilNextStart(me)),
            later(on.turnStart(me), apply(charged, untilTurnEnd(me), { to: me }))] };
};
export const absorbElements = spell({ id: "absorb-elements", name: "Поглощение стихий", level: 1, school: schools.abjuration, cast: reaction, components: ["s"], source: { book: books.xge, page: 159 } }, [absorbType(acid), absorbType(cold), absorbType(fire), absorbType(lightning), absorbType(thunder)]);
const safeDescent = buff({ id: "feather-fall", name: "Падение пёрышком", mods: [fallSpeed(60), ignore("fall")], parts: [
        { name: "Приземлиться", how: auto, on: on.landed(bearer), do: [endThis] },
    ] });
export const featherFall = spell({ id: "feather-fall", name: "Падение пёрышком", level: 1, school: schools.transmutation, cast: reaction, components: ["v", "m"], source: { book: books.phb, page: 253 } }, [{ name: "Замедлить падение", how: reaction, on: on.fell(anyone, within(60, victim)),
        at: creature(60, anyone, { count: 5, if: [falling(target)] }), do: [apply(safeDescent, minutes(1))] }]);
export const magicMissile = spell({ id: "magic-missile", name: "Волшебная стрела", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 216 } }, [{ name: "Дротики", how: action, at: creature(120, anyone, { sees: true, count: sum(3, above(1, 1)), repeat: true }),
        do: [damage(sum(d(1, 4), 1), force)] }]);
export const shieldBarrier = buff({ id: "shield", name: "Щит", mods: [num(stats.ac, 5), immuneDamage([force], from(magicMissile))] });
export const shield = spell({ id: "shield", name: "Щит", level: 1, school: schools.abjuration, cast: reaction, components: ["v", "s"], source: { book: books.phb, page: 288 } }, [{ name: "Защититься", how: reaction, on: [on.hit(anyone, me), on.targeted(anyone, me, from(magicMissile))],
        do: [apply(shieldBarrier, untilNextStart(me), { to: me }), when([not(from(magicMissile))], [bendRoll({ vsAc: of("ac", me) })])] }]);
// ── Защита и движение ──
const protectionFaith = buff({ id: "shield-of-faith", name: "Щит веры", mods: [num(stats.ac, 2)] });
export const shieldOfFaith = spell({ id: "shield-of-faith", name: "Щит веры", level: 1, school: schools.abjuration, cast: bonus, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 288 } }, [{ name: "Защитить", how: bonus, at: creature(60, anyone), do: [apply(protectionFaith, concentration(minutes(10)))] }]);
export const falseLife = spell({ id: "false-life", name: "Псевдожизнь", level: 1, school: schools.necromancy, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 269 } }, [{ name: "Укрепиться", how: action, do: [tempHp(sum(d(1, 4), 4, above(1, 5)), me, { lasts: hours(1) })] }]);
const striding = buff({ id: "longstrider", name: "Скороход", mods: [speed(10, "all")] });
export const longstrider = spell({ id: "longstrider", name: "Скороход", level: 1, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 276 } }, [{ name: "Ускорить", how: action, at: creature("touch", anyone, { count: slot }), do: [apply(striding, hours(1))] }]);
const jumping = buff({ id: "jump", name: "Прыжок", mods: [jump("times", 3)] });
export const jumpSpell = spell({ id: "jump", name: "Прыжок", level: 1, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 269 } }, [{ name: "Усилить прыжок", how: action, at: creature("touch", anyone), do: [apply(jumping, minutes(1))] }]);
const retreating = buff({ id: "expeditious-retreat", name: "Поспешное отступление", parts: [
        { name: "Рывок", how: bonus, do: [again(acts.dash)] },
    ] });
export const expeditiousRetreat = spell({ id: "expeditious-retreat", name: "Поспешное отступление", level: 1, school: schools.transmutation, cast: bonus, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 262 } }, [{ name: "Рывок", how: bonus, do: [apply(retreating, concentration(minutes(10))), again(acts.dash)] }]);
const sanctuaryWard = buff({ id: "sanctuary", name: "Убежище", ends: [on.attack(bearer, anyone), on.targeted(bearer, foe, spellIs({}))],
    parts: [{ name: "Сменить цель", how: auto, on: on.targeted(anyone, bearer, any(blowIs(blows.melee), blowIs(blows.ranged), both(spellIs({ harmful: true }), not(spellIs({ area: true }))))), at: at(actor), check: save(wis, spellDc),
            do: [stop("act", { redirect: "another" })] }] });
export const sanctuary = spell({ id: "sanctuary", name: "Убежище", level: 1, school: schools.abjuration, cast: bonus, components: ["v", "s", "m"], source: { book: books.phb, page: 284 } }, [{ name: "Оберегать", how: bonus, at: creature(30, anyone), do: [apply(sanctuaryWard, minutes(1))] }]);
// ── Проклятия и приказы ──
const reducedRoll = times(d(1, 4), -1);
const cursedBane = debuff({ id: "bane", name: "Порча", mods: [num(stats.attack, reducedRoll), num(stats.saves, reducedRoll)] });
export const bane = spell({ id: "bane", name: "Порча", level: 1, school: schools.enchantment, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 262 } }, [{ name: "Навести порчу", how: action, at: creature(30, anyone, { sees: true, count: sum(3, above(1, 1)) }),
        check: save(cha, spellDc), do: [apply(cursedBane, minuteFocus)] }]);
const hexWeakness = choice("hex-stat", "Характеристика", [str, dex, con, int, wis, cha]);
const hexTarget = debuff({ id: "hex", name: "Сглаз", single: true, nature: "curse", mods: [dis(stats.check(hexWeakness))],
    parts: [{ name: "Проклятие снято", how: auto, on: on.ended(bearer), needs: [hpIs(bearer, "positive")], do: [end("concentration", { to: source })] }] });
const hexCaster = buff({ id: "hex-caster", name: "Сглаз", parts: [
        { name: "Урон по проклятому", how: auto, on: on.damage(bearer, anyone, mine(hexTarget, victim), any(blowIs(blows.melee), blowIs(blows.ranged))),
            do: [bendDamage({ add: d(1, 6), type: necrotic })] },
        markTransfer("hex", hexTarget, preyTarget),
    ] });
export const hex = spell({ id: "hex", name: "Сглаз", level: 1, school: schools.enchantment, cast: bonus, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 275 } }, [{ name: "Проклясть", how: bonus, at: preyTarget, choose: [hexWeakness], do: [apply(hexCaster, preyLasts, { to: me }), apply(hexTarget, whileSpell)] }]);
const charmedFriend = debuff({ id: "charm-person", name: "Дружелюбный знакомый", with: [conditions.charmed],
    ends: [on.hurt(bearer, causedBy(friends)), on.targeted(friends, bearer, spellIs({ harmful: true }))] });
export const charmPerson = spell({ id: "charm-person", name: "Очарование личности", level: 1, school: schools.enchantment, cast: action, components: ["v", "s"], source: { book: books.phb, page: 253 } }, [{ name: "Очаровать", how: action, at: creature(30, anyone, { sees: true, count: slot, apart: 30, if: [isType(target, types.humanoid)] }),
        check: save(wis, spellDc, { edges: [better(isSide(target, foe))] }), do: [apply(charmedFriend, hours(1))] }]);
const hoverHalt = debuff({ id: "command-hover", name: "Стой", mods: [ban(["action", "bonus"]), must("stay")] });
const obeying = debuff({ id: "command-halt", name: "Стой", mods: [ban(["move", "action", "bonus"])] });
const commandApproach = option("command-approach", "Подойди"), commandDrop = option("command-drop", "Брось"), commandFlee = option("command-flee", "Беги");
const commandProne = option("command-prone", "Ниц"), commandHalt = option("command-halt", "Стой"), commandOther = option("command-other", "Иное слово");
const orderWord = choice("command-word", "Приказ", [commandApproach, commandDrop, commandFlee, commandProne, commandHalt, commandOther]);
const commanded = debuff({ id: "command", name: "Исполняет приказ", mods: [
        control("rule", { steps: [move("approach", "speed", { of: source, to: bearer })] }, picked(orderWord, commandApproach)),
        control("rule", { steps: [again(acts.dash, { who: bearer }), move("flee", "speed", { of: source, to: bearer })] }, picked(orderWord, commandFlee)),
        control("gm", {}, picked(orderWord, commandOther)),
    ], parts: [
        { name: "Не выполнить", how: auto, on: on.turnStart(bearer), needs: [any(both(picked(orderWord, commandFlee, commandApproach), speedZero(bearer)), both(picked(orderWord, commandProne), isImmune(bearer, conditions.prone)))], do: [endThis] },
        { name: "Невыполнимо", how: free, needs: [picked(orderWord, commandOther)], do: [endThis] },
        { name: "Брось", how: auto, on: on.turnStart(bearer), needs: [picked(orderWord, commandDrop)], do: [itemStep("drop", "held"), apply(obeying, untilTurnEnd(bearer))] },
        { name: "Ниц", how: auto, on: on.turnStart(bearer), needs: [picked(orderWord, commandProne)], do: [apply(conditions.prone), apply(obeying, untilTurnEnd(bearer))] },
        { name: "Стой", how: auto, on: on.turnStart(bearer), needs: [any(picked(orderWord, commandHalt), both(picked(orderWord, commandApproach), within(5, bearer, source)))], do: [when([airborne(bearer)], [apply(hoverHalt, untilTurnEnd(bearer))], [apply(obeying, untilTurnEnd(bearer))])] },
        { name: "Рядом", how: auto, on: on.near(bearer, source, 5), needs: [turnOf(bearer), picked(orderWord, commandApproach)], do: [apply(obeying, untilTurnEnd(bearer))] },
    ] });
export const command = spell({ id: "command", name: "Приказ", level: 1, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.phb, page: 266 } }, [{ name: "Приказать", how: action, choose: [orderWord], at: creature(60, anyone, { sees: true, count: slot, apart: 30,
            if: [not(isType(target, types.undead)), understands(target), hears(target, me), any(not(picked(orderWord, commandOther)), say("Приказ выполним и не причиняет прямого вреда"))] }), check: save(wis, spellDc), do: [apply(commanded, untilNextEnd(target))] }]);
// ── Запас хитов от меньшего к большему ──
export const colorSpray = spell({ id: "color-spray", name: "Сверкающие брызги", level: 1, school: schools.illusion, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 274 } }, [{ name: "Ослепить", how: action, at: area(cone(15), "self", other, {
            hpPool: sum(d(6, 10), above(1, d(2, 10))), if: [conscious(target), canSee(target)]
        }),
        do: [apply(conditions.blinded, untilNextEnd(me))] }]);
const deeplyAsleep = debuff({ id: "sleep", name: "Магический сон", with: [conditions.unconscious], ends: [on.hurt(bearer)], parts: [
        { name: "Разбудить", how: action, helpers: 5, do: [endThis] },
    ] });
export const sleep = spell({ id: "sleep", name: "Усыпление", level: 1, school: schools.enchantment, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 286 } }, [{ name: "Усыпить", how: action, at: area(sphere(20), 90, anyone, {
            hpPool: sum(d(5, 8), above(1, d(2, 8))), if: [conscious(target), not(isType(target, types.undead)), not(isImmune(target, conditions.charmed)), not(isImmune(target, "magicSleep"))]
        }),
        do: [apply(deeplyAsleep, minutes(1))] }]);
// ── Места и помощники ──
const servantForce = being({ id: "unseen-servant", name: "Невидимый слуга", ac: 10, hp: 1, mods: [setTo(stats.score(str), 2), unseen(), ban(["attack"])] });
const servantOrders = buff({ id: "unseen-servant-orders", name: "Невидимый слуга", ends: [on.dropped(summoned)], parts: [
        { name: "Приказать", how: bonus, cost: [uses(1, "ownTurn")], do: [move("walk", 15, { to: summoned }),
                when([beyond(60, summoned)], [dismiss(servantForce), endThis], [itemStep("use", "any", { to: summoned })])] },
    ] });
export const unseenServant = spell({ id: "unseen-servant", name: "Невидимый слуга", level: 1, school: schools.conjuration, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 243 } }, [{ name: "Призвать", how: action, at: point(60, { free: true, if: [ground("ground", target)] }),
        do: [apply(servantOrders, hours(1), { to: me }), summon(servantForce, { turn: "none", under: "me", lasts: whileSpell })] }]);
export const tangled = debuff({ id: "entangle", name: "Опутан растениями", with: [conditions.restrained], parts: [breakFree(action, test(str, spellDc))] });
export const entanglingPlants = zone({ id: "entangle", name: "Цепкие растения", shape: square(20, 5), mods: [difficult()] });
export const entangle = spell({ id: "entangle", name: "Опутывание", level: 1, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 250 } }, [{ name: "Опутать", how: action, at: point(90, { if: [ground("ground", target)] }),
        do: [place(entanglingPlants, { lasts: minuteFocus }), each(everyoneIn(entanglingPlants, anyone), attempt(save(str, spellDc), [apply(tangled, whileSpell)]))] }]);
const suspended = debuff({ id: "snare", name: "В силке", with: [conditions.restrained], mods: [lifted(3)],
    parts: [saveEnds(save(dex, spellDc), on.turnEnd(bearer)), breakFree(action, test(skills.arcana, spellDc), { helpers: 5 })] });
const snareRope = item("rope-foot", "Фут верёвки");
const snareLoop = zone({ id: "snare", name: "Силок", shape: sphere(5), hidden: test(skills.investigation, spellDc), parts: [
        { name: "Подвесить", how: auto, on: on.entered(anyone), needs: [inside("this"), ground("ground", victim), not(airborne(victim)), sizeFrom(victim, sizes.small), sizeUpTo(victim, sizes.large), firstTime("effect")],
            at: at(victim), check: save(dex, spellDc), do: [apply(suspended, whileSpell), later(on.ended(victim, suspended), endThis)], orElse: [endThis] },
    ] });
export const snare = spell({ id: "snare", name: "Силок", level: 1, school: schools.abjuration, cast: long(minutes(1)), components: ["v", "s", "m"], material: { used: true, what: snareRope, count: 25 }, source: { book: books.xge, page: 164 } }, [{ name: "Поставить", how: long(minutes(1)), at: point("touch", { if: [ground("ground", target)] }), do: [place(snareLoop, { lasts: hours(8) })] }]);
const greasyPatch = zone({ id: "grease", name: "Скользкий жир", shape: square(10, 5), mods: [difficult()], parts: [
        { name: "Поскользнуться", how: auto, on: [on.eachEntry(anyone), on.turnEnd(anyone)], needs: [inside("this")], at: at(victim), check: save(dex, spellDc), do: [apply(conditions.prone)] },
    ] });
export const grease = spell({ id: "grease", name: "Скольжение", level: 1, school: schools.conjuration, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 276 } }, [{ name: "Разлить", how: action, at: point(60, { if: [ground("ground", target)] }),
        do: [place(greasyPatch, { lasts: minutes(1) }), each(everyoneIn(greasyPatch, anyone), attempt(save(dex, spellDc), [apply(conditions.prone)]))] }]);
const hoveringDisk = zone({ id: "floating-disk", name: "Парящий диск", shape: sphere(1.5),
    follows: me, followAt: 20, stepLimit: 10, maxRange: 100 });
export const floatingDisk = spell({ id: "floating-disk", name: "Тензеров парящий диск", level: 1, school: schools.conjuration, cast: action, components: ["v", "s", "m"], ritual: true, source: { book: books.phb, page: 283 } }, [{ name: "Создать диск", how: action, at: point(30, { sees: true, free: true }), do: [place(hoveringDisk, { lasts: hours(1) }), tell("Держит до 500 фунтов")] }]);
const denseFog = zone({ id: "fog-cloud", name: "Туманное облако", shape: sphere(times(20, slot)), corners: true,
    fog: true, mods: [obscured("heavy")], ends: [on.wind(10)] });
export const fogCloud = spell({ id: "fog-cloud", name: "Туманное облако", level: 1, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 283 } }, [{ name: "Напустить туман", how: action, at: point(120), do: [place(denseFog, { lasts: concentration(hours(1)) })] }]);
const waterCube = area(cube(sum(30, above(1, 5))), 30, anyone);
const gallonOfWater = item("water-gallon", "Галлон воды");
export const createOrDestroyWater = spell({ id: "create-or-destroy-water", name: "Сотворение или уничтожение воды", level: 1, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 279 } }, [
    { name: "Дождь", how: action, at: waterCube, do: [itemStep("douse")] },
    { name: "Убрать туман", how: action, at: waterCube, do: [end("fog")] },
    { name: "Наполнить", how: action, at: object(30, "container", { open: true }), do: [itemStep("make", gallonOfWater, { limit: times(10, slot) })] },
    { name: "Опустошить", how: action, at: object(30, "container", { open: true }), do: [itemStep("destroy", gallonOfWater, { limit: times(10, slot) })] },
]);
// ── Лечение и урон ──
export const healingWord = spell({ id: "healing-word", name: "Лечащее слово", level: 1, school: schools.evocation, cast: bonus, components: ["v"], source: { book: books.phb, page: 235 } }, [{ name: "Исцелить", how: bonus, at: creature(60, anyone, { sees: true, if: [mortalTarget] }), do: [heal(sum(d(slot, 4), castMod))] }]);
export const cureWounds = spell({ id: "cure-wounds", name: "Лечение ран", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 235 } }, [{ name: "Исцелить", how: action, at: creature("touch", anyone, { if: [mortalTarget] }), do: [heal(sum(d(slot, 8), castMod))] }]);
const higherDamage = (count, sides) => sum(d(count, sides), above(1, d(1, sides)));
export const hellishRebuke = spell({ id: "hellish-rebuke", name: "Адское возмездие", level: 1, school: schools.evocation, cast: reaction, components: ["v", "s"], source: { book: books.phb, page: 211 } }, [{ name: "Воздать", how: reaction, on: on.hurtBy(other, me, sees(me, actor), within(60, actor)), at: at(actor),
        check: save(dex, spellDc, { half: true }), do: [damage(higherDamage(2, 10), fire)] }]);
export const thunderwave = spell({ id: "thunderwave", name: "Волна грома", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 215 } }, [{ name: "Волна", how: action, audible: 300, at: area(cube(15), "self", other, { objects: true, if: [not(worn(target))] }),
        do: [when([isObject(target)], [move("push", 10)], [attempt(save(con, spellDc, { half: true }), [damage(higherDamage(2, 8), thunder), move("push", 10)])])] }]);
export const dissonantWhispers = spell({ id: "dissonant-whispers", name: "Диссонирующий шёпот", level: 1, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.phb, page: 222 } }, [{ name: "Шептать", how: action, at: creature(60, anyone), check: save(wis, spellDc, { half: true, passes: [active(conditions.deafened, target)] }),
        do: [damage(higherDamage(3, 6), psychic), when([hasReaction(target)], [lose("reaction", 1, target), move("flee", "speed", { of: me })])] }]);
const brokenSoil = zone({ id: "earth-tremor", name: "Взрытая земля", shape: cylinder(10, 5),
    mods: [difficult(any(ground("earth", bearer), ground("stone", bearer)))], parts: [
        { name: "Расчистить", how: long(minutes(1)), do: [clear("this", 5)] },
    ] });
export const earthTremor = spell({ id: "earth-tremor", name: "Дрожь земли", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.xge, page: 149 } }, [{ name: "Встряхнуть", how: action, at: around(10, other), check: save(dex, spellDc),
        do: [damage(d(slot, 6), bludgeoning), apply(conditions.prone)], anyway: [place(brokenSoil, { lasts: forever, around: me })] }]);
export const catapult = spell({ id: "catapult", name: "Катапульта", level: 1, school: schools.transmutation, cast: action, components: ["s"], source: { book: books.xge, page: 152 } }, [{ name: "Запустить", how: action, at: object(60, "any", { minWeight: 1, maxWeight: times(slot, 5), if: [not(worn(target))] }),
        do: [itemStep("throw", "any", { range: 90, check: save(dex, spellDc), hit: [damage(higherDamage(3, 8), bludgeoning)] })] }]);
export const iceKnife = spell({ id: "ice-knife", name: "Ледяной кинжал", level: 1, school: schools.conjuration, cast: action, components: ["s", "m"], source: { book: books.xge, page: 154 } }, [{ name: "Метнуть", how: action, at: creature(60, anyone), check: attack("ranged", "spell"), do: [damage(d(1, 10), piercing)],
        anyway: [each(around(5, anyone, { of: target }), attempt(save(dex, spellDc), [damage(higherDamage(2, 6), cold, { flat: true })]))] }]);
export const rayOfSickness = spell({ id: "ray-of-sickness", name: "Луч болезни", level: 1, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 236 } }, [{ name: "Луч", how: action, at: creature(60, anyone), check: attack("ranged", "spell"),
        do: [damage(higherDamage(2, 8), poison), attempt(save(con, spellDc, { against: [conditions.poisoned] }), [apply(conditions.poisoned, untilNextEnd(me))])] }]);
export const inflictWounds = spell({ id: "inflict-wounds", name: "Нанесение ран", level: 1, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 242 } }, [{ name: "Коснуться", how: action, at: creature("touch", anyone), check: attack("melee", "spell"), do: [damage(higherDamage(3, 10), necrotic)] }]);
export const burningHands = spell({ id: "burning-hands", name: "Огненные ладони", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 248 } }, [{ name: "Сжечь", how: action, at: area(cone(15), "self", other), check: save(dex, spellDc, { half: true }),
        do: [damage(higherDamage(3, 6), fire)], anyway: [itemStep("ignite")] }]);
const hadarNoReaction = debuff({ id: "arms-of-hadar", name: "Руки Хадара", mods: [ban(["reaction"])] });
export const armsOfHadar = spell({ id: "arms-of-hadar", name: "Руки Хадара", level: 1, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 274 } }, [{ name: "Удар щупалец", how: action, at: around(10, other), check: save(str, spellDc, { half: true }),
        do: [damage(higherDamage(2, 6), necrotic), apply(hadarNoReaction, untilNextStart(target))] }]);
const chaosElement = choice("chaos-bolt-type", "Стихия", [acid, cold, fire, force, lightning, poison, psychic, thunder], { byDie: 8 });
export const chaosBolt = spell({ id: "chaos-bolt", name: "Снаряд Хаоса", level: 1, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.xge, page: 165 } }, [{ name: "Снаряд", how: action, at: creature(120, anyone), check: attack("ranged", "spell"),
        chain: { at: creature(30, anyone, { of: target }), unique: true }, do: [damage(sum(d(2, 8), d(slot, 6)), chaosElement)] }]);
const orbElement = choice("chromatic-orb-type", "Стихия", [acid, cold, fire, lightning, poison, thunder]);
export const chromaticOrb = spell({ id: "chromatic-orb", name: "Цветной шарик", level: 1, school: schools.evocation, cast: action, components: ["v", "s", "m"], material: { gold: 50 }, source: { book: books.phb, page: 287 } }, [{ name: "Бросить", how: action, choose: [orbElement], at: creature(90, anyone, { sees: true }), check: attack("ranged", "spell"),
        do: [damage(higherDamage(3, 8), orbElement)] }]);
// ── Обряды ──
const adultAlready = buff({ id: "ceremony-adult-once", name: "Становление пройдено" });
const dedicatedAlready = buff({ id: "ceremony-dedicated-once", name: "Посвящение пройдено" });
const ritualBlessing = (id, name, onRoll) => buff({ id, name, parts: [
        { name: "Добавить к4", how: free, on: onRoll, do: [bendRoll({ add: d(1, 4) })] },
    ] });
const comingOfAge = ritualBlessing("ceremony-adult", "Становление", on.check(bearer));
const dedication = ritualBlessing("ceremony-dedicated", "Посвящение", on.save(bearer));
const wedded = buff({ id: "ceremony-marriage", name: "В браке" });
const weddingBlessing = buff({ id: "ceremony-wedding", name: "Венчание", parts: [
        passive("Защита супругов", [num(stats.ac, 2)], beside(30, bearer, anyone, { which: [active(wedded, target), linked(target, bearer)] })),
    ] });
export const holyWaterFlask = item("holy-water", "Святая вода");
const ceremonyTime = long(hours(1));
export const ceremony = spell({ id: "ceremony", name: "Церемония", level: 1, school: schools.abjuration, cast: long(hours(1)), components: ["v", "s", "m"], ritual: true, material: { gold: 25, used: true }, source: { book: books.xge, page: 169 } }, [
    { name: "Становление", how: ceremonyTime, at: creature(10, anyone, { if: [isType(target, types.humanoid), not(active(adultAlready, target)), say("Достиг совершеннолетия")] }),
        do: [apply(adultAlready, forever), apply(comingOfAge, hours(24))] },
    { name: "Посвящение", how: ceremonyTime, at: creature(10, anyone, { if: [isType(target, types.humanoid), not(active(dedicatedAlready, target)), willing(target)] }),
        do: [apply(dedicatedAlready, forever), apply(dedication, hours(24))] },
    { name: "Венчание", how: ceremonyTime, at: creature(10, anyone, { count: 2, if: [isType(target, types.humanoid), willing(target), say("Взрослые, первый брак или вдовцы")] }),
        do: [apply(wedded, days(7)), apply(weddingBlessing, days(7))] },
    { name: "Благословить воду", how: ceremonyTime, at: object(10, "any", { material: "water" }), do: [itemStep("make", holyWaterFlask)] },
]);
