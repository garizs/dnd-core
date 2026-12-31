import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, copy, gearOf, load } from "../tools/battle/core.mjs";
import { act, next } from "./battle-mob.mjs";
const {carryAttacks}=await load("engine/heroArms");
const surge="skill:action-surge-1-use";
function battle(){
  const items=copy(gearOf([{uid:"arm",baseId:"dagger",qty:1,equipped:true}],"a",{str:16,dex:14},["simple-weapons"]));
  return arena(book,[actor("a",{side:"A",items,known:[surge],traits:{attacksPerAction:2}}),
    actor("b",{position:at(1),side:"B",ac:10,hp:70})]);
}
function edit(w,known,attacksPerAction=2){
  const a={...w.state.actors.a,known,traits:{attacksPerAction}};
  carryAttacks(w,a);
  w.state.actors.a=a;
}
const use={type:"use",actor:"a",skill:surge};
const attack={type:"attack",actor:"a",weapon:"arm",targets:["b"]};
test("Правка в свой ход убирает дополнительное действие только вместе с давшим его умением",()=>{
  const w=battle();
  act(w,use);
  edit(w,[surge]);
  assert.equal(w.state.actors.a.turn.action,2);
  edit(w,[]);
  assert.equal(w.state.actors.a.turn.action,1);
  edit(w,[]);
  assert.equal(w.state.actors.a.turn.action,1);
});
test("Удаление источника после первого удара не отменяет остаток Атаки",()=>{
  const w=battle();
  act(w,attack);
  act(w,use);
  edit(w,[]);
  assert.equal(w.state.actors.a.turn.action,0);
  assert.equal(w.state.actors.a.turn.attacks,1);
  act(w,attack);
  assert.equal(w.state.actors.a.turn.attacks,0);
});
test("Удар вслед не расходует ни начатую серию, ни дополнительное действие при правке листа в чужой ход",()=>{
  const w=battle();
  act(w,use);
  act(w,attack);
  next(w);
  edit(w,[],1);
  const before=copy(w.state.actors.a.turn);
  const result=act(w,{type:"move",actor:"b",to:at(2)},q=>q.kind==="reaction"?[q.options[0].id]:undefined);
  assert.ok(result.notices.some(n=>n.kind==="hit"&&n.actor==="a"));
  const turn=w.state.actors.a.turn;
  assert.deepEqual([turn.action,turn.attacks,turn.reaction],[before.action,before.attacks,0]);
});
