// Общие механики умений на полных героях. Строка таблицы — одно правило книги,
// её исполняет любая запись с тем же словом языка.
import assert from "node:assert/strict";
import test from "node:test";
import { at, cards, forecast as forecastOf, kit, rollDice, value } from "../tools/battle/core.mjs";
import { act, arm, bow, card, check, crit, dice, field, foe, great, hero, hit, hurt, mob, only, pass, rapier, saved, sword, until, use } from "./battle-hero.mjs";

const { stats }=kit;
const maneuver=(id,...rest)=>hero("a",0,"fighter",7,{sub:"battle-master",selected:["maneuver-"+id],picks:{"choice:maneuvers":["option:maneuver-"+id]},...rest[0]});
const armed={items:[{id:"sword",held:true,name:"Меч",kind:"weapon",count:1,weapon:sword}]};

test("Кость приёма и засады бросают вместе с уроном вложенного удара (PHB 74, XGE 41)",()=>{
  const parry=field(maneuver("riposte"),foe("b",1,armed));
  pass(parry);
  const back=hit(parry,"b","a","sword",q=>q.kind==="roll" && q.purpose==="attack" && q.who==="b"?[3]:undefined);
  assert.deepEqual(dice(back),[8,8]);
  assert.equal(hurt(back,"b"),1+3+1);

  const order=field(maneuver("commanders-strike"),hero("c",0,"fighter",3,{y:1}),foe("b",1));
  hit(order,"a","b");
  assert.deepEqual(dice(use(order,"a","skill:maneuver-commanders-strike",{targets:["c"]},q=>q.kind==="target"?["b"]:undefined)),[8,8]);

  // Засада длится личный первый ход: его и начинаем.
  const ambush=()=>{ const w=field(hero("a",0,"ranger",5,{sub:"gloom-stalker"}),foe("b",1)); act(w,{type:"start",actor:"a"}); return w; };
  const dread=ambush();
  const first=hit(dread,"a","b");
  assert.deepEqual(dice(first),[8,8,8]);
  assert.deepEqual(dice(hit(dread,"a","b")),[8]);
  // Кость засады удваивается, если критом стал сам дополнительный удар (PHB 196).
  const both=ambush();
  assert.deepEqual(dice(hit(both,"a","b","sword",crit)),Array(6).fill(8));
});

test("Урон по второму врагу берёт вид исходного удара (PHB 74)",()=>{
  const w=field(maneuver("sweeping-attack"),foe("b",1),foe("c",1,{y:1}));
  const {notices}=hit(w,"a","b","sword",q=>q.kind==="target"?["c"]:undefined);
  assert.deepEqual(notices.filter(n=>n.kind==="damage" && n.to==="c").map(n=>[n.amount,n.damageType]),[[1,"slashing"]]);
});

test("Ещё одна кость крита не удваивается (PHB 41, TCE 80, XGE 74)",()=>{
  for(const [name,options,weapon,answer,expected] of [
    ["Свирепые атаки",{selected:["savage-attacks"],arms:[great]},"great",crit,[6,6,6,6,6]],
    ["Свирепые атаки без крита",{selected:["savage-attacks"],arms:[great]},"great",undefined,[6,6]],
    ["Пронзатель",{feats:["piercer"],arms:[rapier]},"rapier",q=>q.kind==="reaction"?[]:crit(q),[8,8,8]],
    ["Орочье буйство",{feats:["orcish-fury"],arms:[great]},"great",undefined,[6,6,6]],
  ]) {
    const w=field(hero("a",0,"fighter",5,options),foe("b",1));
    assert.deepEqual(dice(hit(w,"a","b",weapon,answer)),expected,name);
  }
});

test("Мощный заговор ранит вполовину при успешном спасброске (PHB 118)",()=>{
  const cast=sub=>use(field(hero("a",0,"wizard",6,{sub,spells:["poison-spray"]}),foe("b",1)),"a","spell:poison-spray",{targets:["b"]},
    q=>saved(q) ?? (q.kind==="roll" && q.purpose==="damage"?[5,6]:undefined));
  assert.equal(hurt(cast("evocation"),"b"),5);
  assert.equal(hurt(cast("abjuration"),"b"),0);
});

