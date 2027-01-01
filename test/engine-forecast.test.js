import { beastMasterExceptionalTraining, beastMasterRangersCompanion } from "../dist/skills/heroes/ranger.js";
import test from "node:test";
import assert from "node:assert/strict";
import { ref } from "../dist/engine/book.js";
import { resolve } from "../dist/engine/battle.js";
import { controllerOf } from "../dist/engine/bodies.js";
import { monster } from "../dist/engine/library.js";
import { cards, forecast } from "../dist/engine/forecast.js";
import { normalizeRoll, Run, validAnswer } from "../dist/engine/runtime.js";
import { openWorld, redact } from "../dist/engine/public.js";
import { collegeOfEloquenceUniversalSpeech } from "../dist/skills/heroes/bard.js";
import { guidingBolt, silentImage, zephyrStrike } from "../dist/skills/spells/level1.js";
import { maneuverMenacingAttack, maneuverCommandingPresence, superiorityDice } from "../dist/skills/heroes/fighter.js";
import { grapple, help, offhandStrike } from "../dist/skills/heroes/common.js";
import { abilities, conditions, props, skills, stats } from "../dist/skills/kit/index.js";
import { edges, roll } from "../dist/engine/checks.js";
import { seed } from "../dist/engine/frame.js";
import { itemRules } from "../dist/skills/items.js";
import { active, attack, blade, blocked, book, cast, game, hero, hp, npc, play } from "./engine-trial.js";

test("Прицел называет укрытие цели, а её КД не называет (PHB 196)", () => {
  const behind = cover => { const w = game(hero("a", 0), npc("b", 1, { hp: 174 })); w.map = { ...w.map, cover: () => cover }; return forecast(openWorld(w, ["a"], ["b"]), attack()).targets; };
  assert.deepEqual([0, 2, 5].map(behind), [undefined, 2, 5].map(cover => [{ id: "b", chance: null, bonus: null, dc: null, ...(cover && { cover }) }]));
});
test("Картинка и результат удара. Полный расчёт, скрытая защита и запрет раскрывать чужой бросок", () => {
  const w = game(hero("a", 0), npc("b", 1, { hp: 174 }), npc("spy", 2, { name: "Тайный", hp: 517 }));
  const input = structuredClone(w.state);
  const cmd = attack();
  const preview = forecast(w, cmd);
  assert.deepEqual(preview.targets, [{ id: "b", chance: 0.5, bonus: 4, dc: 15 }]);
  assert.equal(preview.costs[0].kind, "attack");
  const open = openWorld(w, ["a"], ["b"]);
  assert.deepEqual(forecast(open, cmd).targets, [{ id: "b", chance: null, bonus: null, dc: null }]);
  assert.equal(cards(open, "b").length, 0);
  assert.ok(!JSON.stringify(cards(open, "a")).includes("spy"));
  assert.deepEqual(w.state, input);
  assert.equal(forecast(w, { ...cmd, targets: ["spy"] }).legal, false);
  const { notices } = play(w, cmd, [11, 3]);
  assert.equal(notices.find(n => n.kind === "hit").total, 15);
  assert.equal(hp(w), 169);
  const line = [...notices, { kind: "roll", actor: "b", total: 77, faces: [13], name: "Тайный" },
    { kind: "tell", actor: "a", name: "Тайный", gm: true }, { kind: "fall", actor: "spy" }];
  const visible = redact(line, [], ["a", "b"]);
  assert.ok(visible.some(n => n.kind === "hit"));
  assert.ok(visible.every(n => !n.name && !n.faces && !n.total && !n.amount && n.actor !== "spy"));
  assert.ok(!redact(line, ["a"], ["b"]).some(n => n.name === "Тайный"));
});

