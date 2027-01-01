// Уход с поля и перенос: ушедшего не достать, а вернувшийся стоит там же или рядом.
import test from "node:test";
import assert from "node:assert/strict";
import { table, wall } from "./engine-magic.js";
const eq = assert.deepEqual;
const at = (x, y) => ({ point: { x, y } });
const attack = { type: "attack", actor: "a", targets: ["b"], weapon: "sword" };
const rows = [
  ["Изгнание, PHB 229. Недееспособен и вне поля: ни удара, ни области, ни занятой клетки", () => {
    const t = table(["banishment", "fireball"], { foe: { hp: 200 } });
    t.cast("banishment", { targets: ["b"] }, [2]); eq(t.states("b"), ["incapacitated"]);
    t.turn("a"); t.refused(attack); t.noCast("banishment", { targets: ["b"] });
    t.walk("a", 3, 4); eq(t.spot("a"), [3, 4]);
    t.turn("a"); t.put("a", 2, 4); t.hurt("a", 1, undefined, [1]); t.turn("a"); t.hit("a", "b", [2]);
  }],
  ["Изгнание, PHB 229. Клетка занята — встаёт на ближайшую свободную", () => {
    const t = table(["banishment"], { foe: { hp: 200 } });
    t.cast("banishment", { targets: ["b"] }, [2]); t.put("c", 3, 4); t.hurt("a", 60);
    eq(t.spot("c"), [3, 4]); eq(Math.max(Math.abs(t.spot("b")[0] - 3), Math.abs(t.spot("b")[1] - 4)), 1);
  }],
  ["Изгнание, PHB 229. Полная минута: исчадие осталось дома, гоблин вернулся", () => {
    for (const [kind, plane] of [["imp", "away"], ["goblin", undefined]]) {
      const t = table(["banishment"], { foe: { hp: 200, kind } });
      t.cast("banishment", { targets: ["b"] }, kind === "imp" ? [2, 3] : [2]);
      for (let i = 0; i < 10; i++) t.turn("a"); eq([t.unit("b").plane, t.focus()], [plane, false]);
    }
  }],
  ["Изгнание, PHB 229. Круг выше — ещё одна цель", () => {
    const t = table(["banishment"], { foe: { hp: 200 } }); t.cast("banishment", { slot: 5, targets: ["b", "c"] }, [2, 2]);
    eq([t.states("b"), t.states("c")], [["incapacitated"], ["incapacitated"]]);
  }],
  ["Мерцание, PHB 238. 11 и больше: до своего хода на Эфирном плане, потом до 10 футов", () => {
    const t = table(["blink"], { foe: { hp: 200 } }); t.cast("blink");
    t.turn("b", [10]); t.act("skill:mob:scimitar", undefined, { targets: ["a"] }, [2], "b");
    t.turn("a"); t.turn("b", [11]); assert.throws(() => t.act("skill:mob:scimitar", undefined, { targets: ["a"] }, [2], "b"));
    t.turn("a", [{ x: 2, y: 2 }]); eq(t.spot("a"), [2, 2]);
  }],
  ["Мерцание, PHB 238. Ослеп на Эфирном плане и места не видит: возвращается на ближайшее свободное, а не ждёт ответа, которого нет", () => {
    const t = table(["blink"], { foe: { hp: 200 } }); t.cast("blink"); t.turn("b", [11]);
    t.manual("a", { op: "apply", ref: "effect:blinded" });
    t.turn("a"); eq(t.spot("a"), [2, 4]);
  }],
  ["Туманный шаг, PHB 277. 30 футов в видимое свободное место, без хода и ударов вслед", () => {
    const t = table(["misty-step"]);
    t.noCast("misty-step", at(9, 4)); t.noCast("misty-step", at(3, 4));
    t.cast("misty-step", at(8, 4)); eq([t.spot("a"), t.left().bonus, t.left().action, t.unit("a").turn.moved], [[8, 4], 0, 1, 0]);
  }],
  ["Далёкий шаг, XGE 161. Повтор бонусным действием без ячейки", () => {
    const t = table(["far-step"]); t.cast("far-step", at(13, 4)); t.turn("a");
    t.act("far-step", "Шагнуть", at(4, 4)); eq([t.spot("a"), t.left().bonus, t.unit("a").slots[5]], [[4, 4], 0, 3]);
  }],
];
for (const [name, run] of rows) test(name, run);
