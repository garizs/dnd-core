// Размер на поле: выросший занимает больше клеток, растёт туда, где есть место, и возвращается на одну из своих (PHB 191, 284; TCE 45).
import test from "node:test";
import assert from "node:assert/strict";
import { table, stats } from "./engine-magic.js";
import { book, play } from "./engine-trial.js";
import { Run } from "../dist/engine/runtime.js";
import { apart, sizeOf } from "../dist/engine/sources.js";
import { freeSpot } from "../dist/engine/bodies.js";
import { resolve } from "../dist/engine/battle.js";
import { value } from "../dist/engine/value.js";

const eq = assert.deepEqual;
const might = "skill:rune-knight-giants-might", bigger = { chosen: { "enlarge-reduce": "option:enlarge-reduce-enlarge" } }, smaller = { chosen: { "enlarge-reduce": "option:enlarge-reduce-reduce" } };
const size = (t, id) => sizeOf(new Run(t.w, {}, true), t.unit(id));
const free = (t, x, y, id = "c") => freeSpot(new Run(t.w, {}, true), { x, y }, t.unit(id));
const far = (t, a, b) => apart(new Run(t.w, {}, true), a, b);
/** Ход в четвёртом ряду шириной в клетку. */
const passage = { walkable: p => p.y === 4 };
const off = (t, name) => t.w.state.active.filter(a => book.action(a.ref).name === name).forEach(a => t.manual(a.bearer, { op: "end", keys: [a.key] }));

