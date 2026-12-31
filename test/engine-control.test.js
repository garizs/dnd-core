import test from "node:test";
import assert from "node:assert/strict";
import { healingWord } from "../dist/skills/spells/level1.js";
import { blessedHealer, discipleOfLife } from "../dist/skills/heroes/cleric.js";
import { ref } from "../dist/engine/book.js";
import { monster } from "../dist/engine/library.js";
import { redact } from "../dist/engine/public.js";
import { cards } from "../dist/engine/forecast.js";
import { detachSource, focusOf } from "../dist/engine/life.js";
import { conditions } from "../dist/skills/kit/index.js";
import { at, blocked, book, game, hero, hp, move, next, npc, play } from "./engine-trial.js";

const manual = (actor, change) => ({ type: "manual", actor, change });
const mob = (id, x = 0) => monster(book.creatures.get("creature:" + id), "m", "red", at(x));
const card = (w, name) => cards(w, "m").find(c => c.name === name && !c.reason);

test("В план скимитара входит +2, в крит — лишь вторая кость. Свой итог не получает бонус дважды", () => {
  for (const damage of [[3,4], { by: "hand", sums: [7] }, { by: "self", totals: [9] }]) {
    const w = game(mob("goblin"), hero("a", 1));
    const { path, notices } = play(w, { ...card(w, "Скимитар").command, targets: ["a"] }, [20, damage]);
    assert.equal(hp(w, "a"), 51);
    assert.equal(path.at(-1).plan.groups[0].flat, 2);
    assert.equal(path.at(-1).plan.groups[0].dice.length, 2);
    assert.equal(notices.find(n => n.kind === "roll" && n.purpose === "damage").total, 9);
  }
});

test("Дракон выбирает в радиусе. Спасбросок только у названных, к источнику Испуга идти нельзя", () => {
  const w = game(mob("adult-red-dragon"), hero("a", 7), hero("b", 8), hero("c", 33));
  const presence = card(w, "Ужасающее присутствие");
  assert.equal(presence.aim.kind, "target");
  assert.ok(presence.aim.targets.includes("a") && presence.aim.targets.includes("b"));
  assert.ok(!presence.aim.targets.includes("c"));
  blocked(w, { ...presence.command, targets: ["c"] });
  const { path } = play(w, { ...presence.command, targets: ["a"] }, [1]);
  assert.deepEqual(path.map(q => q.who), ["a"]);
  assert.ok(w.state.active.some(a => a.bearer === "a"));
  assert.ok(!w.state.active.some(a => a.bearer === "b"));
  next(w);
  assert.equal(blocked(w, move("a", 6)), "Нельзя приблизиться");
  play(w, move("a", 7, 1));
});

test("Концентрация на других. Мастер скрывает сразу обе цели и завершает даже вне поля", () => {
  const w = game(hero("a", 0), hero("b", 1), hero("c", 2));
  play(w, manual("a", { op: "apply", targets: ["b","c"], focus: true, ref: ref(conditions.poisoned) }));
  const focus = w.state.actors.a.focus;
  assert.ok(focus);
  assert.equal(focusOf(w.state, "a").focus, focus);
  assert.equal(focusOf(w.state, "c"), undefined);
  blocked(w, manual("a", { op: "end", keys: [focus,"несуществующий"] }));
  blocked(w, manual("a", { op: "hide", key: "несуществующий", hidden: true }));
  play(w, manual("a", { op: "hide", key: focus, hidden: true }));
  assert.equal(w.state.active.filter(a => a.hidden).length, 2);
  delete w.state.actors.b;
  play(w, manual("a", { op: "end", keys: [focus] }));
  assert.equal(w.state.active.length, 0);
  assert.equal(w.state.actors.a.focus, undefined);
});

test("Срок до конца чужого хода истекает и у снятой с поля фигуры", () => {
  const w = game(hero("a", 0), npc("b", 1));
  play(w, manual("a", { op: "apply", targets: ["b"], expiry: [{ edge: "end", owner: "a" }], ref: ref(conditions.poisoned) }));
  assert.equal(w.state.active.length, 1);
  delete w.state.actors.b;
  w.state.clock.order = ["a"];
  next(w);
  assert.equal(w.state.active.length, 0);
});

