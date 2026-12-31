import assert from "node:assert/strict";
import { actor, arena, at, book, cards, rollDice, widthOf } from "../tools/battle/core.mjs";
import { mob } from "../tools/battle/arrange.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

export function combatant(kind, set, id="a", x=0) {
  return mob(id,at(x),{mob:kind,...(set !== undefined && {loadouts:[set]})});
}
export function scene(kind, set, other) {
  const a=combatant(kind,set);
  const b=actor("b",{position:at(widthOf(a.size)),hp:400,maxHp:400,ac:10});
  return arena(book,[a,b,...(other?[other]:[])]);
}
export function card(w,skill,part=0,id="a") {
  const c=cards(w,id).find(c=>c.command.skill===skill && c.command.part===part);
  assert.ok(c,skill+"/"+part);
  return c;
}
export function act(w,cmd,answer=()=>{}) {
  const result=play(w,cmd,q=>answer(q) ?? decide(q));
  assert.equal(result.kind,"done",JSON.stringify(cmd)+" "+result.reason);
  w.state=result.after;
  return result;
}
export function decide(q) {
  if(q.kind==="roll") return rollDice(q).map(({d})=>q.purpose==="attack"?Math.min(d,18):1);
  if(q.kind==="target" && q.options.some(o=>o.id==="b"))return ["b"];
  return respond(q);
}
export const next=(w,answer)=>act(w,{type:"next",actor:w.state.clock.current},answer);
