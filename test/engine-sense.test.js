import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { cuttingWords, inspirations } from "../dist/skills/heroes/bard.js";
import { sculptSpells } from "../dist/skills/heroes/wizard.js";
import { scorchingRay } from "../dist/skills/spells/level2.js";
import { counterspell, fireball } from "../dist/skills/spells/level3.js";
import { at, book, monster, rollDice } from "../tools/battle/core.mjs";
import { Run } from "../dist/engine/runtime.js";
import { watchful } from "../dist/engine/numbers.js";
import { attack, cast, game, hero, npc, play } from "./engine-trial.js";

const mage = (id, x, side, known, slots) => hero(id, x, { side, known: known.map(ref), slots, casting: "int", spellDc: 13, spellAttack: 5,
  magic: Object.fromEntries(known.filter(s => s.kind === "spell").map(s => [ref(s), [{ id: "wizard", cls: "wizard", ability: "int", dc: 13, hit: 5 }]])) });
/** Кого и о чём спросил стол. На всё отвечаем отказом, кости бросаем средние. */
const asked = (w, cmd) => {
  const names = [];
  play(w, cmd, q => q.kind === "roll" ? rollDice(q).map(({ d }) => Math.ceil(d / 2)) : (names.push(q.who + ": " + q.title), q.min ? q.options.slice(0, q.min).map(o => o.id) : []));
  return names;
};

test("Чары друга срывать не предлагают, чары врага предлагают", () => {
  const ball = { point: { x: 9, y: 0 } };
  const table = side => game(mage("a", 0, "party", [fireball], { 3: 1 }), mage("b", 1, side, [counterspell], { 3: 1 }), npc("c", 9, { side: "foe" }));
  assert.deepEqual(asked(table("party"), cast("a", fireball, ball)), []);
  assert.deepEqual(asked(table("foe"), cast("a", fireball, ball)), ["b: Контрзаклинание"]);
});
test("Острое словцо сбивает только чужой удар по своим", () => {
  const table = (a, b) => game(hero("a", 0, { side: a }), hero("b", 1, { side: b }), hero("bard", 3, { side: "party", known: [ref(cuttingWords)], stock: { [ref(inspirations)]: { max: 3, used: 0 } } }));
  assert.deepEqual(asked(table("party", "foe"), attack()).filter(q => q.startsWith("bard")), []);
  assert.ok(asked(table("foe", "party"), attack()).some(q => q.startsWith("bard: Острое словцо")));
});
test("О пощаде спрашивают, только когда под огнём свои. Назвать можно и врага (PHB 115)", () => {
  const table = x => game(mage("a", 0, "party", [fireball, scorchingRay, sculptSpells], { 2: 1, 3: 1 }), npc("friend", x, { side: "party" }), npc("foe", 9, { side: "foe" }));
  const ball = cast("a", fireball, { point: { x: 9, y: 0 } });
  assert.deepEqual(asked(table(2), ball), []);
  assert.deepEqual(asked(table(10), ball), ["a: Кого не задеть"]);
  assert.deepEqual(asked(table(10), cast("a", scorchingRay, { slot: 2, targets: ["foe", "foe", "foe"] })), []);
  // Врага назвали при прицеле: он преуспел без броска и цел. Второй раз и чужого вне взрыва назвать нельзя.
  const w = table(2);
  play(w, cast("a", fireball, { point: { x: 9, y: 0 }, spare: ["foe"] }), []);
  assert.equal(w.state.actors.foe.hp, w.state.actors.foe.maxHp);
  assert.deepEqual(asked(table(10), ball).length, 1);
});
// PHB, с. 175, 177. Пассивная проверка: +5 за преимущество, −5 за помеху.
test("Прячущегося замечают по пассивной Внимательности с обострёнными чувствами и помехой", () => {
  const w = game(hero("a", 0, { side: "party" }), monster(book.creatures.get("creature:wolf"), "wolf", "foe", at(6)), hero("b", 6, { side: "foe", scores: { wis: 10 } }));
  const eyes = () => ["wolf", "b"].map(id => watchful(new Run(w), id));
  // SRD 5.1, с. 393. Волк: пассивная Внимательность 13, острый слух и нюх.
  assert.deepEqual(eyes(), [18, 10]);
  for (const id of ["wolf", "b"]) play(w, { type: "manual", actor: id, change: { op: "apply", ref: "effect:poisoned" } });
  assert.deepEqual(eyes(), [13, 5]);
});
