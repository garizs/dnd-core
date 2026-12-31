// Заклинания — заговоры.
import { acid, action, actor, adv, any, anyone, apply, armorKinds, around, at, attack, attempt, auto, ban, bearer, bendRoll, better, blowIs, blowMod, blows, bludgeoning, bonus, books, buff, byLevel, cantrip, castBefore, castMod, cells, choice, cold, con, concentration, coveredObject, creature, cube, d, damage, dead, debuff, dex, difficult, dis, each, eitherAt, endThis, everyoneIn, fire, foe, force, free, ground, hears, heldBy, holder, holding, hours, hpIs, ignore, inside, int, isSide, isType, item, itemStep, levelFrom, light, lightTimes, lightning, long, me, minutes, move, movedBy, necrotic, not, num, object, of, on, oneAttack, option, origin, other, physical, pickOne, picked, piercing, place, point, poison, psychic, radiant, resist, same, save, schools, sees, shift, sizeUpTo, sizes, source, speed, speedFrom, spell, spellCard, spellDc, sphere, stabilize, stats, str, sum, table, target, tell, thunder, times, types, untilNextEnd, untilNextStart, uses, victim, weapon, weapons, wears, when, whileSpell, willing, wis, withThis, within, worn, zone } from "../kit/index.js";
// ── Вне боя: только карточка в листе ──
export const friendsSpell = spellCard({ id: "friends", name: "Дружба", level: 0, school: schools.enchantment, cast: action, components: ["s", "m"], concentration: true, source: { book: books.phb, page: 224 } });
export const druidcraft = spellCard({ id: "druidcraft", name: "Искусство друидов", level: 0, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 230 } });
export const minorIllusion = spellCard({ id: "minor-illusion", name: "Малая иллюзия", level: 0, school: schools.illusion, cast: action, components: ["s", "m"], source: { book: books.phb, page: 237 } });
export const message = spellCard({ id: "message", name: "Сообщение", level: 0, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 278 } });
export const prestidigitation = spellCard({ id: "prestidigitation", name: "Фокусы", level: 0, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 287 } });
export const thaumaturgy = spellCard({ id: "thaumaturgy", name: "Чудотворство", level: 0, school: schools.transmutation, cast: action, components: ["v"], source: { book: books.phb, page: 288 } });
// ── Оружие и предметы ──
export const mending = spell({ id: "mending", name: "Починка", level: 0, school: schools.transmutation, cast: long(minutes(1)), components: ["v", "s", "m"], source: { book: books.phb, page: 259 } }, [{
        name: "Починить", how: long(minutes(1)), at: eitherAt(object("touch"), creature("touch", anyone, { if: [isType(target, types.construct)] })),
        // Восстановление хитов, если оно предусмотрено, находится в частях конкретного конструкта.
        do: [itemStep("repair", "any", { limit: 1 })],
    }]);
// XGE 148. Камешки без цены. Зачарование расходуется после атаки даже при промахе.
export const pebble = item("pebble", "Камешек");
const chargedStone = buff({ id: "magic-stone", name: "Волшебный камень", single: "group", parts: [
        { name: "Метнуть", how: free, by: holder, cost: [oneAttack], at: creature(60, other), check: attack("ranged", "spell", { castingBy: source }),
            do: [damage(sum(d(1, 6), of("power")), bludgeoning)], anyway: [endThis] },
        { name: "Из пращи", how: free, by: holder, cost: [oneAttack], needs: [holding(weapons.sling)], at: creature("weapon", other), check: attack("ranged", "spell", { castingBy: source }),
            do: [damage(sum(d(1, 6), of("power")), bludgeoning)], anyway: [endThis] },
    ] });
export const magicStone = spell({ id: "magic-stone", name: "Волшебный камень", level: 0, school: schools.transmutation, cast: bonus, components: ["v", "s"], source: { book: books.xge, page: 148 } }, [{ name: "Зачаровать", how: bonus,
        at: object("touch", pebble, { count: 3, material: "stone", equipment: true }), do: [apply(chargedStone, minutes(1), { power: castMod })] }]);