test("Один план для стола, суммы своих кубиков и итога игрока. Крит не подменить, грани не выдуманы", () => {
  for (const [attackAnswer, damage] of [
    [{ by: "table", faces: [20] }, { by: "table", faces: [3, 5] }],
    [{ by: "hand", sums: [20] }, { by: "hand", sums: [8] }],
    [{ by: "self", totals: [24] }, { by: "self", totals: [10] }],
  ]) {
    const w = game(hero("a", 0), npc("b", 1));
    const { path, notices } = play(w, attack(), [attackAnswer, damage]);
    assert.equal(hp(w), 50);
    assert.equal(path[0].plan.kind, "attack");
    assert.equal(path[0].plan.groups[0].flat, 4);
    assert.equal(path[1].count, 2);
    assert.equal(path[1].plan.groups[0].flat, 2);
    assert.equal(path[1].plan.crit,true);
    assert.equal(notices.filter(n => n.kind === "roll").at(-1).total,10);
    assert.deepEqual(normalizeRoll(path[1], { by: "hand", sums: [17] }), { bad: { min: 2, max: 16 } });
    assert.equal(validAnswer(path[0], { by: "self", totals: [12], natural: 20 }), false);
    assert.equal(notices.filter(n => n.kind === "roll").at(-1).faces?.length, damage.by === "table" ? 2 : undefined);
  }
});

test("Вне боя снимают ячейку договора и ведут концентрацию, подменить обычную ячейку нельзя", () => {
  const w = game(hero("a", 0, { slots: { 2: 1 }, pact: { level: 2, left: 1, max: 1 }, known: [ref(silentImage)] }));
  const c = cards(w, "a", true).filter(c => c.command.skill === ref(silentImage));
  assert.equal(c.length, 2);
  assert.equal(cards(w, "a").some(c => c.command.skill === ref(silentImage)), false);
  const cmd = c.find(c => c.command.pact).command;
  blocked(w, { ...cmd, outside: false });
  play(w, cmd);
  assert.ok(w.state.actors.a.focus);
  assert.equal(w.state.actors.a.slots[2], 1);
  assert.equal(w.state.actors.a.pact.left, 0);
  assert.equal(w.state.actors.a.turn.action, 1);
  blocked(w, cmd);
  play(w, { type: "dropFocus", actor: "a" });
  assert.equal(w.state.active.length, 0);
  play(w, { type: "rest", actor: "a", rest: "short" });
  assert.equal(w.state.actors.a.pact.left, 1);
});

test("PHB 195. Замена первой атаки и бонусный удар другим лёгким оружием", () => {
  const left = blade({ id: "left", props: [props.light.id] }), right = blade({ id: "right", props: [props.light.id] });
  const w = game(hero("a", 0, { items: [left, right].map(weapon => ({ id: weapon.id, count: 1, kind: "weapon",
    name: weapon.name, held: true, weapon })) }), npc("b", 1));
  const strikes = () => cards(w, "a").filter(c => c.command.skill === ref(offhandStrike));
  assert.ok(cards(w, "a").find(c => c.command.skill === ref(grapple) && !c.reason));
  assert.equal(strikes().length, 0);
  const second = cast("a", offhandStrike, { weapon: "right", targets: ["b"] });
  blocked(w, second);
  play(w, { ...attack(), weapon: "left" }, [12, 3]);
  assert.deepEqual(strikes().map(s => s.command.weapon), ["right"]);
  blocked(w, { ...second, weapon: "left" });
  play(w, second, [12, 3]);
  assert.equal(hp(w), 52);
  assert.equal(w.state.actors.a.turn.bonus, 0);
});

