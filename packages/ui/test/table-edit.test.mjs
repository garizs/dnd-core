import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h, Fragment } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { ConditionPicker, DamageTypePicker, QuickEditor } = await load("table/QuickEditor");
const { AskCheck, DecisionQueue, MusterPanel } = await load("table/GmPanels");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const nothing = () => {};
const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
/** Opening tags of all buttons, or of the one with the mark. */
const buttons = markup => markup.match(/<button[^>]*>/g) ?? [];
const button = (markup, mark) => buttons(markup).find(tag => tag.includes(mark));
const value = (tag, name) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1];

const wolf = { id: "w1", name: "Лютый волк", color: "#c96", ac: 14 };
const pack = length => Array.from({ length }, (_, i) => ({ ...wolf, id: "w" + i, tag: String(i + 1) }));
const conditions = [{ id: "prone", art: "condition:prone", name: "Сбит с ног", on: false }];
const saves = ["СИЛ", "ЛОВ", "ТЕЛ", "ИНТ", "МДР", "ХАР"].map((name, i) => ({ id: "a" + i, name, value: i - 2 }));
const quick = props => html(h(QuickEditor, {
  units: [wolf], amount: "", onAmount: nothing, half: false, onHalf: nothing, type: null, onType: nothing, onApply: nothing,
  conditions: { conditions, onChange: nothing }, saves, onSave: nothing, flags: {}, onFlag: nothing, ...props,
}));
const locked = (markup, part) => value(button(markup, `data-part="${part}"`), "aria-disabled") === "true";

test("у одной фигуры имя и КД, у нескольких портреты и число", () => {
  const one = quick();
  assert.match(one, /Лютый волк/);
  assert.match(one, /data-part="ac"[^>]*>.*?14</);
  assert.equal(count(one, /class="tb-face"/g), 0);
  const five = quick({ units: pack(5) });
  assert.equal(count(five, /class="tb-face"/g), 5);
  assert.doesNotMatch(five, /tb-quick-name|data-part="ac"/);
  assert.match(quick({ units: pack(12) }), /data-part="count">12</);
});

test("без числа урон, лечение и временные заперты, ноль снимает временные", () => {
  const state = markup => ["damage", "heal", "temp"].map(part => locked(markup, part));
  assert.deepEqual(state(quick()), [true, true, true]);
  assert.deepEqual(state(quick({ amount: "12" })), [false, false, false]);
  assert.deepEqual(state(quick({ amount: "0" })), [true, true, false]);
  const no = quick({ amount: "12", blocked: "Нет связи", onRemove: nothing, flags: { reaction: true } });
  assert.deepEqual(state(no), [true, true, true]);
  for (const mark of ['data-part="remove"', 'data-id="reaction"', 'data-id="a0"', 'aria-label="Сбит с ног"']) assert.match(button(no, mark), /aria-disabled="true".*Нет связи|Нет связи.*aria-disabled="true"/, mark);
  assert.equal(value(button(quick({ amount: "1" }), 'data-part="heal"'), "aria-keyshortcuts"), "Shift+Enter");
});

test("тип урона по умолчанию не выбран, защита названа словом", () => {
  const none = quick();
  const types = none.match(/class="tb-edit-types".*?<\/div>/)[0];
  assert.equal(buttons(types).length, 14);
  assert.equal(count(types, /aria-pressed="true"/g), 1);
  assert.match(button(types, 'aria-label="без типа"'), /aria-pressed="true"/);
  const guarded = html(h(DamageTypePicker, { value: "fire", onChange: nothing, guards: { fire: "immune", cold: "weak", acid: "resist" } }));
  for (const name of ["огонь, иммунитет", "холод, уязвимость", "кислота, сопротивление", "яд"]) assert.ok(button(guarded, `aria-label="${name}"`), name);
  assert.match(guarded, /½/);
  assert.match(guarded, /×2/);
  assert.equal(buttons(guarded).length, 13);
});

