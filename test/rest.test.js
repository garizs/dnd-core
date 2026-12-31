// Отдых: PHB RU, с. 66, 102, 115, 186, 198, 291. XGE, с. 59.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hitDiceRecoveryLimit } from '@garizs/dnd-core/resources';
import { longRestWaitSeconds, restSchedule, recoveryFor, baseRest, creatureRest, hitDieRoll, longRestWait, restExcess, restMinutes } from '@garizs/dnd-core/rest';

const none = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const slots = (max, used) => ({ max: [...max, ...none].slice(0, 9), used: [...used, ...none].slice(0, 9) });
const pool = (id, max, used, reset = 'long') => ({ id, max, used, reset, unlimited: false });
const hero = (more = {}) => ({ level: 5, hp: { current: 10, max: 24, temp: 3 }, slots: slots([4, 3, 2], [2, 1]), pact: { max: 2, used: 1 },
  resources: [pool('rage', 3, 2), pool('second-wind', 1, 1, 'short')], exhaustion: 2, ...more });
const used = (body, id) => body.resources.find(r => r.id === id).used;

test('Кость хитов: минимум ноль, «Песнь отдыха» сверху', () => {
  assert.deepEqual(hitDieRoll(5, 2), { raw: 7, total: 7, healing: 7 });
  assert.deepEqual(hitDieRoll(1, -2, 4), { raw: -1, total: 3, healing: 4 });
});

test('13.2. Новый долгий отдых кончается не раньше чем через сутки после прошлого', () => {
  assert.equal(longRestWait(undefined, 0), 0);
  assert.equal(longRestWait(4800, 4800), 960);
  assert.equal(longRestWait(4800, 4800 + 9595), 1);
  assert.equal(longRestWait(4800, 4800 + 9600), 0);
  assert.deepEqual(restMinutes, { short: 60, long: 480 });
});

test('13.2. Обычный сон, транс и отдых без сна, секунды на границе суток и округление Костей Хитов', () => {
  const schedule = id => restSchedule(id ? [{ id }] : [], 'long');
  assert.deepEqual(schedule(), { minutes: 480, sleep: 360 });
  assert.deepEqual(schedule('trance'), { minutes: 240, sleep: 240 });
  assert.deepEqual(schedule('sentrys-rest'), { minutes: 480, sleep: 0 });
  assert.deepEqual(restSchedule([{ id: 'trance' }], 'short'), { minutes: 60, sleep: 0 });
  for (const minutes of [240, 480, 540]) {
    const last = 123, start = last + 86400 - minutes * 60;
    assert.equal(longRestWaitSeconds(last, start - 1, minutes), 1);
    assert.equal(longRestWaitSeconds(last, start, minutes), 0);
    assert.equal(longRestWaitSeconds(last, start + 1, minutes), 0);
  }
  assert.deepEqual([1, 2, 3, 4, 5, 20].map(hitDiceRecoveryLimit), [1, 1, 1, 2, 2, 10]);
});

test('PHB, с. 68, 115. Восстановление считается по уровню своего класса, после начала отдыха предел неизменен', () => {
  const classes = [{ classId: 'wizard', level: 1 }, { classId: 'druid', level: 9 }];
  assert.equal(recoveryFor('arcane-recovery', classes), 1);
  assert.equal(recoveryFor('act:natural-recovery', classes), 5);
  assert.equal(recoveryFor('other', classes), undefined);
  const id = 'arcane-recovery';
  const row = { ...pool(id, 1, 0), recovery: 1 };
  const before = hero({ level: 10, resources: [row] });
  const attempt = (returned, recovery = 1) => ({ ...before, slots: slots([4, 3, 2], [2 - returned, 1]), resources: [{ ...row, used: 1, recovery }] });
  assert.equal(restExcess(before, attempt(1), 'short', 0), undefined);
  assert.equal(restExcess(before, attempt(2), 'short', 0), 'slots');
  assert.equal(restExcess(before, attempt(2, 5), 'short', 0), 'slots');
  assert.equal(restExcess(before, attempt(0, 5), 'short', 0), 'slots');
  assert.equal(restExcess(before, attempt(0, 5), 'long', 0), 'slots');
});

