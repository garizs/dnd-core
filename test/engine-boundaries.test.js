import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "../dist/engine/battle.js";
import { withSites } from "../dist/engine/sites.js";
import { places } from "../dist/data/places.js";
import { redact } from "../dist/engine/public.js";
import { normalizeRoll } from "../dist/engine/runtime.js";
import { active, at, attack, blocked, game, harm, hero, hp, move, npc, play } from "./engine-trial.js";
import { conditions } from "../dist/skills/kit/index.js";

const site = (key, extras = {}) => ({
  uid: "pit", at: at(2), cells: [at(2), at(3)], secret: true, what: places[key].what, ...extras,
});
const edit = (actor, change) => ({ type: "manual", actor, change });
const wait = minutes => edit("a", {op:"time",minutes});

test("В-58. За пределами боя шаг до скрытой ловушки, ожидание, открытие всем и остановка",()=>{
  const w = withSites(game(hero("a",0,{ player:"a" })),[site("trap")]);
  const cmd = { ...move("a",4), explore:true };
  blocked(w,cmd);
  Object.assign(w.state.clock,{current:"",order:[]});
  const pending = resolve(w,cmd);
  assert.equal(pending.kind,"ask");
  assert.equal(pending.questions[0].cause.site,"pit");
  assert.deepEqual(pending.snapshot.actors.a.position,at(2));
  assert.deepEqual(w.state.actors.a.position,at(0));
  assert.ok(!pending.notices.some(n=>n.kind==="reveal"));
  const { notices } = play(w,cmd,[4,[3,5]]);
  assert.deepEqual(w.state.actors.a.position,at(2));
  assert.deepEqual(w.state.actors.a.turn.trail,[]);
  assert.equal(w.state.actors.a.turn.moved,0);
  assert.equal(hp(w,"a"),52);
  assert.deepEqual(notices.filter(n=>n.site==="pit").map(n=>n.kind),["save","damage","reveal"]);
});
test("В-58. Моб не выдаёт лаву, а скрытая стена останавливает героя перед собой",()=>{
  const w = withSites(game(npc("m",0)),[site("campfire")]);
  const { notices } = play(w,move("m",4),[[3,2],[3,5]]);
  assert.equal(hp(w,"m"),47);
  assert.deepEqual(w.state.actors.m.position,at(4));
  assert.ok(!notices.some(n=>n.kind==="reveal"));
  const wall = withSites(game(hero("a",0)),[site("campfire",{what:{...places.campfire.what,blocks:["move"]}})]);
  const stopped = play(wall,move("a",4));
  assert.deepEqual(wall.state.actors.a.position,at(1));
  assert.equal(wall.state.actors.a.turn.moved,5);
  assert.ok(stopped.notices.some(n=>n.kind==="reveal" && n.site==="pit"));
});

test("PHB 191. Клетка союзника стоит двойной шаг, нельзя в ней остановиться",()=>{
  const w=game(hero("a",0,{side:"party"}),hero("b",1,{side:"party"}));
  blocked(w,move("a",1));
  play(w,move("a",2));
  assert.equal(w.state.actors.a.turn.moved,15);
});

test("PHB 197, 292. После трёх успехов стабилизация до истечения к4 часов, пробуждение не поднимает",()=>{
  const w=game(hero("a",0,{hp:7,maxHp:10}),hero("b",1,{hp:6,maxHp:10}));
  Object.assign(w.state.clock,{current:"",order:[]});
  play(w,harm("b",6));
  assert.ok(active(w,conditions.prone,"b"));
  for(const die of [11,14]) play(w,edit("b",{op:"deathSave"}),[die]);
  play(w,edit("b",{op:"deathSave"}),[13,2]);
  assert.equal(w.state.actors.b.stableUntil,7200);
  play(w,wait(119));
  assert.equal(hp(w),0);
  play(w,wait(1));
  assert.equal(hp(w),1);
  assert.equal(active(w,conditions.unconscious,"b"),undefined);
  assert.ok(active(w,conditions.prone,"b"));
  assert.equal(w.state.actors.b.stableUntil,undefined);
  play(w,harm("b",11));
  assert.equal(w.state.actors.b.failed,3);
  assert.ok(w.state.actors.b.dead);
});

