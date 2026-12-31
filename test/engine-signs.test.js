import test from "node:test";
import assert from "node:assert/strict";
import { cards, forecast } from "../dist/engine/forecast.js";
import { arena } from "../dist/engine/arena.js";
import { gearOf } from "../dist/engine/gear.js";
import { heroMarks } from "../dist/engine/heroMarks.js";
import { library, monster } from "../dist/engine/library.js";
import { actor } from "../dist/engine/world.js";
import { entries } from "../dist/skills/index.js";

const book = library();
const foe = () => actor("foe", { side: "foe", position: { x: 1, y: 0 } });
function hero(known, more = {}) {
  const spells = known.filter(id => id.startsWith("spell:"));
  const a = actor("hero", { level: 5, hp: 40, maxHp: 40, scores: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 18 }, casting: "cha",
    spellAttack: 7, spellDc: 15, slots: { 1: 4, 2: 3, 3: 2, 4: 1, 5: 1, 6: 1 }, known,
    magic: Object.fromEntries(spells.map(id => [id, [{ id: "wizard", cls: "wizard", ability: "cha", dc: 15, hit: 7 }]])),
    build: { classes: { barbarian: 5 }, subclasses: [], learned: spells, choices: {} }, ...more });
  a.items = gearOf([{ uid: "sword", baseId: "greatsword", magicId: null, custom: null, qty: 1, equipped: true, attuned: false }], a.id, a.scores, []);
  return a;
}
/** Факт одной строкой: так ожидание читается рядом с книгой. */
const told = g => g.kind === "attack" ? "удар " + g.bonus : g.kind === "save" ? "спас " + g.ability + " " + g.dc :
  g.kind === "effects" ? g.parts.map(p => [p.kind, p.formula, p.type].filter(Boolean).join(" ")).join(", ") : g.sign.say;
const says = (unit, pick) => cards(arena(book, [unit, foe()]), unit.id).find(pick)?.gives?.map(told) ?? [];
const spell = (id, level) => says(hero(["spell:" + id]), c => c.art === id && (level === undefined || c.level === level));

test("Карточка называет удар, спасбросок и урон своими числами", () => {
  // PHB 241. 8к6 огнём, на круг выше ещё 1к6.
  assert.deepEqual(spell("fireball", 3), ["спас dex 15", "damage 8к6 fire"]);
  assert.deepEqual(spell("fireball", 5), ["спас dex 15", "damage 10к6 fire"]);
  // PHB 230. К 1к8 прибавляют модификатор базовой характеристики.
  assert.deepEqual(spell("cure-wounds", 1), ["heal 1к8 + 4"]);
  // PHB 149, 194. Двуручный меч 2к6 и Сила 16.
  assert.deepEqual(says(hero([]), c => c.weapon), ["удар 3", "damage 2к6 + 3 slashing"]);
});
test("Наложение видно по тому, что оно делает", () => {
  // PHB 219: +1к4 к атакам и спасброскам.
  assert.deepEqual(spell("bless", 1), ["броски атаки +1к4", "все спасброски +1к4"]);
  // PHB 275: помеха к КД и Ловкости, без реакций, вдвое меньше скорость.
  const slow = spell("slow", 3);
  for (const say of ["Скорость ½", "КД −2", "Без реакций"]) assert.ok(slow.includes(say), say + ": " + slow);
  // PHB 247. Состояние стоит своим именем.
  assert.deepEqual(spell("invisibility", 2), ["Невидим"]);
});
test("Прибавки к удару зависят от выбранной цели", () => {
  const w = arena(book, [hero(["skill:rage"]), foe()]);
  const read = () => { const c = cards(w, "hero").find(c => c.weapon); return forecast(w, { ...c.command, targets: ["foe"] }).extra; };
  assert.equal(read(), undefined);
  w.state.active.push({ kind: "effect", key: "rage", ref: "effect:rage", origin: "skill:rage", source: "hero", bearer: "hero", expiry: [], slot: 0, cast: "c", created: 0, choices: {} });
  // PHB 48. Урон ярости на 5 уровне +2 того же вида, что у оружия.
  assert.deepEqual(read(), [{ formula: "2", kind: "damage", additive: true, type: "slashing" }]);
});
test("Хозяин наложения видит его знаки, посторонний нет", () => {
  const w = arena(book, [hero(["skill:rage"]), foe()]);
  w.state.active.push({ kind: "effect", key: "bless", ref: "effect:bless", origin: "spell:bless", source: "foe", bearer: "hero", expiry: [], slot: 1, cast: "c", created: 0, choices: {} });
  const signs = heroMarks(book, w.state, "hero", 0)[0].signs.map(s => s.add);
  assert.deepEqual(signs, ["+1к4", "+1к4"]);
  assert.deepEqual(heroMarks(book, w.state, "hero", 0, new Set(["hero"])), []);
});
test("Каждая карточка книги описывает себя, ничего не бросая", () => {
  const broken = [];
  for (const e of entries) {
    if (e.kind !== "spell" && e.kind !== "skill" || e.kind === "spell" && e.level > 6) continue;
    const key = e.kind + ":" + e.id;
    for (const c of cards(arena(book, [hero([key]), foe()]), "hero")) for (const g of c.gives ?? [])
      if (/undefined|NaN|Infinity|\[object/.test(JSON.stringify(g)) || !told(g)) broken.push(key + " " + told(g));
  }
  for (const [key, template] of book.creatures) for (const c of cards(arena(book, [monster(template, "mob", "foe", { x: 0, y: 0 }), hero([])]), "mob"))
    for (const g of c.gives ?? []) if (/undefined|NaN|Infinity|\[object/.test(JSON.stringify(g)) || !told(g)) broken.push(key + " " + told(g));
  assert.deepEqual(broken, []);
});

test("«Благословение» и «Порча» вместе не оставляют в карточке нулевой кости", () => {
  const held = (id, by) => ({ kind: "effect", key: id, ref: "effect:" + id, origin: "spell:" + id, source: by, bearer: "hero", expiry: [], slot: 1, cast: id, created: 0, choices: {} });
  const hit = (...on) => { const w = arena(book, [hero([]), foe()]); w.state.active.push(...on); return cards(w, "hero").find(c => c.art === "strike").gives.find(g => g.kind === "attack"); };
  assert.equal(hit(held("bless", "hero")).dice, "1к4");
  assert.equal(hit(held("bless", "hero"), held("bane", "foe")).dice, undefined);
});
