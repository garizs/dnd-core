import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "./load.mjs";

const { PlayBattle } = await load("PlayBattle"), { russian } = await load("labels"), { UiRoot } = await load("Root"), { tableRussian } = await load("table/labels");
const nothing = () => {};
const tile = (key, cost = "action", more) => ({ key, name: "Tile " + key, art: "die:D20", cost, ...more });
const fresh = { action: false, bonus: false, reaction: false };
const base = {
  field: h("i", { id: "map" }), hero: { name: "Mira", art: "die:D20", health: { kind: "exact", current: 21, max: 24 }, ac: 15 },
  queue: { phase: "fight", round: 2, seats: [{ id: "a", name: "Mira", color: "red", now: true }, { id: "b", name: "Wolf", color: "blue" }] },
  pages: [{ key: "one", name: "Attacks", symbol: "system:swords" }, { key: "two", name: "Circle", level: 1 }], page: "one", onPage: nothing,
  tiles: [tile("a"), tile("b")], main: tile("main"), spent: fresh, onTile: nothing, move: { left: 15, max: 30 }, onEndTurn: nothing,
};
const modes = {
  turn: { kind: "turn", ready: true },
  aim: { kind: "aim", aim: { title: "Fire", ask: "Where?", choices: [{ key: "type", label: "Damage", items: [{ ...tile("rider", "free"), pressed: true }], onPick: nothing }] }, yes: { art: "die:D20", label: "Apply", onTap: nothing }, onCancel: nothing },
  ask: { kind: "ask", ask: { question: { kind: "hit", total: 16, ac: 13 }, answers: [{ key: "shield", label: "Shield", art: "spell:shield", reaction: true, ac: 18 }], decline: { label: "Take it" }, onAnswer: nothing } },
  watch: { kind: "watch", reactions: [tile("shield", "reaction")] },
  wait: { kind: "wait" },
  custom: { kind: "custom", content: h("p", { id: "down" }) },
};
const html = (kind, more) => renderToStaticMarkup(h(PlayBattle, { ...base, mode: modes[kind], ...more }));
const has = (markup, ...parts) => { for (const part of parts) assert.ok(markup.includes(part), "нет " + part); };
const lacks = (markup, ...parts) => { for (const part of parts) assert.ok(!markup.includes(part), "лишнее " + part); };
const own = ['class="play-pages"', 'class="ui-move"', 'class="play-end"'];
const tag = (markup, part) => markup.match(/<button[^>]*>/g).find(text => text.includes(part));
const end = markup => tag(markup, 'class="play-end"');
const tiles = markup => markup.match(/<button[^>]*data-key="[^"]*"[^>]*data-cost=/g)?.length ?? 0;

test("свой ход: страницы, дуга, движение и «Конец хода»", () => {
  const ready = html("turn");
  has(ready, ...own, 'class="play-arc"', 'data-mode="turn"', 'data-table="phone"', 'id="map"', 'class="play-hero"', 'data-part="queue"');
  has(end(ready), "data-ready");
  lacks(end(ready), "disabled");
  lacks(end(html("turn", { mode: { kind: "turn", ready: false } })), "data-ready");
  has(end(html("turn", { busy: true })), 'disabled=""');
});

test("прицел: большая кнопка «да», крестик и ничего от своего хода", () => {
  const aim = html("aim");
  has(aim, "play-aim", 'data-yes="action"', "data-cancel");
  lacks(aim, ...own);
  assert.equal(tiles(aim), 0);
  assert.match(aim, /class="play-pick"[^>]*aria-pressed="true"/);
  lacks(tag(aim, "data-yes"), "disabled");
  has(tag(html("aim", { busy: true }), "data-yes"), 'disabled=""');
});

test("вопрос закрывает страницы, большая кнопка отвечает реакцией", () => {
  const ask = html("ask");
  has(ask, "play-versus", 'data-yes="reaction"');
  lacks(ask, ...own);
  assert.match(html("ask", { busy: true }), /class="play-ask" data-part="ask" aria-busy="true"/);
});

test("чужой ход: только реакции, знак гаснет после траты", () => {
  const corner = markup => markup.match(/class="play-battle-reaction"[^>]*>(<span[^>]*><svg[^>]*data-shape="reaction")/)[1];
  const watch = html("watch");
  assert.equal(tiles(watch), 1);
  lacks(watch, ...own, "data-main", "data-yes");
  assert.doesNotMatch(corner(watch), /data-spent/);
  assert.match(corner(html("watch", { spent: { ...fresh, reaction: true } })), /data-spent/);
});

