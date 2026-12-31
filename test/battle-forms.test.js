import test from "node:test";
import assert from "node:assert/strict";
import { actor, arena, at, book, copy, kit, monster, ref, Run, sources } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { commandFor, respond } from "../tools/battle/drive.mjs";

const creature = kind => book.creatures.get(ref(kind));
const { werebear, giantRat, deva, nightHag, commoner } = kit.bestiary;
function setup(kind) {
  return arena(book, copy([monster(creature(kind), "a", "red", at(0)), actor("b", { position: at(2) })]));
}
function use(w, change = true) {
  const parts = sources(new Run(w), w.state.actors.a).flatMap(s => s.parts);
  const p = parts.find(p => !p.on && p.do?.some(d => change
    ? d.do === "form" && d.what === "offered" : d.do === "end" && d.what === "form"));
  assert.ok(p, "Нужное действие должно быть у самого существа");
  return commandFor(w, p);
}
function execute(w, command, decide = q => respond(q)) {
  const result = play(w, command, decide, { badInput: true });
  assert.equal(result.kind, "done", result.reason);
  w.state = result.after;
  return w.state.actors.a;
}
function revert(w) {
  for (const actor of ["a", "b"]) execute(w, { type: "next", actor });
  return execute(w, use(w, false));
}
const wound = (w, n) => execute(w, { type: "manual", actor: "a", change: { op: "damage", damageType: "force", n } });

test("Набор действий оборотня зависит от облика, а раны остаются", () => {
  const w = setup(werebear), before = copy(w.state.actors.a);
  const [bear, hybrid] = creature(werebear).card.forms;
  const u = execute(w, { ...use(w), form: ref(bear) });
  for (const skill of bear.actions) assert.ok(u.known.includes(ref(skill)));
  for (const skill of hybrid.actions.filter(s => !bear.actions.includes(s))) assert.ok(!u.known.includes(ref(skill)));
  wound(w, 7);
  const original = revert(w);
  assert.equal(original.hp, before.hp - 7);
  assert.deepEqual(original.known, before.known);
  assert.equal(w.state.active.some(a => a.kind === "form"), false);
});

test("Смерть в облике оборотня возвращает тело без воскрешения", () => {
  const w = setup(werebear), before = copy(w.state.actors.a);
  execute(w, use(w));
  const u = wound(w, before.hp + before.maxHp);
  assert.equal(u.hp, 0);
  assert.ok(u.dead);
  assert.deepEqual(u.known, before.known);
  assert.equal(w.state.active.some(a => a.kind === "form"), false);
});

test("Дэва сохраняет собственное действие возврата и выбирает доступное тело", () => {
  const w = setup(deva), before = copy(w.state.actors.a);
  const rejected = play(w, { ...use(w), form: ref(nightHag) }, q => respond(q));
  assert.equal(rejected.kind, "invalid");
  const u = execute(w, { ...use(w), form: ref(giantRat) });
  assert.equal(u.hp, before.hp);
  assert.equal(u.species, ref(giantRat));
  assert.equal(w.state.active.find(a => a.kind === "form").into, ref(giantRat));
  const original = revert(w);
  assert.equal(original.species, ref(deva));
  assert.deepEqual(original.known, before.known);
});

test("Указание способа смены оставляет выбор тела, облик не даёт чужие характеристики", () => {
  const w = setup(nightHag), before = copy(w.state.actors.a);
  const [method] = creature(nightHag).card.forms;
  const u = execute(w, { ...use(w), form: ref(method) }, q =>
    q.options?.some(o => o.id === ref(commoner)) ? [ref(commoner)] : respond(q));
  assert.equal(w.state.active.find(a => a.kind === "form").into, ref(commoner));
  assert.equal(u.species, ref(nightHag));
  assert.equal(u.ac, before.ac);
  assert.equal(u.hp, before.hp);
});
