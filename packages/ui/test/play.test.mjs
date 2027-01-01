import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import * as rules from "../../../dist/plan.js";
import { russian } from "../dist/labels.js";
import { UiRoot } from "../dist/Root.js";

const parts = {};
for (const file of ["Face", "ActionButton", "Arc", "Token", "FieldEffect", "Field", "Aim", "Prompt", "DiceEntry", "Study", "Moments", "SpellSetCard", "Screen"])
  for (const [name, value] of Object.entries(await import(`../dist/${file}.js`))) if (typeof value === "function" && /^[A-Z][a-z]/.test(name)) parts[name] = value;

const nothing = () => {};
/** Text and accessible names: everything a player can see or hear. */
const said = markup => [markup.replace(/<[^>]*>/g, " "), ...[...markup.matchAll(/\s(?:aria-label|aria-description|title|alt)="([^"]*)"/g)].map(m => m[1])].join(" ").replace(/\s+/g, " ");
/** Marks of the page say as much as words do. Keys of drawings and signs are not data. */
const marks = markup => [...markup.matchAll(/\sdata-(?!art=|system-symbol=)[\w-]+="([^"]*)"/g)].map(m => m[1]).join(" ");
const count = (markup, pattern) => [...markup.matchAll(pattern)].length;
const locks = markup => count(markup, /data-system-symbol="system:lock"/g);
const draw = (name, props, ...children) => html(h(parts[name], props, ...children));

const mark = { art: "spell:web", title: "Web" }, face = { name: "Wolf", art: "beast:wolf", color: "#fff" };
const effects = [{ formula: "1d8 + 3", type: "slashing" }], price = { kind: "all", prices: [{ kind: "reaction", text: "" }, { kind: "slot", level: 1 }] };
const tile = { key: "hit", name: "Strike", art: "item:dagger", cost: "action", mark: "2", pool: { left: 1, max: 3, look: "dot" }, recharge: { from: 5, ready: true } };
const token = { id: "w", name: "Wolf", tag: "1", color: "#fff", side: "enemy", at: { x: 0, y: 0 }, health: { kind: "share", share: .4 } };
const roll = { label: "Strike", dice: "14", total: 21, contextKind: "attack", parts: [{ label: "d20", value: 14 }, { label: "Bonus", value: 7 }], faces: [{ d: 20, v: 14 }, { d: 20, v: 5, dropped: true }] };
const answer = { key: "shield", label: "Shield", art: "spell:shield", reaction: true, price, ac: 18, softens: [{ formula: "1d10", kind: "other" }] };
const questions = [
  { kind: "hit", total: 16, ac: 13 }, { kind: "hit", ac: 13 }, { kind: "soften", damage: [{ amount: 9, type: "fire" }] }, { kind: "strike", art: "item:dagger", bonus: 5, effects },
  { kind: "path", ac: 15, hits: [{ name: "Wolf", tag: "1", color: "#fff", bonus: 4, effects }, { name: "Wolf", color: "#fff", type: "piercing" }], hazards: [{ art: "damage:fire", name: "Lava", count: 3 }] },
  { kind: "roll", art: "spell:web", ability: "WIS", bonus: 3, dice: [{ d: 4 }, { d: 6, negative: true }], dc: 11, mode: "disadvantage" }, { kind: "choice", text: "Knock out?", art: "spell:web" },
];
const full = {
  ...face, kind: "Beast", wound: "Hurt", mood: "Ready to flee", ac: 13, hp: { current: 4, max: 11 }, speed: 40, conditions: [mark],
  defence: [{ type: "fire", how: "immune" }, { type: "cold", how: "resist" }, { type: "acid", how: "weak" }], stats: [{ label: "STR", score: 12, save: 1 }],
  acts: [{ key: "bite", title: "Bite", art: "item:dagger", effects }], traits: [{ name: "Pack", text: "Together" }],
};
const ways = [{ key: "lore", name: "Nature", symbol: "system:leaf", bonus: 5 }];
const effect = tone => ({ key: tone, art: "spell:web", name: "Web", what: "Holds", from: "Mira", left: "9 min", tone });
const spells = ["ready", "always", "over", "missing"].map(state => ({ art: "spell:web", name: "Web", state }));
const plan = rules.planD20({ kind: "attack", label: "Strike", bonus: 6, advantage: true });
const damage = crit => rules.planDamage("Strike", [{ label: "Strike", type: "slashing", dice: { n: 1, d: 6, plus: 3 } }, { label: "Sneak", type: "piercing", dice: { n: 3, d: 6 } }], crit);
const past = { label: "Lava", signs: [{ total: 11, outcome: "fail", good: false }, { amount: 18, tone: "damage", type: "fire" }, { amount: 5, tone: "heal" }, { total: 14, text: "Nothing new" }] };
const entry = { plan, mode: "hand", rules, onSubmit: nothing, onTable: nothing, onClose: nothing };

/** Latin data for every component. A new one without a line here fails the first test. */
const samples = {
  Face: ["alive", "down", "stable", "dead"].map(fate => ({ ...face, size: 46, tag: "1", side: "enemy", fate, named: true })),
  HpBar: [{ health: { kind: "exact", current: 4, max: 11, temp: 2 } }, { health: { kind: "share", share: .4 } }, { health: { kind: "words", text: "Hurt" } }],
  HpRing: [{ health: { kind: "share", share: .4 }, art: "beast:wolf", size: 50 }],
  HeroBadge: [{ ...face, health: { kind: "exact", current: 4, max: 11, temp: 2 }, ac: 13, concentration: mark }],
  ActionButton: ["action", "bonus", "reaction", "free"].map(cost => ({ tile: { ...tile, cost, reason: cost === "free" ? "Spent" : null }, onTap: nothing })),
  Pips: [{ pool: { left: 1, max: 3, look: "drop" }, label: "Ki" }], EconomyBar: [{ spent: { action: true, bonus: false, reaction: true } }],
  MovementMeter: [{ left: 10, max: 30, stand: { feet: 15, onTap: nothing }, way: { symbol: "system:walk", name: "Walk", onTap: nothing } }],
  ActionArc: [{ page: "a", tiles: Array.from({ length: 12 }, (_, i) => ({ ...tile, key: "t" + i })), main: tile, spent: { action: false, bonus: true, reaction: false }, onTap: nothing }],
  CornerActions: [{ main: { art: "die:D20", label: "Yes", onTap: nothing }, cancel: { label: "No", onTap: nothing }, options: [tile] }],
  OfferPlate: [{ options: [tile, { ...tile, key: "b" }], onOption: nothing, onHold: nothing, onClose: nothing }],
  ActionPages: [{ pages: [{ key: "c", name: "Circle", level: 1, pool: { left: 1, max: 4, look: "slot" } }], current: "c", onPick: nothing }],
  EndTurnButton: [{ ready: true, onTap: nothing }], Toast: [{ text: "Done" }],
  Token: [...["target", "harmed", "possible", "far", "spared", "locked", "chaser"].map(mark => ({ token: { ...token, mark, cover: 2, prone: true, hidden: true, active: true, fate: "down", odds: { percent: 65, mode: "advantage" }, statuses: [effect("bad")].map(() => ({ art: "condition:prone", title: "Prone" })) }, onTap: nothing }))],
  FieldEffect: [{ kind: "save", ok: false }, { kind: "save", ok: true, face: 14, total: 17, need: 13 }, { kind: "dice", faces: [{ d: 6, v: 4, type: "fire" }] }, { kind: "number", amount: 5, tone: "heal" },
    { kind: "number", amount: 5, tone: "temp" }, { kind: "number", amount: 5, tone: "damage", type: "fire" }, { kind: "icon", art: "spell:web" }, ...["hit", "crit", "miss", "ok", "fail"].map(outcome => ({ kind: "stamp", outcome, good: true }))].map((fx, i) => ({ fx: { id: "fx" + i, ...fx } })),
  Field: [{ cols: 4, rows: 2 }], CellMarks: ["move", "risk", "jump", "entry", "cover", "call", "hazard"].map(look => ({ look, cells: [{ x: 0, y: 0 }] })),
  AreaMark: [{ shape: { circle: { x: 1, y: 1 }, radius: 1 }, cells: [{ x: 0, y: 0 }], type: "fire", label: "Fireball", turn: { from: { x: 0, y: 1 }, to: { x: 3, y: 1 } } }], ReachRing: [{ at: { x: 1, y: 1 }, radius: 1 }],
  RouteLayer: [{ route: { path: [{ x: .5, y: .5 }, { x: 2.5, y: .5 }], tone: "danger", hits: [{ from: { x: 1.5, y: 1.5 }, at: { x: 1.5, y: .5 } }], hazards: [{ at: { x: 1.5, y: .5 }, art: "damage:fire" }] } }],
  SpellThing: [{ thing: { id: "t", name: "Web", art: "spell:web", color: "#fff", at: { x: 1, y: 0 } }, onRemove: nothing },
    { thing: { id: "g", name: "Guard", art: "spell:web", color: "#fff", at: { x: 1, y: 0 }, width: 2, secret: "Hidden", picked: true } }],
  SpellPatch: [{ patch: { id: "p", name: "Web", art: "spell:web", cells: [{ x: 0, y: 0 }] } },
    { patch: { id: "s", name: "Smoke", art: "spell:web", cells: [{ x: 0, y: 0 }], heavy: true, secret: "Hidden", picked: true, spot: { x: 0, y: 0 } } }],
  AimPanel: ["normal", "advantage", "disadvantage"].map(mode => ({ title: "Strike", price, effects, facts: { kind: "save", ability: "DEX", dc: 15 }, ask: "Where?", note: "By the GM", warns: ["Hits Brand"], count: { n: 1, of: 3, label: "Targets" }, breaks: mark, onTitle: nothing, onUpcast: nothing,
    choices: [{ key: "type", label: "Type", items: [{ ...tile, pressed: true }], onPick: nothing }], roll: { value: "secret", mode, why: [{ mode: "disadvantage", text: "Far" }], byHand: true, onPick: nothing } })),
  Pick: [{ picture: "·", word: "Word", pressed: true, onClick: nothing }],
  RollPlate: [{ roll, animate: false, landed: true, land: nothing, chosen: { label: "Push", art: "spell:web", price, detail: { kind: "attack", bonus: 5 } } }],
  VersusPlate: questions.map(question => ({ question, answer })),
  ReactionPrompt: [{ question: questions[0], answers: [answer, { ...answer, key: "other" }], decline: { label: "No" }, onAnswer: nothing }, { question: questions[1], answers: [], onAnswer: nothing }],
  CheckRequest: [{ name: "Perception", bonus: 7, onRoll: nothing }, { name: "Perception", bonus: 7, onRoll: nothing, onLater: nothing }], PlaceHint: [{ text: "Where?" }],
  DiceEntry: [entry, { ...entry, mode: "self" }, { ...entry, plan: damage(true) }, { ...entry, past }], DiceModeChoice: [{ mode: "hand", onChange: nothing }],
  StudyPanel: [{ study: face, ways, blocked: "Not now", onRoll: nothing, onClose: nothing }, { study: full, ways, onRoll: nothing, onClose: nothing },
    { study: { ...face, defence: [], acts: [], traits: [] }, ways, onRoll: nothing, onClose: nothing },
    { study: { ...face, defence: [], guard: "Nonmagical", none: ["stats", "hp"] }, ways, onRoll: nothing, onClose: nothing }],
  VitalsRow: [{}, { ac: 13, hp: { current: 4, max: 11 }, speed: 30 }], DefenceBadges: [{ list: full.defence }], AbilitySix: [{ stats: full.stats }],
  DeathMarks: ["down", "stable", "dead"].map(fate => ({ ok: 1, fail: 2, fate, text: "Mira" })),
  DownPanel: [{ fate: "down" }, { fate: "down", waiting: true }, { fate: "stable" }, { fate: "dead" }].map(state => ({ ...face, ok: 1, fail: 2, onRoll: nothing, ...state })),
  EffectPile: [{ effects: ["good", "bad", "own"].map(effect), onTap: nothing }], EffectList: [{ effects: ["good", "bad", "own"].map(effect), onEnd: nothing }, { effects: [] }],
  FreePad: [{ onSheet: nothing, onCheck: nothing }, { onSheet: nothing, onHide: nothing, onCheck: nothing }], SkillGrid: [{ skills: [{ id: "a", name: "Arcana", bonus: 3, proficient: true }], onPick: nothing, onClose: nothing }],
  InitiativeWait: [{}], WaitSign: [{ text: "Wait" }, { text: "Wait", hand: "left" }],
  SpellSetCard: ["prepare", "open"].map(use => ({ use, set: { key: "a", name: "Boss", goal: "Hold", on: true, limit: 9, spells }, onTap: nothing, onEdit: nothing })),
  Screen: [{ open: true, label: "Page", onClose: nothing, children: "Page" }],
};

test("у каждого вывезенного компонента все слова приходят из подписей", () => {
  assert.deepEqual(Object.keys(parts).sort(), Object.keys(samples).sort());
  const words = Object.fromEntries(Object.entries(russian).map(([key, value]) => [key,
    typeof value === "string" ? "@" + key : typeof value === "function" ? () => "@" + key : Object.fromEntries(Object.keys(value).map(name => [name, "@" + name]))]));
  for (const [name, list] of Object.entries(samples)) for (const props of list) {
    const markup = html(h(UiRoot, { labels: words }, h(parts[name], props)));
    // Expressions like 2к6 + 3 are written by Core, the same for every host.
    assert.deepEqual(markup.replace(/\d+к(?=\d)/g, "").match(/.{0,60}[А-Яа-яЁё].{0,20}/g), null, name);
    assert.doesNotMatch(said(markup), /undefined|NaN|\[object/, name);
  }
});

test("портрет героя один и тот же в углу экрана, на карте и над спасбросками от смерти", () => {
  const own = { ...face, image: "data:image/png;base64,AA" }, health = { kind: "exact", current: 4, max: 11 };
  for (const part of [draw("HeroBadge", { ...own, health }), draw("Face", { ...own, size: 46 }), draw("DownPanel", { ...own, ok: 0, fail: 1, fate: "down" })])
    assert.match(part, /<img alt="" src="data:image\/png;base64,AA"/);
});

// Два способа могут отличаться только ценой: действие это или бонусное, видно у каждого и у выбранного, когда ряд свёрнут.
test("у способа рядом с именем стоит его цена", () => {
  const way = (key, cost, more) => ({ key, name: key, art: "spell:web", cost, ...more });
  const plate = (items, folded) => draw("AimPanel", { title: "Рука", choices: [{ key: "way", label: "Рука", items, folded, onPick: nothing }] });
  const costs = markup => [...markup.matchAll(/data-economy="(\w+)"/g)].map(([, kind]) => kind), two = [way("Вскрывает", "action", { pressed: true }), way("Вскрывает, быстро", "bonus")];
  assert.deepEqual(costs(plate(two)), ["action", "bonus"]);
  const now = plate([way("Вскрывает", "action"), way("Вскрывает, быстро", "bonus", { pressed: true })], true);
  assert.deepEqual(costs(now), ["bonus"]);
  assert.match(now, /aria-label="Рука: Вскрывает, быстро, Бонусное действие"/);
  assert.deepEqual(costs(plate([way("Сама", "free", { pressed: true })])), []);
});

test("фигура врага не выдаёт хиты и бросок", () => {
  const markup = draw("Token", { token: { ...token, fx: [{ id: "secret", kind: "save", ok: false }] } });
  assert.doesNotMatch(said(markup), /хитов|Сл|[<≥]/);
  assert.match(said(markup), /около 40%/);
  assert.doesNotMatch(markup, /data-face=|<small/);
});

test("осмотр: неизвестное закрыто замком, пустое названо", () => {
  const look = study => draw("StudyPanel", { study, ways: [], onRoll: nothing, onClose: nothing });
  const closed = look(face);
  assert.doesNotMatch(said(closed) + marks(closed), /\d/);
  assert.equal(locks(closed), 5);
  assert.equal(count(closed, /aria-label="Неизвестно"/g), 5);
  const empty = look({ ...face, defence: [], traits: [] });
  assert.equal(locks(empty), 3);
  assert.match(said(empty), /Обычная/);
  assert.match(said(empty), /Ничего особенного/);
  assert.doesNotMatch(said(closed), /Обычная|Ничего особенного|Действий нет/);
  // Чего не знает и сам стол, того на экране нет, а защита словами не бывает «обычной».
  const partly = look({ ...face, defence: [], guard: "От немагических атак", none: ["stats", "hp"] });
  assert.match(said(partly), /От немагических атак/);
  assert.doesNotMatch(said(partly), /Характеристики|Хиты|Обычная/);
});

test("осмотр: причина запрета становится кнопкой, когда по ней есть куда идти", () => {
  const ways = [{ key: "lore", name: "История", symbol: "system:book", bonus: 5 }], look = more => draw("StudyPanel", { study: face, ways, blocked: "Бросок ждёт", onRoll: nothing, onClose: nothing, ...more });
  assert.match(look({}), /<small>Бросок ждёт<\/small>/);
  const taken = look({ onBlocked: nothing });
  assert.match(taken, /<button[^>]*data-part="blocked"[^>]*>.*Бросок ждёт<\/span><\/button>/);
  assert.match(taken, /data-way="lore"[^>]*disabled/);
  assert.doesNotMatch(look({ blocked: null, onBlocked: nothing }), /data-part="blocked"/);
});

test("вопрос показывает только то, что пришло", () => {
  const crit = draw("VersusPlate", { question: { kind: "hit", ac: 13 }, answer: { ...answer, price: undefined, softens: undefined } });
  assert.match(said(crit), /Крит/);
  assert.deepEqual([...new Set(said(crit).match(/\d+/g))], ["13"]);
  const hit = said(draw("VersusPlate", { question: questions[0], answer }));
  for (const text of ["16", "КД 13", "КД 18"]) assert.ok(hit.includes(text), text);
  const path = draw("VersusPlate", { question: { kind: "path", hits: [{ name: "Волк", color: "#fff", type: "piercing" }] } });
  assert.match(path, /data-damage-type="piercing"/);
  assert.doesNotMatch(said(path), /\d/);
  assert.doesNotMatch(said(draw("CheckRequest", { name: "Внимательность", bonus: 7, onRoll: nothing })), /Сл|сложност/i);
  assert.doesNotMatch(said(draw("VersusPlate", { question: { kind: "roll", art: "", bonus: 0 } })), /Сл|к4/);
  const blessed = draw("VersusPlate", { question: { kind: "roll", art: "", ability: "ТЕЛ", bonus: 3, dice: [{ d: 4 }] } });
  assert.match(blessed.replace(/<[^>]*>/g, ""), /ТЕЛ.*\+3\+к4/);
});

test("ответ: первый выбран, без ответов кнопка закрыта, отказа может не быть", () => {
  const ask = props => draw("ReactionPrompt", { question: questions[0], onAnswer: nothing, answers: [answer, { ...answer, key: "other", label: "Other" }], ...props });
  const yes = markup => markup.match(/<button[^>]*data-yes[^>]*>/)[0];
  assert.match(ask({}), /data-answer="shield"/);
  assert.match(ask({}), /data-key="other"/);
  assert.doesNotMatch(ask({}), /data-key="shield"|data-cancel/);
  assert.match(ask({ decline: { label: "No" } }), /data-cancel/);
  assert.doesNotMatch(yes(ask({})), /disabled/);
  assert.match(yes(ask({})), /data-yes="reaction"/);
  assert.match(yes(ask({ answers: [] })), /disabled/);
  assert.match(yes(ask({ pending: true })), /disabled/);
});

test("одно заклинание разными ячейками — одна кнопка, круг меняет цена", () => {
  const paid = level => ({ ...answer, key: "use:" + level, price: { kind: "slot", level, source: "spell" } });
  const ask = answers => draw("ReactionPrompt", { question: questions[0], onAnswer: nothing, answers });
  const many = ask([paid(1), paid(2), { ...answer, key: "other", label: "Other" }]);
  assert.match(many, /data-upcast/);
  assert.match(many, /data-key="other"/);
  assert.doesNotMatch(many, /data-key="use:2"/);
  assert.doesNotMatch(ask([paid(1)]), /data-upcast/);
});

test("недоступное действие отвечает, запас читается числом", () => {
  const off = draw("ActionButton", { tile: { ...tile, name: "Рывок", reason: "Действие потрачено" }, onTap: nothing }).match(/<button[^>]*>/)[0];
  assert.doesNotMatch(off, /\sdisabled/);
  assert.match(off, /aria-disabled="true"/);
  assert.match(off, /aria-label="Рывок, Действие потрачено"/);
  assert.match(said(draw("Pips", { pool: { left: 11, max: 20, look: "dot" } })), /11\/20/);
  assert.equal(count(draw("Pips", { pool: { left: 3, max: 5, look: "dot" } }), /<i\b/g), 5);
});

test("стабильный герой не показывает счёт", () => {
  assert.equal(count(draw("DeathMarks", { ok: 3, fail: 1, fate: "stable" }), /data-on/g), 0);
  assert.equal(count(draw("DeathMarks", { ok: 0, fail: 2, fate: "dead" }), /data-on/g), 3);
});

test("свои кубики: мест столько, сколько костей в плане Core", () => {
  for (const [name, one, slots] of [["преимущество", plan, 2], ["урон", damage(false), 4], ["крит", damage(true), 8]]) {
    const markup = draw("DiceEntry", { ...entry, plan: one });
    assert.equal(count(markup, /data-slot="\d+"/g), slots, name);
    assert.match(markup.match(/<button[^>]*data-done[^>]*>/)[0], /\sdisabled/, name);
  }
  assert.doesNotMatch(draw("DiceEntry", { ...entry, open: false }), /data-slot/);
  // Исход прошлого броска стоит до кнопки, в её колонке.
  const told = draw("DiceEntry", { ...entry, past });
  assert.match(told, /ui-dice-side"><section[^>]*data-part="past-roll".*?Lava.*?11.*?Не устоял.*?−.*?18.*?\+.*?5.*?<\/section><button[^>]*data-done/s);
  assert.doesNotMatch(draw("DiceEntry", entry), /past-roll/);
});
