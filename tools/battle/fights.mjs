// Воспроизводимые десятираундовые бои. Узнать зерно сбоя можно без записи снимков на диск.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { arena, at, book, cards, copy, forecast, widthOf } from "./core.mjs";
import { adventurer, mob } from "./arrange.mjs";
import { invariant, play } from "./audit.mjs";
import { respond } from "./drive.mjs";
import { classes, roots, stats } from "./owners.mjs";
import { dicing, target } from "./dicing.mjs";

const casterLists = new Map([...classes.keys()].map(cls => [cls,
  roots.filter(r => r.mode === "spell" && r.use === "fight").flatMap(s => {
    const source = s.routes.find(t => t.cls === cls && t.entry === "list");
    return source ? [{ ref: s.ref, min: source.min, level: s.level }] : [];
  })]));
function party({ pick, shuffle }) {
  const heroes = Array.from({ length: pick([4, 5, 6]) }, (_, i) => {
    const cls = pick([...classes.keys()]), level = pick(Array.from({ length: 12 }, (_, i) => i + 1));
    const data = classes.get(cls), options = data.levels[level-1].spell;
    const available = casterLists.get(cls).filter(s => s.min <= level);
    const spellsKnown = [true, false].flatMap(cantrip =>
      shuffle(available.filter(s => (s.level === 0) === cantrip))
      .slice(0, cantrip ? options?.cantrips ?? 0 : Math.max(1, options?.known ?? level)).map(s => s.ref));
    const route = { cls, sub: pick(data.subclasses) };
    const unit = adventurer("h" + i, at(0, i), route, undefined,
      { level, spellsKnown, mode: pick(["melee", "ranged"]) });
    unit.side = "heroes";
    return unit;
  });
  let y = 0;
  const monsters = Array.from({ length: pick([2, 3, 4]) }, (_, i) => {
    const template = pick(stats);
    const m = mob("m" + i, at(1, y), { mob: template.id });
    y += widthOf(m.size);
    m.side = "mobs";
    return m;
  });
  const w = arena(book, copy(shuffle([...heroes, ...monsters])), { terrain: () => ["ground"] });
  invariant(w.state);
  return w;
}
function once(seed) {
  const dice = dicing(seed), { pick, random, shuffle } = dice;
  const w = party(dice), journal = [], rejected = [];
  let n = 0, asks = 0, denied = 0, acts = 0;
  function act(command, required = false) {
    const spots = [];
    const decide = q => respond(q, { random, world:w, spots });
    let result = play(w, command, decide, { replay:false, trace:false });
    // Клетка вне пути или досягаемости — неверный ответ на вопрос, а не негодное
    // предложение: за столом укажут другую. Не подошла ни одна — это уже сбой.
    for (let i = 0; required && i < 24 && result.kind === "invalid" && result.path.at(-1)?.kind === "point"; ++i) {
      const { answers, path } = result, last = path.at(-1);
      const reach = Math.min(4, Math.floor((last.range ?? 20) / 5)), step = () => Math.round((random() * 2 - 1) * reach);
      const point = i ? { ...last.from, x:last.from.x + step(), y:last.from.y + step() } : last.from;
      result = play(w, command, q => q.key === last.key ? point : answers[q.key] ?? decide(q), { replay:false, trace:false });
    }
    // Окончание хода нельзя заменить другим действием. Если полученное
    // предложение оказалось невыполнимым, оставляем все ответы до него,
    // включая кости, и отказываемся именно от этой реакции. Такой тупик
    // записывается отдельно и делает прогон красным даже при успешном отказе.
    while (required && result.kind === "invalid" && rejected.length < 96) {
      const { answers, path } = result;
      const i = path.findLastIndex(q => q.kind === "reaction" && q.min === 0 && answers[q.key]?.length);
      if (i < 0) break;
      const offer = path[i];
      rejected.push({ turn:w.state.clock.turn, who:offer.who, source:offer.source, name:offer.title, reason:result.reason });
      const keep = new Map(path.slice(0,i).map(q => [q.key, answers[q.key]]));
      spots.length=0;
      for(const q of path.slice(0,i)) if(q.kind==="point")spots.push(answers[q.key]);
      result = play(w, command, q => q.key === offer.key ? [] : keep.get(q.key) ?? decide(q), { replay:false, trace:false });
      ++denied;
    }
    if (result.kind === "invalid") {
      if (required) {
        const last = result.path.slice(-6).map(q => ({
          ask:q.kind, who:q.who, title:q.title, source:q.source, ...(q.kind === "point" && { from:q.from, range:q.range }),
          answer:result.answers[q.key],
        }));
        assert.fail(command.type + " " + command.actor + " — " + result.reason + " " + JSON.stringify({turn:w.state.clock.turn,last}));
      }
      ++denied;
      return false;
    }
    asks += result.path.length;
    journal.push([command, result.answers, result.notices, result.changes]);
    w.state = result.after;
    return true;
  }
  act({ type: "start", actor: w.state.clock.current }, true);
  while (w.state.clock.round <= 10) {
    const { actors, clock } = w.state;
    const id = clock.current, unit = actors[id];
    assert.ok(++n < 1000, "Очередь не дошла до конца десятого раунда");
    if (Object.values(actors).every(a => a.dead || a.object)) break;
    if (unit.hp && !unit.dead) {
      if (random() < 0.25) {
        const { x, y } = unit.position;
        act({ type: "move", actor: id, to: at(x + pick([-1, 1]), y + pick([-1, 0, 1])) });
      }
      // Перебираем карточки без повторов до первого принятого действия.
      if (w.state.actors[id]?.hp) {
        for (const card of shuffle(cards(w, id).filter(c => !c.reason))) {
          const cmd = target(w, card, dice);
          if (cmd && forecast(w, cmd).legal && act(cmd)) { ++acts; break; }
        }
      }
    }
    if (Object.values(w.state.actors).every(a => a.dead || a.object)) break;
    act({ type: "next", actor: w.state.clock.current }, true);
    assert.ok(w.state.clock.turn > clock.turn, "Пропущена смена хода");
  }
  assert.ok(acts, "Никто не смог походить");
  return { seed, journal, rejected, rounds: w.state.clock.round - 1, turns: n, asks, acts, denied };
}
export function fight(seed) {
  const { journal, ...summary } = once(seed);
  const retry = once(seed);
  assert.deepEqual(retry.journal, journal, "Изменился бой с зерном " + seed);
  assert.deepEqual(retry.rejected,summary.rejected,"Изменились отказы реакции");
  return summary;
}
export function fights({ seed = 1, count = 2000, seconds = Infinity, log = () => {} } = {}) {
  const start = performance.now();
  const total = { seed, complete: 0, ended: 0, errors: 0, rejected: 0, turns: 0, acts: 0, asks: 0, denied: 0 };
  for (let i = 0; i < count && (i === 0 || performance.now() - start < seconds * 1000); ++i) {
    try {
      const row = fight(seed + i);
      for (const k of ["turns", "acts", "asks", "denied"]) total[k] += row[k];
      if (row.rejected.length) {
        total.rejected += row.rejected.length;
        log({ seed:row.seed, rejected:row.rejected });
      }
      if (row.rounds === 10) ++total.complete; else ++total.ended;
    } catch (error) {
      ++total.errors;
      log({ seed: seed + i, error: error.stack?.split("\n").slice(0, 5) ?? String(error) });
    }
    if (i % 10 === 9 && count >= 100) log({ done:i + 1, ...total, seconds: Math.round((performance.now() - start) / 1000) });
  }
  return { ...total, seconds: Math.round((performance.now() - start) / 100) / 10 };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({ options: {
    seed: { type: "string" }, count: { type: "string" }, seconds: { type: "string" }, large: { type: "boolean" },
  } });
  const seed = Number(v.seed ?? 1), count = Number(v.count ?? 2000);
  const seconds = Number(v.seconds ?? (v.large || v.count ? Infinity : 60));
  assert.ok(Number.isSafeInteger(seed) && Number.isSafeInteger(count) && count > 0 && seconds > 0);
  const total = fights({ seed, count, seconds, log: row => console.error(JSON.stringify(row)) });
  console.log(JSON.stringify(total));
  if (total.errors || total.rejected || !total.complete) process.exitCode = 1;
}
