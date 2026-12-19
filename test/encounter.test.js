import { test } from "node:test";
import assert from "node:assert/strict";
import { hitMatches, spellEconomy } from "../dist/acts.js";
import { planAbility, economyUse, abilityRules } from "../dist/actions.js";
import { planHit, attackStep } from "../dist/turn.js";
import { manualSpellReason, spellFormula } from "../dist/combatSpells.js";
import { spellPayment } from "../dist/spells.js";
import { computeSpell, effectTotal } from "../dist/spellcalc.js";
import { parseDice } from "../dist/dice.js";

test("shared effect per dart, upcast increments and manual fallback", () => {
  const spell = { id: "magic-missile", level: 1, classes: [], economy: "action" };
  const result = computeSpell(spell, { spells: [], classes: [], choices: {} },
    { features: [], casting: [], slots: [], owners: [], spellEffects: [], mods: {} }, { slot: 4 });
  assert.equal(result.effects[0].count, 6);
  assert.deepEqual(effectTotal(result.effects[0]), parseDice(spellFormula(spell, 4, 5)));
  assert.equal(spellFormula({ id: "circle-of-death" }, 8, 12), "12d6");
  assert.equal(spellFormula({ id: "fire-bolt" }, 0, 11), "3d10");
  assert.equal(spellFormula({ id: "healing-word", mod: -1 }, 2, 6), "2d4-1");
  assert.ok(manualSpellReason({ ...spell, manual: true }, 4));
  assert.ok(manualSpellReason({ ...spell, id: "homebrew" }, 4));
  assert.equal(manualSpellReason(spell, 4), undefined);
});

test("spell payments never fall back or double charge", () => {
  const charges = [];
  const pay = { slot: (min, id) => (charges.push([min, id]), "access"), resource: id => !!charges.push(id) };
  const spell = { id: "x", level: 3, feature: "signature" };
  assert.equal(spellPayment(spell, true, null, pay), 3);
  assert.equal(spellPayment(spell, false, "signature-spell:y", pay), "access");
  assert.equal(spellPayment(spell, false, "mastery", pay), "access");
  assert.equal(spellPayment(spell, false, "signature-spell:x", pay), 3);
  assert.equal(spellPayment(spell, false, "pact", pay), "access");
  assert.equal(spellPayment({ ...spell, resourceId: "trait", fixedSlot: 5 }, false, null, pay), 5);
  assert.deepEqual(charges, ["signature-spell:x", [3, "pact"], "trait"]);
});

test("hit and reaction triggers distinguish a granted unarmed strike", () => {
  const fist = { uid: "unarmed", melee: true };
  assert.equal(hitMatches("hit-weapon", fist), false);
  assert.equal(hitMatches("hit-pool-unarmed", fist), false);
  assert.equal(hitMatches("hit-pool-unarmed", fist, true), true);
  assert.deepEqual(spellEconomy("1 реакция, которую вы совершаете, когда цель падает"), { economy: "reaction", when: "когда цель падает" });
});

test("v1 flurry, surge, outside-turn reaction and shared limits", () => {
  assert.equal(economyUse({ outsideTurn: true }, "action"), "outside");
  assert.equal(economyUse({ outsideTurn: true }, "reaction"), "available");
  const flurry = { id: "flurry-of-blows#0" };
  assert.equal(abilityRules(flurry).grants, 2);
  assert.equal(planAbility(flurry, { turn: "own", attacking: true, attacks: 1 }, 2), "attack");
  const plan = planAbility(flurry, { turn: "own", attacking: true, attacks: 2 }, 2);
  assert.deepEqual(plan.pool, { left: 2, kind: "unarmed" });
  const surge = { id: "surge#1", addsAction: true };
  assert.equal(planAbility(surge, { turn: "own", once: { surge: 1 } }, 2), "limit");
  const t = { action: "Атака", attacks: 2, extraActions: 1 };
  assert.equal(attackStep(t, 2).n, 1);
  assert.equal(t.extraActions, 0);
});

test("a whole hit reserves counters and pact slots without mutation", () => {
  const slots = [{ source: "pact", left: 1, level: 3 }];
  const cards = ["divine-smite", "eldritch-smite"].map(key => ({ id: key, key, economy: "free", cost: { slot: 1 } }));
  assert.equal(planHit({}, cards, 1, false, slots, slots[0]), undefined);
  assert.equal(slots[0].left, 1);
  slots[0].left++;
  assert.equal(planHit({}, cards, 1, false, slots, slots[0]).selected.length, 2);
  assert.equal(slots[0].left, 2);
});
