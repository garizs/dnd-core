# Как записать умения по новой схеме

По этим записям движок стола D&D 5e (2014) будет сам исполнять умение: рисовать кнопку, проверять условия, бросать, вешать эффекты. Забыл условие, срок, цену или последствие — умение за столом врёт. Источник истины — ПОЛНЫЙ ТЕКСТ умения в рабочем файле. `РАЗБОР` под ним — уже сверенный список частей: у каждой части разбора должно найтись место в записи (отдельной частью, влиянием или шагом), но числа, дальности и сроки бери из текста. Если разбор расходится с текстом, прав текст.

## Что прочитать
1. `dnd-core/src/skills/README.md` — правила и поля части.
2. Словарь целиком, это всё, чем можно пользоваться: `dnd-core/src/skills/kit/` — `things.ts`, `numbers.ts`, `time.ts`, `needs.ts`, `effect.ts`, `acts.ts`, `part.ts`, `skill.ts`, `states.ts`. Имена оружия, доспехов и инструментов — `gear.ts`, существ — `bestiary.ts`, классов и подклассов — `classes.ts`: их искать поиском.
3. Умения, по 20–25 за раз: `node dnd-core/tools/skills/work.mjs heroes/monk 20`. Одно умение, даже готовое: `work.mjs имяУмения`. Сколько осталось: `work.mjs` без ничего. Вывод — тексты книг: читать в терминале, в файлы репозитория не сохранять.

## Куда писать
Прямо в файл умений. Заготовка с заголовком уже стоит в конце файла под «Ещё не записаны»: перенеси её выше, к своему классу, круг или подкласс к подклассу, и замени пустые `[]` частями. Заголовок не меняй. Строк `import` не пиши, их ставит проверка.

Постоянный выбор при росте уровня — третьим аргументом `{ choose: [choice(…)] }`. Блок с пометкой «ВНЕ БОЯ: card» — `card(заголовок, { how: action, cost: […] })`.

Проверка (импорты, типы, сверка с текстом и разбором): `node dnd-core/tools/skills/check.mjs heroes/monk`; без имени — всё сразу, `--said` — все `say`, `tell` и `learn`, `--ok` — погашенные замечания. Гоняй после каждой порции и исправляй. Замечание неверно (число в тексте не про механику, учтено иначе) — впиши причину в `dnd-core/tools/skills/explained.json`: `"имяУмения": "почему"`. Не гаси, не перечитав текст. Не гаси пачкой.

Ещё проверка сверяет, что движок читает каждое поле, событие, поправку и запрет из записей (`tools/skills/fields.mjs`, один — `node dnd-core/tools/skills/fields.mjs`). Нечитаемое — либо сделать в движке общей механикой, либо сказать мастеру через `tell` и убрать поле, либо закрыть строкой с причиной в `silent.json`.

