// Сверяем с разными источниками: механикой Core, заголовками SRD и реальными
// объектами умений. Проверка не запускает генератор и не меняет файлы.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { creatures } from "../dist/data/creatures.js";
import { weaponRows } from "../dist/data/weaponForms.js";
import { creatureCards } from "../dist/data/creatureCards.js";
import { roster } from "../dist/skills/mobs/roster.js";
import * as actions from "../dist/skills/mobs/acts.js";
import { natureClub } from "../dist/skills/spells/level0.js";
import * as features from "../dist/skills/mobs/traits.js";
import { armors, bestiary, blows, books, d, sum, other, poolLeft, weapons } from "../dist/skills/kit/index.js";

const rows = JSON.parse(readFileSync(new URL("../tools/skills/records.json", import.meta.url), "utf8")).filter(r => r.file.startsWith("mobs/"));
const cards = new Map(roster.map(c => [c.creature.id, c]));
const lookup = refs => Object.fromEntries(refs.map(([x,n]) => [x.id, n]));
const variants = (entry, creature) => entry.variants.filter(v => v.of.includes(creature));
const inCard = card => [...card.traits, ...card.actions, ...card.reactions, ...(card.forms ?? []).flatMap(f => f.actions)];

test("все 317 существ имеют ровно одну карточку, числа и ссылки совпадают с SRD и Core", () => {
  assert.equal(cards.size, 317);
  assert.equal(roster.length, 317);
  assert.deepEqual([...cards.keys()].sort(), Object.keys(creatures).sort());
  for (const ref of Object.values(bestiary)) {
    const { id } = ref, card = cards.get(id), s = card.stats, c = creatures[id], raw = creatureCards[id];
    assert.equal(card.creature, ref);
    assert.equal(card.source.book, books.srd);
    assert.equal(card.source.page, raw.page, id);
    assert.equal(s.size.id, c.size, id);
    assert.equal(s.type.id, c.type, id);
    assert.equal(s.ac, +raw.text.match(/^Класс Доспеха (\d+)/m)[1], id);
    assert.equal(s.ac, c.ac, id);
    assert.equal(s.hp, +raw.text.match(/^Хиты (\d+)/m)[1], id);
    const dice = c.hp.dice, die = d(dice.n, dice.d);
    assert.deepEqual(s.hitDice, dice.plus ? sum(die, dice.plus) : die, id);
    assert.equal(s.hp, Math.floor(dice.n * (1 + dice.d) / 2 + (dice.plus ?? 0)), id);
    const scores = raw.text.match(/^СИЛ .+$/m)[0].replace(/\(.+?\)/g, "").match(/\d+/g).map(Number);
    assert.deepEqual(s.scores.map(([,n]) => n), scores, id);
    for (const field of ["scores","saves","skills"]) assert.deepEqual(lookup(s[field]), c[field], id + " " + field);
    const { hover, ...speeds } = s.speeds;
    assert.deepEqual(speeds, c.speeds, id);
    if (hover) assert.equal(hover, c.speeds.fly, id);
    assert.deepEqual(s.senses, c.senses, id);
    for (const field of ["mastery", "passive", "languages", "inorganic"]) assert.equal(s[field], c[field], id);
    const [n,den = 1] = c.cr.split("/");
    assert.equal(s.cr, n / den, id);
  }
});

const otherName = {
  "legend-resist": "legendary-resistance", "frost-breath": "cold-breath", teleport: "legend-teleport",
  "ink-cloud": "legend-ink-cloud", talons: "claws", stinger: "sting", engulf: "whelm", claw: "pincer",
};
function entryFor(c, a) {
  const [key, sub] = a.id.split(":");
  const take = k => rows.find(r => r.key === k && r.who.includes(c.id));
  const row = take(key) ?? take(otherName[key]) ?? take(key.replace(/^legend-/, "")) ?? take(sub + "-breath");
  assert(row, c.id + " " + a.id);
  return actions[row.name] ?? features[row.name];
}

