// План броска: примеры M-… из src/data/examples.ts, переброс, минимальная грань, три способа ввода.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDamageTypes } from '@garizs/dnd-core/combat';
import { parseDice } from '@garizs/dnd-core/dice';
import { attackRollOutcome, damageParts, markedFaces, nextDie, planChance, planD20, preparedD20, withEdges, planDamage, resolveRoll, rollBounds, rollFaces, withDie, withMode } from '@garizs/dnd-core/plan';

const table = (plan, ...faces) => { const a = resolveRoll(plan, { by: 'table', faces }); assert.ok(a.ok, JSON.stringify(a)); return a.result; };
test('TCE RU, с. 45. Преимущество и помеха до к20, в том числе уже погашенные', () => {
  const ask = { kind: 'save', label: 'Сила', min: 3, dice: [{ d: 4 }] };
  const both = preparedD20({ ...ask, mode: 'advantage', disadvantage: true });
  assert(both.opposed && !('opposed' in both.plan));
  assert.deepEqual(withEdges(both.plan, ['advantage'], both.opposed), both.plan);
  const plain = planD20(ask);
  assert.deepEqual(withEdges(plain, ['disadvantage', 'advantage', 'advantage']), plain);
  for (const mode of ['advantage', 'disadvantage']) {
    const altered = withEdges(plain, [mode]);
    assert.deepEqual(altered, planD20({ ...ask, mode }));
    assert.deepEqual(withEdges(altered, [mode === 'advantage' ? 'disadvantage' : 'advantage']), plain);
    assert.equal(table(altered, 4, 15, 3).total, mode === 'advantage' ? 18 : 7);
  }
});

const dagger = crit => planDamage('Психический кинжал', [{ label: 'Кинжал', type: 'piercing', dice: parseDice('1d4+3') }, { label: 'Психический', type: 'psychic', dice: parseDice('3d6') }], crit);
const psychic = new Map([['psychic', { resistant: true }]]);
const bless = { d: 4, source: 'Благословение', by: 'b1' }, bane = { d: 4, negative: true, source: 'Порча', by: 'b2' };

test('M-1, M-2: два типа урона, сопротивление одному, крит удваивает только кости', () => {
  const hit = dagger(false), a = applyDamageTypes(damageParts(hit, table(hit, 2, 4, 4, 4)), psychic);
  assert.deepEqual(a, { amounts: [{ type: 'piercing', raw: 5, amount: 5 }, { type: 'psychic', raw: 12, amount: 6 }], total: 11 });
  const crit = dagger(true), b = applyDamageTypes(damageParts(crit, table(crit, 2, 3, 4, 4, 4, 4, 4, 4)), psychic);
  assert.deepEqual(crit.groups.map(g => g.dice.length), [2, 6]);
  assert.deepEqual(b.amounts.map(p => [p.raw, p.amount]), [[8, 8], [24, 12]]);
  assert.equal(b.total, 20);
});

test('M-3: атака +6 с «Благословением» и отравлением, 19 и 2, к4 = 4', () => {
  const plan = planD20({ kind: 'attack', label: 'Атака', bonus: [{ label: 'СИЛ', value: 4 }, { label: 'Мастерство', value: 2 }], disadvantage: true, dice: [bless] });
  const r = table(plan, 19, 2, 4);
  assert.equal(r.total, 12);
  assert.equal(r.natural, 2);
  assert.deepEqual(r.dropped, [0]);
  assert.deepEqual(r.parts, [{ label: 'к20', value: 2 }, { label: 'Благословение', source: 'Благословение', value: 4 }, { label: 'СИЛ', value: 4 }, { label: 'Мастерство', value: 2 }]);
  assert.equal(attackRollOutcome(plan, r, 12).hit, true);
});

