import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, monster } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function run(w,c,answer=()=>undefined) {
  const result=play(w,c,q=>answer(q)??respond(q));
  assert.equal(result.kind,"done",JSON.stringify([result.reason,result.path.map(q=>q.title)]));
  w.state=result.after;
  return result;
}
const next=w=>run(w,{type:"next",actor:w.state.clock.current});
const count=w=>w.state.active.find(a=>a.bearer==="a")?.stacks??0;
const use=(skill,targets)=>({type:"use",actor:"b",skill,targets});
function world(b) {
  const a=actor("a",{ac:18,hp:100,slots:{2:1},known:["spell:mirror-image"],position:at(0)});
  a.scores.dex=14;
  const w=arena(book,[a,b]);
  run(w,{type:"use",actor:"a",skill:"spell:mirror-image",slot:2});
  assert.equal(count(w),3);
  next(w);
  return w;
}
function dice(redirect,attack) {
  return q=>{
    if(q.kind!=="roll")return;
    return Array(q.count).fill(q.purpose==="attack"?attack:q.purpose==="damage"?2:redirect);
  };
}
test("У каждого из трёх лучей — своя цель, порог и отдельная атака",()=>{
  const w=world(actor("b",{known:["spell:scorching-ray"],slots:{2:1},position:at(3)}));
  const rolls=[6,8,11];
  const result=run(w,{...use("spell:scorching-ray",["a","a","a"]),slot:2},q=>{
    if(q.kind!=="roll")return;
    if(q.purpose==="attack")return [19];
    assert.equal(q.who,"a");
    return [rolls.shift()];
  });
  assert.deepEqual(rolls,[]);
  assert.equal(result.path.filter(q=>q.purpose==="attack").length,3);
  assert.equal(w.state.actors.a.hp,100);
  assert.equal(count(w),0);
});
test("Удар существа по двойнику сравнивается с КД 10 + ЛОВ",()=>{
  const w=world(monster(book.creatures.get("creature:goblin"),"b","foe",at(1)));
  const strike=()=>({...cards(w,"b").find(c=>c.name==="Скимитар")?.command,targets:["a"]});
  for(const [redirect,attack,remain] of [[6,7,3],[6,8,2],[7,8,2],[8,8,1],[10,8,1],[11,8,0]]){
    run(w,strike(),dice(redirect,attack));
    assert.equal(count(w),remain);
    assert.equal(w.state.actors.a.hp,100);
    next(w); next(w);
  }
  run(w,strike(),dice(1,19));
  assert.ok(w.state.actors.a.hp<100);
});
for(const sense of ["blindsight","truesight"])test("Двойники не действуют при особом чувстве · "+sense,()=>{
  const w=world(actor("b",{known:["spell:fire-bolt"],position:at(3),senses:{[sense]:30}}));
  const result=run(w,use("spell:fire-bolt",["a"]),dice(20,20));
  assert.equal(count(w),3);
  assert.ok(!result.path.some(q=>q.kind==="roll"&&q.who==="a"));
  assert.ok(w.state.actors.a.hp<100);
});