test("у каждого действия и особенности есть запись именно для этого существа, включая реакции и облики", () => {
  for (const card of roster) {
    const { creature } = card, c = creatures[creature.id], all = inCard(card);
    for (const skill of all) assert(variants(skill, creature).length, c.id + " " + skill.id);
    const knows = skill => all.includes(skill) || variants(skill, creature).some(v => v.parts.some(p => card.legendary?.parts.includes(p)));
    for (const r of rows.filter(r => r.who.includes(c.id))) {
      const skill = actions[r.name] ?? features[r.name];
      const found = variants(skill, creature);
      assert(found.length && knows(skill), c.id + " " + r.name);
      if (skill.use === "fight") assert(found.every(v => v.parts.length), c.id + " " + r.name);
    }
    for (const a of [...c.acts, ...c.traits ?? []]) {
      if (a.spell) continue;
      const skill = entryFor(c, a), key = c.id + " " + a.id;
      assert(knows(skill), key);
      if (a.cost?.some(k => k.economy === "reaction")) assert(card.reactions.includes(skill), key);
      if (a.check?.kind !== "attack") continue;
      // Проглатывание повторяет укус. Для предметов и существ бывают две области выбора.
      const parts = variants(skill, creature).flatMap(v => v.parts);
      const attacks = parts.flatMap(p => p.do?.some(s => s.do === "again" && s.what.includes(actions.bite))
        ? variants(actions.bite, creature).flatMap(v => v.parts) : [p]);
      // В двух записях прежний разбор потерял «фт/». Сверяем с самой строкой.
      const far = a.check.mode === "melee" ? undefined : a.target.long ?? (Number(creatureCards[c.id].text.split("\n").find(l => l.startsWith(a.name + "."))?.match(/дистанция \d+ фт\/(\d+)/)?.[1]) || undefined);
      assert(attacks.some(p => p.check?.total === a.check.bonus.fixed && p.check.mode === a.check.mode
        && (p.at.a === "either" ? p.at.of : [p.at]).some(at => at.range === a.target.reach && at.long === far)), key);
    }
  }
});

test("каждое заклинание существа сохраняет время, характеристику, сложность, попадание и цену", () => {
  for (const card of roster) {
    const id = card.creature.id, c = creatures[id], spells = c.acts.filter(a => a.spell);
    const magic = card.spells?.[0];
    assert.equal(magic?.parts.length ?? 0, spells.length, id);
    if (!spells.length) continue;
    const raw = creatureCards[id].text.match(/^(Использование заклинаний|Врождённое колдовство).*$/m)[0];
    const number = re => raw.match(re) ? +raw.match(re)[1] : undefined;
    assert.equal(magic.ability.id, c.magic.ability, id);
    assert.equal(magic.dc, number(/Сл спасброска от заклинани[йя] (\d+)/), id);
    assert.equal(magic.hit, number(/\+(\d+) к попаданию/), id);
    assert.equal(magic.level, number(/заклинател[ьем]+ (\d+)-го уровня/), id);
    assert.deepEqual(magic.slots?.map(p => p.max), c.slots, id);
    for (const a of spells) {
      const key = id + " " + a.id;
      const part = magic.parts.find(p => p.do[0].what[0].id === a.id);
      assert(part, key);
      const [cast] = part.do, [spell] = cast.what;
      assert.equal(spell.kind, "spell", key);
      assert.equal(cast.ability, magic.ability, key);
      assert.equal(part.how, spell.cast, key);
      assert.equal(spell.level, a.spell.level, key);
      const day = a.cost.find(k => k.perDay)?.perDay, slot = a.cost.find(k => k.slot)?.slot;
      if (day) {
        assert.equal(part.cost[0].from.renew, "day", key);
        assert.equal(part.cost[0].from.max, day, key);
      } else if (slot) {
        assert.equal(part.cost[0].c, "slot", key);
        assert.equal(part.cost[0].min, slot, key);
      } else assert.equal(part.cost, undefined, key);
    }
  }
});

