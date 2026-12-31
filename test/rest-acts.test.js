import test from "node:test";
import assert from "node:assert/strict";
import { restAct, restActs, sings } from "../dist/data/restActs.js";

test("Песнь отдыха, PHB RU, с. 54. Только своя кость", () => {
  for (const die of [6, 8, 10, 12]) {
    const cards = [{ id: "song-of-rest-d" + die + "#0" }];
    assert.ok(sings(cards, die));
    assert.ok(!sings(cards, die === 6 ? 8 : 6));
    assert.ok(!sings([], die));
  }
});

test("Умение, которое делает сам отдых, узнаётся по номеру карточки, «после отдыха» в её тексте ничего не решает", () => {
  assert.deepEqual(Object.keys(restActs), ["arcane-recovery#0", "natural-recovery#0", "forge-blessing-of-the-forge#0"]);
  // XGE, с. 28: накладывают после короткого отдыха, а тратит игрок.
  for (const id of ["dreams-walker-in-dreams#0", "constructor", ""]) assert.equal(restAct(id), undefined);
  for (const [id, { source }] of Object.entries(restActs)) assert.ok(/#\d$/.test(id) && source.book && source.page > 0, id);
});
