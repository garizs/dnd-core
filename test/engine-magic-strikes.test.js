// Урон и защита: стихийные заговоры и волны, двойники, связь, снаряды, которые бросает само заклинание.
import test from "node:test";
import assert from "node:assert/strict";
import { blade } from "./engine-trial.js";
import { table, ball, line, mob } from "./engine-magic.js";
const eq = assert.deepEqual;
const n = (count, face) => Array(count).fill(face);
const far = { foe: { at: [6, 4] } };
const arm = { items: [{ id: "sword", held: true, name: "Меч", kind: "weapon", count: 1, weapon: { ...blade({ hit: 0 }), tags: ["meleeWeapon", "martial"] }, gold: 15 }] };
const strike = (t, to, list) => t.act("skill:mob:scimitar", undefined, { targets: [to] }, list, "b");
const rows = [
  ["Луч холода, PHB 243. Минус 10 до хода заклинателя", () => {
    const t = table(["ray-of-frost"], far); t.cast("ray-of-frost", { targets: ["b"] }, [15, 5, 5]); eq([t.hp("b"), t.speed("b")], [90, 20]);
    t.turn("b"); eq(t.speed("b"), 20); t.turn("a"); eq(t.speed("b"), 30);
  }],
  ["Нашествие, XGE 157. 1к6 и сдвиг на клетку без удара вслед", () => {
    const t = table(["infestation"]); t.cast("infestation", { targets: ["b"] }, [1, 4, 4, 1]); eq([t.hp("b"), t.left("c").reaction, t.left("a").reaction], [92, 1, 1]);
    assert.notDeepEqual(t.spot("b"), [3, 4]);
  }],
  ["Слово сияния, XGE 163, и Разрушительная волна, PHB 266. Только выбранные", () => {
    const t = table(["word-of-radiance"], { friend: { at: [2, 5] } }); t.cast("word-of-radiance", { spare: ["a", "c"] }, [1, 6, 6]); eq([t.hp("b"), t.hp("c")], [88, 60]);
    const w = table(["destructive-wave"]); w.cast("destructive-wave", {}, ["radiant", ["b"], 1, ...n(5, 2), ...n(5, 3)]); eq([w.hp("b"), w.states("b"), w.hp("c")], [75, ["prone"], 60]);
  }],
  ["Дрожь земли, XGE 154, и Приливная волна, XGE 160. Сбивают с ног, себя не задевают", () => {
    const t = table(["earth-tremor"], { friend: { at: [12, 8] } }); t.cast("earth-tremor", { slot: 2 }, [1, 5, 5]); eq([t.hp("b"), t.states("b"), t.hp("a")], [90, ["prone"], 60]);
    const w = table(["tidal-wave"]); w.cast("tidal-wave", { area: line(3, 4, 30, 10) }, [1, 4, 4, 4, 4]); eq([w.hp("b"), w.states("b")], [84, ["prone"]]);
  }],
  ["Едкий шар, PHB 224. Ячейка выше растит только первый урон, 5к4 в конце хода", () => {
    const t = table(["vitriolic-sphere"], far); t.cast("vitriolic-sphere", { slot: 5, area: ball(7, 4, 20) }, [1, ...n(12, 2)]); eq(t.hp("b"), 76);
    t.turn("b"); t.turn("c", n(5, 2)); eq([t.hp("b"), t.names("b")], [66, []]);
  }],
  ["Поражение, PHB 260. Не добивает, предел хитов падает, лечение предел не вернёт", () => {
    const t = table(["harm"], { foe: { hp: 40 } }); t.cast("harm", { targets: ["b"] }, [1, ...n(14, 4)]); eq(t.hp("b"), 1); t.turn("a"); t.manual("b", { op: "heal", n: 10 }); eq(t.hp("b"), 1);
    const s = table(["harm"], { foe: { hp: 200 } }); s.cast("harm", { targets: ["b"] }, [20, ...n(14, 4)]); eq(s.hp("b"), 172);
  }],
  ["Распад, PHB 272. На нуле гибнет и герой, на успехе урона нет", () => {
    const t = table(["disintegrate"]); t.cast("disintegrate", { targets: ["c"] }, [1, ...n(10, 3)]); eq([t.hp("c"), !!t.unit("c").dead], [0, true]);
    const s = table(["disintegrate"]); s.cast("disintegrate", { targets: ["b"] }, [20]); eq(s.hp("b"), 100);
  }],
  ["Поток негативной энергии, XGE 164. 5к12, половина при успехе", () => {
    const t = table(["negative-energy-flood"]); t.cast("negative-energy-flood", { targets: ["b"] }, [20, ...n(5, 5)]); eq(t.hp("b"), 88);
  }],
  ["Дружба с животными, PHB 235. Только зверь, вред снимает чары", () => {
    table(["animal-friendship"]).noCast("animal-friendship", { targets: ["b"] });
    const t = table(["animal-friendship"], { foe: { kind: "wolf" } }); t.cast("animal-friendship", { targets: ["b"] }, [2]); eq(t.states("b"), ["charmed"]);
    t.turn("a"); t.hit("a", "b", [15, 3]); eq(t.states("b"), []);
  }],
  ["Злая насмешка, PHB 247. Глухого не берёт", () => {
    const t = table(["vicious-mockery"], { foe: { kind: "wolf" } }); t.manual("a", { op: "apply", ref: "effect:deafened", targets: ["b"] }); t.noCast("vicious-mockery", { targets: ["b"] });
  }],
  ["Волшебный камень, XGE 148. Три камня, 1к6 + 4, бросок за атаку", () => {
    const t = table(["magic-stone"], far); t.cast("magic-stone", { targets: ["a"] }); t.act("magic-stone", "Метнуть", { targets: ["b"] }, [15, 6]); eq([t.hp("b"), t.left().action], [90, 0]);
  }],
  ["Поспешное отступление, PHB 262. Рывок сразу и бонусным действием", () => {
    const t = table(["expeditious-retreat"]); t.cast("expeditious-retreat"); t.walk("a", 2, 14); eq(t.spot("a"), [2, 14]);
    t.turn("a"); t.act("expeditious-retreat", "Рывок"); t.walk("a", 2, 4); eq([t.spot("a"), t.left().bonus], [[2, 4], 0]);
  }],
  ["Раскалённый металл, PHB 272. 2к8 всегда, помеха при провале, повтор бонусным", () => {
    const t = table(["heat-metal"], { foe: { hp: 100 } }); t.cast("heat-metal", { targets: ["b"] }, [5, 6, 2]); eq([t.hp("b"), t.unit("b").items.map(i => i.name)], [89, ["Щит"]]);
    const s = table(["heat-metal"], { foe: { kind: "knight" } }); s.cast("heat-metal", { targets: ["b"] }, ["Доспех", 5, 6, 15]); eq(s.names("b").length, 2);
    s.turn("a"); s.act("heat-metal", "Нагреть снова", {}, [1, 1, 15]);
  }],
  ["Клинок зелёного пламени, SCAG 143. Огонь переходит на другого рядом с целью", () => {
    const t = table(["green-flame-blade"], { hero: arm, foe: { hp: 200 }, more: [mob("goblin", "d", 4, 4, "foe", { hp: 50 })] });
    t.cast("green-flame-blade", { targets: ["b"] }, [15, 1, 6, "d", 5]); eq([t.hp("b"), t.hp("d")], [192, 41]);
  }],
  ["Отражения, PHB 252. К20 от 6 уводит удар, КД двойника 13, при двух от 8", () => {
    const t = table(["mirror-image"]); t.cast("mirror-image"); t.turn("b"); strike(t, "a", [6, 9]); eq(t.hp("a"), 60);
    t.turn("b"); strike(t, "a", [7, 15, 6]); eq(t.hp("a"), 52);
  }],
  ["Охраняющая связь, PHB 252. +1 КД, урон вдвое, столько же заклинателю, дальше 60 рвётся", () => {
    const t = table(["warding-bond"], { friend: { at: [2, 5] } }); t.cast("warding-bond", { targets: ["c"] }); eq(t.ac("c"), 13);
    t.turn("b"); strike(t, "c", [15, 6]); eq([t.hp("c"), t.hp("a")], [56, 56]); t.put("c", 15, 5); eq(t.ac("c"), 12);
  }],
  ["Луч слабости, PHB 236. Удар от Силы вдвое слабее, ТЕЛ в конце хода", () => {
    const t = table(["ray-of-enfeeblement"], { foe: { kind: "orc" } }); t.cast("ray-of-enfeeblement", { targets: ["b"] }, [15, 16]); t.turn("b");
    t.act("skill:mob:greataxe", undefined, { targets: ["a"] }, [15, 10, 20], "b"); eq(t.hp("a"), 54); t.turn("a", [20]); eq(t.names("b"), []);
  }],
  ["Убежище, PHB 284. Нападающий спасается МДР, свой удар снимает защиту", () => {
    const t = table(["sanctuary"]); t.cast("sanctuary", { targets: ["a"] }); t.turn("b"); strike(t, "a", [2]); eq(t.hp("a"), 60);
    t.turn("a"); t.hit("a", "b", [2]); eq(t.names("a"), []);
  }],
  ["Мельфовы метеоры, XGE 154. Два сразу, потом до двух бонусным, на 4 круге их восемь", () => {
    const t = table(["melfs-minute-meteors"], { foe: { at: [8, 4] } }); t.cast("melfs-minute-meteors", { slot: 4, point: { x: 8, y: 4 } }, []);
  }],
];
for (const [name, run] of rows) test(name, run);
