import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { Book } from "../dist/engine/book.js";
import { arena } from "../dist/engine/arena.js";
import { monster } from "../dist/engine/library.js";
import { value, statSpeed } from "../dist/engine/value.js";
import { resolve } from "../dist/engine/battle.js";
import { action, anyone, apply, bearer, buff, creature, num, of, rounds, skill, stats, bestiary, conditions } from "../dist/skills/kit/index.js";
import { summonBeast } from "../dist/skills/spells/level2.js";
import { guardianSpirits, spiritGuardians } from "../dist/skills/spells/level3.js";
import { gore } from "../dist/skills/mobs/acts.js";
import { hero, npc, game, play, cast, move, harm, book, active, next, hp, at, blocked } from "./engine-trial.js";

const cleric=()=>hero("a",0,{spellDc:15,slots:{3:1},known:[ref(spiritGuardians)]}, null);
const speed=(w,who)=>value(w,statSpeed("walk"),who).value;
test("27. В начале хода у Стражей, излучение, половина скорости, союзник исключён",()=>{
  const w=game(cleric(),npc("b",2),npc("c",1,{side:"a"}));
  play(w,cast("a",spiritGuardians,{spare:["c"]}),[true]);
  assert.equal(hp(w),60);
  assert.equal(speed(w,"a"),30);
  assert.equal(speed(w,"b"),15);
  assert.equal(speed(w,"c"),30);
  assert.equal(active(w,guardianSpirits).follows,"a");
  const result=play(w,{type:"next",actor:"a"},[14,[4,5,6]]);
  assert.equal(hp(w),45);
  assert.ok(result.notices.some(x=>x.kind==="damage" && x.damageType==="radiant" && x.actor==="a"));
  assert.equal(result.path[0].who,"b");
  assert.equal(result.path[1].who,"a");
  next(w);
  assert.equal(hp(w,"c"),60);
});
test("28. Вход, выход, второй вход за один ход. Расход не возвращается, за вход спасается один раз",()=>{
  // 7.9, M-25. Аура от существа включает клетку на расстоянии в 15 футов.
  // Отдельная сфера от точки по-прежнему требует покрытия половины клетки.
  const circle = { s: "sphere", size: 15 };
  assert.equal(game().map.contains(circle,at(0),at(3)),false);
  assert.equal(game().map.contains(circle,at(0),at(2)),true);
  const w=game(cleric(),npc("b",4));
  play(w,cast("a",spiritGuardians,{spare:[]}),[true]);
  next(w);
  assert.equal(speed(w,"b"),30);
  play(w,move("b",3),[15,[3,5,7]]);
  assert.equal(speed(w,"b"),15);
  assert.equal(hp(w),53);
  play(w,move("b",4));
  assert.equal(speed(w,"b"),30);
  play(w,move("b",3));
  assert.equal(hp(w),53);
  assert.equal(w.state.actors.b.turn.moved,15);
});
const druid=()=>hero("a",0,{known:[ref(summonBeast)],slots:{2:1},spellAttack:7,inventoryKnown:true,
  items:[{id:"acorn",kind:"component",name:"Жёлудь",gold:200,count:1,materials:[ref(summonBeast)]}]});