test("Мощь великана: герой занимает четыре клетки, от занятой соседом отступает, по сроку встаёт на одну из своих", () => {
  const t = table([might]);
  t.act(might, "Вырасти");
  eq([size(t, "a"), t.spot("a"), t.unit("a").size], ["large", [1, 4], "medium"]);
  // Занятые им клетки свободны для всех остальных вокруг, но не для входа.
  eq([free(t, 1, 5), free(t, 2, 5), free(t, 3, 5), far(t, "a", "b"), far(t, "a", "c")], [false, false, true, 5, 5]);
  eq(value(t.w, stats.size, "a").value, 3);
  off(t, "Мощь великана");
  eq([size(t, "a"), t.spot("a"), free(t, 2, 5)], ["medium", [1, 4], true]);
});
test("Мощь великана в узком ходу: размер не меняется и снаружи сам не вырастет, остальное действует (TCE 45)", () => {
  const narrow = { ...passage };
  const t = table([might], { foe: { at: [9, 4] }, friend: { at: [12, 4] }, map: narrow });
  t.act(might, "Вырасти");
  eq([size(t, "a"), t.spot("a"), t.names("a")], ["medium", [2, 4], ["Мощь великана"]]);
  narrow.walkable = () => true; t.w.map.walkable = narrow.walkable;
  eq(size(t, "a"), "medium");
});
test("Увеличение: на размер больше, в тесноте прежний, прибавка к удару остаётся (PHB 284)", () => {
  for (const [map, was, now] of [[{}, "large", 9], [passage, "medium", 9]]) {
    const t = table(["enlarge-reduce"], { foe: { hp: 200, ac: 12 }, friend: { at: [9, 4] }, map });
    t.cast("enlarge-reduce", { targets: ["a"], ...bigger }, ["Согласиться"]);
    t.turn("a"); t.hit("a", "b", [15, 5, 3]);
    eq([size(t, "a"), 200 - t.hp("b")], [was, now]);
  }
});
test("Стена внутри квадрата места не даёт", () => {
  const t = table([might], { foe: { at: [9, 9] }, friend: { at: [9, 4] }, map: { holds: p => p.x === 1 && p.y === 3 } });
  t.act(might, "Вырасти");
  eq(t.spot("a"), [1, 3]);
});
test("Рост складывается по порядку: великан становится Огромным, маленький от Мощи великана Большим", () => {
  const t = table([might, "enlarge-reduce"], { foe: { at: [9, 9] }, friend: { at: [9, 4] } });
  t.act(might, "Вырасти");
  t.cast("enlarge-reduce", { targets: ["a"], ...bigger }, ["Согласиться"]);
  eq(size(t, "a"), "huge");
  off(t, "Мощь великана"); eq(size(t, "a"), "large");
  const small = table([might], { foe: { at: [9, 9] }, hero: { size: "small" } });
  small.act(might, "Вырасти"); eq(size(small, "a"), "large");
});
test("Два одинаковых увеличения дают один размер (PHB 205)", () => {
  const t = table(["enlarge-reduce"], { foe: { at: [9, 9] }, friend: { at: [9, 4], known: ["spell:enlarge-reduce"] } });
  t.cast("enlarge-reduce", { targets: ["a"], ...bigger }, ["Согласиться"]);
  t.turn("c");
  t.w.state.actors.c.position = { x: 5, y: 4 };
  t.cast("enlarge-reduce", { targets: ["a"], ...bigger }, ["Согласиться"], "c");
  eq(size(t, "a"), "large");
});
test("Уменьшенный огр стоит на одной клетке, а вернув размер в занятом месте, раздвигается рядом", () => {
  const t = table(["enlarge-reduce"], { foe: { kind: "ogre", at: [5, 4] }, friend: { at: [9, 4] } });
  eq(far(t, "a", "b"), 15);
  t.cast("enlarge-reduce", { targets: ["b"], ...smaller }, ["Спас", 2]);
  eq([size(t, "b"), free(t, 6, 4)], ["medium", true]);
  for (const [id, x, y] of [["a", 4, 4], ["c", 6, 4]]) t.w.state.actors[id].position = { x, y };
  off(t, "Уменьшение");
  const [x, y] = t.spot("b"), cells = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(String);
  eq([size(t, "b"), cells.includes("4,4"), cells.includes("6,4")], ["large", false, false]);
});
test("Облик крупнее: занимает свои клетки, в тесноте отказ с причиной, обратно встаёт на одну клетку", () => {
  const bear = { form: "creature:brown-bear" };
  const t = table(["polymorph"], { foe: { at: [3, 4] }, friend: { at: [2, 6] } });
  t.cast("polymorph", { targets: ["c"], ...bear }, ["Согласиться"]);
  eq([size(t, "c"), far(t, "c", "a")], ["large", 10]);
  off(t, "Облик зверя");
  eq([size(t, "c"), t.spot("c")], ["medium", [2, 6]]);
  const tight = table(["polymorph"], { foe: { at: [9, 4] }, friend: { at: [5, 4] }, map: passage });
  const cmd = { type: "use", actor: "a", skill: "spell:polymorph", part: 0, slot: 4, targets: ["c"], ...bear };
  const [q] = resolve(tight.w, cmd).questions;
  eq(resolve(tight.w, cmd, { [q.key]: [q.options.find(o => o.name.includes("Согласиться")).id] }), { kind: "invalid", reason: "Облику не хватает места", code: "blocked" });
});
test("Желе делится после удара: огонь уже снял хиты, половины считают от оставшихся (MM 243)", () => {
  // Кости по порядку: попадание, кислота желе по ударившему, 1к8 + 1 рубящего и 2к6 огня. Рубящий желе не берёт, но делит его.
  const fiery = { id: "sword", name: "Меч", mode: "melee", tags: ["meleeWeapon"], props: [], range: 5, ability: "str", dice: [1, 8], damage: "slashing", proficient: true, extra: [{ dice: [2, 6], type: "fire" }] };
  const halves = (hp, dice, item = fiery) => {
    const t = table([], { hero: { items: [{ id: "sword", held: true, name: "Меч", kind: "weapon", count: 1, weapon: item }] }, foe: { kind: "black-pudding", hp, at: [3, 4] } });
    const faces = [15, 1, ...dice];
    play(t.w, { type: "attack", actor: "a", targets: ["b"], weapon: "sword" }, q => {
      if (q.kind === "roll") { const own = Array.from({ length: q.count }, () => faces.shift() ?? 10); return q.count === 1 ? own[0] : own; }
      return q.kind === "reaction" ? [q.options[0].id] : q.options.slice(0, q.min).map(o => o.id);
    });
    return Object.values(t.w.state.actors).filter(u => u.species === "creature:black-pudding" && u.hp > 0).map(u => [u.hp, u.size]);
  };
  eq(halves(50, [4, 5, 5]), [[20, "medium"], [20, "medium"]]);
  const { extra, ...plain } = fiery;
  eq(halves(50, [4], plain), [[25, "medium"], [25, "medium"]]);
});
test("Размер меняют только наложения: своё умение или предмет Core на поле не посчитает", () => {
  const sized = m => m.m === "num" && m.what.id === "size";
  let seen = 0;
  for (const s of book.entries) { seen++; for (const p of s.parts ?? []) assert.ok(!p.mods?.some(sized), s.name); }
  assert.ok(seen > 1000);
});
