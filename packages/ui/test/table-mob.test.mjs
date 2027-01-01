import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h, Fragment } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { CreatureTile, CrFilter, PlaceList, TypeFilter } = await load("table/CreatureTiles");
const { ExamineWindow, StatBlock } = await load("table/StatBlock");
const { ActComposer, ActTray, BodyEditor, ChallengeMeter, TrialRoll } = await load("table/MobBuilder");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
const nothing = () => {};
/** The opening tag of a part. */
const tag = (markup, part) => markup.match(new RegExp(`<[^>]*data-part="${part}"[^>]*>`))?.[0];
const parts = markup => [...markup.matchAll(/<section class="tb-stat-part" data-part="([^"]+)"/g)].map(([, id]) => id);

const places = [["Мост", 2], ["Склеп", 1], ["Лес", 4], ["Башня", 1, true], ["Порт", 1]].map(([name, n, live], i) => ({ id: "p" + i, name, count: n, live }));
const mob = { id: "m", name: "Страж моста", color: "#c96", cr: "≈ 2", ac: 15, hp: 45, own: true, from: "Рыцарь", places };
const tile = (change, props) => html(h(CreatureTile, { mob: { ...mob, ...change }, selected: false, onSelect: nothing, onOpen: nothing, onCopy: nothing, ...props }));

test("плитка своего моба: три сцены и остаток, идущий бой виден всегда", () => {
  const own = tile();
  assert.equal(count(own, /data-part="place"/g), 3);
  assert.match(text(own), /\+2/);
  assert.match(text(own), /Башняидёт бой/);
  assert.match(text(own), /Мост×2/);
  assert.match(text(own), /Рыцарь/);
  assert.match(own, /data-own/);
  assert.match(own, /aria-label="Дублировать\. Страж моста"/);
  assert.doesNotMatch(tile({ places: places.slice(0, 3) }), /data-part="more"/);
  assert.match(text(tile({ places: [] })), /Ещё не расставлен/);
});

test("у книжного моба нет ни сцен, ни основы", () => {
  const book = tile({ own: false });
  assert.doesNotMatch(book, /data-part="(?:place|from|more|nowhere)"|data-own|Рыцарь|Мост/);
  assert.match(book, /aria-label="Создать на основе\. Страж моста"/);
  // The copy is beside the main button, never inside it.
  assert.doesNotMatch(book, /<button[^>]*>(?:(?!<\/button>).)*<button/);
});

test("отборы и список сцен", () => {
  assert.match(html(h(CrFilter, { steps: ["0", "1/8", "5"], value: 2, onChange: nothing })), /max="2"[^>]*|не выше 5/);
  assert.match(text(html(h(CrFilter, { steps: ["0", "1/8", "5"], value: 9, onChange: nothing }))), /не выше 5/);
  const types = [{ id: "beast", name: "Зверь", art: "beast:wolf" }, { id: "fiend", name: "Исчадие", art: "badge:fiend" }];
  const filter = value => html(h(TypeFilter, { types, value, onChange: nothing })).match(/<button[^>]*>/g).map(button => /aria-pressed="true"/.test(button));
  assert.deepEqual(filter(null), [true, false, false]);
  assert.deepEqual(filter("fiend"), [false, false, true]);
  const list = html(h(PlaceList, { places: [{ ...places[0], stale: true }, places[3]], onOpen: nothing, onRefresh: nothing }));
  assert.equal(count(list, /data-part="refresh"/g), 1);
  assert.match(list, /прежняя версия/);
  assert.match(text(html(h(PlaceList, { places: [], onOpen: nothing, onRefresh: nothing }))), /Ещё не расставлен/);
});