test("Заклинание исходит от копии, но цена и числа остаются у заклинателя (PHB 63)",()=>{
  const w=field(hero("a",0,"cleric",6,{sub:"trickery",spells:["inflict-wounds"]}),foe("b",7));
  use(w,"a","skill:trickery-channel-divinity-invoke-duplicity",{point:{x:6,y:0}});
  w.state.actors.a.turn.action=1;
  assert.throws(()=>use(w,"a","spell:inflict-wounds",{targets:["b"]}));
  const result=use(w,"a","spell:inflict-wounds",{part:"Колдовать от копии",targets:["b"]});
  assert.equal(hurt(result,"b"),3);
  assert.equal(w.state.actors.a.slots[1],3);
});

test("Доплата ци поднимает круг практики (PHB 81)",()=>{
  const id="discipline-fist-of-four-thunders";
  const run=pick=>{
    const w=field(hero("a",0,"monk",11,{sub:"four-elements",selected:[id],picks:{"choice:elemental-disciplines":["option:"+id]}}),foe("b",1));
    const r=use(w,"a","skill:"+id,{},q=>q.kind==="reaction"?(pick===undefined?[]:[q.options[pick].id]):undefined);
    return [dice(r).length,w.state.actors.a.stock["pool:ki"].used];
  };
  assert.deepEqual([run(),run(0),run(1)],[[2,2],[3,3],[4,4]]);
});

test("Укус вампира лечит его и снижает предел хитов на некротический урон (SRD 5.1, Vampire)",()=>{
  const bite=(options={})=>{
    const w=field(mob("a","vampire",0),hero("b",1,"fighter",5,options));
    w.state.actors.a.hp=50;
    act(w,{type:"manual",actor:"b",change:{op:"apply",ref:"effect:restrained",rounds:10}});
    use(w,"a","skill:mob:bite",{targets:["b"]});
    return [w.state.actors.a.hp,w.state.actors.b.hp,value(w,stats.maxHp,"b").value,w];
  };
  const [vampire,left,max,w]=bite();
  assert.deepEqual([vampire,left,max],[53,100-5-3,97]);
  // Предел возвращает «Высшее восстановление», а «Подмога» при этом остаётся (PHB 211, 219).
  const c=hero("c",0,"cleric",9,{y:1,spells:["greater-restoration","aid"],slots:{2:1,5:1}});
  w.state.actors.c=c; w.state.clock.order.push("c"); w.state.clock.current="c";
  use(w,"c","spell:aid",{targets:["b"]});
  assert.equal(value(w,stats.maxHp,"b").value,102);
  c.turn.action=1; w.state.actors.c.turn.action=1;
  use(w,"c","spell:greater-restoration",{targets:["b"]},q=>q.kind==="choose"?[(q.options.find(o=>o.name.includes("Максимум")) ?? q.options[0]).id]:undefined);
  assert.equal(value(w,stats.maxHp,"b").value,105);
});

test("Последствие спасброска от умения знает, кто его вызвал (PHB 59, XGE 49)",()=>{
  // Изгнанная нежить гибнет до порога своего уровня.
  const turn=(level,kind)=>{
    const w=field(hero("a",0,"cleric",level),mob("b",kind,2));
    use(w,"a","skill:channel-divinity-turn-undead");
    return !!w.state.actors.b?.dead || !w.state.actors.b;
  };
  assert.deepEqual([["zombie",4],["zombie",5],["ghoul",7],["ghoul",8],["ghast",10],["ghast",11]].map(([k,n])=>turn(n,k)),
    [false,true,false,true,false,true]);
});

