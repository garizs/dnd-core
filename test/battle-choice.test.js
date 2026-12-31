import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, copy, gearOf, load, resolve, cards, openWorld, kit } from "../tools/battle/core.mjs";
import { act } from "./battle-mob.mjs";

const apply = (w,name,extra = {}) => act(w,{type:"manual",actor:"b",change:{op:"apply",targets:["a"],ref:"effect:"+name,...extra}});
const stillness = "skill:stillness-of-mind";
const status = (w,name) => w.state.active.some(a=>a.ref==="effect:"+name);
const published = w => openWorld(w,["a"],["a"]);
const canCalm = w => cards(published(w),"a").some(c=>c.command.skill===stillness && !c.reason);
function group(skill, more = {}) {
  return arena(book,[actor("a",{known:[skill],...more}),actor("b",{position:at(1)})]);
}

test("PHB 79. Выбор видимых состояний без секретных источников и сроков",()=>{
  const w=group(stillness);
  apply(w,"frightened",{hidden:true,rounds:51});
  assert.equal(canCalm(w),false);
  assert.equal(published(w).state.active.length,0);
  const visible=group(stillness);
  apply(visible,"frightened",{rounds:51});
  apply(visible,"charmed");
  apply(visible,"poisoned");
  assert.ok(canCalm(visible));
  for (const a of published(visible).state.active) {
    assert.notEqual(a.source,"b");
    assert.deepEqual(a.expiry,[]);
  }
  let answers=0;
  act(visible,{type:"use",actor:"a",skill:stillness},q=>{
    answers++;
    assert.equal(q.who,"a");
    assert.equal(q.options.length,2);
    return [q.options.find(o=>o.name===kit.conditions.charmed.name).id];
  });
  assert.equal(answers,1);
  assert.ok(!status(visible,"charmed"));
  assert.ok(status(visible,"poisoned"));
  assert.ok(status(visible,"frightened"));
});

test("PHB 84. Из испуга, очарования и яда пять единиц снимают только яд",()=>{
  const skill="skill:lay-on-hands";
  const w=group(skill,{stock:{"pool:lay-on-hands":{max:5,used:0,renew:"long"}}});
  apply(w,"frightened");
  apply(w,"charmed");
  apply(w,"poisoned");
  act(w,{type:"use",actor:"a",skill,part:1,targets:["a"]});
  assert.ok(!status(w,"poisoned"));
  assert.ok(status(w,"frightened") && status(w,"charmed"));
  assert.equal(w.state.actors.a.stock["pool:lay-on-hands"].used,5);
});
test("Знамения героя. При отказе от одного сохранённого числа предлагается второе",async()=>{
  const { heroPredictions } = await load("engine/heroPredictions");
  const w=group("skill:divination-portent");
  heroPredictions(w.state,"a",[{id:"divination-portent",max:2,used:0,portents:[{face:2,spent:false},{face:17,spent:false}]}]);
  const seen=[];
  const done=act(w,{type:"manual",actor:"a",change:{op:"check",targets:["a"],skill:"perception",dc:14}},q=>{
    if(q.kind==="reaction"){
      const face=Number(q.options[0].name.split(" · ").at(-1));
      seen.push(face);
      return face===17?[q.options[0].id]:[];
    }
  });
  assert.deepEqual(seen,[2,17]);
  assert.deepEqual(w.state.active.map(a=>a.power),[2]);
  assert.ok(done.notices.some(n=>n.kind==="check" && n.pass));
});

test("XGE 42. Два удара дают одну Технику пьяницы на весь Шквал",()=>{
  const skill="skill:flurry-of-blows";
  const items=copy(gearOf([{uid:"arm",baseId:"dagger",qty:1,equipped:true}],"a",{str:14,dex:14},["simple-weapons"]));
  const w=group(skill,{items,known:[skill,"skill:drunken-master-drunken-technique"],stock:{"pool:ki":{max:5,used:0,renew:"short"}}});
  w.state.actors.b.hp=w.state.actors.b.maxHp=80;
  act(w,{type:"attack",actor:"a",weapon:"arm",targets:["b"]});
  const done=act(w,{type:"use",actor:"a",skill},q=>q.options?[q.options[0].id]:undefined);
  assert.equal(done.notices.filter(n=>n.kind==="hit"||n.kind==="miss").length,2);
  assert.equal(w.state.active.filter(a=>a.ref==="effect:drunken-technique").length,1);
});

test("PHB 84. За пределами касания не предлагаем выбрать цену",()=>{
  const skill="skill:lay-on-hands";
  const w=group(skill,{stock:{"pool:lay-on-hands":{max:60,used:0,renew:"long"}}});
  w.state.actors.b.position=at(2);
  const result=resolve(w,{type:"use",actor:"a",skill,part:1,targets:["b"]},{});
  assert.equal(result.kind,"invalid");
  assert.equal(result.code,"range");
  assert.equal(w.state.actors.a.stock["pool:lay-on-hands"].used,0);
});

test("TCE 50–51. Исцеляющая рука снимает слепоту только с Прикосновением целителя",()=>{
  const skill="skill:mercy-hand-of-healing";
  for(const tuned of [false,true]){
    const known=tuned?[skill,"skill:mercy-physicians-touch"]:[skill];
    const w=group(skill,{known, hp:5,maxHp:20,build:{classes:{monk:6}},stock:{"pool:ki":{max:6,used:0,renew:"short"}}});
    apply(w,"blinded");
    act(w,{type:"use",actor:"a",skill,targets:["a"]},q=>{
      if(q.kind==="choose") return [q.options.find(o=>o.name==="Состояние").id];
    });
    assert.equal(status(w,"blinded"),!tuned);
    assert.ok(w.state.actors.a.hp>5);
    assert.equal(w.state.actors.a.stock["pool:ki"].used,1);
  }
});
