// Состояния и истощение в бою. PHB RU, с. 290–292 и SRD 5.1, Appendix PH-A.
import assert from "node:assert/strict";
import test from "node:test";
import { resolve, statSpeed, value, kit } from "../tools/battle/core.mjs";
import { active, at, attack, blade, blocked, cast, game, hero, move, next, play } from "./engine-trial.js";

const { stats, conditions }=kit;
const bow=blade({id:"bow",name:"Лук",mode:"ranged",range:80,long:320,tags:["weapon","rangedWeapon"],props:["ranged"],ability:"dex"});
const six=["str","dex","con","int","wis","cha"];
const manual=(w,actor,change,script=[])=>play(w,{type:"manual",actor,change},script);
const put=(w,id,ref,extra={})=>manual(w,id,{op:"apply",ref:"effect:"+ref,rounds:10,...extra});
/** «a» несёт состояние, «b» его источник рядом, «c» стрелок в тридцати футах. */
function scene(...states) {
  const w=game(hero("a",0,{side:"party"}),hero("b",1,{side:"foe"}),
    {...hero("c",0,{side:"foe"}),position:at(0,6),items:[{id:"bow",held:true,name:"Лук",kind:"weapon",count:1,weapon:bow}]});
  for(const s of states) w.state=play(w,{type:"manual",actor:"b",change:{op:"apply",ref:"effect:"+s,rounds:10,targets:["a"]}}) && w.state;
  return w;
}
const question=(w,cmd)=>resolve(w,cmd,{});
function attackMode(w,actor,target,weapon="sword") {
  const copy={...w,state:structuredClone(w.state)};
  copy.state.clock.current=actor;
  const q=question(copy,{type:"attack",actor,targets:[target],weapon});
  return q.kind==="invalid"?"нельзя":q.questions[0].plan.mode;
}
const shotCrits=(w,actor,weapon="sword")=>{
  const copy={...w,state:structuredClone(w.state)};
  copy.state.clock.current=actor;
  const {notices}=play(copy,{type:"attack",actor,targets:["a"],weapon},q=>q.kind==="roll"?Array(q.count).fill(q.purpose==="attack"?18:1):[]);
  return notices.some(n=>n.kind==="hit" && n.crit);
};
function check(w,what) {
  const {path,notices}=play({...w,state:structuredClone(w.state)},{type:"manual",actor:"a",change:{op:"check",...what,dc:5,targets:["a"]}},q=>Array(q.count).fill(20));
  return path[0]?.plan.mode ?? (notices.find(n=>["save","check"].includes(n.kind)).pass?"успех":"провал");
}
function row(w) {
  const mode=m=>m==="normal"?"":m;
  const now={...w,state:structuredClone(w.state)};
  return { own:mode(attackMode(w,"a","b")), near:mode(attackMode(w,"b","a")), crit:shotCrits(w,"b"), far:mode(attackMode(w,"c","a","bow")), farCrit:shotCrits(w,"c","bow"),
    saves:six.flatMap(save=>{ const m=mode(check(w,{save})); return m?[save+" "+m]:[]; }), check:mode(check(w,{skill:"athletics"})),
    speed:value(now,statSpeed("walk"),"a").value };
}
const plain={own:"",near:"",crit:false,far:"",farCrit:false,saves:[],check:"",speed:30};
const helpless={own:"нельзя",near:"advantage",far:"advantage",saves:["str провал","dex провал"],speed:0};
const table={
  blinded:{own:"disadvantage",near:"advantage",far:"advantage"},
  charmed:{own:"нельзя"},
  deafened:{},
  frightened:{own:"disadvantage",check:"disadvantage"},
  grappled:{speed:0},
  incapacitated:{own:"нельзя"},
  invisible:{own:"advantage",near:"disadvantage",far:"disadvantage"},
  paralyzed:{...helpless,crit:true},
  petrified:helpless,
  poisoned:{own:"disadvantage",check:"disadvantage"},
  prone:{own:"disadvantage",near:"advantage",far:"disadvantage"},
  restrained:{own:"disadvantage",near:"advantage",far:"advantage",saves:["dex disadvantage"],speed:0},
  stunned:helpless,
  // Бессознательный ещё и лежит, поэтому издали преимущество и помеха гаснут.
  unconscious:{...helpless,crit:true,far:""},
};
test("PHB 290–292. Каждое состояние меняет ровно свои броски и скорость",()=>{
  assert.deepEqual(row(scene()),plain);
  for(const [id,expected] of Object.entries(table)) assert.deepEqual(row(scene(id)),{...plain,...expected},id);
});