test("PHB 73, TCE 42. Кость урона при попадании и та же цена вне боя", () => {
  const w = game(hero("a", 0, { build: { classes: { fighter: 3 }, subclasses: ["battle-master"] },
    known: [ref(maneuverMenacingAttack), ref(maneuverCommandingPresence)] }), npc("b", 1));
  const c = cards(w, "a", true).find(c => c.command.skill === ref(maneuverCommandingPresence));
  assert.ok(c.costs.some(p => p.ref === ref(superiorityDice) && p.count === 1));
  assert.deepEqual(forecast(w, c.command).costs, c.costs);
  play(w, c.command, q => q.options[0].id);
  const path = play(w, attack(), q => q.kind === "reaction" ? q.options[0].id : q.purpose === "save" ? 1 : q.sides === 20 ? 14 : 3);
  assert.equal(hp(w), 52);
  assert.equal(path.notices.filter(n => n.kind === "damage").length, 1);
  assert.ok(active(w, conditions.frightened, "b"));
  assert.equal(w.state.actors.a.stock[ref(superiorityDice)].used, 2);
});

test("DMG 155. Палочка без магии у носителя вызывает заклинание в точности на потраченные заряды", () => {
  const rule = itemRules["wand-of-magic-missiles"], skill = ref(rule.skill);
  const w = game(hero("a", 0, { items: [{ id: "wand", kind: "wand", name: rule.name, count: 1, held: true, skill }] }), npc("b", 1));
  const cmd = cards(w, "a").find(c => c.command.item === "wand").command;
  const result = play(w, cmd, q => q.kind === "target" ? Array(q.max).fill("b") : q.kind === "roll" ? 2 : q.options[1].id);
  assert.ok(result.path.some(q => q.kind === "target" && q.max === 4));
  assert.equal(hp(w), 48);
  assert.equal(Object.values(w.state.actors.a.stock)[0].used, 2);
  assert.equal(w.state.actors.a.turn.action, 0);
});

test("Два боя после накладывания заклинания, смена очереди и остановка сохраняют длительную концентрацию", () => {
  const w = game(hero("a", 0, { known: [ref(silentImage)], slots: { 1: 1 } }), npc("b", 1));
  play(w, cards(w, "a", true).find(c => c.command.skill === ref(silentImage)).command);
  const focus = w.state.actors.a.focus;
  play(w, { type: "start", actor: "a" });
  play(w, attack(), [2]);
  play(w, { type: "start", actor: "b", existing: true });
  assert.equal(w.state.clock.current, "b");
  assert.equal(w.state.actors.a.turn.action, 0);
  play(w, { type: "stop", actor: "b" });
  assert.equal(w.state.actors.a.turn.action, 1);
  play(w, { type: "start", actor: "b" });
  assert.equal(w.state.actors.a.focus, focus);
  assert.equal(w.state.actors.a.slots[1], 0);
});

test("Выбор цены на карточке окончательный, даже когда возможна ячейка вместо запаса", () => {
  const skill = ref(collegeOfEloquenceUniversalSpeech);
  const w = game(hero("a", 0, { slots: { 1: 2 }, known: [skill] }));
  const options = cards(w, "a", true).filter(c => c.command.skill === skill);
  assert.deepEqual(options.map(c => c.command.slot).sort(), [0, 1]);
  play(w, options.find(c => !c.command.slot).command, []);
  assert.equal(w.state.actors.a.slots[1], 2);
  assert.deepEqual(cards(w, "a", true).filter(c => c.command.skill === skill).map(c => c.command.slot), [1]);
  play(w, options.find(c => c.command.slot).command, []);
  assert.equal(w.state.actors.a.slots[1], 1);
});

test("Усиление владельца при объявлении удара влияет на тот же удар, включая дополнительную кость", () => {
  const w = game(hero("a", 0, { slots: { 1: 1 }, known: [ref(zephyrStrike)] }), npc("b", 1));
  play(w, cast("a", zephyrStrike));
  const { path } = play(w, attack(), q => q.kind === "reaction" ? true :
    q.sides === 20 ? [2, 17] : q.count === 1 ? 4 : Array(q.count).fill(4));
  assert.equal(path[0].kind, "reaction");
  assert.equal(hp(w), 50);
  assert.ok(w.state.active.some(x => x.bearer === "a" && x.ref.endsWith("-speed")));
  assert.equal(w.state.active.some(x => x.bearer === "b"), false);
});

