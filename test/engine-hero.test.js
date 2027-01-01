import { armRows, carryAttacks } from "../dist/engine/heroArms.js";
import { cards, forecast } from "../dist/engine/forecast.js";
import { initiativePlan } from "../dist/engine/initiative.js";
import { Run } from "../dist/engine/runtime.js";
import { remove } from "../dist/engine/life.js";
import { outside } from "../dist/engine/heroOutside.js";
import test from "node:test";
import assert from "node:assert/strict";
import { heroActor, heroAfter, heroHitDice, canJoin } from "../dist/engine/hero.js";
import { abilities, skills, stats } from "../dist/skills/kit/index.js";
import { ref } from "../dist/engine/book.js";
import { statSpeed, value } from "../dist/engine/value.js";
import { attack, blocked, book, game, hero, npc, play } from "./engine-trial.js";

function profile() {
  const inventory = ["longsword", "chain-mail", "shield"].map(uid => ({
    uid, baseId: uid, magicId: null, qty: 1, equipped: true, attuned: false,
  }));
  return { name: "Мира", level: 5, characterId: "hero", inventory, hp: { current: 30, max: 44, temp: 2 }, ac: 19,
    speed: 30, initiative: 1, spells: [], slots: { max: [], used: [] }, pact: null, abilities: [], attacks: [],
    resources: [{ id: "second-wind", max: 1, used: 0, reset: "short" }], concentration: null, saves: {}, skills: {}, checks: {} };
}
const character = () => ({ v: 1, id: "hero", name: "Мира", raceId: "human",
  classes: [{ classId: "fighter", level: 5, subclassId: "champion" }],
  base: { str: 15, dex: 11, con: 13, int: 9, wis: 9, cha: 9 },
  choices: { "fighter-fighting-style": ["fighter-fighting-style-defense"] } });

test("PHB 72, 145, 149. Лист воина даёт Оборону, меч, две атаки и один расход Второго дыхания", () => {
  const before = profile(), source = structuredClone(before);
  const a = heroActor(book, "a", before, { character: character() });
  const w = game(a, npc("b", 1));
  assert.equal(a.scores.str, 16);
  assert.equal(value(w, stats.ac, "a").value, 19);
  assert.ok(book.ownedBy(a).includes("skill:fighter-fighting-style-defense"));
  assert.ok(!book.ownedBy(a).includes("skill:fighter-fighting-style-dueling"));
  play(w, { ...attack(), weapon: "longsword" }, [10, 4]);
  assert.equal(w.state.actors.b.hp, 53);
  assert.equal(w.state.actors.a.turn.attacks, 1);
  const cmd = { type: "use", actor: "a", skill: "skill:second-wind" };
  play(w, cmd, [5]);
  assert.equal(w.state.actors.a.hp, 40);
  const result = heroAfter(before, w.state.actors.a, w.state.active);
  assert.equal(result.resources[0].used, 1);
  assert.deepEqual(result.inventory, before.inventory);
  assert.deepEqual(before, source);
  blocked(game(heroActor(book, "a", result, { character: character() })), cmd);
});

test("PHB 114, 165. В книге и в подготовке разные списки, цена привязана к источнику", () => {
  const p = profile();
  p.inventory = [];
  p.spells = [{ id: "shield", level: 1, classId: "wizard", ability: "int" }];
  p.slots = { max: [4,3,2], used: [1,1,0] };
  const c = { ...character(), classes: [{ classId: "wizard", level: 5, subclassId: "evocation" }],
    spells: [{ id: "shield", classId: "wizard", prepared: true }, { id: "fireball", classId: "wizard", prepared: false }] };
  const a = heroActor(book, "a", p, { character: c });
  assert.ok(book.ownedBy(a).includes("spell:shield"));
  assert.ok(!book.ownedBy(a).includes("spell:fireball"));
  assert.ok(a.build.spellbook.includes("spell:fireball"));
  assert.equal(a.magic["spell:shield"][0].ability, "int");
  assert.deepEqual(a.slots, { 1: 3, 2: 2, 3: 2 });
  assert.ok(canJoin(p));
  assert.ok(!canJoin({ ...p, level: 13 }));
  assert.ok(!canJoin({ ...p, spells: [{ id: "wish", level: 9, classId: "wizard" }] }));
});

function enchanted(uid, magicId, baseId = null, equipped = true, attuned = true) {
  return { uid, magicId, baseId, qty: 1, equipped, attuned };
}

test("DMG 172, 186, 197. Настройка, прибавка именно этого меча и числа экземпляра", () => {
  const p = profile();
  p.inventory = [enchanted("left", "weapon-2", "longsword"), enchanted("right", null, "longsword"),
    enchanted("g", "gauntlets-of-ogre-power"), enchanted("r", "ring-of-protection"), enchanted("r2", "ring-of-protection", null, true, false)];
  const a = heroActor(book, "a", p, { character: character() });
  const w = game(a, npc("b", 1));
  assert.equal(value(w, stats.ac, "a").value, 12);
  play(w, { ...attack(), weapon: "left" }, [6,4]);
  assert.equal(w.state.actors.b.hp, 50);
  play(w, { ...attack(), weapon: "right" }, [8,4]);
  assert.equal(w.state.actors.b.hp, 42);
});

