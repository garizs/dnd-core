import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h, Fragment } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { load } from "./load.mjs";

const { DifficultyMeter, EditorBar, PageTabs, SceneCard, SceneMini } = await load("table/Scenes");
const { BrushPanel, ErasePanel, FitFrame, GridPanel, HeightPanel, SidePanel, WallPanel } = await load("table/EditorPanels");
const { FigureBar, MobPalette, WaveTabs } = await load("table/MobPalette");
const { TableRoot } = await load("table/Root");
const { tableRussian } = await load("table/labels");
const { LabelsContext, russian } = await load("labels");

const text = markup => markup.replace(/<[^>]*>/g, "");
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;
const nothing = () => {};
/** Opening tag of the element with this data-part. */
const part = (markup, name) => markup.match(new RegExp(`<[^>]*data-part="${name}"[^>]*>`))?.[0];
const map = { cols: 16, rows: 9, dots: [] };
const foe = (id, extra) => ({ id, name: "Foe " + id, color: "#c96", count: 2, ...extra });
const hard = { level: 3, name: "Тяжёлый", share: .7, marks: [.25, .5, .75, 1], about: "700 опыта" };
const card = (scene, props) => html(h(SceneCard, { scene: { id: "s", name: "Мост", status: "draft", map, foes: [], ...scene }, onOpen: nothing, onStart: nothing, onCopy: nothing, onDelete: nothing, ...props }));

test("плитка: слово и кнопка идут за состоянием сцены", () => {
  const live = card({ status: "live" });
  assert.match(text(live), /Идёт бой.*Продолжить/);
  assert.match(live, /data-status="live"/);
  assert.match(text(card({ status: "done" })), /Проведён.*Провести ещё раз/);
  const draft = card();
  assert.match(text(draft), /Черновик.*Начать/);
  assert.doesNotMatch(draft, /Показать|data-part="(?:show|shown|earlier)"/);
  assert.ok(part(card({}, { onShow: nothing }), "show"));
  const shown = card({ shown: true }, { onShow: nothing });
  assert.match(text(shown), /На экранах/);
  assert.equal(part(shown, "show"), undefined);
  const blocked = part(card({}, { blocked: "Уже идёт другой бой" }), "start");
  assert.match(blocked, /aria-disabled="true"/);
  assert.match(blocked, /Уже идёт другой бой/);
  const first = card({}, { onMove: nothing, end: "first", onName: nothing, kept: "Сцена на экранах" });
  assert.match(part(first, "earlier"), /aria-disabled="true"/);
  assert.doesNotMatch(part(first, "later"), /aria-disabled/);
  assert.match(part(first, "delete"), /Сцена на экранах/);
  assert.ok(part(first, "rename"));
  assert.equal(part(draft, "rename"), undefined);
});

test("плитка: открывает одна кнопка, других внутри неё нет", () => {
  const inner = card({ foes: [foe("a")] }, { onShow: nothing, onMove: nothing }).match(/<button[^>]*data-part="open"[^>]*>(.*?)<\/button>/)[1];
  assert.match(inner, /tb-mini.*Мост/);
  assert.doesNotMatch(inner, /<button/);
});

test("враги: до шести портретов и остаток, без врагов слово", () => {
  const empty = card();
  assert.match(text(empty), /Врагов нет/);
  assert.equal(count(empty, /class="tb-face"/g), 0);
  const nine = card({ foes: Array.from({ length: 9 }, (_, i) => foe(String(i))), difficulty: hard });
  assert.equal(count(nine, /class="tb-face"/g), 6);
  assert.match(text(nine), /\+3/);
  assert.doesNotMatch(text(nine), /Врагов нет/);
  assert.equal(count(card({ foes: Array.from({ length: 6 }, (_, i) => foe(String(i))) }), />\+\d/g), 0);
  // The verdict has not come: the foes are there all the same.
  assert.doesNotMatch(text(card({ foes: [foe("a")] })), /Врагов нет/);
});

test("миниатюра ставит середину фигуры в долях поля", () => {
  const mini = html(h(SceneMini, { map: { ...map, dots: [{ id: "a", color: "red", x: 8, y: 0, span: 2 }] } }));
  assert.match(mini, /left:56\.25%/);
  assert.match(mini, /data-bare/);
  const picture = html(h(SceneMini, { map: { ...map, image: { src: "data:,", x: -1.6, y: 0, w: 32, h: 9 } } }));
  assert.match(picture, /<img alt="" src="data:,"[^>]*left:-10%;top:0%;width:200%;height:100%/);
  assert.doesNotMatch(picture, /data-bare/);
});