test("Удаление источника снимает страх, захват и концентрацию. Яд остаётся на носителе", () => {
  const w = game(hero("a", 0), hero("b", 1), hero("c", 2));
  for (const what of [conditions.poisoned, conditions.frightened, conditions.charmed, conditions.grappled, conditions.blinded])
    play(w, manual("a", { op: "apply", ref: ref(what), targets: ["b"], focus: what === conditions.blinded,
      expiry: [{ edge: "end", owner: "a", rounds: 2 }] }));
  const original = structuredClone(w.state);
  const result = detachSource(w.state, "a", w.book);
  assert.deepEqual(original, w.state);
  assert.equal(result.actors.a, undefined);
  assert.equal(result.clock.current, "b");
  assert.deepEqual(result.clock.order, ["b","c"]);
  assert.equal(result.active.length, 1);
  const [effect] = result.active;
  assert.equal(effect.ref, ref(conditions.poisoned));
  assert.equal(effect.provenance, "a");
  assert.equal(effect.source, "b");
  assert.equal(effect.expiry[0].owner, "b");
  w.state = result;
  next(w);
  assert.equal(w.state.active[0].expiry[0].rounds, 1);
  next(w);
  next(w);
  assert.equal(w.state.active.length, 0);
});
test("На нуле один спасбросок в начале своего хода. У вопроса и результата метка для ТВ", () => {
  const w = game(hero("a", 0), hero("b", 2, { hp: 0, maxHp: 22 }));
  const save = manual("b", { op: "deathSave" });
  blocked(w, save);
  const { path, notices } = play(w, { type: "next", actor: "a" }, [12]);
  assert.equal(path[0].deathSave, true);
  for (const kind of ["save", "roll"]) assert.equal(notices.find(n => n.kind === kind).deathSave, true);
  assert.equal(w.state.actors.b.success, 1);
  blocked(w, save);
  next(w);
  play(w, { type: "next", actor: "a" }, [20]);
  assert.equal(hp(w), 1);
  blocked(w, save);
});

test("У фигуры без хитов удар даёт урон в журнале, остаток не назначается. Мастер может задать, уменьшить и убрать временные хиты", () => {
  const w = game(hero("a", 0), npc("b", 1, { noHp: true }));
  const was = hp(w);
  const result = play(w, manual("b", { op:"damage", n: 100 }));
  assert.equal(hp(w), was);
  assert.ok(!w.state.actors.b.dead);
  assert.equal(result.notices.find(n => n.kind === "damage").amount, 100);
  play(w, manual("b", { op:"health", current: 5, max: 12, temp: 8 }));
  assert.ok(!w.state.actors.b.noHp);
  for (const n of [3, 0]) {
    play(w, manual("b", { op: "temp", n }));
    assert.equal(w.state.actors.b.temp, n);
  }
  assert.equal(hp(w), 5);
  play(w, manual("b", { op:"clearHealth" }));
  assert.ok(w.state.actors.b.noHp);
});
test("Единица умирающего при двух провалах даёт всего три. Сохраняется именно выбранная грань", () => {
  const w = game(hero("a", 0), hero("b", 2, { hp: 0, maxHp: 22, failed: 2 }));
  const { notices } = play(w, { type: "next", actor: "a" }, [1]);
  assert.equal(notices.find(n => n.kind === "save").die, 1);
  assert.equal(w.state.actors.b.failed, 3);
  assert.ok(w.state.actors.b.dead);
});
test("У жреца и мага прицел, стоимость и повод из тех же заклинаний. Сопротивление дальнего лича без пустого вопроса о касании", () => {
  const p = game(mob("priest"), hero("a", 4));
  const flame = card(p, "Священное пламя");
  assert.equal(flame.aim.kind, "target");
  assert.equal(flame.aim.range, 60);
  const hit = play(p, { ...flame.command, targets: ["a"] }, [1, [1,1]]);
  assert.equal(hit.path[0].who, "a");
  assert.equal(hp(p, "a"), 58);
  const w = game(hero("a", 0), mob("mage", 1));
  const before = w.state.actors.m;
  const shield = play(w, { type: "attack", actor: "a", targets: ["m"], weapon: "sword" }, [11, "0"]);
  assert.equal(shield.path[1].title, "Щит");
  assert.ok(shield.notices.some(n => n.kind === "miss"));
  assert.equal(w.state.actors.m.turn.reaction, 0);
  assert.equal(w.state.actors.m.slots[1], before.slots[1] - 1);
  assert.equal(hp(w, "m"), before.hp);
  for (const x of [1, 10]) {
    const l = game(hero("a", 0), mob("lich", x));
    const { path } = play(l, { type: "next", actor: "a" }, q => q.kind === "reaction" ? [] : 1);
    const [asked, ...more] = path.filter(q => q.title === "Легендарное действие"), names = asked.options.map(o => o.name);
    assert.equal(more.length, 0);
    assert.ok(names.includes("Заговор"));
    assert.equal(names.includes("Парализующее касание"), x === 1);
  }
  const far = game(hero("a", 0), mob("unicorn", 30));
  const { path } = play(far, { type: "next", actor: "a" }, () => []);
  assert.ok(!path.some(q => q.options?.some(o => o.name === "Копыта")));
});

