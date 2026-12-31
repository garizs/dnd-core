import test from "node:test";
import assert from "node:assert/strict";
import { extraGrants } from "../dist/skills/heroes/grants.js";
import { itemSkills } from "../dist/skills/items.js";
import { Book, ref } from "../dist/engine/book.js";
import { arena, contains } from "../dist/engine/arena.js";
import { actor } from "../dist/engine/world.js";
import { applyChanges, changes } from "../dist/engine/changes.js";
import { library, monster } from "../dist/engine/library.js";
import { statSpeed, value } from "../dist/engine/value.js";
import { Run, validAnswer } from "../dist/engine/runtime.js";
import { armors, bestiary, conditions, stats, skill, passive, speed, cha, con, dex } from "../dist/skills/kit/index.js";
import { auraOfProtection } from "../dist/skills/heroes/paladin.js";
import { shield } from "../dist/skills/spells/level1.js";
import { fireball } from "../dist/skills/spells/level3.js";

test("книга соединяет 1692 записи, 15 общих действий и выдачу листа с 317 настоящими карточками", () => {
  const b = library();
  assert.deepEqual(extraGrants.map(s => s.id), ["long-death-touch-of-death"]);
  assert.equal(b.entries.length - itemSkills.length - extraGrants.length, 1707);
  assert.equal(itemSkills.length, 76);
  for (const item of itemSkills) assert.equal(b.action(ref(item)), item);
  assert.equal(b.creatures.size, 317);
  for (const entry of b.entries) assert.equal(b.action(ref(entry)), entry);
  const fiend = monster(b.creatures.get(ref(bestiary.minotaur)), "m", "enemy", { x: 2, y: 1 });
  assert.equal(fiend.hp, 76);
  assert.equal(fiend.ac, 14);
  assert.ok(fiend.known.every(k => b.action(k)));
  const list = b.owned({ classes: { wizard: 5 }, prepared: [shield.id], spellbook: [fireball.id], choices: { feat: [ref(fireball)] } });
  assert.ok(list.includes(ref(shield)));
  assert.ok(!list.includes(ref(fireball)));
});
test("КД доспеха, предел Ловкости, щит и закрытое число", () => {
  const u = actor("a");
  u.scores.dex = 18;
  u.items = [armors.spikedArmor, armors.shield].map(a => ({ ...a, worn: true, count: 1 }));
  const w = arena(new Book([]), [u]);
  assert.equal(value(w, stats.ac, "a").value, 18);
  assert.equal(value(w, stats.score(dex), "a").value, 18);
  u.unknown = true;
  assert.deepEqual(value(w, stats.ac, "a"), { value: null, terms: [] });
});
test("концентрация получает бонус спасбросков один раз от сильнейшей из одноимённых аур", () => {
  const b = new Book([auraOfProtection]);
  const [u, v, w] = [0, 1, 2].map(i => actor(String(i), { position: { x: i, y: 1 }, side: "a", known: i ? [ref(auraOfProtection)] : [] }));
  u.scores[con.id] = 14;
  v.scores[cha.id] = 16;
  w.scores[cha.id] = 14;
  const world = arena(b, [u, v, w]);
  assert.equal(value(world, stats.save(con), u.id).value, 5);
  assert.equal(value(world, stats.concentration, u.id).value, 5);
  v.position.x += 3;
  assert.equal(value(world, stats.concentration, u.id).value, 4);
});
const hanging = (key, bearer, target) => ({ kind: "effect", key, bearer, source: bearer, ref: ref(target), origin: "skill:source",
  slot: 0, cast: key, choices: {}, expiry: [], created: 1, stacks: 1 });
test("прибавка не даёт двигаться в захвате, при равной силе порядок снимается и возвращается с отменой", () => {
  const fast = skill({ id: "example", name: "Быстрота", from: { everyone: true } }, [passive("Шаг", [speed(10)])]);
  const a = actor("a", { known: [ref(fast)] }), w = arena(new Book([fast]), [a]);
  assert.equal(value(w, statSpeed("walk"), a.id).value, 40);
  w.state.active = [hanging("a", a.id, conditions.grappled), hanging("b", a.id, conditions.prone)];
  assert.equal(value(w, statSpeed("walk"), a.id).value, 0);
  const after = structuredClone(w.state);
  after.active.reverse();
  const diff = changes(w.state, after);
  assert.deepEqual(applyChanges(w.state, diff), after);
  assert.deepEqual(applyChanges(after, diff, true), w.state);
});

test("PHB 190. Прибавка к скорости не даёт полёта и плавания тому, у кого их нет", () => {
  const book = library(), a = actor("a", { speed: { walk: 30 } }), w = arena(book, [a, actor("b", { speed: { walk: 30, swim: 20 }, position: { x: 1, y: 0 } })]);
  for (const id of ["a", "b"]) w.state.active.push(hanging("fast:" + id, id, book.of("effect", "effect:longstrider")));
  const of = (id, way) => value(w, statSpeed(way), id).value;
  assert.deepEqual(["walk", "fly", "swim", "climb", "burrow"].map(way => of("a", way)), [40, 0, 0, 0, 0]);
  assert.deepEqual([of("b", "walk"), of("b", "swim"), of("b", "fly")], [40, 30, 0]);
});
test("направленную область можно перенести целиком, край большой фигуры считается, ответ точки проверяется", () => {
  const cone = { s: "cone", size: 30, direction: { x: 12, y: 2 } };
  for (const [x, y] of [[0, 0], [8, 10]]) {
    const center = { x: 2 + x, y: 2 + y };
    const shape = { ...cone, direction: { x: 12 + x, y: 2 + y } };
    assert.ok(contains(shape, center, { x: x + 5, y: y + 2 }));
    assert.ok(!contains(shape, center, { x: x + 2, y: y + 4 }));
    assert.ok(contains({ s: "cells", cells: [center], size: 5 }, center, { x: x + 1, y: y + 1 }, 2));
  }
  const q = { kind: "point", key: "p", who: "a", title: "Клетка", from: { x: 0, y: 0 }, range: 5 };
  assert.equal(validAnswer(q, { x: 0.2, y: 1 }), false);
  assert.throws(() => new Run(arena(new Book([]), []), { "1/point:a/1": { x: 5, y: 5 } }).point("a", "Клетка", q.from, 5), /далеко/);
});