test("DMG 164. Действием выпит один флакон только из указанной стопки", () => {
  const p = profile();
  p.inventory = ["x", "y"].map(uid => ({ ...enchanted(uid, "potion-of-healing-common", null, false, false), qty: 2 }));
  const a = heroActor(book, "a", p, { character: character() });
  const w = game(a);
  play(w, { type: "use", actor: "a", item: "y", skill: a.items[1].skill, targets: ["a"] }, [[4,2]]);
  assert.equal(w.state.actors.a.hp, 38);
  assert.deepEqual(heroAfter(p, w.state.actors.a, []).inventory.map(i => i.qty), [2,1]);
});

test("Лимит уровня общий для классов. Старшие ячейки и старые файлы остаются читаемыми", async () => {
  const { nextClasses } = await import("../dist/progression.js");
  const c = character();
  c.classes[0].hpRolls = [];
  c.classes.push({ classId: "wizard", level: 6, subclassId: "evocation", hpRolls: [] });
  c.classes = nextClasses(c, "fighter");
  assert.equal(c.classes[0].level, 6);
  assert.throws(() => nextClasses(c, "wizard"), RangeError);
  const p = { ...profile(), level: 20, slots: { max: [4,3,3,3,3,2,2,1,1], used: [0,0,0,0,0,0,0,0,1] } };
  const a = heroActor(book, "a", p);
  assert.equal(a.slotMax[9], 1);
  assert.equal(a.slots[9], 0);
  assert.ok(!canJoin(p));
  a.slots[1]++;
  assert.deepEqual(heroAfter(p, a, []).slots, p.slots);
});

test("PHB 15, 145, 291. Ручной максимум заменяет рост, истощение не складывается с собой", () => {
  const c = { ...character(), exhaustion: 4, hpMethod: "average", hp: { maxOverride: 37 } };
  c.base.str = 10;
  const a = heroActor(book, "a", profile(), { character: c });
  const w = game(a);
  assert.equal(value(w, stats.maxHp, "a").value, 18);
  assert.equal(value(w, { kind: "stat", id: "speed:walk", name: "Шаг" }, "a").value, 10);
  delete a.hpOverride;
  delete a.exhaustion;
  assert.equal(value(w, stats.maxHp, "a").value, 44);
});

test("MPMM 5–7, PHB 34, 166. Личные решения расы и приёмов переводятся по номеру", () => {
  const p = profile(), c = character();
  c.raceId = "aasimar-mpmm";
  c.raceBonusChoice = ["cha", "dex"];
  c.choices["mpmm-celestial-revelation"] = ["mpmm-radiant-soul"];
  c.asi = { "fighter:4": { kind: "feat", featId: "martial-adept" } };
  c.choices["feat:martial-adept#0"] = ["maneuver-riposte", "maneuver-trip-attack"];
  const a = heroActor(book, "a", p, { character: c });
  assert.equal(a.scores.cha, 11);
  assert.equal(a.scores.dex, 12);
  assert.ok(book.ownedBy(a).includes("skill:maneuver-trip-attack"));
  assert.ok(!book.ownedBy(a).includes("skill:maneuver-goading-attack"));
  c.classes[0].level = p.level = 2;
  assert.ok(!heroActor(book, "a", p, { character: c }).build.selected.includes("mpmm-radiant-soul"));
  c.raceId = "dragonborn";
  c.choices["draconic-ancestry"] = ["draconic-ancestry-red"];
  const dragon = heroActor(book, "a", p, { character: c });
  assert.deepEqual(dragon.build.choices["choice:draconic-ancestry"], ["option:dragon-red"]);
  delete c.base;
  assert.equal(heroActor(book, "a", p, { character: c }).ac, p.ac);
});

test("Перенос общего запаса, двух копий палочки и щита с одной магической основой", () => {
  const p = profile();
  p.resources = [
    { id: "channel-divinity", max: 2, used: 1, reset: "short" },
    { id: "channel-divinity-paladin", max: 1, used: 0, reset: "short" },
    ...["x", "y"].map(id => ({ id: "gear:charges:" + id, max: 7, used: 3, reset: "long" })),
  ];
  p.inventory = [enchanted("shield", "animated-shield"), ...["x", "y"].map(id => enchanted(id, "wand-of-magic-missiles"))];
  const a = heroActor(book, "a", p, { character: character() });
  assert.deepEqual(a.items.map(i => i.held), [true, true, false]);
  assert.deepEqual(a.stock["pool:channel-divinity"], { used: 1, max: 2, renew: "short" });
  a.stock["x/pool:wand-of-magic-missiles"].used++;
  const result = heroAfter(p, a, []);
  assert.deepEqual(result.resources.map(s => s.used), [1,1,4,3]);
});

test("PHB 146–150. Пачку стрел выбрали и потратили только для этого выстрела", () => {
  const p = profile();
  p.inventory = [enchanted("bow", null, "longbow"), enchanted("a1", null, "arrow", false), enchanted("a2", "ammunition-2", "arrow", false)];
  const w = game(heroActor(book, "a", p, { character: character() }), npc("b", 5));
  const cmd = { ...attack(), weapon: "bow" };
  const shot = play(w, cmd, ["1", 9, 4]);
  assert.match(shot.path[0].options[1].name, /\+2/);
  assert.equal(w.state.actors.b.hp, 53);
  play(w, cmd, [10]);
  assert.equal(w.state.actors.b.hp, 53);
  assert.deepEqual(heroAfter(p, w.state.actors.a, []).inventory.map(i => i.uid), ["bow"]);
  assert.equal(cards(w, "a").find(c => c.command.weapon === "bow").reason, "Нет боеприпасов");
});