## Правила записи
- Части до 12 уровня героя и VI круга. «С 13 (14, 15, 17…) уровня» — не пишем. Рост внутри: `byLevel(monk, { 1: …, 5: …, 11: … })`, порог — последний достигнутый. Рост от ячейки: `sum(d(8, 6), above(3, d(1, 6)))`. Заговоры: `cantrip(8)`.
- Эффект — `buff`, `debuff` со своим именем для людей («Опутан паутиной»), состав — влияния, `with: [conditions.restrained]`, части внутри. Если одно состояние дополнительно вызывает другое, указываем первое в `with`, второе в `also`. Когда очарование «Гипнотического узора» проходит, недееспособность тоже заканчивается. Иммунитет к недееспособности оставляет очарование в силе. Имя переменной эффекта не должно совпадать с умением: `raging`, `webbed`, `hasted`. Обычное состояние вешай прямо: `apply(conditions.prone)`. `id` эффекта — как у умения, если их несколько — с окончанием. Имена переменных уникальны на весь проект: начинай с имени умения, если слово общее (`frenzyMark`, а не `mark`).
- `export` ставь эффекту, запасу (`pool`), числу (`named`) или месту (`zone`), на которые могут сослаться другие умения. Запас класса объявляй один раз.
- Другое умение улучшает число: базовое число объяви `named(…)`, улучшение — `tune(число, { set: … })`. Улучшение эффекта или умения: `tune(raging, { adds: […] })`, `{ drop: … }`, `{ count, range, how, lasts }`.
- Прибавка к урону удара («раз в ход +1к6») — это часть с `on.damage(me, …)` и `bendDamage({ add: … })`, а не `damage`. Решение до броска — `on.attack`, после броска до исхода — `on.attackRolled`, при попадании — `on.hit`. Постоянная прибавка к числу — `num(stats.attack, 2)`.
- Повторный спасбросок — `saveEnds(save(wis, spellDc), on.turnEnd(bearer))` в `parts` эффекта. «Действием можно вырваться» — `breakFree(action, test(str, spellDc))`.
- Заклинание с концентрацией: `apply(эффект, concentration(minutes(1)))`. Второстепенное, что держится, пока держится заклинание, — `whileSpell`. Сложность — `spellDc`, атака — `attack("ranged", "spell")`.
- Место на поле — `zone`: части в нём откликаются на события (`on.entered(anyone)`, `on.turnStart(anyone)`), пострадавший — `victim`, условие «в этом месте» — `inside("this")`. Все, кто внутри, получают `mods`.
- Область: `at: area(sphere(20), 150, anyone)`, «по вашему выбору» — `spare: "chosen"`. Вокруг себя: `around(10, foe)`.
- Половина при успехе — `save(dex, spellDc, { half: true })`, без `orElse`.
- Согласная цель — `if: [willing(target)]`. «Видимая» — `sees: true`. Тип, размер, хиты цели — в `if` у цели.
- `needs` — только то, без чего нельзя нажать или сработать. Повторять в нём текст словами нельзя.
- Не повторяй стандартные правила: спасбросок концентрации, крит, «урон одного вида сопротивляется» движок знает сам. То же про обычные компоненты заклинаний, `h` уже их несёт.
- `say("…")` — только если стол правда не может знать (кто назвал пароль, понимает ли зверь слова). `tell("…")` — только если правило прямо отдаёт решение ГМу или эффект чисто сюжетный (какой голос у иллюзии). Коротко, СВОИМИ словами, не текстом книги. Если для условия или шага есть функция — `say` и `tell` запрещены.
- **Словаря не хватает.** Не выдумывай функцию и не прячь механику в `tell`. Запиши всё, что можно, а недостающее отметь строкой `// НЕТ МЕХАНИКИ: чего именно` рядом с частью. Затем добавь в словарь ОБЩУЮ функцию, которая подойдёт всем похожим умениям, и допиши место. Функций под одно умение не бывает. Мелочь, у которой есть близкая замена без потери смысла, записывай ею.
- Договорённости: `blows.weapon` — «атака оружием» вместе с безоружным ударом, `blows.armed` — именно оружие в руке, `blows.rangedWeapon` и `blows.meleeWeapon` — каким оружием, `blows.melee` и `blows.ranged` — каким ударом. Число, с которым повесили эффект, — `apply(…, { power: … })`, внутри `of("power")`. Наложивший не вы — `apply(…, { source: роль })`. Счёт «раз на одну атаку» — `uses(1, "attack")`, «раз в ход» — `oncePerTurn` (в любом ходу) или `uses(1, "ownTurn")` (в свой). Одна кость, брошенная на всех, — обычный `damage` у части с областью. Растёшь только туда, где хватает места, предмет в чужих руках нельзя просто взять — это правила движка, не пиши.
- Появилось позже образцов, пользуйся: условия `carries`, `worn(роль)`, `causedBy(роль)`, `seesCause()`, `hasReaction(роль)`, `canSpeak(роль)`, `breathes`, `bodiless`, `isImmune(роль, состояние или вид урона)`, `running(умение)`, `exists(существо или предмет)`, `withThis` (удар именно этим предметом), `crosses(место)`, `diedWithin(target, minutes(1))`, `onPlane`, `inReach`, `inRange`, `movedInReach`, `castBefore`; `from("this")`; круг `chosen` (названные вами); моменты `on.entersReach`, `on.moveStart`, `on.healing` (кости лечения выпали), `on.overlaps`; числа `byGm`, `of("stacks")`, `of("spentDie")`, `of("power")`, `of("weaponDamage")`; влияния `costly(4)` (цена фута), `pause([эффекты])`, `has(состояние)` внутри места, `ignore("dimLight")`, `immuneTo("possession" | "extremeHeat" | "extremeCold" | "disarm")`, `sightUpTo`, `jumpOnly`; у места `lets`, `seeThrough`, `spare`, `gaps`, `corners`, `hidden`; у спасброска `against: [poison]`, `noCover`; у областей `corners`, `through`; `tempHp(…, { lasts })`; `gain("shortRest")`; `end("spells", { maxLevel, check })`; `clear(место, 5)`; `itemStep("unattune")`; `summon(fromBook({ types, maxCr, by: "gm" }), { idle: "dodge", asType: types.fey })`; `bendSpell({ store: true })` и потом `again({ stored: true })`; `again(…, { withThis: true, arm: […] })`; запас с нуля — шестой аргумент `pool`; цена `endOwn("this")`; `tune` умеет менять отдельную часть умения.
- В событии с одним участником (`on.applied`, `on.turnStart`, `on.died`) он сразу и `actor`, и `victim`. Внутри `aura` тот, на кого она действует, — `bearer`. `stats.checks` включает инициативу. `on.used(…, saveOf())` с пустыми скобками — любой такой бросок.
- Природное или созданное умением оружие (коготь, клык, психический клинок) объявляй `ownWeapon(id, имя)`, а числа даёт влияние `weapon([оно], { die, type, ability, props, proficient: true })`. Бьют им `again(acts.strike, { arm: [оно] })`, узнают удар по `armHas(оно)`.
- Ещё новое: КД «10 + ЛОВ + ТЕЛ», доспех мага, чешуя — `acBase(число, условия)`, а не `setTo(stats.ac, …)`; удвоенный бонус мастерства — `expert(stats.check(…))`; `resist`, `immuneDamage`, `stats.check`, `stats.save` принимают выбор (`choice`), тип по выбору — `isTypeOf(target, выбор)`; род существа — `isKind(target, kinds.demon)`, в `fromBook` — `kinds`, `notKinds`; `isOne(target, bestiary.wolf)`; `movedBy("own" | "force" | "teleport")`; `magicDamage`; `wasSurprised(victim)`; `countOf(30, me, ally, условия)`; срок от круга ячейки — `bySlot({ 3: concentration(minutes(1)), 5: hours(8) })`; `gain(запас, n, upTo, кому)`; `itemStep("ignite")` и `itemStep("douse")` для того, что никто не несёт; `lets` у места — отдельно по видам преграды `{ move: […], magic: [] }`; `pause(["disease"])`; `hideIn("behindCreature")`; `from("used")` — то заклинание или умение, на которое откликнулась часть; врождённое заклинание — `again(заклинание, { free: true, ability: cha, level: 2, noMaterials: true, picks: [вариант] })`; карточка с несколькими кнопками — `card(h.x, { parts: [{ name, how, needs: [levelFrom(3)], cost, do: [again(заклинание, …)] }] })`; `tempHp(n, кому, { lasts })`.
- И ещё: `proficientArm`; `cornered(target)` (отступать некуда); `chanceUpTo(d(1, 100), level(cleric))`; `knows(умение, victim)`; `spellIs({ picked: выбор })`; `of("hitDice", target)`, `of("shieldAc")`; `ignore("hiddenAttacker" | "armorStealth" | "missReveals")`; `bendDamage({ reroll, only: "weapon" })`; `itemStep("stow")`; `acts.hitDie`.
- `slot` — моя ячейка, `of("slotLevel")` — круг чужого заклинания. В частях призванного `me` — оно само, `master` — призвавший, `spellDc` — призвавшего. `order()` без списка — любое действие и перемещение. `anyway`: что касается цели — каждой цели, остальное (`endThis`, `gain`, `place`) — один раз.
- Имена `strike`, `dash`, `disengage`, `dodge`, `dodging`, `help`, `hide`, `hiding`, `ready`, `grapple`, `held`, `shove`, `escapeGrapple`, `useObject` заняты общими действиями, на них можно ссылаться через `acts.…`.
- Готовые образцы: `heroes/fighter.ts`, `heroes/barbarian.ts`, `spells/level3.ts`. Сомневаешься, как записать похожее, — загляни.
- Комментарии — только там, где правило неочевидно. Тексты книг в комментарии не копировать.

