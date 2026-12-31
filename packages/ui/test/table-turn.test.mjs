import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h, Fragment } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { ActHint, HeroPanel, LegendaryStrip, TurnPanel } = await load("table/TurnPanel");
const { EndFight, FightOver, ToolRail, WaveCalls } = await load("table/FightTools");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
const nothing = () => {};
/** The opening tag that carries the mark. */
const tag = (markup, mark) => markup.match(new RegExp(`<[^>]*${mark}[^>]*>`))?.[0] ?? "";
const attribute = (opening, name) => opening.match(new RegExp(` ${name}="([^"]*)"`))?.[1];

const mob = { id: "v", name: "Ветеран", color: "#c96", health: { kind: "exact", current: 40, max: 58 } };
const hit = { id: "sword", name: "Длинный меч", art: "item:dagger", cost: "action" };
const base = {
  unit: mob, economy: { action: "ready", bonus: "ready", reaction: "ready" }, move: { left: 20, max: 30 }, secret: false, onOpen: nothing, onSecret: nothing,
};
const panel = props => html(h(TurnPanel, { ...base, acts: [hit], basics: [], next: { ready: false }, onAct: nothing, onNext: nothing, ...props }));
const hero = props => html(h(HeroPanel, { ...base, onSkip: nothing, ...props }));
const slots = [{ level: 1, source: "spell", left: 2, max: 4 }, { level: 2, source: "spell", left: 0, max: 3 }];

test("две оставшиеся атаки из трёх, действие ещё не потрачено", () => {
  const markup = panel({ acts: [{ ...hit, hits: { left: 2, max: 3 } }] });
  const row = markup.match(/data-kind="pips".*?<\/span><\/span>/)[0];
  assert.deepEqual([count(row, /<i/g), count(row, /data-empty/g)], [3, 1]);
  assert.doesNotMatch(tag(markup, 'data-economy="action"'), /data-spent|потрачено/);
});

test("дыхание не перезарядилось: диапазон погас, причина в имени", () => {
  const markup = panel({ acts: [{ ...hit, id: "breath", name: "Дыхание", recharge: { from: 5, ready: false }, reason: "Перезарядка" }] });
  assert.match(tag(markup, 'data-kind="recharge"'), /data-gone="true"/);
  assert.match(text(markup), /5–6/);
  const button = tag(markup, 'data-id="breath"');
  assert.equal(attribute(button, "aria-disabled"), "true");
  assert.equal(attribute(button, "aria-label"), "Дыхание. Перезарядка");
});

test("следующий ход светится, а закрытый говорит причину", () => {
  const next = props => tag(panel(props), 'data-part="next"');
  const ready = next({ next: { ready: true } });
  assert.match(ready, /data-ready="true"/);
  assert.equal(attribute(ready, "data-hint"), "Следующий ход · Пробел");
  const blocked = next({ next: { ready: false, blocked: "Ждём Миру" } });
  assert.equal(attribute(blocked, "aria-disabled"), "true");
  assert.equal(attribute(blocked, "data-hint"), "Следующий ход. Ждём Миру");
  assert.doesNotMatch(blocked, /data-ready/);
  assert.doesNotMatch(next({ next: { ready: true, blocked: "Ждём Миру" } }), /data-ready/);
  assert.doesNotMatch(next({ next: { ready: false } }), /data-ready|aria-disabled/);
});

test("занятая панель запирает действия и ничего не прячет", () => {
  const props = { basics: [{ ...hit, id: "dash", name: "Рывок" }], next: { ready: true }, onEconomy: nothing, onMove: nothing };
  const free = panel(props), busy = panel({ ...props, busy: true });
  assert.equal(count(free, /<button/g), count(busy, /<button/g));
  for (const mark of ['data-id="sword"', 'data-id="dash"', 'data-id="action"', 'data-part="move"', 'data-part="next"']) {
    assert.match(tag(busy, mark), / disabled=""/, mark);
    assert.doesNotMatch(tag(free, mark), / disabled=""/, mark);
  }
  assert.doesNotMatch(tag(busy, 'data-part="next"'), /data-ready/);
});

test("запас хода: знаки без нажатия, кнопки с действием в имени", () => {
  const economy = { action: "spent", bonus: "ready", reaction: "spent" };
  const still = panel({ economy });
  assert.equal(count(still, /data-economy=/g), 3);
  assert.equal(count(still, /data-spent="true"/g), 2);
  assert.equal(tag(still, 'data-id="action"'), "");
  const live = panel({ economy, onEconomy: nothing });
  const name = kind => attribute(tag(live, `data-id="${kind}"`), "aria-label");
  assert.equal(name("action"), "Действие, потрачено. Вернуть");
  assert.equal(name("bonus"), "Бонусное действие. Потратить");
  assert.equal(name("reaction"), "Реакция, потрачена. Вернуть");
});

