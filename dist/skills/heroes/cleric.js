// Умения жреца.
import { acid, action, active, actor, acts, adv, again, ally, any, anyone, apply, armorKinds, around, at, atLeast, attempt, aura, auto, autoFail, ban, bearer, bendDamage, bendRoll, bendSpell, beside, blowIs, blows, bonus, books, both, buff, byLevel, card, carries, causedBy, chanceUpTo, choice, chosen, cleric, cold, con, concentration, conditions, cornered, covered, crUpTo, creature, critical, d, damage, damageIs, days, debuff, dex, did, either, end, endThis, fire, firstTime, foe, free, friends, from, gain, gains, gmPick, half, halfUp, hasReaction, heal, hears, hours, hpIs, inside, isImmune, isType, item, itemStep, kill, level, levelFrom, light, lightning, linked, lit, located, long, me, mine, minutes, mod, move, must, not, num, object, of, on, onPlane, oncePerTurn, only, option, other, passive, pickOne, place, placed, point, poison, pool, prof, proficient, psychic, radiant, reaction, reactionOf, resist, same, save, schools, sees, sense, shift, sizeUpTo, sizes, skill, skills, slotFrom, source, spellDc, spellIs, spellTarget, spend, sphere, stats, sub, sum, target, tell, tempHp, thunder, times, tools, tune, types, untilLongRest, untilNextEnd, untilNextStart, uses, victim, weapon, wearing, when, whileMoving, willing, wis, withThis, within, zone } from "../kit/index.js";
import { suggestion } from "../spells/level2.js";
import { spareTheDying } from "../spells/level0.js";
// ── Жрец ──
/** Божественный канал жреца. Сложность его спасбросков — сложность заклинаний жреца. */
export const clericChannelDivinity = pool("channel-divinity", "Божественный канал", byLevel(cleric, { 2: 1, 6: 2 }), "short");
/** Канал открывают священным символом: его показывают или касаются. */
export const clericSymbol = carries(item("holy-symbol", "Священный символ"));
export const turned = debuff({ id: "turned", name: "Изгнан", ends: [on.hurt(bearer)], mods: [
        must("flee"), ban(["approach"], source, within(30, bearer, source)), ban(["reaction"]),
        only([acts.dash, acts.escape], undefined, not(cornered(bearer))), only([acts.dash, acts.escape, acts.dodge], undefined, cornered(bearer)),
    ] });