test("«С прошлого хода» считает всё после конца своего прежнего хода (PHB 48)",()=>{
  const raging=w=>w.state.active.some(a=>a.ref==="effect:rage");
  const start=()=>{
    const w=field(hero("a",0,"barbarian",11),foe("b",1,armed));
    use(w,"a","skill:rage",{},undefined,false);
    hit(w,"a","b","sword",undefined,false);
    pass(w);
    return w;
  };
  const hurtOnly=start(); // Ударили между ходами, сам в свой ход не бил.
  hit(hurtOnly,"b","a","sword",q=>q.purpose==="damage"?[8]:undefined); pass(hurtOnly); pass(hurtOnly);
  assert.equal(raging(hurtOnly),true);
  for(let i=0;i<2;i++) pass(hurtOnly);
  assert.equal(raging(hurtOnly),false,"урон до прошлого хода уже не считается");
  const quiet=start(); pass(quiet); pass(quiet);
  assert.equal(raging(quiet),false);
  // Непреклонная ярость, PHB 49: Сл 10, затем 15.
  const stand=start(); stand.state.actors.a.hp=1;
  const asked=[];
  const fall=()=>hit(stand,"b","a","sword",q=>q.kind==="roll" && q.purpose==="save"?(asked.push(q.dc),[11]):q.purpose==="damage"?[8]:undefined);
  fall(); assert.equal(stand.state.actors.a.hp,1);
  stand.state.actors.b.turn.action=1; fall();
  assert.deepEqual(asked,[10,15]);
  assert.equal(stand.state.actors.a.hp,0);
});

test("Скрытая атака один на один и по прочитанному врагу, уход без удара вслед (XGE 49, 51; PHB 168)",()=>{
  const stab=(sub,ready,extra=[])=>{
    const w=field(hero("a",0,"rogue",9,{sub,arms:[rapier]}),foe("b",1,armed),...extra);
    ready?.(w);
    return [w,dice(hit(w,"a","b","rapier")).length];
  };
  assert.equal(stab("thief")[1],1);
  assert.equal(stab("inquisitive")[1],1);
  assert.equal(stab("inquisitive",w=>use(w,"a","skill:inquisitive-insightful-fighting",{targets:["b"]},q=>q.who==="a" && q.kind==="roll"?[18]:undefined))[1],6);
  assert.equal(stab("swashbuckler",undefined,[foe("c",1,{y:1})])[1],1,"рядом есть третий");
  const leaves=w=>act(w,{type:"move",actor:"a",to:{x:-4,y:0}},undefined,true).asked.length;
  const [duel,count]=stab("swashbuckler");
  assert.equal(count,6);
  assert.equal(leaves(duel),0);
  assert.ok(leaves(stab("thief")[0])>0);
  const mobile=field(hero("a",0,"fighter",5,{feats:["mobile"]}),foe("b",1,armed));
  hit(mobile,"a","b","sword",q=>q.kind==="roll" && q.purpose==="attack"?[2]:undefined);
  assert.equal(leaves(mobile),0,"Подвижный: и после промаха");
});

test("Отбитый до нуля снаряд ловят и бросают обратно той же реакцией за очко ци (PHB 78)",()=>{
  const archer=foe("b",4,{items:[{id:"bow",held:true,name:"Лук",kind:"weapon",count:9,weapon:bow}]});
  const shoot=damage=>{
    const w=field(archer,hero("a",0,"monk",6,{arms:[]}));
    const r=hit(w,"b","a","bow",q=>q.kind==="roll" && q.purpose==="damage" && q.who==="b"?[damage]:q.kind==="choose"?["yes"]:undefined);
    return [hurt(r,"a"),hurt(r,"b"),w.state.actors.a.stock["pool:ki"]?.used ?? 0,w.state.actors.a.turn.reaction];
  };
  // Снижение 1к10 + Ловкость + уровень = 9, обратно летит кость монаха + Ловкость.
  assert.deepEqual([shoot(8),shoot(8)][0],[0,1+2,1,0]);
  const heavy=field(foe("b",4,{items:[{id:"bow",held:true,name:"Лук",kind:"weapon",count:9,weapon:{...bow,dice:[2,8]}}]}),hero("a",0,"monk",6,{arms:[]}));
  assert.equal(hurt(hit(heavy,"b","a","bow",q=>q.kind==="roll" && q.purpose==="damage" && q.who==="b"?[8,8]:undefined),"a"),16-9);
});

