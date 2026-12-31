import test from "node:test";
import assert from "node:assert/strict";
import { actor, at, cards, forecast, resolve, rollDice } from "../tools/battle/core.mjs";
import { sorcery, wave } from "./battle-wave-cast.mjs";
import { act, next } from "./battle-mob.mjs";

const points="pool:sorcery-points";
const modes=["twinned","distant","quickened","subtle","extended","heightened","careful","transmuted"];
function battle(spell, overrides={}) {
  const skill="spell:"+spell;
  const known=modes.map(id=>"skill:metamagic-"+id+"-spell");
  const stock={[points]:{max:7,used:0,renew:"long"}};
  const { w }=sorcery({skill,known,hero:{stock},...overrides});
  const choices=cards(w,"a").filter(c=>c.command.skill===skill);
  const find=(label,level)=>choices.find(c=>c.part===label && c.level===level);
  const pick=(label,level,aim={})=>{
    const c=find(label,level);
    assert.ok(c && !c.reason,label+" "+JSON.stringify(choices.map(c=>[c.part,c.level,c.reason])));
    const cmd={...c.command,...aim};
    const shown=forecast(w,cmd);
    assert.equal(shown.legal,true,shown.reason);
    assert.deepEqual(shown.costs,c.costs);
    return cmd;
  };
  return {w,pick,find,choices,a:()=>w.state.actors.a,spent:()=>w.state.actors.a.stock[points].used};
}

test("К-9. Вторая цель только у одноцелевого круга, без двух одинаковых адресов",()=>{
  const {w,pick,find,a,spent}=battle("fly",{enemy:{side:"ally",position:at(1)}});
  const cmd=pick("Вторая цель",3,{targets:["a","b"]});
  assert.equal(find("Вторая цель",4),undefined);
  for(const wrong of [{slot:4},{targets:["a"]},{targets:["a","a"]},{prepare:"x"}]){
    assert.equal(resolve(w,{...cmd,...wrong},{}).kind,"invalid");
    assert.equal(a().slots[3],3);
    assert.equal(spent(),0);
  }
  act(w,cmd);
  assert.equal(spent(),3);
  assert.equal(a().slots[3],2);
  assert.deepEqual(w.state.active.filter(e=>e.ref==="effect:fly").map(e=>e.bearer).sort(),["a","b"]);
  assert.ok(w.state.active.every(e=>e.focus===a().focus));
});

test("К-9. Далёкое меняет доступные цели и расстояние, обычное касание до 5 футов",()=>{
  const {w,pick,find,spent}=battle("fly",{enemy:{side:"ally"}});
  const cmd=pick("Касание на расстоянии",3,{targets:["b"]});
  assert.equal(find("Касание на расстоянии",3).aim.range,30);
  assert.equal(resolve(w,{...cmd,prepare:undefined},{}).kind,"invalid");
  act(w,cmd);
  assert.equal(spent(),1);
  assert.ok(w.state.active.some(e=>e.ref==="effect:fly" && e.bearer==="b"));
});

test("К-9. Продление только от минуты, каждая цель и концентрация получают одинаковый срок",()=>{
  const {w,pick,spent}=battle("fly",{enemy:{side:"ally",position:at(1)}});
  assert.equal(battle("fireball").find("Продлить",3),undefined);
  act(w,pick("Продлить",4,{targets:["a","b"]}));
  assert.equal(spent(),1);
  const active=w.state.active.filter(e=>e.focus);
  assert.equal(active.length,2);
  assert.deepEqual(active.map(e=>e.expiry[0].rounds),[200,200]);
});

test("К-9. Ускоренное доступно после действия, но второе заклинание только заговор действием",()=>{
  const {w,pick,a,spent}=battle("fly");
  const cmd=pick("Ускорить",3,{targets:["a"]});
  a().turn.action=0;
  assert.equal(forecast(w,cmd).legal,true);
  act(w,cmd);
  assert.deepEqual([a().turn.action,a().turn.bonus,spent()],[0,0,2]);
  a().turn.action=1;
  assert.ok(cards(w,"a").filter(c=>c.command.skill==="spell:fly").every(c=>!!c.reason));
});

