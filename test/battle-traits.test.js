// Особенности существ одной таблицей: что происходит в начале чужого и своего хода, от удара и от сожранной жертвы. SRD 5.1.
import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "../dist/engine/battle.js";
import { applyChanges } from "../dist/engine/changes.js";
import { cards } from "../dist/engine/forecast.js";
import { monster } from "../dist/engine/library.js";
import { at, attack, book, game, hero } from "./engine-trial.js";

const beast = (kind, id, x = 1, y = 0, side = "foe") => monster(book.creatures.get("creature:" + kind), id, side, at(x, y));
const man = (id = "a", x = 0, extra = {}) => hero(id, x, { type: "humanoid", hp: 100, maxHp: 100, side: "party", ...extra });
/** Удар попадает на 15, спасбросок равен save, кости урона по одному очку: die. */
function run(w, command, { save = 3, die = 1, hit = 15, yes = true } = {}) {
  const answers = {}, asked = [];
  for (let i = 0; i < 60; i++) {
    const r = resolve(w, command, answers);
    assert.notEqual(r.kind, "invalid", r.reason);
    if (r.kind === "done") { w.state = applyChanges(w.state, r.changes); return asked; }
    for (const q of r.questions) {
      asked.push(q);
      answers[q.key] = q.kind === "roll" ? Array(q.count).fill(q.sides !== 20 ? die : q.purpose === "attack" ? hit : save) :
        q.kind === "point" ? q.from : q.min === 0 ? yes && q.kind === "reaction" ? q.options.map(o => o.id) : [] : [q.options[0].id];
    }
  }
  assert.fail("вопросы не кончаются");
}
/** До хода id или до следующего круга, если ходить ему уже не дано. */
const turn = (w, id, dice) => { const asked = []; let left = 6; do asked.push(...run(w, { type: "next", actor: w.state.clock.current }, dice)); while (w.state.clock.current !== id && --left); return asked; };
const act = (w, id, name, target, dice) => { const card = cards(w, id).find(c => c.name === name && !c.reason); assert.ok(card, "нет карточки " + name); return run(w, { ...card.command, ...(target && { targets: [target] }) }, dice); };
const harm = (w, n, damageType = "slashing", id = "m") => run(w, { type: "manual", actor: id, change: { op: "damage", n, damageType } });
const hp = (w, id = "a") => w.state.actors[id].hp;
const on = (w, id = "a") => w.state.active.filter(a => a.bearer === id).map(a => a.ref.replace("effect:", "")).sort();

