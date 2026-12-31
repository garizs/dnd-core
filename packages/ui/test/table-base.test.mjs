import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h, Fragment } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { ActButton, DeathMarks, Face, HpBar, HpRing, Pips } = await load("table/base");
const { ArtPicker, Pick, Popover, Slider, Stepper, Swatches, Switch, TableWindow, ToolButton, TwoStep } = await load("table/controls");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
const nothing = () => {};
const goblin = { id: "g", name: "Гоблин", color: "#c96" };
const exact = (current, max, temp) => ({ kind: "exact", current, max, temp });
const bite = { id: "bite", name: "Укус", art: "beastact:bite", cost: "action" };
const button = (act, props) => html(h(ActButton, { act: { ...bite, ...act }, onPick: nothing, ...props }));
/** The attribute of the outer element. */
const root = (markup, name) => markup.replace(/<link[^>]*>/g, "").match(/^<[^>]*>/)[0].match(new RegExp(` ${name}="([^"]*)"`))?.[1];

test("полоса хитов: половина уже мало, временные удлиняют её", () => {
  const bar = (health, props) => html(h(HpBar, { health, ...props }));
  assert.match(bar(exact(10, 40)), /data-low.*tb-hp-now" style="width:25%"/);
  assert.match(bar(exact(20, 40)), /data-low/);
  assert.doesNotMatch(bar(exact(21, 40)), /data-low/);
  const temp = bar(exact(30, 40, 20), { numbers: true });
  assert.match(temp, /tb-hp-now" style="width:60%".*tb-hp-temp" style="width:40%"/);
  assert.equal(text(temp), "30/40+20");
  assert.equal(root(temp, "aria-label"), "Хиты 30 из 40, временные 20");
  assert.match(bar(exact(0, 40)), /tb-hp-now" style="width:0%"/);
  assert.doesNotMatch(bar(exact(40, 40)), /tb-hp-temp/);
});

test("доля и слово не выдают чисел, без хитов нет ничего", () => {
  const share = html(h(HpBar, { health: { kind: "share", share: .5 }, numbers: true }));
  assert.equal(text(share), "");
  assert.doesNotMatch(root(share, "aria-label"), /\d/);
  assert.match(share, /width:50%/);
  const words = html(h(HpBar, { health: { kind: "words", text: "Ранен" }, numbers: true }));
  assert.equal(text(words), "Ранен");
  assert.doesNotMatch(words, /tb-hp-bar/);
  assert.equal(html(h(HpBar, {})), "");
  const ring = health => html(h(HpRing, { unit: { ...goblin, health }, size: 66 }));
  assert.equal(text(ring({ kind: "share", share: .3 })), "Г");
  assert.doesNotMatch(root(ring({ kind: "share", share: .3 }), "aria-label"), /\d/);
  assert.doesNotMatch(ring(), /tb-ring/);
  assert.equal(text(ring(exact(23, 45, 5))), "Г23+5");
  assert.match(ring(exact(23, 45, 5)), /tb-ring-temp/);
  assert.match(ring(exact(45, 45)), /--tb-now:360deg/);
});

test("до пяти точек рисуются, больше пишутся числом", () => {
  const pips = (left, max, shape) => html(h(Pips, { stock: { left, max }, label: "Ки", shape }));
  assert.deepEqual([count(pips(3, 3), /<i/g), count(pips(3, 3), /data-empty/g)], [3, 0]);
  assert.deepEqual([count(pips(0, 3), /<i/g), count(pips(0, 3), /data-empty/g)], [3, 3]);
  assert.equal(text(pips(7, 12)), "7/12");
  assert.equal(count(pips(7, 12), /<i/g), 0);
  assert.equal(count(pips(5, 5), /<i/g), 5);
  assert.equal(text(pips(6, 6)), "6/6");
  assert.equal(root(pips(2, 3), "aria-label"), "Ки: 2 из 3");
  assert.equal(root(pips(2, 3, "drop"), "data-shape"), "drop");
});

test("портрет: рисунок, буква, номер, судьба и сторона", () => {
  assert.equal(text(html(h(Face, { unit: goblin, size: 40 }))), "Г");
  assert.equal(root(html(h(Face, { unit: goblin, size: 40 })), "aria-hidden"), "true");
  assert.match(html(h(Face, { unit: { ...goblin, art: "beast:wolf" }, size: 40 })), /data-art="beast:wolf"/);
  const own = html(h(Face, { unit: { ...goblin, art: "beast:wolf", image: "/me.png" }, size: 40 }));
  assert.match(own, /<img[^>]*alt=""[^>]*src="\/me\.png"/);
  assert.doesNotMatch(own, /data-art=/);
  const named = fate => html(h(Face, { unit: { ...goblin, tag: "2", fate }, size: 40, named: true }));
  assert.equal(root(named("alive"), "aria-label"), "Гоблин 2");
  assert.equal(root(named("down"), "aria-label"), "Гоблин 2, Без сознания");
  assert.equal(root(named("dead"), "aria-label"), "Гоблин 2, Погиб");
  assert.match(named("stable"), /data-shape="yes"/);
  assert.doesNotMatch(named("down"), /data-shape="yes"/);
  const shapes = ["party", "enemy", "neutral"].map(side => html(h(Face, { unit: { ...goblin, side }, size: 40 })).match(/<path d="([^"]+)"/)[1]);
  assert.equal(new Set(shapes).size, 3);
  assert.doesNotMatch(html(h(Face, { unit: goblin, size: 40 })), /<svg/);
});

test("отметки смерти называют успехи, провалы и состояние", () => {
  const marks = html(h(DeathMarks, { death: { ok: 1, fail: 2 }, fate: "down" }));
  assert.equal(root(marks, "aria-label"), "Успехи 1, провалы 2");
  assert.equal(text(marks), "Без сознания");
  assert.deepEqual([count(marks, /data-shape="yes"/g), count(marks, /data-shape="no"/g)], [3, 3]);
  assert.equal(count(marks, /data-on/g), 3);
  assert.match(html(h(DeathMarks, { death: { ok: 3, fail: 0 }, fate: "stable" })), />Стабилен</);
  assert.match(html(h(DeathMarks, { death: { ok: 0, fail: 3 }, fate: "dead" })), />Погиб</);
});

test("недоступное действие читается вместе с причиной", () => {
  const no = button({ reason: "Нет реакции" });
  assert.equal(root(no, "aria-disabled"), "true");
  assert.match(root(no, "aria-label"), /^Укус.*Нет реакции$/);
  assert.match(root(no, "data-hint"), /Нет реакции/);
  assert.doesNotMatch(no, / disabled/);
  assert.equal(root(button(), "aria-label"), "Укус");
  assert.equal(root(button(), "aria-disabled"), undefined);
  assert.match(button({}, { disabled: true }), / disabled=""/);
  assert.equal(root(button({}, { chosen: true }), "aria-pressed"), "true");
});

test("над действием одна метка по порядку, снизу знак цены", () => {
  const spent = button({ recharge: { from: 5, ready: false } });
  assert.match(spent, /data-gone[^>]*>5–6</);
  const ready = button({ recharge: { from: 6, ready: true } });
  assert.match(ready, /data-kind="recharge"[^>]*>6</);
  assert.doesNotMatch(ready, /data-gone/);
  const all = { hits: { left: 1, max: 2 }, recharge: { from: 5, ready: true }, day: { left: 1, max: 3 }, slot: { level: 3, source: "spell", left: 1, max: 2 }, legendary: 2, mark: "×2" };
  const kinds = [["hits", "pips"], ["recharge", "recharge"], ["day", "pips"], ["slot", "slot"], ["legendary", "legendary"], ["mark", "mark"]];
  for (const [key, kind] of kinds) {
    const markup = button(all);
    assert.equal(count(markup, /tb-act-mark/g), 1, key);
    assert.match(markup, new RegExp(`data-kind="${kind}"`), key);
    delete all[key];
  }
  assert.doesNotMatch(button(all), /tb-act-mark/);
  assert.match(button({ slot: { level: 3, source: "spell", left: 1, max: 2 } }), /<b>III<\/b>/);
  assert.match(button({ mark: "×2", own: true }), /data-own/);
  assert.deepEqual(["action", "bonus", "reaction"].map(cost => button({ cost }).match(/data-shape="(\w+)"/)[1]), ["action", "bonus", "reaction"]);
  assert.equal(text(button({}, { size: 42 })), "");
});

test("кнопка со значком названа, заблокированная остаётся в порядке Tab", () => {
  const tool = props => html(h(ToolButton, { hint: "Туман", sign: "fog", ...props }));
  assert.equal(root(tool({ hotkey: "F" }), "data-hint"), "Туман · F");
  assert.equal(root(tool(), "aria-label"), "Туман");
  assert.equal(root(tool({ label: "Кисть" }), "aria-label"), "Кисть");
  assert.equal(root(tool({ children: "Слово" }), "aria-label"), undefined);
  for (const key of ["blocked", "reason"]) {
    const no = tool({ [key]: "Нет карты" });
    assert.equal(root(no, "aria-disabled"), "true");
    assert.match(root(no, "data-hint"), /Нет карты/);
    assert.doesNotMatch(no, / disabled/);
  }
  assert.doesNotMatch(html(h(TwoStep, { hint: "Удалить", ask: "Точно?", sign: "trash", onConfirm: nothing })), /data-sure|Точно/);
});

test("шаг, ползунок и выбор называют себя и свои пределы", () => {
  const step = props => html(h(Stepper, { label: "Сила", value: 5, min: 1, max: 5, onChange: nothing, ...props }));
  const buttons = markup => markup.match(/<button[^>]*>/g);
  assert.equal(root(step(), "role"), "group");
  assert.match(buttons(step())[2], /aria-label="Сила, больше"/);
  assert.match(buttons(step())[2], /aria-disabled="true"/);
  assert.doesNotMatch(buttons(step())[0], /disabled/);
  assert.match(buttons(step({ value: 1 }))[0], /aria-label="Сила, меньше".*aria-disabled="true"|aria-disabled="true".*aria-label="Сила, меньше"/);
  assert.equal(count(step({ disabled: true }), / disabled=""/g), 3);
  assert.match(step({ own: true }), /data-own/);
  assert.match(step({ show: "+3" }), />\+3</);
  assert.match(html(h(Slider, { label: "Ширина", value: 2, min: 1, max: 9, show: "2 клетки", onChange: nothing })), /<input[^>]*type="range"[^>]*aria-valuetext="2 клетки"/);
  assert.equal(root(html(h(Pick, { on: "mixed", hint: "Скрыт", onClick: nothing }, "x")), "aria-pressed"), "mixed");
  assert.match(html(h(Switch, { on: true, onChange: nothing }, "Опыт")), /role="switch"[^>]*aria-checked="true"|aria-checked="true"[^>]*role="switch"/);
  const colors = [{ value: "#a00", name: "Красный" }, { value: "#0a0", name: "Зелёный" }];
  assert.equal(count(html(h(Swatches, { label: "Цвет", colors, value: "#a00", onChange: nothing })), /aria-pressed="true"/g), 1);
  const options = [{ art: "beast:wolf", name: "Волк" }, { art: "beast:bat", name: "Мышь" }];
  const arts = html(h(ArtPicker, { label: "Рисунок", options, value: "beast:bat", onPick: nothing }));
  assert.deepEqual([...arts.matchAll(/tabindex="(-?\d)"/gi)].map(([, index]) => index), ["-1", "0"]);
});

test("окно и панель молчат, пока закрыты", () => {
  const body = { label: "Панель", title: "Окно", onClose: nothing, children: "текст" };
  for (const part of [Popover, TableWindow]) assert.equal(html(h(part, { ...body, open: false })), "");
  const window = html(h(TableWindow, { ...body, open: true, wide: true }));
  assert.match(window, /<dialog[^>]*class="sheet-dialog tb-window tb-window-wide"/);
  assert.match(window, /<div (?=[^>]*class="tb-window-body")(?=[^>]*data-ui="")[^>]*data-table="gm"[^>]*>текст</);
});

test("все слова приходят из подписей", () => {
  const marks = (words, path = "@") => typeof words === "string" ? path : typeof words === "function" ? () => path
    : Object.fromEntries(Object.entries(words).map(([key, value]) => [key, marks(value, path + key)]));
  const unit = { ...goblin, name: "Goblin", health: exact(5, 10, 3), side: "enemy", fate: "down", tag: "2" };
  const acts = [{ hits: { left: 1, max: 2 } }, { recharge: { from: 5, ready: false } }, { day: { left: 1, max: 9 } }, { slot: { level: 2, source: "spell", left: 1, max: 2 } }, { legendary: 2 }, { mark: "x2", own: true }, { cost: "bonus" }, { cost: "free" }];
  const markup = html(h(LabelsContext.Provider, { value: marks(russian) }, h(TableRoot, { labels: marks(tableRussian) }, h(Fragment, null,
    h(Face, { unit, size: 40, named: true }), h(HpRing, { unit, size: 60 }), h(HpBar, { health: unit.health, numbers: true }), h(HpBar, { health: { kind: "share", share: 1 } }),
    h(Pips, { stock: { left: 1, max: 2 }, label: "x" }), ["down", "stable", "dead"].map(fate => h(DeathMarks, { key: fate, death: { ok: 1, fail: 1 }, fate })),
    acts.map((act, i) => h(ActButton, { key: i, act: { ...bite, name: "Bite", ...act }, onPick: nothing })),
    h(ToolButton, { hint: "x", sign: "eye", blocked: "y" }), h(TwoStep, { hint: "x", ask: "y", sign: "trash", onConfirm: nothing }),
    h(Stepper, { label: "x", value: 1, min: 0, max: 2, own: true, onChange: nothing }), h(Slider, { label: "x", value: 1, min: 0, max: 2, show: "1", onChange: nothing }),
    h(Swatches, { label: "x", colors: [{ value: "red", name: "r" }], value: "red", onChange: nothing }), h(ArtPicker, { label: "x", options: [{ art: "beast:bat", name: "b" }], onPick: nothing }),
    h(TableWindow, { open: true, title: "x", onClose: nothing, children: "y" }), h(Popover, { open: true, label: "x", onClose: nothing, children: "y" })))));
  assert.doesNotMatch(markup, /[А-Яа-яЁё]/);
  assert.match(markup, /@basefatedown/);
});
