// Места: ветер, высота, вес, соседство, срок и составные чары. Одна строка таблицы — одна механика.
import test from "node:test";
import assert from "node:assert/strict";
import { actor } from "../dist/engine/world.js";
import { table, ball, box, } from "./engine-magic.js";
const eq = assert.deepEqual;
const at = (x, y) => ({ point: { x, y } });
const plan = { outside: true };
const known = (...all) => all.map(s => "spell:" + s);
const cubes = (x, y, cols, rows) => ({ cells: Array.from({ length: cols * rows }, (_, i) => ({ x: x + i % cols, y: y + Math.floor(i / cols) })) });
const flying = id => ({ terrain: () => ["ground"], aloft: who => who === id });
const thing = (id, x, y, flags, more) => actor(id, { name: id, position: { x, y }, object: true, hp: 30, ac: 10, flags, ...more });
const oak = (id, x, y) => thing(id, x, y, ["tree", "living", "plant"], { type: "plant", species: "oak", size: "huge", hp: 100 });

const rows = [
  ["Ветер от 10 миль в час рассеивает туман, газу нужен сильный. PHB 243, 222, 278", () => {
    const blown = (cloud, mode) => {
      const t = table([cloud], { foe: { at: [20, 20] }, friend: { at: [2, 9], known: known("control-winds") } });
      t.cast(cloud, { area: ball(12, 4, 20) });
      t.turn("c");
      t.cast("control-winds", { area: box(4, 0, 100) }, [mode, "Вправо"].slice(0, mode === "Слабый" ? 1 : 2), "c");
      return t;
    };
    eq(blown("fog-cloud", "Умеренный").zone("Туманное облако"), undefined);
    assert.ok(blown("cloudkill", "Умеренный").zone("Облако смерти"));
    eq(blown("cloudkill", "Сильный").zone("Облако смерти"), undefined);
    const gas = blown("stinking-cloud", "Сильный");
    assert.ok(gas.zone("Зловонное облако"));
    gas.turn("a"); gas.turn("a");
    eq(gas.zone("Зловонное облако"), undefined);
  }],
  ["Ветер приходит вместе с тем, за кем идёт. XGE 170", () => {
    const t = table(["warding-wind"], { foe: { at: [20, 20] }, friend: { at: [2, 9], known: known("fog-cloud") } });
    t.turn("c"); t.cast("fog-cloud", { area: ball(12, 4, 20) }, [], "c"); t.turn("a"); t.cast("warding-wind");
    assert.ok(t.zone("Туманное облако")); t.walk("a", 8, 4); eq(t.zone("Туманное облако"), undefined);
  }],
  ["Над местом не выше пяти футов пролетают, в облаке летящий остаётся", () => {
    const t = table(["grease", "fog-cloud"], { foe: { at: [9, 4] }, map: flying("b") });
    t.cast("grease", { area: box(9, 4, 10) }); eq(t.states("b"), []);
    const u = table(["grease"], { foe: { at: [9, 4] } }); u.cast("grease", { area: box(9, 4, 10) }, [1]); eq(u.states("b"), ["prone"]);
    const c = table(["stinking-cloud"], { foe: { at: [9, 4] }, map: flying("b") });
    c.cast("stinking-cloud", { area: ball(9, 4, 20) }); c.turn("b", [1]); eq(c.left("b").action, 0);
  }],
  ["Место меняет то, что под ногами: лёд уже не вода, траншея суха. PHB 81, 214", () => {
    const water = { terrain: () => ["ground", "water"] };
    const t = table(["control-water"], { foe: { at: [20, 20] }, map: water });
    t.cast("control-water", { ...at(4, 4), size: 50 }, ["Траншея"]);
    t.turn("a"); t.noCast("control-water", { ...at(6, 6), size: 50 }); t.cast("control-water", { ...at(30, 30), size: 50 }, ["Траншея"]);
  }],
  ["Водяная сфера держит четверых Средних: пятый вытесняет случайного из прежних, пленники едут с ней. XGE 170", () => {
    const bodies = [[10, 4], [11, 4], [10, 5], [11, 5]].map(([x, y], i) => actor("m" + i, { name: "m" + i, position: { x, y }, side: "foe", type: "humanoid", size: "medium", hp: 20, scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } }));
    const t = table(["watery-sphere"], { foe: { at: [9, 9], kind: "ogre" }, more: bodies });
    t.cast("watery-sphere", { area: ball(11, 5, 5) }, ["save", "save", "save", "save", 1, 1, 1, 1]);
    const wet = () => ["m0", "m1", "m2", "m3", "b"].filter(id => t.states(id).includes("restrained"));
    eq(wet(), ["m0", "m1", "m2", "m3"]);
    t.turn("a", [1, 1, 1, 1]); t.act("watery-sphere", "Двигать сферу", at(15, 5));
    eq([t.spot("m0"), t.spot("m3"), wet().length], [[14, 4], [15, 5], 4]);
    t.put("b", 16, 5); t.turn("a", [1, 1, 1, 1]); t.act("watery-sphere", "Двигать сферу", at(16, 5), ["Захватить", "save", 1, 2]);
    eq(wet().length, 4);
  }],
  ["Удержал концентрацию весь срок — стена осталась и уже не магия, PHB 287", () => {
    const t = table(["wall-of-stone", "dispel-magic"], { foe: { at: [20, 20] }, map: { terrain: () => ["ground", "stone"] } });
    t.cast("wall-of-stone", { area: { ...ball(8, 0, 20, "line"), width: 5, angle: 90 } });
    assert.ok(t.focus()); t.manual("a", { op: "time", minutes: 10 });
    eq([t.zones(), t.focus()], [["Каменная стена"], false]);
    t.turn("a"); t.cast("dispel-magic", at(8, 2)); eq(t.zones(), ["Каменная стена"]);
  }],
  ["Такое же место поверх прежнего не встаёт, рядом встаёт. PHB 243, 249", () => {
    const t = table(["forbiddance"], { foe: { at: [20, 20] } });
    const ban = (x, y, list = [["fiend"], "radiant"]) => t.cast("forbiddance", { ...plan, ...cubes(x, y, 4, 4) }, list);
    ban(3, 4); t.turn("a"); assert.throws(() => ban(3, 5), /Здесь уже стоит/); t.turn("a"); t.put("a", 8, 4); ban(9, 4); eq(t.zones().length, 2);
  }],
  ["Рассеивание в точке снимает один эффект, у составного места — одну часть. PHB 234, XGE 164", () => {
    const t = table(["druid-grove", "dispel-magic"], { foe: { at: [20, 20] }, more: [oak("o1", 6, 6)], map: { terrain: () => ["ground", "outdoors"] } });
    t.cast("druid-grove", { ...plan, ...at(3, 4), size: 30, area: box(3, 4, 30) }, [["c"], "Туман", true, "Порыв", { x: 4, y: 5 }, { x: 3, y: 5 }, { x: 4, y: 3 }, { x: 3, y: 3 }]);
    const before = t.zones().length; t.put("a", 1, 9); t.turn("a"); t.cast("dispel-magic", at(4, 5), ["Туман", 20]);
    eq(before - t.zones().length, 1); assert.ok(t.zone("Роща") && t.beings().length);
  }],
  ["Огоньки: до четырёх, каждый не дальше 20 футов от соседа, переезжают вместе. PHB 230", () => {
    const t = table(["dancing-lights"], { foe: { at: [20, 20] } });
    const row = (...xs) => ({ cells: xs.map(x => ({ x, y: 4 })) });
    t.noCast("dancing-lights", row(6, 11)); t.cast("dancing-lights", row(6, 10, 14, 18)); t.turn("a");
    t.act("dancing-lights", "Передвинуть", at(6, 9)); eq(t.zone().area.cells, [6, 10, 14, 18].map(x => ({ x, y: 9 })));
  }],
  ["Воображаемую опасность видит только цель. PHB 264", () => {
    const t = table(["phantasmal-force"]); t.cast("phantasmal-force", { targets: ["b"] }, [1]); eq(t.zone().known, ["b"]);
  }],
  ["Над верёвкой до восьми Средних, Большому тесно, конец чар высаживает всех. PHB 273", () => {
    const t = table(["rope-trick"], { friend: { at: [3, 5] }, foe: { at: [4, 5], kind: "ogre" }, more: [thing("r", 3, 4, ["rope"], { size: "tiny" })] });
    t.cast("rope-trick", { targets: ["r"] }); t.act("rope-trick", "Забраться"); t.turn("b"); eq(t.offers("rope-trick", "Забраться", "b"), false);
    t.refused({ type: "attack", actor: "b", weapon: "sword", targets: ["a"] }); t.manual("a", { op: "remove", key: t.zone().key }); eq(t.names("a"), []);
  }],
  ["Рука встаёт вплотную к цели со стороны хозяина. PHB 222", () => {
    const t = table(["arcane-hand"], { foe: { at: [9, 4], kind: "ogre" } }); t.cast("arcane-hand", at(6, 4), ["Заслоняющая", "b"]);
    eq([t.zone().at.x, t.zone().at.y], [8, 4]);
  }],
  ["Сквозь тихую границу не слышно, внутри слышно. PHB 262", () => {
    const quiet = spot => { const t = table(["private-sanctum", "command"], { foe: { at: spot } });
      t.cast("private-sanctum", { ...plan, point: { x: 0, y: 4 }, size: 25, area: box(0, 4, 25) }, [["sanctum-sound"]]); return t; };
    assert.throws(() => quiet([8, 4]).cast("command", { targets: ["b"] }, ["Стой", "yes"]), /Недоступная/); quiet([4, 4]).cast("command", { targets: ["b"] }, ["Стой", "yes", 20]);
  }],
];
const arena = [
  ["Создание прохода, PHB 264. В камне, под конец высаживает стоящего внутри", () => {
    const t = table(["passwall"], { foe: { at: [20, 20] }, map: { terrain: () => ["ground", "stone"] } });
    t.cast("passwall", { point: { x: 5, y: 4 }, direction: { x: 6, y: 4 } }); t.walk("a", 6, 4); t.manual("a", { op: "remove", key: t.zone().key }); assert.notDeepEqual(t.spot("a"), [6, 4]);
    const u = table(["passwall"]); u.noCast("passwall", at(5, 4));
  }],
  ["Изменение формы камня, PHB 278. Камень до Среднего рядом, дерево не годится", () => {
    const t = table(["stone-shape"], { more: [thing("s", 3, 5, ["stone"], { size: "medium" }), thing("w", 1, 4, ["wood"], { size: "medium" })] });
    t.noCast("stone-shape", { targets: ["w"] }); t.cast("stone-shape", { targets: ["s"] });
  }],
  ["Стражи, PHB 248. Туман в клетках строения, отмеченных своих ничто не трогает, внушение на пороге", () => {
    const t = table(["guards-and-wards"], { foe: { at: [9, 4] } });
    t.cast("guards-and-wards", { ...plan, ...cubes(3, 4, 5, 5) }, [["c"], "Внушение", { x: 7, y: 4 }]);
    eq([t.zones().length, t.zone("Внушение").spare], [3, ["c"]]);
  }],
  ["Роща друида, XGE 164. Подлесок держит чужого, дерево встаёт на защиту", () => {
    const t = table(["druid-grove"], { foe: { at: [7, 4] }, more: [oak("o1", 6, 6)], map: { terrain: () => ["ground", "outdoors"] } });
    t.cast("druid-grove", { ...plan, ...at(3, 4), size: 30, area: box(3, 4, 30) }, [["c"], "Подлесок", 1, true, "Шипы", { x: 5, y: 4 }]);
    eq([t.states("b"), t.beings().length], [["restrained"], 1]);
    const u = table(["druid-grove"], { foe: { at: [20, 20] }, map: { terrain: () => ["ground", "outdoors"] } });
    u.cast("druid-grove", { ...plan, ...at(3, 4), size: 30, area: box(3, 4, 30) }, [[], "Ни того", "Шипы", { x: 5, y: 4 }]); eq(u.beings(), []);
  }],
  ["Слово возврата, PHB 289. Убежище одно, с собой до пяти согласных рядом", () => {
    const t = table(["word-of-recall"], { friend: { at: [2, 5] } }); t.cast("word-of-recall", {}, ["yes"]); t.turn("a");
    t.put("a", 14, 14); t.put("c", 14, 15); t.cast("word-of-recall", { part: 1 }, [["c"]]); assert.ok(t.spot("a")[0] < 5 && t.spot("c")[0] < 5);
  }],
  ["Путешествие через растения, PHB 283. Вошёл в одно, вышел у другого, обратно пути нет", () => {
    const t = table(["transport-via-plants"], { foe: { at: [20, 20] }, more: [thing("p1", 3, 4, ["plant"], { size: "large" }), thing("p2", 14, 14, ["plant"], { size: "large" })] });
    t.cast("transport-via-plants", { targets: ["p1"] }, ["yes"]); t.walk("a", 3, 4); assert.ok(t.spot("a")[0] > 11);
    const [x, y] = t.spot("a"); t.walk("a", 14, 14); eq(t.spot("a"), [14, 14]);
  }],
];
rows.push(...arena);
for (const [name, run] of rows) test(name, run);
