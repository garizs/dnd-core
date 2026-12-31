import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, load, openWorld, monster, cards } from "../tools/battle/core.mjs";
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
const {detachSource}=await load("engine/life");
const glyph="spell:glyph-of-warding";
function site(spell="fireball",slots={3:2},extra={}) {
  const a=actor("a",{known:[glyph,"spell:"+spell],slots,hp:60,spellDc:16,position:at(0),...extra});
  return arena(book,[a,actor("b",{hp:60,position:at(10)}),actor("c",{hp:60,position:at(9)})]);
}
const draw=(kind="spell",trigger="manual",slot=3)=>({
  type:"use",actor:"a",skill:glyph,slot,outside:true,point:at(1),
  picks:{"choice:glyph-of-warding":["option:glyph-"+kind],"choice:glyph-of-warding-trigger":["option:glyph-"+trigger],
    "choice:glyph-of-warding-damage":["damage:fire"]},
});
const trigger=(w,actor="b",key=w.state.active[0].key)=>({type:"manual",actor,change:{op:"trigger",key}});
test("Хранение · два заклинания оплачены при начертании, область вокруг читающего, однократно",()=>{
  const w=site();
  run(w,draw());
  assert.equal(w.state.actors.a.slots[3],0);
  assert.equal(w.state.actors.b.hp,60);
  assert.equal(w.state.active.length,1);
  const z=w.state.active[0];
  assert.equal(z.stored.spell,"spell:fireball");
  assert.equal(z.stored.dc,16);
  assert.equal(z.hidden,true);
  assert.equal(openWorld(w,["b"]).state.active.length,0);
  const cmd=trigger(w);
  run(w,cmd);
  assert.equal(w.state.active.length,0);
  assert.deepEqual(["a","b","c"].map(id=>w.state.actors[id].hp),[60,44,44]);
  assert.equal(play(w,cmd,respond).kind,"invalid");
});
test("Нет второй ячейки или известного заклинания · не берём ни цену, ни материал",()=>{
  for (const w of [site("fireball",{3:1,4:1}),site("fireball",{3:2},{known:[glyph]})]) {
    const before=structuredClone(w.state);
    assert.equal(play(w,draw(),respond).kind,"invalid");
    assert.deepEqual(w.state,before);
  }
});
test("Взрывные руны · центр у знака, не у далёкого читателя",()=>{
  const w=site();
  run(w,draw("runes"));
  assert.equal(w.state.actors.a.slots[3],1);
  run(w,trigger(w));
  assert.deepEqual(["a","b","c"].map(id=>w.state.actors[id].hp),[50,60,60]);
  assert.equal(w.state.active.length,0);
});
test("После удаления создателя сохраняются Сл и выбранный вариант, концентрация не требуется",()=>{
  const w=site("web",{2:1,3:1});
  run(w,draw(),q=>q.title==="Заклинание"?["spell:web/1"]:undefined);
  w.state=detachSource(w.state,"a",book);
  assert.deepEqual(w.state.clock.order,["b","c"]);
  assert.deepEqual(Object.keys(openWorld(w,["b"]).state.actors),["b","c"]);
  run(w,trigger(w));
  const [z]=w.state.active;
  assert.equal(z.ref,"zone:web-layer");
  assert.equal(z.focus,undefined);
  assert.equal(z.dc,16);
  assert.deepEqual(z.at,at(10));
  assert.equal(z.expiry[0].rounds,600);
});

