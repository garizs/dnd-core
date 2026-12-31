import test from "node:test";
import assert from "node:assert/strict";
import { divisionOf, divideHealing, validShares } from "../dist/engine/shares.js";
import { cards, forecast } from "../dist/engine/forecast.js";
import { channelDivinityPreserveLife as life } from "../dist/skills/heroes/cleric.js";
import { ref } from "../dist/engine/book.js";
import { at, game, hero, npc, play, blocked, hp } from "./engine-trial.js";
test("Общий запас делится между выбранными целями. Каждому остаётся хотя бы один хит",()=>{
  const ids=["a","b","c"];
  assert.deepEqual(divideHealing(25,ids),{shares:[9,8,8],left:0});
  assert.deepEqual(divisionOf(25,ids,{fixed:{a:12,b:8}}),{shares:[12,8,5],left:0,index:2,id:"c",next:"a",value:5,max:5,valid:true});
  assert.equal(divisionOf(2,ids).valid,false);
  assert.equal(validShares(25,ids,[10,0,4]),false);
  assert.equal(validShares(25,ids,[1,1,23]),true);
  assert.equal(validShares(25,ids,[1,1,23.1]),false);
});
test("PHB 60. Доли, диапазон, потолок половины и нежить без подсказки о её хитах",()=>{
  const a=hero("a",0,{hp:20,maxHp:60,level:5,build:{classes:{cleric:5}},known:[ref(life)],items:[
    {id:"cross",kind:"gear",baseId:"holy-symbol",name:"Священный символ",count:1,held:true},
  ]},null);
  const w=game(a,hero("b",2,{hp:10,maxHp:30}),npc("c",3,{type:"undead",hp:5,maxHp:20}));
  const card=cards(w,"a").find(c=>c.command.skill===ref(life));
  assert.equal(card?.aim.shares,25);
  const use=(targets,shares)=>({...card.command,targets,shares});
  for(const cmd of [use(["a","a"],[2,2]),use(["a","b"],[12,14]),use(["a"],[2,2]),use(["a"],[1.5]),use(["a"],[-1])]){
    assert.equal(forecast(w,cmd).legal,false);
    blocked(w,cmd);
  }
  w.state.actors.b.position=at(7);
  blocked(w,use(["b"],[4]));
  w.state.actors.b.position=at(2);
  play(w,use(["a","b","c"],[12,8,5]));
  assert.deepEqual([hp(w,"a"),hp(w),hp(w,"c")],[30,15,5]);
  assert.equal(w.state.actors.a.stock["pool:channel-divinity"].used,1);
});
