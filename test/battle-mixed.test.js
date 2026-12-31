import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, forecast, kit, openWorld, validAnswer } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
import { inspect } from "../tools/battle/proof.mjs";

const shot={type:"attack",actor:"a",weapon:"bow",targets:["b"]};
function scene(guards=[],cover=0,known=[]) {
  const a=actor("a",{species:"creature:archer-test",scores:{str:10,dex:16,con:12,int:10,wis:10,cha:10},known,
    items:[{id:"bow",kind:"weapon",count:1,held:true,name:"Лук",weapon:{
      id:"bow",name:"Лук",mode:"ranged",tags:["weapon","rangedWeapon"],props:[],
      proficient:true,ability:"dex",damage:"piercing",range:30,long:60,dice:[1,8],
    }}]});
  return arena(book.extend([{...a,guards,parts:[]}]),[a,actor("b",{position:at(3),ac:15,hp:60})],{cover:()=>cover});
}
test("Меткий стрелок обходит +5 к защите при выстреле, но не полное укрытие",()=>{
  const w=scene([],5,["skill:sharpshooter"]);
  assert.equal(forecast(scene([],5),shot).targets[0].chance,.3);
  assert.equal(forecast(w,shot).targets[0].chance,.55);
  const result=play(w,shot,q=>q.kind==="roll" && q.purpose==="attack"?[10]:respond(q));
  assert.equal(result.kind,"done",result.reason);
  assert.ok(result.notices.some(n=>n.kind==="hit" && n.to==="b" && n.total===15));
  assert.equal(forecast(scene([],"total",["skill:sharpshooter"]),shot).legal,false);
});

for (const mode of ["normal","advantage","disadvantage"]) for (const sign of [1,-1])
test("Две дополнительные кости "+(sign===1?"+к4":"−к4")+" и +к8, "+mode,()=>{
  const { num, stats, d, times }=kit;
  const w=scene([num(stats.attack,sign === 1 ? d(1,4) : times(d(1,4),-1)),num(stats.attack,d(1,8))]);
  const cmd={...shot,mode}, t=forecast(w,cmd).targets[0];
  let hits=0, rolls=0;
  for(let i=1;i<=20;++i)for(let j=1;j<=(mode==="normal"?1:20);++j)
    for(let k=1;k<=4;++k)for(let l=1;l<=8;++l){
      const x=mode==="normal"?i:mode==="advantage"?Math.max(i,j):Math.min(i,j);
      if(x!==1 && (x===20 || x+5+k*sign+l>=15))++hits;
      ++rolls;
    }
  assert.equal(t.bonus,5);
  assert.ok(Math.abs(t.chance-hits/rolls)<1e-10);
  assert.equal(forecast(openWorld(w,["a"]),cmd).targets[0].chance,null);
  const result=play(w,cmd,q=>{
    if(q.kind!=="roll"||q.purpose!=="attack")return respond(q);
    const base=mode==="normal"?[5]:[5,7];
    assert.equal(q.count,base.length);
    assert.deepEqual(respond(q),[...base.map(()=>20),sign===1?4:1,8]);
    assert.deepEqual(respond(q,{random:()=>.999}),[...base.map(()=>20),4,8]);
    assert.equal(validAnswer(q,[...base,5,7]),false);
    assert.equal(validAnswer(q,[...base,4,9]),false);
    return [...base,2,8];
  });
  assert.equal(result.kind,"done",result.reason);
  const hit=result.notices.find(n=>n.kind==="hit");
  assert.equal(hit.total,(mode==="advantage"?7:5)+5+sign*2+8);
  inspect(w,result);
});
