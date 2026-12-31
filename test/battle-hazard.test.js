import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, cards, copy, kit, load, ref } from "../tools/battle/core.mjs";
import { respond } from "../tools/battle/drive.mjs";
import { play } from "../tools/battle/audit.mjs";

const { places, guardianOfFaith } = await load("data/places");
const { importHazard } = await load("engine/customAction");
const { withSites } = await load("engine/sites");

test("Перевод всех опасностей мастера сохраняет спасброски, урон, состояния и сроки", () => {
  let total = 0;
  for (const [id,place] of [...Object.entries(places).map(([id,p]) => [id,p.what]), ["guardian",guardianOfFaith]]) {
    for (const reach of [place.inside,place.near]) for (const edge of ["step","enter","turnStart","turnEnd","appear","swept"]) {
      const h = reach?.[edge];
      if (!h) continue;
      const p = importHazard(book,copy(h),id,place.name);
      assert.ok(p,id + " " + edge);
      assert.equal(p.how,kit.auto);
      assert.equal(p.check?.check,h.check?.kind);
      assert.equal(p.check?.dc,h.check?.dc.fixed ?? (h.check && kit.spellDc));
      assert.equal(p.check?.ability.id,h.check?.ability);
      assert.equal(p.check?.half,h.check?.half);
      const expected = h.outcome.fail ?? h.outcome.always;
      const actual = h.check ? p.do : p.anyway;
      assert.equal(actual.length,expected.length);
      for (const [i,e] of expected.entries()) {
        const d = actual[i];
        assert.equal(d.do,e.kind);
        if (e.kind === "apply") {
          assert.deepEqual(d.what.with.map(x=>x.id),e.effect.conditions);
          assert.equal(d.what.parts.length,Number(!!e.effect.tick)+Number(!!e.effect.retry)+Number(!!e.effect.escape));
          if (e.effect.until[0].leave) assert.equal(d.lasts.t,"leave");
          if (e.effect.until[0].minutes) assert.deepEqual(d.lasts,kit.minutes(e.effect.until[0].minutes));
          if (e.effect.until[0].manual) assert.equal(d.lasts.t,"forever");
        } else {
          const { dice,type } = e.parts[0];
          assert.equal(d.type.id,type);
          assert.deepEqual(d.n,dice.fixed ?? kit.d(dice.n,dice.d));
        }
      }
      total++;
    }
  }
  assert.equal(total,18);
});

function trigger(id, h, variant = 0) {
  const world = arena(book, [actor("a",{position:at(0)}), actor("b",{hp:90,maxHp:90,position:at(1)})]);
  const preset = places[id]?.what;
  const what = preset ?? { ...places.gas.what, inside:{step:h} };
  const w = withSites(world,[{what,at:at(1),uid:id}]);
  run(w,{type:"manual",actor:"b",change:{op:"trigger",key:id}},variant);
  return w;
}
function run(w,cmd,variant=0) {
  const result = play(w,cmd,q => respond(q,{variant}));
  assert.equal(result.kind,"done",result.reason);
  w.state=copy(result.after);
  return result;
}

test("Эффект после ухода из слизи и плесени жжёт в начале хода, плесень проходит при спасброске", () => {
  for (const id of ["green-slime","yellow-mold"]) {
    const w = trigger(id,places[id].what.inside.step);
    const before = w.state.actors.b.hp;
    assert.equal(before,id === "green-slime" ? 85 : 80);
    run(w,{type:"next",actor:"a"});
    assert.equal(w.state.actors.b.hp,before-5);
    run(w,{type:"move",actor:"b",to:at(2)});
    assert.ok(w.state.active.some(a=>a.bearer==="b"));
    run(w,{type:"next",actor:"b"},1);
    assert.equal(w.state.active.some(a=>a.bearer==="b"),id==="green-slime");
    if (id === "green-slime") {
      run(w,{type:"next",actor:"a"});
      assert.equal(w.state.actors.b.hp,before-10);
    }
  }
});

test("При освобождении из паутины носитель выбирает навык и тратит своё действие", () => {
  const h = places.webs.what.inside.step;
  for (const [variant,skill] of [[0,kit.skills.athletics],[2,kit.skills.acrobatics]]) {
    const w = trigger("webs",h);
    const effect = w.state.active.find(a=>a.bearer==="b");
    assert.ok(effect);
    assert.ok(!cards(w,"a").some(c=>c.command.active===effect.key));
    run(w,{type:"next",actor:"a"});
    const card = cards(w,"b").find(c=>c.command.active===effect.key);
    assert.ok(card && !card.reason);
    const r = play(w,card.command,q => q.kind === "choose" ?
      [q.options.find(o=>o.id===skill.id || o.id===ref(skill)).id] : respond(q,{variant}));
    assert.equal(r.kind,"done",r.reason);
    assert.equal(r.after.actors.b.turn.action,0);
    assert.ok(!r.after.active.some(a=>a.key===effect.key));
  }
});

test("Своё место с уроном и состоянием при успехе причиняет лишь половину урона", () => {
  const state = copy(places.gas.what.inside.step.outcome.fail[0]);
  const h = {check:{kind:"save",ability:"dex",dc:{fixed:12},half:true},outcome:{fail:[
    {kind:"damage",parts:[{dice:{fixed:14},type:"fire"}]},state
  ]}};
  const w = trigger("field",h,1);
  assert.equal(w.state.actors.b.hp,83);
  assert.equal(w.state.active.length,0);
});