test("ожидание и содержимое хозяина", () => {
  has(html("wait"), "play-wait", russian.waitOthers);
  has(html("wait", { mode: { kind: "wait", text: "Offline" } }), "Offline");
  const down = html("custom");
  has(down, 'id="down"', 'class="play-hero"');
  lacks(down, ...own, 'class="play-arc"');
});

const extra = {
  roll: { roll: { label: "Fire", dice: "8d6", total: 32, parts: [{ label: "8d6", value: 32 }], faces: [{ d: 6, v: 4 }] }, animate: false, landed: true, land: nothing },
  effects: h("i", { id: "effects" }), notice: "Offline", toast: "Spent", children: h("i", { id: "card" }),
};
test("бросок, причины, эффекты и карточка видны в любом режиме, левша зеркалит всё", () => {
  for (const kind of Object.keys(modes)) {
    const markup = html(kind, { ...extra, hand: "left" });
    has(markup, 'id="effects"', 'data-part="notice"', "play-toast", 'id="card"');
    // The next target is being chosen: the last roll no longer lies over the field.
    (kind === "aim" ? lacks : has)(markup, "play-roll");
    // The question about a figure sends the plate to the corner, and nothing lies on that figure.
    assert.equal(/play-roll"[^>]*data-corner/.test(markup), kind === "ask");
    assert.doesNotMatch(markup, /play-battle-news.*play-roll/s);
    lacks(markup, 'data-hand="right"');
  }
});

/** Every word becomes the name of its place. */
const latin = words => typeof words === "function" ? () => "word" : typeof words === "string" ? "word"
  : Object.fromEntries(Object.entries(words).map(([key, value]) => [key, latin(value)]));
test("своих русских слов на экране нет", () => {
  for (const kind of Object.keys(modes)) {
    const page = h(UiRoot, { labels: latin(russian) }, h(PlayBattle, { ...base, ...extra, mode: modes[kind], labels: latin(tableRussian) }));
    assert.doesNotMatch(renderToStaticMarkup(page), /[А-Яа-яЁё]/, kind);
  }
});

test("вне боя дуга без знаков и цены, вместо «Конца хода» её закрывают", () => {
  const calm = html("turn", { mode: { ...modes.turn, onClose: nothing }, move: undefined, onEndTurn: undefined, queue: undefined });
  has(calm, 'class="play-pages"', 'data-free="true"', 'class="play-end"');
  lacks(calm, 'class="play-sign"', 'class="ui-move"', 'data-part="queue"');
  lacks(html("turn"), "data-free");
});

test("вопрос с содержимым приложения поднимает плашку броска под очередь", () => {
  const roll = { roll: { label: "Bite", dice: "", total: 16, parts: [] }, animate: false, landed: true, land: nothing };
  const news = more => html("custom", { roll, mode: { ...modes.custom, ...more } }).split('class="play-battle-news"')[1] ?? "";
  assert.match(news({ asks: true }), /play-roll/);
  assert.doesNotMatch(news({}), /play-roll/);
});

test("нет связи: всё, что решает стол, приглушено и слышит палец, просмотр прежний", () => {
  const lost = { busy: true, offline: nothing, notice: "No connection" }, all = markup => markup.match(/<button[^>]*>/g);
  const turn = html("turn", { ...lost, move: { left: 15, max: 30, stand: { feet: 15, onTap: nothing } }, shakeNotice: true });
  has(turn, 'data-offline="true"', 'data-part="notice" data-shake="true"');
  for (const button of all(turn).filter(text => /data-cost=|play-end|−15/.test(text))) {
    has(button, 'data-offline=""', 'aria-disabled="true"');
    lacks(button, 'disabled=""');
  }
  assert.equal(all(turn).filter(text => text.includes("data-offline")).length, 5);
  for (const page of all(turn).filter(text => text.includes("play-page"))) lacks(page, "data-offline", "disabled");
  const aim = html("aim", lost), ask = html("ask", lost);
  has(tag(aim, "data-yes"), 'data-offline=""');
  // To give the choice up is one's own business, to answer "no" is not.
  lacks(tag(aim, "data-cancel"), "data-offline");
  has(tag(ask, "data-cancel"), 'data-offline=""');
  lacks(html("turn", { busy: true }), "data-offline");
});
