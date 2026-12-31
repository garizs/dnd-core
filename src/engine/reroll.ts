import type { Frame } from "./frame.js";
import { amount, total } from "./numbers.js";
import type { Step } from "../skills/kit/index.js";
import { requireThat } from "./runtime.js";
import type { Notice } from "./world.js";

type Harm = Extract<Step,{do:"harm"}>;

/** Отдельный набор костей одного вида в сумме. При общем броске
 * результат берут из того же набора и на следующей цели. */
export interface Group {
  sides:number;
  first:number;
  count:number;
  weapon:boolean;
  key?:string;
}

function eligible(f:Frame,d:Harm) {
  const e=f.signal;
  const pieces=e?.healing ? [e.healing] : e?.hit?.pieces ?? [];
  return pieces.flatMap((piece,p)=>piece.groups?.flatMap((g,i)=>{
    if (d.only==="weapon" && !g.weapon) return [];
    const seen=g.key && "reroll:"+g.key+":"+f.key+"/"+f.index;
    if (seen && f.r.tally.has(seen)) return [];
    return Array.from({length:g.count},(_,j)=>{
      const index=g.first+j;
      const face=piece.faces[index]!;
      return {id:[p,i,j].join("/"),name:face+" (к"+g.sides+")",face,piece,g,index,j,seen};
    }).filter(x=>d.reroll==="ones"?x.face===1:d.reroll==="onesAndTwos"?x.face<=2:true);
  }) ?? []);
}

export function canReroll(f:Frame,d:Harm) {
  return eligible(f,d).length>0 && (d.dice===undefined || amount(f,d.dice)>0);
}

export function reroll(f:Frame,d:Harm) {
  const e=f.signal!, {r,by}=f, title=f.part!.name;
  const pool=eligible(f,d);
  const count=d.dice===undefined?pool.length:Math.min(pool.length,amount(f,d.dice));
  requireThat(count>0,"Нет костей для переброса");
  // Полный переброс оружия (PHB 166) оставляет выбор между двумя суммами.
  const chosen=d.reroll==="takeEither" ? pool : r.choose(by,title,pool.map(({id,name})=>({id,name})),
    {min:1,max:count}).map(id=>pool.find(x=>x.id===id)!);
  const changes:{x:typeof pool[number];die:number}[]=[],told:{note:Notice;was:number[]}[]=[];
  for (const g of new Set(chosen.map(x=>x.g))) {
    const dice=chosen.filter(x=>x.g===g);
    const result=r.toss(e.actor,dice.length,g.sides,e.healing?"heal":"damage",title,
      e.healing?undefined:dice[0]!.piece.type);
    const faces=result.faces;
    requireThat(faces,"Нужны отдельные грани");
    const note=r.notices.at(-1)!;
    note.was=[];
    told.push({note,was:dice.map(x=>x.face)});
    dice.forEach((x,i)=>changes.push({x,die:faces[i]!}));
  }
  if (d.reroll==="takeEither") {
    const old=total(changes.map(c=>c.x.face)),next=total(changes.map(c=>c.die));
    if (r.choose(by,title,[{id:"old",name:String(old)},{id:"new",name:String(next)}])[0]==="old") return;
  }
  for (const {note,was} of told) note.was=was;
  for (const {x:{g,j,index,face,piece,seen},die} of changes) {
    const diff=die-face;
    piece.amount+=diff;
    piece.faces[index]=die;
    if (seen) r.tally.set(seen,1);
    if (!g.key) continue;
    const prev=r.rolled.get(g.key);
    if (!prev?.faces) continue;
    // Исходное сообщение о броске остаётся в журнале без изменений.
    const faces=[...prev.faces];
    faces[j]=die;
    r.rolled.set(g.key,{...prev,faces,total:prev.total+diff});
  }
  if (e.healing) e.n=(e.n ?? 0)+total(changes.map(c=>c.die-c.x.face));
}
