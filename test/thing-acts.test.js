import test from "node:test";
import assert from "node:assert/strict";
import { itemCaption, thingCounters, ITEM_BASE_WEAPON, ITEM_EFFECTS } from "../dist/skills/itemLabels.js";

test("Умение, которое делает своя карточка листа, узнаётся по номеру карточки, остальные — нет", () => {
  assert.equal(itemCaption("artificer-spell-storing-item#0").counter, "spell-storing-item");
  assert.equal(itemCaption("alchemist-experimental-elixir#1").counter, undefined);
  // Обмен делает карточка листа, а единицы чародейства считает стол.
  for (const [id, name] of [["flexible-casting-creating-spell-slots#0", "Создать ячейку"], ["flexible-casting-converting-spell-slot#0", "Получить единицы"]]) {
    assert.deepEqual(itemCaption(id), { name, counter: undefined, source: { book: "PHB RU", page: 101 } });
  }
  for (const id of ["artificer-flash-of-genius#0", "constructor", ""]) assert.equal(itemCaption(id), undefined);
  assert.deepEqual([...thingCounters], ["spell-storing-item", "experimental-elixir"]);
  for (const id of ["artificer-spell-storing-item#0", "alchemist-experimental-elixir#0", "alchemist-experimental-elixir#1"]) {
    const { name, source } = itemCaption(id);
    assert.ok(name && source.book && source.page > 0, id);
  }
});

test("РМ 200, 214. Подписи отражают условия урона и кость из той же записи вещи", () => {
  assert.equal(Object.keys(ITEM_BASE_WEAPON).length, 12);
  assert.equal(Object.keys(ITEM_EFFECTS).length, 66);
  const extra = id => ITEM_EFFECTS[id].mods.find(m => m.k === "weaponExtra");
  assert.deepEqual(extra("holy-avenger"), { k: "weaponExtra", type: "radiant", dice: "2d10", when: "Цель — исчадие или нежить" });
  assert.deepEqual(extra("flame-tongue"), { k: "weaponExtra", type: "fire", dice: "2d6", when: "Пока действует «Язык пламени»" });
});