test('Для к8, к12 и к100 при ручном вводе действуют границы самой кости', () => {
  for (const sides of [8, 12, 100]) {
    const plan = { kind: 'check', mode: 'normal', label: 'Бросок', critFrom: 20, groups: [{ label: 'Бросок', dice: [{ d: sides }], flat: 0 }] };
    for (const input of [n => ({ by: 'hand', sums: [n] }), n => ({ by: 'self', totals: [n] })]) {
      for (const n of [0, sides + 1]) assert.deepEqual(resolveRoll(plan, input(n)),
        { ok: false, error: 'range', group: 0, min: 1, max: sides });
      for (const n of [1, sides]) assert.equal(resolveRoll(plan, input(n)).result.total, n);
    }
  }
});

test('M-13: невозможное число отклоняется с границами, забытая грань тоже', () => {
  const attack = planD20({ kind: 'attack', label: 'Атака', bonus: 6 }), blessed = planD20({ kind: 'attack', label: 'Атака', bonus: 6, dice: [bless] });
  assert.deepEqual(resolveRoll(attack, { by: 'self', totals: [27] }), { ok: false, error: 'range', group: 0, min: 7, max: 26 });
  assert.deepEqual(resolveRoll(attack, { by: 'self', totals: [999] }), { ok: false, error: 'range', group: 0, min: 7, max: 26 });
  assert.deepEqual(rollBounds(blessed).total, [8, 30]);
  assert.deepEqual(resolveRoll(blessed, { by: 'self', totals: [26] }), { ok: false, error: 'natural', faces: [1, 20] });
  assert.deepEqual(resolveRoll(blessed, { by: 'self', totals: [12], natural: 20 }), { ok: false, error: 'range', group: 0, min: 27, max: 30 });
  assert.deepEqual(resolveRoll(blessed, { by: 'hand', sums: [15] }), { ok: false, error: 'natural', faces: [1, 20] });
  // Без других костей грань видна из итога, даже если её не отметили.
  assert.equal(resolveRoll(attack, { by: 'self', totals: [26] }).result.natural, 20);
  assert.equal(resolveRoll(attack, { by: 'self', totals: [25], natural: 20 }).error, 'natural');
  assert.deepEqual(resolveRoll(attack, { by: 'hand', faces: [21] }), { ok: false, error: 'face', at: 0 });
  assert.equal(resolveRoll(attack, { by: 'hand', faces: [5, 5] }).error, 'face');
  assert.equal(resolveRoll(blessed, { by: 'hand', faces: [5] }).next.die.d, 4);
  // Воитель называет и 19: иначе крита не узнать.
  const champion = planD20({ kind: 'attack', label: 'Атака', bonus: 6, critFrom: 19, dice: [bless] });
  assert.deepEqual(markedFaces(champion), [1, 19, 20]);
  const crit = resolveRoll(champion, { by: 'self', totals: [28], natural: 19 }).result;
  assert.equal(attackRollOutcome(champion, crit, 40).critical, true);
  assert.equal(attackRollOutcome(champion, resolveRoll(champion, { by: 'self', totals: [28], natural: 0 }).result, 40).hit, false);
  assert.deepEqual(rollBounds(dagger(false)).groups, [[4, 7], [3, 18]]);
});

test('«Везучий» перебрасывает единицу один раз, и только одну кость из двух (PHB RU, с. 28 и 173)', () => {
  const one = planD20({ kind: 'check', label: 'Проверка', bonus: 2, reroll: [1] });
  assert.equal(nextDie(one, [1]).again, true);
  assert.equal(nextDie(one, [7]), undefined);
  assert.deepEqual([table(one, 1, 14).total, table(one, 1, 1).total, table(one, 1, 14).dropped], [16, 3, [0]]);
  assert.equal(resolveRoll(one, { by: 'hand', faces: [1] }).error, 'count');
  const pair = planD20({ kind: 'attack', label: 'Атака', bonus: 0, reroll: [1], disadvantage: true });
  assert.equal(table(pair, 1, 13, 18).total, 13);
  assert.equal(table(pair, 1, 1, 18).total, 1);
  assert.equal(table({ ...pair, mode: 'advantage' }, 1, 1, 18).total, 18);
  // Переброс идёт после всех костей части, поэтому кость «Благословения» не путается с ним.
  assert.equal(table(planD20({ kind: 'save', label: 'Спасбросок', reroll: [1], dice: [bless] }), 1, 3, 11).total, 14);
});

