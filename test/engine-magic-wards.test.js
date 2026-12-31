// Обереги и границы: кто проходит, что летит, откуда нельзя перенестись. Знак, который ждёт.
import test from "node:test";
import assert from "node:assert/strict";
import { table, ball, box, bow } from "./engine-magic.js";
const eq = assert.deepEqual;
const n = (count, face) => Array(count).fill(face);
const calm = { outside: true };
const at = (x, y) => ({ point: { x, y } });
const disc = (x, y, size) => ({ ...calm, point: { x, y }, area: ball(x, y, size, "cylinder") });
const undead = more => ({ foe: { kind: "skeleton", ...more } });
const blocked = (t, id, x, y) => t.refused({ type: "move", actor: id, to: { x, y } });
// Поляна 8 на 8 вокруг, от клетки касания наружу.
const meadow = Array.from({ length: 64 }, (_, i) => ({ x: 3 + (i >> 3), y: i % 8 })).sort((a, b) => Math.max(a.x - 3, Math.abs(a.y - 4)) - Math.max(b.x - 3, Math.abs(b.y - 4)));
const rows = [
  ["Леомундова хижина, PHB 235. Свои ходят, чужой не войдёт и не выстрелит, хозяин вышел — конец", () => {
    const t = table(["tiny-hut", "fire-bolt"], { foe: { at: [8, 4] }, hero: { items: [bow] } }); t.cast("tiny-hut", calm);
    t.noCast("fire-bolt", { targets: ["b"] }); t.hit("a", "b", [17, 16, 6]); assert.ok(t.hp("b") < 100);
    t.turn("b"); blocked(t, "b", 4, 4); assert.throws(() => t.act("skill:mob:shortbow", undefined, { targets: ["c"] }, [15, 3], "b"));
    t.turn("c"); t.walk("c", 5, 6); t.turn("a"); t.walk("a", 6, 4); eq(t.zones(), []);
  }],
  ["Леомундова хижина, PHB 235. Большой внутри не помещается", () => table(["tiny-hut"], { foe: { kind: "ogre", at: [3, 4] } }).noCast("tiny-hut", calm)],
  ["Магический круг, PHB 236. Нежить не войдёт и бьёт внутрь с помехой, гоблин войдёт", () => {
    const t = table(["magic-circle"], undead({ at: [7, 4] })); t.cast("magic-circle", { ...disc(3, 5, 10), slot: 4 }, [["undead"], "Не впускать"]);
    t.turn("b"); blocked(t, "b", 4, 4); t.act("skill:mob:shortbow", undefined, { targets: ["a"] }, [19, 2], "b"); eq(t.hp("a"), 60);
    const g = table(["magic-circle"], { foe: { at: [7, 4] } }); g.cast("magic-circle", disc(3, 5, 10), [["undead"], "Не впускать"]); g.turn("b"); g.walk("b", 4, 4);
    const f = table(["magic-circle"], undead({ at: [7, 4] })); f.cast("magic-circle", disc(3, 5, 10), [["fiend"], "Не впускать"]); f.turn("b"); f.walk("b", 4, 4);
  }],
  ["Магический круг наоборот, PHB 236. Запертая нежить ходит внутри и не выходит", () => {
    const t = table(["magic-circle"], undead({ at: [4, 4] })); t.cast("magic-circle", disc(4, 4, 10), [["undead"], "Не выпускать"]);
    t.turn("b"); blocked(t, "b", 8, 4); t.walk("b", 4, 3);
  }],
  ["Запрет, PHB 226. 5к10 нежити в начале хода и при входе, внутрь не перенестись, кто снаружи цел", () => {
    const t = table(["forbiddance", "misty-step"], undead({ at: [9, 4], hp: 200 }));
    t.cast("forbiddance", { ...calm, ...at(3, 4), cells: meadow }, [["undead"], "radiant"]);
    t.turn("b", n(5, 6)); eq(t.hp("b"), 170); t.walk("b", 8, 4); eq(t.hp("b"), 170);
    t.turn("a"); t.noCast("misty-step", at(6, 4));
  }],
  ["Кабинет Морденкайнена, PHB 232. Край непрозрачен, через границу не перенестись, снимается действием", () => {
    const t = table(["private-sanctum", "misty-step"], { foe: { at: [12, 4] } });
    t.cast("private-sanctum", { ...calm, point: { x: 0, y: 4 }, size: 40, area: box(0, 4, 40) }, [["sanctum-sight", "sanctum-teleport"]]);
    t.refused({ type: "attack", actor: "a", targets: ["b"], weapon: "sword" }); t.noCast("misty-step", at(8, 2)); t.act("private-sanctum", "Развеять"); t.turn("a"); t.cast("misty-step", at(8, 2));
  }],
  ["Кабинет Морденкайнена, PHB 232. Выбраны одни датчики: телепортация свободна", () => {
    const t = table(["private-sanctum", "misty-step"], { foe: { at: [12, 4] } });
    t.cast("private-sanctum", { ...calm, point: { x: 0, y: 4 }, size: 25, area: box(0, 4, 25) }, [["sanctum-sensors"]]); t.cast("misty-step", at(7, 4)); eq(t.spot("a"), [7, 4]);
  }],
  ["Кабинет Морденкайнена и Мерцание, PHB 232, 238. На Эфирный план отсюда не уйти", () => {
    const t = table(["private-sanctum", "blink"], { foe: { at: [12, 4] } });
    t.cast("private-sanctum", { ...calm, point: { x: 0, y: 4 }, size: 40, area: box(0, 4, 40) }, [["sanctum-plane"]]); t.cast("blink"); t.turn("b", [18]);
    assert.ok(!t.w.state.active.some(a => a.bearer === "a" && /ethereal|away/.test(a.ref)));
  }],
  ["Охранные руны, PHB 252. Враг наступил — 5к8, круг выше +1к8, один раз, свои не задевают", () => {
    const t = table(["glyph-of-warding"], { foe: { at: [9, 4] } });
    t.cast("glyph-of-warding", { ...calm, slot: 4, ...at(3, 4) }, ["Взрывные", "Противник", "fire"]);
    t.walk("a", 3, 3); t.put("a", 14, 9); t.put("c", 14, 0); t.turn("b"); t.walk("b", 4, 4, [1, ...n(6, 5)]); eq([t.hp("b"), t.zones()], [70, []]);
  }],
];
for (const [name, run] of rows) test(name, run);