test("Удар вслед из записи умения: вход в досягаемость, Отход перед «Стражем» (PHB 168, 170)",()=>{
  const glaive=arm({id:"glaive",name:"Глефа",tags:["weapon","armed","meleeWeapon","martial","twoHanded","glaive"],props:["heavy","twoHanded","reach"],range:10,dice:[1,10]});
  const pole=()=>{ const a=hero("a",0,"fighter",5,{feats:["polearm-master"],arms:[glaive]}); a.items[0].baseId="glaive"; return a; };
  const near=field(foe("b",5),pole());
  assert.equal(hurt(act(near,{type:"move",actor:"b",to:{x:2,y:0}}),"b"),1+3);
  const after=field(pole(),foe("b",1));
  hit(after,"a","b","glaive");
  const butt=use(after,"a","skill:polearm-master",{targets:["b"],weapon:"glaive"});
  assert.deepEqual([dice(butt),butt.notices.find(n=>n.kind==="damage").damageType],[[4],"bludgeoning"]);
  const leave=feats=>{
    const w=field(foe("b",1),hero("a",0,"fighter",5,{feats}));
    use(w,"b","skill:disengage");
    act(w,{type:"move",actor:"b",to:{x:4,y:0}});
    return w.state.actors.b.position.x;
  };
  assert.deepEqual([leave([]),leave(["sentinel"])],[4,1]);
});

test("Сфера неуязвимости не пускает внутрь чужие заклинания до пятого круга (PHB RU, с. 281)",()=>{
  const start=slots=>{
    const w=field(hero("a",0,"wizard",12,{spells:["globe-of-invulnerability"],slots:{6:1}}),
      hero("b",8,"wizard",12,{side:"foe",spells:["fire-bolt","fireball","chain-lightning"],slots}));
    use(w,"a","spell:globe-of-invulnerability");
    w.state.clock.current="b";
    return w;
  };
  const fire=(w,slot)=>hurt(use(w,"b","spell:fireball",{slot,point:{x:0,y:0}}),"a");
  assert.deepEqual([fire(start({3:1}),3),fire(start({5:1}),5),fire(start({6:1}),6)],[0,0,0],"старшая ячейка круг заклинания не поднимает, PHB 245");
  assert.ok(hurt(use(start({6:1}),"b","spell:chain-lightning",{slot:6,targets:["a"]}),"a")>0,"шестой круг проходит");
  assert.equal(hurt(use(start({}),"b","spell:fire-bolt",{targets:["a"]}),"a"),0);
  const inner=start({3:1}); inner.state.actors.b.position={x:1,y:0};
  assert.equal(fire(inner,3),8,"изнутри барьер не мешает");
});

test("Призванный элементаль после срыва концентрации остаётся врагом, по сроку исчезает (PHB RU, с. 266)",()=>{
  const call=()=>{
    const w=field(hero("a",0,"druid",9,{spells:["conjure-elemental"],slots:{5:1}}),foe("b",12));
    const c=cards(w,"a",true).find(c=>c.command.skill==="spell:conjure-elemental");
    act(w,{...c.command,point:{x:3,y:0}});
    return [w,w.state.active.find(a=>a.kind==="being").bearer];
  };
  const [w,id]=call();
  assert.equal(w.state.actors[id].side,"party");
  act(w,{type:"manual",actor:"a",change:{op:"damage",n:30,damageType:"fire",targets:["a"]}},q=>q.purpose==="save"?[1]:undefined);
  assert.equal(w.state.actors.a.focus,undefined);
  assert.ok(w.state.actors[id]);
  assert.notEqual(w.state.actors[id].side,"party");
  // Час считается с призыва.
  act(w,{type:"manual",actor:"a",change:{op:"time",minutes:59}});
  assert.ok(w.state.actors[id]);
  act(w,{type:"manual",actor:"a",change:{op:"time",minutes:1}});
  assert.equal(w.state.actors[id],undefined);
});

