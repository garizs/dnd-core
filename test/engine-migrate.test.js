import test from "node:test";
import assert from "node:assert/strict";
import { importEffects } from "../dist/engine/migrate.js";
import { oldEffects, oldForms } from "../dist/skills/old-numbers.js";
import { stats } from "../dist/skills/kit/index.js";
import { value } from "../dist/engine/value.js";
import { hero, npc, game, book, play, next, hp } from "./engine-trial.js";

const since = { round: 2, n: 11, turn: "a" };
const effect = (key, more = {}) => ({
  uid: "x", key, on: "a", from: "a", name: key, art: "spell:" + key, mods: [], conditions: [],
  power: 1, since, until: [{ minutes: 1 }], ...more,
});
test("Каждый номер из файла героя ведёт к существующему описанию", () => {
  for (const [kind, map] of Object.entries({ effect: oldEffects, form: oldForms }))
    for (const [from, to] of Object.entries(map)) assert.ok(book.of(kind, kind + ":" + to), from + " → " + to);
});
test("Наложения из файла героя. Сроки, концентрация, неизвестное воздействие и снятие после повторного входа", () => {
  const w = game(hero("a", 0), npc("b", 1));
  const before = structuredClone(w.state);
  const concentration = "головной";
  const applied = effect("shield-of-faith", { on: "b", concentration });
  const head = effect("concentration", { uid: concentration, rule: "shield-of-faith" });
  const moved = importEffects(book, w.state, { round: 6, effects: [head, applied, effect("было", { uid: "лишний" })] });
  assert.deepEqual(before, w.state);
  assert.deepEqual(moved.missing, ["было"]);
  w.state = JSON.parse(JSON.stringify(moved.state));
  assert.equal(value(w, stats.ac, "b").value, 17);
  assert.equal(w.state.actors.a.focus, concentration);
  assert.equal(w.state.active.find(o => o.key === "x").expiry[0].rounds, 6);
  play(w, { type: "dropFocus", actor: "a" });
  assert.equal(value(w, stats.ac, "b").value, 15);
  assert.deepEqual(w.state.active, []);
});
test("Старый облик имеет собственные хиты, при возвращении герой сохраняет прежние", () => {
  const w = game(hero("a", 0), npc("b", 1));
  const old = effect("polymorph", { uid: "иной", form: { id: "wolf", kind: "spell", current: 4, max: 11 }, concentration: "превращение" });
  const result = importEffects(book, w.state, { round: 2, effects: [old] });
  assert.deepEqual(result.missing, []);
  w.state = JSON.parse(JSON.stringify(result.state));
  assert.equal(hp(w, "a"), 4);
  assert.equal(w.state.actors.a.species, "creature:wolf");
  play(w, { type: "dropFocus", actor: "a" });
  assert.equal(hp(w, "a"), 60);
  assert.equal(w.state.actors.a.species, undefined);
});
test("На следующем ходу владельца оставшаяся одна граница снимает состояние из старого снимка", () => {
  const w = game(hero("a", 0), npc("b", 1));
  const old = effect("lethargy", { until: [{ edge: { of: "target", at: "turnEnd" }, skip: 1 }] });
  w.state = importEffects(book, w.state, { round: 2, effects: [old] }).state;
  assert.equal(w.state.active[0].ref, "effect:haste-end");
  next(w);
  assert.equal(w.state.active.length, 1);
  next(w); next(w);
  assert.equal(w.state.active.length, 0);
});