test("Обнаружение — проверка Внимательности в конце чужого хода. ГМ получает итог без выдуманной сложности", () => {
  // Оглядываться есть зачем: герой спрятался.
  const w = game(hero("a", 0, { hiddenFrom: ["m"] }), mob("adult-red-dragon", 10));
  const { path, notices } = play(w, { type: "next", actor: "a" }, q =>
    q.kind === "reaction" ? q.options.filter(o => o.name === "Обнаружение").map(o => o.id) : 14);
  const seen = notices.find(n => n.kind === "check");
  assert.equal(seen.actor, "m");
  assert.equal(seen.name, "Внимательность");
  assert.ok(seen.total > 14);
  assert.ok(!Object.hasOwn(seen, "pass"));
  assert.ok(path.some(q => q.kind === "roll" && q.who === "m"));
  assert.equal(notices.filter(n => n.kind === "cost" && n.actor === "m").length, 1);
});

test("Первая помощь. В пяти футах Медицина Сл 10, цена при неудаче, стабильному помощь уже не нужна", () => {
  for (const die of [9,10]) {
    const w = game(hero("a", 0), hero("b", 1, { hp: 0, maxHp: 28, failed: 2 }), hero("c", 2, { hp: 0, maxHp: 11 }));
    const aid = cards(w, "a").find(c => c.name === "Первая помощь");
    assert.ok(aid && !aid.reason);
    const use = { ...aid.command, targets: ["b"] };
    blocked(w, { ...use, targets: ["c"] });
    const { path, notices } = play(w, use, die === 10 ? [die,2] : [die]);
    assert.equal(path[0].purpose, "check");
    assert.equal(notices.find(n => n.kind === "heal" && n.to === "b").stable,die === 10);
    assert.equal(w.state.actors.b.stableUntil,die === 10 ? 7200 : undefined);
    assert.equal(!!w.state.actors.b.stable, die === 10);
    assert.equal(w.state.actors.b.failed, die === 10 ? 0 : 2);
    assert.equal(hp(w), 0);
    blocked(w, use);
    if (die === 10) {
      w.state.actors.a.turn.action = 1;
      blocked(w, use);
    }
  }
});

test("Помеха извне требует концентрации Сл 10. При провале завершается весь связанный эффект", () => {
  const w = game(hero("a",0), hero("b",1));
  const shake = manual("a", { op: "shake" });
  blocked(w, shake);
  play(w, manual("a", { op: "apply", ref: ref(conditions.blinded), focus: true, targets:["b"] }));
  const { path } = play(w, shake, [10]);
  assert.equal(path[0].dc, 10);
  assert.equal(path[0].ability, "con");
  assert.ok(w.state.actors.a.focus);
  play(w, shake, [9]);
  assert.equal(w.state.active.length, 0);
  assert.equal(w.state.actors.a.focus, undefined);
});

test("Журнал. Потеря, поглощение и избыток лечения доступны только мастеру", () => {
  const w = game(hero("a",0), hero("b",1,{hp:5, maxHp:8, temp:3}));
  const dmg = play(w, manual("b", {op:"damage",n:11})).notices.find(n=>n.kind==="damage");
  const heal = play(w, manual("b", {op:"heal",n:13})).notices.find(n=>n.kind==="heal");
  assert.deepEqual([dmg.amount, dmg.absorbed, dmg.applied], [11, 3, 5]);
  assert.deepEqual([heal.amount, heal.applied], [13, 8]);
  for (const own of [["a"], ["b"], []]) {
    const shown = redact([dmg,heal], own, ["a","b"]);
    assert.equal(shown.length, 2);
    assert.ok(shown.every(n=>!("applied" in n || "absorbed" in n)));
    assert.equal(shown[0].amount, own.includes("b") ? 11 : undefined);
  }
});

