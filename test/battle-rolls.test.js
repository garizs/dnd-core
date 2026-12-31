// Переброс, подмена и поправка к20 и костей урона. Строка — правило книги.
import assert from "node:assert/strict";
import test from "node:test";
import { check, dice, faces, field, foe, great, hero, hit, hurt, only, put, rapier, sword, use } from "./battle-hero.mjs";

const armed={items:[{id:"sword",held:true,name:"Меч",kind:"weapon",count:1,weapon:sword}]};
const attack=r=>{ const n=r.notices.find(n=>["hit","miss"].includes(n.kind)); return [n.total,n.kind==="hit"]; };
const outcome=r=>{ const n=r.notices.find(n=>["save","check"].includes(n.kind)); return [n.total,n.pass]; };

test("К20 перебрасывают по одной кости из двух, затем сравнивают заново (PHB 173)",()=>{
  const luck={selected:["lucky"]}, elf={feats:["elven-accuracy"],arms:[rapier]};
  for(const [name,options,weapon,state,rolled,total] of [
    ["Везучий без преимущества",luck,"sword",,[1,9],9+6],
    ["Везучий оставляет и вторую единицу",luck,"sword",,[1,1],1+6],
    ["Везучий с помехой",luck,"sword","poisoned",[1,15,18],15+6],
    ["Везучий с помехой, новая меньше",luck,"sword","poisoned",[1,15,9],9+6],
    ["Эльфийская точность: новая больше",elf,"rapier","help",[3,9,17],17+5],
    ["Эльфийская точность: остаётся прежняя",elf,"rapier","help",[3,9,2],9+5],
  ]) {
    const w=field(hero("a",0,"rogue",5,options),foe("b",1));
    if(state==="help") put(w,"b","restrained"); else if(state) put(w,"a",state);
    assert.equal(attack(hit(w,"a","b",weapon,faces({attack:rolled})))[0],total,name);
  }
});

test("Очко удачи даёт выбор из всех к20, чужую атаку сравнивает со своей костью (PHB 165)",()=>{
  const lucky=hero("a",0,"fighter",5,{feats:["lucky"]}), w=field(lucky,foe("b",1,armed));
  put(w,"a","poisoned");
  const mine=hit(w,"a","b","sword",faces({attack:[2,16,7]},q=>q.kind==="choose"?[q.options.find(o=>o.name==="16").id]:undefined));
  assert.equal(attack(mine)[0],16+6);
  w.state.clock.current="b";
  const theirs=hit(w,"b","a","sword",faces({attack:[19,3]},q=>q.kind==="choose"?["new"]:undefined));
  assert.equal(attack(theirs)[1],false);
  const asked=theirs.asked.slice(1);
  assert.deepEqual(asked.map(q=>q.who),["a","a","a"]);
  // Грань врага не названа игроку.
  assert.ok(!JSON.stringify(asked).includes("19"));
  assert.equal(w.state.actors.a.stock["pool:lucky-feat"].used,2);
});

test("Поправки к броску: порог, добавка и вычитание",()=>{
  const rogue=()=>field(hero("a",0,"rogue",11,{trained:["stealth"]}));
  assert.deepEqual(outcome(check(rogue(),"a",{skill:"stealth"},faces({check:[2]}))),[10+6,true],"Надёжный талант, PHB 96");
  assert.deepEqual(outcome(check(rogue(),"a",{skill:"arcana"},faces({check:[2]}))),[2+2,false],"без владения");
  const again=check(field(hero("a",0,"fighter",9)),"a",{save:"wis"},faces({save:[9,1]}));
  assert.deepEqual(outcome(again),[1+2,false],"Упорный берёт новый бросок, PHB 72");
  const flash=field(hero("a",0,"artificer",9),hero("b",1,"fighter",3));
  assert.deepEqual(outcome(check(flash,"b",{save:"wis"},faces({save:[8]}))),[8+2+2,true],"Проблеск гениальности, TCE 13");
  for(const [sub,cls,name,total] of [["wild-magic","sorcerer","Вычесть",15+2-1],["lore","bard","Сбить",15+2-1]]) {
    const w=field(foe("b",1,armed),hero("a",3,cls,9,{sub}),hero("c",0,"fighter",3));
    assert.equal(attack(hit(w,"b","c","sword",q=>q.kind==="choose"?["-"]:undefined))[0],total,name);
  }
});

test("Поток хаоса, обман удачи и уравновешивание меняют вид броска до него (PHB 103, TCE 69)",()=>{
  const mode=r=>r.asked.find(q=>q.kind==="roll" && q.purpose==="attack").plan.mode;
  const tides=field(hero("a",0,"sorcerer",6,{sub:"wild-magic"}),foe("b",1));
  assert.equal(mode(hit(tides,"a","b","sword",only("Преимущество"))),"advantage");
  tides.state.actors.a.turn.action=1;
  assert.equal(mode(hit(tides,"a","b","sword",only("Преимущество"))),"normal","до долгого отдыха один раз");
  const clock=field(hero("a",0,"sorcerer",9,{sub:"clockwork-soul"}),foe("b",1));
  put(clock,"b","restrained");
  assert.equal(mode(hit(clock,"a","b","sword",only("Уравновесить"))),"normal");
});

test("Знамение подменяет к20 до броска и тратится (PHB 119)",()=>{
  const w=field(hero("a",0,"wizard",9,{sub:"divination"}),foe("b",1));
  put(w,"a","divination-portent-first",{power:18});
  const r=hit(w,"a","b","sword",only("Подменить"));
  assert.equal(attack(r)[1],true);
});

test("Большое оружие перебрасывает единицы и двойки только самого оружия, каждую один раз (PHB 72, 84)",()=>{
  for(const [cls,id] of [["fighter","fighter-fighting-style-great-weapon-fighting"],["paladin","fighting-style-great-weapon-fighting"]]) {
    const w=field(hero("a",0,cls,5,{selected:[id],arms:[great]}),foe("b",1));
    const all=q=>q.kind==="choose" && q.max>1?q.options.map(o=>o.id):q.kind==="reaction"?(q.title.includes("Сражение")?[q.options[0].id]:[]):undefined;
    const r=hit(w,"a","b","great",faces({damage:[1,2,1,6]},all));
    assert.equal(hurt(r,"b"),1+6+3,cls);
    assert.deepEqual(dice(r),[6,6,6,6].slice(0,dice(r).length),cls);
    assert.equal(hurt(hit(field(hero("a",0,cls,5,{selected:[id],arms:[great]}),foe("b",1)),"a","b","great",faces({damage:[3,4]},all)),"b"),3+4+3);
  }
  const savage=field(hero("a",0,"fighter",5,{feats:["savage-attacker"],arms:[great]}),foe("b",1));
  assert.equal(hurt(hit(savage,"a","b","great",faces({damage:[5,6,1,2]},q=>q.kind==="choose"?["old"]:undefined)),"b"),11+3,"Дикий атакующий, PHB 169");
});