test("Засада прячет только от тех, кто не заметил, атака её раскрывает (PHB 177, 194)",()=>{
  const wise={scores:{str:10,dex:10,con:10,int:10,wis:20,cha:10}}, dull={scores:{...wise.scores,wis:10}};
  const lurk=die=>{
    const w=field(hero("a",0,"rogue",3,{arms:[bow]}),foe("b",4,dull),foe("c",5,wise));
    use(w,"a","skill:hide",{},q=>q.kind==="roll"?[die]:undefined);
    w.state.actors.a.turn.action=1;
    return w;
  };
  const mode=(w,to)=>hit(structured(w),"a",to,"bow").asked.find(q=>q.purpose==="attack").plan.mode;
  const structured=w=>({...w,state:structuredClone(w.state)});
  const seen=lurk(5);
  assert.deepEqual([seen.state.active.length,mode(seen,"b")],[0,"normal"],"7 меньше любой Внимательности");
  const half=lurk(10); // 12: против пассивных 10 и 15.
  assert.deepEqual([mode(half,"b"),mode(half,"c")],["advantage","normal"]);
  hit(half,"a","b","bow");
  assert.equal(half.state.active.length,0);
});

test("Под «Замедлением» заклинание вязнет и ждёт действия следующего хода (PHB 225)",()=>{
  const start=()=>{
    const w=field(hero("a",0,"wizard",5,{spells:["fire-bolt","magic-missile"],slots:{1:2}}),foe("b",3));
    act(w,{type:"manual",actor:"a",change:{op:"apply",ref:"effect:slow",rounds:10,targets:["a"]}});
    const r=use(w,"a","spell:magic-missile",{slot:1,targets:["b"]},q=>q.kind==="roll" && q.count===1 && rollsD20(q)?[15]:undefined);
    assert.equal(hurt(r,"b"),0);
    assert.equal(w.state.actors.a.slots[1],1);
    return w;
  };
  const rollsD20=q=>q.plan?.groups.some(g=>g.dice.some(d=>d.d===20));
  const w=start(), finish=w=>cards(w,"a").find(c=>c.command.skill==="effect:slow-spell");
  assert.equal(finish(w),undefined,"в тот же ход завершить нечем");
  pass(w); pass(w);
  assert.ok(hurt(act(w,finish(w).command,q=>q.kind==="target"?["b"]:q.kind==="roll" && rollsD20(q)?[15]:undefined),"b")>0);
  assert.equal(w.state.actors.a.slots[1],1);
  assert.equal(finish(w),undefined);
  const late=start(); for(let i=0;i<3;i++) pass(late);
  assert.equal(finish(late),undefined,"не успел — пропало");
});

test("Удар уводят в другую цель: тот же бросок сверяют с её КД (PHB 118, TCE 44, XGE 20, 42)",()=>{
  const rune={id:"rune",ref:"item:rune-cloud-item",kind:"item",name:"Руна",count:1};
  for(const [name,who,die,expected] of [
    ["Инстинктивное очарование",{cls:"wizard",level:6,sub:"enchantment"},15,"b"],
    ["Инстинктивное очарование",{cls:"wizard",level:6,sub:"enchantment"},12,"miss"],
    ["Облачная руна",{cls:"fighter",level:3,sub:"rune-knight",selected:["rune-cloud"],items:[rune]},15,"b"],
    ["Облачная руна",{cls:"fighter",level:3,sub:"rune-knight",selected:["rune-cloud"],items:[rune]},12,"miss"],
    ["Пьяная походка",{cls:"monk",level:6,sub:"drunken-master"},2,"b"],
  ]) {
    const {cls,level,...rest}=who;
    const w=field(hero("a",0,cls,level,rest),mob("z","orc",1),foe("b",0,{y:1,ac:18}));
    pass(w,undefined,false);
    const r=use(w,"z","skill:mob:greataxe",{targets:["a"]},q=>q.kind==="roll" && q.purpose==="attack"?[die]:q.kind==="target"?["b"]:only(name)(q));
    assert.equal(hurt(r,"a"),0,name);
    assert.equal(hurt(r,"b")>0,expected==="b",name+" "+die);
  }
  let shot=0;
  const w=field(hero("a",0,"fighter",7,{sub:"arcane-archer",arms:[{...bow,id:"longbow"}]}),foe("z",5),foe("b",6,{ac:14}));
  const r=hit(w,"a","z","longbow",q=>q.kind==="roll" && q.purpose==="attack"?[shot++?9:2]:q.kind==="target"?["b"]:only("Странствующая стрела")(q));
  assert.deepEqual([hurt(r,"z"),hurt(r,"b")>0],[0,true]);
});