test("PHB 115, 231. Вне боя карточка тратит один запас или ячейку, сохраняет концентрацию и проверяет следующий вход", () => {
  const c = { ...character(), classes: [{ classId: "wizard", level: 5, subclassId: "evocation" }] };
  const p = { ...profile(), inventory: [], resources: [{ id: "arcane-recovery", max: 1, used: 0, reset: "long" }],
    spells: [{ id: "detect-magic", classId: "wizard", level: 1 }], slots: { max: [1, 1], used: [0, 0] } };
  const a = outside(book, p, c);
  assert.ok(a.cards.every(k => !k.costs.some(cost => ["action", "reaction", "bonus"].includes(cost.kind))));
  assert.ok(!a.cards.some(k => k.art === "attack"));
  const detect = a.cards.find(k => k.art === "detect-magic" && k.level === 2);
  assert.equal(detect.source, "wizard");
  const b = a.use(detect.id);
  assert.deepEqual(b.after?.concentration, { id: "detect-magic", slot: 2 });
  assert.deepEqual(b.after.slots.used, [0, 1]);
  const rest = outside(book, b.after, c);
  const d = rest.use(rest.cards.find(k => k.art === "arcane-recovery").id);
  assert.deepEqual(d.after.concentration, b.after.concentration);
  assert.equal(d.after.resources[0].used, 1);
  const e = outside(book, d.after, c);
  assert.ok(e.use(e.cards.find(v => v.art === "arcane-recovery").id).reason);
  assert.ok(e.use("-1").reason);
  assert.equal(p.resources[0].used, 0);
  assert.deepEqual(p.slots.used, [0, 0]);
});

test("PHB 197, 211. Подмога прибавляет и снимает хиты один раз, сохраняя полученные раны", () => {
  const caster = hero("a", 0, { known: ["spell:aid"], slots: { 2: 1 }, casting: "wis" }, null);
  const w = game(caster, hero("b", 1, { side: "a", hp: 23, maxHp: 30 }));
  play(w, { type: "use", actor: "a", skill: "spell:aid", targets: ["b"], slot: 2 });
  assert.equal(value(w, stats.maxHp, "b").value, 35);
  assert.equal(value(w, stats.hp, "b").value, 28);
  assert.equal(w.state.actors.b.hp, 28);
  const run = new Run(w, {});
  remove(run, run.state.active.find(row => row.ref === "effect:aid"));
  assert.equal(run.state.actors.b.hp, 23);
  assert.equal(value(run, stats.maxHp, "b").value, 30);
});

test("XGE 165. Передача гомункулу после отдыха меняет обе границы и обе шкалы хитов", () => {
  const skill = "spell:create-homunculus";
  const a = hero("a", 0, { known: [skill], level: 11, diceLeft: 11, hitDie: 6, slots: { 6: 1 }, casting: "int", inventoryKnown: true,
    scores: { str: 10, dex: 10, con: 14, int: 18, wis: 10, cha: 10 },
    items: [{ id: "tool", name: "Кинжал", kind: "item", count: 1, gold: 1000, materials: [skill] },
      { id: "parts", name: "Материалы", kind: "item", count: 1, materials: [skill] }] }, null);
  const w = game(a);
  play(w, { type: "use", outside: true, actor: "a", skill, slot: 6, point: { x: 1, y: 0 } }, ["parts", [3, 3]]);
  const id = Object.values(w.state.actors).find(u => u.summonedBy === "a").id;
  assert.equal(w.state.actors.a.hp, 54);
  const base = w.state.actors[id].hp;
  play(w, { type: "rest", actor: "a", rest: "long" }, ["4", [3, 3, 3, 3, 3]]);
  assert.equal(w.state.actors.a.hp, 35);
  assert.equal(w.state.actors.a.diceLeft, 6);
  assert.equal(value(w, stats.maxHp, "a").value, 35);
  assert.equal(w.state.actors[id].hp, base + 25);
  assert.equal(value(w, stats.maxHp, id).value, base + 25);
  play(w, { type: "rest", actor: "a", rest: "long" }, [false]);
  assert.equal(w.state.actors.a.hp, 60);
  assert.equal(w.state.actors[id].hp, base);
});

test("PHB 163, 186. На отдыхе мультикласса возвращаем только выбранные кости хитов", () => {
  const c = { ...character(), classes: [{ classId: "wizard", level: 2 }, { classId: "fighter", level: 3 }], hitDiceUsed: { 6: 2, 10: 2 } };
  const a = heroActor(book, "a", profile(), { character: c }), w = game(a);
  assert.equal(a.diceLeft, 1);
  play(w, { type: "rest", actor: "a", rest: "long" }, q => q.options.find(k => k.name === "2к6").id);
  assert.deepEqual(heroHitDice(w.state.actors.a), { 6: 0, 10: 2 });
  assert.equal(w.state.actors.a.diceLeft, 3);
});