test("сложность: полоса не выходит за края, волны отдельно", () => {
  const width = share => html(h(DifficultyMeter, { value: { ...hard, share } })).match(/<i style="width:([^"]*)"/)[1];
  assert.deepEqual([1.4, -1, .5].map(width), ["100%", "0%", "50%"]);
  const both = html(h(DifficultyMeter, { value: hard, waves: [{ name: "Волна 1", value: { ...hard, level: 1, name: "Лёгкий" } }] }));
  assert.equal(count(both, /tb-diff-row/g), 2);
  assert.match(both, /data-level="3".*data-level="1"/);
  assert.match(both, /data-hint="700 опыта"/);
  assert.equal(count(both, /<s /g), 8);
  assert.equal(text(html(h(DifficultyMeter, {}))), "Врагов нет");
});

test("вкладки: одна остановка Tab, счётчик рядом с именем", () => {
  const tabs = html(h(PageTabs, { label: "Подготовка", value: "own", onChange: nothing, tabs: [{ id: "scenes", name: "Сцены", sign: "map", count: 0 }, { id: "own", name: "Мобы", sign: "paw" }] }));
  assert.match(tabs, /role="tablist"/);
  assert.deepEqual([...tabs.matchAll(/tabindex="(-?\d)"/gi)].map(([, index]) => index), ["-1", "0"]);
  assert.equal(count(tabs, /aria-selected="true"/g), 1);
  assert.equal(text(tabs), "Сцены 0Мобы");
});

test("шапка: отмена называет правку, без правок заперта", () => {
  const bar = props => html(h(EditorBar, { name: "Мост", onName: nothing, onBack: nothing, eyes: false, onEyes: nothing, onStart: nothing, ...props }));
  assert.match(part(bar({ onUndo: nothing, undoName: "Стена" }), "undo"), /data-hint="Отменить: Стена · Ctrl \+ Z"/);
  assert.doesNotMatch(part(bar({ onUndo: nothing }), "undo"), /aria-disabled/);
  assert.match(part(bar(), "undo"), /aria-disabled="true"/);
  assert.equal(part(bar(), "show"), undefined);
  assert.match(part(bar({ eyes: true }), "eyes"), /aria-pressed="true"/);
  assert.match(part(bar({ nameMax: 48 }), "name"), /maxlength="48"/i);
  assert.match(text(bar({ status: "live" })), /Название будет на ТВ.*Продолжить/);
});

const brush = { title: "Туман", tone: "fog", adding: true, addName: "Открыть", cutName: "Закрыть", onAdding: nothing, shape: "brush", shapes: ["brush", "rect"], onShape: nothing, radius: 1, maxRadius: 2, onRadius: nothing };
test("кисть: черновик без изменений не применить, ширина считается в клетках", () => {
  const draft = { count: "34 из 144", changed: false, instant: false, onInstant: nothing, onApply: nothing, onReset: nothing };
  const same = html(h(BrushPanel, { ...brush, draft }));
  assert.match(part(same, "apply"), /aria-disabled="true"/);
  assert.match(text(same), /Открыто 34 из 144/);
  const changed = html(h(BrushPanel, { ...brush, draft: { ...draft, changed: true, warning: "Игроки помнят" } }));
  assert.doesNotMatch(part(changed, "apply"), /aria-disabled/);
  assert.match(text(changed), /Игроки помнят/);
  const plain = html(h(BrushPanel, brush));
  assert.deepEqual([...plain.matchAll(/tb-pick[^>]*>(\d+)</g)].map(([, n]) => n), ["1", "3", "5"]);
  assert.match(plain, /aria-pressed="true"[^>]*>3</);
  assert.equal(part(plain, "apply"), undefined);
  assert.equal(part(html(h(BrushPanel, { ...brush, shape: "rect" })), "width"), undefined);
});

