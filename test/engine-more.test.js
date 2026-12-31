import test from "node:test";
import assert from "node:assert/strict";
import { cards } from "../dist/engine/forecast.js";
import { ref } from "../dist/engine/book.js";
import { monster } from "../dist/engine/library.js";
import { statSpeed, value } from "../dist/engine/value.js";
import { bestiary, conditions, stats } from "../dist/skills/kit/index.js";
import { secondWind } from "../dist/skills/heroes/fighter.js";
import { layOnHands, layOnHandsPool } from "../dist/skills/heroes/paladin.js";
import { dodging } from "../dist/skills/heroes/common.js";
import { patientDefense, stunningStrike, ki } from "../dist/skills/heroes/monk.js";
import { uncannyDodge } from "../dist/skills/heroes/rogue.js";
import { parry } from "../dist/skills/mobs/acts.js";
import { rayOfFrost, chillTouch } from "../dist/skills/spells/level0.js";
import { healingWord, cureWounds, falseLife, longstrider, shieldOfFaith, guidingBolt, inflictWounds, rayOfSickness,
  burningHands } from "../dist/skills/spells/level1.js";
import { scorchingRay, mistyStep } from "../dist/skills/spells/level2.js";
import { lightningBolt } from "../dist/skills/spells/level3.js";
import { hero, npc, game, play, cast, attack, book, active, next, move, hp, at, blocked } from "./engine-trial.js";

const more = [secondWind, layOnHands, patientDefense, stunningStrike, uncannyDodge, parry, rayOfFrost, chillTouch,
  healingWord, cureWounds, falseLife, longstrider, shieldOfFaith, guidingBolt, inflictWounds, rayOfSickness,
  burningHands, lightningBolt, scorchingRay, mistyStep];
const caster = (spell,slot = spell.level) => hero("a",0,{level:Math.max(3,slot*2-1),known:[ref(spell)],slots:slot?{[slot]:1}:{},spellAttack:6,spellDc:14},null);
const single = (s,b,slot) => game(caster(s,slot),b);
const toB = (s) => cast("a",s,{targets:["b"]});

