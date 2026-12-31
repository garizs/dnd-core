// Области и ауры: что бросает, кого задевает, когда действует и когда уходит. Одна строка таблицы — одна механика на примере заклинания.
import test from "node:test";
import assert from "node:assert/strict";
import { table, ball, bow, box, line, mob, stats } from "./engine-magic.js";
const eq = assert.deepEqual;
const far = (x, y, more) => ({ foe: { at: [x, y], ...more } });

const rows = [
  ["Зловонное облако, PHB 278. Действие пропадает у стоящего целиком, яд нипочём — не бросает", () => {
    const t = table(["stinking-cloud"], far(9, 4));
    t.cast("stinking-cloud", { area: ball(9, 4, 20) });
    t.turn("b", [1]);
    eq([t.left("b").action, t.left("b").bonus], [0, 1]);
    t.turn("a"); t.put("b", 14, 4); t.turn("b");
    eq(t.left("b").action, 1);
    for (const [x, kind] of [[9, "skeleton"], [12, "ogre"]]) {
      const u = table(["stinking-cloud"], far(x, 4, { kind }));
      u.cast("stinking-cloud", { area: ball(9, 4, 20) });
      u.turn("b");
      eq(u.left("b").action, 1);
    }
  }],
  ["Метель, PHB 276. Падение и отдельный спасбросок концентрации", () => {
    const t = table(["sleet-storm"], far(14, 4));
    t.cast("sleet-storm", { area: ball(14, 4, 40, "cylinder") });
    t.turn("b", [1]);
    eq(t.states("b"), ["prone"]);
  }],
  ["Метель сбивает концентрацию в начале хода внутри", () => {
    const t = table(["sleet-storm"], far(20, 14));
    t.put("a", 10, 4);
    t.cast("sleet-storm", { area: ball(14, 4, 40, "cylinder") });
    t.turn("a", [20, 1]);
    eq([t.states("a"), t.focus(), t.zones()], [[], false, []]);
  }],
  ["Голод Хадара, PHB 251", () => {
    const t = table(["hunger-of-hadar"], far(9, 4));
    t.cast("hunger-of-hadar", { area: ball(9, 4, 20) });
    t.turn("b", [3, 4]);
    eq(t.hp("b"), 93);
    t.turn("a", [1, 5, 5]);
    eq(t.hp("b"), 83);
  }],
  ["Чёрные щупальца, PHB 238. Опутанный бросать не может, вырывается лучшей характеристикой", () => {
    const t = table(["black-tentacles"], far(9, 4));
    t.cast("black-tentacles", { area: box(8, 4, 20) });
    t.turn("b", [1, 2, 2, 2]);
    eq([t.hp("b"), t.states("b")], [94, ["restrained"]]);
    t.turn("b", [4, 4, 4]);
    eq(t.hp("b"), 82);
    t.act("Опутан щупальцами", "Выскользнуть", {}, [13], "b");
    eq(t.states("b"), []);
  }],
  ["Водоворот, XGE 160. 6к6 и 10 футов к середине", () => {
    const t = table(["maelstrom"], far(12, 4));
    t.cast("maelstrom", { area: ball(9, 4, 30, "cylinder") });
    t.turn("b", [1, 1, 1, 1, 1, 1, 1]);
    eq([t.hp("b"), t.spot("b")], [94, [10, 4]]);
  }],
  ["Облако смерти, PHB 222. Круг 6 даёт кость, облако отходит на 10 футов в начале хода", () => {
    const t = table(["cloudkill"], far(12, 4));
    t.cast("cloudkill", { area: ball(9, 5, 20), slot: 6 });
    t.turn("b", [1, 2, 2, 2, 2, 2, 2]);
    eq([t.hp("b"), t.zone().at.x], [88, 9]);
    t.turn("a");
    eq([t.zone().at.x, t.zone().at.y], [11, 5]);
    t.turn("b", [20, 2, 2, 2, 2, 2, 2]);
    eq(t.hp("b"), 82);
  }],
  ["Рассвет, XGE 153. При появлении и в конце хода, бонусом до 60 футов", () => {
    const t = table(["dawn"], far(9, 4));
    t.cast("dawn", { area: ball(9, 4, 30, "cylinder") }, [20, 5, 5, 5, 5]);
    eq(t.hp("b"), 90);
    t.turn("b");
    t.turn("a", [1, 5, 5, 5, 5]);
    eq(t.hp("b"), 70);
    t.act("dawn", undefined, { point: { x: 15, y: 4 } });
    eq([t.zone().at.x, t.left().bonus, t.left().action], [15, 0, 1]);
  }],
  ["Болезненное сияние, XGE 164. Истощение уходит вместе с заклинанием, чужое остаётся", () => {
    const t = table(["sickening-radiance"], far(9, 4));
    t.cast("sickening-radiance", { area: ball(9, 4, 30) });
    t.turn("b", [1, 1, 1, 1, 1]);
    t.turn("b", [1, 1, 1, 1, 1]);
    eq([t.hp("b"), t.tired("b")], [92, 2]);
    t.manual("b", { op: "exhaustion", level: 3 });
    eq(t.tired("b"), 3);
    t.run({ type: "dropFocus", actor: "a" });
    eq([t.tired("b"), t.names("b")], [1, []]);
  }],
  ["Пиротехника, XGE 162. Ослепляет до конца следующего хода Лии, дым стоит местом", () => {
    const t = table(["pyrotechnics"], far(9, 4));
    t.cast("pyrotechnics", { part: 1, point: { x: 9, y: 4 } }, ["Здесь есть", 1]);
    eq(t.states("b"), ["blinded"]);
    t.turn("b"); t.turn("a");
    eq([t.states("b"), t.zones()], [["blinded"], []]);
    t.turn("b");
    eq(t.states("b"), []);
    t.turn("a");
    t.cast("pyrotechnics", { point: { x: 9, y: 4 } }, ["Здесь есть"]);
    eq(t.zones().length, 1);
  }],
  ["Мантия крестоносца, PHB 230. Свои рядом добавляют 1к4 к удару оружием", () => {
    const t = table(["crusaders-mantle"], { foe: { ac: 10 } });
    t.cast("crusaders-mantle");
    t.turn("a");
    t.hit("a", "b", [15, 3, 4]);
    eq(t.hp("b"), 100 - 3 - 1 - 4);
    t.turn("b");
    eq(t.names("b"), []);
  }],
  ["Круг силы, PHB 221. Преимущество против магии, успех не оставляет половины", () => {
    const t = table(["circle-of-power", "fireball"], { foe: { at: [0, 8] }, friend: { at: [8, 4] } });
    t.cast("circle-of-power");
    t.turn("a");
    t.cast("fireball", { area: ball(12, 4, 20) }, [2, 18]);
    eq(t.hp("c"), 60);
  }],
  ["Дневной свет рассеивает Тьму, а Тьма гасит слабый свет, PHB 230", () => {
    const t = table(["daylight", "darkness"]);
    t.cast("darkness", { area: ball(9, 4, 15) });
    t.turn("a");
    t.cast("daylight", { area: ball(12, 4, 60) });
    eq([t.zones(), t.focus()], [["Дневной свет"], false]);
  }],
  ["Призыв молнии, PHB 220. Молния сразу и каждым действием под стоящей тучей", () => {
    const t = table(["call-lightning"], { foe: { at: [13, 4] }, hero: { at: [1, 4] } });
    t.cast("call-lightning", { point: { x: 13, y: 4 } }, [1, 5, 5, 5]);
    eq([t.hp("b"), t.focus()], [85, true]);
    t.turn("a"); t.put("a", 0, 4);
    t.act("call-lightning", undefined, { point: { x: 13, y: 4 } }, [20, 4, 4, 4]);
    eq([t.hp("b"), t.left().action], [79, 0]);
  }],
  ["Сфера бури, XGE 165. Круг 5 даёт кость, молния из центра с преимуществом по тому, кто внутри", () => {
    const t = table(["storm-sphere"], far(9, 4, { ac: 15 }));
    t.cast("storm-sphere", { area: ball(9, 4, 20), slot: 5 }, [1, 3, 3, 3]);
    eq(t.hp("b"), 91);
    t.act("storm-sphere", undefined, { targets: ["b"] }, [2, 18, 1, 1, 1, 1, 1]);
    eq([t.hp("b"), t.left().bonus], [86, 0]);
    t.turn("a", [20]);
    eq(t.hp("b"), 86);
  }],
  ["Гнев природы, XGE 148. Деревья в начале хода, корни в конце, камни бонусом", () => {
    const t = table(["wrath-of-nature"], { ...far(9, 4, { ac: 10 }), map: { terrain: p => p.x === 10 && p.y === 4 ? ["ground", "tree"] : ["ground"] } });
    t.cast("wrath-of-nature", { area: box(6, 0, 60) });
    t.turn("b", ["Корни", 1]);
    eq(t.states("b"), ["restrained"]);
    t.turn("a", [1, 1, 2, 2, 2, 2]);
    eq(t.hp("b"), 92);
    t.act("wrath-of-nature", "Камни", { targets: ["b"] }, [15, 15, 5, 5, 5, 1]);
    eq([t.hp("b"), t.states("b").sort()], [77, ["prone", "restrained"]]);
  }],
  ["Аура живучести, PHB 216. Бонусом 2к6 одному в ауре, и себе", () => {
    const t = table(["aura-of-vitality"]);
    t.cast("aura-of-vitality");
    t.manual("a", { op: "health", current: 5, max: 40, temp: 0 });
    t.manual("c", { op: "health", current: 5, max: 40, temp: 0 });
    t.turn("a");
    t.put("c", 9, 6);
    t.noAct("aura-of-vitality", undefined, { targets: ["c"] });
    t.put("c", 8, 6);
    t.act("aura-of-vitality", undefined, { targets: ["c"] }, [4, 5]);
    t.turn("a");
    t.act("aura-of-vitality", undefined, { targets: ["a"] }, [1, 2]);
    eq([t.hp("a"), t.hp("c")], [8, 14]);
  }],
  ["Порыв ветра, PHB 248. Начал ход в линии — 15 футов прочь, линия идёт за Лией и поворачивается бонусом", () => {
    const t = table(["gust-of-wind"], far(6, 4));
    t.cast("gust-of-wind", { area: line(3, 5, 60, 10) });
    t.turn("b", [1]);
    eq(t.spot("b"), [9, 4]);
    t.turn("a"); t.put("a", 2, 1); t.turn("b"); t.turn("a");
    eq(t.spot("b"), [9, 4]);
    t.put("a", 9, 1);
    t.act("gust-of-wind", undefined, { direction: { x: 9, y: 9 } });
    eq(t.left().bonus, 0);
    t.turn("b", [1]);
    eq(t.spot("b"), [9, 7]);
  }],
  ["Защитный ветер, XGE 170. Внутри глухие, выстрел через край с помехой, внутри без неё", () => {
    for (const [x, faces, left] of [[10, [18, 2], 100], [4, [18, 3], 94]]) {
      const t = table(["warding-wind"], { foe: { at: [x, 4], ac: 12 }, hero: { items: [bow] } });
      t.cast("warding-wind");
      eq([t.states("a"), t.states("c"), t.states("b")], [["deafened"], ["deafened"], x === 4 ? ["deafened"] : []]);
      t.turn("a");
      eq(t.speed("a"), 30);
      t.hit("a", "b", faces);
      eq(t.hp("b"), left);
    }
  }],
  ["Преграда жизни, PHB 213. Живого не пускает, нежить проходит, наехала сама — конец", () => {
    const t = table(["antilife-shell"], { foe: { at: [6, 4] }, more: [mob("skeleton", "s", 6, 6)] });
    t.cast("antilife-shell");
    t.turn("b");
    t.refused({ type: "move", actor: "b", to: { x: 4, y: 4 } });
    t.turn("s"); t.walk("s", 4, 5);
    t.put("s", 14, 14);
    t.turn("a"); t.put("c", 2, 7);
    t.walk("a", 4, 4);
    eq([t.zones(), t.focus()], [[], false]);
  }],
  ["Сфера неуязвимости, PHB 245. До 5 круга снаружи не действует, изнутри действует, сфера на месте", () => {
    const t = table(["globe-of-invulnerability", "fireball", "sacred-flame"]);
    t.cast("globe-of-invulnerability");
    t.turn("a");
    t.cast("sacred-flame", { targets: ["b"] }, [1, 5, 5]);
    eq(t.hp("b"), 90);
    t.turn("a"); t.put("a", 9, 4);
    eq(t.zone().at.x, 2);
    t.cast("fireball", { area: ball(3, 4, 20), slot: 3 }, [1, 1, 1, 1, 1, 1, 1, 1]);
    eq(t.hp("b"), 90);
  }],
  ["Аура жизни, PHB 216. На нуле в начале хода 1 хит без спасброска от смерти", () => {
    const t = table(["aura-of-life"]);
    t.cast("aura-of-life");
    t.manual("c", { op: "health", current: 0, max: 40, temp: 0 });
    t.turn("c");
    eq(t.hp("c"), 1);
  }],
  ["Силок, XGE 165. Вверх ногами, ловушка сработала и исчезла. Спасбросок в конце хода с помехой", () => {
    const t = table(["snare"], far(6, 4));
    t.cast("snare", { outside: true, point: { x: 3, y: 3 } });
    t.turn("b");
    t.walk("b", 3, 3, [1]);
    eq([t.states("b"), t.spot("b"), t.zones()], [["restrained"], [3, 3], ["Силок"]]);
    t.turn("a", [20, 19]);
    eq([t.states("b"), t.zones()], [[], []]);
  }],
  ["Рост растений, PHB 266. Фут стоит четыре", () => {
    const t = table(["plant-growth"], { ...far(14, 7), map: { terrain: () => ["ground", "plants"] } });
    t.cast("plant-growth", { area: ball(4, 4, 100, "cylinder") });
    t.turn("a");
    t.walk("a", 4, 4);
    eq([t.spot("a"), t.unit("a").turn.moved], [[3, 4], 20]);
  }],
  ["Преобразование камня, XGE 161. Грязь держит увязшего, шаг по ней вчетверо", () => {
    const t = table(["transmute-rock"], { ...far(9, 4), map: { terrain: () => ["ground", "stone"] } });
    t.cast("transmute-rock", { area: box(8, 2, 40) }, [1]);
    eq([t.states("b"), t.zones()], [["restrained"], ["Трясина"]]);
  }],
  ["Преобразование камня. Обвал потолка 4к8, спасся — половина", () => {
    const t = table(["transmute-rock"], { ...far(9, 4), map: { terrain: () => ["ground", "stone", "ceiling"] } });
    t.cast("transmute-rock", { part: 1, area: box(8, 2, 40) }, [20, 4, 4, 4, 4]);
    eq(t.hp("b"), 92);
  }],
  ["Власть над водами, PHB 214. Сторона до 100 футов по выбору, замена вида сохраняет её", () => {
    const t = table(["control-water"], { ...far(14, 4), map: { terrain: () => ["ground", "water"] } });
    t.cast("control-water", { point: { x: 6, y: 4 }, size: 50 }, ["Траншея"]);
    eq(t.w.state.active.filter(a => a.kind === "zone").map(z => z.area.size), [50, 50]);
    t.turn("a");
    t.act("control-water", "Изменить воду", {}, ["Изменённое течение"]);
    eq(t.w.state.active.filter(a => a.kind === "zone").map(z => z.area.size), [50, 50]);
    const u = table(["control-water"], { ...far(14, 4), map: { terrain: () => ["ground", "water"] } });
    assert.throws(() => u.cast("control-water", { point: { x: 6, y: 4 }, size: 105 }, ["Траншея"]), /размер области/);
  }],
];
for (const [name, run] of rows) test(name, run);
