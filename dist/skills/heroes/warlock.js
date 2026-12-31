// Умения колдуна.
import { able, action, actionOf, active, actor, acts, adv, again, allDamage, any, anyone, apply, area, armHas, around, asSpell, at, atLeast, attack, attacks, attempt, auto, autoSucceed, away, bearer, bendDamage, bendRoll, bestiary, beyond, blowIs, blows, bludgeoning, bonus, books, both, breathing, buff, byLevel, canSpeak, card, carries, cha, chance, checkOf, choice, cold, con, concentration, conditions, covered, creature, cube, cylinder, d, damage, damageIs, dead, deathSave, debuff, dis, duringRest, each, end, endThis, exists, fire, focus, foe, force, forever, free, freeHands, from, gain, gains, half, hasBonus, heal, hearingThrough, hears, heldInHandBy, holding, hours, immuneTo, inside, isObject, isType, item, itemStep, kill, knows, later, level, lit, long, lost, madeBy, magical, me, mine, minutes, mod, move, myTurn, named, natural, necrotic, not, num, numberFrom, object, of, on, oncePerTurn, oneAttack, option, order, other, ownWeapon, passive, pickOne, picked, place, placed, point, poison, pool, prof, proficientWith, props, psychic, radiant, reaction, reactionOf, resist, running, same, samePlane, save, saveAgainst, saveOf, say, sees, sense, setTo, shift, sizeUpTo, sizes, skill, skills, slot, slotFrom, source, speed, speedSet, spellDc, spellIs, spend, sphere, stats, stop, sub, sum, summon, summoned, summonedBy, target, tempHp, through, thunder, times, tune, types, under, untilActionEnd, untilLongRest, untilNextEnd, untilNextStart, uses, victim, warlock, weakTo, weapon, weapons, wears, when, willing, wis, withThis, within, zone } from "../kit/index.js";
import { eldritchBlast, spareTheDying } from "../spells/level0.js";
import { bane, falseLife, familiarAttackBan, familiarForms, familiarSpirit, findFamiliar, hex, jumpSpell, mageArmor } from "../spells/level1.js";
import { animateDead, bestowCurse, slow, waterBreathing } from "../spells/level3.js";
import { blackTentacles, compulsion, confusion, freedomOfMovement, polymorph } from "../spells/level4.js";
import { levitate } from "../spells/level2.js";
import { conjureElemental } from "../spells/level5.js";
// Фамильяр у воззваний и договоров — summoned при running(findFamiliar): существо, которое призвало это заклинание.
// ── Таинственные воззвания ──
export const eldritchInvocationAgonizingBlast = skill({ id: "eldritch-invocation-agonizing-blast", name: "Таинственное воззвание: Мучительный взрыв", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, [passive("Харизма к урону заряда", [num(stats.damage, mod(cha), from(eldritchBlast))])]);
export const eldritchInvocationArmorOfShadows = skill({ id: "eldritch-invocation-armor-of-shadows", name: "Таинственное воззвание: Доспех теней", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } }, [
    { name: "Доспехи мага на себя", how: action, do: [again(mageArmor, { at: at(me), free: true, noMaterials: true })] },
]);
export const eldritchInvocationBeastSpeech = card({ id: "eldritch-invocation-beast-speech", name: "Таинственное воззвание: Животная речь", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } }, { how: action });
// Любая тьма для него как свет, а тусклый свет остаётся тусклым: обычное тёмное зрение дало бы и меньше, и больше.
export const eldritchInvocationDevilsSight = skill({ id: "eldritch-invocation-devils-sight", name: "Таинственное воззвание: Дьявольский взгляд", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } }, [passive("Видит в любой тьме", [sense("throughMagicDark", 120)])]);
export const eldritchInvocationEldritchSight = card({ id: "eldritch-invocation-eldritch-sight", name: "Таинственное воззвание: Таинственный взгляд", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, { how: action, concentration: minutes(10) });
export const eldritchInvocationEldritchSpear = skill({ id: "eldritch-invocation-eldritch-spear", name: "Таинственное воззвание: Мистическое копьё", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, [passive("Дистанция заряда", [setTo(stats.castRange, 300, from(eldritchBlast))])]);
export const eldritchInvocationEyesOfTheRuneKeeper = card({ id: "eldritch-invocation-eyes-of-the-rune-keeper", name: "Таинственное воззвание: Глаза хранителя рун", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } });
export const eldritchInvocationFiendishVigor = skill({ id: "eldritch-invocation-fiendish-vigor", name: "Таинственное воззвание: Мощь исчадия", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, [
    { name: "Псевдожизнь на себя", how: action, do: [again(falseLife, { at: at(me), level: 1, free: true, noMaterials: true })] },
]);
const gazeHost = buff({ id: "gaze-of-two-minds-host", name: "Колдун смотрит его глазами", single: true });
// Наложившим назван сам гуманоид: through(source) — его чувства, особые тоже. Слепота и глухота — к своему окружению.
const gazeSharing = buff({ id: "gaze-of-two-minds", name: "Смотрит чужими глазами", with: [conditions.blinded, conditions.deafened], mods: [through(source)] });
const gazeLink = [apply(gazeHost, untilNextEnd(me)), apply(gazeSharing, untilNextEnd(me), { to: me, source: target })];
export const eldritchInvocationGazeOfTwoMinds = skill({ id: "eldritch-invocation-gaze-of-two-minds", name: "Таинственное воззвание: Взор двух умов", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } }, [
    { name: "Смотреть чужими глазами", how: action, at: creature("touch", other, { if: [willing(target), isType(target, types.humanoid)] }), do: gazeLink },
    { name: "Продлить связь", how: action, at: creature("any", other, { if: [mine(gazeHost), samePlane(target)] }), do: gazeLink },
]);
export const eldritchInvocationMaskOfManyFaces = card({ id: "eldritch-invocation-mask-of-many-faces", name: "Таинственное воззвание: Маска многих лиц", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, { how: action });
export const eldritchInvocationMistyVisions = card({ id: "eldritch-invocation-misty-visions", name: "Таинственное воззвание: Туманные видения", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, { how: action, concentration: minutes(10) });
export const eldritchInvocationRepellingBlast = skill({ id: "eldritch-invocation-repelling-blast", name: "Таинственное воззвание: Отталкивающий заряд", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 111 } }, [
    { name: "Оттолкнуть", how: free, on: on.hit(me, anyone, from(eldritchBlast)), at: at(victim), do: [move("push", 10)] },
]);
// Ячейку у этих воззваний платит само повторённое заклинание: free не стоит.
export const eldritchInvocationThiefOfFiveFates = skill({ id: "eldritch-invocation-thief-of-five-fates", name: "Таинственное воззвание: Вор пяти судеб", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } }, [{ name: "Порча", how: action, cost: [uses(1, "long")], do: [again(bane, { cls: warlock })] }]);
export const eldritchInvocationVoiceOfTheChainMaster = skill({ id: "eldritch-invocation-voice-of-the-chain-master", name: "Таинственное воззвание: Глас Цепного мастера", from: { cls: warlock, level: 2, selected: true }, source: { book: books.phb, page: 110 } }, [
    passive("Чувства фамильяра", [through(summoned)], running(findFamiliar), samePlane(summoned)), // мысленный разговор и речь через него — общение, считать нечего
]);
export const eldritchInvocationMireTheMind = skill({ id: "eldritch-invocation-mire-the-mind", name: "Таинственное воззвание: Трясина разума", from: { cls: warlock, level: 5, selected: true }, source: { book: books.phb, page: 111 } }, [{ name: "Замедление", how: action, cost: [uses(1, "long")], do: [again(slow, { cls: warlock })] }]);
const shadowMerged = buff({ id: "one-with-shadows", name: "Один среди теней", with: [conditions.invisible], ends: [on.moved(bearer), on.acted(bearer)] });
export const eldritchInvocationOneWithShadows = skill({ id: "eldritch-invocation-one-with-shadows", name: "Таинственное воззвание: Один среди теней", from: { cls: warlock, level: 5, selected: true }, source: { book: books.phb, page: 111 } }, [
    { name: "Стать невидимым", how: action, needs: [lit(me, "dim", "dark")], do: [apply(shadowMerged, forever, { to: me })] },
]);
export const eldritchInvocationSignOfIllOmen = skill({ id: "eldritch-invocation-sign-of-ill-omen", name: "Таинственное воззвание: Знак дурного предзнаменования", from: { cls: warlock, level: 5, selected: true }, source: { book: books.phb, page: 111 } }, [{ name: "Проклятие", how: action, cost: [uses(1, "long")], do: [again(bestowCurse, { cls: warlock })] }]);
// ── Договоры ──
/** Оружие договора: и созданное, и привязанное ритуалом. Удар им узнают по armHas(pactWeapon). */
export const pactWeapon = ownWeapon("pact-weapon", "Оружие договора");
export const eldritchInvocationThirstingBlade = skill({ id: "eldritch-invocation-thirsting-blade", name: "Таинственное воззвание: Жаждущий клинок", from: { cls: warlock, level: 5, selected: true }, source: { book: books.phb, page: 110 } }, [passive("Две атаки", [attacks(2, armHas(pactWeapon))], myTurn)]);
export const eldritchInvocationBewitchingWhispers = skill({ id: "eldritch-invocation-bewitching-whispers", name: "Таинственное воззвание: Завораживающий шёпот", from: { cls: warlock, level: 7, selected: true }, source: { book: books.phb, page: 110 } }, [{ name: "Принуждение", how: action, cost: [uses(1, "long")], do: [again(compulsion, { cls: warlock })] }]);
export const eldritchInvocationDreadfulWord = skill({ id: "eldritch-invocation-dreadful-word", name: "Таинственное воззвание: Ужасающее слово", from: { cls: warlock, level: 7, selected: true }, source: { book: books.phb, page: 111 } }, [{ name: "Смятение", how: action, cost: [uses(1, "long")], do: [again(confusion, { cls: warlock })] }]);
export const eldritchInvocationSculptorOfFlesh = skill({ id: "eldritch-invocation-sculptor-of-flesh", name: "Таинственное воззвание: Скульптор плоти", from: { cls: warlock, level: 7, selected: true }, source: { book: books.phb, page: 111 } }, [{ name: "Превращение", how: action, cost: [uses(1, "long")], do: [again(polymorph, { cls: warlock })] }]);
export const eldritchInvocationAscendantStep = skill({ id: "eldritch-invocation-ascendant-step", name: "Таинственное воззвание: Восходящий шаг", from: { cls: warlock, level: 9, selected: true }, source: { book: books.phb, page: 110 } }, [
    { name: "Левитация на себя", how: action, do: [again(levitate, { at: at(me), free: true, noMaterials: true })] },
]);
export const eldritchInvocationMinionsOfChaos = skill({ id: "eldritch-invocation-minions-of-chaos", name: "Таинственное воззвание: Слуги хаоса", from: { cls: warlock, level: 9, selected: true }, source: { book: books.phb, page: 111 } }, [{ name: "Призыв элементаля", how: long(minutes(1)), cost: [uses(1, "long")], do: [again(conjureElemental, { cls: warlock })] }]);
export const eldritchInvocationOtherworldlyLeap = skill({ id: "eldritch-invocation-otherworldly-leap", name: "Таинственное воззвание: Потусторонний прыжок", from: { cls: warlock, level: 9, selected: true }, source: { book: books.phb, page: 111 } }, [
    { name: "Прыжок на себя", how: action, do: [again(jumpSpell, { at: at(me), free: true, noMaterials: true })] },
]);
export const eldritchInvocationWhispersOfTheGrave = card({ id: "eldritch-invocation-whispers-of-the-grave", name: "Таинственное воззвание: Могильный шёпот", from: { cls: warlock, level: 9, selected: true }, source: { book: books.phb, page: 111 } }, { how: action });
export const eldritchInvocationLifedrinker = skill({ id: "eldritch-invocation-lifedrinker", name: "Таинственное воззвание: Пьющий жизнь", from: { cls: warlock, level: 12, selected: true }, source: { book: books.phb, page: 111 } }, [
    { name: "Некротический урон", how: auto, on: on.damage(me, anyone, armHas(pactWeapon), not(isObject(victim))), do: [bendDamage({ add: atLeast(mod(cha), 1), type: necrotic })] },
]);
const chainForms = [bestiary.imp, bestiary.pseudodragon, bestiary.quasit, bestiary.sprite];
export const pactOfTheChain = skill({ id: "pact-of-the-chain", name: "Договор цепи", from: { cls: warlock, level: 3, selected: true }, source: { book: books.phb, page: 108 } }, [
    passive("Особые формы фамильяра", [tune(familiarForms, { options: chainForms })]),
    { name: "Атака фамильяра", how: free, needs: [running(findFamiliar)], cost: [oneAttack, reactionOf(summoned)], at: at(summoned), do: [again(acts.strike, { who: summoned, also: [tune(familiarSpirit, { drop: familiarAttackBan })] })] },
], { rites: [findFamiliar] });
const pactStored = buff({ id: "pact-of-the-blade-stored", name: "Убрано из мира", mods: [away("demiplane")] });
/** Висит на колдуне, пока у него есть привязанное ритуалом магическое оружие: тогда вместо нового появляется оно. */
export const pactBladeLinked = buff({ id: "pact-of-the-blade-link", name: "Есть привязанное оружие" });
const pactBound = buff({ id: "pact-of-the-blade", name: "Привязано договором", single: true, ends: [on.died(source)], parts: [
        { name: "Связь разорвана", how: auto, on: on.ended(bearer), do: [end([pactBladeLinked], { to: source }),
                when([active(pactStored, bearer)], [end([pactStored], { to: bearer }), move("beside", "any", { to: bearer, near: source })])] },
    ] });
const pactFar = debuff({ id: "pact-of-the-blade-far", name: "Далеко от хозяина", needs: [beyond(5, bearer, source)], parts: [
        { name: "Исчезнуть", how: auto, on: on.passed(minutes(1)), do: [when([active(pactBound, bearer)], [apply(pactStored, forever, { to: bearer })], [kill("destroyed", bearer)])] },
    ] });
const myPactWeapon = any(madeBy(target, me), mine(pactBound));
const pactKind = choice("pact-weapon-kind", "Рукопашное оружие", [
    weapons.club, weapons.dagger, weapons.greatclub, weapons.handaxe, weapons.javelin, weapons.lightHammer, weapons.mace, weapons.quarterstaff,
    weapons.sickle, weapons.spear, weapons.battleaxe, weapons.flail, weapons.glaive, weapons.greataxe, weapons.greatsword, weapons.halberd,
    weapons.lance, weapons.longsword, weapons.maul, weapons.morningstar, weapons.pike, weapons.rapier, weapons.scimitar, weapons.shortsword,
    weapons.trident, weapons.warPick, weapons.warhammer, weapons.whip,
]);
export const pactOfTheBlade = skill({ id: "pact-of-the-blade", name: "Договор клинка", from: { cls: warlock, level: 3, selected: true }, source: { book: books.phb, page: 107 } }, [
    { name: "Создать оружие", how: action, choose: [pactKind], needs: [freeHands(1), not(active(pactBladeLinked))], do: [itemStep("destroy", pactWeapon, { to: me }), itemStep("make", pactWeapon, { to: me, like: pactKind })] },
    { name: "Вызвать привязанное", how: action, needs: [freeHands(1)], at: object("any", "weapon", { if: [mine(pactBound)] }), do: [end([pactStored]), itemStep("call")] },
    passive("Своё и магическое", [weapon([pactWeapon], { magical: true, proficient: true })], holding(pactWeapon)),
    { name: "Убрать оружие", how: free, at: object("any", pactWeapon, { if: [myPactWeapon] }), do: [when([active(pactBound, target)], [apply(pactStored, forever)], [kill("destroyed")])] },
    { name: "Привязать магическое оружие", how: long(hours(1)), at: object("touch", "weapon", { if: [heldInHandBy(me), magical(target), say("Не артефакт и не разумное оружие")] }),
        do: [apply(pactBound, forever), itemStep("enchant", pactWeapon), apply(pactBladeLinked, forever, { to: me })] },
    { name: "Разорвать связь", how: long(hours(1)), at: object("any", "weapon", { if: [mine(pactBound)] }), do: [end([pactBound])] },
    { name: "Осталось вдали", how: auto, on: on.turnEnd(me), at: object("any", pactWeapon, { if: [myPactWeapon, beyond(5, target), not(active(pactFar, target))] }), do: [apply(pactFar, forever)] },
    { name: "Исчезает со смертью", how: auto, on: on.died(me), at: object("any", pactWeapon, { if: [madeBy(target, me), not(mine(pactBound))] }), do: [kill("destroyed")] },
]);
const sixthSecret = choice("mystic-arcanum-6", "Заклинание арканума", { minLevel: 6, maxLevel: 6, cls: warlock }, { kept: "level" });
export const mysticArcanum6thLevel = skill({ id: "mystic-arcanum-6th-level", name: "Таинственный арканум (6 уровень)", from: { cls: warlock, level: 11 }, source: { book: books.phb, page: 108 } }, [
    { name: "Заклинание арканума", how: asSpell, cost: [uses(1, "long")], do: [again(sixthSecret, { free: true })] },
], { choose: [sixthSecret] });
// ── Исчадие ──
export const darkOnesBlessing = skill({ id: "dark-ones-blessing", name: "Благословение Темнейшего", from: { sub: sub.fiend, level: 1 }, source: { book: books.phb, page: 109 } }, [
    { name: "Благословение", how: auto, on: on.dropped(foe, me), do: [tempHp(atLeast(sum(mod(cha), level(warlock)), 1), me)] },
]);
export const darkOnesOwnLuck = skill({ id: "dark-ones-own-luck", name: "Удача Темнейшего", from: { sub: sub.fiend, level: 6 }, source: { book: books.phb, page: 109 } }, [
    { name: "Прибавить к10", how: free, on: [on.checkRolled(me), on.saveRolled(me)], cost: [uses(1, "short")], do: [bendRoll({ add: d(1, 10) })] },
]);
const fiendishWard = choice("fiendish-resilience", "Сопротивление", allDamage, { kept: "shortRest" });
export const fiendishResilience = skill({ id: "fiendish-resilience", name: "Устойчивость исчадия", from: { sub: sub.fiend, level: 10 }, source: { book: books.phb, page: 109 } }, [
    { name: "Выбрать сопротивление", how: auto, on: [on.shortRest(me), on.longRest(me)], choose: [fiendishWard] },
    passive("Сопротивление", [resist(fiendishWard, not(any(blowIs(blows.magical), blowIs(blows.silvered))))]),
]);
// ── Архифея ──
const archfeyInfluence = choice("archfey-fey-presence", "Фейская внешность", [conditions.charmed, conditions.frightened]);
export const archfeyFeyPresence = skill({ id: "archfey-fey-presence", name: "Фейская внешность", from: { sub: sub.archfey, level: 1 }, source: { book: books.phb, page: 108 } }, [
    { name: "Фейская внешность", how: action, cost: [uses(1, "short")], choose: [archfeyInfluence], at: area(cube(10), "self", anyone), do: [
            when([picked(archfeyInfluence, conditions.charmed)], [attempt(save(wis, spellDc, { against: [conditions.charmed] }), [apply(conditions.charmed, untilNextEnd(me))])], [attempt(save(wis, spellDc, { against: [conditions.frightened] }), [apply(conditions.frightened, untilNextEnd(me))])]),
        ] },
]);
export const archfeyMistyEscape = skill({ id: "archfey-misty-escape", name: "Туманное исчезновение", from: { sub: sub.archfey, level: 6 }, source: { book: books.phb, page: 109 } }, [
    { name: "Исчезнуть", how: reaction, on: on.hurt(me), cost: [uses(1, "short")], at: point(60, { sees: true, free: true }), do: [
            apply(conditions.invisible, untilNextStart(me), { to: me, ends: [on.struck(bearer, anyone), on.cast(bearer)] }), move("teleport", 60, { to: me }),
        ] },
]);
export const archfeyBeguilingDefenses = skill({ id: "archfey-beguiling-defenses", name: "Чарующая защита", from: { sub: sub.archfey, level: 10 }, source: { book: books.phb, page: 109 } }, [
    passive("Иммунитет к очарованию", [immuneTo([conditions.charmed])]),
    { name: "Обратить чары", how: reaction, on: on.applying(other, me, conditions.charmed), at: at(actor),
        check: save(wis, spellDc, { against: [conditions.charmed] }), do: [apply(conditions.charmed, minutes(1), { ends: [on.hurt(bearer)] })] },
]);
// ── Великий Древний ──
export const greatOldOneAwakenedMind = card({ id: "great-old-one-awakened-mind", name: "Пробуждённый разум", from: { sub: sub.greatOldOne, level: 1 }, source: { book: books.phb, page: 110 } });
const entropicOpening = debuff({ id: "great-old-one-entropic-ward-opening", name: "Открыт для удара",
    mods: [adv(stats.incoming, same(actor, source))], ends: [on.attackRolled(source, bearer)] });
const entropicAttack = debuff({ id: "great-old-one-entropic-ward", name: "Энтропийная защита", ends: [on.hit(bearer, source)], parts: [
        { name: "Преимущество за промах", how: auto, by: source, on: on.miss(bearer, source), at: at(bearer), do: [apply(entropicOpening, untilNextEnd(source)), endThis] },
    ] });
export const greatOldOneEntropicWard = skill({ id: "great-old-one-entropic-ward", name: "Энтропическая опека", from: { sub: sub.greatOldOne, level: 6 }, source: { book: books.phb, page: 110 } }, [
    { name: "Помеха атаке", how: reaction, on: on.attack(other, me), cost: [uses(1, "short")], at: at(actor),
        do: [bendRoll({ mode: "disadvantage" }), apply(entropicAttack, untilActionEnd)] },
]);
export const greatOldOneThoughtShield = skill({ id: "great-old-one-thought-shield", name: "Ментальный щит", from: { sub: sub.greatOldOne, level: 10 }, source: { book: books.phb, page: 110 } }, [
    passive("Ментальный щит", [immuneTo("readMind"), resist([psychic])]),
    { name: "Отразить урон", how: auto, on: on.hurtBy(other, me, damageIs(psychic)), at: at(actor), do: [damage(of("dealt"), psychic, { flat: true })] },
]);
// ── Талисман ──
export const warlockTalisman = item("pact-of-the-talisman", "Талисман");
export const talismanBonds = pool("eldritch-invocation-bond-of-the-talisman", "Связь с талисманом", prof, "long");
export const pactOfTheTalisman = skill({ id: "pact-of-the-talisman", name: "Договор талисмана", from: { cls: warlock, level: 3, selected: true }, source: { book: books.tce, page: 70 } }, [
    { name: "Прибавить к4", how: free, by: actor, on: on.checkFailed(anyone, wears(actor, warlockTalisman), checkOf(...Object.values(skills))),
        cost: [uses(prof, "long")], do: [bendRoll({ add: d(1, 4) })] },
    { name: "Заменить талисман", how: long(hours(1)), needs: [duringRest, lost(warlockTalisman)],
        do: [itemStep("destroy", warlockTalisman), itemStep("make", warlockTalisman)] },
    { name: "Обратить в пепел", how: auto, on: on.died(me), do: [itemStep("destroy", warlockTalisman)] },
], { gives: [{ what: warlockTalisman, worn: true }] });
export const eldritchInvocationProtectionOfTheTalisman = skill({ id: "eldritch-invocation-protection-of-the-talisman", name: "Защита талисмана", from: { cls: warlock, level: 7, selected: true }, source: { book: books.tce, page: 71 } }, [
    { name: "Прибавить к4", how: free, by: actor, on: on.saveFailed(anyone, wears(actor, warlockTalisman)), cost: [uses(prof, "long")], do: [bendRoll({ add: d(1, 4) })] },
]);
export const eldritchInvocationRebukeOfTheTalisman = skill({ id: "eldritch-invocation-rebuke-of-the-talisman", name: "Порицание талисмана", from: { cls: warlock, level: 2, selected: true }, source: { book: books.tce, page: 71 } }, [
    { name: "Порицание", how: reaction, on: on.hit(anyone, anyone, wears(victim, warlockTalisman), sees(me, actor), within(30, actor)),
        at: at(actor), do: [damage(prof, psychic), move("push", 10, { of: victim })] },
]);
const talismanOther = creature("any", other, { if: [wears(target, warlockTalisman), samePlane(target)] });
export const eldritchInvocationBondOfTheTalisman = skill({ id: "eldritch-invocation-bond-of-the-talisman", name: "Связь с талисманом", from: { cls: warlock, level: 12, selected: true }, source: { book: books.tce, page: 71 } }, [
    { name: "К носителю", how: action, at: talismanOther, cost: [spend(talismanBonds)], do: [move("teleport", "any", { to: me, near: target })] },
    { name: "К колдуну", how: free, by: target, at: talismanOther, cost: [actionOf(target), spend(talismanBonds)], do: [move("teleport", "any", { to: target, near: me })] },
]);
// ── Воззвания ──
export const eldritchInvocationUndyingServitude = skill({ id: "eldritch-invocation-undying-servitude", name: "Бессмертный раб", from: { cls: warlock, level: 5, selected: true }, source: { book: books.tce, page: 70 } }, [
    { name: "Восставший труп", how: asSpell, cost: [uses(1, "long")], do: [again(animateDead, { free: true })] },
]);
export const tomeOfShadows = item("pact-of-the-tome", "Книга теней");
const protectorNames = pool("gift-of-the-protectors-names", "Места на странице", prof, "never");
const protectorGift = pool("eldritch-invocation-gift-of-the-protectors", "Дар защитников", 1, "long");
const protectorName = buff({ id: "eldritch-invocation-gift-of-the-protectors", name: "Имя на странице", parts: [
        { name: "Остаться с 1 хитом", how: auto, by: source, on: on.dropped(bearer), needs: [not(dead(bearer))], cost: [spend(protectorGift)], do: [heal(1, { to: bearer })] },
        { name: "Стереть имя", how: action, by: source, needs: [carries(tomeOfShadows)], do: [endThis, gain(protectorNames)] },
    ] });
export const eldritchInvocationGiftOfTheProtectors = skill({ id: "eldritch-invocation-gift-of-the-protectors", name: "Дар защитников", from: { cls: warlock, level: 9, selected: true }, source: { book: books.tce, page: 71 } }, [
    { name: "Записать имя", how: free, needs: [carries(tomeOfShadows)], at: creature("touch", anyone, { if: [willing(target), not(mine(protectorName))] }),
        cost: [actionOf(target), spend(protectorNames)], do: [apply(protectorName, forever)] },
], { gives: [{ what: tomeOfShadows }] });
export const eldritchInvocationFarScribe = card({ id: "eldritch-invocation-far-scribe", name: "Книжник из дали", from: { cls: warlock, level: 5, selected: true }, source: { book: books.tce, page: 71 } }, { how: action });
export const eldritchInvocationEldritchMind = skill({ id: "eldritch-invocation-eldritch-mind", name: "Мистический разум", from: { cls: warlock, level: 2, selected: true }, source: { book: books.tce, page: 71 } }, [passive("Мистический разум", [adv(stats.concentration, saveOf(con))])]);
const familiarFlight = option("familiar-flight", "Полёт"), familiarSwim = option("familiar-swim", "Плавание");
const familiarTravel = choice("familiar-travel", "Движение фамильяра", [familiarFlight, familiarSwim]);
const familiarInvested = buff({ id: "eldritch-invocation-investment-of-the-chain-master", name: "Сила хозяина цепи",
    mods: [gains("fly", 40, picked(familiarTravel, familiarFlight)), gains("swim", 40, picked(familiarTravel, familiarSwim)), weapon("any", { magical: true }),
        setTo(stats.spellDc, of("spellDc", source))],
    parts: [
        { name: "Приказать атаковать", how: bonus, by: source, do: [again(acts.attack, { who: bearer, also: [tune(familiarSpirit, { drop: familiarAttackBan })] })] },
        { name: "Защитить фамильяра", how: reaction, by: source, on: on.damage(anyone, bearer), do: [bendDamage({ resist: true })] },
    ] });
export const eldritchInvocationInvestmentOfTheChainMaster = skill({ id: "eldritch-invocation-investment-of-the-chain-master", name: "Дар мастера цепи", from: { cls: warlock, level: 2, selected: true }, source: { book: books.tce, page: 71 } }, [
    { name: "Усилить фамильяра", how: auto, on: on.summoned(anyone, from(findFamiliar), summonedBy(actor, me)), choose: [familiarTravel], at: at(actor), do: [apply(familiarInvested, forever)] },
]);
// ── Бездонный ──
export const fathomlessDie = named("fathomless-die", "Кость щупальца", byLevel(warlock, { 1: d(1, 8), 10: d(2, 8) }));
const tentacleChill = debuff({ id: "fathomless-chill", name: "Холод глубин", mods: [speed(-10, "all")] });
export const deepTentacle = zone({ id: "fathomless-tentacle-of-the-deeps", name: "Щупальце глубин", shape: sphere(10), single: true });
const tentacleAttack = attempt(attack("melee", "spell"), [damage(fathomlessDie, cold), apply(tentacleChill, untilNextStart(me))], undefined, {
    at: creature("any", anyone, { if: [inside(deepTentacle, target)] }),
});
export const fathomlessTentacleOfTheDeeps = skill({ id: "fathomless-tentacle-of-the-deeps", name: "Щупальце из глубин", from: { sub: sub.fathomless, level: 1 }, source: { book: books.tce, page: 72 } }, [
    { name: "Создать щупальце", how: bonus, cost: [uses(prof, "long")], at: point(60, { sees: true }), do: [place(deepTentacle, { lasts: minutes(1) }),
            pickOne({ option: option("tentacle-hit", "Атаковать"), do: [tentacleAttack] }, { option: option("tentacle-hold", "Пропустить"), do: [] })] },
    { name: "Переместить и атаковать", how: bonus, needs: [placed(deepTentacle)], do: [shift(deepTentacle, 30), tentacleAttack] },
]);
export const fathomlessGiftOfTheSea = skill({ id: "fathomless-gift-of-the-sea", name: "Дар моря", from: { sub: sub.fathomless, level: 1 }, source: { book: books.tce, page: 72 } }, [passive("Дар моря", [gains("swim", 40), breathing("both")])]);
export const fathomlessOceanicSoul = skill({ id: "fathomless-oceanic-soul", name: "Океаническая душа", from: { sub: sub.fathomless, level: 6 }, source: { book: books.tce, page: 72 } }, [passive("Океаническая душа", [resist([cold])])]);
export const fathomlessGuardianCoil = skill({ id: "fathomless-guardian-coil", name: "Защитный изгиб", from: { sub: sub.fathomless, level: 6 }, source: { book: books.tce, page: 73 } }, [
    { name: "Прикрыть щупальцем", how: reaction, on: on.damage(anyone, anyone, inside(deepTentacle, victim), any(same(me, victim), sees(me, victim))),
        do: [bendDamage({ less: fathomlessDie })] },
]);
export const fathomlessGraspingTentacles = skill({ id: "fathomless-grasping-tentacles", name: "Опутывающие щупальца", from: { sub: sub.fathomless, level: 10 }, source: { book: books.tce, page: 73 } }, [
    { name: "Эвардовы чёрные щупальца", how: action, cost: [uses(1, "long")], do: [again(blackTentacles, { free: true, cls: warlock })] },
    { name: "Временные хиты", how: auto, on: on.casted(me, from(blackTentacles)), do: [tempHp(level(warlock), me)] },
    passive("Концентрация", [autoSucceed(stats.concentration, running(blackTentacles))]),
]);
// ── Гений ──
export const genieVessel = item("genie-genies-vessel", "Сосуд гения");
export const geniePatron = choice("genie-patron", "Покровитель", [bludgeoning, thunder, fire, cold], { kept: "level" });
const genieExit = { name: "Покинуть сосуд", how: auto, on: on.ended(bearer), do: [move("beside", "any", { to: bearer, nearItem: genieVessel })] };
export const genieRespite = buff({ id: "genie-genies-vessel", name: "Передышка на дне бутылки", needs: [exists(genieVessel)], ends: [on.died(bearer)],
    mods: [away("demiplane", cylinder(20, 20)), hearingThrough(genieVessel)], parts: [
        { name: "Выйти", how: bonus, do: [endThis] }, genieExit,
    ] });
export const genieGeniesVessel = skill({ id: "genie-genies-vessel", name: "Сосуд гения", from: { sub: sub.genie, level: 1 }, source: { book: books.tce, page: 73 } }, [
    passive("Фокусировка", [focus(warlock, genieVessel)]),
    { name: "Заменить сосуд", how: long(hours(1)), needs: [duringRest, any(lost(genieVessel), not(exists(genieVessel)))], do: [
            itemStep("destroy", genieVessel), itemStep("make", genieVessel, { body: { ac: spellDc, hp: sum(level(warlock), prof), immune: [poison, psychic] }, ends: [on.died(me)] }),
        ] },
    { name: "Войти", how: action, cost: [uses(1, "long")], at: object("touch", genieVessel), do: [apply(genieRespite, hours(times(prof, 2)), { to: me })] },
    { name: "Гнев гения", how: auto, on: on.damage(me, anyone, any(blowIs(blows.melee), blowIs(blows.ranged))), cost: [oncePerTurn], do: [bendDamage({ add: prof, type: geniePatron })] },
], { choose: [geniePatron], gives: [{ what: genieVessel }] });
const genieFlight = buff({ id: "genie-elemental-gift", name: "Стихийный дар", mods: [gains("fly", 30), gains("hover", 30)] });
export const genieElementalGift = skill({ id: "genie-elemental-gift", name: "Стихийный дар", from: { sub: sub.genie, level: 6 }, source: { book: books.tce, page: 75 } }, [
    passive("Сопротивление", [resist(geniePatron)]),
    { name: "Полёт", how: bonus, cost: [uses(prof, "long")], do: [apply(genieFlight, minutes(10))] },
]);
const genieRest = { name: "Короткий отдых", how: auto, on: on.passed(minutes(10)), do: [gain("shortRest", 1, undefined, bearer)] };
const genieHitDice = { name: "Лечение на отдыхе", how: auto, on: on.beforeHeal(bearer, bearer, from(acts.hitDie)), do: [bendDamage({ healMore: prof })] };
const genieGuest = buff({ id: "genie-sanctuary-vessel", name: "В сосуде", ends: [on.ended(source, genieRespite)],
    mods: [away("demiplane", cylinder(20, 20))], parts: [genieExit, genieRest, genieHitDice] });
export const genieSanctuaryVessel = skill({ id: "genie-sanctuary-vessel", name: "Спасительный сосуд", from: { sub: sub.genie, level: 10 }, source: { book: books.tce, page: 75 } }, [
    // TCE 75. Гостей выбирают в миг входа: изнутри, с другого плана, никого уже не видно.
    { name: "Взять с собой", how: free, on: on.applying(me, me, genieRespite), at: creature(30, other, { count: 5, sees: true, if: [willing(target)] }), do: [apply(genieGuest, forever)] },
    passive("Отдых в сосуде", [tune(genieRespite, { parts: [
                { name: "Выпустить", how: bonus, at: creature("any", other, { count: 5, if: [mine(genieGuest)] }), do: [end([genieGuest])] },
                genieRest, genieHitDice,
            ] })]),
]);
// ── Неумирающий ──
const undyingUnhindered = buff({ id: "undying-among-the-dead", name: "Свободен от чар Неумирающего" });
const undeadAggression = any(blowIs(blows.melee), blowIs(blows.ranged), both(spellIs({ harmful: true }), not(spellIs({ area: true }))));
export const undyingAmongTheDead = skill({ id: "undying-among-the-dead", name: "Среди мёртвых", from: { sub: sub.undying, level: 1 }, source: { book: books.scag, page: 139 } }, [
    { name: "Уход за умирающим", how: action, do: [again(spareTheDying, { free: true, cls: warlock })] },
    passive("Стойкость к болезням", [adv(stats.saves, saveAgainst("disease"))]),
    { name: "Отвести удар", how: auto, on: on.targeted(other, me, undeadAggression, isType(actor, types.undead), not(mine(undyingUnhindered, actor))),
        at: at(actor), check: save(wis, spellDc), do: [stop("act", { redirect: creature("any", other, { if: [not(same(target, me))] }) })],
        orElse: [apply(undyingUnhindered, hours(24))] },
    { name: "Снять защиту от нежити", how: auto, on: on.targeted(me, other, any(blowIs(blows.melee), blowIs(blows.ranged), spellIs({ harmful: true })), isType(victim, types.undead)),
        at: at(victim), do: [apply(undyingUnhindered, hours(24))] },
]);
export const undyingDefyDeath = skill({ id: "undying-defy-death", name: "Отринув смерть", from: { sub: sub.undying, level: 6 }, source: { book: books.scag, page: 140 } }, [
    { name: "Восстановить хиты", how: free, on: [on.saveMade(me, deathSave), on.stabilized(me, anyone, from(spareTheDying))],
        cost: [uses(1, "long")], do: [heal(atLeast(sum(d(1, 8), mod(con)), 1), { to: me })] },
]);
export const undyingUndyingNature = card({ id: "undying-undying-nature", name: "Бессмертная природа", from: { sub: sub.undying, level: 10 }, source: { book: books.scag, page: 140 } });
// ── Ведьмовской клинок ──
export const hexbladesCurse = debuff({ id: "hexblade-hexblades-curse", name: "Проклятие Ведьмовского клинка", nature: "curse",
    needs: [able(source)], ends: [on.died(source)], parts: [
        { name: "Урон по проклятому", how: auto, by: source, on: on.damage(source, bearer), do: [bendDamage({ add: prof })] },
        { name: "Критическое попадание", how: auto, by: source, on: on.attackRolled(source, bearer, natural(19, 20)), do: [bendRoll({ becomes: "crit" })] },
        { name: "Хиты за смерть", how: auto, by: source, on: on.died(bearer), do: [heal(atLeast(sum(level(warlock), mod(cha)), 1), { to: source }), endThis] },
    ] });
export const hexbladeHexbladesCurse = skill({ id: "hexblade-hexblades-curse", name: "Проклятие Ведьмовского клинка", from: { sub: sub.hexblade, level: 1 }, source: { book: books.xge, page: 36 } }, [
    { name: "Проклясть", how: bonus, cost: [uses(1, "short")], at: creature(30, other, { sees: true }), do: [apply(hexbladesCurse, minutes(1))] },
]);
const hexbladeFavored = buff({ id: "hexblade-hex-warrior", name: "Оружие воина", single: true, mods: [weapon("any", { ability: cha, optionalAbility: true }, withThis, same(actor, source))] });
export const hexbladeHexWarrior = skill({ id: "hexblade-hex-warrior", name: "Проклятый воитель", from: { sub: sub.hexblade, level: 1 }, source: { book: books.xge, page: 37 } }, [
    { name: "Выбрать оружие", how: free, on: on.longRest(me), at: object("touch", "weapon", { if: [proficientWith(target), not(armHas(props.twoHanded))] }),
        do: [apply(hexbladeFavored, untilLongRest)] },
    passive("Харизма оружия договора", [weapon([pactWeapon], { ability: cha, optionalAbility: true })], knows(pactOfTheBlade)),
]);
export const hexbladeAccursedSpecter = skill({ id: "hexblade-accursed-specter", name: "Проклятый спектр", from: { sub: sub.hexblade, level: 6 }, source: { book: books.xge, page: 37 } }, [
    { name: "Поднять спектра", how: free, on: on.died(other, me), needs: [isType(actor, types.humanoid)], at: at(actor), cost: [uses(1, "long")], do: [
            summon(bestiary.specter, { turn: "own", under: "me", lasts: untilLongRest, also: [num(stats.attack, atLeast(mod(cha), 0))] }),
            tempHp(half(level(warlock)), summoned),
        ] },
    { name: "Приказать", how: free, needs: [exists(bestiary.specter), canSpeak(), hears(summoned, me)], do: [order()] },
]);
export const hexbladeArmorOfHexes = skill({ id: "hexblade-armor-of-hexes", name: "Проклятый доспех", from: { sub: sub.hexblade, level: 10 }, source: { book: books.xge, page: 37 } }, [
    { name: "Отвести удар", how: reaction, on: on.hit(other, me, mine(hexbladesCurse, actor)), check: chance(d(1, 6), 4), do: [bendRoll({ becomes: "miss" })] },
]);
// ── Небожитель ──
export const celestialLight = pool("celestial-healing-light", "Лечащий свет", sum(1, level(warlock)), "long", d(1, 6));
export const celestialHealingLight = skill({ id: "celestial-healing-light", name: "Лечащий свет", from: { sub: sub.celestial, level: 1 }, source: { book: books.xge, page: 38 } }, [
    { name: "Исцелить", how: bonus, cost: [spend(celestialLight, 1, atLeast(mod(cha), 1))], at: creature(60, anyone, { sees: true }), do: [heal(d(of("spent"), 6))] },
]);
export const celestialRadiantSoul = skill({ id: "celestial-radiant-soul", name: "Сияющая душа", from: { sub: sub.celestial, level: 6 }, source: { book: books.xge, page: 38 } }, [
    passive("Сопротивление излучению", [resist([radiant])]),
    { name: "Усилить урон", how: free, on: on.damage(me, anyone, spellIs({}), damageIs(radiant, fire)), cost: [uses(1, "never", "cast")], do: [bendDamage({ add: mod(cha) })] },
]);
export const celestialCelestialResilience = skill({ id: "celestial-celestial-resilience", name: "Небесное сопротивление", from: { sub: sub.celestial, level: 10 }, source: { book: books.xge, page: 38 } }, [
    { name: "Временные хиты", how: auto, on: [on.shortRest(me), on.longRest(me)], do: [
            tempHp(sum(level(warlock), mod(cha)), me), each(creature("sight", other, { count: 5, sees: true }), tempHp(sum(half(level(warlock)), mod(cha)))),
        ] },
]);
// ── Воззвания Ксанатара ──
export const aspectOfTheMoon = skill({ id: "aspect-of-the-moon", name: "Аспект луны", from: { cls: warlock, level: 2, selected: true }, source: { book: books.xge, page: 38 } }, [passive("Без сна", [immuneTo("sleep")])]);
const cursedByWarlock = any(under(hex, target, true), mine(hexbladesCurse), under(eldritchInvocationSignOfIllOmen, target, true));
export const relentlessHex = skill({ id: "relentless-hex", name: "Безжалостное проклятие", from: { cls: warlock, level: 7, selected: true }, source: { book: books.xge, page: 38 } }, [
    { name: "К проклятому", how: bonus, at: creature("sight", other, { sees: true, if: [cursedByWarlock] }),
        do: [move("teleport", 30, { to: me, near: target, where: [sees(me, target)] })] },
]);
const maddeningHarm = damage(atLeast(mod(cha), 1), psychic);
export const maddeningHex = skill({ id: "maddening-hex", name: "Безумное проклятие", from: { cls: warlock, level: 5, selected: true }, source: { book: books.xge, page: 38 } }, [
    { name: "Урон проклятому и соседям", how: bonus, at: creature(30, other, { sees: true, if: [cursedByWarlock] }),
        do: [maddeningHarm, each(around(5, anyone, { of: target, spare: "chosen", excludeCenter: true }), maddeningHarm)] },
]);
const levistusIce = debuff({ id: "tomb-of-levistus", name: "Гробница Левистуса", with: [conditions.incapacitated], mods: [weakTo([fire]), speedSet(0)] });
export const tombOfLevistus = skill({ id: "tomb-of-levistus", name: "Гробница Левистуса", from: { cls: warlock, level: 5, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Покрыться льдом", how: reaction, on: on.damage(anyone, me), cost: [uses(1, "short")], do: [
            tempHp(times(10, level(warlock)), me, { lasts: untilNextEnd(me) }), later(on.hurt(me), apply(levistusIce, untilNextEnd(me), { to: me })),
        ] },
]);
export const giftOfTheEverLivingOnes = skill({ id: "gift-of-the-ever-living-ones", name: "Дар вечноживых", from: { cls: warlock, level: 2, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Наибольшее лечение", how: auto, on: on.beforeHeal(anyone, me), needs: [running(findFamiliar), within(100, summoned)], do: [bendDamage({ most: true })] },
]);
export const giftOfTheDepths = skill({ id: "gift-of-the-depths", name: "Дар глубин", from: { cls: warlock, level: 5, selected: true }, source: { book: books.xge, page: 39 } }, [
    passive("Под водой", [breathing("both"), gains("swim", "walk")]),
    { name: "Дыхание под водой", how: action, cost: [uses(1, "long")], do: [again(waterBreathing, { free: true, cls: warlock })] },
]);
const blastSlow = debuff({ id: "lance-of-lethargy", name: "Копьё Летаргии", mods: [speed(-10, "all")] });
export const lanceOfLethargy = skill({ id: "lance-of-lethargy", name: "Копьё Летаргии", from: { cls: warlock, level: 2, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Замедлить", how: free, on: on.hit(me, anyone, from(eldritchBlast)), cost: [oncePerTurn], at: at(victim), do: [apply(blastSlow, untilNextEnd(me))] },
]);
export const eldritchSmite = skill({ id: "eldritch-smite", name: "Мистическая кара", from: { cls: warlock, level: 5, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Кара оружием договора", how: free, on: on.hit(me, anyone, armHas(pactWeapon), not(isObject(victim))),
        cost: [oncePerTurn, slotFrom(1, undefined, { cls: warlock })], at: at(victim), do: [
            bendDamage({ add: d(sum(1, slot), 8), type: force }),
            when([sizeUpTo(target, sizes.huge)], [pickOne({ option: option("smite-prone", "Сбить с ног"), do: [apply(conditions.prone)] }, { option: option("smite-standing", "Оставить на ногах"), do: [] })]),
        ] },
]);
const flySwarm = buff({ id: "cloak-of-flies", name: "Плащ мух", needs: [able(bearer)],
    mods: [adv(stats.check(skills.intimidation)), dis(stats.check(cha), not(checkOf(skills.intimidation)))], parts: [
        { name: "Яд роя", how: auto, on: on.turnStart(other, within(5, actor, bearer), not(covered(actor, bearer, "total"))), at: at(actor), do: [damage(atLeast(mod(cha), 0), poison)] },
        { name: "Распустить рой", how: bonus, do: [endThis] },
    ] });
export const cloakOfFlies = skill({ id: "cloak-of-flies", name: "Плащ мух", from: { cls: warlock, level: 5, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Собрать рой", how: bonus, cost: [uses(1, "short")], do: [apply(flySwarm, forever)] },
]);
export const trickstersEscape = skill({ id: "tricksters-escape", name: "Побег обманщика", from: { cls: warlock, level: 7, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Свобода перемещения", how: action, cost: [uses(1, "long")], at: at(me), do: [again(freedomOfMovement, { free: true, cls: warlock, at: at(me) })] },
]);
const ghostlySight = buff({ id: "ghostly-gaze", name: "Призрачный взор", mods: [sense("throughObjects", 30), sense("darkvision", 30, not(numberFrom(of("darkvision", me), 1)))] });
export const ghostlyGaze = skill({ id: "ghostly-gaze", name: "Призрачный взор", from: { cls: warlock, level: 7, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Видеть сквозь предметы", how: action, cost: [uses(1, "short")], do: [apply(ghostlySight, concentration(minutes(1)))] },
]);
export const improvedPactWeapon = skill({ id: "improved-pact-weapon", name: "Улучшенное оружие договора", from: { cls: warlock, level: 2, selected: true }, source: { book: books.xge, page: 39 } }, [
    passive("Оружие договора", [tune(pactKind, { options: [weapons.shortbow, weapons.longbow, weapons.crossbowLight, weapons.crossbowHeavy] }),
        focus(warlock, pactWeapon), weapon([pactWeapon], { attack: 1, damage: 1 }, not(hasBonus()))]),
]);
export const graspOfHadar = skill({ id: "grasp-of-hadar", name: "Хватка Хадара", from: { cls: warlock, level: 2, selected: true }, source: { book: books.xge, page: 39 } }, [
    { name: "Притянуть", how: free, on: on.hit(me, anyone, from(eldritchBlast)), at: at(victim), cost: [oncePerTurn], do: [move("pull", 10)] },
]);