export const channelDivinityTurnUndead = skill({ id: "channel-divinity-turn-undead", name: "Божественный канал: Изгнание нежити", from: { cls: cleric, level: 2 }, source: { book: books.phb, page: 59 } }, [
    { name: "Изгнать нежить", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)], at: around(30, other, { if: [isType(target, types.undead), any(sees(target, me), hears(target, me))] }), check: save(wis, spellDc, { against: ["turning"] }),
        do: [apply(turned, minutes(1))] },
]);
// Три записи — одно умение с растущим порогом. Работает только та, чей уровень сейчас, иначе уничтожение сработало бы трижды.
const undeadFailed = on.saveFailed(other, from(channelDivinityTurnUndead), causedBy(me));
export const destroyUndeadCr12OrBelow = skill({ id: "destroy-undead-cr-1-2-or-below", name: "Уничтожение нежити (ПО 1/2 или ниже)", from: { cls: cleric, level: 5 }, source: { book: books.phb, page: 59 } }, [
    { name: "Уничтожить нежить", how: auto, on: undeadFailed, needs: [crUpTo(victim, 0.5), not(levelFrom(8, cleric))], at: at(victim), do: [kill("destroyed")] },
]);
export const destroyUndeadCr1OrBelow = skill({ id: "destroy-undead-cr-1-or-below", name: "Уничтожение нежити (ПО 1 или ниже)", from: { cls: cleric, level: 8 }, source: { book: books.phb, page: 59 } }, [
    { name: "Уничтожить нежить", how: auto, on: undeadFailed, needs: [crUpTo(victim, 1), not(levelFrom(11, cleric))], at: at(victim), do: [kill("destroyed")] },
]);
export const destroyUndeadCr2OrBelow = skill({ id: "destroy-undead-cr-2-or-below", name: "Уничтожение нежити (ПО 2 или ниже)", from: { cls: cleric, level: 11 }, source: { book: books.phb, page: 59 } }, [
    { name: "Уничтожить нежить", how: auto, on: undeadFailed, needs: [crUpTo(victim, 2)], at: at(victim), do: [kill("destroyed")] },
]);
const interventionAnswered = debuff({ id: "divine-intervention", name: "Божество уже откликнулось" });
export const divineIntervention = skill({ id: "divine-intervention", name: "Божественное вмешательство", from: { cls: cleric, level: 10 }, source: { book: books.phb, page: 59 } }, [
    { name: "Воззвать к божеству", how: action, needs: [not(active(interventionAnswered))], cost: [uses(1, "long")], check: chanceUpTo(d(1, 100), level(cleric)), do: [
            apply(interventionAnswered, days(7), { to: me }),
            gmPick({ option: option("intervention-spell", "Заклинание жреца или домена"), do: [again([{ cls: cleric }, { own: true }], { free: true })] }, { option: option("intervention-gm", "Иначе"), do: [tell("Как вмешается божество, решаете вы")] }),
        ] },
]);
export const clericHarnessDivinePower = skill({ id: "cleric-harness-divine-power", name: "Праведное восстановление", from: { cls: cleric, level: 2, selected: true }, source: { book: books.tce, page: 31 } }, [
    { name: "Вернуть ячейку", how: bonus, needs: [clericSymbol], cost: [spend(clericChannelDivinity), uses(byLevel(cleric, { 2: 1, 6: 2 }), "long")], do: [gain("slot", 1, halfUp(prof))] },
]);
const blessedStrikesSpent = buff({ id: "blessed-strikes", name: "Благословлённый удар нанесён" });
export const blessedStrikes = skill({ id: "blessed-strikes", name: "Благословлённые удары", from: { cls: cleric, level: 8, selected: true }, source: { book: books.tce, page: 31 } }, [
    { name: "Урон излучением", how: free, on: on.damage(me, anyone, any(blowIs(blows.weapon), spellIs({ cantrip: true }))), needs: [not(active(blessedStrikesSpent))],
        do: [bendDamage({ add: d(1, 8), type: radiant }), apply(blessedStrikesSpent, untilNextStart(me), { to: me })] },
]);
const clericCantripDamage = passive("Урон заговоров", [num(stats.damage, mod(wis), spellIs({ cantrip: true, cls: cleric }))]);
const clericStrike = (name, type) => ({
    name, how: free, on: on.damage(me, anyone, blowIs(blows.weapon)), cost: [uses(1, "ownTurn")],
    ...(typeof type === "object" && type.kind === "choice" ? { choose: [type] } : {}), do: [bendDamage({ add: d(1, 8), type })],
});
// ── Домен жизни ──
export const discipleOfLife = skill({ id: "disciple-of-life", name: "Поборник жизни", from: { sub: sub.life, level: 1 }, source: { book: books.phb, page: 60 } }, [
    { name: "Лечит сильнее", how: auto, on: on.beforeHeal(me, anyone, spellIs({ heals: true, minLevel: 1 })), do: [bendDamage({ healMore: sum(2, of("slotLevel")) })] },
]);
export const channelDivinityPreserveLife = skill({ id: "channel-divinity-preserve-life", name: "Божественный канал: Сохранение жизни", from: { sub: sub.life, level: 2 }, source: { book: books.phb, page: 60 } }, [
    { name: "Разделить лечение", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)], at: around(30, chosen),
        do: [when([hpIs(target, "belowHalf"), not(isType(target, types.undead, types.construct))], [heal(times(level(cleric), 5), { divide: true, upTo: half(of("maxHp", target)) })])] },
]);
export const blessedHealer = skill({ id: "blessed-healer", name: "Благословенный целитель", from: { sub: sub.life, level: 6 }, source: { book: books.phb, page: 60 } }, [
    { name: "Лечит и себя", how: auto, on: on.healing(me, other, spellIs({ heals: true, minLevel: 1 })), needs: [firstTime("cast")], do: [heal(sum(2, of("slotLevel")), { to: me })] },
]);
export const divineStrike = skill({ id: "divine-strike", name: "Божественный удар", from: { sub: sub.life, level: 8 }, source: { book: books.phb, page: 61 } }, [clericStrike("Урон излучением", radiant)]);
// ── Домен знаний ──
const agesLearning = choice("knowledge-of-the-ages", "Навык или инструмент", [...Object.values(skills), ...Object.values(tools).map(t => option(t.id, t.name))]);
const agesKnown = buff({ id: "knowledge-of-the-ages", name: "Знания веков", mods: [proficient(stats.check(agesLearning))] });
export const knowledgeChannelDivinityKnowledgeOfTheAges = skill({ id: "knowledge-channel-divinity-knowledge-of-the-ages", name: "Божественный канал: Знания веков", from: { sub: sub.knowledge, level: 2 }, source: { book: books.phb, page: 61 } }, [
    { name: "Получить владение", how: action, cost: [spend(clericChannelDivinity)], choose: [agesLearning], do: [apply(agesKnown, minutes(10), { to: me })] },
]);
const thoughtsClosed = buff({ id: "read-thoughts-closed", name: "Мысли закрыты" });
const thoughtsOpen = debuff({ id: "read-thoughts", name: "Мысли прочитаны", parts: [
        { name: "Внушение", how: action, by: source, needs: [within(60, bearer, source)], at: at(bearer),
            do: [endThis, again(suggestion, { at: at(bearer), free: true, also: [autoFail(stats.save(wis))] })] },
    ] });
