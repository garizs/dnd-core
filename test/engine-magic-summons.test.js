// Призванные: тело от круга ячейки, приказ, свой ход сразу за хозяином, конец вместе с концентрацией.
import test from "node:test";
import assert from "node:assert/strict";
import { table, mob } from "./engine-magic.js";
import { actor } from "../dist/engine/world.js";
const eq = assert.deepEqual;
const at = (x, y) => ({ point: { x, y } });
const big = (more = {}) => ({ foe: { hp: 200, ac: 10, ...more } });
const lost = (t, id = "b", from = 200) => from - t.hp(id);
/** Дух у врага (3,4) на клетке (4,4) после приказа и начала своего хода. */
function spirit(id, aim = {}, setup = big(), list = [], start = []) {
  const t = table([id], setup);
  t.cast(id, { ...at(4, 4), ...aim }, list);
  const [s] = t.beings(), own = t.w.state.active.find(a => a.kind === "being").ref;
  t.command = () => t.act(own, "Приказ");
  t.command(); t.turn(s, start);
  return { t, s, own, strike: (part, list, to = "b") => t.act(own, part, { targets: [to] }, list, s) };
}
const mood = (id, v) => ({ picks: { ["choice:" + id]: ["option:" + v] } });

// Рядом с врагом стрелять мешает он сам, зверю земли помогает стая, остальные бьют одной костью.
const fails = { Могильный: [2, 2], Растерзание: [2, 2] };
// Тело, TCE 108–114: КД и хиты растут с ячейкой, атак — половина круга вниз.
const bodies = [
  ["summon-beast", 4, { part: 1 }, 15, 40, 2, "Растерзание"], ["summon-beast", 2, { part: 1 }, 13, 30, 1, "Растерзание"], ["summon-undead", 5, {}, 16, 40, 2, "Могильный", ["Скелетный"]],
  ["summon-shadowspawn", 4, mood("summon-shadowspawn", "shadow-fury"), 15, 50, 2, "Леденящее"], ["summon-fey", 4, mood("summon-fey", "fey-fuming"), 16, 40, 2, "Короткий"],
  ["summon-construct", 5, mood("construct-spirit", "construct-metal"), 18, 55, 2, "Размашистый"], ["summon-aberration", 6, mood("aberrant-spirit", "aberrant-slaad"), 17, 60, 3, "Когти"],
  ["summon-celestial", 5, mood("celestial-role", "celestial-defender"), 18, 40, 2, "Сияющая"], ["summon-fiend", 6, { part: 0 }, 18, 50, 3, "Укус"],
];
for (const [id, slot, aim, ac, hp, attacks, blow, list] of bodies) test(`${id}, круг ${slot}: КД ${ac}, хиты ${hp}, ударов ${attacks}`, () => {
  const { t, s, own } = spirit(id, { slot, ...aim }, big({ ac: 25 }), list);
  t.act(own, blow, { targets: ["b"] }, fails[blow] ?? [2], s);
  eq([t.ac(s), t.hp(s), t.unit(s).turn.attacks], [ac, hp, attacks - 1]);
});

