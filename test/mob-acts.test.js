// Действия своего моба по частям: любое действие книги открывается и правится без потерь, а своё собирается с нуля.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creature, creatures } from '@garizs/dnd-core/data/creatures';
import { blankMob, buildMob, crOf, editBody, isCreature, isMobRecipe, masteryOf, plainMobRecipe, recipeOf } from '@garizs/dnd-core/mob';
import { actKits, actOf, actStatuses, addKit, addSpell, copyAct, dropAct, editAct, meanOf, readAct, setCaster, setSlots, setStrikes, tryAct } from '@garizs/dnd-core/mob-acts';
import { spells } from '@garizs/dnd-core/mob-spells';
import { arena, at, book, cards, copy, load, monster } from "../tools/battle/core.mjs";
import { play } from "../tools/battle/audit.mjs";
import { respond } from "../tools/battle/drive.mjs";
const mobSpells = Object.values(spells);
import { DAMAGE_TYPES } from '@garizs/dnd-core/damageTypes';

const all = Object.values(creatures), face = { id: 'mine', name: 'Мой' };
const read = (r, id) => readAct(r, actOf(r, id)), act = (r, id) => buildMob(r, face).acts.find(a => a.id === id);
const edited = (r, id, ...edits) => edits.reduce((now, edit) => editAct(now, id, edit), r);

