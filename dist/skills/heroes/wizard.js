// Умения волшебника.
import { able, acid, action, active, actor, acts, adv, again, allDamage, any, anyone, apply, armorKinds, asLong, at, atLeast, atMost, attacks, auto, autoSucceed, ban, bearer, being, bendDamage, bendRoll, bendSpell, beside, blowIs, blows, bonus, books, buff, card, carries, causedBy, choice, cold, con, concentrating, conditions, creature, d, dead, dealtUpTo, debuff, dismiss, either, encumbered, endThis, exists, fire, focus, force, forever, free, freeHands, from, gain, half, heal, hears, holding, hours, ignore, immuneDamage, immuneTo, inRange, int, isImmune, isType, item, itemStep, level, light, lightning, long, lose, me, mine, minus, minutes, mod, move, myTurn, nearItem, necrotic, not, num, of, on, oncePerTurn, oneAttack, option, other, passive, pickOne, picked, point, pool, poolIs, prof, proficient, reaction, resist, same, save, say, schools, sees, sense, sizeFrom, sizeUpTo, sizes, skill, skills, slot, slotFrom, sooner, source, speed, speedSet, spellDc, spellIs, spend, stats, stop, sub, sum, summon, summoned, target, through, thunder, times, tune, types, untilLongRest, untilNextEnd, untilShortRest, useUp, uses, victim, wearing, when, willing, wis, within, wizard } from "../kit/index.js";
import { animateDead, counterspell, dispelMagic } from "../spells/level3.js";
import { polymorph } from "../spells/level4.js";
export const arcaneRecovery = card({ id: "arcane-recovery", name: "Магическое восстановление", from: { cls: wizard, level: 1 }, source: { book: books.phb, page: 115 } }, { how: free, cost: [uses(1, "long")] });
// ── Школа воплощения ──
// of("slotLevel") — круг заклинания, на которое откликнулась часть; у заговора ноль. slot здесь не годится: это ячейка, которой платят за саму часть.
export const evocationSavant = card({ id: "evocation-savant", name: "Мастер воплощения", from: { sub: sub.evocation, level: 2 }, source: { book: books.phb, page: 115 } });
export const sculptSpells = skill({ id: "sculpt-spells", name: "Построение заклинаний", from: { sub: sub.evocation, level: 2 }, source: { book: books.phb, page: 115 } }, [
    { name: "Пощадить своих", how: auto, on: on.cast(me, spellIs({ school: schools.evocation })), do: [bendSpell({ spare: sum(1, of("slotLevel")), spareIf: [not(same(me, target)), sees(me, target)], spareNoDamage: true })] },
]);
export const potentCantrip = skill({ id: "potent-cantrip", name: "Мощный заговор", from: { sub: sub.evocation, level: 6 }, source: { book: books.phb, page: 115 } }, [
    { name: "Половина урона", how: auto, on: on.cast(me, spellIs({ cantrip: true, damage: "any", save: true })), do: [bendSpell({ halfOnSave: true })] },
]);
export const empoweredEvocation = skill({ id: "empowered-evocation", name: "Усиленное воплощение", from: { sub: sub.evocation, level: 10 }, source: { book: books.phb, page: 115 } }, [
    { name: "Урон Воплощения", how: free, on: on.damage(me, anyone, spellIs({ school: schools.evocation, cls: wizard })), cost: [uses(1, "never", "cast")], do: [bendDamage({ add: mod(int) })] },
]);
// ── Школа Ограждения ──
export const abjurationAbjurationSavant = card({ id: "abjuration-abjuration-savant", name: "Мастер ограждения", from: { sub: sub.abjuration, level: 2 }, source: { book: books.phb, page: 117 } });
/** Свои хиты Магической защиты, не временные. Ноль защиту не убирает, поэтому сам эффект висит отдельно. */
export const arcaneWardHits = pool("abjuration-arcane-ward", "Хиты Магической защиты", sum(times(level(wizard), 2), mod(int)), "never", undefined, 0);
/** Сколько из этого урона защита примет: не больше, чем в ней осталось. */
const arcaneWardTakes = spend(arcaneWardHits, atMost(of("dealt"), of("pool")));
const wardSpell = spellIs({ school: schools.abjuration, minLevel: 1 });
export const arcaneWard = buff({ id: "abjuration-arcane-ward", name: "Магическая защита", parts: [
        { name: "Защита поглощает", how: auto, on: on.damage(anyone, bearer), needs: [poolIs(arcaneWardHits, "left")], cost: [arcaneWardTakes], do: [bendDamage({ less: of("spent") })] },
        { name: "Подпитать защиту", how: auto, on: on.casted(bearer, wardSpell), do: [gain(arcaneWardHits, times(of("slotLevel"), 2))] },
    ] });
