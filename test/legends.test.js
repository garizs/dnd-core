// Правила 9.3–9.6 и 9.9. Легендарные действия происходят на границе ходов.
import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, load } from "../tools/battle/core.mjs";
import { act, combatant, next } from "./battle-mob.mjs";
const {lairPlace,lairRound,lairTired,spendLair}=await load("creatureTurn");
const unit=(id,x,y=0)=>actor(id,{position:at(x,y),hp:200,ac:10});
function setup(kind) {
  const m=combatant(kind,undefined,"m",1);
  return arena(book,[unit("a",0),unit("b",0,1),unit("c",0,-1),m]);
}
const pick=(title,more=()=>{})=>q=>{
  // Все варианты приходят одним вопросом.
  const o=q.kind==="reaction" && q.who==="m" && q.options.find(o=>o.name===title || q.title===title);
  return o ? [o.id] : more(q);
};
const info=kind=>book.creatures.get("creature:"+kind).card.legendary.parts;
const cost=p=>p.cost.find(c=>c.c==="legendary").n;

test("Крылья позволяют лететь на половину текущей скорости, ходьба её не заменяет",()=>{
  for(const fly of [80,60,30,0]){
    const w=setup("adult-red-dragon");
    w.state.actors.m.speed={walk:40,fly};
    const r=next(w,pick("Атака крыльями",q=>q.kind==="point"?at(1+fly/10):undefined));
    assert.deepEqual(r.path.filter(q=>q.kind==="point").map(q=>q.range),fly?[fly/2]:[]);
    assert.equal(w.state.actors.m.position.x,1+fly/10);
    assert.equal(w.state.actors.m.turn.moved,0);
    assert.equal(w.state.actors.m.turn.legendary,1);
  }
});
test("Хвост красного дракона за одно очко, исход определяет обычное действие",()=>{
  const row=info("adult-red-dragon");
  assert.deepEqual(row.map(cost),[1,1,2]);
  const w=setup("adult-red-dragon");
  const r=next(w,pick("Атака хвостом"));
  assert.equal(w.state.actors.m.turn.legendary,2);
  assert.equal(w.state.actors.m.turn.action,1);
  assert.ok(r.notices.some(n=>n.kind==="use" && n.name==="Атака хвостом"));
  assert.ok(r.notices.some(n=>n.kind==="use" && n.source==="skill:mob:tail"));
  assert.ok(r.notices.some(n=>n.kind==="hit" && n.actor==="m" && n.to==="b"));
});
test("Цена и варианты легендарного действия, заклинания и заговоры",()=>{
  const legendary=[...book.creatures.values()].filter(t=>t.card?.legendary);
  for(const t of legendary) for(const p of t.card.legendary.parts){
    assert.ok(cost(p)>=1 && cost(p)<=3,t.species);
    assert.ok([p.on].flat().some(e=>e.at==="turnEnd" && e.by.id==="other"));
  }
  const moves=info("kraken").flatMap(p=>p.do.filter(d=>d.do==="again").flatMap(d=>d.what.map(x=>x.id)));
  assert.ok(moves.includes("mob:tentacle") && moves.includes("mob:fling"));
  for(const id of ["lich","gynosphinx"]){
    const w=setup(id);
    w.state.actors.b.languages=w.state.actors.m.languages.slice(0,1);
    const r=next(w,q=>{
      if(q.kind==="point")return at(-2);
      const own=q.kind==="reaction" && q.who==="m" && q.options.find(o=>/Заговор|[зЗ]аклинани/.test(o.name));
      if(own)return [own.id];
      if(q.kind==="choose" && q.options.some(o=>o.name==="Луч холода" || o.name==="Тьма"))
        return [q.options.find(o=>o.name==="Луч холода" || o.name==="Тьма").id];
    });
    const spells=r.path.find(q=>q.kind==="choose" && q.options.length>=2);
    assert.ok(spells,id);
    if(id==="lich"){
      assert.deepEqual(spells.options.map(o=>o.name).sort(),["Волшебная рука","Луч холода"].sort());
      const list=book.creatures.get("creature:lich").card.spells[0].parts;
      assert.deepEqual(list.slice(0,3).map(p=>p.name),["Волшебная рука","Фокусы","Луч холода"]);
      assert.equal(book.get("spell:prestidigitation").use,"card");
    }
    else {
      assert.ok(spells.options.length>5);
      assert.equal(w.state.actors.m.slots[2],r.before.actors.m.slots[2]-1);
    }
    assert.equal(w.state.actors.m.turn.action,1);
  }
});
test("Пыль до конца следующего хода каждой цели, даже если её ход уже закончился",()=>{
  const w=setup("mummy-lord"), targets=()=>w.state.active.filter(e=>e.ref==="effect:blinded").map(e=>e.bearer).sort();
  next(w,pick("Ослепляющая пыль"));
  assert.deepEqual(targets(),["a","b","c"]);
  next(w);assert.deepEqual(targets(),["a","c"]);
  next(w);assert.deepEqual(targets(),["a"]);
  next(w);assert.deepEqual(targets(),["a"]);
  next(w);assert.deepEqual(targets(),[]);
});
test("Слово, взор мумии, щит единорога до конца хода источника, взгляд лича на минуту",()=>{
  for(const [kind,title,ref,choice] of [
    ["mummy-lord","Богохульное слово","effect:stunned"],
    ["mummy-lord","Атака","effect:frightened","Ужасающий взор"],
    ["unicorn","Мерцающий щит","effect:mob:unicorn-shield"],
    ["lich","Пугающий взгляд","effect:mob:lich-fear"],
  ]){
    const w=setup(kind);
    next(w,pick(title,q=>q.kind==="choose" && choice ? [q.options.find(o=>o.name===choice).id]:undefined));
    const live=()=>w.state.active.find(e=>e.ref===ref && e.source==="m");
    assert.ok(live(),title);
    if(kind==="lich") {
      assert.equal(live().expiry[0].rounds,10);
    } else {
      next(w);next(w);
      assert.ok(live(),title);
      next(w);
      assert.ok(!live(),title);
    }
  }
});
test("Легендарные очки возвращаются в начале хода дракона, потраченное сопротивление сохраняется",()=>{
  const w=setup("adult-red-dragon");
  const m=()=>w.state.actors.m;
  act(w,{type:"manual",actor:"m",change:{op:"check",save:"dex",dc:30,targets:["m"]}},pick("Легендарное сопротивление"));
  const charges=()=>Object.values(m().stock).filter(s=>s.renew==="day" && s.max===3).map(s=>s.used);
  assert.deepEqual(charges(),[1]);
  next(w,pick("Атака хвостом"));
  next(w,pick("Атака крыльями",q=>q.kind==="point"?q.from:undefined));
  assert.equal(m().turn.legendary,0);
  assert.equal(m().turn.reaction,1);
  const end=next(w);
  assert.ok(!end.path.some(q=>q.kind==="reaction" && q.who==="m"));
  assert.equal(m().turn.legendary,3);
  assert.deepEqual(charges(),[1]);
});

