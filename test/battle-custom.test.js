import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, cards, copy, kit, load, monster, ref } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";

const { customTemplate, unconverted } = await load("engine/custom");
const { blankMob, buildMob, recipeOfOld, editBody, isMobRecipe, plainMobRecipe, recipeOf } = await load("mob");
const { addKit, addSpell, editAct, setCaster } = await load("mob-acts");
const { setGift, setGiftNumber } = await load("mobTraits");
const bestiary = await load("data/creatures");
const face = { id: "mine", name: "Мастер" };
function setup(recipe) {
  const saved = copy(buildMob(recipe, face));
  const first = customTemplate(book,"a",saved), second = customTemplate(book,"b",saved);
  const withBoth = book.extend([first, second]);
  const w = arena(withBoth, copy([monster(first,"a","red",at(0)),actor("b",{hp:90, maxHp:90, position:at(1)})]));
  return { saved, first, second, w };
}
function execute(w, command, decide = q => respond(q)) {
  const result = play(w, command, decide);
  assert.equal(result.kind,"done",result.reason);
  w.state = result.after;
  return result;
}
const use = (w, def) => ({ type:"use", actor:"a", skill:ref(def), targets:["b"] });

test("Сцена дополняет книгу без подмены общего действия и состояния", () => {
  const { first, second, w } = setup(blankMob());
  assert.notEqual(first.species,second.species);
  assert.notEqual(first.known[0],second.known[0]);
  assert.ok(!book.creatures.has(first.species));
  for (const entry of book.entries) assert.equal(w.book.action(ref(entry)) === entry,true,ref(entry));
  for (const state of Object.values(kit.conditions)) assert.equal(w.book.of("effect",ref(state)),state);
  const dodge = book.entries.find(e => e.from?.everyone && e.act === kit.acts.dodge);
  execute(w,{ type:"use", actor:"a", skill:ref(dodge) });
  assert.ok(w.state.active.some(a => a.origin === ref(dodge)));
});

test("Моб с нуля бывает легендарным: действует в конце чужого хода, число за раунд своё", () => {
  let recipe = setGiftNumber(setGift(setGift(addKit(blankMob(),"strike").recipe,"legendary",true),"resist",true),"legendary",2);
  const { act:{ id } } = recipe.acts.at(-1);
  recipe = editAct(recipe,id,{ cost:"legendary",price:2 });
  const { w, first } = setup(recipe);
  assert.deepEqual([unconverted(first), first.card.legendary.max, first.card.legendaryResistance.max],[[],2,3]);
  const asked = [];
  w.state.clock.current = "b";
  execute(w,{ type:"next", actor:"b" }, q => { asked.push(q); return q.title === "Легендарное действие" ? [q.options[0].id] : q.kind === "roll" ? Array(q.count).fill(Math.min(15,q.sides)) : respond(q); });
  assert.ok(asked.some(q => q.title === "Легендарное действие" && q.who === "a"));
  assert.ok(w.state.actors.b.hp < 90);
});

test("Реакцию моба с нуля проводит мастер, когда сочтёт нужным: один раз и вне своего хода", () => {
  let recipe = addKit(blankMob(),"strike").recipe;
  recipe = editAct(recipe,recipe.acts.at(-1).act.id,{ cost:"reaction" });
  const { w, first } = setup(recipe);
  assert.deepEqual([unconverted(first), first.card.reactions.length],[[],1]);
  w.state.clock.current = "b";
  const card = cards(w,"a").find(c => !c.reason && c.command.skill === ref(first.card.reactions[0]));
  assert.deepEqual(card?.costs.map(c => c.kind),["reaction"]);
  execute(w,use(w,first.card.reactions[0]), q => q.kind === "roll" ? Array(q.count).fill(Math.min(15,q.sides)) : respond(q));
  assert.ok(w.state.actors.b.hp < 90);
  assert.equal(play(w,use(w,first.card.reactions[0]),respond).kind,"invalid");
});

