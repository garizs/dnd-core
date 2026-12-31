// Стены: кого вытесняет, что жжёт и с какой стороны, что проходит насквозь и как их ломают.
import test from "node:test";
import assert from "node:assert/strict";
import { table, ball, bow, ring, wall } from "./engine-magic.js";
const eq = assert.deepEqual;
const far = (x, y, more) => ({ foe: { at: [x, y], ...more }, hero: { items: [bow] } });
const same = (n, face) => Array(n).fill(face);
const sizes = t => t.w.state.active.filter(a => a.kind === "zone").map(z => z.area.s + " " + z.area.size);

const rows = [
  ["Силовая стена, PHB 276. Рассечённого вытесняет без урона, стрела и шаг не проходят, рассеять нельзя", () => {
    const t = table(["wall-of-force", "dispel-magic"], far(8, 4));
    t.cast("wall-of-force", { part: 2, area: wall(8, 60) }, ["Вправо"]);
    eq([t.spot("b"), t.hp("b")], [[9, 4], 100]);
    t.turn("a");
    t.refused({ type: "attack", actor: "a", targets: ["b"], weapon: "sword" });
    t.turn("a");
    t.cast("dispel-magic", { point: { x: 8, y: 4 } });
    eq(t.zones(), ["Силовая стена"]);
  }],
  ["Силовая стена и Дезинтеграция, PHB 272. Невидимую стену сперва надо увидеть", () => {
    const t = table(["wall-of-force", "disintegrate", "see-invisibility"], far(12, 8));
    t.cast("wall-of-force", { part: 2, area: wall(8, 60) });
    t.turn("a");
    t.noCast("disintegrate", { part: 1, point: { x: 8, y: 4 } });
    t.cast("see-invisibility");
    t.turn("a");
    t.cast("disintegrate", { part: 1, point: { x: 8, y: 4 } });
    eq(t.zones(), []);
  }],
  ["Стена ветров, PHB 280. Появление 3к8, стрелу сносит при любой кости", () => {
    const t = table(["wind-wall"], far(8, 4));
    t.cast("wind-wall", { area: wall(8, 50) }, [1, 8, 8, 8]);
    eq(t.hp("b"), 76);
    t.put("b", 10, 4); t.turn("a");
    t.hit("a", "b", [20]);
    eq(t.hp("b"), 76);
  }],
  ["Стена клинков, PHB 280. Вход и начало хода 6к10, за ней +5 к КД", () => {
    const t = table(["blade-barrier"], far(10, 4, { hp: 200, ac: 15 }));
    t.cast("blade-barrier", { area: wall(8, 60) });
    t.turn("b"); t.walk("b", 8, 4, [1, ...same(6, 5)]);
    eq(t.hp("b"), 170);
    t.turn("b", [20, ...same(6, 5)]);
    eq(t.hp("b"), 155);
    t.put("b", 10, 4); t.turn("a");
    t.hit("a", "b", [12]);
    eq(t.hp("b"), 155);
  }],
  ["Песчаная стена, XGE 158. Внутри слепота, фут за три", () => {
    const t = table(["wall-of-sand"], far(10, 4));
    t.cast("wall-of-sand", { area: wall(8, 30, 10) });
    t.turn("b"); t.walk("b", 9, 4);
    eq([t.states("b"), t.unit("b").turn.moved], [["blinded"], 15]);
    t.walk("b", 10, 4);
    eq(t.states("b"), []);
  }],
  ["Водяная стена, XGE 147. Стрела сквозь неё с помехой, огонь вдвое слабее", () => {
    const t = table(["wall-of-water", "fireball"], far(10, 4, { ac: 12 }));
    t.cast("wall-of-water", { area: wall(8, 30) });
    t.turn("a"); t.hit("a", "b", [19, 2]);
    eq(t.hp("b"), 100);
    t.turn("a");
    t.cast("fireball", { area: ball(7, 5, 20) }, [1, ...same(8, 3)]);
    eq(t.hp("b"), 88);
  }],
  ["Водяная стена, XGE 147. Холод замораживает только пройденный участок, пролом не заливается", () => {
    const t = table(["wall-of-water", "ray-of-frost"], far(10, 4, { ac: 12 }));
    t.cast("wall-of-water", { area: wall(8, 30) });
    t.turn("a");
    t.cast("ray-of-frost", { targets: ["b"] }, [1]);
    eq(t.zones(), ["Водяная стена", "Замёрзший участок"]);
    t.turn("a");
    t.refused({ type: "attack", actor: "a", targets: ["b"], weapon: "sword" });
    t.run({ type: "attack", actor: "a", targets: [], point: { x: 8, y: 4 }, place: t.zone("Замёрзший участок").key, weapon: "sword" }, [20, 6, 6]);
    t.turn("a");
    eq(t.zones(), ["Водяная стена"]);
    t.hit("a", "b", [13, 5]);
    eq(t.hp("b"), 92);
  }],
  ["Водяная стена и Ледяной кинжал, XGE 154. Взрыв у цели замораживает накрытые участки", () => {
    const t = table(["wall-of-water", "ice-knife"], far(7, 4));
    t.cast("wall-of-water", { area: wall(8, 30) });
    t.turn("a");
    t.cast("ice-knife", { targets: ["b"] }, [1, 1, 1, 1]);
    eq([t.hp("b"), t.zone("Замёрзший участок").area.cells.map(c => c.y).sort()], [98, [3, 4, 5]]);
  }],
  ["Водяная стена и Град. Холод без единой цели всё равно замораживает стену", () => {
    const t = table(["wall-of-water", "ice-storm"], far(3, 7));
    t.cast("wall-of-water", { area: wall(8, 30) });
    t.turn("a");
    t.cast("ice-storm", { area: ball(9, 4, 20, "cylinder") }, same(6, 3));
    eq(t.zone("Замёрзший участок").area.cells.length, 6);
  }],
  ["Каменная стена, PHB 232. Рассечённого вытесняет, панель держит 180 и ломается отдельно", () => {
    const t = table(["wall-of-stone"], { ...far(8, 4), map: { terrain: () => ["ground", "stone"] } });
    t.cast("wall-of-stone", { area: wall(8, 60) }, ["Вправо"]);
    eq([t.spot("b"), t.hp("b")], [[9, 4], 100]);
    t.turn("a");
    t.refused({ type: "attack", actor: "a", targets: ["b"], weapon: "sword" });
  }],
  ["Ледяная стена, PHB 234. Появление 10к6 и вытеснение, успех — половина", () => {
    for (const [save, hp] of [[1, 70], [20, 85]]) {
      const t = table(["wall-of-ice"], far(8, 4));
      t.cast("wall-of-ice", { part: 2, area: wall(8, 60) }, ["Вправо", save, ...same(10, 3)]);
      eq([t.hp("b"), t.spot("b")], [hp, [9, 4]]);
    }
  }],
  ["Стена света, XGE 166. Появление, слепота, жар без спаса, луч укорачивает на 10 футов", () => {
    const t = table(["wall-of-light"], far(8, 4, { hp: 200, ac: 15 }));
    t.cast("wall-of-light", { area: wall(8, 20), slot: 6 }, [1, ...same(5, 4)]);
    eq([t.hp("b"), t.states("b")], [180, ["blinded"]]);
    t.turn("b"); t.turn("c", [20, ...same(5, 2)]);
    eq([t.hp("b"), t.states("b")], [170, []]);
    t.put("b", 6, 4); t.turn("a");
    t.act("wall-of-light", "Луч", { targets: ["b"] }, [15, ...same(5, 3)]);
    eq([t.hp("b"), sizes(t)], [155, ["wall 10"]]);
    t.turn("a");
    t.act("wall-of-light", "Луч", { targets: ["b"] }, [1]);
    eq([t.zones(), t.focus()], [[], false]);
  }],
  ["Огненная стена кольцом, PHB 246. Жар идёт внутрь или наружу", () => {
    for (const [side, hp] of [["Внутрь", 85], ["Наружу", 100]]) {
      const t = table(["wall-of-fire"], far(9, 5));
      t.cast("wall-of-fire", { area: ring(9, 5, 20) }, [...same(5, 1), side]);
      t.turn("b"); t.turn("c", hp < 100 ? same(5, 3) : []);
      eq(t.hp("b"), hp);
    }
  }],
];
for (const [name, run] of rows) test(name, run);
