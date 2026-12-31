import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { arena } from "../dist/engine/arena.js";
import { monster } from "../dist/engine/library.js";
import { cards } from "../dist/engine/forecast.js";
import { resolve } from "../dist/engine/battle.js";
import { applyChanges } from "../dist/engine/changes.js";
import { controllerOf } from "../dist/engine/bodies.js";
import { bestiary } from "../dist/skills/kit/index.js";
import { magicMissile, catapult } from "../dist/skills/spells/level1.js";
import { greenFlameBlade, minorIllusion, fireBolt } from "../dist/skills/spells/level0.js";
import { luckyFeat } from "../dist/skills/heroes/feats.js";
import { wildMagicBendLuck, wildMagicTidesOfChaos } from "../dist/skills/heroes/sorcerer.js";
import { hiding } from "../dist/skills/heroes/common.js";
import { hero, npc, game, book, at, hp, attack, move, cast } from "./engine-trial.js";

const beast = (kind, id, x) => Object.assign(monster(book.creatures.get(ref(bestiary[kind])), id, id, at(x)));
const human = (id, x, extra = {}) => hero(id, x, { type: "humanoid", hp: 200, maxHp: 200, ...extra });
/** Попадание 15, проваленный спасбросок 3, остальное посередине. */
const luck = q => q.kind === "roll" ? Array(q.count).fill(q.sides === 20 ? q.purpose === "attack" ? 15 : 3 : Math.ceil(q.sides / 2)) :
  q.kind === "point" ? q.from : q.min === 0 ? [] : q.options[0].id;
function run(w, cmd, answer = () => undefined) {
  const answers = {}, asked = [];
  for (let i = 0; i < 80; i++) {
    const r = resolve(w, cmd, answers);
    if (r.kind === "invalid") assert.fail(JSON.stringify(cmd) + " " + r.reason);
    if (r.kind === "done") { w.state = applyChanges(w.state, r.changes); return asked; }
    for (const q of r.questions) { asked.push(q); answers[q.key] = answer(q) ?? luck(q); }
  }
  assert.fail("вопросы не кончаются");
}
const next = w => run(w, { type: "next", actor: w.state.clock.current });
const card = (w, id, test) => { const c = cards(w, id).find(c => !c.reason && test(c)); assert.ok(c, "нет карты у " + id); return c.command; };
const of = (skill, part = 0) => c => c.command.skill === skill && c.command.part === part;
const titled = (name, option) => q => q.title === name ? q.options?.find(o => o.name === option)?.id : undefined;
const has = (w, ref, id) => w.state.active.some(a => a.ref === ref && (!id || a.bearer === id));

