import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, copy, forecast, gearOf } from "../tools/battle/core.mjs";
import { openWorld } from "../dist/engine/public.js";
import * as trial from "./engine-trial.js";
import { ref } from "../dist/engine/book.js";
import { conditions } from "../dist/skills/kit/index.js";

function setup() {
  const items=copy(gearOf([{uid:"arm",baseId:"dagger",qty:1,equipped:true}], "a", {str:14,dex:14}, ["simple-weapons"]));
  return arena(book,[actor("a",{items}), actor("b",{position:at(1),ac:15,side:"guards"}),
    actor("c",{position:at(2),side:"guards",ac:10})]);
}
const attack=(w, id="b")=>forecast(w,{type:"attack",actor:"a",weapon:"arm",targets:[id]}).targets[0];
test("Повторный прогноз — у цели аура товарища до выхода из неё",()=>{
  const w=setup();
  const ref="effect:wild-surge-lights";
  assert.ok(book.of("effect",ref));
  w.state.active.push({kind:"effect",key:"light",ref,bearer:"c",source:"c",slot:0,
    origin:ref,cast:"light",created:0,stacks:1,expiry:[],choices:{}});
  assert.equal(attack(w).dc,16);
  w.state.actors.c.position=at(6);
  assert.equal(attack(w).dc,15);
  w.state.actors.c.position=at(2);
  assert.equal(attack(w).dc,16);
  w.state.active.length=0;
  assert.equal(attack(w).dc,15);
});
test("Повторная выдача — смена владельца, инфузии и доступности оружия",()=>{
  const w=setup(), weapon=w.state.actors.a.items[0];
  const bonus=attack(w).bonus;
  weapon.enchantments=["effect:infusion-returning-weapon"];
  assert.equal(attack(w).bonus,bonus+1);
  weapon.enchantments=[];
  assert.equal(attack(w).bonus,bonus);
  const armed=id=>cards(w,id).some(c=>c.command.weapon===weapon.id);
  assert.equal(armed("a"),true);
  weapon.held=false;
  assert.equal(armed("a"),false);
  w.state.actors.b.items.push(w.state.actors.a.items.pop());
  weapon.held=true;
  w.state.clock.current="b";
  assert.equal(armed("b"),true);
  assert.equal(armed("a"),false);
});
test("Повторный прогноз — свойство надетой вещи и смена цели",()=>{
  const w=setup();
  const items=copy(gearOf([{uid:"armor",baseId:"leather-armor",qty:1,equipped:true}],"b",{dex:10},["light-armor"]));
  const suit=items[0];
  assert.ok(suit.armor);
  w.state.actors.b.level=2;
  w.state.actors.b.build={classes:{artificer:2},learned:[]};
  w.state.actors.b.items.push(suit);
  const plain=attack(w).dc;
  suit.enchantments=["effect:infusion-enhanced-defense"];
  assert.equal(attack(w).dc,plain+1);
  w.state.actors.c.position=at(0,1);
  assert.equal(attack(w,"c").dc,10);
  suit.worn=false;
  assert.equal(attack(w).dc,15);
});

// PHB RU, с. 194–196. Игроку прогноз называет причину помехи, но не КД, шанс и не то, что скрыто.
test("Прицел игрока: преимущество и помеха с причиной, без чисел незнакомой цели",()=>{
  const state=id=>({op:"apply",ref:id});
  for (const [change,edge] of [
    [undefined,{}],
    [state(ref(conditions.poisoned)),{dis:true,why:["Помеха: Отравлен"]}],
    [state(ref(conditions.invisible)),{adv:true,why:["Преимущество: Невидим"]}],
  ]) {
    const w=trial.game(trial.hero("a",0),trial.npc("b",1));
    if (change) trial.play(w,{type:"manual",actor:"a",change});
    const own=openWorld(w,["a"],["a","b"]), card=cards(own,"a").find(c=>c.category==="attack");
    assert.deepEqual(forecast(own,{...card.command,targets:["b"]}).targets,[{id:"b",chance:null,bonus:null,dc:null,...edge}]);
  }
});
