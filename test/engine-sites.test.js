import test from "node:test";
import assert from "node:assert/strict";
import { places } from "../dist/data/places.js";
import { withSites } from "../dist/engine/sites.js";
import { openWorld } from "../dist/engine/public.js";
import { cards } from "../dist/engine/forecast.js";
import { at, blocked, book, game, hero, hp, move, next, npc, play } from "./engine-trial.js";

const location = (key, extra) => ({
  uid: "here", at: at(1), cells: [at(1), at(2)], what: places[key].what, power: 0, ...extra,
});
const world = (key, extra) => withSites(game(hero("a", 0), npc("b", 8)), [location(key, extra)]);
const trigger = { type: "manual", actor: "a", change: { op: "trigger", key: "here" } };

test("Костёр без хозяина бьёт за каждую клетку и в начале хода, огонь не растекается по полю", () => {
  const w = world("campfire");
  play(w, move("a", 2), [[2, 3], [4, 5]]);
  assert.equal(hp(w, "a"), 46);
  next(w);
  play(w, { type: "next", actor: "b" }, [[3, 7]]);
  assert.equal(hp(w, "a"), 36);
  assert.equal(hp(w, "b"), 60);
  play(w, move("a", 3));
  blocked(w, trigger);
});

test("Ловушка. Шаг и ручной запуск, без удара в начале хода и без выдачи скрытого места", () => {
  const w = world("trap", { secret: true });
  assert.equal(openWorld(w, ["a"]).sites.length, 0);
  blocked(w, trigger);
  play(w, move("a", 1), [4, [6, 2]]);
  assert.equal(hp(w, "a"), 52);
  next(w); next(w);
  assert.equal(hp(w, "a"), 52);
  play(w, trigger, [20]);
  assert.equal(hp(w, "a"), 52);
  play(w, trigger, [1, [10, 3]]);
  assert.equal(hp(w, "a"), 39);
});

test("Газ. Состояние при провале, одно наложение до выхода и восстановление из записи", () => {
  const w = world("gas");
  play(w, move("a", 1), [3]);
  assert.equal(w.state.active.length, 1);
  const restored = withSites({ ...game(), book, state: JSON.parse(JSON.stringify(w.state)) }, [location("gas")]);
  const key = restored.state.active[0].key;
  const { path } = play(restored, move("a", 2));
  assert.deepEqual(path, []);
  assert.equal(restored.state.active[0].key, key);
  assert.equal(restored.state.active.length, 1);
  assert.equal(restored.state.active[0].expiry[0].site, "here");
  play(restored, move("a", 3));
  assert.equal(restored.state.active.length, 0);
  play(restored, move("a", 2), [20]);
  assert.equal(restored.state.active.length, 0);
  play(restored, move("a", 1), [2]);
  assert.equal(restored.state.active.length, 1);
  assert.notEqual(restored.state.active[0].key, key);
});

test("Паутина. Трудная местность, освобождение действием и удаление места", () => {
  const w = world("webs");
  play(w, move("a", 1), [3]);
  assert.equal(w.state.actors.a.turn.moved, 10);
  const escape = cards(w, "a").filter(c => c.command.active === w.state.active[0].key);
  assert.equal(escape.length, 1);
  assert.equal(escape[0].part, "Вырваться");
  blocked(w, move("a", 0));
  const empty = withSites({ ...w, book }, []);
  play(empty, { type: "manual", actor: "a", change: { op: "time", minutes: 1 } });
  assert.equal(empty.state.active.length, 0);
  assert.equal(w.state.active.length, 1);
});

test("Лаву высотой ноль можно перелететь, крупная фигура задевает её краем", () => {
  const camp = location("lava");
  const w = withSites(game(hero("a", 0, { position: { x: 0, y: 0, z: 5 } }), npc("b", 8)), [camp]);
  blocked(w, trigger);
  play(w, { type: "manual", actor: "a", change: { op: "position", at: { x: 1, y: 0, z: 5 } } });
  blocked(w, trigger);
  const big = withSites(game(hero("a", 0, { size: "large" })), [camp]);
  play(big, trigger, [Array(10).fill(1)]);
  assert.equal(hp(big, "a"), 50);
});

test("Ручной повод мастера достижим вне клетки, сам по шагу не срабатывает", () => {
  const hazard = places.campfire.what.inside.step;
  const what = { ...places.campfire.what, inside: { enter: { ...hazard, manual: true } } };
  const w = world("campfire", { what });
  play(w, trigger, [[2, 3]]);
  assert.equal(hp(w, "a"), 55);
  play(w, move("a", 1));
  assert.equal(hp(w, "a"), 55);
});

test("Огонь разрушает отдельную ледяную панель. Команда не может бить снаружи, зазор остаётся", () => {
  const w = game(hero("a", 0), npc("b", 12));
  const zone = { key: "wall", kind: "zone", source: "a", bearer: "a", slot: 6, ref: "zone:wall-of-ice-panels",
    origin: "spell:wall-of-ice", cast: "ice", created: 0, hp: 30, choices: {}, stacks: 1, expiry: [], spare: [], at: at(1),
    area: { s: "cells", cells: [at(1), at(2), at(3), at(4)], size: 4 } };
  w.state.active.push(zone);
  const strike = (x, n) => ({ type: "manual", actor: "a", change: { op: "zone", key: "wall",
    hit: { amount: n, damageType: "fire", at: at(x) } } });
  blocked(w, strike(12, 10));
  play(w, strike(2, 10));
  assert.deepEqual(w.state.active[0].pieces.map(p => p.hp), [10, 30]);
  play(w, strike(1, 5));
  const [wall, air] = w.state.active;
  assert.deepEqual(wall.pieces.map(p => p.hp), [30]);
  assert.deepEqual(wall.gaps, [at(1), at(2)]);
  assert.deepEqual(air.area.cells, wall.gaps);
  blocked(w, strike(1, 1));
  blocked(w, move("a", 3));
});
