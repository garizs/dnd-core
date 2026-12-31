import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { freshTurn } from "../dist/engine/world.js";
import { resolve } from "../dist/engine/battle.js";
import { value } from "../dist/engine/value.js";
import { stats, conditions } from "../dist/skills/kit/index.js";
import { sneakAttack } from "../dist/skills/heroes/rogue.js";
import { rage, raging, rages } from "../dist/skills/heroes/barbarian.js";
import { divineSmite } from "../dist/skills/heroes/paladin.js";
import { shield, shieldBarrier } from "../dist/skills/spells/level1.js";
import { attack, game, hero, blade, npc, play, cast, hp, active, next, harm, move, blocked } from "./engine-trial.js";

test("01–03. Равенство, единица с высоким бонусом, 20 с удвоением только костей", () => {
  const w = game(hero("a",0), npc("b",1));
  play(w, attack(), [11, 5]);
  assert.equal(hp(w), 53);
  blocked(w, attack());
  const miss = game(hero("a",0,{},blade({ hit: 16 })), npc("b",1));
  assert.equal(play(miss, attack(), [1]).notices.find(x=>x.kind==="miss").total,21);
  assert.equal(hp(miss), 60);
  const crit = game(hero("a",0), npc("b",1,{ ac: 30 }));
  play(crit, attack(), [20, [3,4]]);
  assert.equal(hp(crit), 51);
  const other = game(hero("a",0,{},blade({ plus: 1, flat: 2 })), npc("b",1));
  play(other, attack(), [11,5]);
  assert.equal(hp(other), 50);
});
const apply = (who, what) => ({ type: "manual", actor: who, change: { op: "apply", ref: ref(what) } });
test("04. Два преимущества и помеха дают один бросок", () => {
  const w = game(hero("a",0), npc("b",1));
  play(w, apply("b",conditions.restrained));
  play(w, apply("b",conditions.prone));
  play(w, apply("a",conditions.poisoned));
  const shot = play(w, attack(), [13,4]);
  assert.equal(shot.path[0].count,1);
  assert.equal(hp(w),54);
});
const rogue = (two = false) => hero("a",0, { known:[ref(sneakAttack)], build:{classes:{rogue:3}},
  turn:freshTurn(two ? {attacks:2,action:0}: {}) }, blade({props:["finesse"],ability:"dex"}));
