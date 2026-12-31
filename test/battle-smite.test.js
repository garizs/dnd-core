import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, copy, gearOf } from "../tools/battle/core.mjs";
import { act, next } from "./battle-mob.mjs";

for (const [name,slot,after] of [
  ["wrathful-smite",1,"wrathful-smite-fear"],["branding-smite",2,"branding-smite-light"],
  ["searing-smite",1,"searing-smite-fire"],["blinding-smite",3,"blinding-smite-blind"],
]) test(name+" переносит остаток срока на цель, второй удар обычный",()=>{
  const items=copy(gearOf([{uid:"arm",baseId:"dagger",qty:1,equipped:true}], "a", {str:14,dex:14}, ["simple-weapons"]));
  const skill="spell:"+name;
  const w=arena(book,[actor("a",{items,known:[skill],slots:{[slot]:1},spellDc:15}),actor("b",{position:at(1),ac:10,hp:100})]);
  act(w,{type:"use",actor:"a",skill,slot});
  const key=w.state.actors.a.focus;
  const attack={type:"attack",actor:"a",weapon:"arm",targets:["b"]};
  act(w,attack,q=>q.purpose==="attack"?[1]:undefined);
  assert.ok(w.state.active.some(e=>e.ref==="effect:"+name));
  next(w);next(w);
  const charge=w.state.active.find(e=>e.ref==="effect:"+name);
  act(w,attack);
  const applied=w.state.active.filter(e=>e.focus===key);
  assert.deepEqual(applied.map(e=>[e.source,e.bearer,e.origin,e.ref,e.expiry]),[["a","b",skill,"effect:"+after,charge.expiry]]);
  assert.equal(w.state.actors.a.focus,key);
  next(w);next(w);
  const again=act(w,attack);
  assert.deepEqual(again.path.filter(q=>q.purpose==="damage").map(q=>[q.count,q.sides]),[[1,4]]);
  act(w,{type:"manual",actor:"a",change:{op:"damage",n:4}});
  assert.equal(w.state.actors.a.focus,undefined);
  assert.ok(w.state.active.every(e=>e.focus!==key));
});