test("Наложение по книге. Концентрация, срок, тождество заклинания и своя Сл без второго спасброска", () => {
  const w = game(hero("a",0),hero("b",1));
  const apply = (ref, opts={}) => manual("a", {op:"apply",targets:["b"],ref,...opts});
  blocked(w, apply("spell:fireball"));
  blocked(w, apply("spell:fly", {slot:2}));
  blocked(w, apply("spell:bless", {choices:{ability:["str"]}}));
  blocked(w, apply("spell:aid"));
  play(w, apply("spell:bless"));
  const blessing = w.state.active[0];
  assert.equal(blessing.origin, "spell:bless");
  assert.equal(blessing.expiry[0].rounds, 10);
  assert.equal(blessing.focus, w.state.actors.a.focus);
  play(w, apply("spell:hold-person", {retry:{ability:"wis",dc:17,edge:"end"}}));
  assert.deepEqual(w.state.active.map(a=>a.origin),["spell:hold-person"]);
  next(w);
  const {path} = play(w, {type:"next",actor:"b"}, [16]);
  assert.equal(path[0].dc,17);
  assert.equal(w.state.active.length,1);
  next(w);
  play(w, {type:"next",actor:"b"}, [17]);
  assert.equal(w.state.active.length,0);
});
test("Исправление метки. Один выбор на обе части, та же концентрация, неверная характеристика запрещена", () => {
  const w = game(hero("a",0),hero("b",1));
  const add = ability=>manual("a", {op:"apply",targets:["b"],ref:"spell:hex",choices:{ability:[ability]},slot:3});
  blocked(w, add("luck"));
  play(w, add("dex"));
  assert.deepEqual(w.state.active.map(a=>a.bearer).sort(), ["a","b"]);
  assert.ok(w.state.active.every(a=>a.focus===w.state.actors.a.focus && a.choices["choice:hex-stat"][0]==="ability:dex"));
  play(w, manual("a", {op:"end", keys:[w.state.actors.a.focus]}));
  assert.equal(w.state.active.length,0);
});

test("Укрытие от умения и от карты. Применяется наибольшее, без сложения (PHB 196)", () => {
  for (const [scenery, face, hit] of [[0,10,false], [2,12,true], [5,12,false]]) {
    const w = game(hero("a",0),hero("b",1,{ac:14}));
    w.map = { ...w.map, cover: () => scenery };
    play(w, manual("b", { op:"apply", ref:"effect:swarmkeeper-mighty-swarm" }));
    const { notices } = play(w, { type:"attack", actor:"a", targets:["b"], weapon:"sword" }, hit ? [face,1] : [face]);
    assert.equal(notices.some(n=>n.kind==="hit"),hit);
  }
});

test("Перестановка видимых эффектов оставляет скрытый на месте и меняет очередь настоящих спасбросков", () => {
  const w = game(hero("a",0), hero("b",1));
  for (const [i,what] of [conditions.poisoned,conditions.deafened,conditions.blinded].entries()) {
    play(w, manual("a", {op:"apply",ref:ref(what),hidden:i===1,retry:{edge:"end",dc:10+i,ability:"con"}}));
  }
  const [a,hidden,b] = w.state.active.map(e=>e.key);
  const change = {op:"earlier",key:b,previous:a};
  blocked(w, manual("b",change));
  play(w, manual("a",change));
  assert.deepEqual(w.state.active.map(e=>e.key), [b,hidden,a]);
  blocked(w, manual("a",change));
  const {path} = play(w, {type:"next",actor:"a"}, [20,20,20]);
  assert.deepEqual(path.map(q=>q.dc), [12,11,10]);
  assert.deepEqual(path.map(q=>q.effect), [b,hidden,a]);
  assert.equal(w.state.active.length,0);
});

test("Ручное наложение сохраняет условия записи для каждой цели и не наносит первый урон", () => {
  const w = game(hero("a",0),hero("b",1),hero("c",2,{type:"undead"}));
  play(w, manual("a", {op:"apply",ref:"spell:chill-touch",targets:["b","c"]}));
  assert.deepEqual(w.state.active.filter(a=>a.ref==="effect:chill-touch-undead").map(a=>a.bearer),["c"]);
  assert.equal(hp(w,"c"),60);
  assert.equal(hp(w,"b"),60);
});

