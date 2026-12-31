import { test } from "node:test";
import assert from "node:assert/strict";
import { crowdOf, difficultyOf, harderTogether, partyEdges } from "../dist/difficulty.js";

test("пороги группы складываются по героям, DMG RU, с. 82", () => {
  assert.deepEqual(partyEdges([1]), [25, 50, 75, 100]);
  assert.deepEqual(partyEdges([20]), [2800, 5700, 8500, 12700]);
  assert.deepEqual(partyEdges([5, 5, 9]), [1050, 2100, 3100, 4600]);
});
test("множитель за число врагов и размер группы, DMG RU, с. 82–83", () => {
  const row = heroes => [1, 2, 3, 6, 7, 10, 11, 14, 15, 30].map(foes => crowdOf(foes, heroes));
  assert.deepEqual(row(4), [1, 1.5, 2, 2, 2.5, 2.5, 3, 3, 4, 4]);
  assert.deepEqual(row(1), [1.5, 2, 2.5, 2.5, 3, 3, 4, 4, 5, 5]);
  assert.deepEqual(row(2), row(1));
  assert.deepEqual([row(3), row(5)], [row(4), row(4)]);
  assert.deepEqual(row(6), [0.5, 1, 1.5, 1.5, 2, 2, 2.5, 2.5, 3, 3]);
});
test("слово по наибольшему достигнутому порогу", () => {
  const level = (party, foes) => difficultyOf(party, foes)?.level;
  // Четверо первого уровня: 100, 200, 300, 400.
  const four = [1, 1, 1, 1];
  assert.equal(level(four, ["1/4"]), 0);
  assert.equal(level(four, ["1/2"]), 1);
  assert.equal(level(four, ["1"]), 2);
  assert.equal(level(four, ["1/2", "1/2"]), 3);
  assert.equal(level(four, ["1", "1/2"]), 4);
  // Один герой: 200 × 1,5. Шестеро: 200 × 0,5 из 150.
  assert.equal(level([1], ["1"]), 4);
  assert.equal(level([1, 1, 1, 1, 1, 1], ["1"]), 0);
  assert.equal(difficultyOf([5, 5, 5, 5], Array(30).fill("1/4")).value, 6000);
  assert.equal(level([5, 5, 5, 5], Array(30).fill("1/4")), 4);
  assert.equal(difficultyOf([], ["1"]), undefined);
  assert.equal(difficultyOf(four, []), undefined);
});
test("части боя вместе тяжелее трети дня, DMG RU, с. 83–84", () => {
  // День четверых первого уровня 1200, треть 400.
  const four = [1, 1, 1, 1];
  assert.equal(harderTogether(four, [{ value: 200 }, { value: 200 }]), false);
  assert.equal(harderTogether(four, [{ value: 200 }, { value: 201 }]), true);
  assert.equal(harderTogether(four, [{ value: 5000 }]), false);
});