test('«Эльфийская точность»: при преимуществе меньшая к20 бросается ещё раз (XGE RU, с. 75)', () => {
  const ask = mode => planD20({ kind: 'attack', label: 'Атака', bonus: 5, thrice: true, ...mode }), keen = ask({ advantage: true });
  assert.equal(nextDie(keen, [4, 11]).again, true);
  assert.deepEqual([table(keen, 4, 11, 17).total, table(keen, 4, 11, 17).dropped], [22, [0, 1]]);
  assert.deepEqual([table(keen, 11, 4, 2).total, table(keen, 11, 4, 2).dropped], [16, [1, 2]]);
  // Двадцатку не улучшить, а без преимущества и с помехой третьей кости нет.
  assert.deepEqual([nextDie(keen, [20, 3]), nextDie(ask({}), [4]), nextDie(ask({ disadvantage: true }), [4, 11])], [undefined, undefined, undefined]);
  // Лучшая из трёх: КД 16 с +5 — это 11 и выше, мимо все три с долей (10 / 20)³.
  assert.ok(Math.abs(planChance(keen, 16) - 0.875) < 1e-9);
  assert.ok(Math.abs(planChance(ask({}), 16) - 0.5) < 1e-9);
});

test('«Надёжный талант»: 9 и меньше считается за 10, сама грань сохраняется (PHB RU, с. 96)', () => {
  const plan = planD20({ kind: 'check', label: 'Скрытность', bonus: 7, min: 10 });
  assert.deepEqual([table(plan, 4).total, table(plan, 4).natural, table(plan, 15).total], [17, 4, 22]);
  assert.deepEqual(rollBounds(plan).total, [17, 27]);
  assert.equal(resolveRoll(plan, { by: 'self', totals: [16] }).ok, false);
  assert.equal(resolveRoll(plan, { by: 'self', totals: [17] }).ok, true);
  assert.equal(resolveRoll(plan, { by: 'hand', sums: [4] }).result.total, 17);
});

test('«Сражение большим оружием»: каждая 1 и 2 перебрасывается, новая остаётся (PHB RU, с. 72)', () => {
  const plan = planDamage('Двуручный меч', [{ label: 'Меч', type: 'slashing', dice: parseDice('2d6+3'), reroll: [1, 2] }]);
  assert.equal(table(plan, 1, 2, 6, 1).total, 10);
  assert.equal(table(plan, 5, 2, 6).total, 14);
});

test('кость после броска, смена режима и крит с костями только для крита', () => {
  const plan = planD20({ kind: 'check', label: 'Проверка', bonus: 1, reroll: [1], advantage: true });
  const late = withDie(plan, [1, 5, 9], { d: 4, source: 'Указание', by: 'g' }, 3);
  assert.deepEqual(late.faces, [1, 5, 3, 9]);
  assert.equal(table(late.plan, ...late.faces).total, 13);
  const plain = withMode(planD20({ kind: 'attack', label: 'Атака', bonus: 3, dice: [bane] }), 'advantage');
  assert.deepEqual(plain.groups[0].dice.map(d => d.d), [20, 20, 4]);
  assert.equal(table(plain, 4, 11, 2).total, 12);
  assert.equal(table(plain, 4, 11, 2).modeByHand, true);
  assert.deepEqual(withMode(plain, 'normal').groups[0].dice.map(d => d.d), [20, 4]);
  const crit = planDamage('Топор', [{ label: 'Топор', dice: parseDice('1d12+4'), critical: parseDice('1d12') }], true);
  assert.equal(crit.groups[0].dice.length, 3);
  assert.equal(table(crit, 12, 12, 12).total, 40);
});

