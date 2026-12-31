// Арена для групповой выверки заклинаний. Расстановка та же, что была у проверок стола:
// Лия "a" в (2,4), Ивар "c" в (2,6), враг "b" рядом с Лией. Бонус атаки 7, Сл 15, модификатор 4.
import assert from "node:assert/strict";
import { wallAcross } from "../dist/geometry/areas.js";
import { actor } from "../dist/engine/world.js";
import { ref } from "../dist/engine/book.js";
import { arena } from "../dist/engine/arena.js";
import { cards } from "../dist/engine/forecast.js";
import { monster } from "../dist/engine/library.js";
import { alongside } from "../dist/engine/frame.js";
import { value, statSpeed } from "../dist/engine/value.js";
import { resolve } from "../dist/engine/battle.js";
import { exhaustionOf } from "../dist/engine/exhaustion.js";
import { conditions, stats } from "../dist/skills/kit/index.js";
import { Run } from "../dist/engine/runtime.js";
import { bathed } from "../dist/engine/sources.js";
import { book, blade, play } from "./engine-trial.js";

export { stats };
const plain = new Map(Object.entries(conditions).map(([k, c]) => [ref(c), k]));
export const ball = (x, y, size, kind = "sphere") => ({ kind, origin: { x, y }, size, width: size, angle: 0 });
export const box = (x, y, size) => ball(x, y, size, "cube");
export const line = (x, y, size, width, angle = 0) => ({ kind: "line", origin: { x, y }, size, width, angle });
/** Стена столбцом x, середина на строке 4, как её рисуют на карте. */
export const wall = (x, size, width = 5) => ({ kind: "line", size, width, ...wallAcross({ x: 2, y: 4, width: 1 }, { size, width }, { x: x + .5, y: 4.5 }, 0, { cols: 40, rows: 40 }) });
export const ring = (x, y, across) => ({ kind: "cylinder", origin: { x, y }, size: across / 2, width: 5, angle: 0, hollow: true });
export const bow = { id: "sword", held: true, kind: "weapon", name: "Лук", count: 1, weapon: { id: "sword", name: "Лук", mode: "ranged", tags: ["rangedWeapon"], props: ["ammunition"], range: 150, long: 600, ability: "dex", dice: [1, 8], damage: "piercing", proficient: true } };
export function mob(kind, id, x, y, side = "foe", more = {}) {
  const t = [...book.creatures.values()].find(t => t.card?.creature.id === kind);
  assert.ok(t, "Нет существа " + kind);
  return { ...monster(t, id, side, { x, y }), ...more, ...(more.hp && { maxHp: more.maxHp ?? more.hp }) };
}
const human = (id, x, y, side, more) => actor(id, { name: id, side, level: 9, hp: 60, ac: 12, position: { x, y },
  scores: { str: 12, dex: 16, con: 12, int: 10, wis: 18, cha: 10 }, casting: "wis", spellAttack: 7, spellDc: 15,
  items: [{ id: "sword", held: true, name: "Меч", kind: "weapon", count: 1, weapon: blade({ hit: 0 }) }],
  slots: { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4 }, ...more });