const bladeHit = { how: action, needs: [holding(blows.meleeWeapon)], at: creature(5, other), check: attack("melee", "weapon", { withComponent: true }) };
const bladeDamage = damage(sum(of("weaponDie"), blowMod), "blow");
const bladeExtra = byLevel({ 1: 0, 5: d(1, 8), 11: d(2, 8) });
const boomingMark = debuff({ id: "booming-blade", name: "Громовой клинок", parts: [
        { name: "Гром", how: auto, on: on.moved(bearer, movedBy("own")), at: at(bearer), do: [damage(cantrip(8), thunder), endThis] },
    ] });
export const boomingBlade = spell({ id: "booming-blade", name: "Громовой клинок", level: 0, school: schools.evocation, cast: action, components: ["v", "m"], material: { gold: 0.1, what: blows.meleeWeapon }, source: { book: books.scag, page: 142 } }, [{ name: "Удар", ...bladeHit, do: [
            bladeDamage, when([levelFrom(5)], [damage(bladeExtra, thunder)]), apply(boomingMark, untilNextStart(me))
        ] }]);
export const greenFlameBlade = spell({ id: "green-flame-blade", name: "Клинок зелёного пламени", level: 0, school: schools.evocation, cast: action, components: ["v", "m"], material: { gold: 0.1, what: blows.meleeWeapon }, source: { book: books.scag, page: 143 } }, [{ name: "Удар", ...bladeHit, do: [
            bladeDamage, when([levelFrom(5)], [damage(bladeExtra, fire)]),
            each(creature(5, anyone, { of: target, min: 0, if: [sees(me, target), not(same(target, origin))] }), damage(sum(castMod, bladeExtra), fire, { flat: true })),
        ] }]);
export const natureClub = buff({ id: "shillelagh", name: "Дубинка", single: true, needs: [heldBy(source)],
    mods: [weapon([weapons.club, weapons.quarterstaff], { die: d(1, 8), magical: true, ability: "casting", optionalAbility: true }, withThis, blowIs(blows.melee))] });
export const shillelagh = spell({ id: "shillelagh", name: "Дубинка", level: 0, school: schools.transmutation, cast: bonus, components: ["v", "s", "m"], source: { book: books.phb, page: 224 } }, [{ name: "Зачаровать", how: bonus,
        at: eitherAt(object("touch", weapons.club, { if: [heldBy(me)] }), object("touch", weapons.quarterstaff, { if: [heldBy(me)] })), do: [apply(natureClub, minutes(1))] }]);
const wardedBlade = buff({ id: "blade-ward", name: "Защита от оружия", mods: [resist(physical, blowIs(blows.weapon))] });
export const bladeWard = spell({ id: "blade-ward", name: "Защита от оружия", level: 0, school: schools.abjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 227 } }, [{ name: "Защититься", how: action, do: [apply(wardedBlade, untilNextEnd(me))] }]);
// ── Поправки к броскам ──
const nextStrike = debuff({ id: "true-strike-ready", name: "Меткий удар", mods: [adv(stats.incoming, same(actor, source))], ends: [on.attackRolled(source, bearer)] });
const strikeAim = debuff({ id: "true-strike", name: "Прицелен", parts: [
        { name: "Первая атака", how: auto, by: source, on: on.turnStart(source), do: [apply(nextStrike, whileSpell, { to: bearer })] },
    ] });
export const trueStrike = spell({ id: "true-strike", name: "Меткий удар", level: 0, school: schools.divination, cast: action, components: ["s"], concentration: true, source: { book: books.phb, page: 239 } }, [{ name: "Прицелиться", how: action, at: eitherAt(creature(30, other), object(30)), do: [apply(strikeAim, concentration(untilNextEnd(me)))] }]);
const splinteredMind = debuff({ id: "mind-sliver", name: "Расщепление разума", mods: [num(stats.saves, times(d(1, 4), -1))], ends: [on.saveRolled(bearer)] });
export const mindSliver = spell({ id: "mind-sliver", name: "Расщепление разума", level: 0, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.tce, page: 115 } }, [{ name: "Расщепить разум", how: action, at: creature(60, anyone, { sees: true }), check: save(int, spellDc),
        do: [damage(cantrip(6), psychic), apply(splinteredMind, untilNextEnd(me))] }]);
