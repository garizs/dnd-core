// Длящееся: что движется за хозяином и по приказу, что исчезает на расстоянии, что снимает рассеивание, кого переносит.
import test from "node:test";
import assert from "node:assert/strict";
import { table, ball, bow, box, mob } from "./engine-magic.js";
const eq = assert.deepEqual;
const far = (x, y, more) => ({ foe: { at: [x, y], ...more }, hero: { items: [bow] } });
const same = (n, face) => Array(n).fill(face);
const at = (x, y) => ({ point: { x, y } });
const where = t => { const z = t.zone(); return z && [z.at.x, z.at.y]; };

const rows = [
  ["Метка охотника и Сглаз, PHB 239 и 275. Кто бы ни добил цель, новую на своём следующем ходу метит заклинатель", () => {
    for (const id of ["hunters-mark", "hex"]) for (const killer of ["a", "c", "мастер"]) {
      const t = table([id], { foe: { hp: 5 }, friend: { at: [3, 5] }, more: [mob("goblin", "d", 8, 4, "foe", { hp: 50 })] }), say = id + ", добил " + killer;
      t.cast(id, { targets: ["b"] }, id === "hex" ? ["Сил"] : []);
      if (killer === "мастер") t.hurt("b", 5); else { if (killer === "c") t.turn("c"); t.hit(killer, "b", [15, ...(killer === "a" ? [6, 6] : [6])]); }
      eq(t.w.state.active.filter(a => a.bearer === "c").map(a => a.ref), [], say + ": на союзнике следа нет");
      t.turn("a"); eq([t.focus(), t.offers(id + "-transfer", "Перенести"), t.offers(id + "-transfer", "Перенести", "c")], [true, true, false], say);
      t.act(id + "-transfer", "Перенести", { targets: ["d"] }); eq(t.names("d"), [id === "hex" ? "Сглаз" : "Добыча"], say);
      t.turn("a"); eq(t.offers(id + "-transfer", "Перенести"), false, say + ": второй раз не переносят");
    }
  }],
  ["Метка охотника, PHB 239. Концентрация прервана до своего хода: переносить уже нечего", () => {
    const t = table(["hunters-mark"], { foe: { hp: 5 }, more: [mob("goblin", "d", 8, 4, "foe", { hp: 50 })] });
    t.cast("hunters-mark", { targets: ["b"] }); t.hurt("b", 5);
    t.run({ type: "dropFocus", actor: "a" }); eq(t.w.state.active, []);
    t.turn("a"); eq(t.offers("hunters-mark-transfer", "Перенести"), false);
  }],
  ["Тензеров парящий диск, PHB 283. Стоит до 20 футов, дальше едет следом", () => {
    const t = table(["floating-disk"], { ...far(12, 8), hero: { speed: { walk: 60 } } });
    t.cast("floating-disk", at(3, 4));
    t.walk("a", 6, 4); eq(where(t), [3, 4]);
    t.walk("a", 9, 4); eq(where(t), [5, 4]);
  }],
  ["Волшебная рука, PHB 215. Одна на хозяина, гаснет дальше 30 футов, шаг и роспуск за действие", () => {
    const t = table(["mage-hand"], far(12, 8));
    t.cast("mage-hand", at(8, 4)); t.turn("a");
    t.cast("mage-hand", at(7, 4)); eq([t.zones().length, where(t)], [1, [7, 4]]);
    t.noAct("mage-hand", "Убрать руку");
    t.turn("a"); t.walk("a", 1, 4); eq(where(t), [7, 4]);
    t.walk("a", 0, 4); eq(t.zones(), []);
  }],
  ["Невидимый слуга, PHB 243. Без концентрации, 15 футов бонусным действием, дальше 60 футов исчезает", () => {
    const t = table(["unseen-servant"], far(12, 8));
    t.cast("unseen-servant", at(5, 4));
    const [id] = t.beings();
    eq([t.ac(id), t.hp(id), t.focus()], [10, 1, false]);
    t.act("unseen-servant", "Приказать", {}, [{ x: 8, y: 4 }]);
    eq(t.spot(id), [8, 4]);
    t.noAct("unseen-servant", "Приказать");
    t.turn("a"); t.hurt(id, 1);
    eq(t.beings(), []);
  }],
  ["Магический глаз, PHB 236. Летит действием на 30 футов", () => {
    const t = table(["arcane-eye"], far(14, 4));
    t.cast("arcane-eye", at(8, 4)); t.turn("a");
    const [id] = t.beings();
    t.act("arcane-eye", "Передвинуть глаз", at(6, 8));
    eq([t.spot(id), t.left().action], [[6, 8], 0]);
  }],
  ["Власть над ветрами, XGE 147. Против сильного ветра фут за два, выстрел с помехой, смена действием", () => {
    const t = table(["control-winds"], far(10, 4, { ac: 12 }));
    t.cast("control-winds", { area: box(2, 4, 100) }, ["Сильный", "Влево"]);
    t.walk("a", 3, 4); eq(t.unit("a").turn.moved, 10);
    t.walk("a", 2, 4); eq(t.unit("a").turn.moved, 15);
    t.turn("a"); t.hit("a", "b", [20, 2]); eq(t.hp("b"), 100);
    t.turn("a"); t.act("control-winds", "Изменить ветер", {}, ["Нисходящий"]);
    eq(t.zones(), ["Власть над ветрами", "Нисходящий поток"]);
    t.turn("b"); eq(t.states("b"), []);
  }],
  ["Паутина, PHB 255. В начале хода, вырваться Силой, снаружи свободен", () => {
    const t = table(["web"], far(6, 4));
    t.cast("web", { area: box(5, 4, 20) });
    eq(t.states("b"), []);
    t.turn("b", [12]); eq([t.states("b"), t.speed("b")], [["restrained"], 0]);
    t.act("Опутан паутиной", undefined, {}, [15], "b"); eq(t.states("b"), ["restrained"]);
    t.turn("b"); eq(t.states("b"), ["restrained"]);
    t.act("Опутан паутиной", undefined, {}, [16], "b"); eq(t.states("b"), []);
    t.turn("b", [1]); t.put("b", 3, 4); eq(t.states("b"), []);
  }],
  ["Паутина без опоры, PHB 255. Опадает в начале хода заклинателя вместе с концентрацией", () => {
    const t = table(["web"], far(6, 4));
    t.cast("web", { part: 2, area: box(5, 4, 20) });
    t.turn("b", [1]); eq(t.states("b"), ["restrained"]);
    t.turn("a"); eq([t.states("b"), t.zones(), t.focus()], [[], [], false]);
  }],
  ["Паутина горит, PHB 255. Клетка 2к4 в начале хода, через раунд сгорает одна", () => {
    const t = table(["web", "fire-bolt"], far(6, 4, { ac: 5 }));
    t.cast("web", { area: box(5, 4, 20) }); t.put("b", 12, 4); t.turn("a");
    t.cast("fire-bolt", { targets: ["b"] }, [1]);
    const { x, y } = t.zone("Горящая паутина").area.cells[0];
    t.put("b", x, y); t.turn("b", [20, 3, 4]);
    eq([t.hp("b"), t.zones()], [93, ["Паутина", "Горящая паутина"]]);
    t.turn("a");
    eq([t.zones(), t.zone().gaps], [["Паутина"], [{ x, y }]]);
  }],
  ["Духовные стражи, PHB 224. 15 футов, скорость вдвое, круг 4 даёт кость, накрыть хозяином — не вход", () => {
    const t = table(["spirit-guardians"], far(9, 4));
    t.cast("spirit-guardians", { slot: 4, spare: ["c"] });
    eq([t.speed("c"), t.speed("b")], [30, 30]);
    t.turn("b"); t.walk("b", 5, 4, [10, 4, 5, 6, 3]);
    eq([t.hp("b"), t.speed("b")], [82, 15]);
    t.turn("b", [20, 4, 5, 6, 3]); eq(t.hp("b"), 73);
    t.put("b", 7, 4); t.turn("a"); t.walk("a", 4, 4);
    eq([t.hp("b"), t.speed("b")], [73, 15]);
  }],
  ["Лунный луч, PHB 235. Приказ на 60 футов действием, наезд урона не наносит", () => {
    const t = table(["moonbeam"], far(9, 4));
    t.cast("moonbeam", { area: ball(7, 4, 5, "cylinder") });
    t.noAct("moonbeam", "Переместить", at(9, 4));
    t.turn("a"); t.act("moonbeam", "Переместить", at(9, 4));
    eq([where(t), t.hp("b"), t.left().action], [[9, 4], 100, 0]);
    t.turn("b", [1, 5, 5]); eq(t.hp("b"), 90);
  }],
  ["Божественное оружие, PHB 212. Удар сразу и по приказу бонусным, новое убирает прежнее", () => {
    const t = table(["spiritual-weapon"], far(6, 4, { ac: 12 }));
    t.cast("spiritual-weapon", at(5, 4), ["b", 12, 5]); eq([t.hp("b"), t.left().bonus], [91, 0]);
    t.noAct("spiritual-weapon", "Переместить", at(5, 3));
    t.put("b", 8, 4); t.turn("a");
    t.act("spiritual-weapon", "Переместить", at(7, 3), ["b", 10, 1]);
    eq([t.hp("b"), where(t)], [86, [7, 3]]);
    t.turn("a"); t.cast("spiritual-weapon", at(3, 3)); eq([t.zones().length, where(t)], [1, [3, 3]]);
  }],
  ["Страж веры, PHB 212. Первый вход за ход 20, успех половина, исчезает на 60", () => {
    const t = table(["guardian-of-faith"], far(12, 4));
    t.cast("guardian-of-faith", at(7, 4));
    for (const [face, hp] of [[20, 90], [20, 80], [1, 60], [1, 40]]) {
      t.put("b", 12, 4); t.turn("b"); t.walk("b", 10, 4, [face]); eq(t.hp("b"), hp);
    }
    eq(t.zones(), []);
  }],
  ["Громовой шаг, XGE 151. Спутник только согласный и рядом, гром вокруг места ухода", () => {
    const t = table(["thunder-step"], { foe: { at: [3, 4] }, friend: { at: [1, 4] } });
    t.cast("thunder-step", { ...at(12, 4), slot: 4 }, [[], 1, 1, 5, 5, 5, 5]);
    eq([t.spot("a"), t.hp("b"), t.hp("c")], [[12, 4], 80, 40]);
  }],
  ["Удар стального ветра, XGE 166. До пяти целей, 6к10, встаёт рядом с любой", () => {
    const t = table(["steel-wind-strike"], { foe: { at: [4, 4], ac: 15 }, more: [mob("goblin", "d", 7, 4, "foe", { hp: 60 }), mob("goblin", "e", 7, 8, "foe", { hp: 60 })] });
    t.cast("steel-wind-strike", { targets: ["b", "d", "e"] }, [15, ...same(6, 5), 15, ...same(6, 5), 2, "Перенестись", { x: 8, y: 8 }]);
    eq([t.hp("b"), t.hp("d"), t.hp("e"), t.spot("a")], [70, 30, 60, [8, 8]]);
  }],
  ["Рассеивание магии, PHB 273. Не выше ячейки само, выше — 10 + круг", () => {
    for (const [slot, list, left] of [[1, [], []], [4, [10], []], [4, [9], ["Благословение"]]]) {
      const t = table(["bless", "dispel-magic"], { friend: { known: ["spell:dispel-magic"], at: [2, 5] } });
      t.cast("bless", { targets: ["c"], slot });
      t.turn("c"); t.cast("dispel-magic", { targets: ["c"] }, list, "c");
      eq(t.names("c"), left);
    }
  }],
  ["Рассеивание указанной клетки снимает место, PHB 273", () => {
    const t = table(["web", "dispel-magic"], far(12, 8));
    t.cast("web", { area: box(6, 6, 20) }); t.turn("a");
    t.cast("dispel-magic", at(6, 6)); eq([t.zones(), t.focus()], [[], false]);
  }],
  ["Возрождение, PHB 215. Умерший за минуту встаёт с одним хитом, живого не трогает", () => {
    const t = table(["revivify"], { friend: { at: [2, 5] } });
    t.noCast("revivify", { targets: ["c"] });
    t.hurt("c", 200); assert.ok(t.unit("c").dead);
    t.cast("revivify", { targets: ["c"] }); eq([!!t.unit("c").dead, t.hp("c")], [false, 1]);
  }],
  ["Движение почвы, PHB 221. Участок до 40 футов по выбору, меняется через 10 минут", () => {
    const t = table(["move-earth"], { ...far(14, 4), map: { terrain: () => ["ground", "earth"] } });
    t.cast("move-earth", { point: { x: 6, y: 4 }, size: 20 });
    eq([t.zones(), t.focus()], [[], true]);
  }],
];
for (const [name, run] of rows) test(name, run);