const rows = [
  ["Дух зверя, TCE 109. Бьёт бонусом заклинаний, 1к8 + 4 + круг", () => {
    const { t, strike } = spirit("summon-beast", { slot: 4, part: 0 });
    strike("Растерзание", [10, 5]); strike("Растерзание", [2]); eq(lost(t), 13);
  }],
  ["Дух без приказа уклоняется и не бьёт, с приказом наоборот", () => {
    const t = table(["summon-beast"], big());
    t.cast("summon-beast", { part: 1, ...at(4, 4) }); const [s] = t.beings();
    t.turn(s); eq(t.unit(s).turn.dodging, true); eq(t.offers("being:summon-beast-land", "Растерзание", s), false);
  }],
  ["Хозяин без сознания: приказа нет, концентрации нет, духа нет", () => {
    const { t } = spirit("summon-undead", {}, big(), ["Скелетный"]);
    t.hurt("a", 60); eq([t.beings(), t.focus()], [[], false]);
  }],
  ["Дух упал: концентрация хозяина кончается вместе с ним", () => {
    const { t, s } = spirit("summon-beast", { part: 1 }); t.hurt(s, 60); eq([t.beings(), t.focus()], [[], false]);
  }],
  ["Призрачный дух, TCE 112. Касание 1к8 + 3 + круг и страх до конца следующего хода цели", () => {
    const { t, strike } = spirit("summon-undead", {}, big(), ["Призрачный"]);
    strike("Смертельное прикосновение", [15, 4, 2]); eq([lost(t), t.states("b")], [10, ["frightened"]]);
    t.turn("a"); eq(t.states("b"), []);
  }],
  ["Гнилой дух, TCE 112. Аура травит в начале хода всех, кроме хозяина, когти парализуют отравленного", () => {
    const { t, s, strike } = spirit("summon-undead", {}, big(), ["Гнилой"]);
    t.turn("b", [2]); eq([t.states("b"), t.states("a")], [["poisoned"], []]);
    t.turn("a"); t.command(); t.turn(s); strike("Гниющие когти", [15, 4, 3]);
    eq([lost(t), t.states("b").includes("paralyzed")], [10, true]);
  }],
  ["Ярость духа тени, TCE 113. Крик раз в день занимает действие, по испуганному преимущество", () => {
    const { t, s, own } = spirit("summon-shadowspawn", mood("summon-shadowspawn", "shadow-fury"), { ...big(), friend: { at: [2, 14] } });
    t.act(own, "Ужасающий крик", {}, [20, 2], s); eq([t.states("b"), t.left(s).action], [["frightened"], 0]);
    t.turn("a", [2]); t.command(); t.turn(s); t.noAct(own, "Ужасающий крик", {}, s);
    t.act(own, "Леденящее растерзание", { targets: ["b"] }, [1, 15, 6], s); eq(lost(t), 12);
  }],
  ["Фейский шаг, TCE 114. Сердитый: преимущество только первой атаке после шага", () => {
    const { t, s, own, strike } = spirit("summon-fey", { slot: 4, ...mood("summon-fey", "fey-fuming") });
    t.act(own, "Фейский шаг", at(4, 5), [], s); eq([t.spot(s), t.left(s).bonus, t.left("a").bonus], [[4, 5], 0, 1]);
    strike("Короткий меч", [1, 12, 2, 3]); eq(lost(t), 12); strike("Короткий меч", [1]);
  }],
  ["Фейский шаг, TCE 114. Довольный: чары духа и хозяина до первого урона", () => {
    const { t, s, own } = spirit("summon-fey", mood("summon-fey", "fey-mirthful"));
    t.act(own, "Фейский шаг", at(4, 5), ["b", 2], s); eq(t.states("b"), ["charmed"]);
    t.turn("b"); assert.throws(() => t.hit("b", "a", [15, 3])); t.hurt("b", 1); eq(t.states("b"), []);
  }],
  ["Фейский шаг, TCE 114. Лукавый: тьма в кубе 5 футов до конца следующего хода", () => {
    const { t, s, own } = spirit("summon-fey", mood("summon-fey", "fey-tricksy"));
    t.act(own, "Фейский шаг", at(4, 6), [{ x: 5, y: 6 }], s); eq(t.zones(), ["Тьма феи"]);
    t.turn(s); eq(t.zones().length, 1); t.turn("b"); eq(t.zones(), []);
  }],
  ["Металлический конструкт, TCE 110. Ударивший вблизи получает 1к10 огнём", () => {
    const { t, s } = spirit("summon-construct", mood("construct-spirit", "construct-metal"));
    t.turn("b"); t.act("skill:mob:scimitar", undefined, { targets: [s] }, [19, 6, 3], "b"); eq(lost(t), 6);
  }],
  ["Каменный конструкт, TCE 110. Ступор в начале хода: скорость вдвое и без реакций", () => {
    const { t } = spirit("summon-construct", mood("construct-spirit", "construct-stone"));
    t.turn("b", [2]); eq([t.speed("b"), t.left("b").reaction], [15, 1]); t.turn("c", [20]); eq(t.left("b").reaction, 1);
  }],
  ["Дух аберрации, TCE 108. Слаад затягивает раны и не даёт лечиться до своего хода", () => {
    const { t, s, strike } = spirit("summon-aberration", mood("aberrant-spirit", "aberrant-slaad"));
    strike("Когти", [15, 4]); eq(lost(t), 11);
    t.run({ type: "manual", actor: "b", change: { op: "heal", n: 10 } }); eq(lost(t), 11);
    t.hurt(s, 10); t.turn(s); eq(t.hp(s), 35);
    t.run({ type: "manual", actor: "b", change: { op: "heal", n: 10 } }); eq(lost(t), 1);
  }],
  ["Дух аберрации, TCE 108. Шёпот порождения: в начале хода всем рядом 2к6", () => {
    const { t } = spirit("summon-aberration", mood("aberrant-spirit", "aberrant-star"), big(), [], [2, 3, 4]); eq(lost(t), 7);
  }],
  ["Дух небожителя, TCE 111. Касание раз в день 2к8 + круг вместо атак", () => {
    const { t, s, own } = spirit("summon-celestial", { slot: 6, ...mood("celestial-role", "celestial-avenger") }, { ...big(), friend: { at: [3, 5] } });
    t.manual("c", { op: "health", current: 5, max: 60, temp: 0 });
    t.act(own, "Целебное касание", { targets: ["c"] }, [3, 4], s); eq([t.hp("c"), t.left(s).action], [18, 0]);
    t.turn("a"); t.command(); t.turn(s); t.noAct(own, "Целебное касание", { targets: ["c"] }, s);
    t.act(own, "Сияющий лук", { targets: ["b"] }, [15, 15, 2, 3], s); eq(lost(t), 13);
  }],
  ["Защитник, TCE 111. Булава: 1к10 временных хитов одному, крит их не удваивает", () => {
    const { t, s, strike } = spirit("summon-celestial", mood("celestial-role", "celestial-defender"));
    strike("Сияющая булава", [20, 4, 6, "c", 7]); eq([lost(t), t.unit("c").temp], [18, 7]);
    strike("Сияющая булава", [1]);
    t.turn("a"); t.command(); t.turn(s); strike("Сияющая булава", [10, 2, "Дух", 3]); eq(t.unit(s).temp, 3);
  }],
  ["Юголот, TCE 109. Переносится и после промаха, и после попадания", () => {
    const { t, s, strike } = spirit("summon-fiend", { part: 2 });
    strike("Когти", [1, "Остаться"]); strike("Когти", [10, 5, "Перенестись", { x: 6, y: 6 }]);
    eq([lost(t), t.spot(s), t.left(s).reaction], [14, [6, 6], 1]);
  }],
  ["Демон, TCE 109. Гибель и уход взрываются один раз, 2к10 + круг", () => {
    const { t, s } = spirit("summon-fiend", { part: 0 }, { ...big(), hero: { at: [2, 14] }, friend: { at: [2, 16] } });
    t.hurt(s, 60, undefined, [2, 4, 5]); eq([lost(t), t.beings()], [15, []]);
    const kept = spirit("summon-fiend", { part: 0 }, { ...big(), hero: { at: [2, 14] }, friend: { at: [2, 16] } }).t;
    kept.hurt("a", 60, undefined, [20, 4, 5]); eq([lost(kept), kept.beings()], [7, []]);
  }],
  ["Призыв животных, PHB 264. Вид один раз, инициатива одна на стаю, на нуле исчезает, с концентрацией уходят все", () => {
    const t = table(["conjure-animals"]); t.cast("conjure-animals", at(8, 2), ["Восемь", "Волк", 12]);
    const all = t.beings(); eq([all.length, new Set(all.map(id => t.spot(id).join())).size, t.spot(all[0])], [8, 8, [8, 2]]);
    eq([...new Set(all.map(id => t.unit(id).initiative))].length, 1);
    t.hurt(all[0], 11); eq(t.beings().length, 7);
    t.hurt("a", 60); eq(t.beings(), []);
  }],
  ["Призыв животных, PHB 264. Пятый круг: вдвое больше", () => {
    const t = table(["conjure-animals"]); t.cast("conjure-animals", { slot: 5, ...at(8, 2) }, ["Один", "Бурый медведь", 12]); eq(t.beings().length, 2);
  }],
  ["Восставший труп, PHB 217. На круг выше ещё двое, на месте своих тел, и после смерти тело остаётся", () => {
    const body = (id, x, y) => actor(id, { name: id, position: { x, y }, side: "foe", type: "humanoid", dead: true, npc: true, maxHp: 10 });
    const t = table(["animate-dead"], { more: [body("d", 3, 5), body("e", 3, 6), body("f", 2, 5)] });
    t.cast("animate-dead", { outside: true, slot: 4, targets: ["d", "e", "f"] }, Array(3).fill("option:animate-dead-corpse"));
    eq(t.beings().map(id => t.spot(id)), [[3, 5], [3, 6], [2, 5]]);
    t.hurt(t.beings()[0], 22, undefined, [1]); eq(t.beings().length, 3);
  }],
  ["Оживление вещей, PHB 249. Средняя вещь КД 13 и 40 хитов стоит за две, на нуле снова вещь", () => {
    const chair = i => actor("o" + i, { name: "Стул", position: { x: 3 + i, y: 8 }, object: true, type: "object", size: "medium", hp: 10, ac: 10 });
    const t = table(["animate-objects"], { more: [1, 2, 3, 4, 5, 6].map(chair) }), targets = [1, 2, 3, 4, 5].map(i => "o" + i);
    t.noCast("animate-objects", { targets: [...targets, "o6"] });
    t.cast("animate-objects", { targets }, [1]);
    const [s] = t.beings(); eq([t.beings().length, t.ac(s), t.hp(s)], [5, 13, 40]);
    t.put(s, 9, 9); t.hurt(s, 40); eq([t.beings().length, t.unit("o1").plane, t.spot("o1")], [4, undefined, [9, 9]]);
  }],
];
for (const [name, run] of rows) test(name, run);
