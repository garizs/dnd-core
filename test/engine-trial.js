import assert from "node:assert/strict";
import { actor } from "../dist/engine/world.js";
import { ref } from "../dist/engine/book.js";
import { arena } from "../dist/engine/arena.js";
import { library } from "../dist/engine/library.js";
import { resolve } from "../dist/engine/battle.js";
import { applyChanges } from "../dist/engine/changes.js";

export const book = library();
export const at = (x, y = 0) => ({ x, y });
export const blade = (other = {}) => ({ id: "sword", name: "Меч", mode: "melee", tags: ["meleeWeapon"], props: [], range: 5,
  ability: "str", dice: [1, 8], damage: "slashing", proficient: true, ...other });
export function hero(id, x, options = {}, w = blade()) {
  return actor(id, { level: 3, hp: 60, ac: 15, position: at(x), scores: { str: 14, dex: 14, con: 10, int: 14, wis: 10, cha: 10 },
    known: [], items: w ? [{ id: w.id, held: true, name: w.name, kind: "weapon", count: 1, weapon: w }] : [], ...options });
}
export const npc = (id, x, extra = {}) => hero(id, x, { npc: true, ...extra }, null);
export const game = (...all) => arena(book, all);
export const cast = (actor, record, rest = {}) => ({ type: "use", actor, skill: ref(record), ...rest });
export const attack = (actor = "a", target = "b") => ({ type: "attack", actor, targets: [target], weapon: "sword" });
export const move = (actor, x, y) => ({ type: "move", actor, to: at(x, y) });
export const harm = (actor, n, damageType = "slashing") => ({ type: "manual", actor, change: { op: "damage", n, damageType } });
export const next = w => play(w, { type: "next", actor: w.state.clock.current });
export const active = (w, what, id) => w.state.active.find(a => (!id || a.bearer === id) && a.ref === ref(what));
export const hp = (w, id = "b") => w.state.actors[id].hp;
export function blocked(w, cmd) {
  const before = structuredClone(w.state);
  const result = resolve(w, cmd);
  assert.equal(result.kind, "invalid", JSON.stringify(result).slice(0, 310));
  assert.deepEqual(w.state, before);
  return result.reason;
}
/** На каждом вопросе пересылаем только JSON ответов и исходного снимка. Итог проверяем и в обратную сторону. */
export function play(w, cmd, script = []) {
  const answers = {}, path = [], input = structuredClone(w.state);
  for (let round = 0; round <= 60; round++) {
    const result = resolve(w, cmd, answers);
    assert.deepEqual(w.state, input);
    assert.notEqual(result.kind, "invalid", cmd.type + " " + cmd.actor + " " + (result.reason ?? ""));
    const replayed = resolve({ ...w, state: JSON.parse(JSON.stringify(input)) }, JSON.parse(JSON.stringify(cmd)), JSON.parse(JSON.stringify(answers)));
    assert.deepEqual(replayed, result);
    if (result.kind === "done") {
      const after = applyChanges(input, result.changes);
      assert.deepEqual(applyChanges(after, JSON.parse(JSON.stringify(result.changes)), true), input);
      if (Array.isArray(script)) assert.equal(path.length, script.length, "Недостаёт вопросов " + JSON.stringify(script.slice(path.length)) + " после " + path.map(q => q.title));
      w.state = after;
      return { ...result, path };
    }
    assert.ok(result.questions.length);
    for (const q of result.questions) {
      assert.ok(!Object.hasOwn(answers, q.key), "Повторный вопрос " + q.key);
      const ans = typeof script === "function" ? script(q, path, result.questions) : script[path.length];
      assert.notEqual(ans, undefined, "Неожиданный вопрос " + JSON.stringify(q).slice(0, 490));
      path.push(q);
      answers[q.key] = ans === true ? q.options[0].id : ans === false ? [] : ans;
    }
  }
  assert.fail("Зациклены вопросы");
}