// ── Перебор ──
let seed = 20261223;
const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
const pick = list => list[rnd(list.length)];
function randomPlan() {
  if (rnd(2)) return planDamage('Урон', Array.from({ length: 1 + rnd(3) }, (_, i) => ({ label: 'Часть ' + i, type: pick(['fire', 'cold', 'force']),
    dice: { dice: [{ n: rnd(5), d: pick([4, 6, 8, 10, 12]) }, ...(rnd(6) ? [] : [{ n: -1, d: 4 }])].filter(t => t.n), flat: rnd(12) - 3 }, reroll: rnd(4) ? [] : [1, 2], min: rnd(5) ? 0 : 2 })), !rnd(4));
  const mode = pick(['normal', 'advantage', 'disadvantage']);
  return planD20({ kind: pick(['attack', 'save', 'check', 'initiative', 'death', 'concentration']), label: 'Бросок', bonus: rnd(21) - 5, mode, critFrom: pick([18, 19, 20, 20]),
    dice: Array.from({ length: pick([0, 0, 1, 2]) }, () => ({ d: pick([4, 6, 8]), source: 'Эффект', ...(rnd(3) ? {} : { negative: true }) })), reroll: rnd(5) ? [] : [1], min: rnd(6) ? 0 : 10 });
}

test('10 000 планов: одни грани дают один исход во всех трёх способах, число вне границ не проходит', () => {
  for (let i = 0; i < 10_000; i++) {
    const plan = randomPlan(), faces = rollFaces(plan, d => 1 + rnd(d)), r = table(plan, ...faces), { groups, total } = rollBounds(plan), marked = markedFaces(plan);
    const say = JSON.stringify([plan, faces]);
    assert.ok(r.total >= total[0] && r.total <= total[1], say);
    assert.equal(r.parts.reduce((n, p) => n + p.value, 0), r.total, say);
    assert.equal(r.groups.reduce((n, v) => n + v, 0), r.total, say);
    const same = input => {
      const a = resolveRoll(plan, input);
      assert.ok(a.ok, say + JSON.stringify([input, a]));
      assert.deepEqual([a.result.total, a.result.groups], [r.total, r.groups], say);
      if (plan.kind === 'attack') for (const ac of [5, r.total, r.total + 1, 30]) assert.deepEqual(attackRollOutcome(plan, a.result, ac), attackRollOutcome(plan, r, ac), say);
      return a.result;
    };
    assert.equal(same({ by: 'hand', faces }).natural, r.natural);
    const extra = plan.kind !== 'damage' && plan.groups[0].dice.some(d => d.source);
    const natural = r.natural === undefined ? undefined : marked.includes(r.natural) ? r.natural : 0;
    same({ by: 'self', totals: r.groups, ...(natural === undefined ? {} : { natural }) });
    if (plan.kind === 'damage') same({ by: 'hand', sums: r.groups.map((v, g) => v - plan.groups[g].flat) });
    else if (extra) assert.equal(resolveRoll(plan, { by: 'self', totals: r.groups }).error, 'natural', say);
    else same({ by: 'hand', sums: [r.natural] });
    for (const [g, [lo, hi]] of groups.entries()) for (const bad of [lo - 1, hi + 1, 999, r.groups[g] + .5]) {
      const a = resolveRoll(plan, { by: 'self', totals: r.groups.map((v, j) => j === g ? bad : v), natural });
      assert.equal(a.error, 'range', say);
    }
  }
});

