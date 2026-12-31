// Действия, которые есть у всех.
import { able, action, actor, acts, adv, again, ally, anyone, apply, armHas, at, atMost, attack, attempt, auto, bearer, bendRoll, blowIs, blowMod, blows, bonus, books, breakFree, buff, card, carries, conditions, contest, creature, damage, dashes, debuff, dex, dis, endThis, foe, free, holding, hpIs, ignore, interaction, item, me, object, move, not, of, on, oneAttack, option, other, outOfSight, pickOne, props, reaction, sees, sizeVs, skill, skills, source, speedZero, stabilize, stats, sum, target, test, hiddenFrom, untilNextStart, untilTurnEnd, when, within, useUp, spellIs } from "../kit/index.js";
const everyone = { everyone: true }, page = (n) => ({ book: books.phb, page: n });
/** Обычный удар: кость оружия и модификатор, которым бьют. Число ударов в действии Атака меняет влияние attacks. */
export const strike = skill({ id: "strike", name: "Удар оружием", from: everyone, act: acts.attack, source: page(193) }, [
    { name: "Удар", how: action, at: creature("weapon", other), check: attack("melee", "weapon"), do: [damage(sum(of("weaponDie"), blowMod), "blow")] },
    { name: "Выстрел", how: action, at: creature("weapon", other), check: attack("ranged", "weapon"), do: [damage(sum(of("weaponDie"), blowMod), "blow")] },
]);
export const offhandStrike = skill({ id: "offhand", name: "Удар второй рукой", from: everyone, act: acts.offhand, source: page(195) }, [
    { name: "Второй рукой", how: bonus, on: on.used(me, acts.attack, blowIs(blows.melee, blows.weapon), armHas(props.light)), needs: [holding(props.light)], at: creature("weapon", other), check: attack("melee", "weapon"), do: [damage(sum(of("weaponDie"), atMost(blowMod, 0)), "blow")] },
]);
const dashing = buff({ id: "dash", name: "Рывок", mods: [dashes] });
export const dash = skill({ id: "dash", name: "Рывок", from: everyone, act: acts.dash, source: page(193) }, [{ name: "Рывок", how: action, do: [apply(dashing, untilTurnEnd(me), { to: me })] }]);
const disengaging = buff({ id: "disengage", name: "Отход", mods: [ignore("opportunity")] });
export const disengage = skill({ id: "disengage", name: "Отход", from: everyone, act: acts.disengage, source: page(192) }, [{ name: "Отход", how: action, do: [apply(disengaging, untilTurnEnd(me), { to: me })] }]);
export const dodging = buff({ id: "dodge", name: "Уклонение", needs: [able(bearer), not(speedZero(bearer))], mods: [dis(stats.incoming, sees(bearer, actor)), adv(stats.save(dex))] });
export const dodge = skill({ id: "dodge", name: "Уклонение", from: everyone, act: acts.dodge, source: page(193) }, [{ name: "Уклоняться", how: action, do: [apply(dodging, untilNextStart(me), { to: me })] }]);
export const touchCreature = skill({ id: "touch", name: "Коснуться", from: everyone, source: page(190) }, [
    { name: "Коснуться существа", how: free, cost: [interaction], at: creature("touch", other) },
    { name: "Коснуться предмета", how: free, cost: [interaction], at: object("touch") },
]);
/** PHB 151. В комплекте десять применений, проверка Медицины с ним не нужна. */
export const healersKit = item("healers-kit", "Комплект целителя");
export const kitUse = useUp(healersKit, 1, 10);
export const firstAid = skill({ id: "first-aid", name: "Первая помощь", from: everyone, source: page(197) }, [
    { name: "Первая помощь", how: action, at: creature("touch", other, { if: [hpIs(target, "dying")] }), check: test(skills.medicine, 10), do: [stabilize()] },
    { name: "Комплектом целителя", how: action, needs: [carries(healersKit)], cost: [kitUse], at: creature("touch", other, { if: [hpIs(target, "dying")] }), do: [stabilize()] },
]);
const helped = buff({ id: "help-check", name: "Помощь в проверке", parts: [{ name: "Помогли", how: auto, on: on.check(bearer), do: [bendRoll({ mode: "advantage" }), endThis] }] });
const distracted = debuff({ id: "help-attack", name: "Отвлечён", parts: [{ name: "Отвлекли", how: auto, by: source, on: on.attack(ally, bearer), do: [bendRoll({ mode: "advantage" }), endThis] }] });
/** Отвлечь врага: помощь союзнику в атаке. */
export const helpAttack = { name: "Отвлечь врага", how: action, at: creature(5, foe), do: [apply(distracted, untilNextStart(me))] };
export const help = skill({ id: "help", name: "Помощь", from: everyone, act: acts.help, source: page(193) }, [
    { name: "Помочь касанием", how: action, at: creature("touch", ally),
        do: [when([hpIs(target, "dying")], [attempt(test(skills.medicine, 10), [{ do: "heal", n: 0, stabilize: true, name: firstAid.name }])], [apply(helped, untilNextStart(me))])] },
    { name: "Помочь с проверкой", how: action, at: creature("any", ally), do: [apply(helped, untilNextStart(me))] },
    helpAttack,
]);
/** Спрятан: сила броска запоминается, ею меряются с пассивной Внимательностью и поиском. */
export const hiding = buff({ id: "hidden", name: "Спрятался", mods: [hiddenFrom(of("power"))], ends: [on.attack(bearer, anyone), on.casted(bearer, spellIs({ aloud: true })), on.moved(bearer, not(outOfSight(bearer)))] });
export const hide = skill({ id: "hide", name: "Засада", from: everyone, act: acts.hide, source: page(193) }, [{ name: "Спрятаться", how: action, needs: [outOfSight(me)], check: test(skills.stealth, of("leastWatchful")), do: [apply(hiding, undefined, { to: me, power: of("checkTotal") })] }]);
const readied = buff({ id: "ready", name: "Подготовлено действие", parts: [{ name: "Сейчас", how: reaction, ready: "release" }] });
export const ready = skill({ id: "ready", name: "Подготовка", from: everyone, act: acts.ready, source: page(193) }, [{ name: "Подготовить", how: action, ready: "prepare", do: [apply(readied, untilNextStart(me), { to: me })] }]);
export const searchAct = card({ id: "search", name: "Поиск", from: everyone, act: acts.search, source: page(193) }, { how: action });
export const useObject = skill({ act: acts.useObject, id: "use-object", name: "Использование предмета", from: everyone, source: page(193) }, [{ name: "Предмет", how: action, do: [again(acts.useObject)] }]);
/** Вырваться из захвата: действие, Атлетика или Акробатика против Атлетики держащего. */
export const escapeGrapple = breakFree(action, contest([skills.athletics, skills.acrobatics], skills.athletics));
export const held = debuff({ id: "grapple", name: "Схвачен", with: [conditions.grappled], needs: [within(5, bearer, source)], parts: [escapeGrapple] });
// Домашнее правило вместо PHB 195: свободную руку не требуем. Проверка размера остаётся.
export const grapple = skill({ id: "grapple", name: "Захват", from: everyone, act: acts.grapple, source: page(195) }, [
    { name: "Схватить", how: free, on: on.used(me, acts.attack), cost: [oneAttack], at: creature("weapon", other, { if: [sizeVs(target, 1)] }), check: contest(skills.athletics, [skills.athletics, skills.acrobatics]), do: [apply(held)] },
]);
const down = option("shove-down", "Сбить с ног"), away5 = option("shove-away", "Оттолкнуть на 5 футов");
export const shove = skill({ id: "shove", name: "Толчок", from: everyone, act: acts.shove, source: page(195) }, [
    { name: "Толкнуть", how: free, on: on.used(me, acts.attack), cost: [oneAttack], at: creature("weapon", other, { if: [sizeVs(target, 1)] }), check: contest(skills.athletics, [skills.athletics, skills.acrobatics]), do: [
            pickOne({ option: down, do: [apply(conditions.prone)] }, { option: away5, do: [move("push", 5)] })
        ] },
]);
export const opportunityAttack = skill({ id: "opportunity-attack", name: "Удар вслед", from: everyone, act: acts.opportunity, source: page(195) }, [
    { name: "Удар вслед", how: reaction, on: on.leavesReach(foe, me), needs: [sees(me, actor)], do: [again(acts.meleeStrike, { at: at(actor) })] },
]);
