import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, copy, kit, monster, ref } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

const action = book.entries.find(e=>e.act===kit.acts.ready);
const prepare = {type:"use",actor:"a",skill:ref(action)};
const holding = w=>w.state.active.find(a=>a.ready);
const release = w=>cards(w,"a").find(c=>c.name==="Сейчас");
const magic="Волшебная стрела";

function world(x=2,npc) {
  const owner=npc?monster(book.creatures.get("creature:"+npc),"a","ally",at(0)):
    actor("a",{known:["spell:magic-missile"],slots:{1:1},position:at(0),side:"ally"});
  const b=actor("b",{side:"enemy",position:at(x),hp:100,maxHp:100});
  return arena(book,[owner,b],{lighting:()=>"dark"});
}
function run(w,c,answer=()=>undefined) {
  const result=play(w,c,q=>answer(q)??respond(q));
  assert.equal(result.kind,"done",JSON.stringify([result.reason,result.path.map(q=>q.title)]));
  w.state=copy(result.after);
  return result.path;
}
function hold(w,when,name) {
  const qs=run(w,prepare,q=>{
    if (q.kind!=="choose") return;
    if (q.title==="Подготовить") {
      const chosen=q.options.find(o=>o.name===name);
      assert.ok(chosen,JSON.stringify(q.options.map(o=>o.name)));
      return [chosen.id];
    }
    if (q.title==="Повод") return [when];
    if (q.title==="Следить") return ["any"];
  });
  assert.ok(!qs.some(q=>q.kind==="target"));
  assert.equal(w.state.actors.a.turn.action,0);
  assert.equal(w.state.actors.a.turn.reaction,1);
  assert.equal(holding(w)?.ready.when,when);
}
function accept(q) {
  if (q.kind==="reaction" && q.options[0]?.id==="release") return ["release"];
  if (q.kind==="target")return Array(q.max).fill("b");
  if (q.kind==="roll")return Array(q.count).fill(q.purpose==="attack"?19:2);
}
const next=w=>run(w,{type:"next",actor:w.state.clock.current});
const move=(w,x,yes)=>run(w,{type:"move",actor:"b",to:at(x)},yes?accept:undefined);
const offers=path=>path.filter(q=>q.kind==="reaction"&&q.options.some(o=>o.id==="release"));

for(const npc of [undefined,"mage"])test("Заклинание и реакция оплачены в разное время · "+(npc??"герой"),()=>{
  const w=world(4,npc), slots=w.state.actors.a.slots[1];
  hold(w,"step",magic);
  assert.equal(w.state.actors.a.slots[1],slots-1);
  assert.ok(w.state.actors.a.focus);
  next(w);
  const path=move(w,2,true);
  assert.equal(offers(path).length,1);
  assert.equal(w.state.actors.b.hp,91);
  assert.equal(w.state.actors.a.slots[1],slots-1);
  assert.equal(w.state.actors.a.turn.reaction,0);
  assert.ok(!holding(w));
  assert.ok(!w.state.actors.a.focus);
});

test("Отказ один раз за путь, ячейка не возвращается на следующем ходу",()=>{
  const w=world(5);
  hold(w,"nearer",magic);
  next(w);
  assert.equal(offers(move(w,2)).length,1);
  assert.equal(offers(move(w,4)).length,0);
  assert.ok(holding(w));
  assert.equal(release(w),undefined);
  next(w);
  assert.ok(!holding(w));
  assert.equal(w.state.actors.a.slots[1],0);
  assert.ok(!w.state.actors.a.focus);
});

test("Ручной выпуск и потеря концентрации",()=>{
  for(const lost of [true,false]) {
    const w=world(4);
    hold(w,"manual",magic);
    next(w);
    assert.ok(release(w));
    if (lost) run(w,{type:"dropFocus",actor:"a"});
    else run(w,release(w).command,accept);
    assert.ok(!release(w)&&!holding(w));
    assert.equal(w.state.actors.b.hp,lost?100:91);
    assert.equal(w.state.actors.a.turn.reaction,lost?1:0);
  }
});

// PHB 107, 193. Заклинание подготовлено ячейкой договора: второй раз при ответе её не ищут.
test("Подготовленное ячейкой договора заклинание выпускается", () => {
  const w=world(4), a=w.state.actors.a;
  a.slots={}; a.pact={level:1,max:1,left:1};
  hold(w,"step",magic);
  assert.equal(w.state.actors.a.pact.left,0);
  next(w);
  assert.equal(offers(move(w,2,true)).length,1);
  assert.equal(w.state.actors.b.hp,91);
});