## Мобы
Одно умение на всех, а числа у каждого существа свои: `mobSkill(заголовок, [{ of: [bestiary.boar], parts: […] }, …])`. Удар — `blow(имя, "melee" | "ranged", попадание, досягаемость или [обычная, предельная], [[урон, вид]], [что ещё при попадании], { поля части })`.

- Бонус попадания, урон и сложность — готовыми числами из карточки, не формулой: `save(con, 14)`, а не `spellDc`.
- Описать надо КАЖДОЕ существо из блока, `check.mjs` сверяет числа по одному. «УЖЕ ОПИСАНЫ» — кого трогать не надо. Одинаковые числа — в одну строку `of`.
- Строки отличаются только числами — сделай рядом маленькую функцию-сборщик: `runUp` у «Натиска», `reeks` у «Зловония» в `mobs/traits.ts`. Для умений героев — так же, если у трёх и больше одинаковый скелет.
- «Если попал укусом, то…» в том же действии — третьим списком в `blow`. Откликается другая особенность — часть с `from(bite)`.
- Перезарядка — `cost: [recharge(5)]`, «3 раза в день» — `uses(3, "day")`, легендарное — `legendary(2)`. Мультиатака, заклинания, облики, сопротивления и число легендарных — не здесь, они в карточке существа.
- Действует только вне боя (телепатия, маскировка, лазание по следу) — `mobText(заголовок, существа…)`. То, что в карточке уже числом (слепое зрение, «Грубая сила», «Раскалённое оружие» внутри урона), — тоже `mobText`.
- Чего игроки не должны видеть (хиты, сложности, перезарядка), в `name` частей и `tell` не пиши.
- `ПРОГРАММА` в блоке — как это сделано сейчас. Она помощь, а не образец: где она расходится с текстом, прав текст.

