import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { TableRoot } = await load("table/Root");
const { Sign, signIds } = await load("table/Sign");
const { tableRussian, useTableLabels } = await load("table/labels");
const areas = ["base", "queue", "turn", "edit", "prep", "mob", "tv"];

test("корень называет экран и пропускает чужие свойства", () => {
  assert.equal(html(h(TableRoot)), '<div data-ui="" data-table="gm"></div>');
  const tv = html(h(TableRoot, { screen: "tv", "data-testid": "x" }, "кадр"));
  assert.match(tv, /^<div [^>]*data-table="tv"[^>]*>кадр<\/div>$/);
  assert.match(tv, /data-testid="x"/);
  assert.match(html(h(TableRoot, { screen: "phone" })), /data-table="phone"/);
});

test("подписи собраны по областям и доходят до частей экрана", () => {
  assert.deepEqual(Object.keys(tableRussian), areas);
  const Probe = () => useTableLabels().queue.word ?? "нет";
  assert.equal(html(h(Probe)), "нет");
  const words = { ...tableRussian, queue: { word: "@queue" } };
  assert.match(html(h(TableRoot, { labels: words }, h(Probe))), />@queue</);
});

test("значок украшает и не читается вслух", () => {
  const eye = html(h(Sign, { id: "eye" }));
  assert.equal(eye.match(/<svg/g).length, 1);
  assert.match(eye, /data-sign="eye"/);
  assert.match(eye, /aria-hidden="true"/);
  assert.match(eye, /focusable="false"/);
  assert.match(eye, /stroke="currentColor"/);
  assert.match(html(h(Sign, { id: "eye", size: 18, stroke: 1.5 })), /width="18" height="18".*stroke-width="1.5"/);
});

test("рисуется каждый значок списка", () => {
  assert.equal(signIds.length, 91);
  for (const id of signIds) {
    const markup = html(h(Sign, { id }));
    assert.ok(markup.includes(`data-sign="${id}"`), id);
    assert.match(markup, /<svg[^>]*>.*<(?:path|circle|rect|line|polyline|polygon|ellipse)\b/, id);
  }
});
