import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, copy, gearOf, load, monster, ownItems, ref, resolve } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
const { implementsById } = await load("skills/items");
const pocket=(id,baseId="dagger")=>copy(gearOf([{uid:id+"/weapon",baseId,qty:1,equipped:true}],id,{dex:14},["simple-weapons"]));
const tag="skill:infusion-returning-weapon";
const rest={type:"rest",rest:"long",actor:"a"};
function setup(base) {
  return arena(book,[actor("a",{known:[tag],level:2,build:{classes:{artificer:2},selected:["infusion-returning-weapon"],learned:[]},side:"one",items:pocket("a",base)}),
    actor("b",{side:"two",hp:30,items:pocket("b"),position:at(3)})]);
}
function reply(q) {
  if(q.kind==="reaction")return q.source===tag?[q.options[0].id]:[];
  if(q.kind==="target")return ["a/weapon"];
  return respond(q);
}
test("Возврат работает после настоящего наложения при отдыхе",()=>{
  const w=setup();
  const result=play(w,rest,reply);
  assert.equal(result.kind,"done",result.reason);
  assert.ok(result.path.some(q=>q.source===tag));
  const a=result.after.active.find(t=>t.ref==="effect:infusion-returning-weapon");
  assert.ok(a);
  assert.equal(a.bearer,"a");
  assert.equal(a.item,"a/weapon");
  assert.deepEqual(Object.keys(result.after.actors),["a","b"]);
  w.state=result.after;
  const before=copy(w.state);
  const card=cards(w,"a").find(c=>c.command.weapon==="a/weapon" && c.aim.targets?.includes("b"));
  assert.ok(card);
  assert.deepEqual(w.state,before);
  const thrown=play(w,{...card.command,targets:["b"]},reply);
  assert.equal(thrown.kind,"done",thrown.reason);
  assert.ok(thrown.trace.some(t=>t.kind==="step" && t.record.how==="call"));
  assert.ok(thrown.after.actors.a.items.some(i=>i.id===a.item && i.held));
});
test("Чужую вещь подставить нельзя, неметательное оружие не годится",()=>{
  const w=setup("club");
  const result=play(w,rest,reply);
  assert.equal(result.kind,"done",result.reason);
  assert.ok(!result.path.some(q=>q.source===tag));
  assert.ok(!result.after.active.some(a=>a.item));
  const choice=setup();
  choice.state.actors.a.items.push(...pocket("other"));
  const answers={};
  for (;;) {
    const ask=resolve(choice,rest,answers);
    assert.equal(ask.kind,"ask");
    const q=ask.questions[0];
    if (q.kind==="target") {
      assert.deepEqual(q.options.map(o=>o.id),["a/weapon","other/weapon"]);
      const fake=resolve(choice,rest,{...answers,[q.key]:["b/weapon"]});
      assert.equal(fake.kind,"invalid");
      break;
    }
    assert.ok(!(q.key in answers));
    answers[q.key]=reply(q);
  }
});
test("Вещь, которую требует запись, владелец получает: сам, со снаряжением или изготовив", () => {
  const needs = new Map(), sourced = new Set(Object.values(implementsById).map(x => ref(x.as)));
  const visit = (value, owner, seen = new Set()) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (["holds", "carries", "wears"].includes(value.if)) for (const t of [value.what].flat())
      if (t?.kind === "item") needs.set(ref(t), owner);
    if (value.do === "item" && value.how === "make" && value.what?.kind) sourced.add(ref(value.what));
    for (const g of value.gives ?? []) sourced.add(ref(g.what));
    for (const v of Object.values(value)) visit(v, owner, seen);
  };
  for (const e of book.entries) visit(e, e.id);
  // Обычное снаряжение узнаётся по своему номеру в описи. Талисман дьявола и кровь для круга добывают в приключении (XGE 158, 161), их даёт мастер.
  const plain = new Set(["item:healers-kit", "item:infernal-talisman", "item:demon-blood", "item:quiver"]);
  assert.deepEqual([...needs].filter(([k]) => !sourced.has(k) && !plain.has(k)), []);
});
for (const [name, build, skill, held] of [
  ["Руна рунного рыцаря", { classes: { fighter: 3 }, subclasses: ["rune-knight"], selected: ["rune-frost"] }, "skill:rune-frost"],
  ["Звёздная карта", { classes: { druid: 2 }, subclasses: ["stars"] }, "skill:stars-star-map", true],
  ["Комплект целителя", { classes: { fighter: 4 }, feats: ["healer"] }, "skill:healer"],
]) test(name + " лежит у владельца, умением можно пользоваться", () => {
  const bag = [{ uid: "a/kit", baseId: "healers-kit", qty: 1, equipped: false }];
  const a = actor("a", { side: "one", level: 4, build: { choices: {}, learned: [], ...build }, casting: "wis",
    scores: { str: 10, dex: 10, con: 10, int: 10, wis: 14, cha: 10 }, slots: { 1: 2 }, items: copy(gearOf(bag, "a", {}, [])) });
  ownItems(a, book);
  ownItems(a, book);
  assert.equal(new Set(a.items.map(i => i.ref)).size, a.items.length);
  if (held) assert.ok(a.items.some(i => i.held));
  const w = arena(book, [a, actor("b", { side: "one", hp: 0, maxHp: 10, position: at(1) })]);
  const card = cards(w, "a").find(c => c.command.skill === skill && !c.reason);
  assert.ok(card);
  const done = play(w, { ...card.command, ...(card.aim.kind === "target" && { targets: ["b"] }) }, respond);
  assert.equal(done.kind, "done", done.reason);
  // PHB 151. В комплекте десять применений, сам он остаётся.
  if (skill === "skill:healer") {
    assert.equal(done.after.actors.b.hp, 1);
    assert.deepEqual([done.after.actors.a.stock["a/kit/uses"].used, done.after.actors.a.stock["a/kit/uses"].max], [1, 10]);
    assert.ok(done.after.actors.a.items.some(i => i.id === "a/kit"));
  }
});
const foeWith = (feat, base, more = {}) => actor("a", { side: "one", level: 8, hp: 40, maxHp: 40, scores: { str: 16, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
  build: { classes: { fighter: 8 }, choices: {}, learned: [], feats: feat }, items: copy(gearOf([{ uid: "a/arm", baseId: base, qty: 1, equipped: true }], "a", { str: 16, dex: 12 }, ["simple-weapons", "martial-weapons"])), ...more });
// TCE 80, 81. Вид урона известен уже при попадании, до броска костей.
for (const [name, feat, base, effect, die] of [["Рассекатель", "slasher", "handaxe", "effect:slasher-slow", 15], ["Дробитель", "crusher", "club", "effect:crusher", 20], ["Крит рассекателя", "slasher", "handaxe", "effect:slasher-wound", 20]])
  test(name + " отвечает на попадание своим видом урона", () => {
    const w = arena(book, [foeWith([feat], base), actor("b", { side: "two", hp: 60, maxHp: 60, position: at(1) })]);
    const done = play(w, { type: "attack", actor: "a", weapon: "a/arm", targets: ["b"] }, q => q.purpose === "attack" ? [die] : respond(q, { chain: [{ ref: "skill:" + feat }] }));
    assert.equal(done.kind, "done", done.reason);
    assert.ok(done.after.active.some(t => t.ref === effect && t.bearer === "b"));
  });
// PHB 168. Вход в досягаемость провоцирует удар вслед, он тратит реакцию.
test("Удар вслед при входе в досягаемость древкового оружия", () => {
  const w = arena(book, [foeWith(["polearm-master"], "halberd"), actor("b", { side: "two", hp: 60, maxHp: 60, position: at(4) })]);
  w.state.clock.current = "b";
  const done = play(w, { type: "move", actor: "b", to: at(2) }, q => respond(q, { target: "b", chain: [{ ref: "skill:polearm-master" }] }));
  assert.equal(done.kind, "done", done.reason);
  assert.ok(done.after.actors.b.hp < 60);
  assert.equal(done.after.actors.a.turn.reaction, 0);
});
// PHB 165. Черта в файле героя названа «lucky», у полуросликов так зовётся расовая удача.
test("Черта «Везунчик» даёт очки удачи, а не удачу полурослика", () => {
  const owned = new Set(book.owned({ classes: { fighter: 8 }, choices: {}, learned: [], feats: ["lucky"] }));
  assert.ok(owned.has("skill:lucky-feat") && !owned.has("skill:lucky"));
});
// TCE 42. Засада прибавляет кость к броску инициативы; без броска прибавлять не к чему.
for (const thrown of [true, false]) test("Прибавка к инициативе " + (thrown ? "предложена при броске" : "молчит при ручной очереди"), () => {
  const a = foeWith([], "longbow", { build: { classes: { fighter: 8 }, subclasses: ["battle-master"], choices: {}, learned: [], feats: [], selected: ["maneuver-ambush"] } });
  const w = arena(book, [a, actor("b", { side: "two", position: at(5) })]);
  const roll = n => ({ total: n + 1, bonus: 1, faces: [n], mode: "normal" });
  const done = play(w, { type: "start", actor: "a", ...(thrown && { rolls: { a: roll(5), b: roll(9) } }) }, q => q.kind === "reaction" ? [q.options[0].id] : respond(q));
  assert.equal(done.kind, "done", done.reason);
  assert.equal(done.path.some(q => q.source === "skill:maneuver-ambush"), thrown);
  if (thrown) assert.ok(done.after.actors.a.initiative > 6);
});
// PHB 109. Туманное исчезновение требует видимого места, ослеплённому его не предлагают.
for (const blind of [false, true]) test("Ответ с видимым местом " + (blind ? "ослеплённому не предложен" : "предложен зрячему"), () => {
  const a = foeWith([], "dagger", { build: { classes: { warlock: 8 }, subclasses: ["archfey"], choices: {}, learned: [] } });
  const w = arena(book, [a, actor("b", { side: "two", position: at(5) })]);
  if (blind) w.state = play(w, { type: "manual", actor: "a", change: { op: "apply", ref: "effect:blinded", targets: ["a"] } }, respond).after;
  const done = play(w, { type: "manual", actor: "a", change: { op: "damage", n: 3, damageType: "fire" } }, q => q.kind === "reaction" ? [] : respond(q));
  assert.equal(done.kind, "done", done.reason);
  assert.equal(done.path.some(q => q.source === "skill:archfey-misty-escape"), !blind);
});
// TCE 13. Пачка вопросов о чужих спасбросках: согласие на один снимает остальные.
test("Ответ на один спасбросок из пачки не ломает остальные", () => {
  const smith = foeWith([], "dagger", { build: { classes: { artificer: 8 }, choices: {}, learned: [] }, scores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } });
  const crowd = ["c", "d", "e"].map((id, i) => actor(id, { side: "one", hp: 50, maxHp: 50, position: at(4, i) }));
  const caster = actor("b", { side: "two", level: 9, spellDc: 15, casting: "int", slots: { 3: 2 }, known: ["spell:fireball"], position: at(9),
    build: { classes: { wizard: 9 }, choices: {}, learned: ["spell:fireball"] }, scores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 } });
  const w = arena(book, [smith, ...crowd, caster]);
  w.state.clock.current = "b";
  const card = cards(w, "b").find(c => c.command.skill === "spell:fireball" && !c.reason);
  assert.ok(card);
  let used = 0;
  const done = play(w, { ...card.command, point: at(4, 1) }, q => q.source === "skill:artificer-flash-of-genius" ? used++ ? [] : [q.options[0].id] : respond(q));
  assert.equal(done.kind, "done", done.reason);
  assert.ok(used > 1);
  assert.equal(done.after.actors.a.turn.reaction, 0);
});
// PHB 250. Раскалить можно металлическое оружие и доспех, деревянную дубинку — нет.
for (const [base, metal] of [["longsword", true], ["chain-mail", true], ["club", false]]) test("Раскалённый металл и " + base, () => {
  const bard = actor("a", { side: "one", level: 8, slots: { 2: 1 }, casting: "cha", spellDc: 15, build: { classes: { bard: 8 }, choices: {}, learned: ["spell:heat-metal"] } });
  const w = arena(book, [bard, foeWith([], base, { id: "b", side: "two", hp: 90, maxHp: 90, position: at(3) })]);
  const card = cards(w, "a").find(c => c.command.skill === "spell:heat-metal");
  assert.equal(!!card?.aim.targets?.includes("b"), metal);
  if (!metal) return;
  const done = play(w, { ...card.command, targets: ["b"] }, respond);
  assert.equal(done.kind, "done", done.reason);
  assert.ok(done.after.actors.b.hp < 90);
});
// Объявление на врага не уводит к нему то, что умение даёт самому заклинателю (XGE 60, 74).
test("Дар себе при заклинании на врага остаётся у себя", () => {
  const mage = (sub, feats) => actor("a", { side: "one", level: 8, hp: 40, maxHp: 40, slots: { 1: 4 }, casting: "cha", spellDc: 15, spellAttack: 8,
    build: { classes: { sorcerer: 8 }, subclasses: sub, feats, choices: {}, learned: ["spell:witch-bolt", "spell:fire-bolt"] } });
  const cast = (hero, spell) => {
    const w = arena(book, [hero, actor("b", { side: "two", hp: 90, maxHp: 90, position: at(3) })]);
    const card = cards(w, "a").find(c => c.command.skill === spell && !c.reason);
    const done = play(w, { ...card.command, targets: ["b"] }, q => q.kind === "point" ? at(0, 1) : q.kind === "reaction" ? [q.options[0].id] : respond(q));
    assert.equal(done.kind, "done", done.reason);
    return done.after;
  };
  const storm = cast(mage(["storm-sorcery"], []), "spell:witch-bolt");
  assert.deepEqual([storm.actors.a.position, storm.actors.b.position], [at(0, 1), at(3)]);
  const flames = cast(mage([], ["flames-of-phlegethos"]), "spell:fire-bolt").active.filter(t => t.ref === "effect:flames-of-phlegethos");
  assert.deepEqual(flames.map(t => t.bearer), ["a"]);
});
// PHB 67, 291. Вчетверо истощённый друид превращается с половиной хитов нового тела.
test("Сниженный максимум хитов остаётся в новом облике", () => {
  const druid = actor("a", { side: "one", level: 8, hp: 20, maxHp: 60, exhaustion: 4, build: { classes: { druid: 8 }, choices: {}, learned: [] } });
  const w = arena(book, [druid, actor("b", { side: "two", position: at(5) })]);
  const card = cards(w, "a").find(c => c.command.skill?.startsWith("skill:wild-shape") && !c.reason);
  const done = play(w, card.command, respond);
  assert.equal(done.kind, "done", done.reason);
  const { hp, maxHp } = done.after.actors.a;
  assert.equal(hp, Math.floor(maxHp / 2));
});
// Двое на другом плане с аурами: вопрос «на одном ли они плане» не ходит по кругу.
test("Двое изгнанных паладинов видят ход и не вешают бой", () => {
  const paladin = (id, side, x) => actor(id, { side, level: 8, position: at(x), build: { classes: { paladin: 8 }, choices: {}, learned: [] } });
  const w = arena(book, [paladin("a", "one", 0), paladin("b", "two", 1), actor("c", { side: "two", position: at(3) })]);
  for (const id of ["a", "b"]) w.state = play(w, { type: "manual", actor: "c", change: { op: "apply", ref: "effect:banishment-native", targets: [id] } }, respond).after;
  const done = play(w, { type: "next", actor: "a" }, respond);
  assert.equal(done.kind, "done", done.reason);
});
// MM 190. У гидры пять голов: одна гибнет за 25 урона в ход, к концу хода вырастают две и возвращают 20 хитов.
test("Запас без предела переживает сохранение: гидра теряет голову, а не гибнет", () => {
  const w = arena(book, [monster(book.creatures.get("creature:hydra"), "a", "one", at(0)), actor("b", { side: "two", position: at(5) })]);
  const run = command => { const done = play(w, command, respond); assert.equal(done.kind, "done", done.reason); w.state = copy(done.after); };
  const heads = () => { const s = w.state.actors.a.stock["pool:mob:heads"]; return s.max - s.used; };
  run({ type: "manual", actor: "a", change: { op: "damage", n: 25, damageType: "piercing" } });
  assert.deepEqual([w.state.actors.a.hp, heads()], [147, 4]);
  run({ type: "next", actor: "a" });
  assert.deepEqual([w.state.actors.a.hp, heads()], [167, 6]);
});
// PHB 69. «Пока действует это умение» видит само превращение: ячейкой лечится друид в облике, а не в своём теле.
test("Условие «умение действует» выполняется, пока висит его след", () => {
  const druid = actor("a", { side: "one", level: 8, hp: 60, maxHp: 60, slots: { 1: 4 }, build: { classes: { druid: 8 }, subclasses: ["moon"], choices: {}, learned: [] } });
  const w = arena(book, [druid, actor("b", { side: "two", position: at(5) })]);
  const heal = () => cards(w, "a").find(c => c.command.skill === "skill:moon-combat-wild-shape" && c.command.part === 1);
  assert.ok(heal()?.reason);
  const card = cards(w, "a").find(c => c.command.skill?.startsWith("skill:wild-shape") && !c.reason);
  w.state = play(w, card.command, respond).after;
  for (const id of ["a", "b"]) w.state = play(w, { type: "next", actor: id }, respond).after;
  w.state.actors.a.hp = 1;
  assert.equal(heal()?.reason, undefined);
  const done = play(w, heal().command, respond);
  assert.equal(done.kind, "done", done.reason);
  assert.ok(done.after.actors.a.hp > 1);
});
// MM 298. Вампир кусает согласного. Отказ в легендарном действии не отменяет чужой конец хода.
test("Отказ цели посреди чужого хода не ломает смену хода", () => {
  const w = arena(book, [actor("b", { side: "two", hp: 50, maxHp: 50, position: at(1) }), monster(book.creatures.get("creature:vampire"), "a", "one", at(0))]);
  w.state.clock.current = "b";
  w.state.actors.a.turn.legendary = 3;
  let asked = false;
  const done = play(w, { type: "next", actor: "b" }, q => {
    if (q.kind === "reaction") { const bite = q.options.find(o => o.name.startsWith("Укус")); return bite ? [bite.id] : []; }
    if (q.kind === "choose" && q.who === "b") { asked = true; return ["no"]; }
    return respond(q);
  });
  assert.ok(asked);
  assert.equal(done.kind, "done", done.reason);
  assert.equal(done.after.clock.current, "a");
  assert.equal(done.after.actors.b.hp, 50);
});