test("Шаблоны действий редактора сохраняют числа, сроки и несколько типов урона", () => {
  let recipe = blankMob();
  for (const kind of ["strike","shot","dagger","breath","burst","curse"]) recipe = addKit(recipe,kind).recipe;
  recipe.scores.dex = 16;
  const { first, w, saved } = setup(recipe);
  assert.deepEqual(unconverted(first),[]);
  assert.equal(first.card.actions.length,recipe.acts.length);
  const index = saved.acts.findIndex(act => act.outcome.hit?.[0]?.parts?.length === 2);
  const result = execute(w,use(w,first.card.actions[index]), q => q.kind === "roll" ? Array(q.count).fill(q.purpose === "attack" ? 15 : 2) : respond(q));
  const hit = result.notices.find(n => n.kind === "hit");
  assert.equal(hit.total,15 + saved.acts[index].check.bonus.fixed);
  assert.equal(w.state.actors.b.hp,90 - (2 + 3 + 3 * 2));
  assert.equal(w.state.actors.a.turn.action,0);
});

test("После провала спасброска состояние снимается повторным в конце хода", () => {
  const { recipe } = addKit(blankMob(),"curse");
  const {first,w} = setup(recipe);
  const curse = first.card.actions.at(-1);
  execute(w,use(w,curse));
  const effect = w.state.active.find(a => a.bearer === "b");
  assert.ok(effect);
  execute(w,{ type:"next",actor:"a" });
  const retry = execute(w,{ type:"next",actor:"b" },q => respond(q,{variant:1}));
  assert.ok(retry.path.some(q => q.purpose === "save" && q.who === "b"));
  assert.ok(!w.state.active.some(a => a.key === effect.key));
});

test("Удар показывает нулевые части, но отвечает только на причинённый вид урона", () => {
  const r = blankMob();
  r.acts[0].act.outcome = {hit:[{kind:"damage", parts:[
    { type:"cold", dice:{ fixed:0 } }, { type:"fire", dice:{ fixed:3 } }, { type:"acid", dice:{ fixed:5 } }
  ]}]};
  const { first,w } = setup(r);
  const watch = kit.buff({id:"test-damage",name:"Защита",mods:[kit.immuneDamage([kit.fire])],parts:
    [[kit.cold,1],[kit.fire,2],[kit.acid,4]].map(([type,n])=>({
      name:type.name, how:kit.auto, on:kit.on.hurt(kit.bearer,kit.damageIs(type)),
      at:kit.at(kit.bearer), do:[kit.heal(n)]
    }))});
  w.book=w.book.extend([],[{name:watch.name,how:kit.action,do:[kit.apply(watch)]}]);
  execute(w,{type:"manual",actor:"b",change:{op:"apply",ref:ref(watch)}});
  const result = execute(w,use(w,first.card.actions[0]));
  assert.deepEqual(result.notices.filter(n=>n.kind==="damage").map(n=>[n.damageType,n.amount]),
    [["cold",0],["fire",0],["acid",5]]);
  assert.equal(w.state.actors.b.hp,89);
  assert.deepEqual(result.notices.filter(n=>n.kind==="heal").map(n=>n.amount),[4]);
});

test("Старый удар с ручным бонусом и неизвестным типом запрашивает вид урона один раз", () => {
  const r = recipeOfOld({ size:"medium",ac:16,hp:18,initiative:2,darkvision:60,speed:30,
    attacks:[{name:"Удар",reach:5,hit:8,damage:"2d6+1d4+3"}] });
  const {first,w} = setup(r);
  const result = execute(w,use(w,first.card.actions[0]));
  assert.equal(result.path.filter(q => q.kind === "choose").length,1);
  assert.equal(result.notices.find(n => n.kind === "hit").total,28);
  assert.equal(w.state.actors.a.maxHp,18);
  const [id] = Object.keys(w.state.actors.a.restChoices);
  const [damage] = w.state.actors.a.restChoices[id];
  assert.equal(result.before.actors.a.restChoices,undefined);
  const alternate = damage === "damage:acid" ? "damage:fire" : "damage:acid";
  const change = { ...use(w,first.card.actions[0]),picks:{[id]:[alternate]} };
  execute(w,{type:"next",actor:"a"});
  execute(w,{type:"next",actor:"b"});
  assert.equal(play(w,change,respond).kind,"invalid");
  const repeat = execute(w,use(w,first.card.actions[0]));
  assert.ok(!repeat.path.some(q=>q.kind==="choose"));
  assert.equal("damage:"+repeat.notices.find(n=>n.kind==="damage").damageType,damage);
  w.state = result.before;
  execute(w,change);
  assert.deepEqual(w.state.actors.a.restChoices[id],[alternate]);
});