export const abjurationArcaneWard = skill({ id: "abjuration-arcane-ward", name: "Магическая защита", from: { sub: sub.abjuration, level: 2 }, source: { book: books.phb, page: 117 } }, [
    { name: "Сплести защиту", how: free, on: on.cast(me, wardSpell), needs: [not(active(arcaneWard))], cost: [uses(1, "long")], do: [apply(arcaneWard, untilLongRest, { to: me }), gain(arcaneWardHits, "all")] },
]);
export const abjurationProjectedWard = skill({ id: "abjuration-projected-ward", name: "Проекция защиты", from: { sub: sub.abjuration, level: 6 }, source: { book: books.phb, page: 117 } }, [
    { name: "Прикрыть защитой", how: reaction, on: on.damage(anyone, other, within(30, victim), sees(me, victim)), needs: [active(arcaneWard), poolIs(arcaneWardHits, "left")], cost: [arcaneWardTakes], at: at(victim),
        do: [bendDamage({ less: of("spent") })] },
]);
export const abjurationImprovedAbjuration = skill({ id: "abjuration-improved-abjuration", name: "Улучшенное ограждение", from: { sub: sub.abjuration, level: 10 }, source: { book: books.phb, page: 117 } }, [
    passive("Бонус мастерства", [num(stats.checks, prof, spellIs({ school: schools.abjuration }), causedBy(me))]),
]);
// ── Школа Вызова ──
export const conjurationConjurationSavant = card({ id: "conjuration-conjuration-savant", name: "Мастер созидания", from: { sub: sub.conjuration, level: 2 }, source: { book: books.phb, page: 116 } });
const conjuredThing = item("conjuration-minor-conjuration", "Призванный предмет");
const conjuredThingForm = { copy: "seenMundane", maxSize: 1, maxWeight: 10, lasts: hours(1), ends: [on.hurt(bearer)], also: [light(0, 5)] };
export const conjurationMinorConjuration = skill({ id: "conjuration-minor-conjuration", name: "Малый вызов", from: { sub: sub.conjuration, level: 2 }, source: { book: books.phb, page: 116 } }, [
    { name: "Создать в руке", how: action, needs: [freeHands(1)], do: [itemStep("destroy", conjuredThing), itemStep("make", conjuredThing, { ...conjuredThingForm, to: me })] },
    { name: "Создать на земле", how: action, at: point(10, { free: true, sees: true }), do: [itemStep("destroy", conjuredThing), itemStep("make", conjuredThing, conjuredThingForm)] },
]);
const transpositions = pool("conjuration-benign-transposition", "Безопасное перемещение", 1, "long");
export const conjurationBenignTransposition = skill({ id: "conjuration-benign-transposition", name: "Безопасное перемещение", from: { sub: sub.conjuration, level: 6 }, source: { book: books.phb, page: 116 } }, [
    { name: "Телепортироваться", how: action, cost: [spend(transpositions)], at: point(30, { free: true, sees: true }), do: [move("teleport", 30, { to: me })] },
    { name: "Поменяться местами", how: action, cost: [spend(transpositions)], at: creature(30, other, { if: [willing(target), sizeFrom(target, sizes.small), sizeUpTo(target, sizes.medium)] }), do: [move("swap", 30, { quiet: true })] },
    { name: "Вернуть умение", how: auto, on: on.casted(me, spellIs({ school: schools.conjuration, minLevel: 1 })), needs: [poolIs(transpositions, "empty")], do: [gain(transpositions)] },
]);
export const conjurationFocusedConjuration = skill({ id: "conjuration-focused-conjuration", name: "Фокусированный вызов", from: { sub: sub.conjuration, level: 10 }, source: { book: books.phb, page: 116 } }, [
    passive("Урон не сбивает", [autoSucceed(stats.concentration, not(dealtUpTo(0)))], concentrating(me, { school: schools.conjuration })),
]);
// ── Школа Прорицания ──
export const divinationDivinationSavant = card({ id: "divination-divination-savant", name: "Мастер прорицания", from: { sub: sub.divination, level: 2 }, source: { book: books.phb, page: 119 } });
/** Подменять можно раз за ход, какое бы из чисел ни шло в дело. */
export const portentTurn = pool("divination-portent-turn", "Знамение в этот ход", 1, "turn");
const portentSwap = { name: "Подменить бросок", how: free, on: [on.attack(anyone, anyone), on.save(anyone), on.check(anyone)], needs: [any(same(actor, me), sees(me, actor))], cost: [spend(portentTurn)],
    do: [bendRoll({ setDie: of("power") }), endThis] };
