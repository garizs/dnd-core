import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, kit } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
const table=()=>arena(book,[actor("a",{hp:100,level:5,known:["spell:armor-of-agathys","spell:false-life"],slots:{1:2}}),actor("b",{hp:100,position:at(1)})]);
function act(w,c,choose=()=>undefined) {
  const result=play(w,{actor:"a",...c},q=>choose(q)??respond(q));
  assert.equal(result.kind,"done",result.reason);
  w.state=result.after;
  return result;
}
const cast=skill=>({type:"use",skill:"spell:"+skill,slot:1});
const hit=w=>act(w,{type:"attack",weapon:kit.acts.unarmedStrike.id,actor:"b",targets:["a"]});
test("Доспех Агатиса — холод отвечает на попадание, затем истекают оставшиеся хиты",()=>{
  const w=table();
  act(w,cast("armor-of-agathys"));
  assert.equal(w.state.actors.a.temp,5);
  act(w,{type:"next"});
  hit(w);
  assert.equal(w.state.actors.b.hp,95);
  assert.equal(w.state.actors.a.temp,4);
  act(w,{type:"manual",change:{op:"time",minutes:61}});
  assert.equal(w.state.actors.a.temp,0);
  assert.equal(w.state.actors.a.tempSource,undefined);
});
for(const keep of [false,true]) test("Новые временные хиты той же величины, оставить прежние — "+(keep?"да":"нет"),()=>{
  const w=table();
  act(w,cast("armor-of-agathys"));
  const original=w.state.active.find(a=>a.ref==="effect:armor-of-agathys");
  act(w,{type:"next"});
  act(w,{type:"next",actor:"b"});
  const reply=act(w,cast("false-life"),q=>q.kind==="roll"?Array(q.count).fill(1):
    q.kind==="choose" && q.options.some(o=>o.id==="keep")?[keep?"keep":"take"]:undefined);
  assert.ok(reply.path.some(q=>q.kind==="choose" && q.options.some(o=>o.id==="keep")));
  act(w,{type:"next"});
  hit(w);
  assert.equal(w.state.actors.b.hp,keep?95:100);
  act(w,{type:"manual",change:{op:"remove",key:original.key}});
  assert.equal(w.state.actors.a.temp,keep?0:4);
  act(w,{type:"manual",change:{op:"time",minutes:61}});
  assert.equal(w.state.actors.a.temp,0);
});
test("Симбиоз — запас выдаётся до наложения и связан именно с этим применением",()=>{
  const w=table();
  const a=w.state.actors.a;
  a.build={classes:{druid:5},subclasses:["spores"],learned:[]};
  a.known.push("skill:spores-symbiotic-entity");
  act(w,{type:"use",skill:"skill:spores-symbiotic-entity"});
  assert.equal(w.state.actors.a.temp,20);
  assert.ok(w.state.active.some(a=>a.ref==="effect:spores-symbiotic-entity"));
  act(w,{type:"manual",change:{op:"temp",n:20}});
  assert.ok(!w.state.active.some(a=>a.ref==="effect:spores-symbiotic-entity"));
});