test("PHB 195. Отрицательная Сила уменьшает урон обеих рук", () => {
  const weapons = ["left","right"].map(id=>blade({id,props:[props.light.id]}));
  const a = hero("a",0,{ items: weapons.map(weapon=>({id:weapon.id,count:1,kind:"weapon",name:weapon.name,held:true,weapon})) });
  a.scores.str = 8;
  const w = game(a, npc("b",1));
  play(w,{...attack(),weapon:"left"},[19,3]);
  assert.equal(hp(w),58);
  play(w,cast("a",offhandStrike,{weapon:"right",targets:["b"]}),[19,3]);
  assert.equal(hp(w),56);
});

// PHB RU, с. 72, 195. Стиль действует на удар второй рукой, в какой бы руке лист ни держал оружие.
test("Сражение двумя оружиями прибавляет Силу второму удару и не удваивает её обычному", () => {
  for (const tags of [undefined, ["offhand"]]) for (const known of [[], ["skill:fighter-fighting-style-two-weapon-fighting"]]) {
    const weapons = ["left","right"].map(id=>blade({id,props:[props.light.id]}));
    const w = game(hero("a",0,{ known, items: weapons.map(weapon=>({id:weapon.id,count:1,kind:"weapon",name:weapon.name,held:true,weapon,...tags && {tags}})) }), npc("b",1));
    play(w,{...attack(),weapon:"right"},[19,3]);
    assert.equal(hp(w),55);
    play(w,cast("a",offhandStrike,{weapon:"left",targets:["b"]}),[19,3]);
    assert.equal(hp(w),known.length ? 50 : 52);
  }
});

// PHB RU, с. 144, 167. Помеха Скрытности есть и у владеющего доспехом, черта её снимает.
test("Громкий доспех даёт помеху Скрытности, а не прочим проверкам Ловкости", () => {
  const mail = (cat, extra = {}) => ({ id:"mail", kind:"armor", name:"Кольчуга", count:1, worn:true, armor:{ cat, base:16, dex:false, max:null, str:0, stealth:true }, ...extra });
  const plan = (what, item, known = []) => {
    const w = game(hero("a",0,{ known, items:[item] }), npc("b",1));
    const run = new Run(w), f = seed(run,"a"), c = roll("ability",stats.check(what),"a",10,{ability:abilities.dex});
    edges(f,{key:"",at:"ability",actor:"a",victim:"a",check:c},c);
    return [c.adv,c.dis,c.why ?? []];
  };
  assert.deepEqual(plan(skills.stealth,mail("heavy")),[false,true,["Помеха: Кольчуга"]]);
  assert.deepEqual(plan(skills.acrobatics,mail("heavy")),[false,false,[]]);
  assert.deepEqual(plan(skills.stealth,mail("heavy",{worn:false})),[false,false,[]]);
  assert.deepEqual(plan(skills.stealth,mail("medium"),["skill:medium-armor-master"]),[false,false,[]]);
});

test("Спрятавшийся видит преимущество уже в прицеле, и чужой экран называет ту же причину", () => {
  // PHB 2014 RU, с. 195: атакующий, которого не видят, бросает с преимуществом.
  const w = game(hero("a", 0, { hiddenFrom: ["b"] }), npc("b", 1));
  for (const world of [w, openWorld(w, ["a"], ["b"])]) {
    const [line] = forecast(world, attack()).targets;
    assert.equal(line.adv, true);
    assert.deepEqual(line.why, ["Преимущество: Вас не видно"]);
  }
});