test("Сочетания по два. Преимущество и помеха гаснут, запрет и ноль скорости сильнее",()=>{
  const sum=(a,b)=>a===b||!b?a:!a?b:a==="нельзя"||b==="нельзя"?"нельзя":"";
  const names=Object.keys(table), rows=Object.fromEntries(names.map(id=>[id,row(scene(id))]));
  // Окаменевшему яд не мешает (PHB 291), бессознательный уже лежит, ослеплённый, окаменевший и бессознательный не видят источник испуга.
  const special=new Set(["petrified poisoned","prone unconscious","blinded frightened","frightened petrified","frightened unconscious"]);
  for(const [i,a] of names.entries()) for(const b of names.slice(i+1)) {
    if(special.has(a+" "+b)) continue;
    const x=rows[a],y=rows[b],both=row(scene(a,b));
    for(const k of ["own","near","check"]) assert.equal(both[k],
      // В-55. Вслепую всегда с помехой, преимущество её не гасит.
      (k==="own" && a==="blinded" && x.own!==y.own && y.own!=="нельзя") || (k==="near" && [a,b].includes("invisible"))?"disadvantage":sum(x[k],y[k]),a+" + "+b+" "+k);
    assert.equal(both.crit,x.crit||y.crit,a+b);
    assert.equal(both.speed,Math.min(x.speed,y.speed),a+b);
  }
});
test("PHB 291. Истощение копит ступени, испуг мешает только при видимом источнике",()=>{
  for(let level=0;level<=5;level++) {
    const w=scene();
    manual(w,"a",{op:"exhaustion",level});
    const r=row(w), low=level>=3?"disadvantage":"";
    assert.deepEqual([r.check,r.own,r.saves.length,r.speed,value(w,stats.maxHp,"a").value],
      [level?"disadvantage":"",low,level>=3?6:0,level>=5?0:level>=2?15:30,level>=4?30:60],"ступень "+level);
  }
  const w=scene();
  manual(w,"a",{op:"exhaustion",level:6});
  assert.equal(w.state.actors.a.dead,true);
  const afraid=scene("frightened");
  afraid.state.actors.b.hiddenFrom=["a"];
  assert.equal(check(afraid,{skill:"athletics"}),"normal");
  assert.equal(attackMode(afraid,"a","c","sword"),"нельзя");
});
test("PHB 192. Уклонение мешает видимому врагу и гаснет при нулевой скорости и недееспособности",()=>{
  for(const [state,near,dex] of [[undefined,"disadvantage","advantage"],["grappled","normal","normal"],["incapacitated","normal","normal"],
      ["restrained","advantage","disadvantage"],["poisoned","disadvantage","advantage"]]) {
    const w=scene();
    play(w,cast("a",{kind:"skill",id:"dodge"}));
    if(state) manual(w,"b",{op:"apply",ref:"effect:"+state,rounds:10,targets:["a"]});
    assert.deepEqual([attackMode(w,"b","a"),check(w,{save:"dex"})],[near,dex],state);
  }
});
test("Беспомощность обрывает концентрацию и отпускает схваченных",()=>{
  for(const [id] of Object.entries(table)) {
    const w=game(hero("a",0,{side:"party",known:["spell:bless"],slots:{1:1}}),hero("b",1,{side:"foe"}));
    play(w,{...cast("a",{kind:"spell",id:"bless"}),targets:["a"]});
    manual(w,"a",{op:"apply",ref:"effect:grappled",rounds:10,targets:["b"]});
    manual(w,"b",{op:"apply",ref:"effect:"+id,rounds:10,targets:["a"]});
    const lost=["incapacitated","paralyzed","petrified","stunned","unconscious"].includes(id);
    assert.equal(!!w.state.actors.a.focus,!lost,id+" концентрация");
    assert.equal(!!active(w,conditions.grappled,"b"),!lost,id+" захват");
    assert.equal(!!active(w,conditions.prone,"a"),["prone","unconscious"].includes(id),id+" лежит");
  }
});
test("Захват без захватчика ставит мастер, и беспомощность самого схваченного его не снимает",()=>{
  const w=game(hero("a",0,{side:"party"}),hero("b",1,{side:"foe"}));
  manual(w,"a",{op:"conditions",exhaustion:0,states:["grappled","unconscious"].map(id=>({ref:"effect:"+id,active:true}))});
  for (const what of ["grappled","unconscious","prone"]) assert.ok(active(w,conditions[what],"a"),what);
});
// PHB, с. 170. Щит прибавляют к спасброску Ловкости, только когда действие нацелено на одного хозяина щита.
test("Защита «только ты цель» считает цели нападающего, а не свои",()=>{
  const shield={id:"shield",name:"Щит",kind:"armor",held:true,worn:true,count:1,armor:{cat:"shield",base:2,dex:false,max:null,stealth:false,str:0}};
  const w=game(hero("a",0,{side:"party",known:["spell:acid-splash"],spellDc:15,casting:"int"}),
    hero("b",1,{side:"foe",known:["skill:shield-master"],items:[shield]}),hero("c",2,{side:"foe"}));
  const bonus=targets=>{
    const {path}=play({...w,state:structuredClone(w.state)},{...cast("a",{kind:"spell",id:"acid-splash"}),targets},q=>Array(q.count).fill(Math.min(6,q.sides)));
    return path.find(q=>q.purpose==="save"&&q.who==="b").plan.groups[0].flat;
  };
  assert.equal(bonus(["b"])-bonus(["b","c"]),2);
  assert.equal(bonus(["b","c"]),bonus(["c","b"]));
});
