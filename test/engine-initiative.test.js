import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { initiativePlan } from "../dist/engine/initiative.js";
import { Run } from "../dist/engine/runtime.js";
import { lucky } from "../dist/skills/heroes/races.js";
import { conditions } from "../dist/skills/kit/index.js";
import { dash } from "../dist/skills/heroes/common.js";
import { feralInstinct, rage, totemWarriorAspectOfTheBeastBear as bear } from "../dist/skills/heroes/barbarian.js";
import { alert } from "../dist/skills/heroes/feats.js";
import { attack, game, hero, npc, play, blocked } from "./engine-trial.js";

test("Инициатива. У каждой фигуры свой бросок, преимущество, прибавка и ответ до сортировки", () => {
  const w = game(hero("a", 0, { known: [ref(feralInstinct), ref(alert)] }),
    hero("b", 1, { known: [ref(lucky)] }), npc("m", 2));
  assert.deepEqual(initiativePlan(new Run(w, {}, true), "a"), { mode: "advantage", bonus: 7, why: ["Преимущество: Дикий инстинкт"] });
  const rolls = { a: { faces: [2, 10], bonus: 7, total: 17 }, b: { faces: [1], bonus: 2, total: 3 }, m: { total: 17 } };
  const result = play(w, { type: "start", actor: "a", rolls }, [true, 18]);
  assert.equal(result.path[0].who, "b");
  assert.deepEqual(w.state.clock.order, ["b", "a", "m"]);
  assert.equal(w.state.clock.current, "b");
  assert.equal(w.state.actors.b.initiative, 20);
});

test("Проверка, занимающая действие, списывает его один раз, свободный бросок ничего не стоит", () => {
  const w = game(hero("a", 0), npc("m", 1));
  const command = { type: "manual", actor: "a", change: { op: "check", skill: "perception", targets: ["a"] } };
  play(w, command, [15]);
  assert.equal(w.state.actors.a.turn.action, 1);
  command.change.action = true;
  play(w, command, [13]);
  assert.equal(w.state.actors.a.turn.action, 0);
  blocked(w, command);
});

test("Участник с вручную заданным бонусом сохраняет его после броска для очереди", () => {
  const w = game(hero("a", 0), npc("m", 2, { initiativeBonus: 4 }));
  play(w, { type: "start", actor: "a", rolls: { a: { total: 16 }, m: { total: 17 } } });
  assert.equal(w.state.actors.m.initiative, 17);
  assert.equal(initiativePlan(new Run(w, {}, true), "m").bonus, 4);
});

test("Подкрепление бросает отдельно. Расстановка мастера, текущая фигура и номер раунда на месте", () => {
  const w = game(hero("a", 0), npc("b", 4), hero("c", 8), hero("d", 12, { known: [ref(lucky)] }), npc("e", 16));
  w.state.clock.order = ["c", "a", "b"];
  w.state.clock.current = "a";
  w.state.clock.round = 4;
  const command = { type: "enroll", actor: "a", rolls: { d: { faces: [1], bonus: 2, total: 3 }, e: { total: 9 } },
    scores: { c: 16, a: 17, b: 2 } };
  const hit = play(w, command, [true, 19]);
  assert.deepEqual(hit.path.map(q => q.who), ["d", "d"]);
  assert.deepEqual(w.state.clock.order, ["d", "c", "a", "e", "b"]);
  assert.equal(w.state.clock.round, 4);
  assert.equal(w.state.clock.current, "a");
  assert.equal(w.state.actors.d.initiative, 21);
  blocked(w, { ...command, rolls: { missing: { total: 10 } } });
});

// PHB, с. 165 и 49. Бдительного врасплох не застать, пока он в сознании. Варвар 7 уровня впадает в ярость первым делом и действует как обычно.
test("Врасплох. Бдительный не застигнут, варвар с Диким инстинктом снимает это яростью", () => {
  const caught = ref(conditions.surprised), mark = (w, id) => play(w, { type: "manual", actor: id, change: { op: "apply", ref: caught, targets: [id] } });
  const at = w => w.state.active.filter(a => a.ref === caught).map(a => a.bearer);
  const w = game(hero("a", 0, { known: [ref(alert)] }), hero("b", 1));
  mark(w, "a"); mark(w, "b");
  assert.deepEqual(at(w), ["b"]);
  const v = game(hero("x", 4), hero("a", 0, { build: { classes: { barbarian: 7 } }, known: [ref(feralInstinct), ref(rage)] }), npc("m", 1));
  mark(v, "a");
  blocked(v, { type: "use", actor: "a", skill: ref(dash) });
  play(v, { type: "next", actor: "x" });
  assert.equal(v.state.clock.current, "a");
  assert.ok(v.state.active.some(a => a.ref === "effect:rage"));
  play(v, { type: "use", actor: "a", skill: ref(dash) });
  // Недееспособный в ярость не впадает и остаётся застигнутым.
  const s = game(hero("x", 4), hero("a", 0, { build: { classes: { barbarian: 7 } }, known: [ref(feralInstinct), ref(rage)] }), npc("m", 1));
  mark(s, "a");
  play(s, { type: "manual", actor: "a", change: { op: "apply", ref: ref(conditions.stunned), targets: ["a"] } });
  play(s, { type: "next", actor: "x" });
  assert.ok(!s.state.active.some(a => a.ref === "effect:rage") && at(s).includes("a"));
});

// PHB RU, с. 50. «Толкаете, тянете, поднимаете или ломаете» относится только к проверке Силы: у чужого броска этого не спрашивают.
test("Слова игрока спрашивают лишь у того броска, к которому подходит сама поправка", () => {
  const word = "Толкаете, тянете, поднимаете или ломаете предмет";
  const asked = command => {
    const w = game(hero("a", 0, { known: [ref(bear)] }), npc("b", 1));
    const { path } = play(w, command, q => q.kind === "roll" ? Array(q.count).fill(5) : true);
    return JSON.stringify(path).includes(word);
  };
  const test = change => ({ type: "manual", actor: "a", change: { op: "check", targets: ["a"], ...change } });
  assert.equal(asked(test({ skill: "athletics" })), true);
  assert.equal(asked(test({ skill: "stealth" })), false);
  assert.equal(asked(test({ save: "str" })), false);
  assert.equal(asked({ type: "start", actor: "a", rolls: { a: { faces: [9], bonus: 2, total: 11 }, b: { total: 5 } } }), false);
  assert.equal(asked(attack()), false);
});