test("Помеха издалека и преимущество от наложения на цель гасят друг друга уже в прицеле (PHB 173)", () => {
  // PHB 2014 RU, с. 147, 192: лук дальше обычной дистанции бьёт с помехой. «Помощь» и «Направленный снаряд» дают следующему удару преимущество.
  const bow = blade({ mode: "ranged", tags: ["rangedWeapon"], range: 5, long: 100, ability: "dex" });
  const table = () => game(hero("a", 0, { side: "party" }, bow), hero("c", 5, { side: "party", scores: { wis: 16 }, casting: "wis", known: [guidingBolt.id, help.id].map(id => (id === help.id ? "skill:" : "spell:") + id),
    slots: { 1: 1 }, slotMax: { 1: 1 } }), npc("b", 4, { side: "foe", hp: 200, maxHp: 200 }));
  const why = w => forecast(w, attack()).targets[0].why;
  const line = w => { const [{ adv, dis }] = forecast(w, attack()).targets; return [adv, dis]; };
  const thrown = w => play(w, attack(), (q, path) => path.length ? [1] : q.count === 1 ? [11] : [11, 11]).path[0].count;
  const plain = table();
  plain.state.clock.current = "a";
  assert.deepEqual([line(plain), thrown(plain)], [[undefined, true], 2]);
  for (const aid of [cast("c", guidingBolt, { targets: ["b"] }), { type: "use", actor: "c", skill: ref(help), part: 2, targets: ["b"] }]) {
    const w = table();
    w.state.clock.current = "c";
    play(w, aid, aid.skill === ref(help) ? [] : [[15, 15], [1, 1, 1, 1]]);
    w.state.clock.current = "a";
    for (const seen of [w, openWorld(w, ["a", "c"], ["b"])]) {
      assert.deepEqual(line(seen), [undefined, undefined]);
      assert.deepEqual(why(seen).toSorted(), ["Помеха: Дальняя дистанция", "Преимущество: " + (aid.skill === ref(help) ? help : guidingBolt).name]);
    }
    assert.equal(thrown(w), 1);
  }
});

test("Погашенное действие называет, чего не хватает", () => {
  // PHB 2014 RU, с. 177: от того, кто видит вас ясно, не спрятаться.
  const w = game(hero("a", 0, { side: "party" }), npc("b", 1, { side: "foe" }));
  w.map.hides = () => false;
  assert.equal(cards(w, "a").find(c => c.art === "hide").reason, "Нужно укрытие");
});

test("Нечем занять действие и чужой уровень: причина словами или никакой кнопки", () => {
  const w = game(hero("a", 0, { side: "party" }), npc("b", 1, { side: "foe" }));
  assert.equal(cards(w, "a").find(c => c.art === "use-object").reason, "Нечего применить");
});

// PHB RU, с. 93. Зверя заводят 8 часов, поэтому в бой следопыт может выйти без него: приказы говорят, что приказывать некому.
test("Приказ зверю без зверя говорит, что его нет на поле, а не что он не может действовать", () => {
  const w = game(hero("a", 0, { build: { classes: { ranger: 9 } }, known: [ref(beastMasterRangersCompanion), ref(beastMasterExceptionalTraining)] }), npc("b", 1));
  const orders = cards(w, "a").filter(c => c.name === beastMasterRangersCompanion.name || c.name === beastMasterExceptionalTraining.name);
  assert.deepEqual(orders.map(c => c.reason), Array(4).fill("Нет на поле"));
});