const walls = { tool: "select", onTool: nothing, snap: true, onSnap: nothing, count: 4, onStep: nothing, onKind: nothing, onDoor: nothing, onRemove: nothing };
test("стены: отрезок назван целиком, дверь открывается, ломаная ждёт двух вершин", () => {
  const door = html(h(WallPanel, { ...walls, selected: { name: "Дверь №4", place: "C3 → C5", kind: "door", closed: true } }));
  assert.match(text(door), /Дверь №4 · закрыта, C3 → C5.*Открыть дверь/);
  const wall = html(h(WallPanel, { ...walls, selected: { name: "Стена №1", place: "A1 → A2", kind: "wall" } }));
  assert.match(text(wall), /Стена №1, A1 → A2/);
  assert.equal(part(wall, "door"), undefined);
  assert.match(part(html(h(WallPanel, { ...walls, count: 0 })), "next"), /aria-disabled="true"/);
  const line = points => html(h(WallPanel, { ...walls, tool: "polyline", points, onFinish: nothing }));
  assert.match(text(line(5)), /Завершить · 5/);
  assert.match(part(line(1), "finish"), /aria-disabled="true"/);
  assert.doesNotMatch(part(line(2), "finish"), /aria-disabled/);
});

test("потайная: спрашивают о двери, у стены и окна вопроса нет", () => {
  const panel = more => html(h(WallPanel, { ...walls, secret: true, onSecret: nothing, ...more }));
  assert.match(part(panel({ tool: "door" }), "secret"), /aria-checked="true"/);
  assert.match(part(panel({ selected: { name: "x", place: "y", kind: "door", closed: true } }), "secret"), /role="switch"/);
  for (const more of [{ tool: "wall" }, { tool: "window" }, { selected: { name: "x", place: "y", kind: "wall" } }]) assert.equal(part(panel(more), "secret"), undefined);
});

const height = { tool: "brush", onTool: nothing, level: -5, onLevel: nothing, levels: [-5, 10], radius: 0, onRadius: nothing, edge: "a", edges: [{ id: "a", name: "Уступ", about: "не пройти", look: "ledge" }, { id: "b", name: "Лестница", about: "свободно", look: "stairs" }], onEdge: nothing, perimeter: false, onPerimeter: nothing, onTv: false, onTvChange: nothing };
test("высота: число со знаком, у уступа штрихи, контур ждёт трёх вершин", () => {
  const panel = html(h(HeightPanel, { ...height, children: "проверка маршрута" }));
  assert.match(text(panel), /−5 фт.*\+10 фт.*проверка маршрута/);
  assert.equal(count(panel, /tb-edge-ticks/g), 1);
  assert.equal(part(panel, "all-edges"), undefined);
  assert.equal(part(panel, "ways"), undefined);
  assert.match(part(html(h(HeightPanel, { ...height, tool: "polygon", points: 2, onFinish: nothing })), "finish"), /aria-disabled="true"/);
  assert.equal(part(html(h(HeightPanel, { ...height, tool: "fill" })), "width"), undefined);
});

const grid = { onFile: nothing, accept: "image/*", cell: 52.5, x: 0, y: -3, limits: { cell: [24, 260], shift: [-100, 100] }, onGrid: nothing, fitting: false, onFitting: nothing, size: "16 × 9 клеток" };
test("сетка: из UVTT не двигается, загрузку можно отменить", () => {
  const free = html(h(GridPanel, grid)), tied = html(h(GridPanel, { ...grid, imported: "Сетка из UVTT" }));
  assert.equal(count(free, / disabled=""/g), 0);
  assert.equal(count(tied, / disabled=""/g), 9);
  assert.match(text(tied), /Сетка из UVTT/);
  assert.equal(part(tied, "fit"), undefined);
  assert.match(text(free), /52,5/);
  assert.match(part(free, "file"), /tb-upload/);
  assert.match(free, /<input[^>]*accept="image\/\*"[^>]*type="file"|<input[^>]*type="file"[^>]*accept="image\/\*"/);
  assert.equal(part(free, "feet"), undefined);
  const scaled = html(h(GridPanel, { ...grid, feet: { value: 10, options: [5, 10, 15, 20], onChange: nothing } }));
  const quick = scaled.match(/data-part="feet-options"[^>]*>(.*?)<\/div>/)[1];
  assert.deepEqual(quick.match(/<button.*?<\/button>/g).map(one => [text(one), /aria-pressed="true"/.test(one)]), [["5", false], ["10", true], ["15", false], ["20", false]]);
  const busy = html(h(GridPanel, { ...grid, busy: { name: "map.png", percent: 140, onCancel: nothing } }));
  assert.match(busy, /aria-valuenow="100"/);
  assert.ok(part(busy, "cancel"));
  assert.equal(part(busy, "file"), undefined);
  const waits = html(h(GridPanel, { ...grid, maps: [{ id: "a", name: "Склеп" }], busy: { name: "map.png", state: "Готовим карту", onCancel: nothing } }));
  assert.match(text(waits), /map.pngГотовим карту/);
  assert.doesNotMatch(waits, /aria-valuenow/);
  assert.match(waits, /<button[^>]*data-id="a"[^>]*disabled=""/);
  const tried = blocked => html(h(GridPanel, { ...grid, draft: { blocked, onApply: nothing, onReset: nothing } }));
  assert.equal(part(free, "grid-apply"), undefined);
  assert.doesNotMatch(part(tried(), "grid-apply"), /aria-disabled/);
  assert.match(part(tried("Поле больше предела"), "grid-apply"), /aria-disabled="true"/);
  assert.match(html(h(FitFrame, { cell: 50, x: 10, y: 20, onMoveStart: nothing, onSizeStart: nothing })), /left:10px;top:20px;width:150px;height:150px/);
});