const addD4 = (...events) => ({ name: "Добавить к4", how: free, on: events, cost: [uses(1, "never", "effect")], do: [bendRoll({ add: d(1, 4) }), endThis] });
const guidedCheck = buff({ id: "guidance", name: "Указание", parts: [addD4(on.check(bearer), on.checkRolled(bearer))] });
const aidedSave = buff({ id: "resistance", name: "Сопротивление", parts: [addD4(on.save(bearer), on.saveRolled(bearer))] });
export const guidance = spell({ id: "guidance", name: "Указание", level: 0, school: schools.divination, cast: action, components: ["v", "s"], concentration: true, source: { book: books.phb, page: 285 } }, [{ name: "Указать", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(guidedCheck, concentration(minutes(1)))] }]);
export const resistance = spell({ id: "resistance", name: "Сопротивление", level: 0, school: schools.abjuration, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 279 } }, [{ name: "Помочь", how: action, at: creature("touch", anyone, { if: [willing(target)] }), do: [apply(aidedSave, concentration(minutes(1)))] }]);
// ── Свет и места на поле ──
const snuffOut = { name: "Погасить", how: action, by: source, do: [endThis] };
const glowingObject = buff({ id: "light", name: "Свет", single: true, mods: [light(20, 20, not(coveredObject(bearer)))], parts: [snuffOut] });
const lightObject = apply(glowingObject, hours(1));
export const lightSpell = spell({ id: "light", name: "Свет", level: 0, school: schools.evocation, cast: action, components: ["v", "m"], source: { book: books.phb, page: 274 } }, [{ name: "Осветить", how: action, at: object("touch", "any", { maxSize: 10, equipment: true }), do: [
            when([worn(target), isSide(holder, foe)], [attempt(save(dex, spellDc), [lightObject], undefined, { at: at(holder) })], [lightObject])
        ] }]);
const flingFire = { at: creature(30, anyone), check: attack("ranged", "spell"), do: [damage(cantrip(8), fire)], anyway: [endThis] };
const flameInHand = buff({ id: "produce-flame", name: "Пламя в руке", single: true, mods: [light(10, 10)], parts: [
        { name: "Метнуть сразу", how: free, on: on.applied(bearer), ...flingFire },
        { name: "Метнуть пламя", how: action, needs: [not(castBefore({ same: true }))], ...flingFire }, snuffOut,
    ] });
export const produceFlame = spell({ id: "produce-flame", name: "Сотворение пламени", level: 0, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 280 } }, [{ name: "Зажечь", how: action, do: [apply(flameInHand, minutes(10))] }]);
export const mageHandControl = { name: "Управлять рукой", how: action, by: source,
    do: [shift("this", 30), pickOne({ option: option("hand-move", "Переместить"), do: [] }, { option: option("hand-object", "Предмет"), do: [tell("Рука берёт, открывает или кладёт вещь до 10 фунтов. Волшебные вещи не включает")] })] };
export const spectralHand = zone({ id: "mage-hand", name: "Волшебная рука", shape: sphere(0), single: true, maxRange: 30, parts: [
        mageHandControl, { name: "Убрать руку", how: action, by: source, do: [endThis] },
    ] });
export const mageHand = spell({ id: "mage-hand", name: "Волшебная рука", level: 0, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 215 } }, [{ name: "Вызвать руку", how: action, at: point(30), do: [place(spectralHand, { lasts: minutes(1) })] }]);
export const floatingLights = zone({ id: "dancing-lights", name: "Пляшущие огоньки", shape: cells(4, 20), mods: [light(0, 10)],
    maxRange: 120, parts: [{ name: "Передвинуть", how: bonus, by: source, do: [shift("this", 60)] }] });
export const dancingLights = spell({ id: "dancing-lights", name: "Пляшущие огоньки", level: 0, school: schools.evocation, cast: action, components: ["v", "s", "m"], concentration: true, source: { book: books.phb, page: 257 } }, [{ name: "Зажечь", how: action, at: point(120), do: [place(floatingLights, { lasts: concentration(minutes(1)) })] }]);
const bonfireSave = save(dex, spellDc), bonfireDamage = damage(cantrip(8), fire);
const burningSquare = zone({ id: "create-bonfire", name: "Костёр", shape: cube(5), parts: [
        { name: "В огне", how: auto, on: [on.entered(anyone), on.turnEnd(anyone)], needs: [inside("this")], at: at(victim), check: bonfireSave, do: [bonfireDamage] },
    ] });
