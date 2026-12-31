import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "../dist/engine/battle.js";
import { applyChanges } from "../dist/engine/changes.js";
import { withSites } from "../dist/engine/sites.js";
import { places } from "../dist/data/places.js";
import { monster } from "../dist/engine/library.js";
import { at, book, game, hero, move, npc, play } from "./engine-trial.js";

function table(defender, by = "table", habits = {}, hidden = []) {
  return { ...game(hero("a",0),defender), opportunities: { by, habits, hidden } };
}
const leave = move("a",-1);
const goblin = () => monster(book.creatures.get("creature:goblin"),"m","red",at(1));

test("PHB 195. Удар вслед расходует реакцию до первого шага, повторный выход свободен", () => {
  const w = table(goblin());
  const { notices, path } = play(w,leave,[[15],[4]]);
  assert.deepEqual(path.map(q=>q.purpose), ["attack","damage"]);
  assert.deepEqual(notices.filter(n=>["damage","move"].includes(n.kind)).map(n=>n.kind),["damage","move"]);
  assert.equal(w.state.actors.m.turn.reaction,0);
  assert.equal(w.state.actors.a.hp,54);
  play(w,move("a",0));
  play(w,leave);
  assert.equal(w.state.actors.a.hp,54);
});

test("В-1. Пока доступно заклинание реакцией, спрашиваем. Явный выбор игрока сильнее",()=>{
  for (const [slots, choice, ask] of [[1,undefined,true],[0,undefined,false],[1,"auto",false],[0,"ask",true]]) {
    const w = table(hero("b",1,{ side:"red", known:["spell:shield"], slots:{1:slots} }),"table",choice?{b:choice}:{});
    const { path } = play(w,leave,ask?[false]:[[1]]);
    assert.deepEqual(path.map(q=>q.kind),ask?["reaction"]:["roll"]);
    assert.equal(w.state.actors.b.turn.reaction,ask?1:0);
    assert.equal(w.state.actors.b.slots[1],slots);
  }
});

test("В-56. Невидимая угроза или неизвестное оружие остаются мастеру, скрытая фигура молчит",()=>{
  for (const [guard,by,hidden,warn] of [[{ ...goblin(), hiddenFrom:["a"] },"table",[],true],
    [npc("m",1,{side:"red"}),"table",[],true],[goblin(),"table",["m"],false],[goblin(),"off",[],false]]) {
    const w = table(guard,by,{},hidden);
    const { notices } = play(w,leave);
    assert.equal(notices.filter(n=>n.kind==="tell" && n.gm).length,warn ? 1 : 0);
    assert.equal(w.state.actors.m.turn.reaction,1);
    assert.equal(w.state.actors.a.hp,60);
  }
});

test("Управление мастером. Повторный выход не дублирует вопрос, чужую реакцию списать нельзя",()=>{
  for (const accept of [false,true]) {
    const w = table(goblin(),"gm");
    const exit = { id:"m", from:at(0), to:at(-1) };
    const cmd = { ...leave, judgment:{cost:5,exits:[exit,exit]} };
    const {questions} = resolve(w,cmd);
    assert.equal(questions[0].who,"gm");
    assert.equal(questions[0].options.length,1);
    assert.equal(resolve(w,cmd,{[questions[0].key]:["a"]}).kind,"invalid");
    play(w,cmd,accept?[["m"]]:[false]);
    assert.equal(w.state.actors.m.turn.reaction,accept?0:1);
    assert.equal(w.state.actors.a.hp,60);
    assert.deepEqual(w.state.actors.a.position,at(-1));
  }
});

test("М-9. Удар вслед, пройденная клетка, огонь и остаток пути отменяются по одному",()=>{
  const w = withSites({...table(goblin()),history:true},[{uid:"coals",at:at(-1),cells:[at(-1)],what:places.campfire.what,power:0}]);
  const initial = structuredClone(w.state);
  const {episodes,notices} = play(w,move("a",-2),[[15],[4],[2,3]]);
  assert.deepEqual(episodes.map(e=>e.kind),["chase","move","place","move"]);
  assert.deepEqual(episodes.flatMap(e=>notices.slice(e.first,e.end)),notices);
  const data = JSON.parse(JSON.stringify(episodes));
  let now = initial;
  const states = [initial];
  for (const e of data) states.push(now = applyChanges(now,e.changes));
  assert.deepEqual(now,w.state);
  assert.deepEqual(states.map(s=>[s.actors.a.position.x,s.actors.a.hp,s.actors.m.turn.reaction]),
    [[0,60,1],[0,54,0],[-1,54,0],[-1,49,0],[-2,49,0]]);
  for (const e of data.reverse()) {
    states.pop();
    assert.deepEqual(now=applyChanges(now,e.changes,true),states.at(-1));
  }
});

test("Два защитника одновременно решают, бить ли вслед, затем расходуется только принятая реакция",()=>{
  const w = table(hero("b",1,{side:"red"}),"table",{b:"ask",c:"ask"});
  w.state.actors.c = hero("c",1,{side:"red",position:{...at(1),y:1}});
  const start = resolve(w,leave,{});
  assert.equal(start.kind,"ask");
  assert.equal(start.questions.length,2);
  assert.ok(start.questions.every(q=>q.kind === "reaction" && q.options[0].id === "strike"));
  const {path} = play(w,leave,[false,"strike",[1]]);
  assert.deepEqual(path.map(q=>q.kind),["reaction","reaction","roll"]);
  assert.deepEqual([w.state.actors.b.turn.reaction,w.state.actors.c.turn.reaction],[1,0]);
});