export const knowledgeChannelDivinityReadThoughts = skill({ id: "knowledge-channel-divinity-read-thoughts", name: "Божественный канал: Чтение мыслей", from: { sub: sub.knowledge, level: 6 }, source: { book: books.phb, page: 61 } }, [
    { name: "Читать мысли", how: action, cost: [spend(clericChannelDivinity)], at: creature(60, other, { sees: true, if: [not(mine(thoughtsClosed))] }), check: save(wis, spellDc),
        do: [apply(thoughtsOpen, minutes(1)), tell("Расскажите, о чём цель думает сейчас; так всю минуту, пока она в 60 футах")], orElse: [apply(thoughtsClosed, untilLongRest)] },
]);
export const knowledgePotentSpellcasting = skill({ id: "knowledge-potent-spellcasting", name: "Могущественное колдовство", from: { sub: sub.knowledge, level: 8 }, source: { book: books.phb, page: 61 } }, [clericCantripDamage]);
// ── Домен света ──
export const wardingFlares = pool("warding-flare", "Защищающая вспышка", atLeast(mod(wis), 1), "long");
const flareDazzles = [sees(me, actor), within(30, actor), not(isImmune(actor, conditions.blinded))];
export const lightWardingFlare = skill({ id: "light-warding-flare", name: "Защищающая вспышка", from: { sub: sub.light, level: 1 }, source: { book: books.phb, page: 63 } }, [
    { name: "Вспышка", how: reaction, on: on.attack(other, me), needs: flareDazzles, cost: [spend(wardingFlares)], do: [bendRoll({ mode: "disadvantage" })] },
]);
export const lightImprovedFlare = skill({ id: "light-improved-flare", name: "Улучшенная вспышка", from: { sub: sub.light, level: 6 }, source: { book: books.phb, page: 63 } }, [
    { name: "Вспышка за другого", how: reaction, on: on.attack(other, other), needs: flareDazzles, cost: [spend(wardingFlares)], do: [bendRoll({ mode: "disadvantage" })] },
]);
export const lightChannelDivinityRadianceOfTheDawn = skill({ id: "light-channel-divinity-radiance-of-the-dawn", name: "Божественный канал: Сияние рассвета", from: { sub: sub.light, level: 2 }, source: { book: books.phb, page: 63 } }, [
    { name: "Сияние", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)], do: [
            end("magicDark", { if: [within(30, target)] }), // здесь target — сама тьма
            attempt(save(con, spellDc, { half: true }), [damage(sum(d(2, 10), level(cleric)), radiant)], undefined, { at: around(30, foe, { if: [not(covered(target, me, "total"))] }) }),
        ] },
]);
// ── Домен природы ──
export const natureChannelDivinityCharmAnimalsAndPlants = skill({ id: "nature-channel-divinity-charm-animals-and-plants", name: "Божественный канал: Очарование животных и растений", from: { sub: sub.nature, level: 2 }, source: { book: books.phb, page: 63 } }, [
    { name: "Очаровать зверей и растения", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)], at: around(30, other, { if: [isType(target, types.beast, types.plant), sees(target, me)] }), check: save(wis, spellDc),
        do: [apply(conditions.charmed, minutes(1), { ends: [on.hurt(bearer)] })], anyway: [tell("Очарованные дружелюбны к жрецу и к тем, кого он назовёт")] },
]);
export const natureDampenElements = skill({ id: "nature-dampen-elements", name: "Сдерживание стихий", from: { sub: sub.nature, level: 6 }, source: { book: books.phb, page: 63 } }, [
    { name: "Дать сопротивление", how: reaction, on: on.damage(anyone, anyone, damageIs(acid, cold, fire, lightning, thunder), within(30, victim)), at: at(victim), do: [bendDamage({ resist: true })] },
]);
const natureStrikeKind = choice("nature-divine-strike", "Вид урона", [fire, cold, lightning]);
export const natureDivineStrike = skill({ id: "nature-divine-strike", name: "Божественный удар", from: { sub: sub.nature, level: 8 }, source: { book: books.phb, page: 63 } }, [clericStrike("Урон стихией", natureStrikeKind)]);
// ── Домен бури ──
const stormWrathKind = choice("wrath-of-the-storm", "Вид урона", [lightning, thunder]);
export const tempestWrathOfTheStorm = skill({ id: "tempest-wrath-of-the-storm", name: "Гнев бури", from: { sub: sub.tempest, level: 1 }, source: { book: books.phb, page: 59 } }, [
    { name: "Ударить в ответ", how: reaction, on: on.hit(other, me, sees(me, actor), within(5, actor)), cost: [uses(atLeast(mod(wis), 1), "long")], choose: [stormWrathKind], at: at(actor), check: save(dex, spellDc, { half: true }),
        do: [damage(d(2, 8), stormWrathKind)] },
]);
export const tempestChannelDivinityDestructiveWrath = skill({ id: "tempest-channel-divinity-destructive-wrath", name: "Божественный канал: Разрушительный гнев", from: { sub: sub.tempest, level: 2 }, source: { book: books.phb, page: 59 } }, [
    { name: "Максимум урона", how: free, on: on.damage(me, anyone, damageIs(lightning, thunder)), cost: [spend(clericChannelDivinity)], do: [bendDamage({ most: true })] },
]);
export const tempestThunderboltStrike = skill({ id: "tempest-thunderbolt-strike", name: "Удар грома", from: { sub: sub.tempest, level: 6 }, source: { book: books.phb, page: 59 } }, [
    { name: "Оттолкнуть", how: free, on: on.hurt(other, causedBy(me), damageIs(lightning)), needs: [sizeUpTo(victim, sizes.large)], at: at(victim), do: [move("push", 10)] },
]);
export const tempestDivineStrike = skill({ id: "tempest-divine-strike", name: "Божественный удар", from: { sub: sub.tempest, level: 8 }, source: { book: books.phb, page: 60 } }, [clericStrike("Урон звуком", thunder)]);
// ── Домен обмана ──
const tricksterBlessed = buff({ id: "blessing-of-the-trickster", name: "Благословлён обманщиком", single: true, mods: [adv(stats.check(skills.stealth))] });
export const trickeryBlessingOfTheTrickster = skill({ id: "trickery-blessing-of-the-trickster", name: "Благословение обманщика", from: { sub: sub.trickery, level: 1 }, source: { book: books.phb, page: 62 } }, [
    { name: "Благословить", how: action, at: creature("touch", other, { if: [willing(target)] }), do: [apply(tricksterBlessed, hours(1))] },
]);
const trickeryDouble = zone({ id: "trickery-channel-divinity-invoke-duplicity", name: "Иллюзорная копия", shape: sphere(5) });
export const trickeryChannelDivinityInvokeDuplicity = skill({ id: "trickery-channel-divinity-invoke-duplicity", name: "Божественный канал: Двуличность", from: { sub: sub.trickery, level: 2 }, source: { book: books.phb, page: 62 } }, [
    { name: "Создать копию", how: action, cost: [spend(clericChannelDivinity)], at: point(30, { free: true, sees: true }), do: [place(trickeryDouble, { lasts: concentration(minutes(1)) })] },
    { name: "Переместить копию", how: bonus, needs: [placed(trickeryDouble)], at: point(120, { sees: true }), do: [shift(trickeryDouble, 30)] },
    { name: "Колдовать от копии", how: free, on: on.cast(me), needs: [placed(trickeryDouble)], do: [bendSpell({ fromPlace: trickeryDouble })] },
    passive("Преимущество у копии", [adv(stats.attack, within(5, victim), inside(trickeryDouble, victim), sees(victim, trickeryDouble))], placed(trickeryDouble)),
]);
export const trickeryChannelDivinityCloakOfShadows = skill({ id: "trickery-channel-divinity-cloak-of-shadows", name: "Божественный канал: Плащ теней", from: { sub: sub.trickery, level: 6 }, source: { book: books.phb, page: 62 } }, [
    { name: "Стать невидимым", how: action, cost: [spend(clericChannelDivinity)], do: [apply(conditions.invisible, untilNextEnd(me), { ends: [on.struck(bearer, anyone), on.cast(bearer)] })] },
]);
export const trickeryDivineStrike = skill({ id: "trickery-divine-strike", name: "Божественный удар", from: { sub: sub.trickery, level: 8 }, source: { book: books.phb, page: 62 } }, [clericStrike("Урон ядом", poison)]);
// ── Домен войны ──
export const warWarPriest = skill({ id: "war-war-priest", name: "Боевой священник", from: { sub: sub.war, level: 1 }, source: { book: books.phb, page: 60 } }, [
    { name: "Ещё одна атака", how: bonus, needs: [did(acts.attack)], cost: [uses(atLeast(mod(wis), 1), "long")], do: [again(acts.strike)] },
]);
export const warChannelDivinityGuidedStrike = skill({ id: "war-channel-divinity-guided-strike", name: "Божественный канал: Направленный удар", from: { sub: sub.war, level: 2 }, source: { book: books.phb, page: 60 } }, [
    { name: "Направить удар", how: free, on: on.attackRolled(me, anyone), cost: [spend(clericChannelDivinity)], do: [bendRoll({ add: 10 })] },
]);
export const warChannelDivinityWarGodsBlessing = skill({ id: "war-channel-divinity-war-gods-blessing", name: "Божественный канал: Благословение бога войны", from: { sub: sub.war, level: 6 }, source: { book: books.phb, page: 60 } }, [
    { name: "Благословить удар", how: reaction, on: on.attackRolled(other, anyone, within(30, actor)), cost: [spend(clericChannelDivinity)], do: [bendRoll({ add: 10 })] },
]);
export const warDivineStrike = skill({ id: "war-divine-strike", name: "Божественный удар", from: { sub: sub.war, level: 8 }, source: { book: books.phb, page: 60 } }, [clericStrike("Урон оружия", "blow")]);
// ── Домен мира ──
export const emboldened = buff({ id: "peace-emboldening-bond", name: "Ободряющая связь", single: "group", parts: [
        { name: "Прибавить к4", how: free, on: [on.attack(bearer, anyone), on.check(bearer), on.save(bearer)],
            needs: [beside(30, bearer, anyone, { which: [linked(target, bearer)] })], cost: [oncePerTurn], do: [bendRoll({ add: d(1, 4) })] },
    ] });
