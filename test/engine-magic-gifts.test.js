// Дары, проклятия и управляемые предметы: что добавляет к чужому удару, что меняет тело, что слушается приказов.
import test from "node:test";
import assert from "node:assert/strict";
import { table, bow, mob, stats } from "./engine-magic.js";
import { value } from "../dist/engine/value.js";
const eq = assert.deepEqual;
const same = (n, face) => Array(n).fill(face);
const at = (x, y) => ({ point: { x, y } });
const big = (more = {}) => ({ foe: { hp: 200, ac: 18, ...more } });
const where = t => { const z = t.zone(); return [z.at.x, z.at.y]; };
const size = (t, id) => value(t.w, stats.size, id).value;
const lost = (t, id = "b", from = 200) => from - t.hp(id);

const rows = [
  ["Стихийное оружие, PHB 280. +1 и 1к4, с пятого круга +2 и 2к4", () => {
    // КД 18, атака +5: без прибавки не хватает ровно её. Урон меча 1к8 + 1.
    for (const [slot, d20, faces, dealt] of [[3, 12, [5, 3], 9], [5, 11, [5, 3, 4], 13]]) {
      const t = table(["elemental-weapon"], big());
      t.cast("elemental-weapon", { targets: ["a"], slot, chosen: { "elemental-weapon": "damage:fire" } });
      t.turn("a"); t.hit("a", "b", [d20, ...faces]);
      eq(lost(t), dealt);
    }
  }],
  ["Дыхание дракона, XGE 149. Союзник действием выдыхает конус, круг 3 даёт 4к6", () => {
    const t = table(["dragons-breath"], { foe: { at: [2, 7] }, friend: { at: [2, 5] } });
    t.cast("dragons-breath", { targets: ["c"], slot: 3, chosen: { "dragons-breath": "damage:cold" } });
    t.turn("c");
    t.act("Дыхание дракона", "Выдох", { direction: { x: 2, y: 9 } }, [1, 3, 4, 5, 6], "c");
    eq(lost(t, "b", 100), 18);
  }],
  ["Священное оружие, XGE 164. 2к8 к удару, вспышка бонусным кончает заклинание, слепота до успеха", () => {
    const t = table(["holy-weapon"], big({ ac: 12 }));
    t.cast("holy-weapon", { targets: ["a"] });
    t.hit("a", "b", [15, 5, 7, 8]); eq(lost(t), 5 + 1 + 15);
    t.turn("a"); t.act("holy-weapon", "Вспышка", { targets: ["b"] }, [2, 1, 2, 3, 4]);
    eq([lost(t), t.states("b"), t.focus()], [31, ["blinded"], false]);
    t.turn("a", [20]); eq(t.states("b"), []);
  }],
  ["Рассеивание добра и зла, PHB 273. Исчадие бьёт с помехой, изгнание кончает заклинание", () => {
    const t = table(["dispel-evil-and-good"], { foe: { kind: "imp", hp: 60 } });
    t.cast("dispel-evil-and-good"); t.turn("a");
    t.act("dispel-evil-and-good", "Изгнание", { targets: ["b"] }, [15, 2, 3]);
    eq([t.unit("b").plane, t.focus()], ["away", false]);
  }],
  ["Рассеивание добра и зла снимает страх только от таких существ", () => {
    const t = table(["dispel-evil-and-good"], { foe: { kind: "imp", hp: 60 }, friend: { at: [2, 5] } });
    for (const from of ["b", "a"]) t.run({ type: "manual", actor: from, change: { op: "apply", targets: ["c"], ref: "effect:frightened" } });
    t.cast("dispel-evil-and-good"); t.turn("a");
    t.act("dispel-evil-and-good", "Разрушение чар", { targets: ["c"] });
    eq([t.w.state.active.filter(a => a.bearer === "c").map(a => a.source), t.focus()], [["a"], false]);
  }],
  ["Увеличение, PHB 284. Размер на ступень и 1к4 к удару", () => {
    const t = table(["enlarge-reduce"], big({ ac: 12 }));
    t.cast("enlarge-reduce", { targets: ["a"], chosen: { "enlarge-reduce": "option:enlarge-reduce-enlarge" } }, ["Согласиться"]);
    eq(size(t, "a"), 3);
    t.turn("a"); t.hit("a", "b", [15, 5, 3]); eq(lost(t), 5 + 1 + 3);
  }],
  ["Уменьшение, PHB 284. Удар слабее на 1к4, но не ниже единицы", () => {
    const t = table(["enlarge-reduce"], {});
    t.cast("enlarge-reduce", { targets: ["b"], chosen: { "enlarge-reduce": "option:enlarge-reduce-reduce" } }, ["Спас", 2]);
    eq(size(t, "b"), 0);
  }],
  ["Проклятие, PHB 268. С пятого круга 8 часов и без концентрации", () => {
    const t = table(["bestow-curse"], big());
    t.cast("bestow-curse", { targets: ["b"], slot: 5, chosen: { "bestow-curse": "option:curse-weak", "bestow-curse-ability": "ability:wis" } }, [2]);
    eq([t.names("b"), t.focus()], [["Проклят"], false]);
  }],
  ["Проклятие, PHB 268. Спасбросок в начале хода, провал отнимает действие", () => {
    const t = table(["bestow-curse"], big());
    t.cast("bestow-curse", { targets: ["b"], chosen: { "bestow-curse": "option:curse-idle" } }, [2]);
    t.turn("b", [2]); eq(t.left("b").action, 0);
    t.turn("b", [19]); eq(t.left("b").action, 1);
  }],
  ["Проклятие, PHB 268. +1к8 и к удару, и к заклинанию со спасброском", () => {
    const t = table(["bestow-curse", "sacred-flame"], big({ ac: 12 }));
    t.cast("bestow-curse", { targets: ["b"], chosen: { "bestow-curse": "option:curse-wounds" } }, [2]);
    t.turn("a"); t.hit("a", "b", [15, 5, 7]); eq(lost(t), 5 + 1 + 7);
    t.turn("a"); t.cast("sacred-flame", { targets: ["b"] }, [2, 3, 6, 7]); eq(lost(t), 13 + 9 + 7);
  }],
  ["Проклятье стихий, XGE 162. Сопротивление снято, первый за ход урон вида +2к6", () => {
    const t = table(["elemental-bane", "ray-of-frost"], { foe: { kind: "imp", hp: 200, at: [6, 4] } });
    t.cast("elemental-bane", { targets: ["b"], chosen: { "elemental-bane": "damage:cold" } }, [2, 3]);
    t.turn("a"); t.cast("ray-of-frost", { targets: ["b"] }, [15, 5, 6, 2, 3]);
    eq(lost(t), 16);
  }],
  ["Слизистая погибель, PHB 226. Три провала, потом любой урон оглушает до конца хода", () => {
    const t = table(["contagion"], big({ ac: 12 }));
    t.cast("contagion", { targets: ["b"], chosen: { contagion: "effect:slimy-doom" } }, [15]);
    for (let i = 0; i < 3; i++) t.turn("c", [2]);
    assert.ok(t.names("b").includes("Слизистая погибель"), String(t.names("b")));
    t.hurt("b", 5); assert.ok(t.states("b").includes("stunned"));
    t.turn("c"); assert.ok(!t.states("b").includes("stunned"));
    t.manual("b", { op: "health", current: 195, max: 200, temp: 5 }); t.hurt("b", 3);
    eq([t.hp("b"), t.states("b").includes("stunned")], [195, true]);
  }],
  ["Снаряд Хаоса, XGE 165. Разные грани: вид выбирает заклинатель, круг добавляет 1к6", () => {
    const t = table(["chaos-bolt"], big({ ac: 12, at: [8, 4] }));
    t.cast("chaos-bolt", { targets: ["b"], slot: 2 }, [15, [3, 6], [4, 5], "яд"].flat());
    eq(lost(t), 18);
  }],
  ["Снаряд Хаоса, XGE 165. Две одинаковые: скачок на новую цель до 30 футов, никого дважды", () => {
    const t = table(["chaos-bolt"], { ...big({ ac: 12, at: [8, 4] }), friend: { at: [2, 14] }, more: [mob("goblin", "d", 10, 4, "foe", { hp: 90, ac: 12 })] });
    t.cast("chaos-bolt", { targets: ["b"] }, [15, 8, 8, 1, "d", 15, 2, 2, 3]);
    eq([lost(t), lost(t, "d", 90)], [17, 7]);
  }],
  ["Изобилие врагов, XGE 151. Цель удара выбирает случай, урон даёт спасбросок", () => {
    const t = table(["enemies-abound"], big({ ac: 12 }));
    t.cast("enemies-abound", { targets: ["b"] }, [2]);
    t.turn("a"); t.hit("a", "b", [15, 3, 1]); eq(t.names("b"), ["Вокруг одни враги"]);
    t.turn("a"); t.hit("a", "b", [15, 3, 20]); eq(t.names("b"), []);
  }],
  ["Чудо-ягоды, PHB 288. Десять штук, действием одна лечит на 1", () => {
    const t = table(["goodberry"]);
    t.cast("goodberry"); t.manual("a", { op: "health", current: 20, max: 60, temp: 0 }); t.turn("a");
    const berry = t.unit("a").items.find(i => i.name === "Чудо-ягода"); eq(berry.count, 10);
    t.act("made/spell:goodberry/parts/0/do/0", "Съесть"); eq([t.hp("a"), t.unit("a").items.find(i => i.name === "Чудо-ягода").count], [21, 9]);
  }],
  ["Пылающий шар, PHB 269. Конец хода рядом 2к6, таран бонусным действием останавливает его", () => {
    const t = table(["flaming-sphere"], { foe: { at: [8, 4] } });
    t.cast("flaming-sphere", at(7, 4));
    t.turn("c", [1, 6, 5]); eq(t.hp("b"), 89);
    t.turn("a"); t.put("b", 11, 4);
    t.act("flaming-sphere", "Катить", at(13, 4), [20, 6, 5]);
    eq([t.hp("b"), where(t)], [84, [10, 4]]);
  }],
  ["Исцеляющий дух, XGE 152. 1к6 своим на входе и в начале хода, врагу и нежити нет", () => {
    const t = table(["healing-spirit"], { foe: { at: [9, 4], hp: 10, maxHp: 100 } });
    for (const id of ["a", "c"]) t.manual(id, { op: "health", current: 10, max: 60, temp: 0 });
    t.cast("healing-spirit", at(2, 5)); t.walk("a", 2, 5, ["Исцелить", 4]); eq(t.hp("a"), 14);
    t.turn("a"); t.act("healing-spirit", "Переместить", at(2, 6)); t.turn("c", ["Исцелить", 6]); eq(t.hp("c"), 16);
  }],
  ["Цепкая лоза, PHB 287. Провал ЛОВ подтягивает на 20 футов к лозе", () => {
    const t = table(["grasping-vine"], { foe: { at: [11, 4] } });
    t.cast("grasping-vine", at(6, 4), ["Подтянуть", "b", 1]); eq(t.spot("b"), [7, 4]);
    t.turn("a"); t.act("grasping-vine", "Подтянуть", { targets: ["b"] }, [20]); eq(t.spot("b"), [7, 4]);
  }],
  ["Земляная хватка, XGE 150. 2к6 и опутан, сдавить, рука ушла — свободен", () => {
    const t = table(["maximilians-earthen-grasp"], { foe: { at: [6, 4] } });
    t.cast("maximilians-earthen-grasp", at(5, 4), [1, 3, 4]); eq([t.hp("b"), t.states("b")], [93, ["restrained"]]);
    t.turn("a"); t.act("maximilians-earthen-grasp", "Сдавить", { targets: ["b"] }, [20, 6, 4]); eq(t.hp("b"), 88);
    t.turn("a"); t.act("maximilians-earthen-grasp", "Переместить", at(5, 7)); eq(t.states("b"), []);
    t.noAct("maximilians-earthen-grasp", "Переместить", at(12, 4));
  }],
  ["Пылевой вихрь, XGE 162. Конец хода рядом: 1к8 и 10 футов от вихря", () => {
    const t = table(["dust-devil"], { foe: { at: [8, 4] } });
    t.cast("dust-devil", at(7, 4)); t.turn("c", [1, 7]); eq([t.hp("b"), t.spot("b")], [93, [10, 4]]);
  }],
  ["Завеса стрел, PHB 225. Четыре снаряда, вход и конец хода по одному, с последним кончается", () => {
    const quiver = { id: "arrows", kind: "ammo", name: "Стрелы", count: 20, tags: ["ammo"] };
    const t = table(["cordon-of-arrows"], { foe: { at: [12, 4] }, hero: { items: [bow, quiver] } });
    t.cast("cordon-of-arrows", { ...at(3, 4), spare: ["c"] });
    t.turn("b"); t.walk("b", 9, 4, [1, 6]); eq(t.hp("b"), 94);
    t.turn("c", [20]); eq(t.hp("b"), 94);
    t.turn("b"); t.turn("c", [1, 1]); t.turn("b"); t.turn("c", [1, 2]);
    eq([t.hp("b"), t.zones()], [91, []]);
  }],
  ["Верный пёс, PHB 213. Сам кусает рядом в начале хода хозяина 4к8, уходит действием", () => {
    const t = table(["faithful-hound"], { foe: { at: [6, 4], ac: 15 } });
    t.cast("faithful-hound", at(5, 4));
    t.turn("a", [9, 3, 5, 5, 5, 5]); eq(t.hp("b"), 80);
    t.turn("a", [7, 3]); eq(t.hp("b"), 80);
    t.put("b", 9, 4); t.turn("a"); t.act("faithful-hound", "Отпустить пса"); eq(t.beings(), []);
  }],
  ["Длань Бигби, PHB 222. Кулак 4к8, хватка состязанием, сжать 2к6 + 4", () => {
    const t = table(["arcane-hand"], big({ at: [8, 4], ac: 15 }));
    t.cast("arcane-hand", at(6, 4), ["кулак", 8, 2, 2, 2, 2]); eq(lost(t), 8);
    const command = (to, list) => { t.turn("a"); t.act("arcane-hand", "Управлять рукой", at(...to), list); };
    // Рука 26 Силы бросает с преимуществом против Среднего и меньшего.
    command([6, 4], ["Хватающая", 10, 15, 3]); eq(t.states("b"), ["grappled"]);
    t.turn("a"); t.act("arcane-hand-grip", "Сжать", {}, [3, 4]); eq([lost(t), t.states("b")], [19, ["grappled"]]);
    command([6, 4], ["Заслоняющая", "b"]); eq([t.states("b"), t.names("b")], [[], ["Заслонён рукой"]]);
  }],
  ["Длань Бигби, PHB 222. Силовая рука толкает на 5 футов и ещё по 5 за модификатор", () => {
    const t = table(["arcane-hand"], big({ at: [8, 4], ac: 15 }));
    t.cast("arcane-hand", at(6, 4), ["Силовая", 10, 15, 3, { x: 13, y: 2 }]); eq(t.spot("b"), [13, 2]);
  }],
  ["Длань Бигби, PHB 222. Рука появляется и ходит, даже если рядом никого", () => {
    const t = table(["arcane-hand"], big({ at: [8, 4], ac: 15 })), hand = () => { const z = t.w.state.active.find(a => a.ref === "zone:arcane-hand"); return [z.at.x, z.at.y]; };
    t.cast("arcane-hand", at(20, 20), ["Силовая"]); eq(hand(), [20, 20]);
    t.turn("a"); t.act("arcane-hand", "Управлять рукой", at(12, 20), ["кулак"]); eq([hand(), lost(t)], [[12, 20], 0]);
  }],
];
for (const [name, run] of rows) test(name, run);
