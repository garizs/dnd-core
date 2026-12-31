import test from "node:test";
import assert from "node:assert/strict";
import { book, kit, load } from "../tools/battle/core.mjs";
const {heroActor}=await load("engine/hero");
const {levels}=await load("engine/numbers");
const profile={name:"Лия",characterId:"h",level:10,initiative:0,speed:30,ac:15,hp:{current:30,max:30,temp:0},
  slots:{max:[4],used:[0]},spells:[],pact:null,attacks:[],resources:[],checks:{},skills:{},saves:{},concentration:null};
const hero=(...abilities)=>heroActor(book,"a",{...profile,abilities});
test("Карточка к8 в старом профиле даёт нижнюю границу барда, к10 не выдаётся",()=>{
  const old=hero({id:"bardic-inspiration-d8#0"});
  assert.equal(levels(old,kit.bard),5);
  assert.deepEqual(old.known,["skill:bardic-inspiration-d6"]);
  assert.equal(old.build.classes,undefined);
  assert.ok(!book.ownedBy(old).includes("skill:jack-of-all-trades"));
});
test("Вместо нижней границы применяем указанный уровень отдельного класса",()=>{
  const old=hero({id:"bardic-inspiration-d8#0",made:{level:6}},{id:"action-surge-1-use#0",made:{level:4}});
  assert.equal(levels(old,kit.bard),6);
  assert.equal(levels(old,kit.fighter),4);
  assert.equal(levels(old,kit.monk),0);
  assert.deepEqual(old.known,["skill:bardic-inspiration-d6","skill:action-surge-1-use"]);
});
test("Созвучная неподтверждённая карточка не даёт ни умения, ни уровня",()=>{
  const old=hero({id:"bardic-inspiration-d20#0",made:{level:10}});
  assert.equal(levels(old,kit.bard),0);
  assert.deepEqual(old.known,[]);
});