const view = {
  id: "w", name: "Волк", color: "#c96", art: "beast:wolf", ac: 13, health: { kind: "exact", current: 11, max: 11 }, speeds: [{ feet: 40 }],
  scores: ["СИЛ", "ЛОВ", "ТЕЛ", "ИНТ", "МДР", "ХАР"].map((name, i) => ({ id: "s" + i, name, score: 12, save: 1 })),
  acts: [{ id: "bite", title: "Укус", art: "beastact:bite" }], traits: [{ name: "Чутьё", text: "Чует след." }],
};
const full = {
  ...view, senses: ["Тёмное зрение 60 фт"], languages: "Общий", skills: [{ name: "Скрытность", bonus: 4 }], conditions: [{ art: "condition:prone", name: "Сбит с ног" }],
  guards: [["immune", "Огонь"], ["resist", "Холод"], ["weak", "Яд"]].map(([how, name]) => ({ how, name, art: "damage:fire" })),
  acts: [...view.acts, ...["lair", "legendary", "reaction"].map(group => ({ id: group, title: "Приём " + group, art: "beastact:claws", group, own: true }))], manual: 3, note: "Боится огня", source: { title: "Текст", text: "Строка" },
};
const card = (change, props) => html(h(StatBlock, { view: { ...view, ...change }, ...props }));
const eyes = markup => Object.fromEntries([...markup.matchAll(/<button[^>]*data-part="reveal-(\w+)"[^>]*>/g)].map(([button, part]) => [part, button]));

