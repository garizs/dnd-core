import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, gearOf, copy } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

function attack({ hit, baseId="dagger", qty=1, returning=false, melee=false, point }) {
  const items=copy(gearOf([{uid:"arm",baseId,qty,equipped:true,attuned:true}], "a", {str:14,dex:14}, ["simple-weapons"]));
  if (returning) items[0].enchantments=["effect:infusion-returning-weapon"];
  const position=at(melee ? 1 : 3);
  const w=arena(book,[actor("a",{items,side:"hero"}),actor("b",{position,hp:100,side:"enemy"})]);
  const card=cards(w,"a").find(c=>c.command.weapon==="arm" && c.aim.targets?.includes("b") &&
    (!melee || !c.weapon.includes("Метание")));
  assert.ok(card);
  const result=play(w,{...card.command,...point ? {point} : {targets:["b"]}},q=>q.kind==="roll"?Array(q.count).fill(hit?20:1).map(n=>Math.min(n,q.sides)):respond(q));
  assert.equal(result.kind,"done",result.reason);
  assert.equal(result.after.actors.b.hp<100,hit);
  return { items:result.after.actors.a.items, ground:result.after.ground??[],position,result };
}
for (const hit of [true,false]) {
  const outcome=hit?"попадание":"промах";
  test("Бросок кинжала, "+outcome,()=>{
    const {items,ground,position}=attack({hit});
    assert.equal(items.length,0);
    assert.equal(ground.length,1);
    assert.deepEqual(ground[0].at,position);
    assert.equal(ground[0].item.id,"arm");
    assert.equal(ground[0].item.held,false);
  });
  test("Возврат инфузированного кинжала, "+outcome,()=>{
    const {items,ground,result}=attack({hit,returning:true});
    assert.equal(items.length,1);
    assert.equal(items[0].id,"arm");
    assert.equal(items[0].held,true);
    assert.equal(ground.length,0);
    assert.ok(result.trace.some(t=>t.kind==="step" && t.record.how==="call"));
  });
}
test("Бросок в пустую клетку с инфузией и без неё",()=>{
  const point=at(2,1);
  const dropped=attack({hit:false,point});
  assert.deepEqual(dropped.ground[0].at,point);
  assert.equal(dropped.items.length,0);
  const returned=attack({hit:false,point,returning:true});
  assert.equal(returned.ground.length,0);
  assert.equal(returned.items[0].held,true);
  assert.ok(returned.result.trace.some(t=>t.kind==="step" && t.record.how==="call"));
  assert.deepEqual(Object.keys(returned.result.after.actors),["a","b"]);
});
test("Удар тем же кинжалом вблизи сохраняет его в руке",()=>{
  const {items,ground}=attack({hit:true,melee:true});
  assert.equal(items[0].held,true);
  assert.equal(ground.length,0);
});
test("Из связки вылетает один дротик с отдельным номером",()=>{
  const {items,ground}=attack({hit:true,baseId:"dart",qty:3});
  assert.equal(items[0].count,2);
  assert.equal(items[0].held,false);
  assert.equal(ground.length,1);
  assert.equal(ground[0].item.count,1);
  assert.notEqual(ground[0].item.id,items[0].id);
  assert.equal(ground[0].item.weapon.id,ground[0].item.id);
});