const portentFirst = buff({ id: "divination-portent-first", name: "Знамение: первое число", parts: [portentSwap] });
const portentSecond = buff({ id: "divination-portent-second", name: "Знамение: второе число", parts: [portentSwap] });
export const portentEffects = [portentFirst, portentSecond];
export const divinationPortent = skill({ id: "divination-portent", name: "Знамение", from: { sub: sub.divination, level: 2 }, source: { book: books.phb, page: 119 } }, [
    { name: "Записать к20", how: auto, on: on.longRest(me), do: [apply(portentFirst, untilLongRest, { to: me, power: d(1, 20) }), apply(portentSecond, untilLongRest, { to: me, power: d(1, 20) })] },
]);
export const divinationExpertDivination = skill({ id: "divination-expert-divination", name: "Эксперт прорицания", from: { sub: sub.divination, level: 6 }, source: { book: books.phb, page: 119 } }, [
    { name: "Вернуть ячейку", how: auto, on: on.casted(me, spellIs({ school: schools.divination, minLevel: 2, slot: true })), do: [gain("slot", 1, atMost(minus(of("slotLevel"), 1), 5))] }, // третье число — потолок круга ячейки
]);
const thirdEyeTongues = buff({ id: "third-eye-tongues", name: "Третий глаз: читает на любом языке", needs: [able(bearer)] });
const thirdEyeUnseen = buff({ id: "third-eye-invisible", name: "Третий глаз: видит невидимое", mods: [sense("seeInvisible", 10)], needs: [able(bearer)] });
const thirdEyeDark = buff({ id: "third-eye-darkvision", name: "Третий глаз: тёмное зрение", mods: [sense("darkvision", 60)], needs: [able(bearer)] });
const thirdEyeEther = buff({ id: "third-eye-ethereal", name: "Третий глаз: эфирный взгляд", mods: [sense("ethereal", 60)], needs: [able(bearer)] });
const thirdEyeLasts = sooner(untilShortRest, untilLongRest);
export const divinationTheThirdEye = skill({ id: "divination-the-third-eye", name: "Третий глаз", from: { sub: sub.divination, level: 10 }, source: { book: books.phb, page: 119 } }, [
    { name: "Открыть глаз", how: action, cost: [uses(1, "short")], do: [pickOne({ option: option("third-eye-tongues", "Большое понимание"), do: [apply(thirdEyeTongues, thirdEyeLasts, { to: me })] }, { option: option("third-eye-invisible", "Видеть невидимое"), do: [apply(thirdEyeUnseen, thirdEyeLasts, { to: me })] }, { option: option("third-eye-darkvision", "Тёмное зрение"), do: [apply(thirdEyeDark, thirdEyeLasts, { to: me })] }, { option: option("third-eye-ethereal", "Эфирный взгляд"), do: [apply(thirdEyeEther, thirdEyeLasts, { to: me })] })] },
]);
// ── Школа Очарования ──
export const enchantmentEnchantmentSavant = card({ id: "enchantment-enchantment-savant", name: "Мастер очарования", from: { sub: sub.enchantment, level: 2 }, source: { book: books.phb, page: 118 } });
const hypnotized = debuff({ id: "enchantment-hypnotic-gaze", name: "Загипнотизирован", with: [conditions.charmed], also: [conditions.incapacitated], mods: [speedSet(0)],
    needs: [within(5, bearer, source), any(sees(bearer, source), hears(bearer, source))], ends: [on.hurt(bearer)] });
