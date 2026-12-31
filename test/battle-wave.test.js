import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, copy, load } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
const { straight }=await load("engine/arena");

const wall = x => ({ path:(a,b)=>straight(a,b)?.every(p=>p.x>=x) ? straight(a,b) : undefined });
const push=x=>({type:"manual", actor:"near", change:{op:"push",at:at(x)}});
test("Толчок мастера до стены, до другой фигуры и в занятую клетку",()=>{
  const w=arena(book,[actor("near",{position:at(5)}), actor("other",{position:at(7)})],wall(4));
  const first=play(w,push(2),respond);
  assert.equal(first.kind,"done",first.reason);
  w.state=first.after;
  assert.deepEqual(w.state.actors.near.position,at(4));
  for(const x of [2,4])assert.equal(play(w,push(x),respond).kind,"invalid");
  const second=play(w,push(9),respond);
  assert.equal(second.kind,"done",second.reason);
  assert.deepEqual(second.after.actors.near.position,at(6));
  assert.equal(second.after.actors.near.turn.moved,0);
  assert.equal(second.path.length,0);
});
function wave({nearFirst=true,wallAt=0,kept=false,oblique=false}={}) {
  const caster=actor("a",{side:"one",known:["spell:thunderwave"],position:at(7),slots:{1:1},spellDc:16});
  const near=actor("near",{position:at(6),hp:60});
  const far=actor("far",{position:at(5,oblique?1:0),hp:60});
  const w=arena(book,[caster,...nearFirst?[near,far]:[far,near]],wall(wallAt));
  const result=play(w,{type:"use",actor:"a",skill:"spell:thunderwave",slot:1,point:at(7),direction:at(6)},
    q=>q.kind==="roll"?Array(q.count).fill(q.purpose==="damage"?2:kept && q.who==="far"?20:1):respond(q));
  assert.equal(result.kind,"done",result.reason);
  assert.equal(result.path.filter(q=>q.kind==="roll" && q.purpose==="damage").length,1);
  assert.deepEqual(result.path.filter(q=>q.kind==="roll" && q.purpose==="save").map(q=>q.who),nearFirst?["near","far"]:["far","near"]);
  const a=result.after.actors;
  assert.equal(a.near.hp,56);
  assert.equal(a.far.hp,kept?58:56);
  return [copy(a.near.position),copy(a.far.position)];
}
for(const nearFirst of [true,false]) test("Волна, первым встал "+(nearFirst?"ближний":"дальний"),()=>{
  assert.deepEqual(wave({nearFirst}),[at(4),at(3)]);
  assert.deepEqual(wave({nearFirst,wallAt:4}),[at(5),at(4)]);
  assert.deepEqual(wave({nearFirst,kept:true}),[at(6),at(5)]);
});
test("Волна под углом 2 к 1 продолжает прямую, не идёт по диагонали",()=>{
  assert.deepEqual(wave({oblique:true}),[at(4),at(3,2)]);
});

import { combatant, next, act } from "./battle-mob.mjs";

for(const blocked of [false,true])test("Бормотание ведёт на запад до преграды"+(blocked?" в первой клетке":""),()=>{
  const w=arena(book,[combatant("gibbering-mouther",undefined,"m",3),actor("walker",{position:at(0)})],wall(blocked?0:-2));
  let k=0;
  const result=next(w,q=>{
    if(q.kind==="roll" && q.sides===8) return [++k===1?6:7];
    if(q.kind==="roll" && q.purpose==="save")return [1];
  });
  assert.equal(k,2);
  assert.equal(result.path.some(q=>q.kind==="point"),false);
  assert.deepEqual(w.state.actors.walker.position,at(blocked?0:-2));
  assert.equal(w.state.actors.walker.turn.moved,blocked?0:10);
});

test("Направление швырка выбирает владелец кракена",()=>{
  const w=arena(book,[combatant("kraken"),actor("b",{position:at(-1)})]);
  act(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:grappled",targets:["b"]}});
  const result=act(w,{type:"use",actor:"a",skill:"skill:mob:fling",targets:["b"],option:"1"},q=>q.kind==="point"?at(-1,8):undefined);
  assert.deepEqual(result.path.filter(q=>q.kind==="point").map(q=>[q.who,q.range]),[["a",60]]);
  assert.deepEqual(w.state.actors.b.position,at(-1,8));
  assert.equal(w.state.actors.b.turn.moved,0);
});

for (const save of [0,1,20])test("Преграда на четвёртой клетке броска "+(save?"· спасбросок "+save:"· стена"),()=>{
  const m=combatant("kraken"), b=actor("b",{position:at(-1),hp:100});
  const c=actor("c",{position:at(-5),hp:100});
  const w=arena(book,save ? [m,b,c] : [m,b],save ? {} : wall(-4));
  act(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:grappled",targets:["b"]}});
  const result=act(w,{type:"use",actor:"a",skill:"skill:mob:fling",targets:["b"],option:"1"},q=>{
    if(q.kind==="point")return at(-10);
    if(q.kind==="roll" && q.purpose==="save")return [save];
    if(q.kind==="roll" && q.purpose==="damage")return [2,4];
  });
  const {actors,active}=w.state;
  assert.deepEqual(actors.b.position,at(-4));
  assert.equal(actors.b.hp,save?100:94);
  if(save){
    assert.equal(actors.c.hp,save===1?94:100);
    assert.equal(active.some(e=>e.bearer==="c" && e.ref==="effect:prone"),save===1);
  }
  assert.equal(active.some(e=>e.bearer==="b" && e.ref==="effect:prone"),true);
  assert.equal(result.path.filter(q=>q.purpose==="save").length,save?1:0);
});

test("Скрытая преграда останавливает бросок и обнаруживается один раз",()=>{
  const w=arena(book,[combatant("kraken"),actor("b",{position:at(-1),hp:100})]);
  w.sites=[{key:"wall",at:at(-3),area:{s:"cells",size:5,cells:[at(-3)]},wall:true,hidden:true,rough:false,parts:{}}];
  act(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:grappled",targets:["b"]}});
  const result=act(w,{type:"use",actor:"a",skill:"skill:mob:fling",targets:["b"],option:"1"},q=>q.kind==="point"?at(-9):undefined);
  assert.deepEqual(w.state.actors.b.position,at(-2));
  assert.equal(w.state.actors.b.hp,99);
  assert.deepEqual(result.notices.filter(n=>n.kind==="reveal").map(n=>n.site),["wall"]);
});