test("Кто наступил · зверь проходит, гуманоид активирует, свои тоже в радиусе",()=>{
  const w=site();
  w.state.actors.b.type="beast";
  w.state.actors.b.position=at(4);
  w.state.actors.c.position=at(4,1);
  run(w,draw("runes","humanoid"));
  const cmd=trigger(w);
  assert.equal(play(w,cmd,respond).kind,"invalid");
  next(w);
  run(w,{type:"move",actor:"b",to:at(1)});
  assert.equal(w.state.active.length,1);
  next(w);
  run(w,{type:"move",actor:"c",to:at(2)});
  assert.equal(w.state.active.length,0);
  assert.deepEqual(["a","b","c"].map(id=>w.state.actors[id].hp),[50,50,50]);
});
test("Ушел автор · следующее заклинание не бьёт от его имени по нему же",()=>{
  const w=site();
  run(w,draw());
  w.state=detachSource(w.state,"a",book);
  const ghost=w.state.active[0].source;
  assert.equal(play(w,trigger(w,ghost),respond).kind,"invalid");
  run(w,trigger(w));
  assert.deepEqual(Object.keys(w.state.actors),["b","c"]);
  assert.deepEqual(["b","c"].map(id=>w.state.actors[id].hp),[44,44]);
});
test("Предосторожность · статуэтка остаётся у владельца, лечение применяется только при условии",()=>{
  const spell="spell:contingency";
  const w=site("cure-wounds",{1:1,6:1},{hp:9,maxHp:23,known:[spell,"spell:cure-wounds"], inventoryKnown:true,
    items:[{id:"statue",ref:"item:statue",count:1,name:"Статуэтка",gold:1500,materials:[spell]}]});
  run(w,{type:"use",actor:"a",skill:spell,outside:true,slot:6});
  assert.equal(w.state.actors.a.hp,9);
  assert.equal(w.state.active[0].item,"statue");
  assert.equal(w.state.actors.a.items[0].count,1);
  assert.equal(play(w,trigger(w,"b"),respond).kind,"invalid");
  run(w,trigger(w,"a"));
  assert.equal(w.state.actors.a.hp,11);
  assert.equal(w.state.active.length,0);
});
test("Выбранное состояние действует после перезапуска, срок без концентрации",()=>{
  const w=site("blindness-deafness",{2:1,3:1});
  run(w,draw(),q=>q.title==="Заклинание"?["spell:blindness-deafness/1"]:undefined);
  run(w,trigger(w));
  const [z]=w.state.active;
  assert.equal(z.bearer,"b");
  assert.match(z.ref,/deafened$/);
  assert.equal(z.expiry[0].rounds,10);
});
test("Один и тот же знак на месте дважды · чтение по номеру не запускает соседний",()=>{
  const w=site();
  run(w,draw("runes")); run(w,draw("runes"));
  const keys=w.state.active.map(a=>a.key);
  run(w,trigger(w));
  assert.deepEqual(w.state.active.map(a=>a.key),keys.slice(1));
  assert.equal(w.state.actors.a.hp,50);
});
test("Состояние от вложенного однократного заклинания · неподходящая цель погашает знак",()=>{
  const w=site("hold-person",{2:1,3:1});
  run(w,draw());
  w.state.actors.b.type="beast";
  run(w,trigger(w));
  assert.equal(w.state.active.length,0);
});

test("Передача жизни после ухода · нет жертвы, не лечим за счёт пустого источника",()=>{
  const w=site("life-transference");
  w.state.actors.b.hp=31;
  run(w,draw());
  w.state=detachSource(w.state,"a",book);
  const result=run(w,trigger(w));
  assert.equal(w.state.actors.b.hp,31);
  assert.equal(w.state.active.length,0);
  assert.ok(result.notices.some(n=>n.gm && n.name==="Передача жизни"));
});
test("Предмет со знаком унесли дальше десяти футов от исходной точки",()=>{
  const w=site();
  const u=w.state.actors.b; u.object=true; u.position=at(1);
  const cmd=draw("runes"); delete cmd.point;
  run(w,{...cmd,targets:["b"]});
  assert.equal(w.state.active[0].follows,"b");
  w.state.actors.b.position=at(3);
  elapse(w,1);
  assert.equal(w.state.active.length,1);
  w.state.actors.b.position=at(4);
  elapse(w,1);
  assert.equal(w.state.active.length,0);
});
test("Враждебная группа · выбор вида у мастера один раз, приказ атаковать только нарушителя",()=>{
  const w=site("summon-lesser-demons");
  run(w,draw(),q=>q.options?.some(v=>v.id==="option:demons-no-circle")?["option:demons-no-circle"]:undefined);
  let count=0, n=0;
  run(w,trigger(w),q=>{
    if (q.options?.some(v=>v.id==="creature:quasit")) {
      assert.equal(q.who,"gm"); count++;
      return ["creature:quasit"];
    }
    if (q.kind==="point") return at(10,++n===1?-1:1);
  });
  assert.equal(count,1);
  const minions=w.state.active.filter(a=>a.kind==="being");
  assert.equal(minions.length,2);
  assert.ok(minions.every(a=>a.quarry==="b" && a.under==="gm" && !a.focus));
  next(w);next(w);next(w);
  const u=minions[0].bearer;
  assert.equal(w.state.clock.current,u);
  for(const name of ["Испуг","Когти"]) {
    const action=cards(w,u).find(c=>c.name===name && !c.reason);
    assert.ok(action, name);
    const cmd={...action.command,targets:["c"]};
    assert.equal(play(w,cmd,respond).kind,"invalid");
    assert.equal(play(w,{...cmd,targets:["b"]},respond).kind,"done");
  }
});
test("Божественное оружие · удар по читающему, включая автора",()=>{
  const w=site("spiritual-weapon",{2:1,3:1});
  run(w,draw());
  run(w,trigger(w,"a"),q=>q.purpose==="attack"?Array(q.count).fill(15):undefined);
  assert.equal(w.state.actors.a.hp,58);
  assert.equal(w.state.active[0].ref,"zone:spiritual-weapon");
});
test("Страж-щит принимает входящее заклинание, сам выбирает следующую цель",()=>{
  const spell="spell:blindness-deafness";
  const a=actor("a",{known:[spell],slots:{2:1}});
  const g=monster(book.creatures.get("creature:shield-guardian"),"g","a",at(1));
  g.summonedBy="a";
  const w=arena(book,[a,g,actor("b",{position:at(4)})]);
  run(w,{type:"use",actor:"a",skill:spell,part:1,targets:["g"]},q=>q.options?.some(o=>o.name==="Сохранить заклинание")?["0"]:undefined);
  const [mark]=w.state.active;
  assert.equal(mark?.stored?.part,1);
  assert.equal(w.state.active.length,1);
  next(w);
  const release=cards(w,"g").find(c=>c.command.active===mark.key && !c.reason);
  assert.ok(release);
  run(w,release.command);
  assert.equal(w.state.actors.a.slots[2],0);
  assert.equal(w.state.active[0].bearer,"b");
  assert.match(w.state.active[0].ref,/deafened$/);
});