test("Рисунок, выбранный мастером, виден на карточке боя, а правил не меняет", () => {
  const art = "item:whip", drawn = (w, skill) => cards(w,"a").filter(c => !skill || c.command.skill === ref(skill)).map(c => c.icon?.art);
  const own = blankMob();
  const plain = setup(editAct(own,own.acts[0].act.id,{ art })).w;
  assert.deepEqual(drawn(plain).filter(Boolean),[art]);
  // Действие книжного существа, у которого сменили только рисунок, остаётся книжным: мишка бьёт обоими ударами, дракон ходит в чужой ход.
  const played = (id, name, edit) => {
    const was = bestiary.creatures[id], record = buildMob(recipeOf(was),{ id, name:was.name }), act = record.acts.find(a => a.name === name);
    const c = copy(buildMob(edit ? editAct(recipeOf(was),act.id,{ art }) : recipeOf(was),face));
    return customTemplate(book,"a",c,{ template:book.creatures.get("creature:" + id), record });
  };
  const bear = played("brown-bear","Когти",true), before = played("brown-bear","Когти");
  const claws = bear.card.actions.find(s => s.id === "custom/a/act/claws").variants[0].parts, printed = before.card.actions.find(s => s.name === "Когти")
    .variants.filter(v => v.of.some(x => x.id === "brown-bear")).flatMap(v => v.parts);
  assert.deepEqual(claws,printed.map(p => ({ ...p, art })));
  assert.ok(bear.parts.find(p => p.name === "Мультиатака").do.some(s => s.what.some(x => x.id === "custom/a/act/claws")));
  const dragon = played("adult-red-dragon","Атака хвостом",true);
  assert.deepEqual(dragon.card.legendary.parts.filter(p => p.art).map(p => [p.name,p.art]),[["Атака хвостом",art]]);
  assert.equal(dragon.card.legendary.parts.length,played("adult-red-dragon","Атака хвостом").card.legendary.parts.length);
});

test("У неперенесённого действия остаётся название для мастера", () => {
  const r = blankMob();
  r.acts[0].act.manual = {reason:"Выбор мастера"};
  const {first,w,saved} = setup(r);
  assert.deepEqual(unconverted(first),[saved.acts[0].name]);
  assert.ok(!cards(w,"a").some(c => c.command.skill.includes("custom/")));
  assert.ok(saved.acts[0].manual);
});

test("Пустые поля броска и повреждённая защита не превращаются в боевые правила", () => {
  const r = blankMob(), first = copy(r);
  first.acts[0].act.check = {kind:"save",ability:"dex"};
  assert.ok(!isMobRecipe(first));
  first.acts[0].act.check = {kind:"attack",mode:"melee"};
  assert.ok(!isMobRecipe(first));
  r.mods = [{conditionImmune:4},{damage:"fire",how:"immune"}];
  const { saved } = setup(r);
  const data = customTemplate(book,"x",saved);
  assert.deepEqual(unconverted(data),["Защита"]);
  assert.deepEqual(data.guards,[]);
});

test("Инициатива мастера, бестелесность и свободный выбор цели сохраняются", async () => {
  const { initiativePlan } = await load("engine/initiative");
  const { Run } = await load("engine/runtime");
  const r = blankMob();
  r.initiative = { fixed:7, own:true };
  r.traits = [{id:"wind",name:"Ветер",incorporeal:true,weapons:true}];
  const a = r.acts[0].act;
  a.target = {kind:"creature",reach:30,count:1,who:"enemy",others:true,sight:false};
  a.outcome = {hit:[{kind:"exhaust",levels:2}]};
  const { first,w } = setup(r);
  assert.equal(initiativePlan(new Run(w),"a").bonus,7);
  assert.ok(first.card.traits[0].variants[0].parts[0].mods.some(m=>m.m==="ghost"));
  w.state.actors.b.side = w.state.actors.a.side;
  const command = use(w,first.card.actions[0]);
  assert.equal(play(w,{...command,targets:["a"]},respond).kind,"invalid");
  execute(w,command);
  assert.equal(w.state.actors.b.exhaustion,2);
});

