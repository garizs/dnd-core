import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, load, monster } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
import { resolve } from "../dist/engine/battle.js";

// SRD 5.1. У взрослого красного дракона 80 футов полёта, у крыльев
// собственные 40, даже когда обычное перемещение уже истрачено.
function wings(x,{speed=80,kind="adult-red-dragon"}={}) {
  const dragon=monster(book.creatures.get("creature:"+kind),"d","foe",at(0));
  dragon.turn.moved=40;
  dragon.turn.legendary=3;
  dragon.speed={...dragon.speed,fly:speed};
  const w=arena(book,[actor("a",{position:at(-1),hp:100,maxHp:100}),actor("next",{position:at(-10)}),dragon]);
  return play(w,{type:"next",actor:"a"},q=>{
    if(q.kind==="reaction")return q.options.filter(o=>o.name==="Атака крыльями").map(o=>o.id);
    if(q.kind==="point")return at(x);
    return respond(q);
  });
}
test("Крылья дают отдельный полёт, удар вслед и платятся двумя очками",()=>{
  const result=wings(8);
  assert.equal(result.kind,"done",result.reason);
  const d=result.after.actors.d;
  assert.equal(d.position.x,8);
  assert.equal(d.turn.moved,40);
  assert.equal(d.turn.legendary,1);
  assert.ok(result.path.some(q=>q.kind==="point"&&q.range===40));
  assert.ok(result.path.some(q=>q.kind==="reaction"&&q.who==="a"));
  assert.equal(wings(9).kind,"invalid");
});
test("Можно остаться после удара, при нулевой скорости вопроса о точке нет",()=>{
  for(const speed of [0,40,80]) {
    const result=wings(0,{speed});
    assert.equal(result.kind,"done",result.reason);
    const d=result.after.actors.d;
    assert.equal(d.position.x,0);
    assert.equal(d.turn.legendary,1);
    assert.ok(result.after.actors.a.hp<100);
    assert.deepEqual(result.path.filter(q=>q.kind==="point").map(q=>q.range),speed?[speed/2]:[]);
  }
});

test("Перемещение после чужого хода меняет клетку действующего существа",()=>{
  for(const kind of ["tarrasque","vampire"]) {
    const d=monster(book.creatures.get("creature:"+kind),"d","foe",at(0));
    d.turn.legendary=3;
    const w=arena(book,[actor("a",{position:at(-1)}),actor("next",{position:at(-10)}),d]);
    const result=play(w,{type:"next",actor:"a"},q=>{
      if(q.kind==="reaction")return q.options.filter(o=>o.name==="Перемещение").map(o=>o.id);
      if(q.kind==="point")return at(2);
      return respond(q);
    });
    assert.equal(result.kind,"done",result.reason);
    assert.equal(result.after.actors.d.position.x,2);
    assert.equal(result.after.actors.a.position.x,-1);
    assert.equal(result.path.some(q=>q.kind==="reaction"&&q.who==="a"),kind==="tarrasque");
  }
});
test("Приказ источника не даёт постоянной власти над чужой фигурой",async()=>{
  const {controllerOf}=await load("engine/bodies");
  const a=actor("a",{known:["spell:dominate-person"],slots:{5:1},casting:"cha",spellDc:17});
  const b=actor("b",{position:at(1),type:"humanoid"});
  const w=arena(book,[a,b]);
  function execute(command) {
    const r=play(w,command,q=>respond(q));
    assert.equal(r.kind,"done",r.reason);
    w.state=r.after;
  }
  execute({type:"use",actor:"a",skill:"spell:dominate-person",slot:5,targets:["b"]});
  const order=cards(w,"a").find(c=>c.name==="Приказ"||c.part==="Приказ");
  assert.equal(order?.command.actor,"b");
  assert.equal(order.command.by,"a");
  assert.equal(play(w,{...order.command,by:"b"},respond).kind,"invalid");
  execute(order.command);
  assert.equal(w.state.actors.b.turn.ordered,true);
  assert.equal(w.state.actors.b.controller,undefined);
  assert.equal(controllerOf(w,"b"),undefined);
  execute({type:"next",actor:"a"});
  execute({type:"next",actor:"b"});
  execute(cards(w,"a").find(c=>c.part==="Полный контроль").command);
  assert.equal(controllerOf(w,"b"),"a");
  execute({type:"dropFocus",actor:"a"});
  assert.equal(controllerOf(w,"b"),undefined);
  assert.equal(play(w,order.command,respond).kind,"invalid");
});

