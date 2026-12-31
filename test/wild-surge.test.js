import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "../tools/battle/core.mjs";
import { wave, wildSurge } from "./battle-wave-cast.mjs";

test("К-3. Только заклинание чародея ненулевого круга, отказ мастера и к20 больше единицы",()=>{
  for(const config of [{known:[]},{cls:"wizard"},{skill:"spell:blade-ward",slot:0},{skip:true},{
    decide:q=>q.sides===20?[20]:undefined,
  }]) {
    const {done}=wave(40,config);
    assert.equal(done.path.some(q=>q.sides===100),false);
    if (!config.decide) assert.equal(done.path.some(q=>q.sides===20),false);
  }
});

for(let face=1;face<=99;face+=2) test("К-3. Волна "+face+"–"+(face+1),()=>{
  const row=wildSurge.rows.find(r=>r.to===face+1);
  assert.ok(row?.name);
  let first;
  for(const n of [face,face+1]) {
    const {w,command,done}=wave(n);
    const die=done.path.find(q=>q.sides===100);
    assert.ok(die,JSON.stringify(done.path).slice(0,512));
    assert.equal(done.path.filter(q=>q.sides===100).length,1);
    assert.deepEqual(done.answers[die.key],[n]);
    assert.equal(done.notices.filter(x=>x.kind==="tell" && x.name===row.name).length,1);
    assert.equal(w.state.actors.a.slots[1],face===59?4:3);
    if (face === 29) assert.equal(done.path.filter(q=>q.kind==="point").length,1);
    if (face === 69 || face === 89 || face === 87) {
      const [ref,...bearers] = face === 69 ? ["effect:wild-magic-hidden","a","b"]
        : face === 89 ? ["effect:wild-magic-unheard","a"] : ["effect:fly","b"];
      assert.deepEqual(w.state.active.filter(a=>a.ref===ref).map(a=>a.bearer).sort(),bearers);
    }
    if(face===99)assert.equal(w.state.actors.a.stock["pool:sorcery-points"].used,0);
    if (n===1) for(const invalid of [0,1.5,101]) {
      const status=resolve({...w,state:done.before},command,{...done.answers,[die.key]:[invalid]});
      assert.equal(status.kind,"invalid");
    }
    if (!first) first=done.after;
    else assert.deepEqual(done.after,first);
  }
});

test("Волна 59 возвращает младшую из обычных ячеек и ячеек договора, 99 весь запас",()=>{
  const source={skill:"spell:fly",slot:3};
  const pact={max:2,left:1,level:2};
  for (const left of [1,2]){
    const {hero}=wave(59,{...source,hero:{pact:{...pact,left}}});
    assert.equal(hero.pact.left,2);
    assert.equal(hero.slots[3],left===1?2:3);
  }
  assert.equal(wave(99).hero.stock["pool:sorcery-points"].used,0);
});

test("У модрона и флампов мастер заполняет карточки, единорог получает данные из книги",()=>{
  for(const [face,count,blank] of [[5,1,true],[37,6,true],[47,1,false]]) {
    const {w,done}=wave(face,{decide:q=>q.sides===6?[6]:undefined});
    const bodies=Object.values(w.state.actors).filter(u=>u.summonedBy==="a");
    assert.equal(bodies.length,count);
    assert.equal(new Set(bodies.map(u=>u.position.x+"/"+u.position.y)).size,count);
    // Стаю мастер ставит одним выбором.
    assert.equal(done.path.filter(q=>q.kind==="point" && q.who==="gm").length,1);
    for(const u of bodies) {
      assert.equal(!!u.noHp,blank);
      assert.ok(w.state.clock.order.includes(u.id));
      const minion=w.state.active.find(a=>a.kind==="being" && a.bearer===u.id);
      assert.equal(minion.under,"gm");
      assert.equal(minion.expiry[0].rounds,10);
      if (face===37) assert.ok(w.state.active.some(a=>a.ref==="effect:frightened" && a.parent===minion.key));
      if (face===47) assert.equal(u.species,"creature:unicorn");
    }
  }
});