test("Поиск редактора, выбор заклинания, запись, чтение и возврат характеристики", async () => {
  const { spells } = await load("mob-spells");
  assert.equal(Object.keys(spells).length,477);
  const r = editBody(blankMob(),{set:"score",id:"wis",value:18});
  for (const spell of Object.values(spells)) {
    const { recipe, id } = addSpell(r,spell,spell.spell.level ? {kind:"slot",count:spell.spell.level} : {kind:"none",count:0});
    const saved = copy(plainMobRecipe(recipe));
    assert.ok(isMobRecipe(saved),id);
    assert.equal(saved.acts.find(a => a.act.id === id).act.spell.level,spell.spell.level);
    if (spell.spell.level) assert.equal(saved.slots[spell.spell.level - 1],1);
    const c = customTemplate(book,"a",buildMob(saved,face));
    const resolved = !!book.of("spell","spell:" + id);
    assert.equal(!unconverted(c).length,resolved,id);
  }
  const healed = addSpell(r,spells["cure-wounds"],{kind:"slot",count:1}).recipe;
  assert.equal(buildMob(healed,face).acts.at(-1).outcome.always[0].dice.plus,4);
  const swapped = setCaster(editBody(healed,{set:"score",id:"int",value:24}),"int");
  assert.equal(buildMob(swapped,face).acts.at(-1).outcome.always[0].dice.plus,7);
  const { w,first } = setup(setCaster(swapped,"wis"));
  w.state.actors.b.hp = 10;
  const result = execute(w,use(w,first.card.actions.at(-1)));
  assert.ok(result.path.some(q => q.kind === "roll" && q.sides === 8));
  assert.equal(w.state.actors.b.hp,18);
  assert.equal(w.state.actors.a.slots[1],0);
});

test("Все 57 справочных заклинаний остаются на месте и передают исход мастеру",async()=>{
  const { spells } = await load("mob-spells");
  const extra=Object.values(spells).filter(s=>!book.of("spell","spell:"+s.id));
  assert.equal(extra.length,57);
  for(const s of extra) {
    const {recipe,id}=addSpell(blankMob(),s,{kind:"slot",count:s.spell.level});
    const {first,w}=setup(recipe);
    const key="skill:"+first.card.actions.at(-1).id;
    assert.ok(key.endsWith("/act/"+encodeURIComponent(id)),id);
    const rows=cards(w,"a",s.when.kind==="minutes");
    const chosen=rows.find(c=>c.command.skill===key);
    assert.ok(chosen,id);
    assert.equal(chosen.name,s.name);
    assert.equal(chosen.command.slot,s.spell.level);
    assert.ok(unconverted(first).includes(s.name));
    const played=execute(w,chosen.command);
    assert.equal(w.state.actors.a.slots[s.spell.level],0,id);
    assert.ok(played.notices.some(n=>n.kind==="tell"&&n.gm&&n.name===s.name),id);
  }
});

test("Молебен лечения у своего чудовища доступен вне боя, а лечение доходит до выбранной цели",async()=>{
  const { spells } = await load("mob-spells");
  const { recipe }=addSpell(blankMob(),spells["prayer-of-healing"],{kind:"slot",count:2});
  const { first,w }=setup(recipe);
  const spell=ref(first.card.actions.at(-1));
  w.state.actors.b.hp=10;
  assert.ok(!cards(w,"a").some(c=>c.command.skill===spell));
  const prayer=cards(w,"a",true).find(c=>c.command.skill===spell);
  assert.ok(prayer);
  assert.equal(play(w,{...prayer.command,outside:false},respond).kind,"invalid");
  execute(w,prayer.command,q=>q.kind==="target"?["b"]:q.kind==="roll"?Array(q.count).fill(6):respond(q));
  assert.equal(w.state.actors.a.slots[2],0);
  assert.equal(w.state.actors.a.turn.action,1);
  assert.ok(w.state.actors.b.hp>10);
});
