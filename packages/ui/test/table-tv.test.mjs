import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { TvFrame, TvNow, TvPlace, TvTurn } = await load("table/TvParts");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
const hero = { id: "h", name: "Норн", color: "#e0a55a", art: "badge:monk", side: "party" };
const wolf = { id: "w", name: "Лютый волк", tag: "2", color: "#d08a5a", art: "beast:dire-wolf", side: "enemy" };
const d20 = (v, dropped) => ({ d: 20, v, dropped });
const now = event => html(h(TvNow, { event: { id: "e", title: "Укус", art: "beastact:bite", who: wolf, target: hero, ...event } }));
const dice = markup => count(markup, /data-mechanic="rolled-die"/g);
const part = (markup, name) => count(markup, new RegExp(`data-part="${name}"`, "g"));

test("удар врага: итог, исход и урон без единой кости", () => {
  const markup = now({ total: 18, outcome: "hit", damage: [{ amount: 9, type: "piercing" }] });
  assert.equal(dice(markup), 0);
  assert.doesNotMatch(markup, /dice-row|die:/);
  assert.match(text(markup), /18.*Попал.*9/);
  assert.match(markup, /aria-label="Итог 18"/);
  assert.match(markup, /aria-label="Урон 9, колющий"/);
  assert.match(markup, /data-art="damage:piercing"/);
  assert.match(markup, /aria-live="polite"/);
});

test("крит врага: слово вместо итога, спасбросок врага: только исход", () => {
  const crit = now({ outcome: "crit", damage: [{ amount: 14, type: "piercing" }] });
  assert.equal(part(crit, "total"), 0);
  assert.match(text(crit), /Крит/);
  // The number of the copy stands on the portrait.
  assert.deepEqual(text(crit).match(/\d+/g), ["2", "14"]);
  const save = now({ who: hero, target: wolf, outcome: "fail" });
  assert.match(text(save), /Не устоял/);
  assert.deepEqual(text(save).match(/\d+/g), ["2"]);
});

test("своё слово исхода вместо обычного", () => {
  const markup = now({ who: wolf, outcome: "fail", word: "Не вышло" });
  assert.match(text(markup), /Не вышло/);
  assert.doesNotMatch(text(markup), /Не устоял/);
  assert.match(markup, /data-outcome="fail"/);
});

test("удар героя с преимуществом: две к20, одна отброшена", () => {
  const markup = now({ who: hero, target: wolf, d20: [d20(18), d20(7, true)], total: 23, outcome: "hit" });
  assert.equal(dice(markup), 2);
  assert.equal(count(markup, /class="die [^"]*\bdropped\b/g), 1);
});

test("итог и слово ждут, пока кость не остановится", () => {
  const rolling = (markup, group) => markup.match(new RegExp(`<div[^>]*data-part="${group}"[^>]*>`))[0].includes("data-rolling");
  const roll = now({ who: hero, target: wolf, d20: [d20(7)], total: 13, outcome: "miss" });
  assert.equal(rolling(roll, "check"), true);
  assert.match(roll, /data-state="rolling"/);
  const hurt = now({ who: hero, target: wolf, total: 23, outcome: "hit", dice: [{ d: 6, v: 5 }], damage: [{ amount: 8 }] });
  assert.deepEqual([rolling(hurt, "check"), rolling(hurt, "effect")], [false, true]);
  // An enemy has no dice to wait for, an undone action throws none.
  assert.equal(rolling(now({ total: 18, outcome: "hit" }), "check"), false);
  assert.equal(rolling(now({ d20: [d20(7)], total: 13, undone: true }), "check"), false);
});

test("костей больше восьми: восемь и остаток числом", () => {
  const many = Array.from({ length: 14 }, (_, i) => ({ d: 6, v: i % 6 + 1, type: "fire" }));
  const markup = now({ who: hero, targets: 6, target: undefined, dice: many, damage: [{ amount: 45, type: "fire" }] });
  assert.equal(dice(markup), 8);
  assert.match(text(markup), /ещё 6/);
  assert.match(markup, /aria-label="Целей: 6"/);
  assert.equal(part(markup, "target"), 0);
  const eight = now({ who: hero, dice: many.slice(0, 8) });
  assert.equal(dice(eight), 8);
  assert.equal(part(eight, "more"), 0);
});

test("отменено и ожидание", () => {
  const event = { who: hero, target: wolf, d20: [d20(16)], total: 21, outcome: "hit", damage: [{ amount: 8 }] };
  const undone = now({ ...event, undone: true });
  assert.match(undone, /data-undone="true"/);
  assert.match(text(undone), /Отменено/);
  assert.equal(part(undone, "outcome"), 0);
  // Nothing is thrown again to be taken back.
  assert.match(undone, /data-state="landed"/);
  const waiting = now({ ...event, damage: undefined, waiting: true });
  assert.match(waiting, /aria-label="Ждём ответа">…</);
  assert.equal(part(waiting, "outcome"), 0);
});

test("без проверки и урона нет пустых мест", () => {
  const markup = now({ target: undefined });
  assert.equal(part(markup, "check") + part(markup, "effect") + part(markup, "target"), 0);
  assert.doesNotMatch(text(markup), /▸/);
  const own = now({ who: hero, target: hero, heal: 7, temp: 5 });
  assert.equal(part(own, "target"), 0);
  assert.match(own, /aria-label="Лечение 7"/);
  assert.match(own, /aria-label="Временные хиты 5"/);
});