export const enchantmentHypnoticGaze = skill({ id: "enchantment-hypnotic-gaze", name: "Гипнотический взгляд", from: { sub: sub.enchantment, level: 2 }, source: { book: books.phb, page: 118 } }, [
    // Счёт на каждое существо тратится сразу, поэтому закрыт и после успеха цели, и после конца эффекта. Продлевает другая часть, она бесплатна.
    { name: "Загипнотизировать", how: action, cost: [uses(1, "long", "target")], at: creature(5, other, { sees: true, if: [any(sees(target, me), hears(target, me))] }), check: save(wis, spellDc), do: [apply(hypnotized, untilNextEnd(me))] },
    { name: "Продлить", how: action, at: creature(5, other, { if: [mine(hypnotized)] }), do: [apply(hypnotized, untilNextEnd(me))] },
]);
const instinctiveCharmFoiled = debuff({ id: "enchantment-instinctive-charm", name: "Устоял перед вашими чарами" });
export const enchantmentInstinctiveCharm = skill({ id: "enchantment-instinctive-charm", name: "Инстинктивное очарование", from: { sub: sub.enchantment, level: 6 }, source: { book: books.phb, page: 118 } }, [
    { name: "Перенаправить атаку", how: reaction, on: on.attackRolled(other, me, within(30, actor), sees(me, actor)), needs: [not(isImmune(actor, conditions.charmed)), not(mine(instinctiveCharmFoiled, actor)), beside("any", actor, anyone, { except: [actor, me], which: [inRange(target)] })], at: at(actor),
        check: save(wis, spellDc), do: [stop("attack", { redirect: creature("any", other, { of: actor, nearest: true, if: [not(same(target, actor)), not(same(target, me)), inRange(target)] }) })], orElse: [apply(instinctiveCharmFoiled, untilLongRest)] },
]);
export const enchantmentSplitEnchantment = skill({ id: "enchantment-split-enchantment", name: "Усиленное очарование", from: { sub: sub.enchantment, level: 10 }, source: { book: books.phb, page: 118 } }, [
    { name: "Вторая цель", how: free, on: on.cast(me, spellIs({ school: schools.enchantment, minLevel: 1, single: true })), do: [bendSpell({ targets: 1 })] },
]);
// ── Школа Иллюзии ──
export const illusionIllusionSavant = card({ id: "illusion-illusion-savant", name: "Мастер иллюзий", from: { sub: sub.illusion, level: 2 }, source: { book: books.phb, page: 116 } });
export const illusionMalleableIllusions = card({ id: "illusion-malleable-illusions", name: "Пластичные иллюзии", from: { sub: sub.illusion, level: 6 }, source: { book: books.phb, page: 116 } }, { how: action });
export const illusionIllusorySelf = skill({ id: "illusion-illusory-self", name: "Собственная иллюзорность", from: { sub: sub.illusion, level: 10 }, source: { book: books.phb, page: 116 } }, [
    { name: "Двойник", how: reaction, on: on.attackRolled(other, me), cost: [uses(1, "short")], do: [bendRoll({ becomes: "miss" })] },
]);
// ── Школа Некромантии ──
export const necromancyNecromancySavant = card({ id: "necromancy-necromancy-savant", name: "Мастер некромантии", from: { sub: sub.necromancy, level: 2 }, source: { book: books.phb, page: 117 } });
export const necromancyGrimHarvest = skill({ id: "necromancy-grim-harvest", name: "Мрачная жатва", from: { sub: sub.necromancy, level: 2 }, source: { book: books.phb, page: 117 } }, [
    { name: "Жатва", how: auto, on: on.died(other, me, spellIs({ minLevel: 1 })), needs: [not(isType(actor, types.construct, types.undead))], cost: [oncePerTurn],
        do: [when([spellIs({ school: schools.necromancy })], [heal(times(of("slotLevel"), 3), { to: me })], [heal(times(of("slotLevel"), 2), { to: me })])] },
]);
// Числа считаются по тому, кто повесил, то есть по волшебнику.
const undeadThrall = buff({ id: "necromancy-undead-thralls", name: "Крепкая нежить", mods: [num(stats.maxHp, level(wizard)), num(stats.damage, prof, blowIs(blows.weapon))] });
export const necromancyUndeadThralls = skill({ id: "necromancy-undead-thralls", name: "Неживые рабы", from: { sub: sub.necromancy, level: 6 }, source: { book: books.phb, page: 117 } }, [
    { name: "Ещё один труп", how: free, on: on.cast(me, spellIs({ one: [animateDead] })), do: [bendSpell({ targets: 1 })] },
    // summoned — каждый, кого создало это заклинание.
    { name: "Крепкая нежить", how: auto, on: on.casted(me, spellIs({ school: schools.necromancy })), needs: [isType(summoned, types.undead)], at: at(summoned), do: [apply(undeadThrall, forever)] },
]);
export const necromancyInuredToUndeath = skill({ id: "necromancy-inured-to-undeath", name: "Единение с не-жизнью", from: { sub: sub.necromancy, level: 10 }, source: { book: books.phb, page: 117 } }, [
    passive("Стойкость к некротике", [resist([necrotic]), immuneTo("maxHpLoss")]),
]);
// ── Школа Преобразования ──
export const transmutationTransmutationSavant = card({ id: "transmutation-transmutation-savant", name: "Мастер преобразования", from: { sub: sub.transmutation, level: 2 }, source: { book: books.phb, page: 118 } });
export const transmutationMinorAlchemy = card({ id: "transmutation-minor-alchemy", name: "Малая алхимия", from: { sub: sub.transmutation, level: 2 }, source: { book: books.phb, page: 119 } }, { how: long(minutes(10)), concentration: hours(1) });
export const transmutersStone = item("transmutation-transmuters-stone", "Камень преобразования");
export const stoneDark = option("stone-darkvision", "Тёмное зрение"), stoneSpeed = option("stone-speed", "Скорость"), stoneCon = option("stone-con-saves", "Спасброски Телосложения"), stoneResist = option("stone-resistance", "Сопротивление урону");
export const stoneGift = choice("transmutation-transmuters-stone", "Преимущество камня", [stoneDark, stoneSpeed, stoneCon, stoneResist]);
/** Вид урона называют один раз, когда создают камень. */
export const stoneDamage = choice("transmutation-transmuters-stone-damage", "Вид урона для сопротивления", [acid, cold, fire, lightning, thunder]);
export const transmutationTransmutersStone = skill({ id: "transmutation-transmuters-stone", name: "Камень преобразования", from: { sub: sub.transmutation, level: 6 }, source: { book: books.phb, page: 119 } }, [
    { name: "Создать камень", how: long(hours(8)), choose: [stoneGift, stoneDamage], do: [itemStep("destroy", transmutersStone), itemStep("make", transmutersStone, { to: me, also: [
                    sense("darkvision", 60, picked(stoneGift, stoneDark)),
                    speed(10, "walk", picked(stoneGift, stoneSpeed), not(encumbered(bearer))),
                    proficient(stats.save(con), picked(stoneGift, stoneCon)),
                    resist(stoneDamage, picked(stoneGift, stoneResist)),
                ] })] },
    { name: "Сменить преимущество", how: free, on: on.cast(me, spellIs({ school: schools.transmutation, minLevel: 1 })), needs: [carries(transmutersStone)], choose: [stoneGift] },
], { gives: [{ what: transmutersStone, when: stoneGift }] });
export const transmutationShapechanger = skill({ id: "transmutation-shapechanger", name: "Перевёртыш", from: { sub: sub.transmutation, level: 10 }, source: { book: books.phb, page: 119 } }, [
    { name: "Превратиться в зверя", how: action, cost: [uses(1, "short")], do: [again(polymorph, { free: true, at: at(me), also: [tune(polymorph, { maxCr: 1 })] })] },
]);
// ── Орден писцов ──
export const wizardlyQuill = item("scribes-wizardly-quill", "Волшебное перо"), awakenedSpellbook = item("scribes-awakened-spellbook", "Пробуждённая книга заклинаний");
export const scribesWizardlyQuill = card({ id: "scribes-wizardly-quill", name: "Волшебное перо", from: { sub: sub.scribes, level: 2 }, source: { book: books.tce, page: 76 } }, { how: bonus, gives: [{ what: wizardlyQuill }] });
const bookDamage = choice("scribes-awakened-spellbook", "Вид урона из книги", allDamage, { inBook: { minLevel: of("slotLevel"), maxLevel: of("slotLevel") } });
export const scribesAwakenedSpellbook = skill({ id: "scribes-awakened-spellbook", name: "Пробуждённая книга заклинаний", from: { sub: sub.scribes, level: 2 }, source: { book: books.tce, page: 76 } }, [
    passive("Фокусировка", [focus(wizard, awakenedSpellbook)]),
    { name: "Обычное время ритуала", how: free, on: on.cast(me, spellIs({ ritual: true })), needs: [holding(awakenedSpellbook)], cost: [uses(1, "long")], do: [bendSpell({ free: true })] },
    { name: "Сменить вид урона", how: free, on: on.cast(me, spellIs({ cls: wizard, slot: true, damage: "any" })), needs: [holding(awakenedSpellbook)], choose: [bookDamage], do: [bendSpell({ retype: bookDamage })] },
], { gives: [{ what: awakenedSpellbook, held: true }] });
export const manifestMind = being({ id: "scribes-manifest-mind", name: "Разум книги", size: sizes.tiny, bodiless: true, mods: [immuneDamage("all"), ignore("passing"), light(0, 10), sense("darkvision", 60)] });
export const scribesManifestMind = skill({ id: "scribes-manifest-mind", name: "Пробуждение разума", from: { sub: sub.scribes, level: 6 }, source: { book: books.tce, page: 77 } }, [
    { name: "Проявить разум", how: bonus, needs: [carries(awakenedSpellbook)], cost: [either([uses(1, "long")], [slotFrom(1)])], do: [summon(manifestMind, { range: 60, turn: "none", under: "me", lasts: asLong(within(300, summoned), not(dead(me))) })] },
    passive("Глаза и уши разума", [through(summoned)], exists(manifestMind)),
    { name: "Передвинуть разум", how: bonus, needs: [exists(manifestMind)], at: point(30, { free: true, of: summoned, if: [any(sees(me, target), sees(summoned, target))] }), do: [move("slide", 30, { to: summoned })] },
    { name: "Заклинание из разума", how: free, on: on.cast(me), needs: [myTurn, exists(manifestMind)], cost: [uses(prof, "long")], do: [bendSpell({ fromPlace: manifestMind })] },
    { name: "Рассеян", how: auto, on: on.targeted(anyone, summoned, spellIs({ one: [dispelMagic] })), do: [dismiss(manifestMind)] },
    { name: "Книга уничтожена", how: free, needs: [exists(manifestMind), say("Пробуждённая книга уничтожена")], do: [dismiss(manifestMind)] },
    { name: "Отпустить разум", how: bonus, needs: [exists(manifestMind)], do: [dismiss(manifestMind)] },
]);
const scrivenerScroll = item("scribes-master-scrivener", "Свиток писца");
export const scribesMasterScrivener = skill({ id: "scribes-master-scrivener", name: "Мастер скриптория", from: { sub: sub.scribes, level: 10 }, source: { book: books.tce, page: 77 } }, [
    { name: "Создать свиток", how: free, on: on.longRest(me), needs: [carries(wizardlyQuill), nearItem(awakenedSpellbook, 5), say("Есть чистый лист")], do: [itemStep("make", scrivenerScroll, { to: me, lasts: untilLongRest, holds: { cls: wizard, inBook: true, minLevel: 1, maxLevel: 2, time: "action" } })] },
    // of("slotLevel") здесь — свой круг заклинания, свиток поднимает его на один.
    { name: "Прочесть свиток", how: action, needs: [carries(scrivenerScroll)], cost: [useUp(scrivenerScroll)], do: [again({ held: true }, { free: true, level: sum(of("slotLevel"), 1) })] },
]);
// ── Песнь клинка ──
const songBonus = atLeast(mod(int), 1), songFree = not(wearing(armorKinds.medium, armorKinds.heavy, armorKinds.shield));
export const bladesong = buff({ id: "bladesinging-bladesong", name: "Песнь клинка", needs: [able(me), songFree], ends: [on.attack(me, anyone, blowIs(blows.armed, blows.twoHanded))],
    mods: [num(stats.ac, songBonus), speed(10), adv(stats.check(skills.acrobatics)), num(stats.concentration, songBonus)],
    parts: [{ name: "Прервать песнь", how: free, do: [endThis] }] });