test('Логово: на счёте 20, при ничьей последним, раз за раунд', () => {
  const order = ['a', 'b', 'c', 'd'], place = lairPlace(order, { a: 23, b: 20, c: 12 });
  assert.equal(place, 2);
  assert.deepEqual([lairRound(place, 0, 1, 1, false), lairRound(place, 1, 2, 1, false), lairRound(place, 2, 3, 1, false), lairRound(place, 3, 0, 2, true)], [undefined, 1, undefined, undefined]);
  // Все медленнее: раунд начинается с логова. Все быстрее: им кончается.
  assert.deepEqual([lairPlace(order, {}), lairRound(0, null, 0, 1, false), lairRound(0, 3, 0, 2, true)], [0, 1, 2]);
  assert.deepEqual([lairRound(4, 3, 0, 2, true), lairRound(4, null, 0, 1, false)], [1, undefined]);
  // Упавших пропускают: счёт 20 всё равно проходит один раз.
  assert.deepEqual([lairRound(place, 0, 3, 1, false), lairRound(place, 1, 0, 2, true)], [1, 1]);
  const spent = spendLair(undefined, 3, 'magma');
  assert.deepEqual([lairTired(spent, 4, 'magma'), lairTired(spent, 4, 'gas'), lairTired(spent, 5, 'magma')], [true, false, false]);
});