test('13.2. Без выбора: короткий возвращает своё, долгий — всё и ступень истощения', () => {
  const short = baseRest(hero(), 'short', 6), long = baseRest(hero(), 'long');
  assert.deepEqual(short.hp, { current: 16, max: 24, temp: 3 });
  assert.deepEqual([short.slots.used[0], short.pact.used, used(short, 'rage'), used(short, 'second-wind'), short.exhaustion], [2, 0, 2, 0, 2]);
  assert.deepEqual(long.hp, { current: 24, max: 24, temp: 0 });
  assert.deepEqual([long.slots.used, long.pact.used, used(long, 'rage'), long.exhaustion], [none, 0, 0, 1]);
  assert.equal(baseRest(hero({ hp: { current: 0, max: 24, temp: 0 } }), 'short', 9).hp.current, 0);
  for (const kind of ['short', 'long']) assert.equal(restExcess(hero(), baseRest(hero(), kind, 6), kind, 6), undefined);
});

test('Запасы, которые возвращаются частью', () => {
  const sorcerer = hero({ level: 20, resources: [pool('sorcery-points', 20, 9)] });
  assert.equal(used(baseRest(sorcerer, 'short'), 'sorcery-points'), 5);
  assert.equal(used(baseRest(sorcerer, 'long'), 'sorcery-points'), 0);
  assert.equal(restExcess(sorcerer, { ...sorcerer, resources: [pool('sorcery-points', 20, 4)] }, 'short', 0), 'resources');
  assert.equal(used(baseRest(hero({ level: 19, resources: [pool('sorcery-points', 19, 9)] }), 'short'), 'sorcery-points'), 9);
  const surge = n => hero({ resources: [pool('war-magic-power-surge', 3, n)] });
  assert.deepEqual([3, 2].map(n => used(baseRest(surge(n), 'short'), 'war-magic-power-surge')), [2, 2]);
  assert.equal(used(baseRest(surge(0), 'long'), 'war-magic-power-surge'), 2);
});

test('Пределы короткого: хиты по костям, ячейки за счёт «Магического восстановления»', () => {
  const before = hero({ resources: [pool('arcane-recovery', 1, 0)] });
  const after = (slotsUsed, spent, more) => ({ ...before, slots: slots([4, 3, 2], slotsUsed), resources: [pool('arcane-recovery', 1, spent)], ...more });
  assert.equal(restExcess(before, after([1], 1), 'short', 0), undefined);
  assert.equal(restExcess(before, after([0], 1), 'short', 0), 'slots');
  assert.equal(restExcess(before, after([1], 0), 'short', 0), 'slots');
  const high = hero({ level: 20, slots: slots([4, 3, 3, 3, 3, 2], [0, 0, 0, 0, 0, 1]), resources: [pool('arcane-recovery', 1, 0)] });
  assert.equal(restExcess(high, { ...high, slots: slots([4, 3, 3, 3, 3, 2], []), resources: [pool('arcane-recovery', 1, 1)] }, 'short', 0), 'slots');
  const hp = (current, temp = 3) => ({ ...before, hp: { current, max: 24, temp } });
  assert.deepEqual([17, 18].map(n => restExcess(before, hp(n), 'short', 7)), [undefined, 'hp']);
  assert.equal(restExcess(before, hp(10, 4), 'short', 0), 'hp');
  assert.equal(restExcess(before, { ...before, exhaustion: 1 }, 'short', 0), 'exhaustion');
  assert.equal(restExcess(before, { ...before, exhaustion: 0 }, 'long', 0), 'exhaustion');
  // Хуже прежнего — не ошибка.
  assert.equal(restExcess(before, { ...hp(4), resources: [] }, 'short', 0), undefined);
});

test('Моб: перезарядка после любого отдыха, «в день» после долгого', () => {
  const spent = { left: [{ id: 'bite', n: 1 }], recharging: ['breath'], perDay: { legend: 2 } };
  assert.deepEqual(creatureRest(spent, 'short'), { perDay: { legend: 2 } });
  assert.equal(creatureRest(spent, 'long'), undefined);
  assert.equal(creatureRest(undefined, 'short'), undefined);
});