// PHB 182, 190–192, 291, XGE 42. Запас хода: действующая скорость и столько же за каждый Рывок,
// лазание и плавание без своей скорости на фут дороже, встать стоит половину скорости вниз.
test("Запас хода, лазание и вставание считаются по одной действующей скорости",()=>{
  const prone="effect:prone", steps=(w,way,feet)=>resolve(w,{type:"move",actor:"a",to:at(feet/5),way,
    path:Array.from({length:feet/5},(_,i)=>at(i+1))}).kind;
  const start=(options={},effects=[],speeds={walk:30})=>{
    const w=arena(book,[actor("a",{position:at(0),hp:20,maxHp:20,speed:speeds,...options}),actor("b",{position:at(90),hp:20,maxHp:20})]);
    for(const ref of effects) w.state=done(w,{type:"manual",actor:"a",change:{op:"apply",ref}});
    return w;
  };
  const done=(w,cmd)=>{
    const result=play(w,cmd,respond);
    assert.equal(result.kind,"done",result.reason);
    return result.after;
  };
  const run=w=>({...w,state:done(w,{type:"use",actor:"a",skill:"skill:dash"})});
  const thief={build:{classes:{rogue:3},subclasses:["thief"]},known:["skill:second-story-work"]};
  for(const [title,w,way,feet] of [
    ["ходьба",start(),"walk",30],["Рывок",run(start()),"walk",60],
    ["Рывок со Скороходом",run(start({},["effect:longstrider"])),"walk",80],
    ["Рывок при истощении 2",run(start({exhaustion:2})),"walk",30],
    ["полёт с Рывком",run(start({},[],{walk:30,fly:60})),"fly",120],
    ["лазание без скорости",start(),"climb",15],["плавание с Рывком",run(start()),"swim",30],
    ["своя скорость лазания",start({},[],{walk:30,climb:20}),"climb",20],["вор лезет как идёт",start(thief),"climb",30],
    ["ползком",start({},[prone]),"walk",15],["лазание ползком",start({},[prone]),"climb",10],
  ]) assert.deepEqual([title,steps(w,way,feet),steps(w,way,feet+5)],[title,"done","invalid"]);
  for(const [title,options,speed,price] of [["25 футов",{},25,12],["Атлетичный",{known:["skill:athlete"]},40,5],
    ["Пьяная походка",{known:["skill:drunken-master-tipsy-sway"]},40,5]]) {
    const w=run(start(options,[prone],{walk:speed})), u=w.state.actors.a;
    assert.equal(done(w,{type:"manual",actor:"a",change:{op:"stand"}}).actors.a.turn.moved,price,title);
    u.turn.moved=2*speed-price+1;
    assert.equal(resolve(w,{type:"manual",actor:"a",change:{op:"stand"}}).code,"range",title);
  }
});

// MM, с. 223. Минотавр 2×2 сносит стоящего вровень с ним прямо, а не наискось за край карты.
test("Широкое тело отталкивает прямо того, кто стоит с ним в одном ряду",()=>{
  for(const y of [0,1]) {
    const bull=monster(book.creatures.get("creature:minotaur"),"m","foe",at(0));
    const w=arena(book,[bull,actor("b",{position:at(4,y),hp:60,maxHp:60,saves:{str:0}})]);
    const walked=play(w,{type:"move",actor:"m",to:at(2)},respond);
    assert.equal(walked.kind,"done",walked.reason);
    w.state=walked.after;
    const hit=play(w,{type:"use",actor:"m",skill:"skill:mob:gore",targets:["b"]},q=>q.kind==="roll"&&q.purpose==="attack"?[18]:respond(q,{variant:0}));
    assert.equal(hit.kind,"done",hit.reason);
    assert.deepEqual([hit.after.actors.b.position.x,hit.after.actors.b.position.y],[6,y]);
  }
});

// SRD 5.1. Чужое место: рой и стихия в нём остаются (с. 305–307, 389), куб глотает того, на кого накатился (с. 315),
// призрак и полурослик только проходят (с. 5, 308), остальным нужна разница в две категории (PHB 191).
for (const [kind, way, stops, passes] of [["water-elemental", "walk", true, true], ["swarm-of-rats", "walk", true, true], ["ghost", "fly", false, true], ["orc", "walk", false, false]])
  test("Чужое место: " + kind, () => {
    for (const [x, ok] of [[2, stops], [4, passes]]) {
      const w = arena(book, [monster(book.creatures.get("creature:" + kind), "m", "foe", at(0)), actor("a", { position: at(2), hp: 60, maxHp: 60 })]);
      const result = resolve(w, { type: "move", actor: "m", way, to: at(x) });
      assert.equal(result.kind === "invalid" ? result.reason : "", ok ? "" : "Нет пути");
    }
  });
test("Чужое место: полурослик проходит под орком, но не встаёт к нему", () => {
  for (const [x, ok] of [[2, false], [4, true]]) {
    const w = arena(book, [actor("a", { position: at(0), size: "small", known: ["skill:halfling-nimbleness"] }), monster(book.creatures.get("creature:orc"), "m", "foe", at(2))]);
    assert.equal(resolve(w, { type: "move", actor: "a", to: at(x) }).kind !== "invalid", ok);
  }
});
test("Желатиновый куб накатывается на героя и уносит его внутри", () => {
  const w = arena(book, [monster(book.creatures.get("creature:gelatinous-cube"), "m", "foe", at(0)), actor("a", { position: at(3), hp: 60, maxHp: 60 })]);
  const { command } = cards(w, "m").find(c => c.name === "Поглощение");
  const { after: state } = play(w, command, q => q.kind === "point" ? at(3) : q.kind === "roll" ? Array(q.count).fill(1) : []);
  assert.deepEqual([state.actors.m.position.x, state.actors.a.hp, state.active.some(a => a.ref === "effect:mob:ooze-cube")], [3, 57, true]);
});