test("состояния: часть, ступень, источник и срок, причина", () => {
  const picker = (view, props) => html(h(ConditionPicker, { conditions: [{ ...conditions[0], ...view }], onChange: nothing, ...props }));
  assert.equal(value(buttons(picker({ on: "mixed" }))[0], "aria-pressed"), "mixed");
  assert.doesNotMatch(picker({ on: "mixed" }), /tb-edit-on/);
  assert.match(picker({ on: true }), /tb-edit-on/);
  const tired = { id: "x", name: "Истощение", on: true, level: { value: 3, max: 6 } };
  assert.equal(value(buttons(picker(tired))[0], "aria-label"), "Истощение, ступень 3");
  assert.match(picker(tired), /tb-cond-level">3</);
  assert.equal(value(buttons(picker({ ...tired, on: false, level: { value: 0, max: 6 } }))[0], "aria-label"), "Истощение");
  const lists = { sources: [{ id: "m", name: "Мира" }], terms: [{ id: "end", name: "до конца хода цели" }] };
  assert.equal(value(buttons(picker({ on: true, source: "m", term: "end" }, lists))[0], "data-hint"), "Сбит с ног · Мира · до конца хода цели");
  const immune = buttons(picker({ blocked: "Иммунитет" }))[0];
  assert.match(immune, /Иммунитет/);
  assert.equal(value(immune, "aria-disabled"), undefined);
  assert.equal(value(buttons(picker({}))[0], "aria-haspopup"), undefined);
  assert.equal(value(buttons(picker({}, lists))[0], "aria-haspopup"), "dialog");
});

test("флаги, сторона и спасброски: нет ключа, нет кнопки", () => {
  const some = quick({ flags: { visible: "mixed", auto: false }, side: "enemy", onSide: nothing });
  assert.equal(button(some, 'data-id="inspired"'), undefined);
  assert.equal(value(button(some, 'data-id="visible"'), "aria-pressed"), "mixed");
  assert.equal(value(button(some, 'data-id="auto"'), "aria-label"), "Вслед: спросить игрока");
  assert.equal(value(button(some, 'data-id="enemy"'), "aria-pressed"), "true");
  assert.equal(count(some.match(/aria-label="Сторона".*?<\/span>/)[0], /aria-pressed="true"/g), 1);
  assert.match(quick({ flags: { inspired: true } }), /aria-label="Вдохновение"/);
  assert.equal(count(quick(), /data-mechanic="modifier"/g), 6);
  assert.equal(count(quick({ units: pack(2) }), /data-art="die:D20"/g), 6);
  assert.match(value(button(quick({ savesAsk: true }), 'data-id="a1"'), "data-hint"), /Попросить у игрока/);
  assert.equal(button(quick(), 'data-part="exact"'), undefined);
  assert.ok(button(quick({ onExact: nothing }), 'data-part="exact"'));
  assert.equal(button(quick({ onExact: nothing, units: pack(2) }), 'data-part="exact"'), undefined);
});

const heroes = [{ id: "a", name: "Мира", color: "#7bf" }, { id: "b", name: "Торвин", color: "#fb7" }, { id: "c", name: "Лиа", color: "#7f7" }];
const muster = (states, props) => html(h(MusterPanel, {
  heroes: heroes.map((unit, i) => ({ ...unit, state: states[i], ...(states[i] === "ready" ? { d20: 12, total: 15 } : {}) })),
  onPlace: nothing, onRoll: nothing, onTotal: nothing, onCancel: nothing, onStart: nothing, ...props,
}));

test("расстановка ждёт неготовых и начинает сразу, когда готовы все", () => {
  const two = muster(["ready", "ready", "roll"]);
  assert.match(text(two), /Ждём: 1/);
  assert.doesNotMatch(text(two), /Начать бой/);
  assert.equal(count(two, /aria-label="Готов"/g), 2);
  assert.ok(button(two, 'aria-label="Бросить инициативу за игрока. Лиа"'));
  assert.ok(button(two, 'aria-label="Поставить за игрока. Мира"'));
  assert.equal(count(two, /data-part="roll"/g), 1);
  assert.equal(count(two, /data-part="write"/g), 3);
  const all = muster(["ready", "ready", "ready"], { placing: "b" });
  assert.match(text(all), /Начать бой/);
  assert.doesNotMatch(text(all), /Ждём/);
  assert.equal(count(all, /aria-pressed="true"/g), 1);
});

const skills = [{ id: "stealth", name: "Скрытность", group: "Ловкость" }, { id: "athletics", name: "Атлетика", group: "Сила" }, { id: "acrobatics", name: "Акробатика", group: "Ловкость" }];
test("просьба: сначала все герои, без героев навыки заперты", () => {
  const ask = list => html(h(AskCheck, { heroes: list, skills, onAsk: nothing, onClose: nothing }));
  const some = ask(heroes), none = ask([]);
  assert.equal(count(some, /class="tb-tool tb-edit-who"[^>]*aria-pressed="true"/g), 3);
  assert.match(some, /Без Сл/);
  assert.equal(count(some, /role="group" aria-label="Ловкость"/g), 1);
  const skill = markup => buttons(markup).filter(tag => tag.includes("tb-skill"));
  assert.ok(skill(some).every(tag => !tag.includes("aria-disabled")));
  assert.equal(skill(none).length, 3);
  assert.ok(skill(none).every(tag => tag.includes('aria-disabled="true"')));
});

const decision = (id, since) => ({ id, who: heroes[0], title: "Туман " + id, targets: heroes.slice(1), price: "1 заряд", note: "Решает мастер", since, choices: [{ id: "yes", name: "Принято", tone: "yes" }, { id: "no", name: "Отклонить", tone: "no" }] });
test("решения: старое сверху и раскрыто, пусто значит ничего", () => {
  const queue = props => html(h(DecisionQueue, { items: [], onChoose: nothing, ...props }));
  assert.equal(queue(), "");
  const three = queue({ items: [decision("c", 3000), decision("a", 1000), decision("b", 2000)], now: 95_000 });
  assert.deepEqual([...three.matchAll(/<b>Туман (\w)<\/b>/g)].map(([, id]) => id), ["a", "b", "c"]);
  assert.match(three, /data-part="count"[^>]*>3</);
  assert.equal(count(three, /data-open/g), 1);
  assert.match(three, /<li data-id="a" data-open=""/);
  assert.equal(count(three, /Принято/g), 1);
  assert.match(three, /<time>1 мин<\/time>/);
  assert.doesNotMatch(queue({ items: [decision("a", 1)] }), /<time/);
});

test("все слова приходят из подписей", () => {
  const marks = (words, path = "@") => typeof words === "string" ? path : typeof words === "function" ? () => path
    : Object.fromEntries(Object.entries(words).map(([key, item]) => [key, marks(item, path + key)]));
  const plain = unit => ({ ...unit, name: "Name" }), all = heroes.map(plain), unit = { ...plain(wolf), health: { kind: "exact", current: 5, max: 9 } };
  const markup = html(h(LabelsContext.Provider, { value: marks(russian) }, h(TableRoot, { labels: marks(tableRussian) }, h(Fragment, null,
    h(QuickEditor, {
      units: [unit], amount: "", onAmount: nothing, half: true, onHalf: nothing, type: "fire", onType: nothing, onApply: nothing, guards: { fire: "immune" }, savesAsk: true,
      conditions: { conditions: [{ ...conditions[0], name: "x", on: true, level: { value: 1, max: 6 } }], onChange: nothing }, saves: [{ id: "a", name: "x", value: 1 }], onSave: nothing,
      flags: { visible: true, health: true, reaction: true, auto: true, inspired: true, defeated: true }, onFlag: nothing, side: "party", onSide: nothing, onOpen: nothing, onBody: nothing, onRemove: nothing, onExact: nothing,
    }),
    h(MusterPanel, { heroes: all.map((hero, i) => ({ ...hero, state: ["place", "roll", "ready"][i], ...(i > 1 ? { d20: 3, total: 4 } : {}) })), onPlace: nothing, onRoll: nothing, onTotal: nothing, onCancel: nothing, onStart: nothing }),
    h(AskCheck, { heroes: all, skills: [{ id: "s", name: "x" }], onAsk: nothing, onClose: nothing }),
    h(DecisionQueue, { items: [{ ...decision("a", 1), who: all[0], targets: all, title: "x", price: "1", note: "x", choices: [{ id: "y", name: "x" }] }], now: 5000, onChoose: nothing, onOpen: nothing })))));
  assert.doesNotMatch(markup, /[А-Яа-яЁё]/);
  assert.match(markup, /@editquick/);
});

test("карточка решения: портрет виновника, глаз, «Вручную», подробности по нажатию", () => {
  const face = { id: "m", name: "Мира", color: "#fff" }, wolf = { id: "w", name: "Волк", color: "#f00" };
  const markup = html(h(DecisionQueue, { onChoose: nothing, now: 1, items: [{ ...decision("a", 1), who: face, by: wolf, targets: [{ ...face, unseen: "Игроки не видят" }], hidden: { hint: "Видите только вы" },
    manual: true, warnings: ["Огр: дальше 30 фт"], details: ["Правило целиком"], choices: [{ id: "x", name: "Снять", hidden: "Игрок об этом не знает" }] }] }));
  for (const words of ["От кого: Волк", "Видите только вы", "Игроки не видят", "Игрок об этом не знает", "Огр: дальше 30 фт", "Вручную"]) assert.ok(markup.includes(words), words);
  assert.doesNotMatch(markup, /Правило целиком/);
  assert.match(button(markup, 'data-part="info"'), /aria-expanded="false"/);
});

test("крит спрашивают только там, где он что-то меняет", () => {
  const quick = props => html(h(QuickEditor, { units: [wolf], amount: "5", onAmount: nothing, half: false, onHalf: nothing, type: null, onType: nothing, onApply: nothing,
    conditions: { conditions: [], onChange: nothing }, saves: [], onSave: nothing, flags: {}, onFlag: nothing, ...props }));
  assert.doesNotMatch(quick({}), /data-part="critical"/);
  assert.match(quick({ critical: true, onCritical: nothing }).match(/<button[^>]*data-part="critical"[^>]*>/)?.[0] ?? "", /aria-checked="true"/);
});