export const peaceEmboldeningBond = skill({ id: "peace-emboldening-bond", name: "Ободряющая связь", from: { sub: sub.peace, level: 1 }, source: { book: books.tce, page: 32 } }, [
    { name: "Связать", how: action, cost: [uses(prof, "long")], at: creature(30, anyone, { count: prof, sees: true, if: [willing(target)] }), do: [apply(emboldened, minutes(10))] },
]);
const peaceBalm = buff({ id: "peace-channel-divinity-balm-of-peace", name: "Бальзам мира", parts: [
        { name: "Исцелить", how: free, on: on.near(bearer, other, 5), at: at(victim), cost: [uses(1, "effect", "target")], do: [heal(atLeast(sum(d(2, 6), mod(wis)), 1))] },
    ] });
export const peaceChannelDivinityBalmOfPeace = skill({ id: "peace-channel-divinity-balm-of-peace", name: "Божественный канал: Бальзам мира", from: { sub: sub.peace, level: 2 }, source: { book: books.tce, page: 32 } }, [
    { name: "Пройти и лечить", how: action, cost: [spend(clericChannelDivinity)], do: [apply(peaceBalm, whileMoving(me)), move("walk", "speed", { quiet: true })] },
]);
export const peaceProtectiveBond = skill({ id: "peace-protective-bond", name: "Защитная связь", from: { sub: sub.peace, level: 6 }, source: { book: books.tce, page: 32 } }, [
    passive("Защитная связь", [tune(emboldened, { parts: [
                { name: "Принять урон", how: reaction, on: on.damage(anyone, anyone, not(same(victim, bearer)), linked(victim, bearer), within(30, victim, bearer)),
                    do: [move("teleport", "any", { to: bearer, near: victim, where: [within(5, target, victim)] }), bendDamage({ to: bearer })] },
            ] })]),
]);
export const peacePotentSpellcasting = skill({ id: "peace-potent-spellcasting", name: "Могущественное колдовство", from: { sub: sub.peace, level: 8 }, source: { book: books.tce, page: 32 } }, [clericCantripDamage]);
// ── Домен порядка ──
export const orderVoiceOfAuthority = skill({ id: "order-voice-of-authority", name: "Голос авторитета", from: { sub: sub.order, level: 1 }, source: { book: books.tce, page: 33 } }, [
    { name: "Приказать атаковать", how: free, on: on.casted(me, spellIs({ slot: true, minLevel: 1 })),
        at: creature("any", ally, { if: [spellTarget(target), hasReaction(target)] }), cost: [reactionOf(target)],
        do: [again(acts.strike, { who: target, at: creature("weapon", anyone, { if: [sees(me, target)] }) })] },
]);
export const orderChannelDivinityOrdersDemand = skill({ id: "order-channel-divinity-orders-demand", name: "Божественный канал: Требование порядка", from: { sub: sub.order, level: 2 }, source: { book: books.tce, page: 33 } }, [
    { name: "Требование порядка", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)],
        at: around(30, other, { spare: "chosen", if: [any(sees(target, me), hears(target, me))] }), check: save(wis, spellDc, { against: [conditions.charmed] }),
        do: [apply(conditions.charmed, untilNextEnd(me), { ends: [on.hurt(bearer)] }),
            when([mine(conditions.charmed)], [pickOne({ option: option("order-drop", "Выронить"), do: [itemStep("drop", "held")] }, { option: option("order-keep", "Оставить"), do: [] })])] },
]);
export const orderEmbodimentOfTheLaw = skill({ id: "order-embodiment-of-the-law", name: "Воплощение закона", from: { sub: sub.order, level: 6 }, source: { book: books.tce, page: 33 } }, [
    { name: "Бонусным действием", how: free, on: on.cast(me, spellIs({ slot: true, minLevel: 1, school: schools.enchantment, time: "action" })),
        cost: [uses(atLeast(mod(wis), 1), "long")], do: [bendSpell({ time: "bonus" })] },
]);
export const orderDivineStrike = skill({ id: "order-divine-strike", name: "Божественный удар", from: { sub: sub.order, level: 8 }, source: { book: books.tce, page: 33 } }, [clericStrike("Психический урон", psychic)]);
// ── Домен сумерек ──
const twilightEyes = buff({ id: "twilight-eyes-of-night", name: "Глаза ночи", mods: [sense("darkvision", 300)] });
export const twilightEyesOfNight = skill({ id: "twilight-eyes-of-night", name: "Глаза ночи", from: { sub: sub.twilight, level: 1 }, source: { book: books.tce, page: 34 } }, [
    passive("Тёмное зрение", twilightEyes.mods),
    { name: "Поделиться", how: action, cost: [either([uses(1, "long")], [slotFrom()])], at: creature(10, other, { sees: true, if: [willing(target)], count: atLeast(mod(wis), 1) }), do: [apply(twilightEyes, hours(1))] },
]);
const twilightVigilant = buff({ id: "twilight-vigilant-blessing", name: "Бдительность", single: true, mods: [adv(stats.initiative)], ends: [on.initiative(bearer)] });
export const twilightVigilantBlessing = skill({ id: "twilight-vigilant-blessing", name: "Благословение бдительности", from: { sub: sub.twilight, level: 1 }, source: { book: books.tce, page: 34 } }, [
    { name: "Благословить", how: action, at: creature("touch", anyone), do: [apply(twilightVigilant)] },
]);
export const twilightSanctuary = zone({ id: "twilight-channel-divinity-twilight-sanctuary", name: "Сумеречное святилище", shape: sphere(30), follows: me, mods: [light(0, 30)],
    ends: [on.died(me), on.applied(me, conditions.incapacitated)], parts: [
        { name: "Защитить", how: free, by: source, on: on.turnEnd(anyone, inside("this")), at: at(victim),
            do: [pickOne({ option: option("twilight-hp", "Временные хиты"), do: [tempHp(sum(d(1, 6), level(cleric)))] }, { option: option("twilight-end", "Снять испуг или чары"), do: [end([conditions.charmed, conditions.frightened], { count: 1 })] })] },
    ] });