test("PHB 194, 75. Личная атака получает только исход, единица и критическое попадание не спрашивают", () => {
  const bare = (ac = 15) => game(hero("a", 0), npc("b", 1, { external: true, ac, hp: 1 }));
  const miss = bare(2), hit = bare(25);
  const missed = play(miss, attack(), [8, "miss"]);
  const landed = play(hit, attack(), [8, "hit", 5]);
  assert.deepEqual(missed.path[1], landed.path[1]);
  assert.equal(landed.path[1].title, "Атака · 12");
  assert.ok(missed.notices.some(n => n.kind === "miss"));
  assert.equal(landed.notices.find(n => n.kind === "damage").amount, 7);
  assert.equal(hit.state.actors.b.hp, 1);
  assert.equal(hit.state.actors.b.dead, undefined);
  assert.equal(hit.state.actors.a.turn.action, 0);
  play(bare(), attack(), [1]);
  const crit = play(bare(), attack(), [20, [5, 2]]);
  assert.equal(crit.notices.find(n => n.kind === "damage").amount, 9);
  const normal = game(hero("a", 0), npc("b", 1));
  assert.ok(play(normal, { ...attack(), external: true }, [8]).notices.some(n => n.kind === "miss"));
});
test("PHB 275. Сл на листе своя, чужой спасбросок без кости, числа и КД", () => {
  for (const save of ["saved", "failed"]) {
    const w = game(hero("a", 0, { known: ["spell:sacred-flame"], casting: "wis" }), npc("b", 1, { external: true }));
    const { path, notices } = play(w, { type: "use", actor: "a", targets: ["b"], skill: "spell:sacred-flame" }, save === "saved" ? [save] : [save, 7]);
    assert.equal(path[0].who, "a");
    assert.match(path[0].title, /Ловкость .*Сл/);
    assert.equal(notices.find(n => n.kind === "save").total, undefined);
    assert.equal(notices.find(n => n.kind === "damage")?.amount, save === "saved" ? undefined : 7);
  }
});
test("VGM 113, PHB 72. В файле v1 без исходного героя укус не теряет владельца и число атак сохранено", () => {
  const old = profile();
  old.attacksPerAction = 2;
  old.abilities = [{ id: "trait:hungry-jaws#0" }];
  old.resources = [{ id: "hungry-jaws", max: 1, used: 0, reset: "short" }];
  const a = heroActor(book, "a", old);
  assert.ok(book.ownedBy(a).includes("skill:hungry-jaws"));
  const w = game(a, npc("b", 1));
  play(w, { ...attack(), weapon: "longsword" }, [20, [4, 4]]);
  assert.equal(w.state.actors.a.turn.attacks, 1);
  play(w, { ...attack(), weapon: "longsword" }, [1]);
  assert.equal(w.state.actors.a.turn.attacks, 0);
  play(w, { type: "use", skill: "skill:hungry-jaws", actor: "a", targets: ["b"] }, [1]);
  assert.equal(heroAfter(old, w.state.actors.a, w.state.active).resources[0].used, 1);
});

test("TCE 20–24. Одинаковые номера двух щитов у разных владельцев, дублирование при переносе недопустимо", () => {
  const input = profile(), art = character();
  art.classes = [{ classId: "artificer", subclassId: "battle-smith", level: 5 }];
  const id = "infusion-enhanced-defense";
  art.choices = { "artificer-infuse-item": [id] };
  art.profiles = { artificer: { infusions: [{ uid: "shield", id }] } };
  const owner = heroActor(book, "a", input, { character: art });
  const other = heroActor(book, "b", input, { character: { ...art, profiles: {} } });
  const w = game(other, owner);
  const base = value(w, stats.ac, "b").value;
  assert.equal(value(w, stats.ac, "a").value, base + 1);
  w.state.active.push({ kind: "effect", ref: "effect:" + id, item: "shield", bearer: "a", source: "a", key: "old",
    created: 0, slot: 0, origin: "skill:" + id, cast: "old", expiry: [], choices: {}, stacks: 1 });
  assert.equal(value(w, stats.ac, "a").value, base + 1);
  assert.equal(value(w, stats.ac, "b").value, base);
  input.inventory.find(i => i.uid === "shield").equipped = false;
  const removed = heroActor(book, "c", input, { character: art });
  assert.equal(value(game(removed), stats.ac, "c").value, base - 2);
});

test("TCE 11. Инструмент с номером экземпляра требует свободной руки, отдельный набор остаётся в описи", () => {
  const p = profile();
  p.inventory.push({ uid: "kit", baseId: "alchemists-supplies", magicId: null, equipped: true, attuned: false, qty: 1 });
  const kit = () => heroActor(book, "a", p).items.find(i => i.id === "kit");
  assert.equal(kit().ref, "tool:alchemists-supplies");
  assert.equal(kit().held, false);
  p.inventory[0].equipped = false;
  assert.equal(kit().held, true);
  p.inventory.at(-1).equipped = false;
  assert.equal(kit().held, false);
});

