import test from "node:test";
import assert from "node:assert/strict";
import { nearArea, nearCells, occupiedCells, openCells } from "../dist/engine/arena.js";
import { forecast, cards } from "../dist/engine/forecast.js";
import { at, blocked, game, hero, hp, move, next, npc, play } from "./engine-trial.js";

const board = { cols: 15, rows: 12 };
const setup = (name, ...foes) => game(hero("a",2,{position:at(2,4), spellDc:15, slots:{4:3}, known:["spell:"+name]},null), ...foes);
const cast = (name, aim) => ({type:"use",actor:"a",skill:"spell:"+name,...aim});
const strip = {kind:"line",origin:at(9,1),size:30,width:5,angle:90};
const circle = {kind:"cylinder",origin:at(9,5),size:10,width:5,angle:0,hollow:true};
const foe = (x,y) => npc("b",x,{position:at(x,y)});
const zone = w => w.state.active.find(a => a.kind === "zone");
const fire = aim => cast("wall-of-fire",aim);

test("PHB 246, DMG 250. Одна прямая стена для прицела, первого спасброска и жара с выбранной стороны", () => {
  const w = setup("wall-of-fire",foe(8,4));
  for (const area of [{...strip,size:65},{...strip,width:10},{...circle,hollow:undefined},circle])
    blocked(w,fire({area,side:"left"}));
  const cmd = fire({area:strip,side:"left"});
  const estimate = forecast(w,cmd);
  assert.equal(estimate.legal,true);
  assert.deepEqual(estimate.targets.map(t => t.id), ["b"]);
  play(w,cmd,[1,[4,4,4,4,4]]);
  const a = zone(w);
  assert.equal(hp(w),40);
  assert.equal(w.state.actors.a.slots[4],2);
  assert.deepEqual(occupiedCells(a.area,a.at,board),Array.from({length:6},(_,i)=>at(8,i+1)));
  const hot = nearCells(a.area,a.at,10,board);
  assert.equal(hot.length,18);
  assert.ok(hot.every(c => c.x === 9 || c.x === 10));
  assert.ok(nearArea(a.area,a.at,10,at(10,4),1));
  assert.equal(nearArea(a.area,a.at,10,at(6,4),1),false);
  assert.equal(nearArea(a.area,a.at,10,at(11,4),1),false);
});

test("PHB 246. Кольцо не заполняет середину, на конце хода греется только указанная сторона", () => {
  for (const side of ["inside","outside"]) {
    const w = setup("wall-of-fire",foe(8,4));
    blocked(w,fire({area:{...circle,size:15},side}));
    play(w,fire({area:circle,side}),[[2,2,2,2,2]]);
    const a = zone(w);
    assert.equal(occupiedCells(a.area,a.at,board).length,8);
    assert.equal(hp(w),60);
    next(w);
    play(w,{type:"next",actor:"b"},side==="inside"?[[3,3,3,3,3]]:[]);
    assert.equal(hp(w),side==="inside"?45:60);
  }
});

test("PHB 280. Все четыре клетки большого Стража свободны, касание радиуса отсчитывается от ближайшей", () => {
  const w = setup("guardian-of-faith",foe(5,5));
  const cmd = cast("guardian-of-faith",{point:at(4,4)});
  assert.equal(forecast(w,cmd).legal,false);
  blocked(w,cmd);
  play(w,cast("guardian-of-faith",{point:at(3,3)}));
  const a = zone(w);
  assert.deepEqual(occupiedCells(a.area,a.at,board),[at(3,3),at(4,3),at(3,4),at(4,4)]);
  assert.ok(nearArea(a.area,a.at,10,at(6,4),1));
  assert.ok(!nearArea(a.area,a.at,10,at(7,4),1));
});

test("PHB 280. Свободный изгиб остаётся одной стеной в пределах длины и дальности", () => {
  const w = setup("wind-wall",foe(6,2));
  w.map = {...w.map,terrain:p => p.x===7 ? ["water"] : ["ground"]};
  w.state.actors.a.slots = {3:1};
  const draw = cells => cast("wind-wall",{cells});
  const aim = cards(w,"a").find(c=>c.command.skill==="spell:wind-wall").aim;
  assert.equal(aim.kind,"cells");
  assert.equal(aim.max,10);
  for (const bad of [[at(4),at(6)], [at(4),at(4)], [at(6),at(7)], [at(26),at(27)],
      Array.from({length:11},(_,i)=>at(3,i))]) blocked(w,draw(bad));
  const cells = [at(4,1),at(5,1),at(6,2),at(6,3)];
  play(w,draw(cells),[1,[2,3,4]]);
  assert.deepEqual(zone(w).area.cells,cells);
  assert.equal(hp(w),51);
});