test("05–07,37. Плут добавляет 2к6 раз за ход, при помехе нельзя, в чужой ход удар вслед снова с добавкой", () => {
  const w = game(rogue(true),hero("b",1,{},null),hero("c",2,{side:"a"},null));
  play(w,attack(),[12,4,true,[4,5]]);
  assert.equal(hp(w),45);
  play(w,attack(),[12,4]);
  assert.equal(hp(w),39);
  next(w);
  const result = play(w,move("b",1,2),[true,13,4,true,[3,4],false]);
  assert.equal(hp(w),26);
  assert.equal(w.state.actors.a.turn.reaction,0);
  // PHB 195. Безоружный союзник также может ударить вслед, он отказывается.
  assert.deepEqual(result.path.filter(q=>q.kind==="reaction").map(q=>q.who), ["a","a","c"]);
  assert.equal(w.state.actors.c.turn.reaction, 1);
  const dis = game(rogue(),npc("b",1),hero("c",2,{side:"a"},null));
  play(dis,apply("a",conditions.poisoned));
  play(dis,attack(),[[14,17],4]);
  assert.equal(hp(dis),54);
});
test("08–10. Ярость добавляет к Силе, делит 9 вниз и гаснет в конце пустого хода", () => {
  for (const ability of ["str","dex"]) {
    const w = game(hero("a",0,{build:{classes:{barbarian:3}}},blade({ability})),npc("b",1));
    play(w,cast("a",rage));
    assert.equal(w.state.actors.a.stock[ref(rages)].used,1);
    assert.equal(w.state.actors.a.turn.bonus,0);
    play(w,attack(),[false,11,5]);
    assert.equal(hp(w),ability==="str"?51:53);
    play(w,harm("a",9));
    assert.equal(hp(w,"a"),56);
    next(w);
    assert.ok(active(w,raging));
    next(w); next(w);
    assert.ok(!active(w,raging));
  }
});
const mage = () => hero("b",1,{known:[ref(shield)],slots:{1:1}}, null);
const paladin = () => hero("a",0,{known:[ref(divineSmite)],slots:{1:1}});
test("11–12,15. Щит меняет исход до предложения кары, заканчивается перед ходом, при отказе целы цена и реакция", () => {
  const w = game(paladin(),mage());
  const {path} = play(w,attack(),[13,true]);
  assert.equal(path[1].who,"b");
  assert.equal(hp(w),60);
  assert.equal(w.state.actors.b.slots[1],0);
  assert.equal(w.state.actors.b.turn.reaction,0);
  assert.equal(w.state.actors.a.slots[1],1);
  assert.equal(value(w,stats.ac,"b").value,20);
  next(w);
  assert.equal(w.state.actors.b.turn.reaction,1);
  assert.equal(value(w,stats.ac,"b").value,15);
  assert.ok(!active(w,shieldBarrier));
  const skip = game(hero("a",0),mage());
  play(skip,attack(),[13,false,4]);
  assert.equal(hp(skip),54);
  assert.equal(skip.state.actors.b.turn.reaction,1);
  assert.equal(skip.state.actors.b.slots[1],1);
  const cover = game(hero("a",0),mage());
  cover.map = {...cover.map,cover:()=>2};
  play(cover,{...attack(),point:{x:10,y:0}},[17,true]);
  assert.equal(hp(cover),60);
});
test("13–14. Кара I против человека и крит по нежити, реакция цела", () => {
  const w = game(paladin(),npc("b",1));
  const one=play(w,attack(),[11,4,true,[2,6]]);
  assert.ok(one.notices.some(e=>e.kind==="damage" && e.damageType==="radiant" && e.amount===8));
  assert.equal(one.path.at(-1).sides,8);
  assert.equal(hp(w),46);
  assert.equal(w.state.actors.a.turn.reaction,1);
  assert.equal(w.state.actors.a.slots[1],0);
  const crit = game(paladin(),npc("b",1,{type:"undead"}));
  const two=play(crit,attack(),[20,[1,2],true,[3,4,5,6],[1,2]]);
  assert.deepEqual(two.path.filter(q=>q.damageType==="radiant").map(q=>[q.count,q.sides]),[[4,8],[2,8]]);
  assert.equal(hp(crit),34);
});
test("35–36. Временные хиты перед обычными, не бьют пропавшую цель", () => {
  const w = game(hero("a",0),hero("b",1,{ hp:10, maxHp:10, temp:4 }));
  play(w,harm("b",14));
  assert.equal(hp(w),0);
  assert.equal(w.state.actors.b.temp,0);
  assert.ok(active(w,conditions.unconscious));
  assert.ok(active(w,conditions.prone));
  const stale = game(hero("a",0,{turn:freshTurn({attacks:2})}),npc("b",1,{hp:4,maxHp:4}),npc("c",-1));
  play(stale,attack(),[14,4]);
  assert.equal(stale.state.actors.b.dead,true);
  blocked(stale,attack());
  play(stale,attack("a","c"),[14,4]);
  assert.equal(hp(stale,"c"),54);
});
test("Согласие на удар безрассудно даёт преимущество этому же удару, а не только следующему", () => {
  for (const [answer, mode] of [["0", "advantage"], [[], "normal"]]) {
    const w = game(hero("a", 0, { build: { classes: { barbarian: 6 } }, level: 6 }), npc("b", 1));
    let plan;
    play(w, attack("a", "b"), q => { if (q.kind === "roll") { plan ??= q.plan; return Array(q.count).fill(1); } return answer; });
    assert.equal(plan.mode, mode);
  }
});
