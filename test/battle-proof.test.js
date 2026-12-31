import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, copy, forecast, gearOf, kit, load, openWorld, ref } from "../tools/battle/core.mjs";
import { auditPrice, auditSecrets, auditTerm, auditUndo, play, refusal } from "../tools/battle/audit.mjs";

// Берём обычное действие с однозначным сроком из настоящего каталога.
const entry = book.entries.find(e => e.from?.everyone && e.act === kit.acts.dodge);
function trial() {
  const w = arena(book, [actor("a"), actor("b", { position: at(2) })]);
  const cmd = { type: "use", actor: "a", skill: ref(entry) };
  refusal(w, cmd);
  const result = play(w, cmd, () => assert.fail("У действия нет выбора"));
  assert.equal(result.kind, "done");
  return result;
}

test("Проверка цены замечает лишнее списание", () => {
  const { before, after } = trial();
  const price = [{ kind: "action", payer: "a", count: 1 }];
  auditPrice(before, after, price);
  after.actors.a.turn.action--;
  assert.throws(() => auditPrice(before, after, price), /Цена action/);
});

test("Проверка срока различает начало ходов двух участников", () => {
  const { after } = trial();
  const effect = after.active.find(a => a.origin === ref(entry));
  const term = { owner: "a", edge: "start" };
  auditTerm(effect, term);
  effect.expiry[0].owner = "b";
  assert.throws(() => auditTerm(effect, term), /Срок наложения/);
});

test("Проверка отмены замечает потерянное изменение", () => {
  const result = trial();
  const { before, after } = result;
  auditUndo(before, result, after);
  const wrong = { changes: result.changes.filter(c => c.kind !== "effect") };
  assert.throws(() => auditUndo(before, wrong, after), /Отмена изменила/);
});

test("Проверка прогноза обнаруживает чужую сложность", () => {
  const id = kit.weapons.dagger.id;
  const gear = gearOf([{ uid: "weapon", baseId: id, qty: 1, equipped: true }], "a", {}, []);
  const w = arena(book, [actor("a", { items: gear }), actor("b", { position: at(1), ac: 17 })]);
  const command = { type: "attack", actor: "a", weapon: "weapon", targets: ["b"] };
  const known = forecast(w, command);
  assert.ok(known.legal && known.targets[0].dc === w.state.actors.b.ac);
  const projected = forecast(openWorld(w, ["a"]), command);
  assert.ok(projected.legal && projected.targets[0].id === "b");
  auditSecrets(projected, ["b"]);
  const leak = copy(projected);
  leak.targets[0].dc = known.targets[0].dc;
  assert.throws(() => auditSecrets(leak, ["b"]), /Раскрыто dc/);
});


test("Копия боевых данных совпадает с сохранением при пустых полях и произвольном id", async () => {
  const { clone } = await load("engine/changes");
  const actor = { ["__proto__"]:{ hp:11 }, list:[,undefined,null,NaN,-0,Infinity,Symbol(),() => 1],
    none:undefined, private:Symbol(), fn:() => 1, zero:-0 };
  const snapshot = clone(actor);
  assert.deepEqual(snapshot,JSON.parse(JSON.stringify(actor)));
  assert.ok(Object.hasOwn(snapshot,"__proto__"));
  assert.equal(Object.getPrototypeOf(snapshot),Object.prototype);
  snapshot.__proto__.hp = 0;
  assert.equal(actor.__proto__.hp,11);
});