test("Вонь: спасбросок в начале чужого хода, выдержавшего сутки не трогает, самого вонючего не спрашивают", () => {
  for (const [kind, dc] of [["hezrou", 14], ["ghast", 10]]) {
    const w = game(man(), beast(kind, "m"));
    assert.deepEqual(turn(w, "m"), []);
    assert.deepEqual(turn(w, "a").map(q => [q.who, q.dc]), [["a", dc]]);
    assert.deepEqual(on(w), ["poisoned"]);
    turn(w, "a", { save: 19 });
    assert.deepEqual(on(w), ["used-to-stench"]);
    assert.deepEqual(turn(w, "a"), []);
  }
});
test("Балор жжёт рядом в начале своего хода и ударившего вблизи", () => {
  const w = game(man(), beast("balor", "m"));
  turn(w, "m", { die: 4 });
  assert.equal(hp(w), 88);
  turn(w, "a");
  run(w, attack("a", "m"), { die: 2 });
  assert.equal(hp(w), 82);
});
test("Восстановление: тролль встаёт с нуля, огонь и кислота не дают, порождение вампира на нуле погибает", () => {
  const troll = game(man(), beast("troll", "m"));
  harm(troll, 84);
  assert.deepEqual([hp(troll, "m"), troll.state.actors.m.dead], [0, undefined]);
  turn(troll, "m"); assert.equal(hp(troll, "m"), 10);
  turn(troll, "a"); harm(troll, 1, "fire"); turn(troll, "m"); assert.equal(hp(troll, "m"), 9);
  turn(troll, "m"); assert.equal(hp(troll, "m"), 19);
  harm(troll, 15, "acid"); harm(troll, 10); turn(troll, "m");
  assert.equal(troll.state.actors.m.dead, true);
  const spawn = game(man(), beast("vampire-spawn", "m"));
  harm(spawn, 30, "radiant"); turn(spawn, "m"); assert.equal(hp(spawn, "m"), 52);
  turn(spawn, "m"); assert.equal(hp(spawn, "m"), 62);
  harm(spawn, 99); assert.equal(spawn.state.actors.m.dead, true);
});
test("Марилит отвечает в каждом чужом ходу, рыцарь один раз до своего", () => {
  for (const [kind, again] of [["marilith", true], ["knight", false]]) {
    const w = game(man(), man("b", 0, { position: at(0, 1) }), beast(kind, "m"));
    turn(w, "a");
    const parry = id => run(w, attack(id, "m"), { hit: kind === "marilith" ? 15 : 14 }).filter(q => q.kind === "reaction").length;
    assert.equal(parry("a"), 1);
    turn(w, "b");
    assert.equal(parry("b"), Number(again));
  }
});
test("Глотающие: бехир — уже схваченного, червь — после спасброска и не больше Большого. Внутри жжёт в начале хода живого", () => {
  const w = game(man(), beast("behir", "m"));
  turn(w, "m");
  assert.equal(resolve(w, { ...cards(w, "m").find(c => c.name === "Проглатывание").command, targets: ["a"] }).kind, "invalid");
  act(w, "m", "Сдавливание", "a"); turn(w, "m"); act(w, "m", "Проглатывание", "a");
  assert.deepEqual(on(w), ["mob:swallowed-behir"]);
  const was = hp(w); turn(w, "m", { die: 2 }); assert.equal(hp(w), was - 12);
  harm(w, 999); turn(w, "a"); assert.deepEqual([hp(w), on(w)], [was - 12, ["mob:swallowed-behir"]]);
  const worm = game(man(), beast("purple-worm", "m"), beast("storm-giant", "g", 4, 0, "party"));
  turn(worm, "m"); act(worm, "m", "Укус", "a"); assert.deepEqual(on(worm), ["mob:swallowed-purple-worm"]);
  turn(worm, "m"); assert.ok(!act(worm, "m", "Укус", "g").some(q => q.purpose === "save"));
});
test("Держащие и ранящие: адская рана, насыпь, водяная и воздушная стихии", () => {
  const devil = game(man(), beast("bearded-devil", "m"), beast("zombie", "z", 2, 0, "party"));
  turn(devil, "m"); act(devil, "m", "Глефа", "a"); assert.deepEqual(on(devil), ["infernal-wound"]);
  const was = hp(devil); turn(devil, "a", { die: 7 }); assert.equal(hp(devil), was - 7);
  turn(devil, "m"); assert.ok(!act(devil, "m", "Глефа", "z").some(q => q.purpose === "save"));
  const mound = game(man(), beast("shambling-mound", "m"));
  turn(mound, "m"); act(mound, "m", "Мультиатака", "a"); assert.equal(hp(mound), 88);
  turn(mound, "m", { die: 3 }); assert.equal(hp(mound), 78);
  turn(mound, "m", { save: 20 }); assert.equal(hp(mound), 78);
  for (const [save, lost, held] of [[3, 6, ["mob:grip-water-elemental"]], [20, 0, []]]) {
    const water = game(man(), beast("water-elemental", "m", 0));
    turn(water, "m"); act(water, "m", "Поглощение", undefined, { save });
    assert.deepEqual([hp(water), on(water)], [100 - lost, held]);
  }
  for (const [save, lost, held] of [[3, 8, ["prone"]], [20, 4, []]]) {
    const air = game(man(), beast("air-elemental", "m", 0));
    turn(air, "m"); act(air, "m", "Вихрь", undefined, { save, die: 2 });
    assert.deepEqual([hp(air), on(air)], [100 - lost, held]);
  }
});
test("Сопротивление магии даёт преимущество и против магии не из заклинания", () => {
  const w = game(beast("stone-golem", "m", 0, 0, "party"), beast("imp", "i", 1), beast("orc", "o", 1, 1));
  turn(w, "m");
  const { command } = cards(w, "m").find(c => c.name === "Замедление");
  assert.deepEqual(run(w, { ...command, targets: ["i", "o"] }).filter(q => q.purpose === "save").map(q => [q.who, q.count]), [["i", 2], ["o", 1]]);
});
