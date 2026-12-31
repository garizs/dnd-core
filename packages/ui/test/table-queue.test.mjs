import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { InitiativeTrack, tvWindow } = await load("table/InitiativeTrack");
const { LogEntry, LogFeed } = await load("table/LogFeed");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
const nothing = () => {};
const hound = { id: "h2", name: "Гончая", tag: "2", color: "#c96", art: "beast:wolf" };
const full = { ...hound, health: { kind: "exact", current: 23, max: 45 }, ac: 15, reaction: "spent", hidden: true, now: true, marks: [{ art: "condition:poisoned", name: "Отравлен" }] };
const track = props => html(h(InitiativeTrack, { view: "gm", phase: "fight", round: 3, seats: [full], onPick: nothing, onOpen: nothing, onMove: nothing, ...props }));
const entry = (value, props) => html(h(LogEntry, { entry: { id: "e", kind: "fight", title: "Кинжал", art: "item:dagger", ...value }, onUndo: nothing, ...props }));
const people = n => Array.from({ length: n }, (_, i) => ({ id: String(i + 1), name: "Гоблин", color: "#c96" }));
/** The tag that holds the given mark. */
const tag = (markup, mark) => markup.match(new RegExp(`<[^>]*${mark}[^>]*>`))?.[0] ?? "";

test("имя места называет всё, что пришло", () => {
  const seat = tag(track(), 'data-part="seat"');
  assert.match(seat, /aria-label="Гончая 2, 23 из 45, КД 15, ходит, реакция потрачена, отравлен, скрыта"/);
  assert.match(seat, /aria-current="step"/);
  assert.match(track(), /aria-label="Раунд 3"/);
});

