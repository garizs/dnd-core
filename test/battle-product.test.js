import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function run(w,command,answer=()=>undefined) {
  const result=play(w,command,q=>answer(q)??(q.kind==="roll"?Array(q.count).fill(2):respond(q)));
  assert.equal(result.kind,"done",JSON.stringify([result.reason,result.path.map(q=>q.title)]));
  w.state=result.after;
  return result;
}
const elapse=(w,minutes)=>run(w,{type:"manual",actor:"a",change:{op:"time",minutes}});
const next=w=>run(w,{type:"next",actor:w.state.clock.current});
const made=(w,id="a")=>cards(w,id).filter(c=>c.command.item && c.command.active);
test("Чудо-ягоды расходуются по одной, срок идёт у каждой партии отдельно",()=>{
  const a=actor("a",{known:["spell:goodberry"],slots:{1:2},hp:9,maxHp:30});
  const w=arena(book,[a]);
  const berries=()=>run(w,{type:"use",actor:"a",skill:"spell:goodberry",slot:1});
  berries();
  elapse(w,60); next(w); berries(); next(w);
  assert.equal(made(w).length,2);
  const [x,y]=made(w).map(c=>c.command);
  assert.notEqual(x.item,y.item);
  run(w,x);
  const u=()=>w.state.actors.a;
  assert.equal(u().items.find(i=>i.id===x.item).count,9);
  assert.equal(u().hp,10);
  assert.equal(u().turn.action,0);
  assert.equal(play(w,{...x,item:y.item},respond).kind,"invalid");
  elapse(w,23*60);
  assert.deepEqual(u().items.map(i=>i.id),[y.item]);
  elapse(w,60);
  assert.equal(u().items.length,0);
  assert.equal(made(w).length,0);
});
test("Шеф-повар даёт несколько порций, после последней исчезает и действие",()=>{
  const w=arena(book,[actor("a",{known:["skill:chef"]})]);
  run(w,{type:"use",actor:"a",skill:"skill:chef",part:2,outside:true});
  const portions=()=>w.state.actors.a.items[0]?.count;
  assert.equal(portions(),2);
  run(w,made(w)[0].command);
  assert.equal(portions(),1);
  assert.equal(w.state.actors.a.temp,2);
  next(w);
  run(w,made(w)[0].command);
  assert.equal(portions(),undefined);
  assert.equal(made(w).length,0);
});
test("Ледяной шар в руке взрывается один раз, при броске или через минуту",()=>{
  for(const launch of [false,true]){
    const w=arena(book,[actor("a",{known:["spell:freezing-sphere"],slots:{6:1},hp:100}), actor("b",{position:at(2),hp:100})]);
    run(w,{type:"use",actor:"a",skill:"spell:freezing-sphere",part:1,slot:6});
    assert.ok(made(w).some(c=>c.command.part===0));
    if(launch){
      next(w); next(w);
      run(w,{...made(w).find(c=>c.command.part===0).command,point:at(2)});
      assert.equal(w.state.actors.b.hp,80);
    }
    elapse(w,1);
    assert.equal(w.state.actors.b.hp,80);
    assert.equal(w.state.actors.a.items.length,0);
    assert.equal(made(w).length,0);
  }
});
test("Действие пушки исходит от её тела, цену платит изобретатель",()=>{
  const a=actor("a",{known:["skill:artillerist-eldritch-cannon","spell:mending"],level:3,
    build:{classes:{artificer:3},subclasses:["artillerist"]},
    items:[{id:"tools",name:"Резцы",ref:"tool:woodcarvers-tools",kind:"item",held:true,count:1}]});
  const w=arena(book,[a],{terrain:()=>["horizontal"]});
  run(w,{type:"use",actor:"a",skill:"skill:artillerist-eldritch-cannon",point:at(1)},q=>{
    if(q.kind==="choose"&&q.options.some(o=>o.id==="option:cannon-protector"))return ["option:cannon-protector"];
  });
  const cannon=Object.values(w.state.actors).find(t=>t.object);
  assert.ok(cannon);
  assert.equal(cannon.hp,15);
  assert.equal(cannon.ac,18);
  run(w,{type:"manual",actor:cannon.id,change:{op:"damage",n:7,damageType:"force"}});
  assert.ok(!cards(w,"a").some(c=>c.command.skill==="spell:mending"));
  const mend=cards(w,"a",true).find(c=>c.command.skill==="spell:mending");
  assert.ok(mend);
  const mended=run(w,{...mend.command,targets:[cannon.id]});
  assert.ok(mended.path.some(q=>q.kind==="roll" && q.count===2 && q.sides===6));
  assert.equal(w.state.actors[cannon.id].hp,12);
  const command=made(w).find(c=>c.command.part===1).command;
  assert.equal(command.by,"a");
  assert.equal(command.actor,cannon.id);
  next(w);
  run(w,command);
  assert.equal(w.state.actors.a.turn.action,0);
  assert.ok(!w.state.actors[cannon.id]);
});
test("Обычная починка не даёт оружию прибавок и не возвращает магию",()=>{
  const a=actor("a",{known:["spell:mending"]});
  const b=actor("b",{object:true,position:at(1),flags:["broken","broken"],items:[{id:"b",kind:"armor",
    name:"Щит",count:1,armor:{cat:"shield",base:2,dex:false,max:null,stealth:false,str:0}}]});
  const w=arena(book,[a,b]);
  const command={type:"use",actor:"a",skill:"spell:mending",outside:true,targets:["b"]};
  assert.equal(play(w,{...command,outside:false},respond).kind,"invalid");
  run(w,command,q=>q.kind==="choose"?["yes"]:undefined);
  assert.deepEqual(w.state.actors.b.flags,["broken"]);
  assert.equal(w.state.actors.b.items[0].armor.base,2);
  assert.ok(!w.state.actors.b.items[0].magic);
});