export const createBonfire = spell({ id: "create-bonfire", name: "Сотворение костра", level: 0, school: schools.conjuration, cast: action, components: ["v", "s"], concentration: true, source: { book: books.xge, page: 166 } }, [{ name: "Разжечь", how: action, at: point(60, { sees: true, if: [ground("ground", target)] }),
        do: [place(burningSquare, { lasts: concentration(minutes(1)) }), itemStep("ignite"), each(everyoneIn(burningSquare, anyone), attempt(bonfireSave, [bonfireDamage]))] }]);
const mundaneFire = object(60, "any", { maxSize: 5, mundane: true, burning: true });
const brighterFlame = option("control-flames-bright", "Ярче"), dimmerFlame = option("control-flames-dim", "Тусклее");
const flameChange = choice("control-flames-change", "Пламя", [brighterFlame, dimmerFlame, option("control-flames-shape", "Цвет или образ")]);
const controlledFlame = buff({ id: "control-flames", name: "Власть над огнём", single: 3,
    mods: [lightTimes(2, picked(flameChange, brighterFlame)), lightTimes(0.5, picked(flameChange, dimmerFlame))],
    parts: [{ name: "Отменить", how: action, by: source, do: [endThis] }] });
export const controlFlames = spell({ id: "control-flames", name: "Власть над огнём", level: 0, school: schools.transmutation, cast: action, components: ["s"], source: { book: books.xge, page: 147 } }, [
    { name: "Изменить пламя", how: action, at: mundaneFire, choose: [flameChange], do: [apply(controlledFlame, hours(1))] },
    { name: "Погасить", how: action, at: mundaneFire, do: [itemStep("douse")] },
    { name: "Распространить", how: action, at: mundaneFire, do: [each(point(5, { of: target }), itemStep("ignite"))] },
]);
// ── Урон ──
const chillGrip = debuff({ id: "chill-touch", name: "Леденящее прикосновение", mods: [ban(["heal"])] });
const chilledUndead = debuff({ id: "chill-touch-undead", name: "Помеха нежити", mods: [dis(stats.attack, same(victim, source))] });
export const chillTouch = spell({ id: "chill-touch", name: "Леденящее прикосновение", level: 0, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 234 } }, [{ name: "Коснуться", how: action, at: creature(120, anyone), check: attack("ranged", "spell"),
        do: [damage(cantrip(8), necrotic), apply(chillGrip, untilNextStart(me)), when([isType(target, types.undead)], [apply(chilledUndead, untilNextEnd(me))])] }]);
export const acidSplash = spell({ id: "acid-splash", name: "Брызги кислоты", level: 0, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 213 } }, [{ name: "Брызнуть", how: action, at: creature(60, anyone, { count: 2, apart: 5 }), check: save(dex, spellDc), do: [damage(cantrip(6), acid)] }]);
export const swordBurst = spell({ id: "sword-burst", name: "Вспышка мечей", level: 0, school: schools.conjuration, cast: action, components: ["v"], source: { book: books.scag, page: 143 } }, [{ name: "Вспышка", how: action, at: around(5, other), check: save(dex, spellDc), do: [damage(cantrip(6), force)] }]);
const mockedTarget = debuff({ id: "vicious-mockery", name: "Оскорблён", mods: [dis(stats.attack)], ends: [on.attackRolled(bearer, anyone)] });
export const viciousMockery = spell({ id: "vicious-mockery", name: "Злая насмешка", level: 0, school: schools.enchantment, cast: action, components: ["v"], source: { book: books.phb, page: 228 } }, [{ name: "Высмеять", how: action, at: creature(60, anyone, { sees: true, if: [hears(target, me)] }), check: save(wis, spellDc),
        do: [damage(cantrip(4), psychic), apply(mockedTarget, untilNextEnd(target))] }]);
export const lightningLure = spell({ id: "lightning-lure", name: "Лассо молнии", level: 0, school: schools.evocation, cast: action, components: ["v"], source: { book: books.scag, page: 143 } }, [{ name: "Притянуть", how: action, at: creature(15, anyone, { sees: true }), check: save(str, spellDc),
        do: [move("pull", 10), when([within(5, target)], [damage(cantrip(8), lightning)])] }]);
