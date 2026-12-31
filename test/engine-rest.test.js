import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { conditions } from "../dist/skills/kit/index.js";
import { setHitDice, heroHitDice } from "../dist/engine/heroDice.js";
import { active, blocked, game, hero, npc, play } from "./engine-trial.js";

const rest = { type: "rest", actor: "a", rest: "short", targets: ["a", "b"], minutes: 10 };
const apply = (who, what, rounds, focus) => ({ type: "manual", actor: who,
  change: { op: "apply", ref: ref(what), rounds, focus } });

test("Группа отдыхает вместе. Запасы только у участников, срок у всех идёт один раз", () => {
  const pact = () => ({ pact: { left: 0, max: 1, level: 1 } });
  const w = game(hero("a", 0, pact()), hero("b", 1, pact()), npc("c", 3, pact()));
  play(w, apply("a", conditions.prone));
  play(w, apply("b", conditions.blinded, 1200, true));
  play(w, apply("c", conditions.poisoned, 125));
  play(w, apply("c", conditions.deafened, 100));
  const start = w.state.clock.elapsed;
  play(w, { ...rest, focus: ["b"], getUp: ["a"] });
  assert.equal(w.state.clock.elapsed - start, 600);
  assert.equal(active(w, conditions.poisoned, "c").expiry[0].rounds, 25);
  assert.equal(w.state.active.length, 1);
  assert.equal(w.state.actors.b.focus, undefined);
  assert.deepEqual(["a", "b", "c"].map(who => w.state.actors[who].pact.left), [1, 1, 0]);
});

test("Короткий отдых. Кости разных классов списываются по выбору игрока, чужие кости трогать нельзя", () => {
  const a = hero("a", 0);
  setHitDice(a, [{ die: 6, total: 2, used: 0 }, { die: 8, total: 1, used: 0 }]);
  const w = game(a, hero("b", 1), hero("c", 2));
  blocked(w, { ...rest, targets: ["a", "a"] });
  blocked(w, { ...rest, dice: { a: [8, 8] } });
  blocked(w, { ...rest, dice: { c: [6] } });
  blocked(w, { ...rest, minutes: -1 });
  play(w, { ...rest, dice: { a: [6, 8] } });
  assert.deepEqual(heroHitDice(w.state.actors.a), { 6: 1, 8: 1 });
  assert.equal(w.state.actors.a.diceLeft, 1);
  assert.equal(w.state.actors.a.hp, a.hp);
});

test("PHB 201–202. Обряд вне боя длится время накладывания и ещё десять минут, без обряда часы стоят", async () => {
  const { table } = await import("./engine-magic.js"), { cards } = await import("../dist/engine/forecast.js");
  const minutes = (id, ritual, material) => {
    const how = { id: "book" + (ritual ? ":ritual" : ""), prepared: true, free: ritual, ritual, ability: "int", classId: "wizard" };
    const t = table([id], { hero: { magic: { ["spell:" + id]: [how] }, inventoryKnown: false }, foe: { at: [20, 20] } }), { w } = t;
    w.state.clock.order = []; w.state.clock.current = "";
    const { command } = cards(w, "a", "scene").find(c => c.command.skill === "spell:" + id && !c.reason);
    t.run(command, material ? [] : []);
    return w.state.clock.elapsed / 60;
  };
  assert.deepEqual([minutes("detect-magic", true), minutes("detect-magic", false), minutes("identify", true)], [10, 0, 11]);
});