test("легендарные действия доступны после чужого хода за напечатанную цену", () => {
  for (const card of roster) {
    const id = card.creature.id, c = creatures[id], raw = creatureCards[id].text;
    assert.equal(card.legendary?.max, c.legendary, id);
    assert.equal(card.legendaryResistance?.max, c.legendaryResist, id);
    if (c.legendaryResist) {
      assert.equal(card.legendaryResistance.skill, features.legendaryResistance);
      const [v] = variants(card.legendaryResistance.skill, card.creature);
      assert.equal(v.parts[0].cost[0].n, +raw.match(/Легендарное сопротивление \((\d)/)[1], id);
    }
    if (!c.legendary) continue;
    assert.equal(card.legendary.max, +raw.match(/может совершить (\d) легендарн/)[1], id);
    const acts = c.acts.filter(a => a.cost.some(k => k.legendary));
    assert.equal(card.legendary.parts.length, acts.length, id);
    for (const a of acts) {
      const skill = entryFor(c,a);
      const price = a.cost.find(k => k.legendary).legendary;
      const parts = variants(skill, card.creature).flatMap(v => v.parts);
      const part = card.legendary.parts.find(p => parts.includes(p) || p.do.some(s => s.do === "again" && s.what.includes(skill)));
      assert(part, id + " " + a.id);
      assert.equal(part.on.by, other, id);
      assert.equal(part.on.at, "turnEnd", id);
      assert.deepEqual(part.cost, [{ c: "legendary", n: price }], id + " " + a.id);
    }
  }
});

test("мультиатака учитывает попадания, текущее число голов и ограничения облика", () => {
  for (const card of roster) {
    const id = card.creature.id, c = creatures[id];
    assert.equal(!!c.multi, !!card.multiattack?.length || !!card.forms?.some(f => f.multiattack?.length), id);
    const changes = card.traits.includes(features.shapechanger) || card.actions.includes(actions.changeShape);
    assert.equal(!!card.forms?.length, changes, id);
    for (const form of [card, ...card.forms ?? []]) {
      for (const part of form.multiattack ?? []) {
        assert(part.do.length, id);
        for (const step of part.do.filter(s => s.do === "again")) for (const skill of step.what) {
          assert(form.actions.includes(skill) || card.spells?.some(b => b.parts.some(p => p.do[0].what.includes(skill))), id + " " + skill.id);
        }
      }
    }
  }
  const multi = id => cards.get(id).multiattack[0].do;
  assert.deepEqual(multi("hydra")[0].count, poolLeft(features.hydraHeads));
  assert.deepEqual(multi("violet-fungus")[0].count, d(1,4));
  assert.equal(multi("grick")[0].onHit[0].what[0], actions.beak);
  assert.equal(multi("tyrannosaurus-rex")[1].differentTarget, true);
  assert(multi("nalfeshnee")[0].ifAvailable);
  assert(multi("gibbering-mouther")[1].ifAvailable);
  for (const id of ["lizardfolk", "sahuagin", "cult-fanatic"]) {
    const thrown = cards.get(id).multiattack.flatMap(p => p.do).filter(s => [actions.spear, actions.javelin, actions.dagger].includes(s.what[0]));
    assert(thrown.length && thrown.every(s => s.mode === "melee"), id);
  }
  const vampire = cards.get("vampire");
  assert.equal(vampire.multiattack.length, 2);
  assert.equal(cards.get("vampire-spawn").multiattack.length, 2);
  assert(vampire.actions.includes(actions.unarmedStrike));
  assert(vampire.forms.every(f => !f.actions.includes(actions.unarmedStrike) && !f.multiattack?.length));
});

test("комплекты оружия берут атаки из своей карточки и занимают не больше двух рук", () => {
  const armed = roster.filter(c => c.loadouts), sets = armed.flatMap(c => c.loadouts);
  assert.equal(armed.length, 78);
  assert.equal(sets.length, 127);
  assert.equal(cards.get("flying-sword").loadouts, undefined);
  for (const [id, left, right] of [["lizardfolk", actions.heavyClub, actions.javelin], ["wererat", actions.shortsword, actions.handCrossbow]])
    assert(cards.get(id).loadouts.some(set => set.length === 2 && set[0].use === left && set[1].use === right), id);
  const rows = new Map(weaponRows.map(row => [row[0], row]));
  for (const card of armed) {
    const id = card.creature.id, text = creatureCards[id].text;
    const shield = /^Класс Доспеха .*щит/m.test(text);
    assert.equal(card.loadouts[0].some(g => g.item === armors.shield), shield, id);
    const seen = new Set();
    for (const set of card.loadouts) {
      const total = set.reduce((n, g) => n + g.hands * (g.count ?? 1), 0);
      assert(total > 0 && total <= 2, id);
      const key = set.map(g => g.item.id + "/" + g.hands).sort().join(",");
      assert(!seen.has(key), id + " " + key);
      seen.add(key);
      for (const { item, use, hands } of set) {
        if (item === armors.shield) {
          assert(shield && hands === 1, id);
          if (!use) continue;
          assert([actions.shieldBash, actions.spikedShield].includes(use), id);
        } else {
          assert.equal(item.kind, "weapon", id);
          const row = rows.get(item.id);
          if (row) {
            assert(Object.values(weapons).includes(item), id);
            if (row[6].includes("two-handed")) assert.equal(hands, 2, id);
            else if (hands === 2) assert(row[6].includes("versatile") && text.includes("двумя руками"), id);
          } else if ([weapons.crossbowHand, weapons.dart, weapons.sling].includes(item)) {
            // PHB, с. 149. Эти три предмета приходят в kit/gear из снаряжения листа.
            assert.equal(hands, 1, id);
            assert.equal(use, item === weapons.crossbowHand ? actions.handCrossbow :
              item === weapons.dart ? actions.poisonedDart : actions.sling, id);
          } else assert.equal(item.id, use.id, id);
        }
        assert(card.actions.includes(use), id);
        const parts = variants(use, card.creature).flatMap(v => v.parts);
        assert(parts.some(p => p.check?.check === "attack" && Number.isInteger(p.check.total)), id + " " + use.id);
      }
    }
  }
});

test("Парирование и короткий меч ветерана зависят от того, что сейчас в руках", () => {
  // SRD 5.1, с. 272, 276, 397, 399–401. КД прибавляется только против рукопашного удара.
  const parry = [
    ["marilith", weapons.longsword, 1, 5], ["erinyes", weapons.longsword, 1, 4],
    ["bandit-captain", weapons.scimitar, 1, 2], ["gladiator", weapons.spear, 1, 3],
    ["knight", weapons.greatsword, 2, 2], ["noble", weapons.rapier, 1, 2],
  ];
  assert.equal(roster.filter(c => c.reactions.includes(actions.parry)).length, parry.length);
  for (const [id, weapon, hands, ac] of parry) {
    const c = cards.get(id), [first] = c.loadouts[0];
    assert(c.reactions.includes(actions.parry), id);
    assert.equal(first.item, weapon, id);
    assert.equal(first.hands, hands, id);
    assert(variants(first.use, c.creature).some(v => v.parts.some(p => p.check?.mode === "melee")), id);
    const [reaction] = variants(actions.parry, c.creature)[0].parts;
    assert(reaction.needs.some(n => n.if === "holds" && n.what.includes(blows.meleeWeapon)), id);
    assert.equal(reaction.do[0].addAc, ac, id);
  }
  // SRD 5.1, с. 321 и 403. Два удара длинным мечом и третий только с коротким наготове.
  for (const id of ["half-red-dragon-veteran", "veteran"]) {
    const c = cards.get(id), [twice, extra] = c.multiattack[0].do;
    assert.deepEqual(c.loadouts.map(set => set.map(g => [g.item, g.hands])), [
      [[weapons.longsword, 1], [weapons.shortsword, 1]], [[weapons.longsword, 2]], [[weapons.crossbowHeavy, 2]],
    ], id);
    assert.equal(twice.what[0], c.loadouts[0][0].use, id);
    assert.equal(twice.count, 2, id);
    assert.equal(extra.if[0].if, "holds", id);
    assert.equal(extra.if[0].what[0], weapons.shortsword, id);
    assert.equal(extra.then[0].what[0], c.loadouts[0][1].use, id);
    assert(extra.then[0].optional, id);
  }
});

test("хват меняет кость только рукопашного удара, отдельный огонь не пропадает", () => {
  const parts = (id, skill) => variants(skill, cards.get(id).creature).flatMap(v => v.parts);
  // SRD 5.1, с. 265, 344, 398, 399, 403.
  for (const [id, skill, one, two, burns] of [
    ["azer", actions.warhammer, sum(d(1, 8), 3), sum(d(1, 10), 3), true],
    ["salamander", actions.spear, sum(d(2, 6), 4), sum(d(2, 8), 4), true],
    ["gladiator", actions.spear, sum(d(2, 6), 4), sum(d(2, 8), 4), false],
    ["guard", actions.spear, sum(d(1, 6), 1), sum(d(1, 8), 1), false],
    ["veteran", actions.longsword, sum(d(1, 8), 3), sum(d(1, 10), 3), false],
    ["druid", actions.quarterstaff, d(1, 6), d(1, 8), false],
  ]) {
    const attacks = parts(id, skill), [usual] = attacks;
    const [grip, extra] = usual.do;
    assert.equal(grip.if[0].is[0], blows.twoHanded, id);
    assert.deepEqual(grip.then[0].n, two, id);
    assert.deepEqual(grip.otherwise[0].n, one, id);
    if (burns) {
      assert.equal(extra.type.id, "fire", id);
      assert.deepEqual(extra.n, d(1, 6), id);
    }
    if (skill === actions.spear) {
      assert.deepEqual(attacks.map(p => p.check.mode), ["melee", "ranged"], id);
      assert.deepEqual(attacks[1].do[0].n, one, id);
      assert.equal(attacks[1].at.long, 60, id);
      if (burns) assert.deepEqual(attacks[1].do[1], extra, id);
    }
  }
  for (const [id, weapon, bonus] of [["druid", actions.quarterstaff, 2], ["dryad", actions.club, 4]]) {
    const [usual, magic] = parts(id, weapon);
    assert.equal(usual.needs[0].if, "not");
    assert.deepEqual(usual.needs[0].of, magic.needs[0]);
    assert.equal(magic.needs[0].what, natureClub);
    assert.equal(magic.check.total, 2 + bonus);
    assert.deepEqual(magic.do[0].n, sum(d(1, 8), bonus));
  }
});