test("Домен жизни. Усиление и собственное лечение берут круг применённой ячейки (PHB 60)", () => {
  for (const slot of [1,2]) {
    const w = game(hero("a",0,{hp:1,maxHp:40,level:6,casting:"wis",known:[healingWord,blessedHealer,discipleOfLife].map(ref),
      slots:{[slot]:1},build:{classes:{cleric:6},subclasses:["life"]}}), hero("b",1,{hp:2,maxHp:40}));
    play(w, {type:"use",actor:"a",skill:ref(healingWord),slot,targets:["b"]},[Array(slot).fill(3)]);
    assert.equal(hp(w),2+3*slot+2+slot);
    assert.equal(hp(w,"a"),1+2+slot);
  }
});

test("За столом до инициативы можно лечить и накладывать заклинания, но не проводить атаку и не обойти цену ячейки", () => {
  const w = game(hero("a",0,{casting:"wis",known:[ref(healingWord)],slots:{1:2}}),hero("b",1,{hp:3,maxHp:30}));
  w.state.clock.order = [];
  w.state.clock.current = "";
  const scene = () => cards(w,"a","scene");
  assert.ok(!scene().some(c=>c.category==="attack"));
  assert.ok(!cards(w,"a",true).some(c=>c.command.skill===ref(healingWord)));
  const row = scene().find(c=>c.command.skill===ref(healingWord));
  assert.ok(row && !row.reason);
  assert.deepEqual(row.costs.map(k=>k.kind),["slot"]);
  const use = {...row.command,targets:["b"]};
  blocked(w, {type:"attack",actor:"a",weapon:"sword",targets:["b"]});
  for (let i=1; i<=2; ++i) {
    play(w,use,[2]);
    assert.equal(w.state.actors.a.slots[1],2-i);
    assert.equal(w.state.actors.a.turn.bonus,1);
    assert.equal(hp(w),3+2*i);
  }
  blocked(w,use);
  w.state.clock.order = ["b","a"];
  w.state.clock.current = "b";
  w.state.actors.a.slots[1] = 2;
  assert.deepEqual(scene(),[]);
  blocked(w,use);
});

test("PHB 198. При нуле от рукопашной атаки игрок выбирает, а на паузе доступна лишь сводка до выбора", () => {
  for (const answer of ["kill","spare"]) {
    const w = game(hero("a",0,{player:"a"}),npc("b",1,{hp:5,maxHp:7}));
    const command = {type:"attack",actor:"a",targets:["b"],weapon:"sword"};
    const { path, notices } = play(w,command,answer==="spare" ? [16,5,answer,3] : [16,5,answer]);
    assert.equal(path[2].knockout,"b");
    assert.deepEqual(path[2].options.map(q=>q.id),["kill","spare"]);
    assert.equal(hp(w),0);
    assert.equal(!!w.state.actors.b.dead,answer==="kill");
    assert.equal(!!w.state.actors.b.stable,answer==="spare");
    assert.equal(notices.some(n=>n.spared),answer==="spare");
    if (answer==="spare") {
      assert.ok(w.state.active.some(a=>a.ref===ref(conditions.unconscious)));
      assert.ok(w.state.active.some(a=>a.ref===ref(conditions.prone)));
      play(w,manual("b",{op:"damage",n:1}));
      assert.equal(w.state.actors.b.dead,true);
    }
  }
});

test("PHB 147. Метание. Та же характеристика и предмет, другая дальность, помеха за обычной", () => {
  const a = hero("a",0);
  a.items[0].weapon.thrown={normal:20,long:60};
  a.items[0].weapon.props.push("thrown");
  const w = game(a,npc("b",5));
  const strikes = cards(w,"a").filter(c=>c.command.weapon==="sword" && c.category==="attack");
  const near = strikes.find(c=>c.command.part===0), far = strikes.find(c=>c.command.part===1);
  assert.equal(far.aim.range,20);
  assert.equal(far.aim.long,60);
  assert.ok(far.aim.targets.includes("b"));
  assert.ok(!near.aim.targets.includes("b"));
  blocked(w, {...near.command,targets:["b"]});
  const {path} = play(w,{...far.command,targets:["b"]},[[14,17],2]);
  assert.equal(path[0].plan.mode,"disadvantage");
  assert.equal(hp(w),56);
});