test("Страж веры из знака · встал рядом, ранит от движения однократно за ход, 60 урона гасят область",()=>{
  const w=site("guardian-of-faith",{4:2});
  w.state.actors.b.hp=w.state.actors.b.maxHp=90;
  run(w,draw("spell","manual",4));
  run(w,trigger(w));
  const [z]=w.state.active;
  assert.equal(z.ref,"zone:guardian-of-faith");
  assert.notDeepEqual(z.at,at(10));
  assert.equal(w.state.actors.b.hp,90);
  next(w);
  for(let i=1;i<=3;i++){
    const step=to=>run(w,{type:"move",actor:"b",to});
    const free=[at(11),at(10,1),at(10,-1)].find(p=>!w.map.contains(z.area,z.at,p));
    assert.ok(free);
    step(free); step(at(10));
    assert.equal(w.state.actors.b.hp,90-20*i);
    if(i<3) { assert.equal(w.state.active[0].total,20*i); next(w);next(w);next(w); }
  }
  assert.equal(w.state.active.length,0);
});
test("Выбранный кулак · четыре к8 по нарушителю, исходный выбор повторно не спрашивается",()=>{
  const w=site("arcane-hand",{5:2});
  run(w,draw("spell","manual",5),q=>q.options?.some(o=>o.id==="option:arcane-hand-fist")?["option:arcane-hand-fist"]:undefined);
  const response=run(w,trigger(w),q=>q.purpose==="attack"?Array(q.count).fill(15):undefined);
  assert.equal(response.path.filter(q=>q.kind==="choose").length,0);
  assert.equal(w.state.actors.b.hp,52);
  assert.equal(w.state.actors.c.hp,60);
  assert.ok(w.state.active.some(z=>z.ref==="zone:arcane-hand"));
  elapse(w,1);
  assert.equal(w.state.active.length,0);
});
test("Земляная хватка · создаёт зону и держит ровно до конца заклинания",()=>{
  const w=site("maximilians-earthen-grasp",{2:1,3:1});
  w.map.terrain=()=>["ground"];
  run(w,draw());run(w,trigger(w));
  assert.equal(w.state.actors.b.hp,56);
  const [z,h]=w.state.active;
  assert.equal(h.parent,z.key);
  assert.equal(h.bearer,"b");
  assert.equal(h.expiry[0].rounds,10);
  elapse(w,1);
  assert.equal(w.state.active.length,0);
});
test("Заклинание одной цели проверяет допустимость выбранного облика при срабатывании",()=>{
  for (const level of [1,6]){
    const w=site("polymorph",{4:2});
    w.state.actors.b.level=level;
    run(w,draw("spell","manual",4),q=>q.options?.some(o=>o.id==="creature:brown-bear")?["creature:polar-bear"]:undefined);
    run(w,trigger(w));
    assert.equal(w.state.actors.b.species,level<2 ? undefined : "creature:polar-bear");
    assert.equal(w.state.active.length,level<2?0:1);
  }
});

test("Первый раз за заклинание · два пациента за одно применение и ещё одно применение",()=>{
  const healing="spell:mass-healing-word";
  const w=site("mass-healing-word",{3:2},{known:[healing,"skill:blessed-healer"],hp:15,maxHp:60});
  w.state.actors.b.hp=w.state.actors.c.hp=30;
  for(let i=1;i<=2;i++){
    run(w,{type:"use",actor:"a",skill:healing,targets:["b","c"]});
    assert.equal(w.state.actors.a.hp,15+5*i);
    assert.deepEqual(["b","c"].map(id=>w.state.actors[id].hp),[30+i*2,30+i*2]);
    next(w);next(w);next(w);
  }
});
