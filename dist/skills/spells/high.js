// Заклинания VII–IX круга, которые накладывают существа. Герою до 12 уровня они недоступны.
import { action, any, anyone, apply, around, attack, attempt, auto, bearer, bestiary, beyond, books, both, buff, bySlot, carriesAt, cha, con, conditions, creature, d, damage, dead, debuff, each, force, forever, freezeOthers, gain, gmPick, holder, hours, hpUpTo, immuneDamage, immuneTo, isObject, isType, kill, later, long, madeDuring, me, mine, minutes, move, necrotic, not, object, of, on, option, origin, other, psychic, same, samePlane, save, saveEnds, say, schools, spell, spellCard, spellDc, sum, summon, table, target, times, turns, types, untilActionEnd, victim, when, willing, worn } from "../kit/index.js";
import { dominateTarget } from "./level4.js";
// ── Вне боя: только карточка в листе ──
export const controlWeather = spellCard({ id: "control-weather", name: "Власть над погодой", level: 8, school: schools.transmutation, cast: long(minutes(10)), components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 215 } });
export const resurrection = spellCard({ id: "resurrection", name: "Воскрешение", level: 7, school: schools.necromancy, cast: long(hours(1)), components: ["v", "s", "m"], material: { gold: 1000, used: true }, source: { book: books.phb, page: 217 } });
// ── VII ──
const planarParty = creature("any", other, { count: 8, if: [willing(target), say("Все взялись за руки в кругу")] });
export const planeShift = spell({ id: "plane-shift", name: "Уход в иной мир", level: 7, school: schools.conjuration, cast: action, components: ["v", "s", "m"], material: { gold: 250 }, source: { book: books.phb, page: 286 } }, [
    { name: "Другой план", how: action, do: [move("plane", "any", { companions: planarParty })] },
    { name: "Круг телепортации", how: action, needs: [say("Известны знаки круга на другом плане")],
        do: [move("plane", "any", { companions: planarParty, nearest: true, free: true })] },
    { name: "Изгнать", how: action, at: creature("touch", other), check: attack("melee", "spell"),
        do: [attempt(save(cha, spellDc), [move("plane", "any", { direction: "random" })])] },
]);
export const fingerOfDeath = spell({ id: "finger-of-death", name: "Перст смерти", level: 7, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 255 } }, [{ name: "Перст смерти", how: action, at: creature(60, anyone, { sees: true }), check: save(con, spellDc, { half: true }),
        do: [damage(sum(d(7, 8), 30), necrotic)], anyway: [when([isType(target, types.humanoid), dead(target)], [later(on.turnStart(me), summon(bestiary.zombie, { turn: "own", fromTarget: true, under: "me", verbal: true, lasts: forever, idle: "nothing" }))])] }]);
// Одна таблица на всех. При неудаче урон получают те же участники, состав группы не выбирается заново.
const travelling = buff({ id: "teleport-party", name: "Участник телепортации" });
const passengers = creature(10, other, { count: 8, sees: true, if: [willing(target)] });
const ticket = apply(travelling, untilActionEnd);
const route = (group) => {
    const companions = group ? around(10, other, { if: [mine(travelling)] }) : undefined;
    const onTarget = move("teleport", "any", { ...(companions ? { companions } : {}), where: [samePlane(target)] });
    const mishap = damage(d(3, 10), force);
    const travelRoll = (fail, similar, miss) => table(d(1, 100), [
        { to: fail, name: "Неудача", repeat: true, do: companions ? [mishap, each(companions, mishap)] : [mishap] },
        { to: similar, name: "Похожая область", do: [move("teleport", "any", { ...(companions ? { companions } : {}), where: [samePlane(target)], similar: true, nearest: true })] },
        ...(miss ? [{ to: miss, name: "Промах", do: [move("teleport", "any", { ...(companions ? { companions } : {}), where: [samePlane(target)],
                        direction: "random", directionDie: d(1, 8), missPercent: times(d(1, 10), d(1, 10)) })] }, { to: 100, name: "В цель", do: [onTarget] }] : []),
    ]);
    return gmPick({ option: option("teleport-circle", "Постоянный круг"), do: [onTarget] }, { option: option("teleport-token", "Предмет за последние 6 месяцев"), do: [onTarget] }, { option: option("teleport-familiar", "Хорошо знакомое место"), do: [travelRoll(5, 13, 24)] }, { option: option("teleport-glimpse", "Увиденное мельком"), do: [travelRoll(33, 43, 53)] }, { option: option("teleport-once", "Увиденное однажды"), do: [travelRoll(43, 53, 73)] }, { option: option("teleport-described", "По описанию"), do: [travelRoll(43, 53, 73)] }, { option: option("teleport-false", "Ложное место"), do: [travelRoll(50, 100)] });
};
export const teleport = spell({ id: "teleport", name: "Телепортация", level: 7, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.phb, page: 282 } }, [
    { name: "Перенести группу", how: action, do: [each(passengers, ticket), route(true)] },
    { name: "Перенести предмет", how: action, at: object(10, "any", { maxSize: 10, sees: true, if: [any(not(worn(target)), willing(holder))] }), do: [route(false)] },
]);
// ── VIII ──
export const dominateMonster = spell({ id: "dominate-monster", name: "Подчинение чудовища", level: 8, school: schools.enchantment, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 259 } }, [dominateTarget(undefined, bySlot({ 8: hours(1), 9: hours(8) }))]);
const wordStunned = debuff({ id: "power-word-stun", name: "Ошеломление", with: [conditions.stunned],
    parts: [saveEnds(save(con, spellDc, { against: [conditions.stunned] }), on.turnEnd(bearer))] });
export const powerWordStun = spell({ id: "power-word-stun", name: "Слово Силы: оглушение", level: 8, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.phb, page: 277 } }, [{ name: "Ошеломить", how: action, at: creature(60, anyone, { sees: true }), do: [when([hpUpTo(target, 150)], [apply(wordStunned, forever)])] }]);
const shieldedMind = buff({ id: "mind-blank", name: "Разум скрыт", mods: [immuneDamage([psychic]), immuneTo([conditions.charmed]),
        immuneTo("readMind"), immuneTo("emotions"), immuneTo("divination"), immuneTo("mindMagic")] });
export const mindBlank = spell({ id: "mind-blank", name: "Сокрытие разума", level: 8, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 278 } }, [{ name: "Скрыть разум", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(shieldedMind, hours(24))] }]);
// ── IX ──
export const powerWordKill = spell({ id: "power-word-kill", name: "Слово Силы: смерть", level: 9, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.phb, page: 277 } }, [{ name: "Убить", how: action, at: creature(60, anyone, { sees: true }), do: [when([hpUpTo(target, 100)], [kill("dead")])] }]);
const affectsOthers = any(both(not(isObject(victim)), not(same(victim, bearer))), both(isObject(victim), worn(victim), not(carriesAt(victim, bearer))));
const stoppedTime = buff({ id: "time-stop", name: "Остановка времени", mods: [freezeOthers],
    ends: [on.affected(bearer, anyone, madeDuring("this"), affectsOthers), on.moved(bearer, beyond(1000, bearer, origin))], parts: [
        { name: "Дополнительные ходы", how: auto, on: on.applied(bearer), do: [gain("turn", of("power"))] },
    ] });
export const timeStop = spell({ id: "time-stop", name: "Остановка времени", level: 9, school: schools.transmutation, cast: action, components: ["v"], source: { book: books.phb, page: 250 } }, [{ name: "Остановить время", how: action, do: [apply(stoppedTime, turns(of("power"), me), { power: sum(d(1, 4), 1) })] }]);