test("PHB 219. Свой итог с к4, отказ указывает ошибочную грань или границы всей суммы",()=>{
  const w=game(hero("a",0),npc("b",1));
  play(w,edit("a",{op:"apply",ref:"spell:bless",targets:["a"]}));
  const ask=resolve(w,attack()).questions[0];
  assert.deepEqual(normalizeRoll(ask,{by:"hand",faces:[12,5]}),{bad:{min:1,max:4}});
  assert.deepEqual(normalizeRoll(ask,{by:"hand",faces:[12,4,3]}),{bad:{min:6,max:28}});
  const {notices}=play(w,attack(),[{by:"self",natural:9,totals:[17]},4]);
  const hit=notices.find(n=>n.kind==="hit");
  assert.deepEqual([hit.die,hit.total],[9,17]);
});

test("PHB 285. На одну проверку лишь одно предложение после к20, отказ сохраняет кость",()=>{
  const w=game(hero("a",0));
  play(w,edit("a",{op:"apply",ref:"spell:guidance",targets:["a"]}));
  const check=edit("a",{op:"check",skill:"athletics",targets:["a"]});
  const pass=play(w,check,[10,[]]);
  assert.deepEqual(pass.path.map(q=>q.title),["Атлетика","Указание"]);
  const used=play(w,check,[10,["0"],3]);
  assert.deepEqual(used.path.map(q=>q.kind),["roll","reaction","roll"]);
  assert.equal(used.notices.find(n=>n.kind==="check").total,15);
  assert.equal(play(w,check,[10]).notices.find(n=>n.kind==="check").total,12);
});

test("PHB 288. Защищающийся видит свою КД после ответа, крит не раскрывает сумму",()=>{
  for(const n of [12,20]) {
    const w=game(hero("a",0),hero("b",1,{player:"b",known:["spell:shield"],slots:{1:1}},null));
    const {path}=play(w,attack(),n===12 ? [n,true] : [n,false,[4,3]]);
    assert.deepEqual(path[1].strike,n===12 ? {armor:15,total:16} : {armor:15,critical:true});
    assert.equal(path[1].attacker,"a");
    assert.equal(path[1].options[0].armor,20);
    assert.equal(w.state.actors.b.slots[1],n===12?0:1);
    assert.equal(hp(w),n===12?60:51);
  }
});

test("Причина помехи остаётся у мастера даже при проверке своего навыка",()=>{
  const w=game(hero("a",0));
  play(w,edit("a",{op:"apply",ref:"effect:poisoned",targets:["a"]}));
  const {notices}=play(w,edit("a",{op:"check",skill:"athletics",targets:["a"]}),[[10,8]]);
  assert.deepEqual(notices.find(n=>n.kind==="check").why,["Помеха: Отравлен"]);
  assert.ok(!redact(notices,["a"],["a"]).some(n=>n.why));
});

test("Срок после боя. У часового воздействия остаются последние десять раундов, минутное уходит",()=>{
  const w=game(hero("a",0),npc("b",5));
  play(w,edit("a",{op:"apply",ref:"effect:poisoned",rounds:600}));
  play(w,wait(59));
  play(w,edit("a",{op:"apply",ref:"effect:prone",rounds:10}));
  assert.deepEqual(w.state.active.map(a=>a.expiry[0].rounds),[10,10]);
  play(w,{type:"stop",actor:"a"});
  assert.deepEqual(w.state.active.map(a=>a.ref),["effect:poisoned"]);
  play(w,wait(1));
  assert.deepEqual(w.state.active,[]);
});

test("Движение. Мастер задаёт полёт, подтверждение превышения пути сохраняет весь расход",()=>{
  const w=game(hero("a",0,{speed:{walk:5}}));
  const flight={...move("a",2),way:"fly"};
  blocked(w,flight);
  play(w,edit("a",{op:"conditions",states:[],speeds:{fly:10},exhaustion:0}));
  play(w,flight);
  const walk=move("a",4);
  assert.equal(resolve(w,walk).code,"range");
  play(w,{...walk,overrun:true});
  assert.equal(w.state.actors.a.turn.moved,20);
});
