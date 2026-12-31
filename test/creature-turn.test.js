// Правила 9.1–9.3 и 9.7. Серия теперь одно действие, журнал содержит каждый удар.
import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, cards, forecast, kit, openWorld, ref } from "../tools/battle/core.mjs";
import { act, card, decide, next, scene } from "./battle-mob.mjs";
import { play } from "../tools/battle/audit.mjs";

const skill=id=>"skill:mob:"+id;
const direct=(id,part=0)=>({type:"use",actor:"a",skill:id,part,targets:["b"]});
function blocked(w,cmd) {
  const before=structuredClone(w.state);
  assert.equal(play(w,cmd,decide).kind,"invalid",JSON.stringify(cmd));
  assert.deepEqual(w.state,before);
}
function sequence(w,part,hits,answer) {
  const skillId=w.state.actors.a.species;
  const cmd=card(w,skillId,part);
  assert.ok(!cmd.reason);
  const result=act(w,cmd.command,answer);
  assert.deepEqual(result.notices.filter(n=>n.kind==="use" && n.source.startsWith("skill:mob:")).map(n=>n.source),hits.map(skill));
  assert.equal(result.path.filter(q=>q.kind==="roll" && q.purpose==="attack").length,hits.length);
  assert.equal(w.state.actors.a.turn.action,0);
  blocked(w,cmd.command);
  for(const id of new Set(hits))blocked(w,direct(skill(id)));
  return result;
}
test("Ветеран тратит одно действие на два длинных меча и необязательный короткий",()=>{
  const w=scene("veteran",0);
  const two=["longsword","longsword"], three=[...two,"shortsword"];
  sequence(w,0,three);
  next(w);
  blocked(w,direct(skill("longsword")));
  next(w);
  sequence(w,0,two,q=>q.kind==="choose" && q.min===0?[]:undefined);
  sequence(scene("veteran",1),0,two);
});
test("Известная опись различает убранное, отсутствующее оружие и врождённое действие",()=>{
  const w=scene("veteran",2);
  w.state.actors.a.inventoryKnown=true;
  assert.ok(card(w,"creature:veteran").reason);
  blocked(w,direct("creature:veteran"));
  for(const change of [{held:false},{count:0,held:true}]) {
    Object.assign(w.state.actors.a.items[0],change);
    assert.ok(card(w,skill("heavy-crossbow")).reason);
    blocked(w,direct(skill("heavy-crossbow")));
  }
  const golem=scene("iron-golem");
  golem.state.actors.a.inventoryKnown=true;
  golem.state.actors.a.items=[];
  assert.ok(card(golem,"creature:iron-golem",0).reason);
  sequence(golem,1,["slam","slam"]);
  const noList=scene("scout",0);
  noList.state.actors.a.items=[];
  sequence(noList,1,["longbow","longbow"]);
});
test("Арбалет ветерана тратит всё действие и не открывает серию",()=>{
  const w=scene("veteran",2);
  blocked(w,direct("skill:absent"));
  const shot=act(w,direct(skill("heavy-crossbow")));
  assert.equal(shot.path.filter(q=>q.purpose==="attack").length,1);
  assert.equal(w.state.actors.a.turn.action,0);
  blocked(w,direct(skill("longsword")));
  blocked(w,direct("creature:veteran"));
});
test("Набор разведчика доступен только со своим оружием, смешать серии нельзя",()=>{
  for(const part of [0,1]){
    const w=scene("scout",part), id=part?"longbow":"shortsword";
    w.state.actors.a.inventoryKnown=true;
    const other=card(w,"creature:scout",1-part);
    const absent=skill(part?"shortsword":"longbow");
    assert.ok(card(w,absent).reason);
    blocked(w,direct(absent));
    assert.ok(other.reason);
    blocked(w,other.command);
    sequence(w,part,[id,id]);
    blocked(w,direct(skill("bite")));
  }
});
test("Ламия выбирает после когтей кинжал или одурманивающее касание",()=>{
  for(const [part,id] of ["dagger","intoxicating-touch"].entries()){
    const w=scene("lamia");
    sequence(w,part,["claws",id]);
    blocked(w,direct("creature:lamia",1-part));
  }
});
test("Железный голем выбирает любые две рукопашные атаки",()=>{
  for(const [part,hits] of [["slam","sword"],["slam","slam"],["sword","sword"],["sword","slam"]].entries())
    sequence(scene("iron-golem"),part,hits);
});
function recharge(w,n) {
  next(w);
  const r=next(w,q=>q.kind==="roll" && q.sides===6?[n]:undefined);
  return r.path.filter(q=>q.kind==="roll" && q.sides===6).length;
}
for(const name of ["hell-hound","young-brass-dragon"]) test(name+" восстанавливает все виды дыхания одним к6 на 5–6",()=>{
  const w=scene(name);
  const ids=(name==="hell-hound"?["fire"]:["sleep","fire"]).map(type=>skill(type+"-breath"));
  const breath=id=>({...card(w,id).command,direction:w.state.actors.b.position});
  assert.equal(recharge(w,1),0);
  const hit=act(w,breath(ids[0]));
  assert.ok(hit.path.some(q=>q.purpose==="save" && q.who==="b"));
  const pool=w.state.actors.a.stock["pool:mob:breaths"];
  assert.deepEqual([pool.used,pool.max,pool.recharge],[1,1,5]);
  assert.equal(recharge(w,4),1);
  for(const id of ids){
    assert.ok(card(w,id).reason);
    blocked(w,breath(id));
  }
  assert.equal(recharge(w,5),1);
  for(const id of ids)assert.ok(!card(w,id).reason);
  assert.equal(recharge(w,1),0);
  act(w,breath(ids.at(-1)));
  assert.equal(recharge(w,6),1);
});
test("Коатль тратит три применения Благословения отдельно от прочих заклинаний",()=>{
  const w=scene("couatl"), cmd=direct("creature:couatl",3);
  for(let i=1;i<=3;i++){
    act(w,cmd);
    const pool=w.state.actors.a.stock["pool:mob:couatl:bless"];
    assert.deepEqual([pool.max,pool.used,pool.renew],[3,i,"day"]);
    next(w); next(w);
  }
  blocked(w,cmd);
  assert.ok(card(w,cmd.skill,3).reason);
  assert.ok(cards(w,"a").some(c=>c.command.skill===cmd.skill && c.command.part>3 && !c.reason));
});
test("Уклонение героя и чудовища имеет одну цену и один срок",()=>{
  const dodge=ref(book.entries.find(e=>e.from?.everyone && e.act===kit.acts.dodge));
  for(const w of [scene("veteran"),arena(book,[actor("a"),actor("b",{position:at(1)})])]){
    const cmd=card(w,dodge).command;
    const result=act(w,cmd);
    assert.equal(w.state.actors.a.turn.action,0);
    assert.ok(result.after.active.some(e=>e.origin===dodge));
    blocked(w,cmd);
    next(w); next(w);
    assert.ok(!w.state.active.some(e=>e.origin===dodge));
  }
});
test("Тактика стаи требует живого дееспособного союзника у цели",()=>{
  for(const key of ["near","far","stunned","enemy","dead"]){
    const mate=actor("mate",{position:at(key==="far"?3:2),side:key==="enemy"?"b":"a",
      ...(key==="dead" && {dead:true,hp:0})});
    const w=scene("wolf",undefined,mate);
    if(key==="stunned")act(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:stunned",targets:["mate"]}});
    const cmd=direct(skill("bite"));
    const t=forecast(w,cmd).targets[0];
    assert.equal(!!t.adv,key==="near",key);
    const hidden=forecast(openWorld(w,["a"],["a","b"]),cmd);
    assert.equal(hidden.targets[0]?.chance??null,null);
    const result=act(w,cmd);
    assert.equal(result.path.find(q=>q.purpose==="attack").count,key==="near"?2:1,key);
  }
});
