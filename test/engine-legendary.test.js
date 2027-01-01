import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, monster } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

/** MM 11. В конце чужого хода легендарное действие одно, поэтому и вопрос один. */
function after(x, { points = 3, hides, pick, type = "next" } = {}) {
  const dragon = monster(book.creatures.get("creature:adult-red-dragon"), "d", "foe", at(0));
  dragon.turn.legendary = points;
  const w = arena(book, [actor("a", { position: at(x), hp: 200, maxHp: 200, side: "party", ...(hides && { hiddenFrom: ["d"] }) }), actor("next", { position: at(30), side: "party" }), dragon]);
  const asked = [];
  const result = play(w, { type, actor: "a" }, q => {
    if (q.kind === "reaction" && q.who === "d") { asked.push(q); return q.options.filter(o => o.name === pick).map(o => o.id); }
    return q.kind === "point" ? at(0) : respond(q);
  });
  assert.equal(result.kind, "done", result.reason);
  return { asked, left: result.after.actors.d.turn.legendary, hp: result.after.actors.a.hp };
}
const offered = asked => asked.map(q => [q.title, ...q.options.map(o => o.name + " " + o.costs.find(c => c.kind === "legendary").count)]);

test("Рядом с драконом один вопрос: хвост за очко и крылья за два", () => {
  const { asked, left } = after(-1);
  assert.deepEqual(offered(asked), [["Легендарное действие", "Атака хвостом 1", "Атака крыльями 2"]]);
  assert.ok(asked[0].options.every(o => o.signs?.length), "Каждый ответ говорит, что он даёт");
  assert.equal(left, 3);
});
test("Мастер закончил бой: легендарного действия уже не предлагают", () => {
  assert.deepEqual(after(-1, { type: "stop" }).asked, []);
});
test("Выбранное платится своими очками, второго за тот же ход не предлагают", () => {
  const { asked, left, hp } = after(-1, { pick: "Атака крыльями" });
  assert.equal(asked.length, 1);
  assert.equal(left, 1);
  assert.ok(hp <= 200);
});
test("На что не хватает очков, того в вопросе нет", () => {
  assert.deepEqual(offered(after(-1, { points: 1 }).asked), [["Легендарное действие", "Атака хвостом 1"]]);
  assert.deepEqual(after(-1, { points: 0 }).asked, []);
});
test("Оглядеться предлагают, только пока кто-то прячется", () => {
  assert.ok(!offered(after(-20).asked).flat().some(o => /Обнаружение/.test(o)));
  assert.ok(offered(after(-20, { hides: true }).asked).flat().some(o => /Обнаружение/.test(o)));
});