test("движение: число, полоса, причина не встать", () => {
  assert.match(panel(), /width:66\.6+\d*%/);
  assert.match(panel({ move: { left: -5, max: 0 } }), /width:0%/);
  assert.match(panel({ move: { left: 60, max: 30 } }), /width:100%/);
  assert.match(tag(panel(), 'data-part="move"'), /^<span[^>]*aria-label="Движение: 20 из 30 фт"/);
  const fly = tag(panel({ move: { left: 20, max: 30, mode: "Полёт" }, onMove: nothing }), 'data-part="move"');
  assert.match(fly, /^<button/);
  assert.equal(attribute(fly, "aria-label"), "Движение: 20 из 30 фт, Полёт. Исправить движение");
  const stand = move => panel({ move: { left: 20, max: 30, ...move }, onStand: nothing });
  assert.equal(tag(stand({}), 'data-part="stand"'), "");
  assert.equal(attribute(tag(stand({ prone: true, standCost: "15 фт" }), 'data-part="stand"'), "aria-label"), "Встать · 15 фт");
  const stuck = tag(stand({ prone: true, standCost: "15 фт", standReason: "Скорость 0" }), 'data-part="stand"');
  assert.equal(attribute(stuck, "aria-disabled"), "true");
  assert.match(attribute(stuck, "aria-label"), /Скорость 0$/);
  assert.match(panel({ move: { left: 20, max: 30, prone: true } }), /data-part="prone"/);
});

test("тайные броски: нажата и подсказка", () => {
  const secret = on => tag(panel({ secret: on }), 'data-part="secret"');
  assert.deepEqual([attribute(secret(true), "aria-pressed"), attribute(secret(true), "data-hint")], ["true", "Броски видите только вы"]);
  assert.deepEqual([attribute(secret(false), "aria-pressed"), attribute(secret(false), "data-hint")], ["false", "Броски видны на ТВ"]);
});

test("ГМ ходит за игрока: пометка и возврат", () => {
  assert.doesNotMatch(panel(), /За игрока|Вернуть игроку/);
  const markup = panel({ asPlayer: { onReturn: nothing } });
  assert.match(text(markup), /За игрока/);
  assert.match(tag(markup, 'data-part="return"'), /^<button/);
  assert.match(text(markup), /Вернуть игроку/);
});

test("все четырнадцать действий и основные в разметке, свойства корня проходят", () => {
  const acts = Array.from({ length: 14 }, (_, i) => ({ ...hit, id: "act" + i, name: "Действие " + i }));
  const markup = panel({ acts, basics: [{ ...hit, id: "dash", name: "Рывок" }], chosen: "act3", "data-testid": "turn" });
  for (const { id } of acts) assert.match(markup, new RegExp(`data-id="${id}"`));
  assert.match(tag(markup, 'data-id="act3"'), /aria-pressed="true"/);
  assert.match(tag(markup, 'data-id="dash"'), /data-size="42"/);
  assert.match(markup, /<section[^>]*data-testid="turn"/);
});

test("панель героя: ячейки, на нуле хитов отметки вместо них", () => {
  const alive = hero({ slots, pools: [{ id: "ki", name: "Ки", stock: { left: 3, max: 5 }, shape: "drop" }] });
  assert.equal(count(alive, /class="tb-bank"/g), 3);
  assert.match(alive, /data-shape="drop"[^>]*aria-label="Ки: 3 из 5"/);
  const down = hero({ slots, death: { ok: 1, fail: 2 }, unit: { ...mob, health: { kind: "exact", current: 0, max: 30 } } });
  assert.match(down, /aria-label="Успехи 1, провалы 2"/);
  assert.match(down, /data-fate="down"/);
  assert.doesNotMatch(down, /tb-bank|data-shape="slot"/);
  assert.equal(count(hero(), /tb-bank|tb-death|tb-mark/g), 0);
});

test("панель героя: спасбросок от смерти за игрока и выпавшая грань", () => {
  const death = { ok: 0, fail: 1 }, waits = hero({ death, onDeathSave: nothing });
  assert.equal(attribute(tag(waits, 'data-part="death-save"'), "aria-label"), "Спасбросок от смерти за игрока");
  assert.match(waits, /data-die="20"/);
  assert.match(tag(hero({ death, onDeathSave: nothing, busy: true }), 'data-part="death-save"'), / disabled/);
  const thrown = hero({ death, deathRoll: 14 });
  assert.match(thrown, /data-face="14"/);
  assert.doesNotMatch(thrown, /data-part="death-save"|roll-sum/);
  assert.match(text(hero({ death, deathRoll: 9, deathTotal: 10 })), /9.*\+1\s*=\s*10/);
});

