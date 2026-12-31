import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, forecast, kit } from "../tools/battle/core.mjs";
import { mob } from "../tools/battle/arrange.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function setup() {
  const a=actor("a",{hp:100,maxHp:100,side:"heroes"});
  const b=mob("b",at(1),{mob:"azer"});
  return arena(book,[a,b]);
}
function act(w, command, miss=false) {
  const result=play(w,{actor:"a",targets:["b"],...command}, q =>
    q.kind==="roll" ? Array(q.count).fill(q.purpose==="attack" && !miss ? 20 : 1) : respond(q));
  assert.equal(result.kind,"done",result.reason);
  w.state=result.after;
  return result;
}
test("Коснуться дважды за ход — сначала взаимодействие, затем действие",()=>{
  const w=setup(), command={type:"use",actor:"a",skill:"skill:touch",targets:["b"]};
  const cost=()=>forecast(w,command).costs.map(c=>c.kind);
  assert.deepEqual(cost(),["interaction"]);
  const first=act(w,command);
  assert.equal(w.state.actors.a.turn.action,1);
  assert.equal(w.state.actors.a.turn.interaction,true);
  assert.equal(first.path.filter(q=>q.kind==="roll" && q.sides===10).length,1);
  assert.equal(w.state.actors.a.hp,99);
  assert.deepEqual(cost(),["action"]);
  act(w,command);
  assert.equal(w.state.actors.a.turn.action,0);
  assert.equal(w.state.actors.a.hp,98);
  assert.equal(forecast(w,command).legal,false);
});
test("Касание при помощи задевает раскалённое тело союзника",()=>{
  const w=setup();
  w.state.actors.b.side=w.state.actors.a.side;
  const card=cards(w,"a").find(c=>c.command.skill==="skill:help" && c.aim.touch);
  assert.ok(card);
  act(w,card.command);
  assert.equal(w.state.actors.a.hp,99);
  assert.ok(!w.state.actors.a.turn.interaction);
});
for(const miss of [true,false]) test("Раскалённое тело и удар кулаком, "+(miss?"промах":"попадание"),()=>{
  const w=setup();
  const result=act(w,{type:"attack",weapon:kit.acts.unarmedStrike.id},miss);
  assert.deepEqual(result.path.filter(q=>q.kind==="roll" && q.sides===10).map(q=>q.count),miss?[]:[1]);
  assert.equal(w.state.actors.a.hp,miss?100:99);
});
