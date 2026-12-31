import { target } from "./things.js";
import { always } from "./time.js";
/** Постоянное свойство: passive("КД", [num(stats.ac, 1)], wearing(armorKinds.any)). */
export const passive = (name, mods, ...needs) => ({ name, how: always, mods, ...(needs.length ? { needs } : {}) });
export const option = (id, name) => ({ kind: "option", id, name });
export const choice = (id, name, from, more = {}) => Array.isArray(from) ? { kind: "choice", id, name, from, ...more } : { kind: "choice", id, name, from: [], spells: from, ...more };
export const sphere = (size) => ({ s: "sphere", size }), cube = (size) => ({ s: "cube", size }), cone = (size) => ({ s: "cone", size });
export const line = (size, width = 5) => ({ s: "line", size, width }), cylinder = (size, height, bottomRadius) => ({ s: "cylinder", size, height, ...(bottomRadius === undefined ? {} : { bottomRadius }) }), square = (size, depth) => ({ s: "square", size, ...(depth === undefined ? {} : { depth }) });
/** В пределах стольких футов от вещи, стоящей в клетке. */ export const reachOf = (feet) => ({ s: "sphere", size: feet, reach: true });
/** Размер выбирает заклинатель: от least до обычного. */ export const upTo = (shape, least = 5) => ({ ...shape, least });
export const hemisphere = (size, thick) => ({ s: "hemisphere", size, thick });
export const wall = (size, height, thick, ring, bends) => ({ s: "wall", size, height, thick, ...(bends && { bends }), ...(ring === undefined ? {} : { ring }) });
/** count клеток не дальше size футов от соседней. */ export const cells = (count, size, height) => ({ s: "cells", count, size, ...(height === undefined ? {} : { height }) });
/** Цель — участник события или сам хозяин. */ export const at = (who) => ({ a: "role", who });
export const creature = (range, who, more = {}) => ({ a: "creature", range, who, ...more });
export const object = (range, what = "any", more = {}) => ({ a: "object", range, what, ...more });
/** Клетка на поле; free — свободная. */ export const point = (range, more = {}) => ({ a: "point", range, ...more });
/** Все, кто в области: area(sphere(20), 150, anyone). */
export const area = (shape, fromWhere, who, more = {}) => ({ a: "area", shape, from: fromWhere, who, ...more });
/** Все не дальше стольких футов от вас или от роли of. */
export const around = (feet, who, more = {}) => ({ a: "around", feet, who, ...more });
export const everyoneIn = (zone, who, ...conds) => ({ a: "inside", zone, who, ...(conds.length ? { if: conds } : {}) });
export const eitherAt = (...of) => ({ a: "either", of });
export const better = (...conds) => ({ mode: "advantage", if: conds }), worse = (...conds) => ({ mode: "disadvantage", if: conds });
export const plus = (n, ...conds) => ({ mode: "add", n, if: conds });
/** Бросок атаки: attack("melee", "spell"), attack("melee", str). */
export const attack = (mode, withWhat, more = {}) => ({ check: "attack", mode, with: withWhat, ...more });
/** Спасбросок цели: save(dex, spellDc, { half: true }). */
export const save = (ability, dcOf, more = {}) => ({ check: "save", ability, dc: dcOf, ...more });
/** Своя проверка против сложности. */
export const test = (what, dcOf, more = {}) => ({ check: "ability", of: what, dc: dcOf, ...more });
export const contest = (mine, theirs, more = {}) => ({ check: "contest", mine, theirs, ...more });
/** Просто кость: вышло, если выпало не меньше min. */ export const chance = (dice, min) => ({ check: "roll", dice, min });
/** Вышло, если выпало не больше max: «к100 не выше уровня жреца». */ export const chanceUpTo = (dice, max) => ({ check: "roll", dice, max });
export const form = (f) => ({ kind: "form", mods: [], parts: [], ...f });
export const fromBook = (f) => ({ kind: "fromBook", ...f });
export const being = (b) => ({ kind: "being", ...b });
/** 1. Урон. "blow" — тот же вид, что у удара. */
/** Теряет хиты: это не урон, сопротивление, порог и временные хиты не помогают. */ export const loseHp = (n, to) => ({ do: "damage", n, type: "loss", flat: true, ...(to ? { to } : {}) });
export const damage = (n, type, more = {}) => ({ do: "damage", n, type, ...more });
/** Без костей: хиты до нуля, смерть, уничтожение. */ export const kill = (how, to) => ({ do: "kill", how, ...(to ? { to } : {}) });
/** 2. Лечение. */
export const heal = (n, more = {}) => ({ do: "heal", n, ...more });
export const tempHp = (n, to, more = {}) => ({ do: "heal", n, temp: true, ...(to ? { to } : {}), ...more });
/** Мёртвый оживает с таким числом хитов. */ export const revive = (n, to) => ({ do: "heal", n, revives: true, ...(to ? { to } : {}) });
export const stabilize = (to) => ({ do: "heal", n: 0, stabilize: true, ...(to ? { to } : {}) });
/** 3. Повесить эффект. Без to — на цель части. */
export const apply = (what, lasts, more = {}) => ({ do: "apply", what, ...(lasts ? { lasts } : {}), ...more });
/** 4. Снять. "this" — сам этот эффект. */
export const end = (what, more = {}) => ({ do: "end", what, ...more });
export const endThis = { do: "end", what: ["this"] };
/** 5. Переместить. Без to — цель части. */
export const move = (how, feetOf, more = {}) => ({ do: "move", how, feet: feetOf, ...more });
/** 6. Место на поле. shift — передвинуть своё. */
export const place = (what, more = {}) => ({ do: "place", what, ...more });
export const shift = (what, feetOf, more = {}) => ({ do: "shift", what, feet: feetOf, ...more });
/** Убрать из места один участок. */ export const clear = (what, squareFeet, opts = {}) => ({ do: "clear", what, square: squareFeet, ...opts });
/** 7. Существо. order — приказ своему. */
export const summon = (what, more) => ({ do: "summon", what, ...more });
export const order = (...what) => ({ do: "order", what });
export const dismiss = (what) => ({ do: "dismiss", what });
/** 8. Другое тело целиком. */
export const transform = (what, lasts, to) => ({ do: "form", what, ...(lasts ? { lasts } : {}), ...(to ? { to } : {}) });
/** 9. Поправить бросок, на который откликнулась часть. */
export const bendRoll = (change) => ({ do: "roll", ...change });
/** 10. Поправить урон или лечение, на которые откликнулась часть. */
export const bendDamage = (change) => ({ do: "harm", ...change });
/** 11. Прервать или сменить цель. */
export const stop = (what, more = {}) => ({ do: "stop", what, ...more });
/** 12. Вернуть или отнять ресурс. */
export const gain = (what, n = 1, upTo, to) => ({ do: "gain", what, n, ...(upTo === undefined ? {} : { upTo }), ...(to ? { to } : {}) });
export const lose = (what, n = 1, to) => ({ do: "lose", what, n, ...(to ? { to } : {}) });
/** 13. Исполнить готовое: действие, другое умение, заклинание. who — кто исполняет, если не вы. */
export const again = (what, more = {}) => ({ do: "again", what: Array.isArray(what) ? what : [what], ...more });
/** 14. Изменить своё заклинание, пока оно накладывается. */
export const bendSpell = (change) => ({ do: "spell", ...change });
/** 15. Предмет. */
export const itemStep = (how, what, more = {}) => ({ do: "item", how, ...(what ? { what } : {}), ...more });
/** 16. Случайный исход. to — по какое число включительно эта строка. */
export const table = (die, rows) => ({ do: "table", die, rows });
/** Ветка: если верно — одно, иначе другое. */ export const when = (conds, then, otherwise) => ({ do: "when", if: conds, then, ...(otherwise ? { otherwise } : {}) });
/** Ещё один бросок внутри. then и otherwise — как do и orElse у части. */ export const attempt = (check, then, otherwise, more = {}) => ({ do: "try", check, then, ...(otherwise ? { otherwise } : {}), ...more });
/** Один раз потом, в этот момент. */ export const later = (onWhat, ...then) => ({ do: "later", on: onWhat, then });
/** То же с другими целями. */ export const each = (whom, ...then) => ({ do: "each", at: whom, then });
/** Игрок выбирает одно. */ export const pickOne = (...fromWhat) => ({ do: "pick", from: fromWhat });
/** При исходе, который выбирает мастер, варианты остаются такими же. */
/** Одно решение после всех целей, в том числе при промахах. */
export const pickAfter = (...from) => ({ do: "pick", afterAction: true, from });
export const gmPick = (...from) => ({ do: "pick", by: "gm", from });
/** Стол показывает хозяину этот факт. */ export const learn = (what) => ({ do: "learn", what });
/** Слова для ГМа там, где правило оставляет решение ему. Последнее средство, каждое место на счету. */ export const tell = (text) => ({ do: "tell", text });
/** Роль по умолчанию для шагов. */ export const defaultTo = target;
/** Записать результат броска для отыгрыша без изменения характеристик. */
export const recordRoll = (what, n, more = {}) => ({ do: "record", what, n, ...more });
export const pickBy = (by, ...from) => ({ do: "pick", by, from });