test("панель героя: вмешаться можно двумя нажатиями, большой кнопки нет", () => {
  assert.doesNotMatch(hero(), /Ходить за игрока|data-part="take-over"|data-part="next"/);
  assert.match(hero({ onTakeOver: nothing }), /Ходить за игрока/);
  assert.equal(attribute(tag(hero(), 'data-part="skip"'), "aria-label"), "Пропустить ход за игрока");
  assert.match(tag(hero({ offline: true }), 'data-part="status"'), /data-offline="true"/);
  assert.match(text(hero({ offline: true })), /Нет связи/);
  assert.match(text(hero({ status: "думает 0:42" })), /думает 0:42/);
});

test("ячейки договора не похожи на обычные", () => {
  const markup = hero({ slots: [slots[0], { level: 3, source: "pact", left: 1, max: 2 }] });
  assert.equal(count(markup, /class="tb-bank"/g), 2);
  assert.match(markup, /data-source="pact"/);
});

test("легендарные действия: очки, цена, причина и «Пропустить»", () => {
  const strip = html(h(LegendaryStrip, { unit: mob, points: { left: 1, max: 3 }, onAct: nothing, onSkip: nothing,
    acts: [{ ...hit, cost: "free", legendary: 1 }, { ...hit, id: "wing", name: "Крылья", cost: "free", legendary: 2, reason: "Не хватает очков" }] }));
  assert.match(strip, /aria-label="Легендарные действия: 1 из 3"/);
  assert.equal(count(strip, /data-kind="legendary"/g), 2);
  assert.match(tag(strip, 'data-id="wing"'), /aria-disabled="true"/);
  assert.match(text(strip), /Пропустить/);
});

test("строка прицела рисует только то, что пришло", () => {
  assert.equal(text(html(h(ActHint, { name: "Рывок" }))), "Рывок");
  const markup = html(h(ActHint, { name: "Укус", price: { kind: "attack", bonus: 5 }, effects: [{ formula: "2к6 + 3", type: "piercing" }],
    status: { art: "condition:prone", name: "Лежит" }, then: { facts: { kind: "save", ability: "Тел", dc: 13 }, status: { art: "condition:poisoned", name: "Отравлен" } } }));
  for (const word of ["2к6 + 3", "Лежит", "Отравлен"]) assert.ok(text(markup).includes(word), word);
  assert.match(markup, /data-part="then"/);
});

test("инструменты: нажатый, черта, причина, настройки", () => {
  const tools = [{ id: "select", sign: "pointer", name: "Выбор", hotkey: "V" }, "gap", { id: "area", sign: "area", name: "Область", badge: "20", settings: "радиус" }, { id: "fog", sign: "fog", name: "Туман", blocked: "Нет карты", settings: "кисть" }];
  const rail = html(h(ToolRail, { label: "Инструменты", tools, value: "area", onChange: nothing }));
  const button = id => tag(rail, `data-id="${id}"`);
  assert.equal(count(rail, /role="separator"/g), 1);
  assert.equal(attribute(button("select"), "data-hint"), "Выбор · V");
  assert.equal(attribute(button("area"), "aria-pressed"), "true");
  assert.equal(attribute(button("area"), "aria-haspopup"), "dialog");
  assert.equal(attribute(button("area"), "aria-expanded"), "false");
  assert.equal(attribute(button("area"), "aria-label"), "Область, 20");
  assert.doesNotMatch(button("select"), /aria-haspopup|aria-expanded/);
  assert.equal(attribute(button("fog"), "aria-disabled"), "true");
  assert.equal(attribute(button("fog"), "data-hint"), "Туман. Нет карты");
  assert.doesNotMatch(button("fog"), /aria-haspopup/);
  assert.deepEqual(["select", "area", "fog"].map(id => attribute(button(id), "tabindex")), ["-1", "0", "-1"]);
  assert.doesNotMatch(rail, /радиус/);
});

test("подкрепления: без волн пусто, лишние портреты числом", () => {
  assert.equal(html(h(WaveCalls, { waves: [], onCall: nothing })), "");
  const faces = Array.from({ length: 7 }, (_, i) => ({ id: "f" + i, name: "Гоблин", color: "#c96" }));
  const wood = { id: "a", name: "Из леса", faces, round: 3 }, boss = { id: "b", name: "Вождь", faces: faces.slice(0, 4) };
  const markup = [wood, boss].map(wave => html(h(WaveCalls, { onCall: nothing, waves: [wave] }))).join("");
  assert.equal(count(markup, /class="tb-face"/g), 8);
  assert.equal(count(markup, /\+3/g), 1);
  assert.match(text(markup), /Раунд 3/);
  assert.equal(count(markup, /tb-wave-round/g), 1);
  // Several stand behind one button, whatever their number.
  const both = html(h(WaveCalls, { onCall: nothing, waves: [wood, boss] }));
  assert.equal(count(both, /<button/g), 1);
  assert.match(both, /aria-label="Подкрепления\. 2 волны"/);
  assert.match(both, /aria-expanded="false"/);
});

