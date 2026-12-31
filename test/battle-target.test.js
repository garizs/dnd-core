import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, copy } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

const weapon = "spell:spiritual-weapon";
const scene = () => arena(book,[
  actor("a",{hp:60,known:[weapon],slots:{2:1},casting:"wis",spellAttack:8,scores:{wis:18},position:at(0)}),
  actor("b",{hp:60,ac:12,position:at(5,4)}),
]);
function run(w,c,answer){
  const result=play(w,c,q=>answer?.(q)??respond(q));
  assert.equal(result.kind,"done",result.reason);
  w.state=copy(result.after);
  return result;
}
const cast={type:"use",actor:"a",skill:weapon,slot:2,point:at(5,3)};
test("Клинок выбирает цель у поставленной точки, затем у новой клетки",()=>{
  const w=scene();
  function choose(q){
    if(q.kind==="target"){
      assert.deepEqual(q.options.map(o=>o.id),["b"]);
      return ["b"];
    }
    if(q.kind==="roll")return Array(q.count).fill(q.purpose==="attack"?12:5);
  }
  const result=run(w,cast,choose);
  assert.ok(result.path.some(q=>q.kind==="target" && q.min===0));
  assert.deepEqual([w.state.actors.a.hp,w.state.actors.b.hp],[60,51]);
  assert.deepEqual(w.state.active.find(t=>t.kind==="zone").at,cast.point);
  for (const actor of ["a","b"]) run(w,{type:"next",actor});
  const card=cards(w,"a").find(c=>c.command.active && !c.reason);
  assert.ok(card);
  run(w,{...card.command,point:at(6,4)},choose);
  assert.deepEqual([w.state.actors.a.hp,w.state.actors.b.hp],[60,42]);
});
for (const point of [at(5,3),at(9)]) test("Можно поставить и не ударять · "+point.x,()=>{
  const w=scene();
  const r=run(w,{...cast,point},q=>q.kind==="target"?[]:undefined);
  assert.equal(r.path.some(q=>q.kind==="target"),point.x===5);
  assert.ok(!r.path.some(q=>q.kind==="roll"));
  assert.ok(w.state.active.some(a=>a.kind==="zone"));
  assert.equal(w.state.actors.a.slots[2],0);
});
test("Несколько дротиков дают один запрос Щита на каждую цель",()=>{
  for (const take of [false,true]) {
    const w=arena(book,[
      actor("a",{known:["spell:magic-missile"],slots:{1:1}}),
      actor("b",{hp:30,position:at(2),known:["spell:shield"],slots:{1:1}}),
      actor("c",{hp:30,position:at(3),known:["spell:shield"],slots:{1:1}}),
    ]);
    const r=run(w,{type:"use",actor:"a",skill:"spell:magic-missile",targets:["b","b","c"],slot:1},
      q=>q.kind==="reaction"?take && q.who==="b"?[q.options[0].id]:[]:undefined);
    assert.deepEqual(r.path.filter(q=>q.kind==="reaction").map(q=>q.who),["b","c"]);
    assert.equal(w.state.actors.b.hp,take?30:24);
    assert.equal(w.state.actors.c.hp,27);
  }
});
test("Инициатива с известной костью допускает Указание",()=>{
  const w=arena(book,[actor("a",{known:["spell:guidance"]}),actor("b",{position:at(1)})]);
  run(w,{type:"use",actor:"a",skill:"spell:guidance",targets:["a"]});
  const r=run(w,{type:"start",actor:"b",rolls:{a:{total:14,faces:[14]},b:{total:15,faces:[15]}}},
    q=>q.kind==="reaction"?[q.options[0].id]:q.kind==="roll"?[3]:undefined);
  assert.ok(r.path.some(q=>q.kind==="reaction" && q.who==="a"));
  assert.equal(w.state.clock.current,"a");
  assert.equal(w.state.actors.a.initiative,17);
});
