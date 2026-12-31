import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, kit, ref } from "../tools/battle/core.mjs";
import { act, next } from "./battle-mob.mjs";

const manual=(w,change,actor="a")=>act(w,{type:"manual",actor,change});
const victim=actor("b",{species:"creature:test-subject",position:at(1),hp:50});
function seed(immune) {
  const guards=immune?[kit.immuneTo([kit.conditions[immune]])]:[];
  return arena(book.extend([{...victim,guards,parts:[]}]),[actor("a"),structuredClone(victim)]);
}
for(const [cause,also] of [
  ["mob:paralyzing-venom","paralyzed"],["mob:chuul-venom","paralyzed"],["mob:sleeping-venom","unconscious"],
  ["rune-stone","incapacitated"],["enchantment-hypnotic-gaze","incapacitated"],["hypnotic-pattern","incapacitated"],
  ["modify-memory","incapacitated"],
]) test(cause+" действует отдельно от производного состояния "+also,()=>{
  const id="effect:"+cause;
  const root=book.of("effect",id);
  assert.deepEqual(root.also.map(ref),["effect:"+also]);
  const main=root.with[0].id;
  const cmd={op:"apply",ref:id,targets:["b"],rounds:1};
  const w=seed();
  manual(w,cmd);
  const parent=w.state.active.find(e=>e.ref===id);
  const extra=w.state.active.find(e=>e.ref==="effect:"+also);
  assert.ok(parent && extra);
  assert.equal(extra.parent,parent.key);
  assert.equal(extra.source,"a");
  assert.equal(extra.bearer,"b");
  assert.equal(extra.cast,parent.cast);
  next(w,q=>q.kind==="reaction"?[]:undefined);
  next(w);
  assert.ok(!w.state.active.some(e=>e.key===extra.key || e.key===parent.key));
  for(const immune of [main,also]){
    const other=seed(immune);
    manual(other,cmd);
    assert.equal(other.state.active.some(e=>e.ref===id),immune!==main);
    assert.ok(!other.state.active.some(e=>e.ref==="effect:"+also));
  }
});

test("Скрытие действует и на связанную запись, снятие следствия не снимает причину",()=>{
  const w=seed();
  manual(w,{op:"apply",ref:"effect:mob:paralyzing-venom",targets:["b"],hidden:true});
  const [root,child]=w.state.active;
  assert.equal(child.parent,root.key);
  for(const hidden of [true,false,true]){
    if(hidden!==!!w.state.active[0].hidden)manual(w,{op:"hide",key:root.key,hidden});
    assert.deepEqual(w.state.active.map(a=>!!a.hidden),[hidden,hidden]);
  }
  manual(w,{op:"remove",key:child.key});
  assert.deepEqual(w.state.active.map(a=>a.key),[root.key]);
});