test('все возможные броски малых планов принимаются, остальные отклоняются', () => {
  let plans = 0, answers = 0;
  while (plans < 150) {
    const plan = randomPlan(), size = plan.groups.flatMap(g => g.dice).reduce((n, d) => n * d.d, 1);
    if (size > 1700 || plan.groups.length > 1 || plan.groups[0].dice.some(d => d.min || d.reroll)) continue;
    plans++;
    const seen = new Set(), marked = markedFaces(plan), go = faces => {
      const next = nextDie(plan, faces);
      if (next) { for (let f = 1; f <= next.die.d; f++) go([...faces, f]); return; }
      const { total, natural } = table(plan, ...faces);
      seen.add(total + '/' + natural);
      seen.add(total + '/' + (natural === undefined || marked.includes(natural) ? natural : 0));
    };
    go([]);
    const [lo, hi] = rollBounds(plan).total;
    for (let total = lo - 2; total <= hi + 2; total++) for (const natural of plan.kind === 'damage' ? [undefined] : Array.from({ length: 21 }, (_, n) => n)) {
      answers++;
      assert.equal(resolveRoll(plan, { by: 'self', totals: [total], natural }).ok, seen.has(total + '/' + natural), JSON.stringify([plan, total, natural]));
    }
  }
  assert.ok(answers > 20_000);
});

test('шанс считается со всеми костями и перебросами (PHB RU, с. 173, 194, 75)', () => {
  const near = (plan, need, percent) => assert.ok(Math.abs(planChance(plan, need) * 100 - percent) < 1e-9, planChance(plan, need) + ' вместо ' + percent);
  const attack = more => planD20({ kind: 'attack', label: 'Атака', bonus: 5, ...more });
  near(attack(), 15, 55);
  near(attack({ advantage: true }), 15, 79.75);
  near(attack({ disadvantage: true }), 15, 30.25);
  near(attack({ dice: [bless] }), 15, 67.5);
  near(attack({ dice: [bless], advantage: true }), 15, 89.125);
  near(attack(), 30, 5);
  near(attack({ critFrom: 18 }), 30, 15);
  near(attack({ reroll: [1] }), 15, 57.75);
  near(planD20({ kind: 'save', label: 'Спасбросок', bonus: 2 }), 13, 50);
  // У спасброска 1 и 20 — обычные грани (SRD 5.1, с. 76, 83).
  near(planD20({ kind: 'save', label: 'Спасбросок', bonus: 9 }), 10, 100);
  near(planD20({ kind: 'save', label: 'Спасбросок', bonus: 0 }), 21, 0);
});

test('шанс равен полному перебору граней', () => {
  const count = (plan, need) => {
    let chance = 0;
    const go = (faces, share) => {
      const next = nextDie(plan, faces);
      if (next) { for (let f = 1; f <= next.die.d; f++) go([...faces, f], share / next.die.d); return; }
      const r = table(plan, ...faces);
      if (plan.kind === 'attack' ? attackRollOutcome(plan, r, need).hit : r.total >= need) chance += share;
    };
    go([], 1);
    return chance;
  };
  for (const kind of ['attack', 'check']) for (const more of [{}, { advantage: true }, { disadvantage: true }]) {
    for (const own of [{}, { reroll: [1] }, { min: 10 }, { min: 10, reroll: [1, 2] }, { dice: [bane] }, { dice: [{ ...bless, reroll: [1] }], critFrom: 19 }]) {
      const plan = planD20({ kind, label: 'Бросок', bonus: 5, ...more, ...own });
      for (const need of [4, 12, 15, 25]) assert.ok(Math.abs(planChance(plan, need) - count(plan, need)) < 1e-9, JSON.stringify([plan, need, planChance(plan, need), count(plan, need)]));
    }
  }
});

test('грани распределены поровну на всём диапазоне случайности', () => {
  for (const d of [4, 6, 8, 10, 12, 20]) {
    const plan = planDamage('Кость', [{ label: 'Кость', dice: { n: 1, d } }]), seen = Array(d).fill(0);
    for (let i = 0; i < d * 100; i++) seen[rollFaces(plan, sides => 1 + Math.floor((i + .5) / (d * 100) * sides))[0] - 1]++;
    assert.deepEqual(seen, Array(d).fill(100));
  }
});