test("без хитов и КД в разметке нет ни их, ни догадки", () => {
  const { health, ac, ...enemy } = full;
  const markup = track({ view: "phone", seats: [enemy], onMove: undefined });
  assert.doesNotMatch(markup, /23|45|КД|15 |tb-hp|\?/);
  assert.match(markup, /aria-label="Гончая 2, ходит/);
  const share = track({ view: "phone", seats: [{ ...enemy, health: { kind: "share", share: .5 } }] });
  assert.match(share, /tb-hp-now/);
});

test("окно ТВ начинается с ходящего и идёт по кругу", () => {
  const seats = people(30).map(seat => ({ ...seat, now: seat.id === "28" })), { shown, more } = tvWindow(seats, 12);
  assert.deepEqual(shown.map(({ id }) => Number(id)), [28, 29, 30, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(more, 18);
  const five = people(5).map(seat => ({ ...seat, now: seat.id === "4" }));
  assert.deepEqual(tvWindow(five, 12), { shown: five, more: 0 });
  assert.deepEqual(tvWindow(people(3), 0).shown.map(({ id }) => id), ["1"]);
  assert.deepEqual(tvWindow([], 5), { shown: [], more: 0 });
});

test("несколько ответов на одну просьбу отменяют по одному", () => {
  const [lev, mira] = people(2), row = (unit, own) => ({ unit, total: 12, need: 13, mark: "fail", own });
  const markup = entry({ targets: [row(lev, { id: "a" }), row(mira, { id: "b", undone: true })] });
  assert.equal(markup.match(/data-part="undo"/g).length, 1);
  assert.match(tag(markup, 'data-id="2"'), /data-undone/);
  assert.doesNotMatch(tag(markup, 'data-id="1"'), /data-undone/);
  assert.match(entry({ targets: [{ unit: lev }] }), /tb-entry-head.*data-part="undo".*<\/header>/s);
});

test("ТВ без измерения показывает всех, кнопок нет", () => {
  const markup = track({ view: "tv", seats: people(30) });
  assert.equal(count(markup, /class="tb-seat"/g), 30);
  assert.equal(count(markup, /<span class="tb-seat-face"[^>]*role="img"/g), 30);
  assert.doesNotMatch(markup, /<button|data-part="more"/);
});

test("до боя вместо хитов инициатива", () => {
  const seats = [{ ...full, initiative: 17 }, { ...hound, id: "x", initiative: null }, { ...hound, id: "y", initiative: -2 }];
  const plain = track({ phase: "place", seats });
  assert.deepEqual([...plain.matchAll(/tb-seat-number">([^<]*)</g)].map(([, value]) => value), ["17", "—", "−2"]);
  assert.doesNotMatch(plain, /aria-current|tb-hp|data-now|data-part="round"/);
  const edit = track({ phase: "place", seats, onInitiative: nothing });
  assert.equal(count(edit, /<button[^>]*data-part="initiative"/g), 3);
  assert.match(edit, /aria-label="Гончая 2: инициатива 17. Вписать число"/);
  assert.equal(count(track({ phase: "place", seats, view: "phone", onInitiative: nothing }), /data-part="initiative"/g), 0);
});

test("в бою число правится у портрета, а под ним остаются хиты", () => {
  const seats = [{ ...full, initiative: 17 }, { ...hound, id: "x", initiative: null }, { ...hound, id: "l", kind: "lair" }];
  const fight = track({ seats, onInitiative: nothing });
  assert.equal(count(fight, /<button[^>]*data-part="initiative"/g), 2);
  assert.match(fight, /tb-hp/);
  assert.equal(count(track({ seats }), /data-part="initiative"/g), 0);
  assert.equal(count(track({ seats, view: "phone", onInitiative: nothing }), /data-part="initiative"/g), 0);
});

test("логово и ход мастера", () => {
  const lair = track({ seats: [{ ...hound, kind: "lair", name: "Логово", tag: undefined }] });
  assert.match(lair, /data-sign="lair"/);
  assert.equal(text(lair), "320");
  for (const view of ["phone", "tv"]) {
    const master = track({ view, seats: [{ ...full, kind: "master" }] });
    assert.match(master, /aria-label="Ход мастера, ходит"/);
    assert.doesNotMatch(master, /Гончая|beast:wolf|23|#c96|<button|Отравлен/);
    assert.equal(text(master), "3Ход мастера");
  }
});

test("знаки места: до трёх состояний, остальные числом", () => {
  const marks = ["Отравлен", "Ослеплён", "Схвачен", "Испуган", "Оглушён"].map((name, i) => ({ art: "condition:prone", name, detail: i ? undefined : "паук, 3 раунда" }));
  const markup = track({ seats: [{ ...full, marks, surprised: true, waiting: "Спасбросок Мудрости", concentration: { art: "spell:hold-person", name: "Удержание" } }] });
  assert.equal(count(markup, /data-art="condition:prone"/g), 3);
  assert.match(markup, />\+2</);
  for (const sign of ["reaction", "surprised", "concentration", "hidden", "waiting"]) assert.match(markup, new RegExp(`data-sign-of="${sign}"`));
  assert.match(markup, /data-hint="Отравлен · паук, 3 раунда"/);
  assert.match(markup, /Спасбросок Мудрости"/);
});

test("нет связи: знак на всех экранах, слово последнее", () => {
  const seat = { id: "m", name: "Мира", color: "#c96", offline: "Нет связи" };
  for (const view of ["gm", "phone", "tv"]) {
    const markup = track({ view, seats: [{ ...seat, now: true }] });
    assert.match(markup, /aria-label="Мира, ходит, нет связи"/);
    assert.equal(count(markup, /data-sign-of="offline"/g), 1);
    assert.doesNotMatch(track({ view, seats: [{ ...seat, offline: undefined }] }), /нет связи|data-sign-of/i);
  }
  const both = track({ seats: [{ ...seat, waiting: "Ждём ответа: Щит" }] });
  for (const sign of ["waiting", "offline"]) assert.match(both, new RegExp(`data-sign-of="${sign}"`));
  assert.match(both, /aria-label="Мира, Ждём ответа: Щит, нет связи"/);
});

test("атака с преимуществом: обе к20, порог, знак и урон", () => {
  const target = { unit: hound, d20: [{ d: 20, v: 18 }, { d: 20, v: 7, dropped: true }], total: 23, need: 15, mark: "hit", parts: [{ amount: 9, type: "piercing" }] };
  const markup = entry({ targets: [target] });
  assert.equal(count(markup, /data-mechanic="rolled-die"/g), 2);
  assert.match(markup, /class="die landed dropped[^"]*"[^>]*data-face="7"/);
  assert.match(markup, /tb-hit-total">23<small>\/15<\/small>/);
  assert.match(markup, /data-shape="yes"/);
  assert.match(markup, />9<span[^>]*data-art="damage:piercing"/);
  assert.match(markup, /aria-label="Гончая 2: к20: 18, к20: 7 \(не учитывается\), итог 23 против 15, Попал, урон 9, колющий"/);
  const bare = entry({ targets: [{ ...target, need: undefined }] });
  assert.doesNotMatch(text(bare), /\//);
  assert.doesNotMatch(bare, /против/);
});

test("три цели области, одна отбила", () => {
  const targets = ["a", "b", "c"].map(id => ({ unit: { ...hound, id }, mark: "fail", total: 9, need: 13, parts: [{ amount: 20, type: "fire" }] }));
  targets[1] = { ...targets[1], blocked: { art: "badge:fighter", name: "Щит" } };
  const markup = entry({ dice: [{ d: 6, v: 4, type: "fire" }], targets });
  assert.equal(count(markup, /data-part="target"/g), 3);
  assert.equal(count(markup, /data-part="blocked"/g), 1);
  assert.equal(count(markup, /data-art="badge:fighter"/g), 1);
  assert.match(markup, /aria-label="Кости урона"/);
  const press = entry({ targets }, { onTarget: nothing });
  assert.equal(count(press, /<button[^>]*data-part="target"[^>]*Поправить хиты"/g), 3);
});

test("лечение, временные хиты, поглощённое и состояние", () => {
  const heal = entry({ targets: [{ unit: hound, heal: true, parts: [{ amount: 7 }] }] });
  assert.match(text(heal), /\+7/);
  assert.match(heal, /лечение 7/);
  assert.match(entry({ targets: [{ unit: hound, temp: true, parts: [{ amount: 5 }] }] }), /временные хиты 5/);
  const both = entry({ targets: [{ unit: hound, absorbed: 4, status: { art: "condition:prone", name: "Сбит с ног" }, pending: "сопротивление" }] });
  assert.match(both, /поглощено временными хитами 4, Сбит с ног, Вручную: сопротивление/);
});

test("отменённая запись без кнопки, запертая называет причину", () => {
  const undone = entry({ undone: true, waiting: true, kept: ["зелье", "ячейка"], targets: [{ unit: hound }] }, { onTarget: nothing });
  assert.doesNotMatch(undone, /<button|Ждём/);
  assert.match(tag(undone, 'data-part="entry"'), /aria-label="Кинжал, отменено"/);
  assert.match(undone, /Не вернулось: зелье, ячейка/);
  const undo = tag(entry({ locked: "Герой уже вышел" }), 'data-part="undo"');
  assert.match(undo, /aria-disabled="true"/);
  assert.match(undo, /data-hint="Отменить. Герой уже вышел"/);
  assert.match(undo, /aria-label="Отменить. Кинжал"/);
  assert.doesNotMatch(tag(entry(), 'data-part="undo"'), /aria-disabled/);
});

test("знак говорит о виде записи и не заменяет слов", () => {
  const markup = entry({ art: undefined, title: "Укус", sign: "hurt" });
  assert.match(markup, /data-sign="hurt"/);
  assert.equal(text(markup), "Укус");
});

test("запись не боя: знак, заголовок и пометки без пустых мест", () => {
  const markup = entry({ kind: "scene", art: undefined, title: "Открыта сцена", note: "Старый мост", by: "ГМ" });
  assert.equal(text(markup), "Открыта сценаГМСтарый мост");
  assert.match(markup, /data-sign="pin"/);
  assert.doesNotMatch(markup, /tb-hit|tb-entry-dice|tb-face/);
});

test("лента: раунды, отбор и пустота", () => {
  const entries = [["1", "fight", 1], ["2", "fight", 1], ["3", "scene"], ["4", "fight", 2]].map(([id, kind, round]) => ({ id, kind, round, title: "Запись " + id }));
  const feed = props => html(h(LogFeed, { entries, filter: "all", onFilter: nothing, ...props }));
  assert.equal(count(feed(), /data-part="entry"/g), 4);
  assert.equal(count(feed(), /role="separator"/g), 2);
  assert.equal(count(feed({ filter: "fight" }), /data-part="entry"/g), 3);
  const kept = entries.map(entry => entry.id === "2" ? { ...entry, service: true } : entry);
  assert.equal(count(feed({ entries: kept, filter: "fight" }), /data-part="entry"/g), 2);
  assert.equal(count(feed({ entries: kept }), /data-part="entry"/g), 4);
  assert.doesNotMatch(feed(), /data-part="(?:older|fresh)"/);
  assert.match(feed({ onOlder: nothing, loading: true }), /<button[^>]*data-part="older"[^>]*>/);
  assert.match(text(feed({ entries: [] })), /Пока ничего$/);
  assert.match(feed({ "data-testid": "log" }), /^<section [^>]*data-testid="log"/);
});

test("свёрнутый журнал: одна последняя запись, раскрытый сворачивается той же кнопкой", () => {
  const hit = { unit: hound, total: 18, need: 13, mark: "hit", parts: [{ amount: 7, type: "piercing" }] };
  const entries = [{ id: "1", kind: "fight", title: "Первая" }, { id: "2", kind: "fight", title: "Кинжал", art: "item:dagger", targets: [hit, { ...hit, pending: "сопротивление" }] },
    { id: "3", kind: "scene", title: "Открыта сцена" }];
  const feed = props => html(h(LogFeed, { entries, filter: "fight", onFilter: nothing, onUndo: nothing, onOpen: nothing, open: false, ...props }));
  const last = props => tag(feed(props), 'data-part="last"'), folded = feed();
  assert.equal(count(folded, /<button/g), 1);
  assert.match(last(), /aria-expanded="false"/);
  assert.match(last(), /aria-label="Раскрыть журнал. Кинжал, Гончая 2: итог 18 против 13, Попал, урон 7, колющий/);
  assert.match(text(folded), /187\+1$/);
  assert.match(folded, /data-shape="yes"/);
  assert.match(folded, /data-part="waiting"/);
  assert.match(last({ filter: "all" }), /Открыта сцена/);
  assert.match(text(feed({ entries: [] })), /Пока ничего$/);
  assert.match(last({ entries: [{ ...entries[0], undone: true }] }), /Первая, отменено"/);
  const open = feed({ open: true });
  assert.equal(count(open, /data-part="entry"/g), 2);
  assert.match(open, /data-part="filter"/);
  assert.match(last({ open: true }), /aria-label="Свернуть журнал"/);
  assert.match(last({ open: true }), /aria-expanded="true"/);
  assert.doesNotMatch(feed({ onOpen: undefined }), /data-part="last"/);
});

test("русские слова приходят только из подписей", () => {
  const marked = labels => Object.fromEntries(Object.entries(labels).map(([key, value]) => [key,
    typeof value === "string" ? "@" + key : typeof value === "function" ? (...args) => "@" + key + args.filter(x => typeof x !== "object").join() : marked(value)]));
  const words = Object.fromEntries(Object.entries(tableRussian).map(([area, labels]) => [area, marked(labels)]));
  const latin = { id: "a", name: "Wolf", color: "#c96" }, mark = { art: "condition:prone", name: "Prone" };
  const seat = { ...latin, fate: "down", health: { kind: "exact", current: 0, max: 9, temp: 1 }, ac: 9, marks: [mark, mark, mark, mark], concentration: mark, reaction: "spent", surprised: true, hidden: true, waiting: "Wait", offline: "Lost", now: true, initiative: 3 };
  const seats = [seat, { ...latin, id: "b", kind: "lair" }, { ...latin, id: "c", kind: "master" }];
  const targets = ["hit", "crit", "miss", "ok", "fail"].map(value => ({ unit: latin, d20: [{ d: 20, v: 3, dropped: true }], total: 5, need: 9, mark: value, blocked: mark, parts: [{ amount: 3, type: "fire" }], absorbed: 2, status: mark, pending: "Rule" }));
  const one = { id: "e", kind: "fight", round: 1, title: "Bite", chase: true, secret: true, dice: [{ d: 6, v: 1, type: "fire" }], targets, pending: "Rule", waiting: true };
  const entries = [one, { ...one, id: "u", undone: true, kept: ["Slot"] }, { ...one, id: "l", locked: "Gone", targets: [{ unit: latin, heal: true, parts: [{ amount: 1 }] }, { unit: latin, temp: true, parts: [{ amount: 1 }] }] }];
  const track = (view, phase) => h(InitiativeTrack, { key: view + phase, view, phase, round: 1, seats, onPick: nothing, onOpen: nothing, onMove: nothing, onInitiative: nothing });
  const markup = html(h(LabelsContext, { value: marked(russian) }, h(TableRoot, { labels: words },
    ...["gm", "phone", "tv"].flatMap(view => [track(view, "place"), track(view, "fight")]), h(InitiativeTrack, { view: "gm", phase: "place", seats: [] }),
    h(LogFeed, { entries, filter: "all", onFilter: nothing, onUndo: nothing, onTarget: nothing, onOlder: nothing }), h(LogFeed, { entries, filter: "all", onFilter: nothing, open: false, onOpen: nothing }), h(LogFeed, { entries: [], filter: "fight", onFilter: nothing }))));
  assert.deepEqual(markup.match(/[^"<>]*[А-Яа-яЁё][^"<>]*/g), null);
  assert.match(markup, /@master/);
});