test("PHB 288. В v1 у Щита можно выбрать ячейку или собственное применение, общий остаток переживает запись", () => {
  const p = profile();
  p.inventory = [];
  p.slots = { max: [1], used: [0] };
  p.resources.push({ id: "ward", used: 0, max: 1, reset: "long" });
  const row = { id: "shield", classId: "wizard", level: 1 };
  p.spells = [row, { ...row, resourceId: "ward", fixedSlot: 1 }];
  const target = heroActor(book, "b", p, { position: { x: 1, y: 0 } });
  const w = game(hero("a", 0), target);
  play(w, attack(), q => {
    if (q.kind !== "reaction") return 15;
    assert.equal(q.options.length, 2);
    return q.options.find(k => k.costs.some(d => d.kind === "pool")).id;
  });
  const after = heroAfter(p, w.state.actors.b, w.state.active);
  assert.equal(after.resources.find(r => r.id === "ward").used, 1);
  assert.equal(after.slots.used[0], 0);
  assert.equal(w.state.actors.b.hp, p.hp.current);
  const fresh = game(hero("a", 0), heroActor(book, "b", after, { position: { x: 1, y: 0 } }));
  play(fresh, attack(), q => {
    if (q.kind !== "reaction") return 15;
    assert.equal(q.options.length, 1);
    assert.ok(q.options[0].costs.some(d => d.kind === "slot"));
    return true;
  });
  assert.equal(fresh.state.actors.b.slots[1], 0);
});

test("PHB 219. Благословение не меняет постоянную часть спасброска, к атаке добавляется ровно 1к4", () => {
  const w = game(hero("a",0), npc("b",1));
  play(w, { type:"manual", actor:"a", change:{ op:"apply", ref:"spell:bless", targets:["a"] } });
  const fixed = () => value(w, stats.save(abilities.dex), "a", undefined, {fixedOnly:true}).value;
  assert.equal(fixed(),2);
  const { path, notices } = play(w, attack(), [[10,4],4]);
  assert.deepEqual(path.map(q => q.plan.groups[0].dice.map(d => d.d)), [[20,4],[8]]);
  assert.equal(notices.find(n => n.kind === "hit").total,18);
  w.state.actors.a.unknown = true;
  assert.equal(fixed(),null);
});

// Кто бросает сам, берёт в руку сразу все кости: к20 концентрации и к4 «Благословения» одним вопросом.
test("PHB 203, 219. Кость Благословения входит в бросок концентрации, отдельно её не спрашивают", () => {
  const w = game(hero("a",0), npc("b",1));
  play(w, { type:"manual", actor:"b", change:{ op:"apply", ref:"spell:bless", targets:["b"] } });
  const { path, notices } = play(w, attack(), [15,4,[8,3]]), save = path.find(q => q.purpose === "save");
  assert.deepEqual(path.map(q => q.purpose), ["attack","damage","save"]);
  assert.deepEqual(save.plan.groups[0].dice.map(({ d, source }) => [d, source]), [[20,undefined],[4,"Благословение"]]);
  assert.equal(notices.find(n => n.kind === "save").total, 8 + 3 + save.plan.groups[0].flat);
});

test("PHB 144. Тяжёлый доспех без владения мешает мечу и не позволяет творить заклинания", () => {
  const c = { ...character(), classes:[{classId:"wizard",level:5}] };
  const input = profile();
  input.inventory.pop();
  const a = heroActor(book,"a",input,{character:c});
  a.known.push("spell:fire-bolt");
  const w = game(a,npc("b",1));
  const cast = { type:"use", actor:"a", skill:"spell:fire-bolt", targets:["b"] };
  blocked(w,cast);
  const {path} = play(w,{ ...attack(), weapon:"longsword" }, q => q.sides === 20 ? [9,15] : 4);
  assert.equal(path.find(q=>q.purpose==="attack").count,2);
});

test("PHB 276. Запас Сна расходуется по возрастанию хитов, без расхода на нежить", () => {
  const a = hero("a",0,{known:["spell:sleep"], slots:{1:1}, casting:"int"});
  const w = game(a,npc("b",6,{hp:8}),npc("c",6,{hp:4}),npc("d",7,{hp:6}),npc("e",7,{hp:1,type:"undead"}));
  play(w,{type:"use",actor:"a",skill:"spell:sleep",slot:1,point:{x:6,y:0}},[[2,2,2,2,2]]);
  assert.deepEqual(w.state.active.filter(e=>e.origin==="spell:sleep").map(e=>e.bearer).sort(),["c","d"]);
});

test("PHB 78–79. Монах меняет кость и характеристику одинаково в листе, прогнозе и броске", () => {
  const c = { ...character(), classes:[{classId:"monk",level:6}] };
  c.base.dex = 17;
  const input = { ...profile(), level:6, inventory:[] };
  const a = heroActor(book,"a",input,{character:c});
  const w = game(a,npc("b",1)), before = structuredClone(w.state);
  const run = new Run(w,{},true);
  const row = armRows(run,run.actor("a")).attacks.find(r=>r.unarmed);
  const stronger = heroActor(book,"a",input,{character:{ ...c, base:{ ...c.base, str:19 } }});
  const second = new Run(game(stronger),{},true);
  const heavy = armRows(second,second.actor("a")).attacks.find(r=>r.unarmed);
  assert.equal(heavy.ability,"str");
  assert.equal(heavy.toHit.value,8);
  assert.equal(row.ability,"dex");
  assert.equal(row.magical,true);
  assert.equal(row.toHit.value,7);
  assert.deepEqual(row.damage,{dice:[{n:1,d:6}],flat:4});
  const card = cards(w,"a").find(k=>!k.reason && k.command.weapon === row.uid);
  const cmd = { ...card.command, targets:["b"] };
  assert.equal(forecast(w,cmd).targets[0].bonus,7);
  assert.deepEqual(w.state,before);
  const {path} = play(w,cmd, q => q.kind === "roll" ? q.sides === 20 ? 8 : 5 : []);
  assert.equal(path.find(q=>q.purpose==="damage").sides,6);
  assert.equal(w.state.actors.b.hp,51);
});