test("флажок срабатывает с первого нажатия, запрет называет причину, победа объявляется", () => {
  let flag, ended = 0;
  html(h(() => flag = EndFight({ onEnd: () => ended++ })));
  flag.props.onClick();
  assert.equal(ended, 1);
  assert.equal(attribute(html(h(EndFight, { onEnd: nothing })), "aria-label"), "Закончить бой");
  assert.match(html(h(EndFight, { onEnd: nothing, blocked: "Идёт бросок" })), /aria-disabled="true"/);
  assert.match(html(h(EndFight, { onEnd: nothing, blocked: "Идёт бросок" })), /data-hint="Закончить бой\. Идёт бросок"/);
  const over = html(h(FightOver, { onEnd: nothing, onStay: nothing }));
  assert.match(over, /role="status"[^>]*>Врагов не осталось</);
  assert.match(text(over), /Закончить бой.*Остаться/);
  const down = html(h(FightOver, { fallen: "party", onEnd: nothing, onStay: nothing }));
  assert.match(down, /role="status"[^>]*>Группа повержена</);
  assert.match(text(down), /Закончить бой.*Остаться/);
  assert.doesNotMatch(over, /autofocus/i);
});

test("все слова берутся из подписей", () => {
  const marks = (words, path = "@") => typeof words === "string" ? path : typeof words === "function" ? () => path
    : Object.fromEntries(Object.entries(words).map(([key, value]) => [key, marks(value, path + key)]));
  const unit = { ...mob, name: "Veteran", concentration: { art: "spell:hold-person", name: "Hold" } }, act = { ...hit, name: "Sword" };
  const common = { ...base, unit, onEconomy: nothing, onMove: nothing, onStand: nothing, move: { left: 5, max: 30, prone: true, standCost: "15" }, economy: { action: "spent", bonus: "ready", reaction: "spent" } };
  const markup = html(h(LabelsContext.Provider, { value: marks(russian) }, h(TableRoot, { labels: marks(tableRussian) }, h(Fragment, null,
    h(TurnPanel, { ...common, acts: [act], basics: [act], next: { ready: true }, asPlayer: { onReturn: nothing }, onAct: nothing, onNext: nothing }),
    h(HeroPanel, { ...common, slots, offline: true, onTakeOver: nothing, onSkip: nothing }), h(HeroPanel, { ...common, move: { left: 0, max: 0, prone: true }, onStand: undefined, death: { ok: 0, fail: 0 }, secret: true, onSkip: nothing }),
    h(LegendaryStrip, { unit, points: { left: 3, max: 3 }, acts: [{ ...act, legendary: 1 }], onAct: nothing, onSkip: nothing }),
    h(ActHint, { name: "x", then: { status: { art: "condition:prone", name: "y" } } }),
    h(ToolRail, { label: "x", tools: [{ id: "a", sign: "area", name: "y", settings: "z" }], value: null, onChange: nothing }),
    h(WaveCalls, { waves: [{ id: "a", name: "x", round: 2, faces: Array(5).fill(0).map((_, i) => ({ id: "f" + i, name: "z", color: "red" })) }], onCall: nothing }),
    h(WaveCalls, { waves: [{ id: "a", name: "x", round: 2, faces: [] }, { id: "b", name: "x", faces: [] }], onCall: nothing }),
    h(EndFight, { onEnd: nothing }), h(FightOver, { onEnd: nothing, onResults: nothing, onStay: nothing }), h(FightOver, { fallen: "party", onStay: nothing })))));
  assert.doesNotMatch(markup, /[А-Яа-яЁё]/);
  assert.match(markup, /@turnover/);
});

test("строка прицела: предупреждение и «Вручную» сразу, остальное под названием", () => {
  const hint = { name: "Укус", manual: true, warnings: ["Прервёт: Щит веры"], details: ["Захват, Сл 13", "SRD 5.1, с. 264"] };
  const markup = props => html(h(ActHint, { ...hint, ...props }));
  assert.match(text(markup()), /Прервёт: Щит веры/);
  assert.match(text(markup()), /Вручную/);
  assert.doesNotMatch(text(markup({ onInfo: nothing })), /Захват/);
  assert.match(tag(markup({ onInfo: nothing }), 'data-part="about"'), /<button.*aria-expanded="false"/);
  assert.match(text(markup({ onInfo: nothing, open: true })), /Захват, Сл 13.*с. 264/);
  // Nothing to tell: the name is no button.
  assert.doesNotMatch(markup({ onInfo: nothing, details: [] }), /data-part="about"/);
});
