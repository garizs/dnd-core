// Облики и повтор действия за счёт заклинания: что меняется у хозяина и что он делает каждый ход.
import test from "node:test";
import assert from "node:assert/strict";
import { blade } from "./engine-trial.js";
import { table, ball, box, line } from "./engine-magic.js";
const eq = assert.deepEqual;
const martial = { ...blade({ hit: 0 }), tags: ["meleeWeapon", "martial"] };
const tough = { foe: { hp: 300 } };
const cone = size => ({ area: { ...line(2, 4, size, size), kind: "cone" } });
const n = (count, face) => Array(count).fill(face);
const rows = [
  ["Обессиливание, XGE 156. Половина урона себе, продолжение действием, успех без эффекта", () => {
    const t = table(["enervation"], { ...tough, hero: { hp: 30, maxHp: 90 } });
    t.cast("enervation", { targets: ["b"] }, [2, 5, 5, 5, 5]); eq([t.hp("b"), t.hp("a")], [280, 40]);
    t.turn("a"); t.act("enervation", "Вытянуть жизнь", {}, [8, 8, 8, 8]); eq([t.hp("b"), t.hp("a")], [248, 56]);
    const s = table(["enervation"], tough); s.cast("enervation", { targets: ["b"] }, [20, 5, 5]); eq([s.hp("b"), s.names("b"), s.focus()], [290, [], false]);
  }],
  ["Солнечный луч, PHB 278. Новый луч каждый ход, слепота до начала хода, свет и при промахе", () => {
    const t = table(["sunbeam"], tough), ray = { area: line(2, 4, 60, 5) };
    t.cast("sunbeam", ray, [2, ...n(6, 8)]); eq([t.hp("b"), t.states("b")], [252, ["blinded"]]);
    t.turn("a"); eq(t.states("b"), []); t.act("sunbeam", "Солнечный луч", ray, [20, ...n(6, 2)]); eq(t.hp("b"), 246);
    const e = table(["sunbeam"]); e.cast("sunbeam", { area: line(2, 4, 60, 5, 180) }, n(6, 1)); eq(e.names("a"), ["Солнечный свет"]);
  }],
  ["Облачение пламени, XGE 156. Невосприимчив к огню, 1к10 рядом, линия действием", () => {
    const t = table(["investiture-of-flame"], tough); t.cast("investiture-of-flame"); t.hurt("a", 20, "fire"); eq(t.hp("a"), 60);
    t.turn("a", [7]); eq(t.hp("b"), 293);
    t.act("investiture-of-flame", undefined, { area: line(2, 4, 15, 5) }, [2, 5, 5, 5, 5]); eq(t.hp("b"), 273);
  }],
  ["Облачение льда, XGE 157. Конус 4к6 и скорость вдвое ниже", () => {
    const t = table(["investiture-of-ice"], tough); t.cast("investiture-of-ice"); t.turn("a");
    t.act("investiture-of-ice", undefined, cone(15), [2, 5, 5, 5, 5]); eq([t.hp("b"), t.speed("b")], [280, 15]);
  }],
  ["Облачение камня, XGE 156. Сотрясение сбивает с ног всех вокруг, кроме себя", () => {
    const t = table(["investiture-of-stone"], { ...tough, friend: { at: [14, 8] } }); t.cast("investiture-of-stone"); t.turn("a");
    t.act("investiture-of-stone", undefined, {}, [2]); eq([t.states("b"), t.states("a")], [["prone"], []]);
  }],
  ["Облачение ветра, XGE 156. Полёт 60, куб 2к10 и отброс на 10", () => {
    const t = table(["investiture-of-wind"], { ...tough, friend: { at: [14, 8] } }); t.cast("investiture-of-wind"); eq(t.speed("a", "fly"), 60);
    t.turn("a"); t.act("investiture-of-wind", undefined, { area: box(3, 5, 15) }, [2, 5, 5]); eq(t.hp("b"), 290); eq(t.spot("b"), [1, 2]);
  }],
  ["Ментальная тюрьма, XGE 154. 5к10 в любом случае, сквозь стену ещё 10к10 и конец", () => {
    const t = table(["mental-prison"], tough); t.cast("mental-prison", { targets: ["b"] }, [2, ...n(5, 4)]); eq([t.hp("b"), t.states("b")], [280, ["restrained"]]);
    t.turn("b"); t.act("skill:mob:scimitar", undefined, { targets: ["a"] }, [...n(10, 3), 3, 2], "b"); eq([t.hp("b"), t.names("b")], [250, []]);
    const s = table(["mental-prison"], tough); s.cast("mental-prison", { targets: ["b"] }, [20, ...n(5, 4)]); eq([s.hp("b"), s.names("b")], [280, []]);
  }],
  ["Разящее око, PHB 272. Устоявшего второй раз не выбрать, прежняя цель спит дальше", () => {
    const t = table(["eyebite"], tough); t.cast("eyebite", { targets: ["b"] }, [20]); t.turn("a");
    t.noAct("eyebite", undefined, { targets: ["b"], picks: { "choice:eyebite": ["effect:eyebite-panic"] } });
    const s = table(["eyebite"], { ...tough, friend: { side: "foe" } }); s.cast("eyebite", { targets: ["b"] }, ["Сон", 2]); eq(s.states("b"), ["incapacitated", "prone", "unconscious"]);
    s.turn("a"); s.act("eyebite", undefined, { targets: ["c"] }, ["Паника", 2]); eq([s.states("b"), s.states("c")], [["incapacitated", "prone", "unconscious"], ["frightened"]]);
  }],
  ["Разящее око, PHB 272. Недомогание мешает атакам, повтор в конце хода", () => {
    const t = table(["eyebite"], tough); t.cast("eyebite", { targets: ["b"] }, ["Недомогание", 2]); eq(t.names("b"), ["Недомогание"]);
    t.turn("a", [20]); eq(t.names("b"), []);
  }],
  ["Трансформация Тензера, XGE 167. 50 временных хитов, преимущество, 2к12 силой, две атаки, в конце ТЕЛ 15", () => {
    const t = table(["tensers-transformation"], { ...tough, hero: { items: [{ id: "sword", held: true, name: "Меч", kind: "weapon", count: 1, weapon: martial }] } }); t.cast("tensers-transformation"); eq(t.unit("a").temp, 50); t.turn("a");
    t.hit("a", "b", [2, 15, 3, 6, 6]); eq(t.hp("b"), 284); t.hit("a", "b", [2, 15, 3, 6, 6]); t.refused({ type: "attack", actor: "a", targets: ["b"], weapon: "sword" });
    t.noCast("tensers-transformation"); t.run({ type: "dropFocus", actor: "a" }, [2]); eq([t.unit("a").temp, t.tired("a")], [0, 1]);
  }],
  ["Потусторонний облик, TCE 108. Защита плана, КД +2, крылья 40, две атаки", () => {
    const t = table(["tashas-otherworldly-guise"], tough); t.cast("tashas-otherworldly-guise", { part: 1 }); t.hurt("a", 30, "radiant");
    eq([t.hp("a"), t.ac("a"), t.speed("a", "fly")], [60, 14, 40]); t.hit("a", "b", [15, 3]); t.hit("a", "b", [15, 3]); eq(t.left().action, 0);
  }],
  ["Страж природы, XGE 166. Зверь быстрее и бьёт сильнее, древо держит землю и колдует с преимуществом", () => {
    const t = table(["guardian-of-nature"], tough); t.cast("guardian-of-nature"); eq(t.speed("a"), 40);
    const s = table(["guardian-of-nature", "shocking-grasp"], tough); s.cast("guardian-of-nature", { part: 1 }); eq(s.unit("a").temp, 10);
    s.cast("shocking-grasp", { targets: ["b"] }, [2, 15, 5, 5]);
    s.turn("b"); s.walk("b", 5, 4); eq(s.unit("b").turn.moved, 20);
  }],
  ["Неудержимая пляска, PHB 243. Без спасброска, преимущество по нему, вырваться действием", () => {
    const t = table(["irresistible-dance"], tough); t.cast("irresistible-dance", { targets: ["b"] }); t.turn("a"); t.hit("a", "b", [3, 15, 4]);
    t.turn("b"); t.act("irresistible-dance", undefined, {}, [19], "b"); eq(t.names("b"), []);
  }],
  ["Огненный щит, PHB 248, и Облик тени, XGE 162. Попавший вблизи получает 2к8 и 2к8, свет и мрак", () => {
    const t = table(["fire-shield", "shadow-of-moil"], tough); t.cast("fire-shield", {}, ["Тёпл"]); t.hurt("a", 20, "cold"); eq(t.hp("a"), 50);
    t.turn("b"); t.act("skill:mob:scimitar", undefined, { targets: ["a"] }, [15, 4, 5, 3], "b"); eq(t.hp("b"), 291);
  }],
  ["Пир героев, PHB 255. Максимум +2к10, яд снят, страх не берёт, сутки", () => {
    const t = table(["heroes-feast"], { friend: { hp: 20, maxHp: 40 } });
    t.cast("heroes-feast", { outside: true, point: { x: 3, y: 5 } }, [["c"]]); t.manual("a", { op: "time", minutes: 60 }, [7, 5, 3, 2]); eq([t.hp("a"), t.hp("c")], [65, 32]);
  }],
  ["Ледяной шар, PHB 251. 10к6 холодом, половина при успехе", () => {
    const t = table(["freezing-sphere"], tough); t.cast("freezing-sphere", { area: ball(15, 4, 60) }, [2, ...n(10, 3)]); eq(t.hp("b"), 270);
  }],
  ["Свобода перемещения, PHB 274. Магия не опутает и не замедлит", () => {
    const t = table(["freedom-of-movement", "slow", "hold-person"], { friend: { known: ["spell:slow", "spell:hold-person"], casting: "wis", spellDc: 15 } });
    t.cast("freedom-of-movement", { targets: ["a"] }); t.turn("c");
    t.cast("slow", { targets: ["a"], point: { x: 2, y: 4 }, area: box(2, 4, 40) }, [2], "c"); eq(t.speed("a"), 30);
    t.turn("c", [2]); t.cast("hold-person", { targets: ["a"] }, [2], "c"); eq(t.states("a"), []);
  }],
];
for (const [name, run] of rows) test(name, run);
