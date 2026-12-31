import test from "node:test";
import assert from "node:assert/strict";
import { forecast } from "../dist/engine/forecast.js";
import { actor } from "../dist/engine/world.js";
import { at, hero, npc, game, play, hp, blocked, blade } from "./engine-trial.js";

const strike = { type:"attack", actor:"a", weapon:"sword", point:at(1) };
const hidden = () => game(hero("a",0,{ player:true }),npc("b",1,{hiddenFrom:["a"],hp:4}));
test("В-55. Вслепую одинаковый прицел и две кости для промаха в пустую клетку и по скрытому", () => {
  const fog = hidden(), empty = game(hero("a",0,{player:true}));
  const peek = forecast(empty,strike);
  assert.ok(peek.legal);
  assert.deepEqual(peek.targets,[]);
  assert.deepEqual(forecast(fog,strike),peek);
  const a = play(fog,strike,[[16,2]]), b = play(empty,strike,[[16,2]]);
  assert.deepEqual(a.path,b.path);
  assert.equal(b.path[0].plan.mode,"disadvantage");
  for (const [w,res] of [[fog,a],[empty,b]]) {
    assert.equal(w.state.actors.a.turn.action,0);
    assert.deepEqual(res.notices.find(n=>n.kind==="miss").at,at(1));
    assert.doesNotMatch(JSON.stringify([w.state,res.notices]),/@aim/);
  }
  const miss = play(game(hero("a",0)),strike,[[20,20]]).notices;
  assert.equal(miss.at(-1).kind,"miss");
  assert.equal(miss.at(-1).crit,undefined);
});
test("Видимую цель выбирают по имени. Скрытая получает урон без вопроса об оглушении", () => {
  const w = hidden(), b = w.state.actors.b;
  const clear = game(hero("a",0),npc("b",1));
  blocked(clear,strike);
  blocked(w,{ ...strike, targets:[b.id] });
  blocked(w,{ ...strike, point:at(0) });
  blocked(w,{ ...strike, point:at(2) });
  blocked(w,{ ...strike, point:at(.5) });
  blocked(w,{ ...strike, place:"missing" });
  const { notices } = play(w,strike,[[17,12],4]);
  assert.deepEqual(notices.find(n=>n.kind==="hit").at,at(1));
  assert.deepEqual(notices.find(n=>n.kind==="damage").at,at(1));
  assert.equal(hp(w),0);
  assert.equal(w.state.actors.b.dead,true);
});
test("Атака по настоящему участку с КД, уязвимостью и проломом. Другие секции остаются", () => {
  const w=game(hero("a",0,{},blade({damage:"fire",plus:6})),npc("b",9));
  w.state.active.push({ key:"wall", kind:"zone", source:"a", bearer:"a", slot:6, ref:"zone:wall-of-ice-panels",
    origin:"spell:wall-of-ice", cast:"ice", created:0, hp:30, choices:{}, stacks:1, expiry:[], spare:[], at:at(1),
    area:{ s:"cells", cells:[at(1),at(2),at(3),at(4)], size:4 } });
  const cmd = { ...strike, place:"wall" };
  blocked(w,{ ...cmd, point:at(1,1) });
  assert.ok(forecast(w,cmd).legal);
  const { notices } = play(w,cmd,[16,7]);
  assert.deepEqual(w.state.active[0].gaps,[at(1),at(2)]);
  assert.deepEqual(w.state.active[0].pieces.map(p=>p.hp),[30]);
  const hit=notices.find(n=>n.kind==="damage");
  assert.equal(hit.amount,30);
  assert.equal(hit.place,"wall");
  assert.equal(hit.to,undefined);
  assert.deepEqual(hit.at,at(1));
  assert.doesNotMatch(JSON.stringify([notices,w.state]),/@aim/);
  w.state.actors.a.turn=actor("a").turn;
  blocked(w,cmd);
});