test("PHB 167: удача против удачи возвращает первую кость и ничего не бросает", () => {
  const known = [ref(luckyFeat)], w = game(hero("a", 0, { known }), hero("b", 1, { known }));
  let d20 = 0;
  const asked = run(w, attack(), q => q.kind === "roll" ? q.sides === 20 ? (++d20 === 1 ? 5 : 18) : 4 :
    q.kind === "reaction" ? q.options.map(o => o.id) : q.kind === "choose" ? q.options.find(o => o.name === "18")?.id : undefined);
  assert.equal(asked.filter(q => q.kind === "roll" && q.sides === 20).length, 2);
  assert.equal(hp(w), 60);
});
test("SCAG 143: огонь клинка не прыгает в того, кого ударили", () => {
  const w = game(hero("a", 0, { known: [ref(greenFlameBlade)], spellAttack: 5 }), npc("b", 1), npc("c", 2));
  const asked = run(w, cast("a", greenFlameBlade, { targets: ["b"], weapon: "sword" }), q => q.kind === "choose" ? q.options[0].id : undefined);
  assert.ok(!asked.find(q => q.kind === "target").options.some(o => o.id === "b"));
});
test("XGE 150: катапульта мечет вещь по прямой в первого на пути, урон цели и вещи один", () => {
  const stone = hero("s", 1, { object: true, type: "object", weight: 3, hp: 30, maxHp: 30, size: "tiny", side: "none" }, null);
  const w = game(hero("a", 0, { known: [ref(catapult)], slots: { 1: 2 }, spellDc: 14 }, null), stone, npc("b", 4));
  run(w, cast("a", catapult, { targets: ["s"] }), q => q.kind === "point" ? at(8) : undefined);
  assert.equal(60 - hp(w), 12);
  assert.equal(30 - hp(w, "s"), 12);
  assert.deepEqual(w.state.actors.s.position, at(3));
});
test("PHB 177, 203: заклинание без слов не выдаёт спрятавшегося, атака заклинанием выдаёт", () => {
  for (const [spell, extra, kept] of [[minorIllusion, { point: at(3), outside: true }, true], [fireBolt, { targets: ["b"] }, false]]) {
    const w = game(hero("a", 0, { known: [ref(spell)], spellAttack: 5, spellDc: 13 }), npc("b", 4));
    w.state.active.push({ key: "h", kind: "effect", ref: ref(hiding), origin: "skill:hide", cast: "c", bearer: "a", source: "a", slot: 0, choices: {}, created: 1, stacks: 1, expiry: [] });
    run(w, cast("a", spell, extra));
    assert.equal(has(w, ref(hiding), "a"), kept, ref(spell));
  }
});
test("MM 297: вампир зовёт стаю ночью, уходит в туман и возвращается, укушенный встаёт спавном", () => {
  let w = game(beast("vampire", "v", 0), human("b", 1));
  run(w, card(w, "v", c => c.part === "Стая летучих мышей"));
  w = game(beast("vampire", "v", 0), human("b", 1));
  run(w, card(w, "v", of("skill:mob:change-shape")), titled("Облик", "Облако тумана"));
  assert.ok(has(w, "form:mob:vampire-mist"));
  next(w); next(w);
  run(w, card(w, "v", c => c.command.skill === "skill:mob:change-shape"));
  assert.ok(!has(w, "form:mob:vampire-mist"));
  w = game(beast("vampire", "v", 0), human("b", 1, { hp: 8, maxHp: 8 }));
  run(w, { ...card(w, "v", of("skill:mob:unarmed-strike")), targets: ["b"] }, titled("Безоружный удар", "Захват"));
  w.state.actors.v.turn.action = 1;
  run(w, { ...card(w, "v", of("skill:mob:bite")), targets: ["b"] });
  assert.ok(w.state.actors.b.dead);
  run(w, { type: "rest", actor: "v", rest: "long" }, q => q.kind === "point" ? at(2) : undefined);
  assert.ok(Object.values(w.state.actors).some(a => a.species === "creature:vampire-spawn"));
});
test("MM 284: стирг едет на жертве, пьёт кровь в начале её хода и отцепляется", () => {
  const w = game(beast("stirge", "s", 0), human("b", 1), human("c", 9));
  run(w, { ...card(w, "s", of("skill:mob:blood-drain")), targets: ["b"] });
  const start = hp(w);
  next(w);
  run(w, move("b", 4));
  assert.deepEqual(w.state.actors.s.position, at(3));
  next(w); next(w); next(w);
  assert.ok(hp(w) < start);
  run(w, card(w, "b", c => c.name === "Отцепить"));
  assert.ok(!has(w, "effect:mob:stirge"));
});
test("MM 285: суккуб меняет облик и целует, гибельный приказ даёт спасбросок", () => {
  const w = game(beast("succubusIncubus", "s", 0), human("b", 1));
  run(w, { ...card(w, "s", of("skill:mob:charm")), targets: ["b"] });
  assert.ok(has(w, "effect:mob:fiends-charm", "b"));
  run(w, card(w, "s", c => c.part === "Гибельный приказ"), q => q.kind === "roll" ? 18 : undefined);
  assert.ok(!has(w, "effect:mob:fiends-charm", "b") && has(w, "effect:mob:fiends-ward", "b"));
  next(w); next(w);
  run(w, card(w, "s", of("creature:succubus-incubus")));
});
test("MM 147: призрак сам ходит в чужом теле и выходит рядом с ним", () => {
  const w = game(beast("ghost", "g", 0), human("b", 1), human("c", 9));
  run(w, { ...card(w, "g", of("skill:mob:possession")), targets: ["b"] });
  assert.equal(controllerOf(w, "b"), "g");
  next(w); run(w, move("b", 4)); next(w); next(w);
  run(w, card(w, "g", c => c.command.skill.includes("possessed-body")), q => q.kind === "point" ? at(5) : undefined);
  assert.deepEqual(w.state.actors.g.position, at(5));
});
test("MM 80: хвост тираннозавра бьёт другого, а без другого есть один укус", () => {
  const w = game(beast("tyrannosaurusRex", "t", 0), human("b", 3), human("c", 3));
  w.state.actors.c.position = at(3, 1);
  run(w, card(w, "t", of("creature:tyrannosaurus-rex")));
  assert.ok(hp(w) < 200 && hp(w, "c") < 200);
  const one = game(beast("tyrannosaurusRex", "t", 0), human("b", 3));
  assert.equal(run(one, card(one, "t", of("creature:tyrannosaurus-rex"))).filter(q => q.sides === 20).length, 1);
});
test("MM 286: панцирь тарраска возвращает волшебную стрелу тому, кто её пустил", () => {
  const w = game(human("a", 0, { known: [ref(magicMissile)], slots: { 1: 1 } }), beast("tarrasque", "t", 4));
  run(w, cast("a", magicMissile, { targets: ["t", "t", "t"], slot: 1 }), q => /панцирь/.test(q.title) ? 6 : undefined);
  assert.equal(hp(w, "t"), 676);
  assert.ok(hp(w, "a") < 200);
});
test("SRD 350: пока в зубах тарраска один, другого, просто схваченного, он не глотает", () => {
  const w = game(beast("tarrasque", "t", 0), human("b", 4), human("c", 4));
  w.state.actors.c.position = at(4, 1);
  for (const id of ["b", "c"]) w.state.actors[id].size = "medium";
  run(w, { ...card(w, "t", of("skill:mob:bite")), targets: ["b"] });
  const grip = w.state.active.find(a => a.ref === "effect:mob:grip-tarrasque");
  assert.equal(grip?.bearer, "b");
  w.state.active.push({ ...structuredClone(grip), key: "held", ref: "effect:grapple", bearer: "c" });
  w.state.actors.t.turn.action = 1;
  const swallow = card(w, "t", of("skill:mob:swallow"));
  assert.equal(resolve(w, { ...swallow, targets: ["c"] }).reason, "Недоступная цель");
  assert.notEqual(resolve(w, { ...swallow, targets: ["b"] }).kind, "invalid");
});
test("PHB 103: об удаче спросили на двух спасбросках сразу, а реакция одна: вторая просьба пропадает, ход идёт дальше", () => {
  const w = game(beast("adultRedDragon", "t", 0), human("s", 5, { known: [ref(wildMagicBendLuck), ref(wildMagicTidesOfChaos)],
    stock: { "pool:sorcery-points": { max: 6, used: 0, renew: "long" }, "pool:wild-magic-tides-of-chaos": { max: 1, used: 0, renew: "long" } } }), human("b", 6));
  const asked = run(w, { ...card(w, "t", c => /дыхание/.test(c.name)), area: { kind: "cone", origin: { x: 1, y: 1 }, size: 60, width: 60, angle: 0 } },
    q => q.kind === "reaction" && ["Подчинение удачи", "Поток хаоса"].includes(q.title) ? [q.options[0].id] : undefined);
  assert.ok(asked.filter(q => q.title === "Подчинение удачи" && q.kind === "reaction").length > 1);
  assert.equal(w.state.actors.s.stock["pool:sorcery-points"].used, 2);
  assert.ok(hp(w, "s") < 200 && hp(w, "b") < 200);
});
test("Сближение к названному существу кончается рядом с ним, а не рядом с собой", () => {
  const w = game(beast("orc", "o", 0), human("b", 6));
  run(w, { ...card(w, "o", of("skill:mob:aggressive")), targets: ["b"] });
  assert.deepEqual(w.state.actors.o.position, at(5));
});
test("TCE 17: крошечную пушку берут в руку, она едет с хозяином и ставится на землю", () => {
  const w = arena(book, [hero("a", 0, { level: 5, build: { classes: { artificer: 5 }, subclasses: ["artillerist"] }, known: ["skill:artillerist-eldritch-cannon"],
    items: [{ id: "t", ref: "tool:woodcarvers-tools", name: "Резцы", kind: "item", count: 1, held: true }] })], { terrain: () => ["horizontal"] });
  run(w, { type: "use", actor: "a", skill: "skill:artillerist-eldritch-cannon", point: at(1) }, q => q.options?.find(o => o.name === "Крошечная")?.id);
  const cannon = Object.values(w.state.actors).find(a => a.object).id;
  run(w, card(w, "a", c => c.part === "Взять в руку"));
  run(w, move("a", 0, 3));
  assert.deepEqual(w.state.actors[cannon].position, at(0, 3));
  next(w);
  run(w, { ...card(w, "a", c => c.part === "Поставить на землю"), point: at(1, 3) });
  assert.deepEqual(w.state.actors[cannon].position, at(1, 3));
  assert.ok(!has(w, "effect:artillerist-held-cannon"));
});
test("PHB 255: левитация не поднимает выше 60 футов от заклинателя", () => {
  const w = game(hero("a", 0, { known: ["spell:levitate"], slots: { 2: 2 }, spellDc: 20 }), npc("b", 1));
  run(w, { type: "use", actor: "a", skill: "spell:levitate", targets: ["b"], slot: 2 });
  const lift = z => {
    w.state.actors.b.position = { x: 1, y: 0, z }; w.state.actors.a.turn.action = 1;
    const cmd = { type: "use", actor: "b", skill: "effect:levitate", part: 0, by: "a", active: w.state.active.find(a => a.ref === "effect:levitate").key };
    let r = resolve(w, cmd), answers = {};
    for (let i = 0; r.kind === "ask" || r.questions; i++) { for (const q of r.questions) answers[q.key] = luck(q); r = resolve(w, cmd, answers); }
    return r.kind;
  };
  assert.equal(lift(40), "done");
  assert.equal(lift(55), "invalid");
});
test("PHB 244: облако не роняет вещей и не пользуется ими", () => {
  const flask = { id: "p", name: "Зелье", kind: "gear", count: 1, held: true, skill: "skill:item-potion-of-healing-common" };
  const known = ["skill:use-object"], w = game(hero("a", 0, { known, items: [flask] }));
  const uses = () => cards(w, "a").filter(c => !c.reason && (c.command.item === "p" || c.command.skill === "skill:item-potion-of-healing-common")).length;
  const before = uses();
  w.state.active.push({ key: "g", kind: "effect", ref: "effect:gaseous-form", origin: "spell:gaseous-form", cast: "c", bearer: "a", source: "a", slot: 0, choices: {}, created: 1, stacks: 1, expiry: [] });
  assert.ok(before > 0);
  assert.equal(uses(), 0);
});
test("MM 55: меч балора при крите бросает кости урона трижды", () => {
  const w = game(beast("balor", "x", 0), human("b", 3, { hp: 900, maxHp: 900 }));
  const asked = run(w, { ...card(w, "x", of("skill:mob:longsword")), targets: ["b"] }, q => q.kind === "roll" && q.sides === 20 ? 20 : undefined);
  assert.deepEqual(asked.filter(q => q.sides === 8).map(q => q.count), [9, 9]);
});
test("SRD, «Перенос урона»: ковёр-душитель делит урон с тем, кого душит, а не отдаёт весь", () => {
  const w = game(beast("rugOfSmothering", "r", 0), human("b", 1), human("c", 2));
  run(w, { ...card(w, "r", c => c.command.skill === "skill:mob:smother"), targets: ["b"] });
  const rug = hp(w, "r"), prey = hp(w);
  run(w, { type: "manual", actor: "r", change: { op: "damage", n: 7, damageType: "fire" } });
  assert.equal(rug - hp(w, "r"), 3);
  assert.equal(prey - hp(w), 4);
});
test("PHB 278, MM 297: свет солнечного луча жжёт вампира, как настоящее солнце", () => {
  const w = game(human("b", 5), beast("vampire", "v", 0)), start = hp(w, "v");
  w.state.active.push({ key: "s", kind: "effect", ref: "effect:sunbeam", origin: "spell:sunbeam", cast: "c", bearer: "b", source: "b", slot: 6, choices: {}, created: 1, stacks: 1, expiry: [] });
  next(w);
  assert.equal(start - hp(w, "v"), 20);
});