test("расстановка: что делает герой и число", () => {
  const heroes = [{ ...hero, id: "a", state: "place" }, { ...hero, id: "b", state: "roll" }, { ...hero, id: "c", state: "ready", total: 17 }, { ...hero, id: "d", state: "ready" }];
  const markup = html(h(TvPlace, { heroes }));
  assert.equal(text(markup), "Норнвыбирает место" + "Норнбросает" + "Норн17" + "Норнготов");
  // A number that came too early stays out of sight.
  assert.doesNotMatch(html(h(TvPlace, { heroes: [{ ...hero, state: "roll", total: 17 }] })), /17/);
});

test("имена в ряду одного размера: длинному слову дают место, потом сжимают, но не мельче 32", () => {
  const row = (name, n) => html(h(TvPlace, { heroes: Array.from({ length: n }, (_, i) => ({ ...hero, id: String(i), name: i ? "Норн" : name, state: "place" })) })).match(/--tb-cell:(\d+)px;--tb-name:(\d+)px/).slice(1).map(Number);
  assert.deepEqual(row("Норн", 3), [300, 38]);
  // The name goes to the next line after its hyphen: the longest part of it is what has to fit.
  assert.deepEqual(row("Аделаида Златопольская-Воронцова", 3), [330, 38]);
  assert.deepEqual(row("Норн", 8), [207, 38]);
  assert.ok(row("Эльдрамир", 8)[1] < 38);
  assert.equal(row("Златокудрейший-Непобедимый", 8)[1], 32);
});

test("ход: отметки только у лежащего, ход мастера без портрета", () => {
  const death = { ok: 1, fail: 2 };
  assert.match(html(h(TvTurn, { unit: { ...hero, fate: "down" }, death, title: "Норн" })), /class="tb-death"[^>]*data-size="tv"/);
  assert.doesNotMatch(html(h(TvTurn, { unit: { ...hero, fate: "alive" }, death, title: "Норн" })), /tb-death/);
  const master = html(h(TvTurn, { unit: { id: "secret", name: "", color: "" }, title: "Ход мастера" }));
  assert.doesNotMatch(master, /tb-face/);
  assert.equal(text(master), "Ход мастера");
});

test("кадр: плашка и последнее слово только когда пришли", () => {
  const frame = props => html(h(TvFrame, { map: "карта", top: "очередь", bottom: "действие", "data-testid": "tv", ...props }));
  const plain = frame();
  assert.equal(text(plain), "картаочередьдействие");
  assert.equal(part(plain, "banner") + part(plain, "end"), 0);
  assert.match(plain, /^<div data-testid="tv" class="tb-tv">/);
  assert.equal(text(frame({ banner: "Подкрепление" })), "картаочередьдействиеПодкрепление");
  assert.equal(text(frame({ banner: "Подкрепление", end: "Победа" })), "картаочередьПобеда");
});

test("название сцены: своя полоса над картой, без названия полосы нет", () => {
  const frame = title => html(h(TvFrame, { map: "карта", title, top: h(TvPlace, { heroes: [{ ...hero, state: "place" }] }) }));
  const named = frame("Мельница");
  assert.match(named, /<div class="tb-tv" data-titled="">/);
  assert.match(named, /<header[^>]*data-part="title"><h1[^>]*>Мельница<\/h1><\/header>/);
  assert.equal(named.split("Мельница").length, 2);
  assert.equal(part(frame(""), "title") + part(frame(undefined), "title"), 0);
  assert.doesNotMatch(frame(""), /data-titled/);
});

test("на экране нечего нажимать, русские слова только из подписей", () => {
  const marked = value => typeof value === "function" ? () => "@" : typeof value === "string" ? "@" : Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, marked(inner)]));
  const plain = { id: "x", name: "Ann", color: "#fff", art: "badge:monk" }, death = { ok: 0, fail: 0 };
  const event = { id: "e", title: "Bite", who: plain, targets: 3, d20: [d20(1)], dice: Array.from({ length: 9 }, () => ({ d: 6, v: 2 })), total: 4, outcome: "miss", damage: [{ amount: 1 }, { amount: 2, type: "fire" }], heal: 1, temp: 1 };
  const markup = html(h(LabelsContext.Provider, { value: marked(russian) }, h(TableRoot, { screen: "tv", labels: marked(tableRussian) }, h(TvFrame, {
    map: "", title: "Mill", banner: "More", top: h(TvPlace, { heroes: ["place", "roll", "ready"].map(state => ({ ...plain, id: state, state })) }),
    bottom: [event, { ...event, id: "u", undone: true }, { ...event, id: "w", waiting: true }].map(value => h(TvNow, { key: value.id, event: value }))
      .concat(h(TvTurn, { key: "turn", unit: { ...plain, fate: "down" }, death, title: "Ann" })),
  }))));
  assert.doesNotMatch(markup, /[А-Яа-яЁё]/);
  assert.doesNotMatch(markup, /<(?:button|input|a)\b|tabindex|data-hint/i);
});
