/** Герой с полным набором умений класса и подкласса, оружие и короткий проход вопросов.
 * Нужен таблицам групповых проверок: строка называет механику, а не собирает фигуру заново. */
import assert from "node:assert/strict";
import { actor, arena, at, book, cards, load, monster, rollDice } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";

const data=await load("engine/heroData");
export const sword={id:"sword",name:"Меч",mode:"melee",tags:["weapon","armed","meleeWeapon","martial","oneHanded"],props:["versatile"],range:5,
  ability:"str",dice:[1,8],damage:"slashing",proficient:true};
export const arm=o=>({...sword,...o});
export const bow=arm({id:"bow",name:"Лук",mode:"ranged",range:80,long:320,tags:["weapon","armed","rangedWeapon","martial","twoHanded"],props:["ammunition","twoHanded"],ability:"dex",damage:"piercing"});
export const rapier=arm({id:"rapier",name:"Рапира",props:["finesse"],ability:"dex",damage:"piercing"});
export const great=arm({id:"great",name:"Двуручник",tags:["weapon","armed","meleeWeapon","martial","twoHanded"],props:["heavy","twoHanded"],dice:[2,6]});
export function hero(id,x,cls,level,{sub,feats=[],picks={},selected=[],spells=[],arms=[sword],items=[],race,y=0,...rest}={}) {
  const classes=typeof cls==="string"?{[cls]:level}:cls;
  const given=(rows,n)=>(rows??[]).filter(r=>r.level<=n).flatMap(r=>r.features);
  const own=[...Object.entries(classes).flatMap(([c,n])=>given(data.classes[c]?.levels,n)),...sub?given(data.subclasses[sub]?.levels,level):[]];
  return actor(id,{side:"party",level,position:at(x,y),hp:100,maxHp:100,ac:15,casting:"cha",
    scores:{str:16,dex:14,con:14,int:14,wis:14,cha:16},
    build:{classes,subclasses:sub?[sub]:[],selected:[...own,...selected],choices:picks,feats,...(race && {race}),ancestry:[],learned:spells.map(s=>"spell:"+s)},
    slots:{1:4,2:3,3:3},inventoryKnown:false,
    items:[...arms.map(weapon=>({id:weapon.id,held:true,name:weapon.name,kind:"weapon",count:20,weapon})),
      {id:"symbol",ref:"item:holy-symbol",kind:"item",name:"Символ",count:1},...items],...rest});
}
export const foe=(id,x,{y=0,...o}={})=>actor(id,{npc:true,side:"foe",position:at(x,y),hp:200,maxHp:200,ac:12,...o});
export const mob=(id,kind,x,side="foe")=>monster(book.creatures.get("creature:"+kind),id,side,at(x));
export function field(...all) {
  const w=arena(book,all);
  w.map={...w.map,terrain:()=>["ground"]};
  return w;
}
/** Обычный ответ: попадание без крита, проваленный спасбросок, по единице на кости урона.
 * Необязательные ответы соглашаются, если не сказано иначе. Свой ответ — `answer`. */
export function decide(q,reactions=true) {
  if(q.kind==="roll") return rollDice(q).map(({d})=>q.purpose==="attack"?Math.min(d,15):1);
  if(q.kind==="reaction") return reactions?[q.options[0].id]:[];
  if(q.kind==="number") return q.max;
  if(q.kind==="point") return {x:q.from.x+1,y:q.from.y+1};
  return q.options.slice(0,Math.max(q.min,1)).map(o=>o.id);
}
export function act(w,cmd,answer=()=>{},reactions=true) {
  const asked=[];
  const result=play(w,cmd,q=>{const a=answer(q) ?? decide(q,reactions); asked.push({...q,answer:a}); return a;});
  assert.equal(result.kind,"done",JSON.stringify(cmd)+" "+result.reason);
  w.state=result.after;
  return {...result,asked};
}
export const hit=(w,actor,target,weapon="sword",answer,reactions)=>act(w,{type:"attack",actor,targets:[target],weapon},answer,reactions);
export const pass=(w,answer,reactions)=>act(w,{type:"next",actor:w.state.clock.current},answer,reactions);
export function until(w,id,answer,reactions=false) { do pass(w,answer,reactions); while(w.state.clock.current!==id); }
export function card(w,id,skill,part=0) {
  return cards(w,id).find(c=>c.command.skill===skill && (typeof part==="string"?c.part===part:c.command.part===part));
}
export function use(w,id,skill,{part=0,slot,...aim}={},answer,reactions) {
  const c=slot===undefined?card(w,id,skill,part):cards(w,id).find(c=>c.command.skill===skill && c.level===slot);
  assert.ok(c && !c.reason,skill+"/"+part+" "+(c?.reason ?? "нет карточки"));
  return act(w,{...c.command,...aim},answer,reactions);
}
/** Урон, полученный за эту запись. */
export const hurt=(result,id)=>result.notices.filter(n=>n.kind==="damage" && n.to===id).reduce((s,n)=>s+n.amount,0);
export const dice=(result,purpose="damage")=>result.asked.filter(q=>q.kind==="roll" && q.purpose===purpose)
  .flatMap(q=>q.plan.groups.flatMap(g=>g.dice.map(d=>d.d)));
export const crit=q=>q.kind==="roll" && q.purpose==="attack"?Array(rollDice(q).length).fill(20):undefined;
export const saved=q=>q.kind==="roll" && q.purpose==="save"?Array(rollDice(q).length).fill(20):undefined;
/** Заданные грани по назначению броска, по порядку. Дальше обычный ответ. */
export function faces(list,more=()=>{}) {
  const at={};
  return q=>{
    const said=more(q);
    if(said!==undefined) return said;
    if(q.kind!=="roll" || !list[q.purpose]) return;
    const from=at[q.purpose] ?? 0, n=rollDice(q).length, out=list[q.purpose].slice(from,from+n);
    at[q.purpose]=from+n;
    return out.length===n?out:undefined;
  };
}
/** Ответить только на вопросы с таким названием, прочие отклонить. */
export const only=name=>q=>q.kind==="reaction"?(q.title.includes(name) || q.options.some(o=>o.name.includes(name))?[(q.options.find(o=>o.name.includes(name)) ?? q.options[0]).id]:[]):undefined;
export const check=(w,id,what,answer)=>act(w,{type:"manual",actor:id,change:{op:"check",dc:12,...what,targets:[id]}},answer);
export const put=(w,id,effect,extra={})=>act(w,{type:"manual",actor:id,change:{op:"apply",ref:"effect:"+effect,rounds:10,targets:[id],...extra}});