// PHB 2014, с. 215: цель умерла не больше минуты назад, алмаз за 300 зм тратится. Без него заклинание не сотворить (с. 203).
test("Возрождение: прогноз и исполнение говорят одно и то же — про живого, лежащего, мёртвого и алмаз", () => {
  const diamond = { id: "gem", name: "Алмаз", count: 1, kind: "item", gold: 300, materials: ["spell:revivify"] };
  const body = { living: {}, dying: { hp: 0, maxHp: 20 }, dead: { hp: 0, maxHp: 20, dead: true, diedAt: 0 } };
  for (const [state, more] of Object.entries(body)) for (const items of [[], [diamond]]) {
    const w = game(hero("a", 0, { side: "party", inventoryKnown: true, items, known: ["spell:revivify"], slots: { 3: 1 }, slotMax: { 3: 1 }, casting: "wis" }), hero("c", 1, { side: "party", ...more }), npc("b", 3));
    const legal = state === "dead" && items.length > 0, say = state + ", алмазов " + items.length;
    for (const seen of [w, openWorld(w, ["a"], ["b", "c"])]) {
      const card = cards(seen, "a").find(c => c.art === "revivify");
      assert.equal(card.reason, items.length ? undefined : "Нет компонента за 300 зм", say);
      if (items.length) assert.deepEqual(card.aim.targets, state === "dead" ? ["c"] : [], say);
      const aimed = { ...card.command, targets: ["c"] };
      assert.equal(forecast(seen, aimed).legal, legal, say);
    }
    const now = { type: "use", actor: "a", skill: "spell:revivify", part: 0, slot: 3, targets: ["c"] };
    if (legal) { play(w, now, [["yes"]]); assert.deepEqual([hp(w, "c"), w.state.actors.a.items, w.state.actors.a.slots[3]], [1, [], 0]); }
    else assert.equal(blocked(w, now), items.length ? "Недоступная цель" : "Нет компонента за 300 зм", say);
  }
});

// PHB 2014, с. 93 места появления зверя не называет. Стоя в тесном кругу, следопыт всё равно должен суметь ответить «куда».
test("Завести зверя в тесноте: место предлагают дальше, на занятое стол отвечает отказом, а вопрос остаётся", () => {
  const crowd = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(y => [x, y])).filter(([x, y]) => x || y);
  const ask = around => {
    const w = game(hero("a", 5, { side: "party", position: { x: 5, y: 5 }, build: { classes: { ranger: 9 } }, known: [ref(beastMasterRangersCompanion)], level: 9 }),
      ...around.map(([x, y], i) => npc("n" + i, 0, { side: "party", position: { x: 5 + x, y: 5 + y } })));
    w.state.clock = { ...w.state.clock, current: "", order: [] };
    const cmd = { type: "use", actor: "a", skill: ref(beastMasterRangersCompanion), part: 0, outside: true }, answers = {};
    for (let n = 0; n < 9; n++) {
      const got = resolve(w, cmd, answers);
      assert.equal(got.kind, "ask", got.reason);
      const [q] = got.questions;
      if (q.kind === "point") return { range: q.range, at: p => resolve(w, cmd, { ...answers, [q.key]: p }) };
      answers[q.key] = [(q.options.find(o => o.name === "Волк") ?? q.options[0]).id];
    }
  };
  const free = ask([]), tight = ask(crowd);
  assert.deepEqual([free.range, tight.range], [5, 10]);
  assert.equal(tight.at({ x: 5, y: 6 }).code, "blocked");
  assert.equal(tight.at({ x: 5, y: 7 }).kind, "done");
});

// PHB 2014, с. 224: называют тех, кого духи не тронут.
test("«Духовные стражи» спрашивают, кого не задеть, а не кого бить", () => {
  const w = game(hero("a", 0, { side: "party", known: ["spell:spirit-guardians"], slots: { 3: 1 }, slotMax: { 3: 1 }, casting: "wis" }), hero("c", 1, { side: "party" }), npc("b", 3));
  const { path } = play(w, { type: "use", actor: "a", skill: "spell:spirit-guardians", part: 0, slot: 3 }, (q) => q.kind === "target" ? ["c"] : [q.options[0].id]);
  assert.equal(path.find(q => q.kind === "target").title, "Кого не задеть");
});

