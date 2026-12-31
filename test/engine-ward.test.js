import test from "node:test";
import assert from "node:assert/strict";
import { monster } from "../dist/engine/library.js";
import { ref } from "../dist/engine/book.js";
import { forecast } from "../dist/engine/forecast.js";
import { fiendishResilience } from "../dist/skills/heroes/warlock.js";
import { mageSlayer } from "../dist/skills/heroes/feats.js";
import { pathOfTheBeastBestialSoul as bestial, stormHeraldShieldingStorm } from "../dist/skills/heroes/barbarian.js";
import { sacredFlame,fireBolt } from "../dist/skills/spells/level0.js";
import { value,statSpeed } from "../dist/engine/value.js";
import { at, book, cast, game, harm, hero, hp, npc, play } from "./engine-trial.js";

test("Выбор на коротком или длинном отдыхе сохраняется, заменяется и переживает отказ", () => {
  const w=game(hero("a",0,{known:[ref(fiendishResilience)]}));
  const rest = (kind, ans) => play(w,{type:"rest",actor:"a",rest:kind},[ans]);
  const resist = (type,n) => {
    const before = hp(w,"a");
    play(w,harm("a",10,type));
    assert.equal(before-hp(w,"a"),n);
  };
  resist("fire",10);
  const {path:[q]} = rest("short","damage:fire");
  assert.equal(q.options.length,13);
  assert.equal(q.min,0);
  assert.equal(q.title,fiendishResilience.name);
  resist("fire",5);
  rest("long",[]);
  resist("fire",5);
  rest("short","damage:cold");
  resist("cold",5);
  resist("fire",10);
  const beast = game(hero("a",0,{known:[ref(bestial)]}));
  play(beast,{type:"rest",actor:"a",rest:"long"},["option:climb"]);
  assert.equal(value(beast,statSpeed("climb"),"a").value,30);
});
const mage = () => hero("a",0,{known:[ref(fireBolt),ref(sacredFlame)],spellAttack:4,spellDc:14});
const foe = name => monster(book.creatures.get("creature:"+name),"b","bad",at(4));
const bolt = cast("a",fireBolt,{targets:["b"]}), flame = cast("a",sacredFlame,{targets:["b"]});
function chance(w,cmd=bolt){
  const {legal,targets}=forecast(w,cmd);
  assert.ok(legal);
  return targets[0]?.chance;
}
test("Иммунитет или обязательное отражение меняет исход до броска. Для спасброска панцирь не помеха", () => {
  const cat=game(mage(),foe("rakshasa"));
  assert.equal(chance(cat),null);
  assert.equal(chance(cat,flame),null);
  const start=hp(cat);
  const refused=play(cat,bolt,["no"]);
  assert.equal(refused.path[0].who,"b");
  assert.equal(hp(cat),start);
  assert.equal(cat.state.actors.a.turn.action,0);
  const shell=game(mage(),foe("tarrasque"));
  assert.equal(chance(shell),null);
  assert.equal(typeof chance(shell,flame),"number");
  const miss=play(shell,bolt,[3]);
  assert.ok(!miss.notices.some(n=>n.kind==="hit"));
  const back=game(mage(),foe("tarrasque"));
  const original=hp(back);
  play(back,bolt,[6,17,4]);
  assert.equal(hp(back),original);
  assert.equal(hp(back,"a"),56);
});
test("Дистанцию на спасброске мерят до заклинателя. Цель без хитов не даёт числа", () => {
  const w=game(mage(),npc("b",2,{known:[ref(mageSlayer)]}));
  const odds=()=>forecast(w,flame).targets[0];
  assert.ok(!odds().adv);
  w.state.actors.b.position=at(1);
  assert.equal(odds().adv,true);
  w.state.actors.b.noHp=true;
  assert.equal(odds().chance,null);
});

test("MM 11. Отдых возвращает перезарядку без броска. Само наступление рассвета — нет",()=>{
  for (const rest of ["short","long","dawn"]) {
    const w=game(npc("b",1,{stock:{breath:{used:1,max:1,recharge:5,renew:"never"}}}));
    play(w,{type:"rest",actor:"b",rest});
    assert.equal(w.state.actors.b.stock.breath.used,rest==="dawn"?1:0);
  }
});

test("Аура на союзников отслеживает радиус, полное укрытие и окончание ярости",()=>{
  const a=hero("a",0,{side:"heroes",known:[ref(stormHeraldShieldingStorm)],build:{choices:{"choice:storm-environment":["option:desert"]}}});
  const w=game(a,hero("b",2,{side:"heroes"}),npc("c",1));
  w.state.active.push({kind:"effect",key:"rage",origin:"skill:rage",ref:"effect:rage",source:"a",bearer:"a",stacks:1,created:0,expiry:[],choices:{},slot:0,cast:"rage"});
  const fire=(id,n)=>{
    const before=hp(w,id);
    play(w,harm(id,4,"fire"));
    assert.equal(before-hp(w,id),n);
  };
  fire("b",2);
  fire("c",4);
  w.state.actors.b.position=at(3);
  fire("b",4);
  w.state.actors.b.position=at(2);
  w.map.cover=()=>"total";
  fire("b",4);
  w.map.cover=()=>0;
  fire("b",2);
  w.state.active=[];
  fire("b",4);
});

test("Отдых отряда. Обновление запасов не лечит остальных участников",()=>{
  const w=game(hero("a",0,{hp:4,maxHp:24}),npc("b",1,{hp:4,maxHp:24,slots:{1:0},slotMax:{1:2},
    stock:{breath:{used:1,max:1,recharge:5,renew:"never"}}}));
  play(w,{type:"rest",rest:"long",all:true,actor:"a",stockOnly:["b"]});
  const b=w.state.actors.b;
  assert.deepEqual([hp(w,"a"),hp(w),b.stock.breath.used,b.slots[1]],[24,4,0,2]);
});