const show = q => q.title + " " + (q.options?.map(o => o.id + "=" + o.name).join("|") ?? q.purpose ?? "");
/** Числа достаются костям по порядку, остальное — выборам. Без ответа реакцию отклоняем, обязательный выбор берём первым. */
export function script(list = [], seen = []) {
  const left = [...list];
  const f = q => {
    seen.push(q);
    if (q.kind === "roll") {
      assert.ok(left.length >= q.count && left.slice(0, q.count).every(n => typeof n === "number"),
        `Кость ${q.count}к${q.sides} ${q.purpose} у ${q.who} «${q.title}», осталось ${JSON.stringify(left)}`);
      const faces = left.splice(0, q.count);
      return q.count === 1 ? faces[0] : faces;
    }
    const next = left[0];
    const material = q.options?.[0]?.id === "has" && !(typeof next === "string" && q.options.some(o => o.name.includes(next)));
    if (next !== undefined && typeof next !== "number" && !material) {
      left.shift();
      if (q.kind === "point") return next;
      const ids = [next].flat().map(v => typeof v === "string"
        ? (q.options.find(o => o.id === v || o.id.endsWith(":" + v)) ?? q.options.find(o => o.name.includes(v)))?.id ?? assert.fail(`Нет «${v}»: ${show(q)}`)
        : v === true ? q.options[0].id : undefined).filter(v => v !== undefined);
      return ids;
    }
    if (q.kind === "reaction") return [];
    if (q.options?.[0]?.id === "has") return ["has"];
    assert.notEqual(q.kind, "point", "Нужна точка " + show(q));
    return q.options.slice(0, q.min).map(o => o.id);
  };
  f.done = () => assert.deepEqual(left, [], "Лишние ответы");
  return f;
}
export function table(spells, { foe = {}, friend = {}, hero = {}, more = [], map } = {}) {
  const known = [...spells].map(s => s.includes(":") ? s : "spell:" + s);
  for (const k of known) assert.ok(book.action(k), "Нет записи " + k);
  const { kind = "goblin", at: [fx, fy] = [3, 4], ...foeMore } = foe;
  const { at: [cx, cy] = [2, 6], ...friendMore } = friend, { at: [ax, ay] = [2, 4], ...heroMore } = hero;
  const units = [human("a", ax, ay, "friend", { known, ...heroMore }), mob(kind, "b", fx, fy, "foe", { hp: 100, ...foeMore }),
    human("c", cx, cy, "friend", friendMore), ...more];
  const w = arena(book, units, { terrain: () => ["ground"], ...map });
  const run = (cmd, list) => {
    const s = script(list), done = play(w, cmd, s);
    s.done();
    return done;
  };
  const refused = cmd => {
    const got = resolve(w, cmd);
    return got.kind === "invalid" ? got : assert.fail("Должен быть отказ, а пришло " + got.kind);
  };
  const find = (id, name, who) => {
    const all = [...cards(w, who), ...cards(w, who, true)];
    const of = c => { const a = c.command.active && w.state.active.find(a => a.key === c.command.active);
      return a ? [a.ref, a.origin, c.art, c.name] : id.includes(":") || w.state.actors[who].npc ? [c.command.skill, c.art, c.name] : []; };
    const mine = all.filter(c => of(c).some(v => v === id || v === "spell:" + id) && (!name || c.part?.includes(name) || c.name === name));
    return mine.find(c => !c.reason) ?? mine[0] ?? assert.fail(`Нет карточки ${id} ${name ?? ""}: ` + JSON.stringify(all.filter(c => c.category !== "common" && c.category !== "attack").map(c => [c.art, c.name, c.part, c.reason])));
  };
  const spellCmd = (id, { part = 0, slot, chosen, ...aim } = {}, by = "a") => {
    const s = book.action(id.includes(":") ? id : "spell:" + id);
    const picks = chosen && Object.fromEntries(Object.entries(chosen).map(([k, v]) => ["choice:" + k, [v].flat()]));
    return { type: "use", actor: by, skill: ref(s), part, ...(s.level ? { slot: slot ?? s.level } : {}), ...(picks && { picks }), ...aim };
  };
  const names = id => w.state.active.filter(a => a.bearer === id && a.kind === "effect").map(a => book.action(a.ref).name);
  const t = {
    w, run, refused, find, names,
    cast: (id, aim, list, by) => run(spellCmd(id, aim, by), list),
    noCast: (id, aim, by) => refused(spellCmd(id, aim, by)),
    /** Действие по карточке действующего эффекта, призванного существа или места. */
    act: (id, name, aim = {}, list = [], who = "a") => run({ ...find(id, name, who).command, ...aim }, list),
    noAct: (id, name, aim = {}, who = "a") => refused({ ...find(id, name, who).command, ...aim }),
    offers(id, name, who = "a") { try { return !find(id, name, who).reason; } catch { return false; } },
    /** Ходы идут по порядку до названного участника. Кости на всём пути. */
    turn(id, list = []) {
      const s = script(list); let n = 0;
      do { play(w, { type: "next", actor: w.state.clock.current }, s); assert.ok(++n < 30); } while (w.state.clock.current !== id);
      s.done();
    },
    walk: (id, x, y, list) => run({ type: "move", actor: id, to: { x, y } }, list),
    /** Рука мастера: без цены и без ударов вслед. */
    put: (id, x, y, list) => run({ type: "manual", actor: id, change: { op: "position", at: { x, y } } }, list),
    manual: (id, change, list) => run({ type: "manual", actor: id, change }, list),
    hurt: (id, n, damageType, list) => run({ type: "manual", actor: id, change: { op: "damage", n, ...(damageType && { damageType }) } }, list),
    hit: (by, to, list, more = {}) => run({ type: "attack", actor: by, targets: [to], weapon: "sword", ...more }, list),
    unit: id => w.state.actors[id],
    hp: id => w.state.actors[id].hp,
    spot: id => [w.state.actors[id].position.x, w.state.actors[id].position.y],
    states: id => [...new Set([...Object.entries(conditions).filter(([, c]) => bathed(new Run(w), id, c)).map(([k]) => k), ...w.state.active.filter(a => a.bearer === id && a.kind === "effect")
      .flatMap(a => alongside(book.action(a.ref)).map(v => plain.get(ref(v))).filter(Boolean))])].sort(),
    tired: id => exhaustionOf(w.state, id),
    zones: () => w.state.active.filter(a => a.kind === "zone").map(a => book.action(a.ref).name),
    zone: name => w.state.active.find(a => a.kind === "zone" && (!name || book.action(a.ref).name === name)),
    beings: () => w.state.active.filter(a => a.kind === "being").map(a => a.bearer),
    focus: (id = "a") => !!w.state.actors[id].focus,
    ac: id => value(w, stats.ac, id).value,
    speed: (id, way = "walk") => value(w, statSpeed(way), id).value,
    left: (id = "a") => { const { action, bonus, reaction } = w.state.actors[id].turn; return { action, bonus, reaction }; },
    outlook: (cmd) => resolve(w, cmd),
  };
  return t;
}
