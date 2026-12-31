import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, monster } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function run(w,command) {
  const spots=[at(-1,-1),at(-1,1),at(1,-1),at(1,1)];
  const result=play(w,command,q=>q.kind==="point"?spots.shift():q.kind==="roll"?Array(q.count).fill(2):respond(q));
  assert.equal(result.kind,"done",JSON.stringify([result.reason,result.path.map(q=>q.title)]));
  w.state=result.after;
  return result;
}
const elapse=(w,minutes)=>run(w,{type:"manual",actor:"a",change:{op:"time",minutes}});
const next=w=>run(w,{type:"next",actor:w.state.clock.current});
const ally=()=>actor("b",{side:"a",position:at(1),hp:100,pact:{level:2,max:2,left:0}});
const infection=w=>run(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:mob:aboleth-incubation",targets:["b"]}});
test("Короткий отдых от Дрёмы наступает за десять минут без лишнего часа",()=>{
  for(const broken of [true,false]) {
    const w=arena(book,[actor("a",{known:["spell:catnap"],slots:{3:1}}),ally()]);
    run(w,{type:"use",actor:"a",skill:"spell:catnap",targets:["b"],slot:3});
    elapse(w,9);
    assert.equal(w.state.actors.b.pact.left,0);
    assert.ok(w.state.active.some(a=>a.ref==="effect:catnap"));
    if(broken)run(w,{type:"manual",actor:"b",change:{op:"damage",n:1,damageType:"fire"}});
    elapse(w,1);
    assert.equal(w.state.clock.elapsed,600);
    assert.equal(w.state.actors.b.pact.left,broken?0:2);
    assert.equal(w.state.active.some(a=>a.ref==="effect:catnap-rested"),!broken);
    assert.ok(!w.state.active.some(a=>a.ref==="effect:catnap"));
  }
});
test("Каждая десятая минута болезни отсчитывается с конца инкубации",()=>{
  const w=arena(book,[actor("a"),ally()]);
  infection(w);
  elapse(w,20);
  assert.ok(w.state.active.some(a=>a.ref==="effect:mob:slimy-skin"));
  assert.equal(w.state.actors.b.hp,98);
  elapse(w,11);
  assert.equal(w.state.actors.b.hp,94);
  assert.equal(w.state.clock.elapsed,31*60);
});
test("Та же инкубация наступает после десяти обычных раундов",()=>{
  const w=arena(book,[actor("a"),ally()]);
  infection(w);
  for(let i=0;i<19;i++)next(w);
  assert.ok(!w.state.active.some(a=>a.ref==="effect:mob:slimy-skin"));
  next(w);
  assert.ok(w.state.active.some(a=>a.ref==="effect:mob:slimy-skin"));
});
test("Отложенный призыв использует один срок, существа остаются ещё на час",()=>{
  const w=arena(book,[monster(book.creatures.get("creature:vampire"),"a","ally",at(0)),ally()]);
  w.state.clock.night=true;
  const c=cards(w,"a").find(c=>c.name==="Дети ночи"&&!c.reason);
  assert.ok(c,JSON.stringify(cards(w,"a").map(c=>c.name)));
  run(w,c.command);
  next(w); next(w);
  assert.equal(Object.keys(w.state.actors).length,2);
  next(w); next(w);
  assert.equal(Object.keys(w.state.actors).length,6);
  elapse(w,59);
  assert.equal(Object.keys(w.state.actors).length,6);
  elapse(w,1);
  assert.equal(Object.keys(w.state.actors).length,2);
});
