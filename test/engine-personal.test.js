import test from "node:test";
import assert from "node:assert/strict";
import { companionMax } from "../dist/engine/heroCompanion.js";
import { book, hero } from "./engine-trial.js";

test("PHB 93 и TCE 17, 23. Максимум спутника из его записи и уровня нужного класса героя", () => {
  const a = hero("a", 0, { level: 7, build: { classes: { ranger: 3, artificer: 4 } } });
  assert.equal(companionMax(book, a, "battle-smith-steel-defender"), 24);
  assert.equal(companionMax(book, a, "infusion-homunculus-servant"), 7);
  assert.equal(companionMax(book, a, "beast-master-rangers-companion", 9), 12);
  assert.equal(companionMax(book, a, "beast-master-rangers-companion", 15), 15);
  assert.equal(companionMax(book, a, "constructor"), undefined);
});
import { personal } from "../dist/engine/heroFight.js";

test("PHB 189, 194. Личная очередь помнит инициативу и вопрос между попаданием и уроном", () => {
  const p = { name: "Дар", level: 3, characterId: "hero", hp: { current: 15, max: 18, temp: 0 },
    speed: 30, ac: 11, initiative: 0, spells: [], slots: { max: [], used: [] }, pact: null, abilities: [],
    attacks: [], resources: [], concentration: null, saves: {}, skills: {}, checks: {},
    inventory: [{ uid: "knife", baseId: "dagger", magicId: null, qty: 1, equipped: true, attuned: false }] };
  const c = { v: 1, id: "hero", name: "Дар", raceId: "human",
    classes: [{ classId: "fighter", level: 3, subclassId: "champion" }],
    base: { str: 15, dex: 11, con: 11, int: 9, wis: 9, cha: 9 }, choices: {} };
  const start = personal(book, p, c), cmd = start.command("start");
  assert.equal(start.play(cmd).questions[0].title, "Инициатива");
  const first = start.play(cmd, { initiative: { by: "table", faces: [9] } });
  assert.equal(first.kind, "done");
  const fight = personal(book, p, c, first.carry);
  assert.equal(fight.world.state.actors.self.initiative, 10);
  const card = fight.options.find(k => k.command.weapon === "knife" && !k.reason);
  assert.ok(card);
  const order = { ...card.command, targets: ["other"] };
  const answers = {};
  for (const face of [8, "hit"]) {
    const result = fight.play(order, answers);
    assert.equal(result.kind, "ask", JSON.stringify(result).slice(0, 120));
    answers[result.questions[0].key] = face;
  }
  const snapshot = JSON.parse(JSON.stringify({ ...first.carry, pending: { command: order, answers } }));
  const again = personal(book, p, c, snapshot);
  const q = again.play(snapshot.pending.command, snapshot.pending.answers).questions[0];
  assert.equal(q.purpose, "damage");
  const done = again.play(order, { ...answers, [q.key]: 4 });
  assert.equal(done.kind, "done");
  assert.equal(done.current.turn.action, 0);
  assert.equal(done.carry.notices.find(n => n.kind === "damage").amount, 7);
  assert.equal(start.world.state.actors.self.turn.action, 1);
  const next = personal(book, p, c, done.carry);
  const other = next.play(next.command("next"));
  assert.equal(other.carry.state.clock.current, "other");
  const back = personal(book, p, c, other.carry);
  assert.equal(back.play(back.command("next")).current.turn.action, 1);
});