export const twilightChannelDivinityTwilightSanctuary = skill({ id: "twilight-channel-divinity-twilight-sanctuary", name: "Божественный канал: Сумеречное святилище", from: { sub: sub.twilight, level: 2 }, source: { book: books.tce, page: 35 } }, [
    { name: "Сумеречное святилище", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)], do: [place(twilightSanctuary, { around: me, lasts: minutes(1) })] },
]);
const twilightFlying = buff({ id: "twilight-steps-of-night", name: "Шаги ночи", mods: [gains("fly", "walk")] });
export const twilightStepsOfNight = skill({ id: "twilight-steps-of-night", name: "Шаги ночи", from: { sub: sub.twilight, level: 6 }, source: { book: books.tce, page: 35 } }, [
    { name: "Полёт", how: bonus, needs: [lit(me, "dim", "dark")], cost: [uses(prof, "long")], do: [apply(twilightFlying, minutes(1))] },
]);
export const twilightDivineStrike = skill({ id: "twilight-divine-strike", name: "Божественный удар", from: { sub: sub.twilight, level: 8 }, source: { book: books.tce, page: 35 } }, [clericStrike("Урон излучением", radiant)]);
// ── Домен магии ──
export const arcanaChannelDivinityArcaneAbjuration = skill({ id: "arcana-channel-divinity-arcane-abjuration", name: "Божественный канал: ограждение магией", from: { sub: sub.arcana, level: 2 }, source: { book: books.scag, page: 125 } }, [
    { name: "Изгнать", how: action, needs: [clericSymbol], cost: [spend(clericChannelDivinity)],
        at: creature(30, other, { if: [isType(target, types.celestial, types.elemental, types.fey, types.fiend), sees(target, me), hears(target, me)] }), check: save(wis, spellDc, { against: ["turning"] }),
        do: [when([levelFrom(5, cleric), crUpTo(target, byLevel(cleric, { 5: 0.5, 8: 1, 11: 2 })), not(onPlane(target, "native"))], [move("plane", "any", { where: [onPlane(target, "native")] })], [apply(turned, minutes(1))])] },
]);
export const arcanaSpellBreaker = skill({ id: "arcana-spell-breaker", name: "Разрушитель заклинаний", from: { sub: sub.arcana, level: 6 }, source: { book: books.scag, page: 126 } }, [
    { name: "Развеять при лечении", how: free, on: on.healing(me, ally, spellIs({ heals: true, minLevel: 1, slot: true })), at: at(victim), do: [end("spells", { count: 1, maxLevel: of("slotLevel") })] },
]);
export const arcanaPotentSpellcasting = skill({ id: "arcana-potent-spellcasting", name: "Мощное колдовство", from: { sub: sub.arcana, level: 8 }, source: { book: books.scag, page: 126 } }, [clericCantripDamage]);
// ── Домен кузни ──
const forgeBlessings = pool("forge-blessing-of-the-forge", "Благословение кузницы", 1, "long");
export const forgeArmor = buff({ id: "forge-blessing-of-the-forge-armor", name: "Благословлённый доспех", nature: "magic", ends: [on.died(source)], mods: [num(stats.ac, 1)] });
export const forgeWeapon = buff({ id: "forge-blessing-of-the-forge-weapon", name: "Благословлённое оружие", nature: "magic", ends: [on.died(source)], mods: [weapon("any", { magical: true, attack: 1, damage: 1 }, withThis)] });
export const forgeBlessingOfTheForge = skill({ id: "forge-blessing-of-the-forge", name: "Благословение кузницы", from: { sub: sub.forge, level: 1 }, source: { book: books.xge, page: 33 } }, [
    { name: "Благословить доспех", how: free, on: on.longRest(me), cost: [spend(forgeBlessings)], at: object("touch", "armor", { mundane: true }), do: [apply(forgeArmor, untilLongRest)] },
    { name: "Благословить оружие", how: free, on: on.longRest(me), cost: [spend(forgeBlessings)], at: object("touch", "weapon", { mundane: true, if: [any(blowIs(blows.simple), blowIs(blows.martial))] }), do: [apply(forgeWeapon, untilLongRest)] },
]);
export const forgeChannelDivinityArtisansBlessing = card({ id: "forge-channel-divinity-artisans-blessing", name: "Божественный канал: Благословение ремесленника", from: { sub: sub.forge, level: 2 }, source: { book: books.xge, page: 33 } }, { how: long(hours(1)), cost: [spend(clericChannelDivinity)] });
export const forgeSoulOfTheForge = skill({ id: "forge-soul-of-the-forge", name: "Душа кузницы", from: { sub: sub.forge, level: 6 }, source: { book: books.xge, page: 33 } }, [
    passive("Сопротивление огню", [resist([fire])]),
    passive("КД", [num(stats.ac, 1)], wearing(armorKinds.heavy)),
]);
export const forgeDivineStrike = skill({ id: "forge-divine-strike", name: "Божественный удар", from: { sub: sub.forge, level: 8 }, source: { book: books.xge, page: 33 } }, [{ ...clericStrike("Урон огнём", fire), how: auto }]);
// ── Домен упокоения ──
export const graveCircleOfMortality = skill({ id: "grave-circle-of-mortality", name: "Круг смерти", from: { sub: sub.grave, level: 1 }, source: { book: books.xge, page: 34 } }, [
    { name: "Лечение с нуля", how: auto, on: on.beforeHeal(me, anyone, hpIs(victim, "zero"), spellIs({ heals: true })), do: [bendDamage({ most: true })] },
    passive("Дальность заговора", [tune(spareTheDying, { range: 30 })]),
    { name: "Уход за умирающим", how: bonus, do: [again(spareTheDying, { free: true })] },
]);
const graveSense = buff({ id: "grave-eyes-of-the-grave", name: "Глаза могилы", mods: [
        aura(60, other, [located(source, isType(bearer, types.undead), not(covered(bearer, source, "total")), not(isImmune(bearer, "divination")))]),
    ] });
