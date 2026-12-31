import assert from "node:assert/strict";
import { test } from "node:test";
import { DAMAGE_TYPES, damageId, damageName } from "../dist/damageTypes.js";
import { slotKey, slotName, slotSource } from "../dist/slots.js";

test("тип урона узнаётся по коду, названию и форме из текста умения", () => {
  assert.equal(Object.keys(DAMAGE_TYPES).length, 13);
  for (const [id, name] of Object.entries(DAMAGE_TYPES)) {
    assert.equal(damageId(id), id);
    assert.equal(damageId(name), id);
    assert.equal(damageName(id), name);
  }
  for (const [text, id] of [["огнём", "fire"], ["силовым полем", "force"], ["урон ядом", "poison"], ["Fire", "fire"]]) assert.equal(damageId(text), id);
  // Two types in one phrase, a word inside another word and an unknown name are never guessed.
  for (const text of ["огонь или холод", "взгляд", "Лечение", "toString", "", null, undefined]) assert.equal(damageId(text), undefined);
  assert.equal(damageName("Хоумбрю"), "Хоумбрю");
});

test("у каждой ячейки одного уровня своё имя и свой счётчик", () => {
  const rows = [
    [{ source: "spell", level: 2 }, "ordinary", "slot:2", "Обычная II", "II"],
    [{ kind: "spellcasting", level: 2 }, "ordinary", "slot:2", "Обычная II", "II"],
    [{ source: "spell", level: 2, created: true }, "created", "created:2", "Создана II", "Создана II"],
    [{ source: "pact", level: 2 }, "pact", "pact", "Договор II", "Договор II"],
    [{ kind: "mastery", id: "mastery", level: 1 }, "mastery", "mastery", "Мастерство I", "Мастерство I"],
    [{ kind: "signature", id: "signature-spell:fly", level: 3 }, "signature", "signature-spell:fly", "Фирменное III", "Фирменное III"],
  ];
  for (const [slot, source, key, name, short] of rows)
    assert.deepEqual([slotSource(slot), slotKey(slot), slotName(slot), slotName(slot, true)], [source, key, name, short]);
});
