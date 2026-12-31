import assert from "node:assert/strict";
import { actor, arena, at, book, load, rollDice } from "../tools/battle/core.mjs";
import { respond } from "../tools/battle/drive.mjs";
import { play } from "../tools/battle/audit.mjs";

export const surge="skill:wild-magic-wild-magic-surge";
export const { wildSurge }=await load("skills/heroes/sorcerer");
export function sorcery({cls="sorcerer",skill="spell:mage-armor",slot=1,known=[surge],hero={},enemy={},other=[]}={}) {
  const stats={hp:100,maxHp:180,position:at(0),side:"ally",casting:"cha",spellDc:15,level:7,
    magic:{[skill]:[{id:cls,cls,ability:"cha",dc:15,hit:7}]},known:[...known,skill],
    slots:{1:4,2:3,3:3,4:1},slotMax:{1:4,2:3,3:3,4:1},
    stock:{"pool:sorcery-points":{max:7,used:5,renew:"long"}}};
  const w=arena(book,[actor("a",{...stats,...hero}),actor("b",{position:at(2),hp:150,maxHp:150,side:"enemy",...enemy}),...other]);
  w.map={...w.map,terrain:()=>['ground']};
  const command={type:"use",actor:"a",skill,slot,magic:cls,targets:["a"]};
  return {w,command};
}

export function wave(face,config={}) {
  const {w,command}=sorcery(config);
  const spots=[];
  const done=play(w,command,(q,path)=>{
    const prior=config.decide?.(q,path);
    if (prior !== undefined) return prior;
    if (q.kind==="roll") return rollDice(q).map(({d})=>d===100?face:d===20 && q.purpose==="other"?1:Math.min(d,3));
    if (q.options?.some(o=>o.id==="option:wild-magic-check")) return [config.skip?"option:wild-magic-pass":"option:wild-magic-check"];
    if(q.kind==="point" && q.who==="gm") {
      const p={x:q.from.x+1,y:q.from.y+1+spots.length};
      spots.push(p);
      return p;
    }
    return respond(q,{world:w,spots});
  });
  assert.equal(done.kind,"done",face+" "+done.reason+" "+done.path.map(q=>q.title).join(", "));
  w.state=done.after;
  return {w,command,done,hero:w.state.actors.a,enemy:w.state.actors.b};
}