test("карточка: пустых разделов нет, полная по порядку", () => {
  assert.deepEqual(parts(card()), ["stats", "acts", "traits"]);
  assert.deepEqual(parts(card({ scores: [], acts: [], traits: [], guards: [], senses: [] })), []);
  const all = card(full);
  assert.deepEqual(parts(all), ["stats", "conditions", "details", "defence", "acts", "traits", "note"]);
  assert.deepEqual([...all.matchAll(/data-how="(\w+)"[^>]*aria-label="([^"]+)"/g)].map(([, , name]) => name), ["Огонь, иммунитет", "Холод, сопротивление", "Яд, уязвимость"]);
  assert.match(text(all), /0.*½.*×2/);
  assert.deepEqual([...all.matchAll(/<h4>([^<]+)/g)].map(([, name]) => name), ["Реакции", "Легендарные действия", "Логово"]);
  assert.match(text(all), /По тексту книги решает ГМ: 3/);
  assert.equal(count(all, /✎/g), 3);
  assert.doesNotMatch(card(full, { compact: true, reveal: {}, onReveal: nothing }), /<h3|data-part="reveal-/);
});

test("глаз есть у каждого раздела, но только у того, кто решает", () => {
  assert.deepEqual(eyes(card(full)), {});
  assert.deepEqual(eyes(card(full, { reveal: { ac: true } })), {});
  const shown = eyes(card(full, { reveal: { ac: true }, onReveal: nothing }));
  assert.deepEqual(Object.keys(shown).sort(), ["ac", "acts", "conditions", "defence", "hp", "name", "portrait", "stats", "traits", "wound"]);
  for (const [part, button] of Object.entries(shown)) assert.match(button, part === "ac" ? /aria-pressed="true".*Игроки видят|Игроки видят.*aria-pressed="true"/ : /Скрыто от игроков/, part);
  assert.match(shown.ac, /КД\. Игроки видят/);
  assert.match(shown.hp, /Хиты числом/);
  assert.match(shown.wound, /Насколько ранен/);
  assert.match(shown.conditions, /data-hint="Истощение, груз и ваши слова[^"]*Скрыто от игроков[^"]*«Отравлен»[^"]*видят всегда"/);
});

test("слова мастера: строка есть и без состояний, но не у того, кто только смотрит", () => {
  const words = { value: "Дрожит", limit: 160, onWords: nothing }, known = { reveal: {}, onReveal: nothing, words };
  assert.deepEqual(parts(card({}, known)), ["stats", "conditions", "acts", "traits"]);
  assert.match(card({}, known), /<input[^>]*data-part="words"[^>]*maxLength="160"[^>]*value="Дрожит"/);
  assert.ok(eyes(card({}, known)).conditions);
  assert.doesNotMatch(card({}, known), /Ещё не записано/);
  assert.doesNotMatch(card(full, { ...known, compact: true }) + card(full), /data-part="words"/);
});

test("окно осмотра: фигура, дети и правка", () => {
  const show = props => html(h(ExamineWindow, { open: true, view: full, onClose: nothing, ...props }));
  assert.equal(show({ open: false }), "");
  assert.doesNotMatch(show(), /data-part="edit"|data-part="reveal-|1 × 1/);
  const whole = show({ span: 2, onEdit: nothing, reveal: {}, onReveal: nothing, children: h("i", null, "поворот") });
  assert.match(whole, /data-part="edit"/);
  assert.match(text(whole), /2 × 2.*поворот/);
  assert.equal(Object.keys(eyes(whole)).length, 10);
  assert.equal(count(whole, /<h2/g), 1);
});

const n = (value, rule, by) => ({ value, min: 0, max: 60, rule, by });
const body = {
  face: { id: "m", name: "Страж", color: "#c96", art: "beast:wolf" }, note: "", type: "beast", types: [{ id: "beast", name: "Зверь" }], size: "m", sizes: [{ id: "m", name: "Средний", short: "С" }],
  ac: n(17, 15), dice: n(9), hpText: "9к8 + 27", hp: n(45, 45),
  speeds: [{ id: "walk", name: "Ходьба", number: null }, { id: "fly", name: "Полёт", number: null }], senses: [{ id: "dark", name: "Тёмное зрение", number: n(60) }],
  scores: [{ id: "str", name: "СИЛ", score: n(16), save: 5, trained: true }], guards: [{ id: "fire", name: "Огонь", how: "resist" }, { id: "cold", name: "Холод", how: null }],
  sturdy: [{ id: "prone", name: "Сбит с ног", art: "condition:prone", on: true }], traits: [{ id: "regen", name: "Регенерация", about: "Лечится", sign: "refresh", on: true, number: n(5) }],
};
const editor = change => html(h(BodyEditor, { body: { ...body, ...change }, colors: [{ value: "#c96", name: "Янтарный" }], faces: [], onChange: nothing }));

test("своё число помечено и возвращается к правилам", () => {
  const own = editor();
  assert.match(own, /По правилам 15\. Вернуть/);
  assert.equal(count(own, /data-part="back"/g), 1);
  assert.equal(count(own, /class="tb-own" data-own/g), 1);
  assert.doesNotMatch(editor({ ac: n(15, 15) }), /data-part="back"|По правилам|data-own/);
});

test("тело: ходьба видна всегда, остальное по «+»", () => {
  const markup = editor();
  assert.match(text(markup), /Ходьба0 фт/);
  assert.doesNotMatch(text(markup), /Полёт/);
  assert.equal(count(markup, /data-part="add"/g), 1);
  assert.match(markup, /aria-label="Огонь, сопротивление"/);
  assert.match(markup, /aria-label="Холод"/);
  assert.match(markup, /aria-label="Регенерация\. Лечится"/);
  // A type typed by hand in an earlier version is not replaced by the first of the list.
  assert.match(editor({ type: "нечто" }), /<option value="нечто" selected="">/);
});

test("тело: навыки и свои числа видны, остальные по «+», портреты лежат отдельно от рисунков", () => {
  const markup = editor({
    skills: [{ id: "stealth", name: "Скрытность", number: n(7, 4), twice: true }, { id: "arcana", name: "Магия", number: null }],
    numbers: [{ id: "mastery", name: "Бонус мастерства", number: n(2) }, { id: "passive", name: "Пассивная", number: n(13), plain: true }, { id: "saves.dex", name: "Спасбросок ЛОВ", number: n(1), quiet: true }],
    languages: "Всеобщий",
  });
  assert.match(text(markup), /Скрытность.*\+7/);
  assert.match(markup, /По правилам \+4\. Вернуть/);
  assert.match(markup, /data-part="twice"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-part="twice"/);
  assert.match(markup, /value="Всеобщий"/);
  // A save the game master has set is marked where the save stands, and its press leads back to the rules.
  const save = editor({ scores: [{ id: "str", name: "СИЛ", score: n(16), save: 12, trained: false, saveRule: 3 }] }).match(/<button[^>]*tb-body-save[^>]*>/)[0];
  assert.match(save, /data-own/);
  assert.match(save, /без мастерства \+12\. По правилам \+3\. Вернуть/);
  assert.match(text(markup), /Бонус мастерства.*\+2/);
  assert.doesNotMatch(text(markup), /Магия|Спасбросок ЛОВ|Пассивная\+/);
});

const act = {
  id: "dagger", name: "Кинжал", art: "item:dagger", cost: "action", limit: { kind: "none", count: 0 }, shape: "one", reach: n(5), size: n(20),
  check: { kind: "attack", number: n(5, 5), own: "dex", versus: "con", half: false },
  parts: [{ id: "a", n: 1, d: 4, plus: 0, mod: true, type: "piercing" }, { id: "b", n: 3, d: 6, plus: 0, mod: false, type: "necrotic" }], status: null,
};
const lists = {
  abilities: [{ id: "dex", name: "ЛОВ" }, { id: "con", name: "ТЕЛ" }], conditions: [{ id: "prone", name: "Сбит с ног", art: "condition:prone" }],
  terms: [{ id: "turn", name: "До конца хода", sign: "clock" }], arts: [], onChange: nothing, onCopy: nothing,
};
const composer = (change, props) => html(h(ActComposer, { act: { ...act, ...change }, ...lists, onRemove: nothing, ...props }));
const rows = markup => [...markup.matchAll(/class="tb-row" data-part="(\w+)"/g)].map(([, id]) => id);

test("сборка: строки зависят от того, куда и как", () => {
  assert.deepEqual(rows(composer()), ["price", "aim", "check", "damage", "status"]);
  // Больше запись не хранит: кнопка гаснет и говорит почему.
  const adding = parts => tag(composer({ mostParts: 3, parts: Array.from({ length: parts }, (_, i) => ({ ...act.parts[0], id: "p" + i })) }), "add");
  assert.doesNotMatch(adding(2), /aria-disabled/);
  assert.match(adding(3), /aria-disabled="true"/);
  assert.match(adding(3), /Больше 3 частей не помещается/);
  assert.deepEqual(rows(composer({ shape: "self" })), ["price", "aim", "status"]);
  assert.deepEqual(rows(composer({ manual: "Толкает" })).at(-1), "manual");
  // Поле ввода есть и у дальности в соседней строке. Здесь проверяем только строку броска.
  const check = kind => {
    const markup = composer({ check: { ...act.check, kind } });
    const start = markup.indexOf('class="tb-row" data-part="check"');
    const end = markup.indexOf('class="tb-row" data-part="damage"', start);
    assert.ok(start >= 0 && end > start);
    assert.ok(tag(markup.slice(0, start), "reach") && tag(markup.slice(0, start), "number"));
    return markup.slice(start, end);
  };
  const auto = check("auto"), attack = check("attack"), save = check("save");
  for (const part of ["number", "own", "versus", "half"]) assert.equal(tag(auto, part), undefined, part);
  assert.ok(tag(attack, "number") && tag(attack, "own"));
  assert.equal(tag(attack, "versus"), undefined);
  assert.ok(tag(save, "number") && tag(save, "versus") && tag(save, "half"));
  assert.match(text(composer({ check: { ...act.check, number: n(7, 5) } })), /\+7/);
  assert.match(composer({ check: { ...act.check, number: n(7, 5) } }), /По правилам \+5\. Вернуть/);
  const hurt = composer({ status: { id: "prone", resist: "con", dc: 13, term: "turn" } });
  assert.match(tag(hurt, "status"), /^(?!.*data-dim)/);
  assert.match(text(hurt), /Сл 13/);
  assert.match(tag(composer(), "status"), /data-dim/);
});

test("сборка: чего не выразить кнопками, видно строкой и убирается", () => {
  const more = composer({ rest: [{ id: "tag:magical", text: "Действует как магия." }, { id: "manual", text: "Толкает.", gm: true }] });
  assert.equal(rows(more).at(-1), "rest");
  assert.match(text(more), /Действует как магия\.Толкает\./);
  assert.equal(count(more, /data-part="drop"/g), 2);
  assert.equal(count(more, /data-gm/g), 1);
  assert.deepEqual(rows(composer({ rest: [] })), rows(composer()));
});

test("сборка: ячейка заклинания, легендарная цена, выстрел и линия", () => {
  assert.equal(tag(composer(), "count"), undefined);
  assert.doesNotMatch(composer(), /За ячейку|Легендарное/);
  assert.match(text(composer({ circle: 3, limit: { kind: "slot", count: 3 } })), /3 круг/);
  assert.match(composer({ circle: 3 }), /За ячейку/);
  assert.doesNotMatch(composer({ circle: 0 }), /За ячейку/);
  assert.match(text(composer({ cost: "legendary", price: { value: 2, min: 1, max: 9 } })), /×2/);
  const shot = { ...act.check, mode: "ranged" };
  assert.match(text(composer({ check: shot, long: n(320) })), /Дальняя, с помехой320 фт/);
  assert.doesNotMatch(composer({ check: { ...shot, mode: "melee" }, long: n(320) }), /Дальняя/);
  assert.match(text(composer({ shape: "line", width: n(5) })), /Ширина5 фт/);
  // У истощения ни срока, ни своей сложности.
  const tired = composer({ status: { id: "exhaustion", resist: null } });
  assert.doesNotMatch(tired, /aria-label="Срок"/);
  assert.match(text(composer({ status: { id: "prone", resist: "con", dc: n(18, 13), own: "con", term: "turn" } })), /Сл 18/);
});

test("сборка: две части урона", () => {
  const markup = composer();
  const damage = [...markup.matchAll(/<span class="tb-damage" data-id="(\w)"(.*?)data-part="remove"/g)].map(([, id, inner]) => [id, text("<" + inner.slice(inner.indexOf(">")).replace(/^>/, ">"))]);
  assert.equal(damage.length, 2);
  assert.match(damage[0][1], /1к4\+0/);
  assert.match(damage[1][1], /3к6\+0/);
  assert.deepEqual([...markup.matchAll(/<button[^>]*data-part="mod"[^>]*>/g)].map(([button]) => /aria-pressed="true"/.test(button)), [true, false]);
});

test("сборка: нет действия и последнее действие", () => {
  const none = html(h(ActComposer, { act: null, ...lists }));
  assert.equal(text(none), "Добавьте действие");
  assert.deepEqual(rows(none), []);
  const removal = markup => markup.match(/<header.*?<\/header>/)[0].match(/<button[^>]*data-part="remove"[^>]*>/)[0];
  assert.match(removal(composer({}, { onRemove: undefined })), /aria-disabled="true"/);
  assert.doesNotMatch(removal(composer()), /aria-disabled/);
});

const acts = [{ id: "a", name: "Укус", art: "beastact:bite", cost: "action" }, { id: "b", name: "Рывок", art: "badge:monk", cost: "bonus" }];
const tray = list => html(h(ActTray, { acts: list, chosen: "a", onPick: nothing, multi: { a: 2 }, onMulti: nothing, kits: [], onAdd: nothing }));

test("панель: мультиатака у действий, больше, чем хранит моб, нельзя", () => {
  assert.equal(count(tray(acts), /data-part="multi"/g), 1);
  assert.match(text(tray(acts)), /×2/);
  assert.doesNotMatch(tag(tray(acts), "add"), /aria-disabled/);
  assert.match(tag(tray(Array.from({ length: 64 }, (_, i) => ({ ...acts[1], id: "x" + i }))), "add"), /aria-disabled="true"/);
});

test("проба и опасность", () => {
  assert.doesNotMatch(html(h(TrialRoll, { onRoll: nothing })), /tb-trial-roll/);
  const result = { id: "r1", d20: [{ d: 20, v: 20 }], total: 25, dice: [{ d: 4, v: 3, type: "piercing" }, { d: 6, v: 5, type: "necrotic" }], sums: [{ amount: 6, type: "piercing" }, { amount: 5, type: "necrotic" }] };
  const cured = html(h(TrialRoll, { result: { id: "h", dice: [{ d: 8, v: 5, type: "healing" }], sums: [{ amount: 5, kind: "heal" }, { amount: 7, kind: "temp" }] }, onRoll: nothing }));
  for (const word of ["Лечение: 5", "Временные хиты: 7"]) assert.ok(cured.includes(word), word);
  const roll = html(h(TrialRoll, { result, onRoll: nothing }));
  assert.equal(count(roll, /data-mechanic="rolled-die"/g), 3);
  assert.match(roll, /data-state="landed"/);
  assert.match(roll, /Колющий: 6/);
  const why = html(h(ChallengeMeter, { cr: "≈ 2", defence: { cr: "1", share: .1 }, offence: { cr: "3", share: 1 }, about: "", children: "разбор" }));
  assert.ok(why.startsWith("<span") && why.includes("<button") && why.includes('aria-expanded="false"') && !why.includes("разбор"));
  const danger = html(h(ChallengeMeter, { cr: "≈ 2", defence: { cr: "1", share: .1 }, offence: { cr: "3", share: 2 }, about: "Урон за раунд 12" }));
  assert.equal(text(danger), "≈ 2");
  assert.match(danger, /width:10%.*width:100%/);
  assert.match(danger, /Защита 1, атака 3/);
});

test("все слова приходят из подписей", () => {
  const marks = (words, path = "@") => typeof words === "string" ? path : typeof words === "function" ? () => path
    : Object.fromEntries(Object.entries(words).map(([key, value]) => [key, marks(value, path + key)]));
  // Names of the data become Latin, whatever stays Cyrillic was written by a component.
  const latin = value => typeof value === "string" ? value.replace(/[А-Яа-яЁё]/g, "x") : Array.isArray(value) ? value.map(latin)
    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, latin(inner)])) : value;
  const markup = html(h(LabelsContext.Provider, { value: marks(russian) }, h(TableRoot, { labels: marks(tableRussian) }, h(Fragment, null,
    [mob, { ...mob, own: false }, { ...mob, places: [] }].map((one, i) => h(CreatureTile, { key: i, mob: latin(one), selected: true, onSelect: nothing, onOpen: nothing, onCopy: nothing })),
    h(TypeFilter, { types: [], value: null, onChange: nothing }), h(CrFilter, { steps: ["0"], value: 0, onChange: nothing }),
    h(PlaceList, { places: latin(places.map(place => ({ ...place, stale: true }))), onOpen: nothing, onRefresh: nothing }), h(PlaceList, { places: [], onOpen: nothing, onRefresh: nothing }),
    h(StatBlock, { view: latin(full), reveal: { ac: true }, onReveal: nothing }), h(ExamineWindow, { open: true, view: latin(full), reveal: {}, onReveal: nothing, onClose: nothing, onEdit: nothing }),
    h(BodyEditor, { body: latin(body), colors: [], faces: [], onChange: nothing }),
    h(ActTray, { acts: latin(acts), chosen: null, onPick: nothing, multi: {}, onMulti: nothing, kits: [], onAdd: nothing }),
    ["attack", "save", "auto"].map(kind => h(ActComposer, { key: kind, ...lists, ...latin({ abilities: lists.abilities, conditions: lists.conditions, terms: lists.terms }),
      act: latin({ ...act, circle: 3, price: { value: 1, min: 1, max: 9 }, cost: kind === "auto" ? "legendary" : "action", long: n(60), count: n(2), check: { ...act.check, kind, mode: "ranged" }, rest: [{ id: "a", text: "x", gm: true }], limit: { kind: kind === "save" ? "day" : "recharge", count: 5 }, status: { id: "prone", resist: "con", dc: 13, term: "turn" }, manual: "x", mean: "12" }) })),
    h(ActComposer, { ...lists, act: null }), h(TrialRoll, { result: { id: "r", d20: [{ d: 20, v: 1 }], total: 3, dice: [{ d: 4, v: 1, type: "fire" }], sums: [{ amount: 1, type: "fire" }] }, onRoll: nothing }),
    h(ChallengeMeter, { cr: "1", defence: { cr: "1", share: 0 }, offence: { cr: "1", share: 1 }, about: "" })))));
  assert.deepEqual(markup.match(/.{0,60}[А-Яа-яЁё].{0,20}/g), null);
  assert.match(markup, /@mobpartstats/);
});