test('Любое действие книги открывается, и повтор его же величин ничего в нём не меняет', () => {
  let count = 0;
  for (const c of all) {
    const r = recipeOf(c);
    for (const { act: { id, name } } of r.acts) {
      const p = read(r, id), where = `${c.id} ${id}`;
      count++;
      assert.ok(p.rest.every(({ text }) => text.trim() && !/undefined|NaN|\[object/.test(text)), where + JSON.stringify(p.rest));
      assert.equal(new Set(p.rest.map(v => v.id)).size, p.rest.length, where);
      // Окно открыли, каждое поле подтвердили тем же значением и закрыли.
      const same = [{ name }, { cost: p.cost, ...(p.price ? { price: p.price } : {}) }, { limit: p.limit }, ...(p.shape ? [{ shape: p.shape }] : []),
        { check: { kind: p.check.kind } }, { parts: p.parts },
        ...(p.shape === 'one' ? [{ count: p.count }, { reach: p.reach }] : []), ...(p.shape && !['one', 'self'].includes(p.shape) ? [{ size: p.size }] : [])];
      for (const edit of same) assert.deepEqual(buildMob(editAct(r, id, edit), c), c, where + JSON.stringify(edit));
    }
  }
  assert.ok(count > 1100, String(count));
});

test('Правка одной величины книжного действия не трогает остального', () => {
  for (const c of all) {
    const r = recipeOf(c);
    for (const { act: { id } } of r.acts) {
      const p = read(r, id), where = `${c.id} ${id}`, was = act(r, id);
      const renamed = act(edited(r, id, { name: 'Иначе' }), id);
      assert.deepEqual({ ...renamed, name: was.name }, was, where);
      if (p.parts.length) {
        const [first, ...others] = p.parts, now = edited(r, id, { parts: [{ ...first, n: first.n + 1 }, ...others] });
        assert.deepEqual(read(now, id).rest, p.rest, where);
        assert.equal(read(now, id).parts[0].n, first.n + 1, where);
        assert.deepEqual(act(edited(now, id, { parts: p.parts.map((v, i) => ({ ...read(now, id).parts[i], n: v.n })) }), id), was, where);
      }
      const day = edited(r, id, { limit: { kind: 'day', count: 3 } });
      assert.deepEqual(read(day, id).rest, p.rest, where);
      assert.ok(isMobRecipe(JSON.parse(JSON.stringify(day))) && isCreature(buildMob(day, face)), where);
    }
  }
});

test('Каждую строку сверх редактора можно убрать, действие остаётся целым', () => {
  for (const c of all) {
    const r = recipeOf(c);
    for (const { act: { id } } of r.acts) {
      const before = read(r, id);
      let now = r, left = before.rest.length + 40;
      for (let p = before; p.rest.length; p = read(now, id)) { assert.ok(left-- > 0, `${c.id} ${id}: ${JSON.stringify(p.rest)}`); now = editAct(now, id, { drop: p.rest[0].id }); }
      assert.ok(isMobRecipe(now) && isCreature(buildMob(now, face)), `${c.id} ${id}`);
    }
  }
});

// SRD 5.1, с. 265, 341, 350, 376, 380. Проглатывание — атака укусом с собственным последствием.
test('В копии моба «Проглатывание» бьёт изменённым укусом, не теряя условий и урона в начале хода', () => {
  for (const id of ['behir', 'giant-frog', 'giant-toad', 'remorhaz', 'tarrasque']) {
    const start = recipeOf(creature(id)), before = act(start, 'swallow');
    const parts = read(start, 'bite').parts.map(p => ({ ...p, n: p.n + 1 }));
    const now = edited(start, 'bite', { name: 'Пасть' }, { number: 24 }, { reach: 15 }, { parts });
    const bite = act(now, 'bite'), swallow = act(now, 'swallow');
    assert.deepEqual(swallow, { ...before, check: bite.check, target: { ...before.target, reach: 15 },
      outcome: { hit: [bite.outcome.hit[0], ...before.outcome.hit.slice(1)] } }, id);
    const bare = dropAct(now, 'bite');
    assert.equal(act(bare, 'swallow'), undefined, id);
    assert.ok(!bare.multi?.flat().some(a => ['bite', 'swallow'].includes(a.id)), id);
    assert.ok(isMobRecipe(bare), id);
  }
});

test('Кинжал с двумя типами урона за несколько правок', () => {
  const start = blankMob(), id = start.acts[0].act.id, r = edited(start, id, { name: 'Кинжал' }, { parts: [{ id: 'part-1', n: 1, d: 4, plus: 0, mod: true, type: 'piercing' }, { id: 'new', n: 3, d: 6, plus: 0, mod: false, type: 'necrotic' }] });
  const strong = editBody(r, { set: 'score', id: 'str', value: 16 });
  assert.deepEqual(act(strong, id).outcome.hit, [{ kind: 'damage', parts: [{ dice: { n: 1, d: 4, plus: 3 }, type: 'piercing' }, { dice: { n: 3, d: 6 }, type: 'necrotic' }] }]);
  assert.deepEqual(act(strong, id).check.bonus, { fixed: 5 });
  // Ловкость вместо Силы: за ней идут и попадание, и первая часть урона.
  const quick = editAct(editBody(strong, { set: 'score', id: 'dex', value: 18 }), id, { check: { own: 'dex' } });
  assert.deepEqual([act(quick, id).check.bonus, act(quick, id).outcome.hit[0].parts[0].dice], [{ fixed: 6 }, { n: 1, d: 4, plus: 4 }]);
});

test('Своё число держится при смене характеристик и возвращается к правилу', () => {
  const start = blankMob(), id = start.acts[0].act.id, own = editAct(start, id, { number: 15 });
  assert.deepEqual(read(own, id).check.number, { value: 15, rule: 2 });
  assert.equal(act(editBody(own, { set: 'score', id: 'str', value: 30 }), id).check.bonus.fixed, 15);
  const back = editAct(editBody(own, { set: 'score', id: 'str', value: 30 }), id, { number: null });
  assert.deepEqual(act(back, id).check.bonus, { fixed: 12 });
});

test('Прибавка сверх характеристики складывается с ней', () => {
  const start = editBody(blankMob(), { set: 'score', id: 'str', value: 16 }), id = start.acts[0].act.id, [part] = read(start, id).parts, r = editAct(start, id, { parts: [{ ...part, plus: 2 }] });
  assert.equal(act(r, id).outcome.hit[0].parts[0].dice.plus, 5);
  assert.deepEqual([read(r, id).parts[0].plus, read(r, id).parts[0].mod], [2, true]);
  assert.ok(isMobRecipe(JSON.parse(JSON.stringify(r))));
  assert.deepEqual(plainMobRecipe(r), r);
});

test('Все четырнадцать состояний и истощение, каждый срок', () => {
  assert.equal(actStatuses.length, 15);
  for (const kind of ['attack', 'save', 'auto']) for (const { id: status } of actStatuses) for (const term of status === 'exhaustion' ? [undefined] : ['turn', 'source', 'minute', 'stay', ...(kind === 'auto' ? [] : ['save'])]) {
    const start = blankMob(), id = start.acts[0].act.id, r = edited(start, id, { check: { kind } }, { status: { id: status, ...(term ? { term } : {}) } }), found = read(r, id);
    assert.deepEqual([found.status.id, found.status.term, found.rest], [status, term, []], `${kind} ${status} ${term}`);
    assert.ok(isCreature(buildMob(r, face)));
    assert.equal(read(editAct(r, id, { status: null }), id).status, undefined);
  }
});

test('Спасбросок после попадания: сложность от своей характеристики, своё число держится', () => {
  const start = editBody(blankMob(), { set: 'score', id: 'con', value: 18 }), id = start.acts[0].act.id;
  const r = editAct(start, id, { status: { id: 'poisoned', resist: 'con', own: 'con', term: 'save' } }), [, check] = act(r, id).outcome.hit;
  assert.deepEqual(check.check, { kind: 'save', ability: 'con', dc: { fixed: 14 } });
  assert.deepEqual(check.outcome.fail[0].effect.retry.check.dc, { fixed: 14 });
  const { status } = read(r, id), hard = editAct(r, id, { status: { ...status, dc: { value: 21, rule: 14 } } });
  assert.deepEqual(read(hard, id).status.dc, { value: 21, rule: 14 });
  assert.equal(act(editBody(hard, { set: 'score', id: 'con', value: 10 }), id).outcome.hit[1].check.dc.fixed, 21);
});

test('Своя сложность снята: повторный спасбросок снова идёт за первым, и состояние остаётся в редакторе', () => {
  const { recipe, id } = addKit(blankMob(), 'breath');
  const back = edited(recipe, id, { number: 15 }, { status: { id: 'frightened', term: 'save' } }, { number: null });
  const dcs = r => { const { check, outcome } = act(r, id); return [check.dc.fixed, outcome.fail[1].effect.retry.check.dc.fixed]; };
  const strong = editBody(back, { set: 'score', id: 'con', value: 20 });
  assert.deepEqual([dcs(back), dcs(strong)], [[10, 10], [15, 15]]);
  assert.deepEqual(read(strong, id).status, { id: 'frightened', term: 'save' });
  // Другая характеристика моба ведёт за собой обе, а снова своё число держат обе.
  const wise = edited(editBody(back, { set: 'score', id: 'wis', value: 18 }), id, { check: { own: 'wis' } });
  assert.deepEqual([dcs(wise), dcs(editBody(edited(strong, id, { number: 17 }), { set: 'score', id: 'con', value: 10 }))], [[14, 14], [17, 17]]);
});

test('Напечатанная сложность не меняется, когда у книжного действия сменили состояние', () => {
  let seen = 0;
  for (const c of all) for (const { act: { id } } of recipeOf(c).acts) {
    const r = recipeOf(c), { status } = read(r, id);
    if (!status?.dc) continue;
    const now = read(editAct(r, id, { status: { ...status, id: 'poisoned', term: 'stay' } }), id).status;
    assert.deepEqual([now.dc, now.resist], [status.dc, status.resist], `${c.id} ${id}`);
    seen++;
  }
  assert.ok(seen > 5, String(seen));
});

test('Форма, проверка и цена меняются по правилам', () => {
  const start = blankMob(), id = start.acts[0].act.id, area = editAct(start, id, { shape: 'cone' });
  // Областью не бьют броском атаки: проверка становится спасброском.
  assert.deepEqual([read(area, id).check.kind, act(area, id).target], ['save', { kind: 'area', shape: 'cone', size: 15, reach: 0, from: 'self' }]);
  assert.deepEqual(read(area, id).rest, []);
  const back = editAct(area, id, { check: { kind: 'attack' } });
  assert.equal(act(back, id).target.kind, 'creature');
  assert.ok(act(back, id).outcome.hit && !act(back, id).outcome.fail);
  const self = editAct(start, id, { shape: 'self' });
  assert.deepEqual([act(self, id).check, act(self, id).outcome], [undefined, {}]);
  const multi = setStrikes(start, 0, id, 2);
  assert.deepEqual(multi.multi, [[{ id, n: 2 }]]);
  assert.equal(editAct(multi, id, { cost: 'bonus' }).multi, undefined);
  assert.equal(dropAct(multi, id).multi, undefined);
  assert.equal(act(editAct(start, id, { cost: 'reaction' }), id).when.trigger, 'ready');
});

test('Дубль встаёт следом под своим номером и живёт отдельно', () => {
  const r = recipeOf(creature('adult-red-dragon')), [first] = r.acts, { recipe, id } = copyAct(r, first.act.id);
  assert.equal(recipe.acts[1].act.id, id);
  assert.ok(!id.includes(':') && recipe.acts.length === r.acts.length + 1 && recipe.acts[1].act.name === first.act.name + ' 2');
  assert.deepEqual(buildMob(editAct(recipe, id, { name: 'Другое' }), creature('adult-red-dragon')).acts[0], creature('adult-red-dragon').acts[0]);
});

test('Готовые действия собираются и видны редактору целиком', () => {
  for (const { id: kit } of actKits) {
    const { recipe, id } = addKit(blankMob(), kit);
    assert.deepEqual(read(recipe, id).rest, [], kit);
    assert.ok(isMobRecipe(recipe) && isCreature(buildMob(recipe, face)), kit);
  }
});

test('Запретов нет: нули, огромные числа, пустое имя, десять типов', () => {
  const start = blankMob(), id = start.acts[0].act.id, ten = Object.keys(DAMAGE_TYPES).slice(0, 10);
  const parts = ten.map((type, i) => ({ id: 'n' + i, n: i ? 999 : 0, d: 12, plus: i ? 999 : 0, mod: false, type }));
  const r = edited(start, id, { name: '' }, { parts }, { reach: 0 }, { count: 0 }, { number: 9999 });
  const back = JSON.parse(JSON.stringify(plainMobRecipe(r)));
  assert.ok(isMobRecipe(back) && isCreature(buildMob(back, face)));
  assert.equal(read(back, id).parts.length, 10);
  assert.equal(act(back, id).name, 'Действие');
  const bare = editAct(start, id, { parts: [] });
  assert.deepEqual(act(bare, id).outcome, {});
  assert.deepEqual(tryAct(act(bare, id), () => 5).dice, []);
});

test('Проба: двадцать удваивает кости удара, прибавка одна', () => {
  const { recipe, id } = addKit(editBody(blankMob(), { set: 'score', id: 'dex', value: 16 }), 'dagger'), one = act(recipe, id);
  const plain = tryAct(one, d => d === 20 ? 11 : 1), crit = tryAct(one, d => d === 20 ? 20 : 1);
  assert.deepEqual([plain.total, plain.crit, plain.dice.length, plain.sums], [16, undefined, 4, [{ amount: 4, type: 'piercing' }, { amount: 3, type: 'necrotic' }]]);
  assert.deepEqual([crit.crit, crit.dice.length, crit.sums], [true, 8, [{ amount: 5, type: 'piercing' }, { amount: 6, type: 'necrotic' }]]);
  assert.equal(meanOf(one), 16);
});

test('Проба лечащего заклинания показывает кости и сколько хитов вернётся', () => {
  const tried = id => { const r = addSpell(blankMob(), spells[id], { kind: 'day', count: 1 }); return tryAct(act(r.recipe, r.id), () => 3); };
  // PHB RU, с. 235, 261, 269: «Лечение ран», «Полное исцеление», «Псевдожизнь».
  assert.deepEqual(tried('cure-wounds'), { dice: [{ d: 8, v: 3, type: 'healing' }], sums: [{ amount: 3, kind: 'heal' }] });
  assert.deepEqual(tried('false-life'), { dice: [{ d: 4, v: 3, type: 'healing' }], sums: [{ amount: 7, kind: 'temp' }] });
  assert.deepEqual(tried('heal'), { dice: [], sums: [{ amount: 70, kind: 'heal' }] });
  const silent = mobSpells.filter(s => /"kind":"(heal|temp)"/.test(JSON.stringify(s.outcome)) && !tried(s.id).sums.some(x => x.kind));
  assert.deepEqual(silent.map(s => s.id), []);
});

test('Любое заклинание каталога становится действием моба за ячейку и в день', () => {
  assert.equal(mobSpells.length, 477);
  assert.deepEqual(mobSpells.filter(s => s.check?.kind === 'ability' && s.check.ability === 'casting')
    .map(s => s.id).sort(), ['counterspell', 'dispel-magic']);
  const wise = editBody(blankMob(), { set: 'score', id: 'wis', value: 18 });
  for (const spell of mobSpells) for (const kind of spell.spell.level ? ['slot', 'day'] : ['none']) {
    const { recipe, id } = addSpell(wise, spell, { kind, count: kind === 'slot' ? spell.spell.level : 2 }), one = act(recipe, id), where = `${id} ${kind}`;
    assert.ok(isMobRecipe(JSON.parse(JSON.stringify(recipe))) && isCreature(buildMob(recipe, face)), where);
    assert.deepEqual([recipe.magic.ability, read(recipe, id).limit.kind], ['wis', kind], where);
    if (kind === 'slot') assert.equal(recipe.slots[spell.spell.level - 1], 1, where);
    // Проверка против круга чужого заклинания не использует Сл моба.
    if (spell.check?.kind === 'ability' && spell.check.ability === 'casting') {
      assert.deepEqual(one.check, { kind: 'ability', ability: 'casting', dc: { base: 10, plus: 'spellLevel' }, auto: 'slotAtLeastTarget' }, where);
    } else if (one.check) assert.equal((one.check.dc ?? one.check.bonus).fixed, (one.check.kind === 'attack' ? 4 : 12) + masteryOf(recipe), where);
  }
});

test('Все формы места после сохранения моба сохраняют приказы и дают Сл заклинателя', async () => {
  const { customTemplate } = await load("engine/custom");
  const { ref } = await load("engine/book");
  // В новой записи направление ветра — отдельная точка. Пять видов ветра
  // и пять видов водной области выбираются при создании и затем действием.
  for (const rule of ["control-winds","control-water"]) {
    const spell = spells[rule], source = book.of("spell","spell:" + rule);
    const { recipe } = addSpell(blankMob(),spell,{kind:"slot",count:spell.spell.level});
    const saved = copy(plainMobRecipe(recipe));
    assert.ok(isMobRecipe(saved),rule);
    const record = buildMob(saved,face);
    assert.ok(isCreature(record),rule);
    const first = customTemplate(book,"a",record);
    const commands = source.parts[0].do.find(step => step.do === "pick");
    assert.equal(commands.from.length,5);
    for (const choice of commands.from) {
      const w = arena(book.extend([first]),copy([monster(first,"a","red",at(0))]),{terrain:()=>["water"]});
      // Цель за пределами досягаемости воронки, чтобы урон самому магу
      // не оборвал сосредоточение до следующего действия.
      const command = { type:"use", actor:"a", skill:ref(first.card.actions.at(-1)) };
      const id = ref(choice.option);
      const result = play(w,command,q => q.kind === "point" ? at(23) : q.options?.some(o=>o.id===id) ? [id] : respond(q));
      assert.equal(result.kind,"done",rule + " " + result.reason);
      assert.equal(result.after.actors.a.spellDc,record.magic.dc);
      assert.equal(result.after.actors.a.slots[spell.spell.level],0);
      const zone = choice.do.find(d=>d.do==="place").what;
      assert.ok(result.after.active.some(a => a.ref === ref(zone)),zone.id);
      const domain = result.after.active.find(a=>a.ref==="zone:" + rule);
      assert.ok(domain);
      w.state=copy(result.after);
      const next = play(w,{type:"next",actor:"a"},q=>respond(q));
      assert.equal(next.kind,"done",next.reason);
      w.state=next.after;
      const changes = cards(w,"a").find(c=>c.command.active===domain.key);
      assert.ok(changes && !changes.reason,rule);
      const newMode = commands.from.find(c=>c!==choice);
      const change = play(w,changes.command,q=>respond(q,{option:ref(newMode.option)}));
      assert.equal(change.kind,"done",change.reason);
      assert.ok(!change.after.active.some(a=>a.ref===ref(zone)));
      assert.ok(change.after.active.some(a=>a.ref===ref(newMode.do.find(d=>d.do==="place").what)));
    }
  }
});

test('Ячейка не ниже круга заклинания, лишняя за собой не остаётся', () => {
  const find = id => mobSpells.find(s => s.id === id), slot = count => ({ limit: { kind: 'slot', count } }), day = { limit: { kind: 'day', count: 1 } };
  const paid = (r, id) => act(r, id).cost.find(c => 'slot' in c);
  const daily = addSpell(blankMob(), find('fireball'), { kind: 'day', count: 1 }), ball = addSpell(blankMob(), find('fireball'), { kind: 'slot', count: 3 }), id = ball.id;
  const low = edited(daily.recipe, daily.id, slot(1));
  assert.deepEqual([paid(low, daily.id), low.slots], [{ slot: 3 }, [0, 0, 1]]);
  assert.deepEqual(edited(ball.recipe, id, slot(4), slot(5), slot(4), slot(3)).slots, [0, 0, 1]);
  assert.deepEqual([edited(ball.recipe, id, day).slots, dropAct(ball.recipe, id).slots, dropAct(ball.recipe, id).autoSlots], [undefined, undefined, undefined]);
  // Ячейки, названные мастером, остаются: и две, и одна.
  assert.deepEqual(edited(setSlots(ball.recipe, 3, 2), id, slot(4)).slots, [0, 0, 2, 1]);
  assert.deepEqual(edited(setSlots(setSlots(ball.recipe, 3, 2), 3, 1), id, slot(4), day).slots, [0, 0, 1]);
  // Нужная другому заклинанию остаётся, пока нужна.
  const two = addSpell(ball.recipe, find('fly'), { kind: 'slot', count: 3 }), moved = edited(two.recipe, id, slot(5));
  assert.deepEqual([moved.slots, edited(moved, two.id, day).slots], [[0, 0, 1, 0, 1], [0, 0, 0, 0, 1]]);
  // Ячейки книги не трогаются, а вернувшийся круг возвращает и напечатанную опасность.
  const lich = recipeOf(creature('lich')), own = lich.acts.find(({ act }) => act.cost.some(c => 'slot' in c)).act, was = own.cost.find(c => 'slot' in c).slot;
  const back = edited(lich, own.id, slot(9), slot(was));
  assert.deepEqual([back.slots, back.autoSlots, crOf(back).exact], [lich.slots, undefined, true]);
  // Заговору ячейка не нужна.
  const ray = addSpell(blankMob(), find('fire-bolt'), { kind: 'slot', count: 1 }), still = edited(ray.recipe, ray.id, slot(1));
  assert.deepEqual([paid(still, ray.id), still.slots, read(still, ray.id).limit.kind], [undefined, undefined, 'none']);
  // Отметка переживает сохранение.
  assert.ok(isMobRecipe(ball.recipe) && !isMobRecipe({ ...ball.recipe, autoSlots: [0] }));
  assert.deepEqual(plainMobRecipe(ball.recipe).autoSlots, [3]);
});

test('Числа заклинания идут за характеристикой моба, ячейки меняются', () => {
  const find = id => mobSpells.find(s => s.id === id), wise = editBody(blankMob(), { set: 'score', id: 'wis', value: 18 });
  const healed = addSpell(wise, find('cure-wounds'), { kind: 'slot', count: 1 }), ball = addSpell(healed.recipe, find('fireball'), { kind: 'day', count: 1 });
  assert.deepEqual(act(ball.recipe, 'cure-wounds').outcome.always[0].dice, { n: 1, d: 8, plus: 4 });
  const smart = setCaster(editBody(ball.recipe, { set: 'score', id: 'int', value: 24 }), 'int');
  assert.deepEqual([act(smart, 'fireball').check.dc.fixed, act(smart, 'cure-wounds').outcome.always[0].dice.plus], [17, 7]);
  assert.deepEqual([setSlots(smart, 3, 2).slots, setSlots(setSlots(smart, 3, 2), 3, 0).slots], [[1, 0, 2], [1]]);
  // У лича заклинания уже есть: новое берёт его характеристику и его же сложность, 20 (SRD 5.1, с. 324).
  const lich = addSpell(recipeOf(creature('lich')), find('hold-person'), { kind: 'slot', count: 2 });
  assert.equal(act(lich.recipe, lich.id).check.dc.fixed, 20);
  assert.equal(act(lich.recipe, lich.id).outcome.fail[0].effect.retry.check.dc.fixed, 20);
});