test("PHB 49. Сильный критический удар добавляет одну кость оружия, не удваивая её", () => {
  const a = hero("a",0,{level:9,build:{classes:{barbarian:9}}});
  const w = game(a,npc("b",1));
  const { path } = play(w,attack(),q=>q.kind==="roll" ? q.sides === 20 ? 20 : [1,2,3] : []);
  assert.equal(path.find(q=>q.purpose==="damage").count,3);
  assert.equal(w.state.actors.b.hp,52);
});

test("PHB 24, 291. Истощение вдвое уменьшает скорость лесного эльфа после прибавок", () => {
  const w = game(hero("a",0,{speed:{walk:30}, known:["skill:fleet-of-foot"], exhaustion:2}));
  assert.equal(value(w,statSpeed("walk"),"a").value,17);
  w.state.actors.a.exhaustion = 5;
  assert.equal(value(w,statSpeed("walk"),"a").value,0);
});

test("Профиль v1. Числа жреца Жизни дают по одному источнику, повторные способности не удваиваются", () => {
  for (const abilities of [[], [{id:"disciple-of-life"}, {id:"blessed-healer"}]]) {
    const p = { ...profile(), deathSave:1, abilities, slots:{max:[4],used:[0]}, inventory:[],
      spells:[{id:"healing-word",level:1,classId:"cleric",mod:4,healing:[{level:1,plus:3,self:3}]}] };
    const u = heroActor(book,"a",p);
    const w = game(u, hero("b",2,{hp:4,maxHp:25}));
    assert.equal(value(w,stats.death,"a").value,1);
    const card = cards(w,"a").find(k=>k.art==="healing-word" && !k.reason);
    const out = play(w,{...card.command,targets:["b"]},[2]);
    assert.equal(out.path.length,1);
    assert.equal(out.path[0].plan.groups[0].flat,7);
    assert.equal(w.state.actors.a.hp,33);
    assert.equal(w.state.actors.b.hp,13);
    assert.equal(w.state.actors.a.slots[1],3);
  }
});

test("PHB 92, 96, SCAG 130. Общие приёмы и выдача отдельной традиции ровно с указанного уровня", () => {
  for (const [classId, subclassId, level, ability] of [
    ["rogue", "thief", 7, "skill:monk-evasion"],
    ["ranger", "hunter", 8, "skill:druid-lands-stride"],
    ["monk", "long-death", 3, "skill:long-death-touch-of-death"],
  ]) {
    for (const n of [level-1, level]) {
      const c = { ...character(), classes: [{ classId, level:n, subclassId }] };
      const a = heroActor(book, "a", { ...profile(), level:n }, { character:c });
      assert.equal(book.ownedBy(a).filter(id => id===ability).length, n===level ? 1 : 0, ability);
    }
  }
});

test("Ячейка II круга доступна отдельно, живёт до расхода или долгого отдыха", () => {
  const source = { ...profile(), slots:{max:[4,2],used:[0,1]}, resources:[{id:"sorcery-points", max:5, used:1, reset:"long"}] };
  const c = { ...character(), classes:[{classId:"sorcerer",level:5,subclassId:"draconic"}] };
  const caster = () => heroActor(book,"a",source,{character:c});
  for (const choice of ["created","ordinary","long"]) {
    const w = game(caster());
    const available = () => cards(w,"a").filter(k=>!k.reason);
    const create = available().find(k=>k.art==="flexible-casting-creating-spell-slots" && k.command.part===1);
    play(w,create.command);
    const spent=heroAfter(source,w.state.actors.a,[]);
    assert.deepEqual(spent.slots,{max:[4,3],used:[0,1]});
    assert.equal(spent.resources[0].used,4);
    assert.deepEqual(w.state.actors.a.createdSlots,{2:1});
    play(w,{type:"rest",actor:"a",rest:"short"});
    assert.deepEqual(w.state.actors.a.createdSlots,{2:1});
    if(choice==="long") {
      play(w,{type:"rest",actor:"a",rest:"long"});
      assert.equal(w.state.actors.a.createdSlots,undefined);
      assert.deepEqual(heroAfter(source,w.state.actors.a,[]).slots,{max:[4,2],used:[0,0]});
    } else {
      w.state.actors.a.turn.bonus=1;
      const use = available().find(k=>k.art==="flexible-casting-converting-spell-slot" && k.level===2);
      const answer=play(w,use.command,q=>q.options.find(o=>o.name.includes("Созданная")===(choice==="created")).id);
      assert.equal(answer.path.length,1);
      assert.equal(w.state.actors.a.createdSlots?.[2] ?? 0,choice==="created"?0:1);
      const paid=heroAfter(source,w.state.actors.a,[]);
      assert.equal(paid.resources[0].used,2);
      assert.deepEqual(paid.slots,choice==="created"?{max:[4,2],used:[0,1]}:{max:[4,3],used:[0,2]});
    }
  }
});