export const bladesingingBladesong = skill({ id: "bladesinging-bladesong", name: "Песнь клинка", from: { sub: sub.bladesinging, level: 2 }, source: { book: books.tce, page: 78 } }, [
    { name: "Начать песнь", how: bonus, needs: [songFree], cost: [uses(prof, "long")], do: [apply(bladesong, minutes(1), { to: me })] },
]);
export const bladesingingExtraAttack = skill({ id: "bladesinging-extra-attack", name: "Дополнительная атака", from: { sub: sub.bladesinging, level: 6 }, source: { book: books.tce, page: 78 } }, [
    passive("Две атаки", [attacks(2)]),
    { name: "Заговор вместо атаки", how: free, on: on.attackNext(me, acts.attack), cost: [oneAttack, uses(1, "action")], do: [again({ cantrip: true })] },
]);
export const bladesingingSongOfDefense = skill({ id: "bladesinging-song-of-defense", name: "Песнь защиты", from: { sub: sub.bladesinging, level: 10 }, source: { book: books.tce, page: 78 } }, [
    { name: "Песнь защиты", how: reaction, on: on.damage(anyone, me), needs: [active(bladesong)], cost: [slotFrom(1)], do: [bendDamage({ less: times(slot, 5) })] },
]);
// ── Военная магия ──
const deflectionStrain = debuff({ id: "war-magic-arcane-deflection", name: "Только заговоры", mods: [ban(["cast"], undefined, not(spellIs({ cantrip: true })))] });
export const warMagicArcaneDeflection = skill({ id: "war-magic-arcane-deflection", name: "Магическое отражение", from: { sub: sub.warMagic, level: 2 }, source: { book: books.xge, page: 23 } }, [
    { name: "+2 к КД", how: reaction, on: on.hit(other, me), do: [bendRoll({ addAc: 2 }), apply(deflectionStrain, untilNextEnd(me), { to: me })] },
    { name: "+4 к спасброску", how: reaction, on: on.saveFailed(me), do: [bendRoll({ add: 4 }), apply(deflectionStrain, untilNextEnd(me), { to: me })] },
]);
export const warMagicTacticalWit = skill({ id: "war-magic-tactical-wit", name: "Тактическая смекалка", from: { sub: sub.warMagic, level: 2 }, source: { book: books.xge, page: 23 } }, [passive("Инициатива", [num(stats.initiative, mod(int))])]);
export const powerSurges = pool("war-magic-power-surge", "Всплески мощи", atLeast(mod(int), 1), "never", undefined, 1);
export const warMagicPowerSurge = skill({ id: "war-magic-power-surge", name: "Всплеск мощи", from: { sub: sub.warMagic, level: 6 }, source: { book: books.xge, page: 23 } }, [
    { name: "Добавить урон", how: free, on: on.damage(me, anyone, spellIs({ cls: wizard })), cost: [spend(powerSurges), oncePerTurn], at: at(victim), do: [bendDamage({ add: half(level(wizard)), type: force })] },
    { name: "Всплеск за отмену", how: auto, on: on.undone(me, from(dispelMagic, counterspell)), do: [gain(powerSurges)] },
    { name: "Всплеск за короткий отдых", how: auto, on: on.shortRest(me), needs: [poolIs(powerSurges, "empty")], do: [gain(powerSurges)] },
    { name: "Один всплеск после долгого отдыха", how: auto, on: on.longRest(me), do: [lose(powerSurges, "all"), gain(powerSurges)] },
]);
export const warMagicDurableMagic = skill({ id: "war-magic-durable-magic", name: "Стойкая магия", from: { sub: sub.warMagic, level: 10 }, source: { book: books.xge, page: 24 } }, [passive("КД и спасброски", [num(stats.ac, 2), num(stats.saves, 2)], concentrating(me))]);
