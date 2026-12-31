import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, copy, monster } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function scene(distance,lights=new Set()) {
  const unit = monster(book.creatures.get("creature:shrieker"),"fungus","field",at(0));
  const other = actor("hidden-id",{position:at(distance),name:"Скрытое имя",hiddenFrom:[unit.id]});
  return arena(book,[other,unit],{ lighting:p=>lights.has(p.x) && p.y===0?"bright":"dark" });
}
function execute(w,command,accept=false) {
  const result = play(w,command,q=>q.kind==="reaction" && accept ? [q.options[0].id] : respond(q));
  assert.equal(result.kind,"done",result.reason);
  w.state=copy(result.after);
  return result.path;
}
const offers = path=>path.filter(q=>q.kind==="reaction" && q.who==="fungus");
const move = (w,x,accept)=>execute(w,{type:"move",actor:"hidden-id",to:at(x)},accept);
const start = w=>execute(w,{type:"start",actor:"hidden-id"});
const next = w=>execute(w,{type:"next",actor:w.state.clock.current});

test("Вход в радиус, отказ, повторное пересечение и затихание",()=>{
  const w=scene(7);
  assert.equal(offers(start(w)).length,0);
  const offered=offers(move(w,6));
  assert.equal(offered.length,1);
  assert.doesNotMatch(JSON.stringify(offered),/hidden-id|Скрытое имя/);
  assert.equal(offers(move(w,5)).length,0);
  assert.equal(offers(move(w,7)).length,0);
  assert.equal(offers(move(w,6,true)).length,1);
  assert.equal(w.state.actors.fungus.turn.reaction,0);
  assert.ok(w.state.active.some(a=>a.ref==="effect:mob:shriek"));
  const quiet=move(w,7);
  assert.ok(quiet.some(q=>q.kind==="roll" && q.count===1 && q.sides===4));
  assert.ok(w.state.active.some(a=>a.ref==="effect:mob:shriek-fading"));
  assert.ok(!w.state.active.some(a=>a.ref==="effect:mob:shriek"));
});

test("Яркий свет и приближение одновременно вызывают один вопрос до полного затишья",()=>{
  const lights=new Set([6]), w=scene(7,lights);
  assert.equal(offers(start(w)).length,1);
  assert.equal(offers(move(w,6)).length,0);
  lights.clear();
  assert.equal(offers(next(w)).length,0);
  assert.equal(offers(next(w)).length,0);
  assert.equal(offers(move(w,7)).length,0);
  lights.add(6);
  assert.equal(offers(next(w)).length,1);
  assert.equal(offers(next(w)).length,0);
});

test("Яркая часть заклинания касается радиуса, даже когда сам наблюдатель вне зоны",()=>{
  for (const x of [19,18]) {
    const w=scene(29);
    Object.assign(w.state.actors["hidden-id"],{known:["spell:daylight"],slots:{3:1},slotMax:{3:1}});
    assert.equal(offers(start(w)).length,0);
    const result=execute(w,{type:"use",actor:"hidden-id",skill:"spell:daylight",point:at(x),slot:3});
    assert.equal(offers(result).length,x===18?1:0);
    assert.equal(offers(next(w)).length,0);
  }
});
