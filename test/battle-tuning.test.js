import assert from "node:assert/strict";
import test from "node:test";
import { actor, arena, at, book, cards, copy, gearOf, kit, ref } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
// Одно умение меняет другое: дальность, срок, варианты, добавленные действия. Проверяется механика, по случаю на каждое поле.
const hero = (cls, sub, level, { build, ...more } = {}) => actor("a", { side: "one", level, hp: 30, maxHp: 30, slots: { 1: 4 }, casting: "wis", spellDc: 14, ...more,
  build: { classes: { [cls]: level }, subclasses: sub ? [sub] : [], choices: {}, learned: [], ...build } });
const foe = x => actor("b", { side: "two", hp: 30, maxHp: 30, position: at(x) });
const card = (w, skill, part = 0, outside) => cards(w, "a", outside).find(c => c.command.skill === skill && (c.command.part ?? 0) === part && (c.command.way ?? 0) === 0);
const options = (w, command) => play(w, command, respond).path.flatMap(q => (q.options ?? []).map(o => o.id));

test("Чужое умение увеличивает дальность только названному действию (XGE 19, 50)", () => {
  const spare = sub => { const w = arena(book, [hero("cleric", sub, 3, { build: { learned: ["spell:spare-the-dying"] } }), actor("c", { side: "one", hp: 0, maxHp: 30, position: at(5) })]);
    return card(w, "spell:spare-the-dying").aim.targets; };
  assert.deepEqual([spare("grave"), spare("life")], [["c"], []]);
  const help = (sub, part) => card(arena(book, [hero("rogue", sub, 5), foe(5), actor("c", { side: "one", hp: 0, position: at(5, 1) })]), "skill:help", part).aim.targets;
  assert.deepEqual([help("mastermind", 2), help("thief", 2)], [["b"], []]);
  assert.deepEqual(help("mastermind", 0), []);
});
test("Чужое умение дополняет список вариантов (PHB 108, XGE 39)", () => {
  const familiar = selected => { const w = arena(book, [hero("warlock", undefined, 5, { build: { selected, learned: ["spell:find-familiar"] } }), foe(9)]);
    return options(w, { ...card(w, "spell:find-familiar", 0, true).command, point: at(1) }).includes("creature:imp"); };
  assert.deepEqual([familiar(["pact-of-the-chain"]), familiar([])], [true, false]);
  const blade = selected => { const w = arena(book, [hero("warlock", undefined, 5, { build: { selected } }), foe(5)]);
    return options(w, cards(w, "a").find(c => c.command.skill === "skill:pact-of-the-blade" && !c.reason).command).includes("weapon:longbow"); };
  assert.deepEqual([blade(["pact-of-the-blade", "improved-pact-weapon"]), blade(["pact-of-the-blade"])], [true, false]);
});
test("Чужое умение меняет срок и предел облика (PHB 79, 119)", () => {
  const monk = arena(book, [hero("monk", "open-hand", 11), foe(5)]);
  const calm = play(monk, { type: "rest", rest: "long", actor: "a" }, respond).after.active.find(a => a.ref === "effect:sanctuary");
  assert.deepEqual(calm.expiry.map(x => x.rest), ["long"]);
  const mage = arena(book, [hero("wizard", "transmutation", 10), foe(5)]);
  const beasts = options(mage, card(mage, "skill:transmutation-shapechanger").command).filter(id => id.startsWith("creature:"));
  assert.ok(beasts.length > 1 && beasts.every(id => (book.creatures.get(id).cr ?? 0) <= 1));
});
test("Чужое умение добавляет эффекту действия (TCE 19, 32, 75)", () => {
  const items = copy([...gearOf([{ uid: "mail", baseId: "chain-mail", qty: 1, equipped: true }], "a", { str: 14 }, []),
    { ref: ref(kit.tools.smithsTools), id: "tools", kind: "item", name: "Инструменты", count: 1, held: true }]);
  const w = arena(book, [hero("artificer", "armorer", 5, { items, inventoryKnown: true }), foe(1)]);
  w.state = play(w, { ...card(w, "skill:armorer-arcane-armor").command, targets: ["mail"] }, respond).after;
  assert.ok(w.state.active.some(a => a.ref === "effect:armorer-guardian"));
  assert.ok(cards(w, "a").some(c => c.command.weapon === "armorer-thunder-gauntlets"));

  const lamp = copy([{ ref: "item:genie-genies-vessel", id: "lamp", kind: "item", name: "Лампа", count: 1, maker: "a" }]);
  const g = arena(book, [hero("warlock", "genie", 10, { items: lamp }), actor("c", { side: "one", position: at(1) }), foe(5)]);
  const invite = q => q.kind === "reaction" ? [q.options[0].id] : q.kind === "target" ? ["c"] : respond(q);
  g.state = play(g, { ...card(g, "skill:genie-genies-vessel", 2).command, targets: ["lamp"] }, invite).after;
  const guests = () => g.state.active.filter(a => a.ref === "effect:genie-sanctuary-vessel").map(a => a.bearer);
  assert.deepEqual(guests(), ["c"]);
  g.state = play(g, card(g, "effect:genie-genies-vessel").command, respond).after;
  assert.deepEqual(guests(), []);
});
test("Чужое умение прячет место заклинания (PHB 98, MTF 96, TCE 80)", () => {
  const hand = (cls, sub, skill = "spell:mage-hand", part = 0, more = {}) => { const w = arena(book, [hero(cls, sub, 5, { build: { learned: ["spell:mage-hand"], ...more } }), foe(9)]);
    const c = cards(w, "a").find(c => c.command.skill === skill && (c.command.part ?? 0) === part);
    return play(w, { ...c.command, point: at(3) }, respond).after.active.find(a => a.ref === "zone:mage-hand")?.unseen; };
  assert.deepEqual([hand("rogue", "arcane-trickster"), hand("rogue", "thief")], [true, undefined]);
  assert.deepEqual([1, 2].map(n => hand("fighter", undefined, "skill:telekinetic", n, { feats: ["telekinetic"] })), [undefined, true]);
});
test("Вариант выбора показывает, что он сделает: приёмы открытой ладони и «Подготовка» (PHB 79, 193)", () => {
  const items = copy(gearOf([{ uid: "sword", baseId: "shortsword", qty: 1, equipped: true }], "a", { str: 14 }, [])), take = (w, skill) => cards(w, "a").find(c => c.command.skill === skill && !c.reason);
  const yes = q => q.kind === "reaction" ? [q.options[0].id] : respond(q);
  const asked = (w, { command, aim }, title) => play(w, { ...command, ...(aim.kind === "target" && { targets: ["b"] }) }, yes).path.find(q => q.title === title)?.options ?? [];
  const monk = arena(book, [hero("monk", "open-hand", 11, { items, inventoryKnown: true }), actor("b", { side: "two", hp: 300, maxHp: 300, position: at(1) })]);
  const ready = asked(monk, take(monk, "skill:ready"), "Подготовить"), when = asked(monk, take(monk, "skill:ready"), "Повод");
  assert.ok(ready.length > 1 && ready.every(o => o.card?.category), JSON.stringify(ready));
  assert.equal(new Set(when.map(o => o.art)).size, when.length);
  monk.state = play(monk, { ...take(monk, "skill:strike").command, targets: ["b"] }, yes).after;
  assert.deepEqual(asked(monk, take(monk, "skill:flurry-of-blows"), "Приём открытой ладони").map(o => o.art), ["condition:prone", "feature:base:shove", "feature:base:opportunity-attack"]);
});
