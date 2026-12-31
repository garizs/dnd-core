import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

// PHB, с. 197. Критическое попадание при 0 хитов даёт два провала.
// После третьего провала наступает смерть, четвёртого поля нет.
for(const previous of [0,1,2])test("Критическое попадание при 0 хитов и провалах "+previous,()=>{
  const a=actor("a",{known:["spell:fire-bolt"]});
  const b=actor("b",{hp:0,maxHp:40,position:at(3),failed:previous});
  const w=arena(book,[a,b]);
  const result=play(w,{type:"use",actor:"a",skill:"spell:fire-bolt",targets:["b"]},
    q=>q.kind==="roll"?Array(q.count).fill(q.purpose==="attack"?20:2):respond(q));
  assert.equal(result.kind,"done",result.reason);
  const after=result.after.actors.b;
  assert.equal(after.failed,Math.min(3,previous+2));
  assert.equal(!!after.dead,previous>=1);
  assert.equal(result.notices.filter(n=>n.kind==="death").length,previous>=1?1:0);
});

// PHB, с. 197. По лежащему на нуле урон не меньше его максимума убивает сразу. Меряют весь урон, хоть часть и сняли временные хиты.
for (const [temp, faces, dead] of [[0, 5, false], [0, 10, true], [3, 10, true]])
  test(`Массовый урон при 0 хитов: выпало ${faces}, временных ${temp}`, () => {
    const a = actor("a", { known: ["spell:fire-bolt"] }), b = actor("b", { hp: 0, maxHp: 10, temp, position: at(3) });
    const result = play(arena(book, [a, b]), { type: "use", actor: "a", skill: "spell:fire-bolt", targets: ["b"] },
      q => q.kind === "roll" ? q.purpose === "attack" ? Array(q.count).fill(15) : Array(q.count).fill(faces) : respond(q));
    assert.equal(result.kind, "done", result.reason);
    const hurt = result.notices.filter(n => n.kind === "damage" && n.to === "b").reduce((sum, n) => sum + n.amount, 0);
    assert.equal(!!result.after.actors.b.dead, dead, "урон " + hurt);
    if (!dead) assert.equal(result.after.actors.b.failed, 1);
  });