test("PHB 101. Вручную нельзя уйти ниже нуля или вернуть израсходованную созданную ячейку", () => {
  const a=hero("a",0,{slots:{2:1},createdSlots:{2:1}}), w=game(a);
  const set=left=>({type:"manual",actor:"a",change:{op:"slot",level:2,left}});
  blocked(w, set(-1));
  play(w,set(0));
  assert.equal(w.state.actors.a.createdSlots,undefined);
  assert.equal(w.state.actors.a.slotMax[2],0);
  blocked(w,set(1));
  const limits=[4,3,3,3,3,1,1,1,1];
  blocked(w,{type:"manual",actor:"a",change:{op:"slots",limits}});
  const m=game(npc("b",1));
  play(m,{type:"manual",actor:"b",change:{op:"slots",limits}});
  assert.equal(m.state.actors.b.slots[9],1);
});

test("При смене сборки в ход число оставшихся ударов не получает третьей атаки", () => {
  const a=hero("a",0,{traits:{attacksPerAction:3}});
  a.turn.attacks=1;
  const w=game(a);
  for (const n of [1,2,3,4]) {
    const next={...a,traits:{attacksPerAction:n}};
    carryAttacks(w,next);
    assert.equal(next.turn.attacks,n>2?1:0);
    assert.equal(a.turn.attacks,1);
  }
});

test("Профиль v1 без класса. На неполном запасе доступны обычная ячейка и договор, сверх максимума не возвращается", () => {
  const ability="flexible-casting-converting-spell-slot";
  for(const [level, pact] of [[1,false],[2,true]]) {
    const p={...profile(), slots:{max:[4,0],used:[0,0]}, pact:{level:2,max:1,used:0},
      abilities:[{id:ability+"#0", key:ability}], resources:[{id:"sorcery-points",max:5,used:1,reset:"long"}]};
    const w=game(heroActor(book,"a",p));
    const choices=()=>cards(w,"a").filter(k=>!k.reason && k.art===ability);
    assert.deepEqual(choices().map(k=>k.level),[1,2]);
    play(w,choices().find(k=>k.level===level).command);
    const after=heroAfter(p,w.state.actors.a,[]);
    assert.equal(after.pact.used,Number(pact));
    assert.deepEqual(after.slots.used,[Number(!pact),0]);
    assert.equal(after.resources[0].used,0);
    w.state.actors.a.turn.bonus=1;
    assert.equal(choices().length,0);
  }
});

test("В старой копии Сл из спасброска, а кнопка с отдельным именем запаса тратит именно его", () => {
  const p={...profile(), spells:[{id:"sacred-flame",level:0,classId:"cleric",save:{ability:"dex",dc:13}}],
    abilities:[{id:"surge#1",key:"action-surge-1-use",cost:{res:"reserve",n:1}}],
    resources:[{id:"reserve",max:1,used:0,reset:"short"}]};
  const a=heroActor(book,"a",p);
  assert.equal(a.magic["spell:sacred-flame"][0].dc,13);
  const w=game(a);
  play(w,cards(w,"a").find(c=>c.art==="action-surge-1-use").command);
  assert.equal(heroAfter(p,w.state.actors.a,[]).resources[0].used,1);
});

test("PHB 256. Доспехи мага в v1 сохраняют щит, но не меняют основу доспеха", () => {
  for (const [ac,bare,expected] of [[14,2,17],[12,0,15],[13,undefined,13]]) {
    const w=game(heroActor(book,"a",{ ...profile(), ac, bare, mods:{dex:2}, inventory:undefined }));
    play(w,{type:"manual",actor:"a",change:{op:"apply",ref:"spell:mage-armor",targets:["a"]}});
    assert.equal(value(w,stats.ac,"a").value,expected);
  }
});

test("PHB 123. Языки расы, выбранные, понимает, но не говорит, отсутствие речи и неизвестный выбор",async()=>{
  const { understandsSpeech } = await import("../dist/engine/speech.js");
  const a = heroActor(book,"a",profile(),{character:{...character(),languages:["primordial"]}});
  assert.equal(understandsSpeech({species:"creature:goblin",languages:["Общий","Гоблинский"]},a),true);
  assert.equal(understandsSpeech({languages:["понимает Акван","но не говорит"]},a),true);
  assert.equal(understandsSpeech(a,{languages:["понимает Акван","но не говорит"]}),false);
  assert.equal(understandsSpeech({languages:["Драконий"]},a),false);
  assert.equal(understandsSpeech({species:"creature:wolf"},{}),false);
  assert.equal(understandsSpeech({languages:["один любой язык"]},a),undefined);
  assert.equal(understandsSpeech({},a),undefined);
});