test("PHB 256. Разрыв дистанции завершает место на первом дальнем шаге", () => {
  const w = setup("mage-hand");
  play(w,cast("mage-hand",{point:at(8,4)}));
  assert.equal(zone(w).at.x,8);
  play(w,move("a",1,4));
  assert.equal(zone(w),undefined);
});

const traveler = (id, x, name, slot) => hero(id,x,{
  player:id, side:"party", slots:{[slot]:2}, spellDc:15, known:["spell:"+name],
},null);
test("PHB 255. Путешественники выбирают один перенос, скрытая помеха наносит один общий урон",()=>{
  for(const obstacle of ["none","visible","hidden"]) {
    const w = game(traveler("a",2,"dimension-door",4),traveler("b",3,"bless",1),...(obstacle==="none"?[]:
      [npc("guard",10,{hiddenFrom:obstacle==="hidden"?["a"]:[]})]));
    w.map={...w.map,cover:(from,to)=>to.x>5?"total":0};
    const cmd=cast("dimension-door",{point:at(10)});
    if(obstacle==="visible"){
      blocked(w,cmd);
      assert.equal(w.state.actors.a.slots[4],2);
      continue;
    }
    const result=play(w,cmd,obstacle==="hidden"?[["b"],[3,3,4,4]]:[["b"]]);
    assert.equal(w.state.actors.a.slots[4],1);
    assert.equal(result.path[0].kind,"target");
    assert.deepEqual(result.path[0].options.map(o=>o.id),["b"]);
    if(obstacle==="hidden"){
      assert.deepEqual([hp(w,"a"),hp(w,"b"),hp(w,"guard")],[46,46,60]);
      assert.deepEqual([w.state.actors.a.position,w.state.actors.b.position],[at(2),at(3)]);
    } else {
      assert.deepEqual(w.state.actors.a.position,at(10));
      assert.equal(w.map.distance(at(10),w.state.actors.b.position),5);
    }
  }
});

test("PHB 273. Указанная область требует одну проверку по старшему кругу, младший снимается без неё",()=>{
  for(const [level,die,ok] of [[4,11,false],[4,12,true],[3,0,true]]){
    const w=game(traveler("a",0,"web",level),traveler("b",8,"dispel-magic",3));
    play(w,cast("web",{point:at(2),slot:level}));
    next(w);
    const result=play(w,{...cast("dispel-magic",{point:at(2)}),actor:"b"},die?[die]:[]);
    assert.equal(!!zone(w),!ok);
    assert.equal(!!w.state.actors.a.focus,!ok);
    assert.equal(result.notices.find(n=>n.dispelled!==undefined).dispelled,ok);
    assert.equal(result.notices.find(n=>n.kind==="check")?.dc,die?14:undefined);
  }
});

test("PHB 287. Перенос за границу снимает только дочернее действие места",()=>{
  const w=game(traveler("a",0,"web",2),traveler("b",2,"bless",1));
  play(w,cast("web",{point:at(2)}));
  play(w,{type:"next",actor:"a"},[1]);
  assert.equal(w.state.active.find(a=>a.ref==="effect:web-restrained").parent,zone(w).key);
  play(w,{type:"manual",actor:"b",change:{op:"position",at:at(10)}});
  assert.deepEqual(w.state.active.map(a=>a.ref),["zone:web"]);
});

test("PHB 276. Там, где спасбросок нужен при каждом входе, второй за тот же ход не пропускается",()=>{
  const w=game(traveler("a",0,"grease",1),foe(4,0));
  w.map = {...w.map,terrain:()=>["ground"]};
  play(w,cast("grease",{point:at(2)}));
  next(w);
  const walk=(x,answers)=>play(w,move("b",x),answers);
  walk(3,[18]);
  walk(4,[]);
  walk(3,[1]);
  assert.ok(w.state.active.some(a=>a.bearer==="b" && a.ref==="effect:prone"));
});

test("PHB 232. Про известный материал не спрашиваем, неразмеченное основание решает только мастер",()=>{
  const castWall=cast("wall-of-stone",{point:at(6,4),direction:at(6,6)});
  for(const marked of [false,true]){
    const w=game(traveler("a",0,"wall-of-stone",5));
    w.map={...w.map,unknownTerrain:{stone:"Камень"},terrain:()=>marked?["ground","stone"]:["ground"]};
    const result=play(w,castWall,marked?[]:["yes"]);
    assert.equal(zone(w).at.x,6);
    if(!marked) assert.equal(result.path[0].who,"gm");
  }
});

