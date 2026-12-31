import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { Balance, ResourcePrice, ResourceScale, SlotPrice } from "../dist/Cost.js";
import { russian } from "../dist/labels.js";
import { MechanicPrice, MechanicRow } from "../dist/Mechanics.js";
import { RollOutcome } from "../dist/Outcomes.js";
import { UiRoot } from "../dist/Root.js";
import { SlotPayment } from "../dist/SlotPayment.js";

const visible = markup => markup.replace(/<[^>]+>/g, "");
const ki = { id: "ki", art: "resource:ki", name: "Ци", owner: "Монах", mark: "drop" };

test("цена и остаток рисуются по готовым данным", () => {
  const price = html(h(ResourcePrice, { ...ki, n: 2 }));
  assert.match(price, /aria-label="2 · Ци"/);
  assert.match(price, /data-owner="Монах"/);
  assert.match(price, /<svg/);
  assert.match(html(h(ResourcePrice, { ...ki, ambiguous: true })), /aria-label="1 · Ци · Монах"/);
  assert.equal(visible(html(h(ResourcePrice, { id: "x", art: "", missing: "Выберите предка" }))), "Выберите предка");
  assert.equal(visible(html(h(ResourcePrice, { ...ki, unlimited: true }))), "Без ограничений");
  const pool = html(h(ResourceScale, { id: "hands", art: "resource:lay-on-hands", scale: "gauge", left: 5, max: 20 }));
  assert.match(pool, /width:25%/);
  assert.equal(visible(pool), "5/20");
  assert.equal(visible(html(h(Balance, { left: 2, max: 4, delta: 9 }))), "2/4 → 4/4");
});

test("одна строка читается одинаково в цене, выборе и подтверждении", () => {
  const slots = [{ source: "spell", level: 2, left: 1, max: 3 }, { source: "pact", level: 2, left: 1, max: 2 }];
  const choice = html(h(SlotPayment, { payment: { slots, slot: slots[1], select() {} }, preview: true }));
  assert.equal(choice.match(/aria-pressed="true"/g).length, 1);
  assert.match(choice, /1\/2 → 0\/2/);
  assert.equal(visible(html(h(MechanicPrice, { value: { kind: "slot", level: 2, payment: slots[1], compact: false } }))), "Договор II");
  assert.match(html(h(SlotPrice, { slot: slots[0], mode: "stock" })), /aria-label="Ячейки II 1\/3"/);
});

test("чужие подписи доходят до каждого уровня", () => {
  const words = Object.fromEntries(Object.entries(russian).map(([key, value]) => [key,
    typeof value === "string" ? "@" + key : typeof value === "function" ? () => "@" + key : Object.fromEntries(Object.keys(value).map(name => [name, "@" + name]))]));
  const page = html(h(UiRoot, { labels: words },
    h(MechanicRow, { kind: "spell", art: "", title: "Fireball", effects: [{ formula: "8d6", type: "fire" }], onInfo() {}, onTap() {},
      price: { kind: "all", prices: [{ kind: "bonus", text: "" }, { kind: "slot", level: 3 }, { kind: "free" }] } }),
    h(RollOutcome, { roll: { label: "Fireball", dice: "8d6", total: 32, parts: [{ label: "8d6", value: 32 }], damageType: "fire", faces: [{ d: 6, v: 4 }] }, animate: false, landed: true, land() {} })));
  const markup = page.replace(/<link[^>]*>/g, "");
  assert.match(markup, /^<div data-ui="">/);
  assert.doesNotMatch(markup, /[А-Яа-яЁё]/);
  for (const key of ["damage", "bonusAction", "slot", "free", "descriptionOf", "rollParts", "resultIs", "face"]) assert.ok(markup.includes("@" + key), key);
});

test("бросок с настоящими костями и проверка узнаются по данным, а не по словам", () => {
  const roll = { label: "Проверка", dice: "к20 · 11", total: 14, parts: [{ label: "к20", value: 11 }, { label: "ЛОВ", value: 3 }] };
  const show = extra => html(h(RollOutcome, { roll: { ...roll, ...extra }, animate: false, landed: true, land() {} }));
  assert.match(show({ check: true }), /class="roll-components"/);
  assert.doesNotMatch(show({}), /class="roll-components"/);
  assert.match(show({ physical: true }), /data-state="physical"/);
  // Чужой удар приходит одной суммой: равняться нечему.
  const sum = show({ contextKind: "attack", dice: "", parts: [], total: 23 });
  assert.match(sum, /class="total">23</);
  assert.doesNotMatch(sum, /<span>=</);
  assert.match(show({ check: true }), /<span>=</);
});