export const graveEyesOfTheGrave = skill({ id: "grave-eyes-of-the-grave", name: "Глаза могилы", from: { sub: sub.grave, level: 1 }, source: { book: books.xge, page: 34 } }, [
    { name: "Почуять нежить", how: action, cost: [uses(atLeast(mod(wis), 1), "long")], do: [apply(graveSense, untilNextEnd(me))] },
]);
const gravePath = debuff({ id: "grave-channel-divinity-path-to-the-grave", name: "Путь к могиле", nature: "curse", parts: [
        { name: "Уязвимость к удару", how: auto, by: source, on: on.damage(friends, bearer, any(blowIs(blows.melee), blowIs(blows.ranged))), do: [bendDamage({ weak: true }), endThis] },
    ] });
export const graveChannelDivinityPathToTheGrave = skill({ id: "grave-channel-divinity-path-to-the-grave", name: "Божественный канал: Путь к могиле", from: { sub: sub.grave, level: 2 }, source: { book: books.xge, page: 34 } }, [
    { name: "Проклясть", how: action, cost: [spend(clericChannelDivinity)], at: creature(30, anyone, { sees: true }), do: [apply(gravePath, untilNextEnd(me))] },
]);
export const graveSentinelAtDeathsDoor = skill({ id: "grave-sentinel-at-deaths-door", name: "Страж на пороге смерти", from: { sub: sub.grave, level: 6 }, source: { book: books.xge, page: 34 } }, [
    { name: "Отменить крит", how: reaction, on: on.hit(anyone, anyone, critical, any(same(victim, me), both(within(30, victim), sees(me, victim)))),
        cost: [uses(atLeast(mod(wis), 1), "long")], do: [bendRoll({ becomes: "notCrit" })] },
]);