const frozenStride = debuff({ id: "ray-of-frost", name: "Скован холодом", mods: [speed(-10, "all")] });
export const rayOfFrost = spell({ id: "ray-of-frost", name: "Луч холода", level: 0, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 236 } }, [{ name: "Луч", how: action, at: creature(60, anyone), check: attack("ranged", "spell"),
        do: [damage(cantrip(8), cold), apply(frozenStride, untilNextStart(me))] }]);
export const eldritchBlast = spell({ id: "eldritch-blast", name: "Мистический заряд", level: 0, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 239 } }, [{ name: "Заряд", how: action, at: creature(120, anyone, { count: byLevel({ 1: 1, 5: 2, 11: 3 }), repeat: true }),
        check: attack("ranged", "spell"), do: [damage(d(1, 10), force)] }]);
export const infestation = spell({ id: "infestation", name: "Нашествие", level: 0, school: schools.conjuration, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 156 } }, [{ name: "Наслать рой", how: action, at: creature(30, anyone, { sees: true }), check: save(con, spellDc),
        do: [damage(cantrip(6), poison), when([speedFrom(target, 5)], [table(d(1, 4), [
                    { to: 1, name: "На север", do: [move("slide", 5, { direction: "north", quiet: true })] },
                    { to: 2, name: "На юг", do: [move("slide", 5, { direction: "south", quiet: true })] },
                    { to: 3, name: "На восток", do: [move("slide", 5, { direction: "east", quiet: true })] },
                    { to: 4, name: "На запад", do: [move("slide", 5, { direction: "west", quiet: true })] },
                ])])] }]);
const frostbitten = debuff({ id: "frostbite", name: "Обморожение",
    mods: [dis(stats.attack, blowIs(blows.weapon))], ends: [on.attackRolled(bearer, anyone, blowIs(blows.weapon))] });
export const frostbite = spell({ id: "frostbite", name: "Обморожение", level: 0, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.xge, page: 157 } }, [{ name: "Обморозить", how: action, at: creature(60, anyone), check: save(con, spellDc), do: [damage(cantrip(6), cold), apply(frostbitten, untilNextEnd(target))] }]);
export const fireBolt = spell({ id: "fire-bolt", name: "Огненный снаряд", level: 0, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 248 } }, [{ name: "Бросить", how: action, at: eitherAt(creature(120, anyone), object(120)), check: attack("ranged", "spell"), do: [damage(cantrip(10), fire), itemStep("ignite")] }]);
export const primalSavagery = spell({ id: "primal-savagery", name: "Первобытная дикость", level: 0, school: schools.transmutation, cast: action, components: ["s"], source: { book: books.xge, page: 158 } }, [{ name: "Атаковать", how: action, at: creature(5, anyone), check: attack("melee", "spell"), do: [damage(cantrip(10), acid)] }]);
export const tollTheDead = spell({ id: "toll-the-dead", name: "Погребальный звон", level: 0, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.xge, page: 159 } }, [{ name: "Звон", how: action, at: creature(60, anyone, { sees: true }), check: save(wis, spellDc),
        do: [when([hpIs(target, "hurt")], [damage(cantrip(12), necrotic)], [damage(cantrip(8), necrotic)])] }]);
export const thunderclap = spell({ id: "thunderclap", name: "Раскат грома", level: 0, school: schools.evocation, cast: action, components: ["s"], source: { book: books.xge, page: 163 } }, [{ name: "Грохот", how: action, at: around(5, other), audible: 100, check: save(con, spellDc), do: [damage(cantrip(6), thunder)] }]);
export const sacredFlame = spell({ id: "sacred-flame", name: "Священное пламя", level: 0, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 275 } }, [{ name: "Сжечь", how: action, at: creature(60, anyone, { sees: true }), check: save(dex, spellDc, { noCover: true }), do: [damage(cantrip(8), radiant)] }]);
export const wordOfRadiance = spell({ id: "word-of-radiance", name: "Слово сияния", level: 0, school: schools.evocation, cast: action, components: ["v", "s", "m"], source: { book: books.xge, page: 164 } }, [{ name: "Сияние", how: action, at: around(5, anyone, { sees: true, spare: "chosen" }), check: save(con, spellDc), do: [damage(cantrip(6), radiant)] }]);
export const thornWhip = spell({ id: "thorn-whip", name: "Терновый кнут", level: 0, school: schools.transmutation, cast: action, components: ["v", "s", "m"], source: { book: books.phb, page: 283 } }, [{ name: "Хлестнуть", how: action, at: creature(30, anyone), check: attack("melee", "spell"),
        do: [damage(cantrip(6), piercing), when([sizeUpTo(target, sizes.large)], [move("pull", 10)])] }]);