function strike(defender, mode="melee", type="slashing", spent=false) {
  const a=actor("a",{hp:80,scores:{str:16,dex:16,con:10,int:10,wis:10,cha:10},items:[
    {id:"arm",kind:"weapon",name:"Оружие",held:true,count:1,weapon:{
      id:"arm",name:"Оружие",mode,tags:["weapon",mode+"Weapon"],props:[],range:mode==="melee"?5:60,
      proficient:true,ability:"str",damage:type,dice:[1,8]}}]});
  const m=combatant(defender,undefined,"m",mode==="melee"?1:5);
  if(spent)m.turn.reaction=0;
  return arena(book,[a,m]);
}
const attack={type:"attack",actor:"a",weapon:"arm",targets:["m"]};
test("Коатль расходует три Щита за день и реакцию каждого хода",()=>{
  const w=strike("couatl");
  for(let i=0;i<=3;i++){
    const r=act(w,attack,pick("Щит",q=>q.purpose==="attack"?[14]:undefined));
    assert.equal(r.path.some(q=>q.kind==="reaction" && q.title==="Щит"),i<3);
    const m=w.state.actors.m;
    assert.equal(m.turn.reaction,i<3?0:1);
    assert.equal(m.stock["pool:mob:couatl:shield"].used,Math.min(i+1,3));
    assert.ok(r.notices.some(n=>n.kind===(i<3?"miss":"hit") && n.to==="m"));
    next(w);next(w);
  }
});
test("Парирование рыцаря только вблизи и при доступной реакции, ожог эйзера без ответа",()=>{
  for(const [mode,spent] of [["melee",false],["melee",true],["ranged",false]]){
    const w=strike("knight",mode,"slashing",spent);
    const r=act(w,attack,pick("Парирование",q=>q.purpose==="attack"?[13]:undefined));
    assert.equal(r.path.some(q=>q.kind==="reaction" && q.title==="Парирование"),mode==="melee" && !spent);
  }
  const w=strike("azer"),r=act(w,attack);
  assert.equal(r.path.some(q=>q.kind==="reaction"),false);
  assert.ok(w.state.actors.a.hp<80);
});
test("Каменный великан ловит камень великана при спасброске, не стрелу и не дробящую пулю",()=>{
  for(const pass of [true,false]){
    const a=combatant("hill-giant"), m=combatant("stone-giant",undefined,"m",8);
    const w=arena(book,[a,m]);
    const r=act(w,{type:"use",actor:"a",skill:"skill:mob:rock",targets:["m"]},
      pick("Ловля камня",q=>q.purpose==="save" ? [pass?20:1]:undefined));
    assert.equal(r.path.filter(q=>q.kind==="reaction" && q.title==="Ловля камня").length,1);
    assert.equal(w.state.actors.m.turn.reaction,0);
    assert.equal(w.state.actors.m.hp,r.before.actors.m.hp-(pass?0:8));
  }
  for(const type of ["piercing","bludgeoning"]){
    const w=strike("stone-giant","ranged",type),r=act(w,attack);
    assert.ok(!r.path.some(q=>q.kind==="reaction"));
    assert.ok(w.state.actors.m.hp<r.before.actors.m.hp);
  }
});
test("Зловоние и аура страха действуют при начале хода цели и в пределах дальности",()=>{
  for(const [kind,x,stunned,danger] of [["ghast",1,false,true],["ghast",2,false,false],
    ["hezrou",2,false,true],["pit-fiend",4,false,true],["pit-fiend",4,true,false]]){
    const w=arena(book,[unit("a",-10),unit("b",0),combatant(kind,undefined,"m",x)]);
    if(stunned)act(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:stunned",targets:["m"]}});
    const r=next(w);
    assert.equal(r.path.some(q=>q.purpose==="save" && q.who==="b"),danger,kind+"/"+stunned);
    assert.equal(w.state.active.some(e=>e.source==="m" && e.bearer==="b"),danger);
  }
});
test("Сопротивление зловонию одного упыря не даёт защиты от другого",()=>{
  const w=arena(book,[unit("a",-10),unit("b",0),combatant("ghast",undefined,"one",1),combatant("ghast",undefined,"two",-1)]);
  let seen=0;
  next(w,q=>q.purpose==="save" && q.who==="b"?[++seen===1?20:1]:undefined);
  assert.equal(seen,2);
  const statuses=()=>w.state.active.filter(e=>e.bearer==="b");
  assert.ok(statuses().some(e=>e.source==="one" && e.ref==="effect:used-to-stench"));
  assert.ok(statuses().some(e=>e.source==="two" && e.ref==="effect:poisoned"));
  next(w);next(w);next(w);
  const r=next(w);
  assert.equal(r.path.filter(q=>q.purpose==="save" && q.who==="b").length,1);
  assert.ok(statuses().some(e=>e.source==="two" && e.ref==="effect:poisoned"));
});