test("Проба способа. Двадцать разных записей из той же книги",()=>{
  assert.equal(new Set(more.map(ref)).size,20);
  for (const s of more) assert.equal(book.action(ref(s)),s);
});
test("Лечение. Цена за отдых, произвольная часть запаса, больной на расстоянии, удвоенный круг",()=>{
  const w=game(hero("a",0,{hp:8,maxHp:32,build:{classes:{fighter:3}}}));
  play(w,cast("a",secondWind),[6]);
  assert.equal(hp(w,"a"),17);
  assert.equal(w.state.actors.a.turn.bonus,0);
  next(w);
  blocked(w,cast("a",secondWind));
  play(w,{type:"rest",actor:"a",rest:"short"});
  play(w,cast("a",secondWind),[2]);
  assert.equal(hp(w,"a"),22);
  const pal=game(hero("a",0,{build:{classes:{paladin:1}}}),hero("b",1,{hp:2,maxHp:12}));
  const price=play(pal,toB(layOnHands),["3"]);
  assert.deepEqual(price.path[0].options.map(o=>o.costs.find(c=>c.kind==="pool").count),[1,2,3,4,5]);
  assert.equal(hp(pal),6);
  assert.equal(pal.state.actors.a.stock[ref(layOnHandsPool)].used,4);
  const heal=single(healingWord,npc("b",11,{hp:1,maxHp:20}));
  play(heal,toB(healingWord),[4]);
  assert.equal(hp(heal),7);
  assert.equal(heal.state.actors.a.turn.action,1);
  const touch=single(cureWounds,npc("b",1,{hp:2,maxHp:20}),2);
  play(touch,toB(cureWounds),[[7,2]]);
  assert.equal(hp(touch),13);
  blocked(single(cureWounds,npc("b",2)),toB(cureWounds));
});
test("Погашенная карточка называет, чего не хватает",()=>{
  const why=(w,entry)=>cards(w,"a").find(c=>c.command.skill===ref(entry))?.reason;
  const w=game(hero("a",0,{build:{classes:{monk:5}},level:5,known:[ref(cureWounds)],slots:{1:0}}),npc("b",1));
  assert.equal(why(w,patientDefense),undefined);
  assert.equal(why(w,cureWounds),"Нет ячеек");
  const dry={...w,state:structuredClone(w.state)};
  dry.state.actors.a.stock[ref(ki)]={max:5,used:5,renew:"short"};
  assert.equal(why(dry,patientDefense),"Не хватает: "+ki.name);
  play(w,cast("a",patientDefense));
  assert.equal(why(w,patientDefense),"Нет бонусного действия");
});
test("Перехваты. Монах, уклонение плута и Парирование с оружием из карточки",()=>{
  const w=game(hero("a",0,{build:{classes:{monk:5}},level:5}),npc("b",1));
  play(w,cast("a",patientDefense));
  assert.ok(active(w,dodging,"a"));
  assert.equal(w.state.actors.a.turn.action,1);
  assert.equal(w.state.actors.a.turn.bonus,0);
  play(w,attack(),[12,true,7,4]);
  assert.ok(active(w,conditions.stunned,"b"));
  assert.equal(w.state.actors.a.stock[ref(ki)].used,2);
  const dodge=game(hero("a",0),hero("b",1,{level:5,known:[ref(uncannyDodge)]}));
  play(dodge,attack(),[11,7,true]);
  assert.equal(hp(dodge),56);
  assert.equal(dodge.state.actors.b.turn.reaction,0);
  const guard=monster(book.creatures.get(ref(bestiary.knight)),"b","b",at(1));
  assert.ok(guard.known.includes(ref(parry)));
  const fight=game(hero("a",0),guard);
  const n=guard.hp;
  play(fight,attack(),[15,true]);
  assert.equal(hp(fight),n);
  assert.equal(fight.state.actors.b.turn.reaction,0);
});
test("Изменение чисел и запрет. Скорость, КД, временные хиты, концентрация и лечение",()=>{
  const frost=single(rayOfFrost,npc("b",4));
  play(frost,toB(rayOfFrost),[12,6]);
  assert.equal(hp(frost),54);
  assert.equal(value(frost,statSpeed("walk"),"b").value,20);
  next(frost);next(frost);
  assert.equal(value(frost,statSpeed("walk"),"b").value,30);
  const chill=single(chillTouch,npc("b",4));
  play(chill,toB(chillTouch),[12,5]);
  play(chill,{type:"manual",actor:"b",change:{op:"heal",n:5}});
  assert.equal(hp(chill),55);
  next(chill);next(chill);
  play(chill,{type:"manual",actor:"b",change:{op:"heal",n:5}});
  assert.equal(hp(chill),60);
  const extra=game(caster(falseLife,2));
  play(extra,cast("a",falseLife),[4]);
  assert.equal(extra.state.actors.a.temp,13);
  const long=single(longstrider,npc("b",1),2);
  play(long,cast("a",longstrider,{targets:["a","b"]}));
  for (const id of ["a","b"]) assert.equal(value(long,statSpeed("walk"),id).value,40);
  const faith=single(shieldOfFaith,npc("b",5));
  play(faith,toB(shieldOfFaith));
  assert.equal(value(faith,stats.ac,"b").value,17);
  play(faith,{type:"dropFocus",actor:"a"});
  assert.equal(value(faith,stats.ac,"b").value,15);
});
test("Атаки чарами. Вторая получает преимущество, крит, отдельный спасбросок после урона и три луча",()=>{
  const guide=game(caster(guidingBolt),hero("c",2,{side:"a"}),npc("b",3));
  play(guide,toB(guidingBolt),[10,[2,3,4,5]]);
  next(guide);
  play(guide,attack("c","b"),[[1,12],5]);
  assert.equal(hp(guide),39);
  const drain=single(inflictWounds,npc("b",1));
  play(drain,toB(inflictWounds),[20,[1,2,3,4,5,6]]);
  assert.equal(hp(drain),39);
  const sick=single(rayOfSickness,npc("b",3));
  play(sick,toB(rayOfSickness),[11,[3,5],8]);
  assert.equal(hp(sick),52);
  assert.ok(active(sick,conditions.poisoned,"b"));
  const rays=game(caster(scorchingRay),npc("b",4),npc("c",6));
  play(rays,cast("a",scorchingRay,{targets:["b","c","b"]}),[11,[3,4],12,[2,3],2]);
  assert.equal(hp(rays),53);
  assert.equal(hp(rays,"c"),55);
});
test("Конус, линия и перенос без удара вслед",()=>{
  for(const [spell,dice] of [[burningHands,[2,3,4]],[lightningBolt,[1,2,3,4,5,6,1,2]]]) {
    const w=game(caster(spell),npc("b",2),npc("c",-2),npc("d",5));
    const {path}=play(w,cast("a",spell,{direction:at(5)}),spell===lightningBolt?[2,2,dice]:[2,dice]);
    assert.equal(path[0].who,"b");
    assert.equal(hp(w),60-dice.reduce((a,b)=>a+b));
    assert.equal(hp(w,"c"),60);
    assert.equal(hp(w,"d"),spell===lightningBolt?hp(w):60);
  }
  const step=single(mistyStep,hero("b",1));
  blocked(step,cast("a",mistyStep,{point:at(1)}));
  play(step,cast("a",mistyStep,{point:at(6)}));
  assert.deepEqual(step.state.actors.a.position,at(6));
  assert.equal(step.state.actors.b.turn.reaction,1);
  assert.equal(step.state.actors.a.turn.moved,0);
});
test("Серия существа: рёв, подход, укус, шаг к другому, когти; остаток сгорает с ходом",()=>{
  const dragon=monster(book.creatures.get(ref(bestiary.adultRedDragon)),"d","foe",at(0));
  const w=game(dragon,npc("a",9,{side:"party"}),npc("b",12,{side:"party"}));
  const card=()=>cards(w,"d").find(c=>c.name==="Мультиатака");
  const go=script=>play(w,card().command,script).path.map(q=>q.title+" "+q.kind);
  assert.equal(card().part,"Ужасающее присутствие, Укус, Коготь ×2");
  assert.ok(card().costs.length);
  go([["0"],["a","b"],1,1]);
  assert.ok(w.state.active.some(a=>a.bearer==="a"));
  assert.equal(card().part,"Укус, Коготь ×2");
  assert.deepEqual(card().costs,[]);
  assert.equal(w.state.actors.d.turn.action,0);
  assert.match(card().reason,/./);
  play(w,move("d",6,0));
  assert.equal(card().reason,undefined);
  // Укус достаёт одного: цель ясна без вопроса. До второго дракон ещё не дошёл.
  go([1,1,1]);
  assert.equal(card().reason,"Нет действия");
  assert.equal(w.state.actors.d.turn.series,undefined);
});
test("Удар серии откладывают, чтобы сперва пройти, а чужой ход остаток сжигает",()=>{
  const ogre=monster(book.creatures.get(ref(bestiary.brownBear)),"d","foe",at(1));
  const w=game(ogre,npc("a",0,{side:"party"}),npc("b",0,{side:"party",position:at(1,1)}));
  const card=()=>cards(w,"d").find(c=>c.name==="Мультиатака"), all=card().part;
  play(w,card().command,[["a"],2,[]]);
  assert.notEqual(card().part,all);
  assert.deepEqual(card().costs,[]);
  do next(w); while (w.state.clock.current!=="d");
  assert.equal(cards(w,"d").find(c=>c.name==="Мультиатака").part,all);
});