test("колонка: нижняя часть вне прокрутки, закрытие по желанию", () => {
  const side = html(h(SidePanel, { title: "Свет", footer: "низ", "data-testid": "x" }, "середина"));
  assert.match(side, /^<aside (?=[^>]*data-testid="x")[^>]*aria-label="Свет"/);
  assert.match(side, /tb-side-body">середина<\/div><footer[^>]*>низ</);
  assert.equal(part(side, "close"), undefined);
  assert.match(part(html(h(SidePanel, { title: "Свет", onClose: nothing })), "close"), /aria-label="Закрыть"/);
});

test("волны: по кнопке или на раунде", () => {
  const waves = [{ id: "a", number: 1, round: null, count: 2 }, { id: "b", number: 3, round: 3, count: 0 }];
  const tabs = value => html(h(WaveTabs, { now: 5, waves, value, onChange: nothing, onAdd: nothing, onRound: nothing, onRemove: nothing }));
  assert.match(tabs("a"), /aria-pressed="true"[^>]*>По кнопке</);
  assert.equal(part(tabs("a"), "round"), undefined);
  assert.match(tabs("b"), /aria-pressed="true"[^>]*>На раунде</);
  assert.match(part(tabs("b"), "round"), /aria-label="Раунд"/);
  assert.match(tabs("b"), /aria-live="polite">3</);
  assert.equal(part(tabs(null), "when"), undefined);
  // The second wave has gone, the third is still the third.
  assert.deepEqual([...tabs(null).matchAll(/aria-label="(Волна \d)/g)].map(([, name]) => name), ["Волна 1", "Волна 3"]);
  assert.match(tabs(null), /data-id="now"[^>]*aria-selected="true"|aria-selected="true"[^>]*data-id="now"/);
});

const palette = { query: "", onQuery: nothing, groups: [], brush: null, onBrush: nothing, onInfo: nothing, placed: [], onPlaced: nothing };
test("палитра: выбранный нажат, пустые группы не рисуются", () => {
  const none = html(h(MobPalette, { ...palette, query: "ы", groups: [{ name: "Мои", mobs: [] }] }));
  assert.equal(text(none), "Никого не нашлось");
  assert.doesNotMatch(none, /<section|<h3/);
  const some = html(h(MobPalette, { ...palette, brush: "b", more: 214, placed: [foe("a")], groups: [{ name: "Мои", mobs: [foe("a", { cr: "≈ 2", own: true }), foe("b", { cr: "3", own: false })] }] }));
  assert.equal(count(some, /data-part="take"/g), 2);
  assert.equal(count(some, /aria-pressed="true"/g), 1);
  assert.match(some, /data-id="b"><button(?=[^>]*aria-pressed="true")/);
  assert.match(text(some), /Ещё 214, уточните поиск/);
  assert.match(part(some, "placed"), /role="group"/);
});

test("панель фигуры: чего не дали, того нет", () => {
  const bar = props => html(h(FigureBar, { name: "Волк 2", hidden: false, onHidden: nothing, onInfo: nothing, onRemove: nothing, ...props }));
  assert.match(part(bar(), "hidden"), /data-hint="Скрыть от игроков · H"/);
  assert.match(part(bar({ hidden: true }), "hidden"), /data-hint="Показать игрокам · H"/);
  assert.match(part(bar(), "remove"), /· Del"/);
  assert.equal(part(bar(), "copy") ?? part(bar(), "wave"), undefined);
  assert.match(text(bar({ wave: { name: "2", onNext: nothing } })), /Волк 22/);
});

test("все слова приходят из подписей", () => {
  const marks = (words, path = "@") => typeof words === "string" ? path : typeof words === "function" ? () => path
    : Object.fromEntries(Object.entries(words).map(([key, value]) => [key, marks(value, path + key)]));
  const verdict = { ...hard, name: "Hard", about: "xp" }, scene = { id: "s", name: "Bridge", map, foes: Array.from({ length: 8 }, (_, i) => foe(String(i))), difficulty: verdict, waves: 2, music: "m", note: "n" };
  const act = { onOpen: nothing, onStart: nothing, onCopy: nothing, onDelete: nothing, onMove: nothing, onShow: nothing, onName: nothing };
  const word = { title: "Fog", addName: "a", cutName: "b", shapes: ["brush", "rect", "polygon"] };
  const markup = html(h(LabelsContext.Provider, { value: marks(russian) }, h(TableRoot, { labels: marks(tableRussian) }, h(Fragment, null,
    ["draft", "live", "done"].map(status => h(SceneCard, { key: status, scene: { ...scene, status, shown: status === "live" }, ...act, end: status === "live" ? "first" : "last" })), h(DifficultyMeter, {}),
    h(EditorBar, { name: "x", onName: nothing, onBack: nothing, eyes: true, onEyes: nothing, onShow: nothing, onStart: nothing }),
    h(BrushPanel, { ...brush, ...word, draft: { count: "1", changed: false, instant: true, onInstant: nothing, onApply: nothing, onReset: nothing } }),
    ["select", "wall", "polyline", "door", "window"].map(tool => h(WallPanel, { key: tool, ...walls, tool, points: 1, onFinish: nothing, selected: { name: "x", place: "y", kind: "door", closed: false } })), h(WallPanel, { ...walls, selected: { name: "x", place: "y", kind: "door", closed: true } }), h(WallPanel, { ...walls, count: 0 }),
    ["brush", "polygon", "rect", "fill", "erase", "sample", "edge"].map(tool => h(HeightPanel, { key: tool, ...height, tool, points: 1, onFinish: nothing, onAllEdges: nothing, edges: [], ways: { value: "a", options: [{ id: "a", name: "a" }], onChange: nothing } })),
    h(ErasePanel, { hint: "x", radius: 0, maxRadius: 1, onRadius: nothing }), h(WallPanel, { ...walls, tool: "door", secret: false, onSecret: nothing }),
    h(GridPanel, { ...grid, size: "x", onAuto: nothing, maps: [{ id: "a", name: "a", src: "data:," }], feet: { value: 5, onChange: nothing }, lines: { shown: true, opacity: .2, thickness: 1, onChange: nothing, color: { value: "#fff", options: [{ value: "#fff", name: "x" }] } }, draft: { onApply: nothing, onReset: nothing } }),
    h(GridPanel, { ...grid, size: "x", fitting: true, busy: { name: "x", percent: 5, onCancel: nothing } }), h(FitFrame, { cell: 1, x: 0, y: 0, onMoveStart: nothing, onSizeStart: nothing }),
    h(WaveTabs, { now: 1, waves: [{ id: "a", number: 1, round: 3, count: 1 }], value: "a", onChange: nothing, onAdd: nothing, onRound: nothing, onRemove: nothing }),
    h(MobPalette, { ...palette, more: 3, placed: [foe("a")] }), h(MobPalette, { ...palette, groups: [{ name: "g", mobs: [foe("a", { cr: "1", own: true })] }] }),
    [true, false].map(hidden => h(FigureBar, { key: String(hidden), name: "x", hidden, onHidden: nothing, onCopy: nothing, wave: { name: "1", onNext: nothing }, onTune: nothing, onInfo: nothing, onRemove: nothing }))))));
  assert.doesNotMatch(markup, /[А-Яа-яЁё]/);
  assert.match(markup, /@prepstartlive/);
  // Every caption is used: a forgotten one would be a lost control. Two questions are asked only after a press.
  const unused = Object.keys(tableRussian.prep).filter(key => !markup.includes("@prep" + key));
  assert.deepEqual(unused, ["removeSure", "removeWaveSure"]);
});