test("К-9. Преобразованное заменяет только исходную стихию и не предлагает её снова",()=>{
  const {w,pick,spent,choices}=battle("fireball");
  const label=choices.find(c=>c.part?.startsWith("Заменить"))?.part;
  const d=act(w,pick(label,3,{point:at(4)}),q=>{
    if(q.kind==="choose"){
      assert.ok(!q.options.some(o=>o.id==="damage:fire"));
      return ["damage:cold"];
    }
  });
  assert.equal(spent(),1);
  const damage=d.notices.filter(n=>n.kind==="damage");
  assert.ok(damage.length);
  assert.equal(JSON.stringify(damage).includes("cold"),true,JSON.stringify(damage));
});

test("К-9. Непреодолимое даёт помеху одной цели. Аккуратное не даёт снять половину урона",()=>{
  for(const high of [true,false]){
    // Щадят своих, поэтому закрытый от шара стоит на нашей стороне.
    const {w,pick,spent}=battle("fireball",{...(!high && {enemy:{side:"ally"}}),other:[actor("c",{side:"ally",position:at(3)})]});
    const d=act(w,pick(high?"Помеха на первый спасбросок":"Защитить от заклинания",3,{point:at(4)}),
      q=>q.kind==="target"?["b"]:undefined);
    assert.equal(spent(),high?3:1);
    const saves=d.path.filter(q=>q.kind==="roll" && q.purpose==="save");
    assert.equal(saves.filter(q=>q.who==="b").length,high?1:0);
    assert.ok(saves.every(q=>rollDice(q).length===(q.who==="b"?2:1)));
    assert.equal(w.state.actors.b.hp,high?142:146);
  }
});

test("Ищущее поднимает промах. Усиленное меняет обе выбранные грани и оплачивается отдельно",()=>{
  const skill="spell:fire-bolt";
  const known=["skill:metamagic-empowered-spell","skill:metamagic-seeking-spell"];
  const {w}=sorcery({skill,slot:0,known,hero:{stock:{[points]:{max:7,used:0,renew:"long"}},scores:{cha:18}}});
  let attack=0,damage=0;
  const c=cards(w,"a").find(c=>c.command.skill===skill);
  const d=act(w,{...c.command,targets:["b"]},q=>{
    if(q.kind==="reaction") return ["0"];
    if(q.kind==="choose" && q.max===2) return q.options.map(o=>o.id);
    if(q.kind==="roll") {
      if(q.purpose==="attack")return [++attack===1?1:19];
      if(q.purpose==="damage")return ++damage===1?[1,2]:[4,7];
    }
  });
  assert.deepEqual([attack,damage],[2,2],d.path.map(q=>q.title).join());
  assert.equal(w.state.actors.a.stock[points].used,3);
  assert.equal(w.state.actors.b.hp,139);
});

test("Усиленное срабатывает один раз. Общий переброс огненного шара меняет урон всех целей",()=>{
  const skill="spell:fireball";
  const {w}=sorcery({skill,slot:3,known:["skill:metamagic-empowered-spell"],hero:{scores:{cha:18,dex:10}}});
  let reactions=0,damage=0;
  const c=cards(w,"a").find(c=>c.command.skill===skill && c.level===3);
  const d=act(w,{...c.command,point:at(1)},q=>{
    if(q.kind==="reaction") { ++reactions; return ["0"]; }
    if(q.kind==="choose")return [q.options[0].id];
    if(q.kind==="roll" && q.purpose==="damage")return ++damage===1?Array(8).fill(1):[6];
  });
  assert.deepEqual([reactions,damage],[1,2],d.path.map(q=>q.title).join());
  assert.equal(w.state.actors.a.stock[points].used,6);
  assert.deepEqual([w.state.actors.a.hp,w.state.actors.b.hp],[87,137]);
  assert.deepEqual(d.notices.filter(n=>n.kind==="roll" && n.purpose==="damage").map(n=>n.total),[8,6]);
});

test("Неуловимое скрывает жесты и слова. Материальный компонент оставляет возможность Контрзаклинания",()=>{
  for(const [spell,level,material] of [["fire-bolt",0,false],["fireball",3,true]]) {
    const {w,pick,spent}=battle(spell,{enemy:{known:["spell:counterspell"],slots:{3:1},casting:"int"}});
    const c=pick("Без жестов и слов",level,material?{point:at(3)}:{targets:["b"]});
    const d=act(w,c,q=>q.kind==="reaction"?[]:undefined);
    assert.equal(d.path.some(q=>q.who==="b" && q.kind==="reaction"),material,d.path.map(q=>q.title).join());
    assert.equal(spent(),1);
  }
});