test("PHB 119. Два одинаковых Знамения различаются местом, расход остаётся в листе",async()=>{
  const { heroPredictions } = await import("../dist/engine/heroPredictions.js");
  const p = {...profile(), resources:[{id:"divination-portent",max:2,used:0,reset:"long",
    portents:[{face:2,spent:false},{face:2,spent:false}]}]};
  const w = game(hero("b",1),heroActor(book,"a",p));
  heroPredictions(w.state,"a",p.resources);
  const [first,second] = w.state.active;
  assert.notEqual(first.key,second.key);
  const answers = play(w,attack("b","a"),[false,true]);
  assert.deepEqual(answers.path.map(q=>q.title),["Знамение: первое число","Знамение: второе число"]);
  assert.ok(answers.path.every(q=>q.kind==="reaction" && q.options[0].name.endsWith("· 2")));
  assert.equal(w.state.actors.a.hp,30);
  const after = heroAfter(p,w.state.actors.a,w.state.active);
  assert.deepEqual(after.resources[0].portents,[{face:2,spent:false},{face:2,spent:true}]);
  assert.equal(after.resources[0].foretold,true);
  assert.equal(after.resources[0].used,1);
});

test("TCE 18–19. Магический доспех и модель приходят из листа, снятый доспех их не даёт", () => {
  const smith = (model, more = {}) => {
    const p = profile(); p.inventory = [{ uid: "mail", baseId: "chain-mail", magicId: null, qty: 1, equipped: true, attuned: false, ...more }];
    const a = heroActor(book, "a", p, { character: { ...character(), classes: [{ classId: "artificer", level: 5, subclassId: "armorer" }], choices: {},
      base: { str: 10, dex: 14, con: 13, int: 16, wis: 9, cha: 9 }, profiles: { artificer: { armor: "mail", model } } } });
    return game(a, npc("b", 1));
  };
  const arms = w => cards(w, "a").map(c => c.command.weapon).filter(id => id?.startsWith("armorer")), pace = w => value(w, statSpeed("walk"), "a").value;
  const [guardian, scout, bare, off] = [smith("guardian"), smith("infiltrator"), smith(undefined), smith("guardian", { equipped: false })];
  assert.deepEqual([guardian, scout, bare, off].map(arms), [["armorer-thunder-gauntlets"], ["armorer-lightning-launcher"], [], []]);
  // Кольчуга просит Силу 13, у мастера 10. Магический доспех требования не имеет, без него скорость меньше на 10.
  assert.deepEqual([guardian, scout, bare].map(pace), [30, 35, 20]);
  assert.ok(cards(guardian, "a").some(c => c.part === "Защитное поле" && !c.reason));
  play(guardian, { ...attack(), weapon: "armorer-thunder-gauntlets" }, [15, 4]);
  assert.ok(guardian.state.active.some(a => a.ref === "effect:armorer-thunder" && a.bearer === "b"));
});

test("PHB 144, 189, 291. У инициативы названы все причины, скрытое мастером не названо", () => {
  const { a, w } = (() => {
    const p = profile(); p.inventory = [{ uid: "mail", baseId: "chain-mail", magicId: null, qty: 1, equipped: true, attuned: false }];
    const a = heroActor(book, "a", p, { character: { ...character(), exhaustion: 1, classes: [{ classId: "wizard", level: 5, subclassId: "evocation" }], choices: {} } });
    return { a, w: game(a, npc("b", 1)) };
  })(), plan = () => initiativePlan(new Run(w, {}, true), "a");
  assert.deepEqual([plan().mode, plan().why.sort()], ["disadvantage", ["Помеха: Истощение", "Помеха: Кольчуга"]]);
  a.exhaustion = w.state.actors.a.exhaustion = 0; w.state.actors.a.items[0].worn = false;
  assert.equal(plan().why, undefined);
  play(w, { type: "manual", actor: "a", change: { op: "apply", ref: "effect:poisoned", targets: ["a"], hidden: true } });
  assert.deepEqual([plan().mode, plan().why], ["disadvantage", undefined]);
});

// PHB RU, с. 173–174. Владение на выбор относится только к выбранному: пока выбора нет, оно не подходит ни к одной проверке и ни к одному спасброску.
test("Владение на выбор без ответа не даёт ничего, с ответом даёт ровно одно", () => {
  const gives = skill => skill.parts?.flatMap(p => p.mods ?? []).filter(m => (m.m === "proficient" || m.m === "expert") && m.what.of?.kind === "choice") ?? [];
  const list = book.entries.filter(e => e.kind === "skill" && !("variants" in e) && gives(e).length);
  assert.ok(list.length >= 2);
  for (const skill of list) for (const { what } of gives(skill)) {
    const all = [...what.of.from.map(o => stats[what.id](o)), ...["str", "dex", "con", "int", "wis", "cha"].flatMap(a => [stats.save(abilities[a]), stats.check(abilities[a])]), stats.check(skills.stealth)];
    const raised = choices => {
      const [with_, without] = [[ref(skill)], []].map(known => { const w = game(hero("a", 0, { level: 5, known, build: { choices } }), npc("b", 1)); return all.map(s => value(new Run(w), s, "a").value); });
      return all.filter((_, i) => with_[i] !== without[i]).map(s => s.of.id);
    };
    assert.deepEqual(raised({}), [], skill.name);
    const [first] = what.of.from;
    assert.deepEqual([...new Set(raised({ [ref(what.of)]: [ref(first)] }))], [first.id], skill.name);
  }
});