test("Замок и ловушку вскрывают воровскими инструментами: Ловкость с мастерством, сложность называет мастер (PHB 97, 98, 154)",()=>{
  const tools={id:"tools",ref:"tool:thieves-tools",kind:"tool",name:"Воровские инструменты",count:1};
  for(const [sub,skill,name,aim,spells] of [
    ["thief","skill:fast-hands","Замок или ловушка",{},[]],
    ["arcane-trickster","skill:arcane-trickster-mage-hand-legerdemain","Рука вскрывает, быстро",{point:at(5)},["mage-hand"]],
  ]) {
    const rogue=items=>{
      const w=field(hero("a",0,"rogue",5,{sub,spells,items}),foe("b",9));
      if(spells.length) act(w,{...cards(w,"a").find(c=>c.command.skill==="spell:mage-hand" && !c.part?.includes("Упр")).command,point:at(5)});
      if(spells.length) { pass(w,undefined,false); pass(w,undefined,false); }
      return w;
    };
    const find=w=>cards(w,"a").find(c=>c.command.skill===skill && c.part===name);
    if(spells.length) {
      // До инициативы цены нет, а чем «быстро» отличается, карточка помнит. В бою это говорит сама цена.
      const fight=rogue([tools]), {state}=fight, calm={...fight,state:{...state,clock:{...state.clock,order:[],current:""}}};
      const paces=w=>cards(w,"a").filter(c=>c.command.skill===skill && c.part.startsWith("Рука вскрывает")).map(c=>[c.part,c.time,c.costs.map(x=>x.kind).join()]);
      assert.deepEqual(paces(calm),[["Рука вскрывает","action",""],[name,"bonus",""]]);
      assert.deepEqual(paces(fight),[["Рука вскрывает",undefined,"action"],[name,undefined,"bonus"]]);
    }
    assert.match(find(rogue([])).reason,/Воровские инструменты/,name);
    const w=rogue([tools]), c=find(w);
    assert.equal(c.reason,undefined,name);
    const r=act(w,{...c.command,...aim},q=>q.kind==="number"?15:q.purpose==="check"?[15]:undefined);
    const roll=r.asked.find(q=>q.kind==="roll");
    // Ловкость 14 и мастерство 3 на пятом уровне.
    assert.deepEqual([roll.purpose,roll.plan.groups.reduce((s,g)=>s+(g.flat??0),0),r.asked.find(q=>q.kind==="number")?.who],["check",5,"gm"],name);
    assert.ok(r.notices.some(n=>n.kind==="tell"),name);
  }
});

test("Ответ на конец чужого хода называет того, кто его закончил, а не того, кому мастер отдал следующий (TCE 44)",()=>{
  const rune={id:"rune",ref:"item:rune-stone-item",kind:"item",name:"Руна",count:1};
  for(const way of ["next","start"]) {
    const w=field(foe("b",1),foe("c",2),hero("a",0,"fighter",3,{sub:"rune-knight",selected:["rune-stone"],items:[rune]}));
    const {asked}=act(w,way==="next"?{type:"next",actor:"b"}:{type:"start",actor:"c",existing:true});
    assert.deepEqual(asked.filter(q=>q.title==="Каменная руна").map(q=>[q.who,q.attacker]),[["a","b"]],way);
  }
});

