import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, forecast, copy } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function run(w,command) {
  const result=play(w,command,respond);
  assert.equal(result.kind,"done",JSON.stringify([result.reason,result.path.map(q=>q.title)]));
  w.state=result.after;
  return result;
}
const next=w=>run(w,{type:"next",actor:w.state.clock.current});
const help=w=>cards(w,"c").find(c=>c.help && c.command.actor==="b");
function scene() {
  const a=actor("a",{known:["spell:catnap"],slots:{3:1},position:at(-1)});
  const b=actor("b",{side:"a",position:at(0),known:["spell:fire-bolt"]});
  const w=arena(book,[a,b,actor("c",{position:at(1)})]);
  run(w,{type:"use",actor:"a",skill:"spell:catnap",targets:["b"],slot:3});
  next(w);next(w);
  return w;
}
test("Помощник пробуждает спящего своим действием, имя чужих чар закрыто",()=>{
  const w=scene();
  const card=help(w);
  assert.ok(card);
  assert.equal(card.by,"c");
  assert.equal(card.name,"Встряхнуть или ударить");
  assert.equal(card.art,undefined);
  assert.equal(card.costs[0].payer,"c");
  const sleeping=copy(w.state.actors.b.turn);
  const result=run(w,card.command);
  assert.ok(result.notices.some(n=>n.kind==="use" && n.actor==="c" && n.name===card.name && !n.source));
  assert.ok(!w.state.active.some(a=>a.ref==="effect:catnap"));
  assert.equal(w.state.actors.c.turn.action,0);
  assert.deepEqual(w.state.actors.b.turn,sleeping);
  assert.equal(help(w),undefined);
});
test("Чужую атаку нельзя объявить помощью, до дальней цели не дотянуться",()=>{
  const w=scene(), card=help(w);
  const fake={type:"use",actor:"b",by:"c",skill:"spell:fire-bolt",targets:["a"]};
  assert.equal(play(w,fake,respond).kind,"invalid");
  run(w,{type:"move",actor:"c",to:at(2)});
  assert.equal(help(w),undefined);
  assert.ok(!forecast(w,card.command).legal);
  assert.equal(play(w,card.command,respond).kind,"invalid");
  assert.ok(w.state.active.some(a=>a.ref==="effect:catnap"));
  assert.equal(w.state.actors.c.turn.action,1);
});