// PHB 2014, с. 93. Зверь ходит на инициативе следопыта. Сам по себе он действует, когда следопыт недееспособен или его нет, и это видно без вопроса.
test("Бой со зверем следопыта начинается без вопросов мастеру. Следопыт упал: зверя ведёт мастер", () => {
  const w = game(hero("a", 5, { side: "party", position: { x: 5, y: 5 }, build: { classes: { ranger: 9 } }, known: [ref(beastMasterRangersCompanion)], level: 9 }), npc("b", 9, { side: "foe" }));
  w.state.clock = { ...w.state.clock, current: "", order: [] };
  play(w, { type: "use", actor: "a", skill: ref(beastMasterRangersCompanion), part: 0, outside: true }, q => q.kind === "point" ? { x: 5, y: 6 } : [(q.options.find(o => o.name === "Волк") ?? q.options[0]).id]);
  const pet = w.state.active.find(a => a.kind === "being").bearer, driver = () => controllerOf(w, pet);
  w.state.clock.order = ["a", "b", pet];
  play(w, { type: "start", actor: "a" });
  assert.deepEqual(w.state.clock.order, ["a", pet, "b"]);
  assert.equal(driver(), "a");
  play(w, { type: "manual", actor: "a", change: { op: "apply", ref: ref(conditions.unconscious) } });
  assert.equal(driver(), undefined);
});

// TCE RU, с. 36: бонусным действием приказывают духу. Приказ без названной цели достаётся своему призванному.
test("Приказ духу дикого огня: прогноз разрешает, и стол его принимает", () => {
  const w = game(hero("a", 0, { side: "party", known: ["skill:wildfire-summon-wildfire-spirit"], level: 9, build: { classes: { druid: 9 } }, stock: { "pool:wild-shapes": { used: 0, max: 2 } }, casting: "wis" }), npc("b", 9, { side: "foe" }));
  w.state.clock.order = ["a", "b"];
  const card = part => cards(w, "a").find(c => c.part === part).command;
  play(w, { ...card("Призвать духа"), point: { x: 3, y: 1 } });
  const pet = w.state.active.find(a => a.kind === "being").bearer;
  assert.equal(forecast(w, card("Приказ")).legal, true);
  play(w, card("Приказ"));
  play(w, { type: "next", actor: "a" });
  assert.deepEqual([w.state.clock.current, w.state.actors[pet].turn.action], [pet, 1]);
  assert.ok(cards(w, pet).some(c => c.part === "Огненное семя" && !c.reason));
});

// MM 2014, с. 243: рубящее желе не ранит, а делит на двое: хиты пополам, размер на один меньше.
test("Охристое желе делится и в тесном ходу: двое на его же месте, вопроса «куда» нет", () => {
  for (const [size, wide] of [["large", 2], ["medium", 2]]) {
    const jelly = monster(book.creatures.get("creature:ochre-jelly"), "j", "foe", { x: 5, y: 4 });
    jelly.size = size;
    const w = game(hero("a", 0, { side: "party", position: { x: 4, y: 4 } }), jelly);
    // Ход шириной в две клетки: выше и ниже камень.
    w.map = { ...w.map, walkable: p => p.y >= 4 && p.y < 4 + wide };
    w.state.clock.order = ["a", "j"];
    const { path } = play(w, { type: "manual", actor: "j", change: { op: "damage", n: 6, damageType: "slashing" } }, q => q.kind === "reaction" ? [q.options[0].id] : q.kind === "roll" ? 10 : assert.fail(q.title));
    assert.equal(path.filter(q => q.kind === "reaction").length, 1);
    assert.ok(!w.state.actors.j && !w.state.clock.order.includes("j"), "Прежнее желе ушло с поля и из очереди");
    const young = Object.values(w.state.actors).filter(u => u.id !== "a");
    assert.deepEqual([...w.state.clock.order].sort(), ["a", ...young.map(u => u.id)].sort());
    assert.deepEqual(young.map(u => [u.size, u.hp]), Array(2).fill([size === "large" ? "medium" : "small", 22]), size);
    assert.equal(new Set(young.map(u => u.position.x + ":" + u.position.y)).size, 2);
    assert.ok(young.every(u => u.position.y >= 4 && u.position.y < 6));
  }
});