test("Сработавшее на смене хода помечено отдельно: у каждого свой хозяин и своё название",()=>{
  const w=field(hero("a",0,"fighter",3),mob("b","troll",3)), ref="effect:mob:regeneration-blocked";
  w.state.actors.b.hp=40;
  w.state.active.push({kind:"effect",key:"hold",ref,origin:ref,cast:"hold",source:"b",bearer:"a",expiry:[],slot:0,stacks:1,created:0,choices:{},retry:{ability:"str",dc:30,edge:"end"}});
  until(w,"a");
  const {notices}=act(w,{type:"next",actor:"a"});
  const named=notices.filter(n=>n.kind==="use").map(n=>[n.trait,n.actor,n.name]);
  assert.deepEqual(named,[[1,"a","Регенерация подавлена"],[2,"b","Регенерация"]]);
  assert.deepEqual(notices.filter(n=>["save","heal","turn"].includes(n.kind)).map(n=>[n.trait,n.kind]),[[1,"save"],[undefined,"turn"],[2,"heal"]]);
});

test("Место призыва: прицел знает, сколько клеток займёт скакун и кто из них там поместится (PHB 191, 260)",()=>{
  const w=field(hero("a",0,"paladin",9,{spells:["find-steed","summon-beast"]}),foe("b",3));
  w.state.clock.order=[]; w.state.clock.current="";
  const list=cards(w,"a","scene"), steed=list.find(c=>c.art==="find-steed" && !c.reason), at=(x,y)=>forecastOf(w,{...steed.command,point:{x,y}});
  assert.equal(steed.aim.width,2);
  // Вплотную к врагу встанет только мастиф или пони, на самого врага не встанет никто.
  assert.deepEqual([at(1,1),at(2,0),at(3,0)].map(f=>[f.legal,f.width,f.reason]),[[true,2,undefined],[true,1,undefined],[false,undefined,"Место занято"]]);
  const horse=q=>q.options?.find(o=>o.name==="Боевой конь")?.id;
  act(w,{...steed.command,point:{x:1,y:1}},q=>horse(q) && [horse(q)]);
  assert.ok(Object.values(w.state.actors).some(u=>u.size==="large" && u.position.x===1 && u.position.y===1));
});

test("Запас от чужого события достаётся хозяину умения: защита волшебника и её проекция (PHB 117)",()=>{
  for(const to of ["a","c"]) {
    const w=field(hero("a",0,"wizard",6,{sub:"abjuration",spells:["mage-armor"]}),hero("c",1,"fighter",1),mob("z","orc",1));
    w.state.actors.z.position={x:0,y:1};
    use(w,"a","spell:mage-armor",{slot:1,targets:["c"]},only("Магическая защита"));
    until(w,"z");
    const r=use(w,"z","skill:mob:greataxe",{targets:[to]},only("Проекция защиты"));
    assert.equal(hurt(r,to),0);
    assert.equal(w.state.actors.a.stock["pool:abjuration-arcane-ward"].used,4);
  }
});

test("Ликвидация: преимущество по не ходившим, крит по застигнутым врасплох (PHB 97)",()=>{
  for(const [surprised,count] of [[false,3],[true,6]]) {
    const w=field(hero("a",0,"rogue",3,{sub:"assassin",arms:[rapier]}),foe("b",1));
    w.state.actors.b.turn.surprised=surprised;
    const r=hit(w,"a","b","rapier");
    assert.equal(r.asked.find(q=>q.purpose==="attack").plan.mode,"advantage");
    assert.equal(dice(r).length,count);
  }
});

test("Проваленную проверку спасает кость того, кто её бросает (TCE 70)",()=>{
  const w=field(hero("a",0,"warlock",3,{selected:["pact-of-the-talisman"]}),hero("c",1,"fighter",1));
  w.state.actors.c.items.push({id:"t",ref:"item:pact-of-the-talisman",kind:"item",name:"Талисман",count:1,worn:true});
  const r=check(w,"c",{skill:"perception"},q=>q.kind==="roll" && rollDice(q)[0].d===20?[8]:q.kind==="roll"?[4]:undefined);
  assert.equal(r.asked.find(q=>q.kind==="reaction")?.who,"c");
  assert.equal(r.notices.find(n=>n.kind==="check" && n.actor==="c").pass,true);
});