## Образцы
В них `h.имя` стоит вместо заголовка, в файлах заголовок написан целиком.
```ts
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
export const rage = skill(h.rage, [{ name: "Впасть в ярость", how: bonus, cost: [spend(rages)], do: [apply(raging, minutes(1), { to: me })] }]);

// Дебафф, где работает не носитель, а тот, кто повесил: by: source
export const hexbladesCurse = debuff({ id: "hexblades-curse", name: "Проклятие Ведьмовского клинка", nature: "curse", single: true, needs: [able(source)], ends: [on.died(source)], parts: [
  { name: "Урон по проклятому", how: auto, by: source, on: on.damage(source, bearer), do: [bendDamage({ add: prof })] },
  { name: "Крит 19–20", how: auto, by: source, on: on.attackRolled(source, bearer), needs: [natural(19, 20)], do: [bendRoll({ becomes: "crit" })] },
  { name: "Хиты за смерть", how: auto, by: source, on: on.died(bearer), do: [heal(atLeast(sum(level(warlock), mod(cha)), 1), { to: source })] },
] });
export const hexbladeHexbladesCurse = skill(h.hexbladeHexbladesCurse, [{ name: "Проклясть", how: bonus, cost: [uses(1, "short")], at: creature(30, other, { sees: true }), do: [apply(hexbladesCurse, minutes(1))] }]);

// Число, которое улучшает другое умение
export const starDie = named("starry-die", "Кость созвездия", d(1, 8));
export const starsTwinklingConstellations = skill(h.starsTwinklingConstellations, [
  passive("Кость 2к8", [tune(starDie, { set: d(2, 8) })]),
  passive("Полёт Дракона", [gains("fly", 20), gains("hover", 20)], active(starryForm), picked(constellation, dragon)),
  { name: "Сменить созвездие", how: free, on: on.turnStart(me), needs: [active(starryForm)], choose: [constellation] },
]);

// Заклинания
export const counterspell = spell(h.counterspell, [{ name: "Сорвать", how: reaction, on: on.cast(other), needs: [within(60, actor), sees(me, actor)], do: [
  when([spellIs({ maxLevel: 3 })], [stop("spell")], [attempt(test("casting", sum(10, of("count"))), [stop("spell")])]) ] }]);
const lethargy = debuff({ id: "haste-end", name: "Вялость", mods: [speedSet(0), ban(["action", "move"])] });
const hasted = buff({ id: "haste", name: "Ускорение", mods: [speedTimes(2), num(stats.ac, 2), adv(stats.save(dex))], parts: [
  { name: "Лишнее действие", how: free, cost: [uses(1, "ownTurn")], do: [again([acts.strike, acts.dash, acts.disengage, acts.hide, acts.useObject])] },
  { name: "Вялость", how: auto, on: on.ended(bearer), do: [apply(lethargy, untilNextEnd(bearer), { to: bearer })] } ] });
export const haste = spell(h.haste, [{ name: "Ускорить", how: action, at: creature(30, friends, { if: [willing(target)], sees: true }), do: [apply(hasted, concentration(minutes(1)))] }]);
const webbed = debuff({ id: "web-held", name: "Опутан паутиной", with: [conditions.restrained], parts: [breakFree(action, test(str, spellDc))] });
const webZone = zone({ id: "web", name: "Паутина", shape: cube(20), mods: [difficult(), obscured("light")], parts: [
  { name: "Запутаться", how: auto, on: [on.turnStart(anyone), on.entered(anyone)], at: at(victim), check: save(dex, spellDc), do: [apply(webbed, asLong(inside("this", bearer)))] },
] });   // огонь по паутине и «не закреплена» — ещё части, здесь опущены
const dominated = debuff({ id: "dominate-person", name: "Подчинён", with: [conditions.charmed], mods: [control("player", { of: source })], parts: [saveEnds(save(wis, spellDc), on.hurt(bearer))] });
```