export const spareTheDying = spell({ id: "spare-the-dying", name: "Уход за умирающим", level: 0, school: schools.necromancy, cast: action, components: ["v", "s"], source: { book: books.phb, page: 286 } }, [{ name: "Стабилизировать", how: action,
        at: creature("touch", anyone, { if: [hpIs(target, "zero"), not(dead(target)), not(isType(target, types.undead, types.construct))] }), do: [stabilize()] }]);
const shockedTarget = debuff({ id: "shocking-grasp", name: "Электрошок", mods: [ban(["reaction"])] });
export const shockingGrasp = spell({ id: "shocking-grasp", name: "Электрошок", level: 0, school: schools.evocation, cast: action, components: ["v", "s"], source: { book: books.phb, page: 289 } }, [{ name: "Коснуться", how: action, at: creature("touch", anyone), check: attack("melee", "spell", { edges: [better(wears(target, armorKinds.metal))] }),
        do: [damage(cantrip(8), lightning), apply(shockedTarget, untilNextStart(target))] }]);
export const poisonSpray = spell({ id: "poison-spray", name: "Ядовитые брызги", level: 0, school: schools.conjuration, cast: action, components: ["v", "s"], source: { book: books.phb, page: 289 } }, [{ name: "Брызнуть", how: action, at: creature(10, anyone, { sees: true }), check: save(con, spellDc), do: [damage(cantrip(12), poison)] }]);
// ── Земля, вода и воздух ──
const undoShaping = { name: "Отменить", how: action, by: source, do: [endThis] };
const roughSoil = option("mold-earth-rough", "Затруднить"), smoothSoil = option("mold-earth-smooth", "Выровнять");
const soilShape = choice("mold-earth", "Грунт", [roughSoil, smoothSoil, option("mold-earth-pattern", "Узор")]);
const moldedSoil = zone({ id: "mold-earth", name: "Лепка земли", shape: cube(5), single: 2, parts: [undoShaping],
    mods: [difficult(picked(soilShape, roughSoil)), ignore("difficult", picked(soilShape, smoothSoil))] });
export const moldEarth = spell({ id: "mold-earth", name: "Лепка земли", level: 0, school: schools.transmutation, cast: action, components: ["s"], source: { book: books.xge, page: 154 } }, [
    { name: "Изменить грунт", how: action, at: point(30, { if: [any(ground("earth", target), ground("stone", target))] }), choose: [soilShape],
        do: [place(moldedSoil, { lasts: hours(1) })] },
    { name: "Выкопать", how: action, at: object(30, "any", { material: "earth", maxSize: 5 }), do: [move("slide", 5)] },
]);
const changedWater = zone({ id: "shape-water-form", name: "Форма воды", shape: cube(5), single: 2, parts: [undoShaping] });
const shapedWater = zone({ id: "shape-water", name: "Формование воды", shape: cube(5), single: 2, parts: [undoShaping], ground: "ice" });
export const shapeWater = spell({ id: "shape-water", name: "Формование воды", level: 0, school: schools.transmutation, cast: action, components: ["s"], source: { book: books.xge, page: 168 } }, [
    { name: "Заморозить", how: action, at: point(30, { free: true, if: [ground("water", target)] }), do: [place(shapedWater, { lasts: hours(1) })] },
    { name: "Форма или цвет", how: action, at: point(30, { if: [ground("water", target)] }), do: [place(changedWater, { lasts: hours(1) })] },
    { name: "Сдвинуть", how: action, at: object(30, "any", { material: "water", maxSize: 5 }), do: [move("slide", 5)] },
]);
export const gust = spell({ id: "gust", name: "Шквал", level: 0, school: schools.transmutation, cast: action, components: ["v", "s"], source: { book: books.xge, page: 169 } }, [
    { name: "Оттолкнуть", how: action, at: creature(30, other, { sees: true, if: [sizeUpTo(target, sizes.medium)] }), check: save(str, spellDc), do: [move("push", 5)] },
    { name: "Сдвинуть предмет", how: action, at: object(30, "any", { sees: true, maxWeight: 5, if: [not(worn(target))] }), do: [move("push", 10)] },
]);