test("XGE 149. Гром остаётся на покинутом месте. Спутника защищает только решение взять его с собой",()=>{
  for(const together of [false,true]){
    const w=game(traveler("a",2,"thunder-step",3),traveler("b",3,"bless",1),
      npc("near",0,{side:"b"}),npc("far",6,{side:"b"}));
    const dice=[5,6,7];
    play(w,cast("thunder-step",{point:at(10)}),together?[["b"],[1],dice]:[[],[1],[1],dice]);
    const {a,b,near,far}=w.state.actors;
    assert.deepEqual([a.hp,b.hp,near.hp,far.hp],[60,together?60:42,42,60]);
    assert.equal(a.position.x,10);
    assert.equal(b.position.x,together?9:3);
    assert.equal(a.slots[3],1);
  }
});

test("PHB 244 и 255. Центр тумана уходит от источника, сложность от выбранного заклинателя живёт до конца места",()=>{
  for (const [name,x] of [["cloudkill",14],["web",8]]) {
    const a=traveler("a",2,name,name==="web"?2:5);
    a.position=at(2,4);
    a.magic={["spell:"+name]:[{id:"old",ability:"cha",dc:13}]};
    const w=game(a,foe(x,4));
    play(w,cast(name,{point:at(8,4),part:0}));
    const {path}=play(w,{type:"next",actor:"a"},name==="web"?[[1]]:[]);
    if(name==="web"){
      assert.equal(path.at(-1).dc,13);
      assert.equal(w.state.active.find(t=>t.bearer==="b"&&t.kind==="effect").dc,13);
    }else{
      assert.deepEqual(zone(w).at,at(8,4));
      play(w,{type:"next",actor:"b"});
      assert.deepEqual(zone(w).at,at(10,4));
    }
  }
});

test("XGE 166. Стена укорачивается после луча, даже если он не достиг цели",()=>{
  const a=traveler("a",2,"wall-of-light",5);
  a.position=at(2,4);
  const w=game(a,foe(6,4));
  play(w,cast("wall-of-light",{area:{...strip,origin:at(8,2),size:20}}),[[1,1,1,1]]);
  for(const hit of [true,false]){
    for(const actor of ["a","b"]) play(w,{type:"next",actor});
    const {command}=cards(w,"a").find(c=>c.command.active===zone(w).key);
    play(w,{...command,targets:["b"]},hit?[[19],[2,3,4,5]]:[[1]]);
    assert.equal(hp(w),46);
    if(hit) assert.equal(zone(w).area.size,10);
    else {
      assert.equal(zone(w),undefined);
      assert.equal(w.state.actors.a.focus,undefined);
    }
  }
});

test("PHB 280. Стена ветров отклоняет снаряд даже при натуральной двадцатке",()=>{
  const a=hero("a",2,{position:at(2,4),slots:{3:1},known:["spell:wind-wall"]},{
    id:"bow",name:"Лук",mode:"ranged",range:150,tags:["weapon","rangedWeapon"],props:["ammunition"],
    ability:"dex",damage:"piercing",proficient:true,dice:[1,8],
  });
  const w=game(a,foe(10,4));
  w.map={...w.map,terrain:()=>["ground"]};
  play(w,cast("wind-wall",{cells:[at(8,3),at(8,4),at(8,5)]}));
  for(const actor of ["a","b"]) play(w,{type:"next",actor});
  const {notices}=play(w,{type:"attack",actor:"a",weapon:"bow",targets:["b"]},[[20]]);
  assert.equal(hp(w),60);
  assert.equal(notices.filter(n=>n.kind==="miss").length,1);
});
// PHB, с. 204. Место, до которого от начала области нет прямой, в неё не входит.
test("Стена режет область, аура за неё не выходит, туман её обтекает, центр на стене бьёт в одну сторону", () => {
  const wall = [{ kind: "wall", from: { x: 6, y: 2 }, to: { x: 6, y: 12 } }];
  const has = (cells, x, y) => cells.some(c => c.x === x && c.y === y);
  const ball = { s: "sphere", size: 20, crossing: true };
  for (const [area, from, how, near, far] of [
    [ball, { x: 4, y: 8 }, {}, [5, 8], [6, 8]],
    [ball, { x: 6, y: 8 }, { near: { x: 5, y: 8 } }, [5, 8], [6, 8]],
    [ball, { x: 6, y: 8 }, { near: { x: 6, y: 8 } }, [6, 8], [5, 8]],
    [{ s: "sphere", size: 15 }, { x: 4, y: 8 }, { body: 1 }, [5, 8], [6, 8]],
  ]) {
    const cells = openCells(wall, area, from, board, how);
    assert.deepEqual([has(cells, ...near), has(cells, ...far)], [true, false]);
  }
  const low = { x: 4, y: 3 };
  assert.deepEqual([undefined, true].map(corners => has(openCells(wall, ball, low, board, { corners }), 6, 4)), [false, true]);
});