test("Спутник следопыта: хиты по уровню следопыта, приказ тратит действие хозяина (PHB 93)",()=>{
  const w=field(hero("a",0,"ranger",5,{sub:"beast-master"}),foe("b",2));
  const wolf=q=>q.kind==="point"?{x:1,y:0}:q.options?.some(o=>o.id==="creature:wolf")?["creature:wolf"]:undefined;
  act(w,cards(w,"a",true).find(c=>c.part==="Завести зверя").command,wolf);
  const id=w.state.active.find(a=>a.kind==="being").bearer;
  assert.equal(w.state.actors[id].hp,20);
  const r=use(w,"a","skill:beast-master-rangers-companion",{part:2},q=>q.kind==="target" && q.options.some(o=>o.id==="b")?["b"]:undefined);
  assert.ok(hurt(r,"b")>0);
  assert.equal(w.state.actors.a.turn.action,0);
});

test("Постоянный выбор, которого нет в листе, спрашивают один раз, удар не срывается",()=>{
  const w=field(hero("a",0,"barbarian",3,{sub:"zealot"}),foe("b",1)), asks=r=>r.asked.filter(q=>q.title==="Вид божественного гнева").length;
  use(w,"a","skill:rage");
  assert.equal(asks(hit(w,"a","b")),1);
  until(w,"a");
  assert.equal(asks(hit(w,"a","b")),0);
});

test("Кость к чужому лечению предлагают, сорванные чары дают всплеск мощи (TCE 37, XGE 23)",()=>{
  const w=field(hero("a",0,"druid",6,{sub:"wildfire",spells:["cure-wounds"]}),hero("c",0,"fighter",1,{y:1}),foe("b",9));
  use(w,"a","skill:wildfire-summon-wildfire-spirit");
  w.state.actors.c.hp=10;
  w.state.actors.a.turn.action=1;
  const r=use(w,"a","spell:cure-wounds",{slot:1,targets:["c"]},only("Усиленная связь"));
  assert.ok(r.asked.some(q=>q.kind==="reaction"));
  assert.equal(w.state.actors.c.hp,10+(1+3)+1);

  const surge=()=>field(hero("a",0,"wizard",6,{sub:"war-magic",spells:["counterspell","dispel-magic"]}),hero("b",3,"wizard",6,{side:"foe",spells:["fire-bolt","mage-armor"]}));
  const left=w=>{const p=w.state.actors.a.stock["pool:war-magic-power-surge"]; return p.max-p.used;};
  const counter=surge(); pass(counter);
  use(counter,"b","spell:fire-bolt",{targets:["a"]},only("Контрзаклинание"));
  assert.equal(left(counter),2);
  const dispel=surge(); pass(dispel);
  use(dispel,"b","spell:mage-armor",{slot:1,targets:["b"]},only("—")); pass(dispel);
  use(dispel,"a","spell:dispel-magic",{slot:3,targets:["b"]});
  assert.equal(left(dispel),2);
});

test("Прячутся не на виду: место, свойство расы и черты, выход на открытое раскрывает (PHB 24, 170, 177)",()=>{
  const place=(rest,{hides=()=>false,light="bright",...map}={},...more)=>{
    const w=field(hero("a",0,"rogue",3,rest),foe("b",6),...more);
    w.map={...w.map,hides,lighting:()=>light,...map};
    return w;
  };
  const free=w=>!card(w,"a","skill:hide").reason;
  const bush=p=>p.x===0;
  assert.deepEqual([
    free(place({})), free(place({},{hides:bush})), free(place({},{light:"dim"})),
    free(place({selected:["feat:skulker"],feats:["skulker"]},{light:"dim"})),
    free(place({race:"lightfoot-halfling",selected:["naturally-stealthy"]},{},hero("c",1,"fighter",1))),
    free(place({race:"lightfoot-halfling",selected:["naturally-stealthy"],size:"small"},{},hero("c",1,"fighter",1))),
    free(place({selected:["mask-of-the-wild"]},{terrain:()=>["ground","forest"]})),
  ],[false,true,false,true,false,true,true]);
  const w=place({},{hides:bush});
  use(w,"a","skill:hide",{},q=>q.kind==="roll"?[15]:undefined);
  assert.equal(w.state.active.length,1);
  act(w,{type:"move",actor:"a",to:{x:1,y:0}});
  assert.equal(w.state.active.length,0);
});