const call=cast("a",summonBeast,{part:1,point:at(2)});
test("30–31. Без приказа дух уклоняется. С приказом бьёт после хозяина. Потеря концентрации убирает с поля и из очереди",()=>{
  const w=game(druid(),npc("b",3));
  play(w,call);
  const spirit=w.state.active.find(a=>a.kind==="being");
  const id=spirit.bearer;
  assert.deepEqual(w.state.clock.order,["a",id,"b"]);
  assert.equal(hp(w,id),30);
  assert.equal(w.state.actors[id].ac,13);
  const use=(part,more={})=>({type:"use",actor:id,skill:spirit.ref,active:spirit.key,part,...more});
  const bite=use(2,{targets:["b"]});
  next(w);
  assert.equal(w.state.clock.current,id);
  assert.equal(w.state.actors[id].turn.dodging,true);
  blocked(w,bite);
  next(w); next(w);
  play(w,use(0,{by:"a"}));
  assert.ok(w.state.actors[id].turn.ordered);
  assert.equal(w.state.actors.a.turn.action,1);
  next(w);
  assert.ok(!w.state.actors[id].turn.dodging);
  play(w,bite,[8,4]);
  assert.equal(hp(w),50);
  blocked(w,bite);
  play(w,harm("a",8),[2]);
  assert.equal(w.state.actors[id],undefined);
  assert.deepEqual(w.state.clock.order,["a","b"]);
  assert.equal(w.state.clock.current,"b");
  assert.ok(!w.state.active.length);
});
test("Призыв проверяет материал, занятые клетки, дальность и видимость на серверной стороне",()=>{
  const w=game(druid(),npc("b",2,{size:"large",position:at(2,2)}));
  blocked(w,{...call,point:at(3,3)});
  blocked(w,{...call,point:at(1.5)});
  blocked(w,{...call,point:at(19)});
  blocked(w,{...call,cells:[at(30)]});
  play(w,{type:"manual",actor:"a",change:{op:"apply",ref:ref(conditions.blinded)}});
  blocked(w,call);
  const no=game(druid());
  no.state.actors.a.items[0].gold=199;
  blocked(no,call);
  no.state.actors.a.items[0].gold=200;
  play(no,call);
  assert.equal(no.state.actors.a.items[0].count,1);
});
const bull=(x=0)=>monster(book.creatures.get(ref(bestiary.minotaur)),"m","bad",at(x));
const horns=cast("m",gore,{targets:["b"]});
test("32,37. Минотавр после 10 футов по прямой. Натиск и провал 13 против 14. Отталкивание не провоцирует",()=>{
  const w=game(bull(),npc("b",4,{saves:{str:0}}),hero("a",4,{position:at(4,1),side:"bad"}));
  play(w,move("m",2));
  const result=play(w,horns,[12,[3,2],13,[5,6]]);
  assert.equal(hp(w),40);
  assert.equal(w.state.actors.b.position.x,6);
  assert.ok(active(w,conditions.prone,"b"));
  assert.equal(w.state.actors.a.turn.reaction,1);
  assert.ok(!result.path.some(q=>q.kind==="reaction"));
});
test("33. После пяти футов по прямой или с поворотом только обычный урон",()=>{
  for(const path of [[at(1)],[at(0,1),at(1)]]) {
    const w=game(bull(),npc("b",3));
    for(const p of path) play(w,move("m",p.x,p.y));
    play(w,horns,[12,[3,2]]);
    assert.equal(hp(w),51);
    assert.ok(!active(w,conditions.prone));
  }
});

test("34. Одинаковые усиления +2 и +3, после окончания сильного снова +2",()=>{
  const e=buff({id:"shared",name:"Поддержка",mods:[num(stats.ac,of("power",bearer))]});
  const grant=skill({id:"grant",name:"Дар",from:{everyone:true}},[2,3].map((n,i)=>({
    name:"Поддержка",how:action,at:creature(30,anyone),do:[apply(e,rounds(i?1:3),{power:n})]
  })));
  const w=arena(new Book([grant]),[hero("a",0),hero("b",1),hero("c",2)]);
  const ac=()=>value(w,stats.ac,"c").value;
  const base=ac();
  play(w,cast("a",grant,{targets:["c"]}));
  assert.equal(ac(),base+2);
  next(w);
  play(w,cast("b",grant,{part:1,targets:["c"]}));
  assert.equal(ac(),base+3);
  assert.equal(w.state.active.length,2);
  next(w);next(w);next(w);
  assert.equal(w.state.active.length,1);
  assert.equal(ac(),base+2);
});

// PHB RU, с. 93: обычный максимум зверя или четыре уровня следопыта, что больше.
test("Хиты призванного считаются и от его собственной карточки", () => {
  for (const [level, name, most] of [[3, "Кабан", 12], [5, "Кабан", 20], [3, "Кровавый ястреб", 12], [3, "Гигантский барсук", 13]]) {
    const w = game(hero("a", 3, { level, build: { classes: { ranger: level }, subclasses: ["beast-master"] }, known: ["skill:beast-master-rangers-companion"] }));
    play(w, { type: "use", actor: "a", skill: "skill:beast-master-rangers-companion", part: 0, outside: true },
      q => q.kind === "point" ? at(4) : (q.options.find(o => o.name === name) ?? q.options[0]).id);
    const beast = Object.values(w.state.actors).find(u => u.id !== "a");
    assert.deepEqual([beast.hp, beast.maxHp, beast.controller], [most, most, "a"], name);
  }
});
