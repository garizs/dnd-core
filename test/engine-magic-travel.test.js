// Демоны, мёртвые, врата и дальние шаги: кого пускает место, чья воля, сколько проходов за ход.
import test from "node:test";
import assert from "node:assert/strict";
import { actor } from "../dist/engine/world.js";
import { table, box } from "./engine-magic.js";
const eq = assert.deepEqual;
const at = (x, y) => ({ point: { x, y } });
const tree = (id, x, y) => actor(id, { name: "Дуб", position: { x, y }, object: true, type: "plant", species: "oak", size: "huge", hp: 100, ac: 10, flags: ["tree", "living"], tags: ["plant"] });
const rows = [
  ["Призыв низших демонов, XGE 161. 5 на к6 — восемь, одна инициатива, против всех, уходят с концентрацией", () => {
    const t = table(["summon-lesser-demons"]); t.cast("summon-lesser-demons", at(8, 2), ["Без круга", 5, 12]);
    const all = t.beings(); eq([all.length, new Set(all.map(id => t.unit(id).initiative)).size], [8, 1]); assert.ok(!["friend"].includes(t.unit(all[0]).side));
    t.hurt("a", 60); eq(t.beings(), []);
  }],
  ["Призыв низших демонов, XGE 161. С ячейкой VI круга вдвое больше", () => {
    const t = table(["summon-lesser-demons"]); t.cast("summon-lesser-demons", { slot: 6, ...at(8, 2) }, ["Без круга", 2, "Квазит", 12]); eq(t.beings().length, 4);
  }],
  ["Круг крови, XGE 161. Демонам нельзя ни войти, ни ударить внутрь, прочим можно", () => {
    const t = table(["summon-lesser-demons"], { friend: { at: [9, 9] } }); t.cast("summon-lesser-demons", at(2, 3), ["Начертить круг", 1, "Дретч", 10]);
    const [d] = t.beings(); eq(t.zones().length, 1); t.turn(d); assert.throws(() => t.act("skill:mob:bite", undefined, { targets: ["a"] }, [15, 3], d));
    t.put("a", 1, 4); t.refused({ type: "move", actor: d, to: { x: 2, y: 4 } });
  }],
  ["Призыв высшего демона, XGE 161. Врок с V круга, ХАР в конце хода, потом враг и ещё 1к6 раундов", () => {
    const t = table(["summon-greater-demon"]); t.noCast("summon-greater-demon", { ...at(8, 2), form: "creature:vrock" });
    t.cast("summon-greater-demon", { slot: 5, ...at(8, 2) }, ["Врок", 12]);
    const [d] = t.beings(); eq(t.unit(d).side, "friend"); t.turn(d); t.turn("a", [3, 5]); eq(t.unit(d).side, "friend");
    t.turn(d); t.turn("a", [20, 5]); assert.notEqual(t.unit(d).side, "friend"); t.run({ type: "dropFocus", actor: "a" }, [2]); eq(t.beings().length, 1); t.turn("a"); eq(t.beings().length, 1); t.turn("a"); eq(t.beings(), []);
  }],
  ["Пляска смерти, XGE 159. Тела на своих местах, +4 к удару и урону", () => {
    const body = (id, x, y) => actor(id, { name: id, position: { x, y }, side: "foe", type: "humanoid", dead: true, npc: true, maxHp: 10 });
    const t = table(["danse-macabre"], { more: [body("d", 4, 4), body("e", 4, 5)] }); t.cast("danse-macabre", { targets: ["d", "e"] }, ["Зомби", 12, "Зомби"]);
    const [z] = t.beings(); eq(t.beings().length, 2); eq(t.spot(z), [4, 4]); eq(t.unit(z).initiative, t.unit(t.beings()[1]).initiative);
  }],
  ["Древесный путь, PHB 223. Раз в ход, 10 футов движения", () => {
    const t = table(["tree-stride"], { more: [tree("t1", 2, 2), tree("t2", 14, 5)] }); t.cast("tree-stride"); t.act("tree-stride", "Войти", { targets: ["t1"] }, ["Перейти", "t2", { x: 13, y: 7 }, "0"]);
    assert.ok(t.spot("a")[0] > 10); eq(t.unit("a").turn.moved, 10);
  }],
  ["Телекинез, PHB 281. Воля против Силы, 30 футов, хватка до конца следующего хода", () => {
    const t = table(["telekinesis"], { friend: { at: [2, 9] } }); t.cast("telekinesis", { targets: ["b"] }, ["Существо", 5, 15, { x: 8, y: 4 }]);
    eq([t.spot("b"), t.states("b")], [[8, 4], ["restrained"]]);
  }],
  ["Раскидывание, XGE 163. Враг спасается МДР, каждый в свою клетку", () => {
    const t = table(["scatter"]); t.cast("scatter", { targets: ["b", "c"] }, ["save", 2, { x: 10, y: 4 }, { x: 5, y: 8 }]); eq([t.spot("b"), t.spot("c")], [[10, 4], [5, 8]]);
  }],
  ["Магические врата, PHB 236. Вошёл с рабочей стороны — вышел у дальних, с тыла проход обычный", () => {
    for (const [side, spot] of [["left", [12, 3]], ["right", [3, 4]]]) {
      const t = table(["arcane-gate"], { foe: { at: [9, 9] }, hero: { at: [3, 2] } });
      t.cast("arcane-gate", at(3, 4), [{ x: 12, y: 4 }, side, side]); t.walk("a", 3, 4); eq(t.spot("a"), spot);
    }
  }],
  ["Магические врата и Запрет, PHB 226, 236. Внутрь оберега врата не выводят", () => {
    const t = table(["arcane-gate", "private-sanctum"], { foe: { at: [12, 9] }, hero: { at: [3, 3] } });
    t.cast("private-sanctum", { outside: true, point: { x: 0, y: 4 }, size: 25, area: box(0, 4, 25) }, [["sanctum-teleport"]]);
    t.cast("arcane-gate", at(3, 4), [{ x: 12, y: 4 }, "left", "left"]); t.walk("a", 3, 4); eq(t.spot("a"), [3, 4]);
  }],
];
for (const [name, run] of rows) test(name, run);
const shaped = [
  ["Упругий шар, PHB 251. Внутри не ходят, шар катят действием на половину скорости, снаружи не достать", () => {
    const t = table(["resilient-sphere"], { friend: { at: [2, 9] } }); t.cast("resilient-sphere", { targets: ["b"] }, ["save", 1]);
    t.refused({ type: "attack", actor: "a", weapon: "staff", targets: ["b"] }); t.turn("b"); assert.throws(() => t.walk("b", 4, 4), /Не может двигаться/);
    t.act("resilient-sphere", "Катить шар", at(6, 4), [], "b"); eq([t.spot("b"), t.zones().length], [[6, 4], 1]);
    assert.throws(() => t.act("resilient-sphere", "Катить шар", at(9, 4), [], "b"));
  }],
  ["Распад, PHB 272. Шар исчезает без спасброска, пленник цел, концентрации держать нечего", () => {
    const t = table(["resilient-sphere", "disintegrate"], { friend: { at: [2, 9] } }); t.cast("resilient-sphere", { targets: ["b"] }, ["save", 1]);
    t.turn("a"); t.cast("disintegrate", { part: 1, ...at(3, 4) }); eq([t.zones(), t.hp("b"), t.focus("a")], [[], 100, false]);
  }],
  ["Кости земли, XGE 153. До шести столбов, провал поднимает на 30 футов, устоявший сходит рядом", () => {
    for (const [die, z, zones] of [[1, 30, 2], [20, 0, 2]]) {
      const t = table(["bones-of-the-earth"], { friend: { at: [2, 9] } });
      t.cast("bones-of-the-earth", { cells: [{ x: 3, y: 4 }, { x: 8, y: 8 }] }, ["save", die]); eq([t.unit("b").position.z ?? 0, t.zones().length], [z, zones]);
      eq(String(t.spot("b")) === "3,4", die === 1);
    }
    const top = () => { const t = table(["bones-of-the-earth"], { friend: { at: [2, 9] } }); t.cast("bones-of-the-earth", { cells: [{ x: 3, y: 4 }] }, ["save", 1]); t.turn("b"); return t; };
    // Лазанье без своей скорости вдвое дороже: за ход тридцати футов существо спускается на пятнадцать.
    const slow = top(); assert.throws(() => slow.walk("b", 5, 4), /Не может двигаться/);
    slow.act("bones-of-the-earth-top", "Спуститься", {}, [], "b"); eq([slow.unit("b").position.z, slow.unit("b").turn.moved], [15, 30]);
    slow.turn("b"); slow.act("bones-of-the-earth-top", "Спуститься", {}, [], "b"); eq([slow.unit("b").position.z, slow.states("b")], [0, []]); assert.notEqual(String(slow.spot("b")), "3,4");
    const jump = top(); jump.act("bones-of-the-earth-top", "Спрыгнуть", {}, [2, 2, 2], "b"); eq([jump.unit("b").position.z, jump.hp("b"), jump.states("b")], [0, 94, ["prone"]]);
    const t = table(["bones-of-the-earth"]); t.noCast("bones-of-the-earth", { cells: Array.from({ length: 7 }, (_, x) => ({ x: x + 5, y: 8 })) });
    t.noCast("bones-of-the-earth", { cells: [{ x: 8, y: 8 }, { x: 8, y: 8 }] });
  }],
  ["Фальшивый двойник, PHB 286. Встаёт там же, хозяин невидим до первого удара", () => {
    const t = table(["mislead"]); t.cast("mislead"); const [d] = t.beings(); eq([t.spot(d), t.states("a")], [[2, 4], ["invisible"]]);
    t.turn("a"); t.act("mislead", "Вести двойника", at(2, 11)); eq(t.spot(d), [2, 11]);
  }],
];
for (const [name, run] of shaped) test(name, run);
