import assert from "node:assert/strict";
import test from "node:test";
import { actor, initial } from "../dist/engine/world.js";
import { Book } from "../dist/engine/book.js";
import { arena } from "../dist/engine/arena.js";
import { changes, applyChanges } from "../dist/engine/changes.js";
import { Pause, Invalid, Run } from "../dist/engine/runtime.js";

test("применение и отмена переживают запись в JSON, включая добавление и удаление нескольких эффектов", () => {
  const state = initial([actor("a"), actor("b")]);
  const active = (key, kind = "effect") => ({ key, kind, bearer: "a", ref: "effect:" + key, source: "a",
    origin: "skill:item", slot: 2, cast: "1", choices: {}, stacks: 1, created: 0, expiry: [] });
  state.active.push(active("one"), active("two"), active("three"));
  const next = structuredClone(state);
  next.active.splice(1, 1);
  next.active.shift();
  next.active[0].stacks = 2;
  next.active.push({ ...active("four", "zone"), at: { x: 1, y: 2 }, area: { s: "cube", size: 5 }, spare: [] });
  Object.assign(next.actors.a, { hp: 4, dead: true, position: { x: 2, y: 1 }, ac: 15, slots: { 1: 0 } });
  next.actors.a.turn.reaction = 0;
  next.actors.a.items.push({ id: "p", name: "Зелье", kind: "bottle", count: 1 });
  delete next.actors.b;
  next.actors.c = actor("c");
  next.clock.order = ["a", "c"];
  const diff = JSON.parse(JSON.stringify(changes(state, next)));
  assert.deepEqual(applyChanges(state, diff), next);
  assert.deepEqual(applyChanges(next, diff, true), state);
  assert.equal(state.actors.a.turn.reaction, 1);
  assert.deepEqual(changes(state, state), []);
});
test("паузу сохраняют только ответы, ни один чужой ответ и невозможная грань не подходят", () => {
  const w = arena(new Book([]), [actor("a"), actor("b")]);
  function play(answers) {
    const r = new Run(w, answers);
    try { return r.batch(["a", "b"], id => r.toss(id, 1, 20, "save", "Спасбросок").faces); }
    catch (e) { if (e instanceof Pause) return e.questions; throw e; }
  }
  const qs = play({});
  assert.equal(qs.length, 2);
  assert.deepEqual(play({ чужой: 13 }), qs);
  assert.deepEqual(play({ [qs[1].key]: 11 }), [qs[0]]);
  assert.deepEqual(play({ [qs[1].key]: 11, [qs[0].key]: 20 }), [[20], [11]]);
  for (const x of [0, 21, 12.5, "10", [1, 2], null, NaN]) assert.throws(() => play({ [qs[0].key]: x }), Invalid);
});
