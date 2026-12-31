import test from "node:test";
import assert from "node:assert/strict";
import { drunkElixir, timedFeature } from "../dist/featureTimers.js";

test("TCE RU, с. 14. Одна порция из стопки, с известным видом и часами", () => {
  const item = { uid: "glass" }, mix = kinds => ({
    classes: [{ classId: "artificer", subclassId: "alchemist", level: 3 }],
    profiles: { artificer: { elixirs: kinds.map(kind => ({ ...item, kind })) } },
  });
  const was = mix([1, 3, 3, 4]), now = mix([1, 3, 4]);
  const drop = drunkElixir(was, now, [item]);
  assert.equal(drop.key, "elixir-3");
  const e = timedFeature(drop.key, { features: new Set(), int: 0 });
  assert.deepEqual(e.mods, [{ stat: "ac", flat: 1 }]);
  assert.deepEqual(e.until, [{ minutes: 10 }]);
  for (const bad of [was, mix([1, 3]), mix([1, 2, 3]), mix([1, 3, 10]), null])
    assert.equal(drunkElixir(was, bad, [item]), undefined);
  assert.equal(drunkElixir(was, now, []), undefined);
});
