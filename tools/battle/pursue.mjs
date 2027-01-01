// Постановка от цели. Требования части разбираются на условия, каждое достигается
// своим способом: применить умение, которое даёт нужный эффект, поставить на место,
// ранить, взять подходящее оружие. Затем разыгрывается повод. Порядок и выбор из
// равных случайны от зерна, поэтому найденная постановка повторяется точно.
import { at, book, cards, copy, gearOf, kit, list, load, ref, rollDice, Run, sources } from "./core.mjs";
import { adventurer, clsFor, entryOf, materials, mob, prepare, spellList } from "./arrange.mjs";
import { commandFor, direct, hookOf, ordinary, passive, provoke } from "./drive.mjs";
import { constraints, nodes, rows } from "./paths.mjs";
import { inspect } from "./proof.mjs";
import { spells } from "./owners.mjs";
import { dicing, target } from "./dicing.mjs";

const { center, inside } = await load("engine/sources");
const { spellMatches } = await load("engine/conditions");
const { seed: seedFrame } = await load("engine/frame");
const { weaponBlow } = await load("engine/use");
const states = new Set(Object.values(kit.conditions).map(ref));

/** Сработала ли часть именно по нужному поводу и нужной ветке. */
export function witness(job) {
  const node = nodes.get(job.plan), row = rows.get(job.plan), hook = hookOf(job);
  const alts = row.inputs[job.input]?.alternatives;
  const branch = alts?.length > 1 ? constraints.get(alts[job.alternative]) : undefined;
  const steps = [...node.do ?? [], ...node.orElse ?? [], ...node.anyway ?? []];
  const reached = trace => !branch || branch.every(({ c, neg }) =>
    trace.some(t => t.record === c && t.kind === (neg ? "failed" : "passed")));
  const always = row.how === "always" || row.kind === "guard";
  return {
    always, reached,
    part: result => !always && result.trace.some(t => (t.kind === "part" || t.kind === "spellPart") && t.record === node) &&
      (list(node.on).length <= 1 || result.trace.some(t => t.kind === "event" && t.record === hook)) && reached(result.trace) &&
      (!steps.length || result.trace.some(t => t.kind === "step" && steps.includes(t.record))),
    mods: (w, result) => {
      if (!always) return false;
      const mine = node.mods ?? [node];
      if (result?.trace.some(t => t.kind === "mod" && mine.includes(t.record)) && reached(result.trace)) return true;
      const trace = [];
      return passive(w, node, trace).length > 0 && reached(trace);
    },
  };
}


/** Что часть вешает, ставит, призывает и даёт, на любой глубине. */
const yieldsOf = new Map();
function yields(p) {
  const known = yieldsOf.get(p);
  if (known) return known;
  const out = new Set(), seen = new Set();
  yieldsOf.set(p, out);
  (function visit(v) {
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    if (["apply", "place", "summon", "form", "gain", "item"].includes(v.do)) for (const x of list(v.what))
      for (const t of x?.kind === "choice" ? x.from : [x]) if (t?.kind) out.add(ref(t));
    for (const [k, x] of Object.entries(v)) if (!["what", "from", "ends", "needs", "if", "on"].includes(k) || k === "from" && v.do === "pick" || k === "what" && v.do === "again") visit(x);
  })({ do: p.do, orElse: p.orElse, anyway: p.anyway });
  return out;
}
const flatten = (conds, pick) => (conds ?? []).flatMap(c => c.if === "all" ? flatten(c.of, pick) :
  c.if === "any" ? flatten([pick(c.of)], pick) : c.if === "not" && c.of.if === "any" ? flatten(c.of.of.map(of => ({ if: "not", of })), pick) : [c]);
const same = (a, b) => a === b || !!a && !!b && a.kind === b.kind && a.id === b.id;
const amountOf = (w, id, n) => typeof n === "number" ? n : 10;

export function pursue(job, seed, { proof = true, log, steps = 5 } = {}) {
  const dice = dicing(seed * 7919 + 17), { random, pick, shuffle } = dice;
  const w = prepare(job, seed % 3), node = nodes.get(job.plan), row = rows.get(job.plan), seen = witness(job);
  const u = w.state.actors, proofs = [], questions = [], facts = new Set();
  const chain = [...job.via ?? [], job.plan];
  const refs = new Set(chain.flatMap(k => [rows.get(k).owner.ref, rows.get(k).container]).filter(Boolean));
  for (const id of ["a", "b", "c"]) if (u[id] && !u[id].object && !u[id].dead && random() < 0.7) u[id].hp = u[id].maxHp;
  let found = false, last;

  function act(command, wanted = []) {
    if (!command || found || !w.state.actors[command.actor]) return;
    // Правки обстановки приводим к виду сохранённого снимка.
    w.state = copy(w.state);
    const natural = wanted.find(c => c.if === "natural"), crit = wanted.some(c => c.if === "crit");
    const lose = wanted.some(c => c.if === "failure" || c.if === "not" && c.of.if === "success"), win = wanted.some(c => c.if === "success");
    const result = direct(w, command, Math.floor(random() * 3), job, { replay: false, badInput: false, random,
      faces: q => {
        // Второе место того же заклинания ставят внутри первого.
        if (q.kind === "point" && last?.reason === "Точка вне этого места" && command.point) return command.point;
        if (q.kind !== "roll" || q.sides !== 20) return;
        // Проверка «выпала ли единица» перед таблицей, а не проверка характеристики.
        if (q.purpose === "other") return random() < 0.7 ? rollDice(q).map(() => 1) : undefined;
        const n = natural ? natural.from + Math.floor(random() * (natural.to - natural.from + 1)) : crit ? 20 :
          lose && random() < 0.8 ? 2 : win && random() < 0.8 ? 19 : undefined;
        return n && rollDice(q).map(() => n);
      } });
    log?.(result);
    last = result;
    if (result.kind !== "done") return;
    if (proof) proofs.push(inspect(w, result, entryOf(job)));
    questions.push(...result.path);
    if (seen.part(result) || seen.mods(w, result)) {
      found = true;
      for (const { kind, record } of result.trace) if (kind === "part") facts.add("part:" + (record.how?.id ?? "long"));
    }
    return result;
  }
  const manual = (id, change) => act({ type: "manual", actor: id, change });
  /** Довести очередь до нужного участника. fresh — новый ход, если действие потрачено. */
  function turn(id, fresh) {
    for (let i = 0; i <= w.state.clock.order.length && !found && u2(id); ++i) {
      if (!fresh && w.state.clock.current === id) return true;
      fresh = false;
      if (!act({ type: "next", actor: w.state.clock.current })) return false;
    }
    return !!u2(id) && w.state.clock.current === id;
  }
  const u2 = id => w.state.actors[id];
  const near = (id, to, cells = 1) => {
    const x = u2(id), t = u2(to);
    if (!x || !t || id === to) return;
    const free = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]).map(([dx, dy]) => ({ x: t.position.x + dx * cells || 0, y: t.position.y + dy * cells || 0 }))
      .find(p => !Object.values(w.state.actors).some(a => a.id !== id && a.position.x === p.x && a.position.y === p.y));
    if (free) x.position = free;
  };

  // ── Кто есть кто ──
  const liveOf = key => key && w.state.active.filter(a => a.ref === key).at(-1);
  function cast(key, terms = []) {
    const p = nodes.get(key), hook = key === job.plan ? hookOf(job) : list(p.on)[0], live = liveOf(rows.get(key).container);
    const me = live?.source ?? "a", bearer = live?.bearer && u2(live.bearer) ? live.bearer : me;
    const summoned = Object.values(w.state.actors).find(x => x.summonedBy === me)?.id;
    const foes = ["b"], self = r => ["me", "source", "master"].includes(r.id) ? me : ["bearer", "holder", "container"].includes(r.id) ? bearer :
      r.id === "summoned" ? summoned ?? me : undefined;
    const sideOf = (s, not) => {
      if (!s) return;
      const fixed = self(s);
      if (fixed) return fixed;
      const all = ["a", "b", "c"].filter(id => u2(id) && !u2(id).detached);
      const base = bearer, good = all.filter(id => id !== not);
      if (s.id === "ally" || s.id === "friends") return pick(good.filter(id => id !== base && u2(id).side === u2(base)?.side)) ?? "c";
      if (s.id === "foe") return pick(good.filter(id => u2(id).side !== u2(base)?.side)) ?? foes[0];
      if (s.id === "other") return pick(good.filter(id => id !== base)) ?? "b";
      return pick(good.length ? good : all);
    };
    const role1 = terms.find(c => c.if === "same" && [c.a.id, c.b.id].includes("actor")), other1 = terms.find(c => c.if === "not" && c.of.if === "same" && [c.of.a.id, c.of.b.id].includes("actor"));
    const wanted1 = role1 && self([role1.a, role1.b].find(x => x.id !== "actor"));
    const by = hook && (wanted1 ?? sideOf(hook.by, other1 && me)), to = hook && (sideOf(hook.to, by) ?? by);
    const who = r => self(r) ?? (r.id === "actor" ? by ?? me : r.id === "victim" ? to ?? "b" : r.id === "target" ? hook ? to ?? "b" : me === "b" ? "a" : "b" : "b");
    return { p, hook, live, me, bearer, by, to, who };
  }

  // ── Достичь условия ──
  const learn = (id, s) => {
    const x = u2(id);
    if (!x?.build || x.build.learned.includes(ref(s))) return;
    x.build.learned.unshift(ref(s));
    for (let l = 1; l <= Math.max(1, s.level); ++l) x.slots[l] ||= 1;
    materials(s, x, x);
  };
  function provider(want, at, limit = 3) {
    const r = new Run(w), out = [];
    for (const x of r.actors()) for (const s of sources(r, x)) for (const p of s.parts)
      if (p !== node && p.how !== kit.always && p.how !== kit.auto && yields(p).has(want)) out.push({ p, id: x.id });
    if (!out.length) {
      // Нужный эффект даёт заклинание, которого у владельца ещё нет.
      const s = pick(spellList.filter(s => s.parts.some(p => !p.on && yields(p).has(want))));
      if (s && u2("a")?.build) { learn("a", s); return { p: s.parts.find(p => !p.on && yields(p).has(want)), id: "a" }; }
    }
    return pick(out);
  }
  function give(want, who) {
    if (w.state.active.some(a => a.ref === want && (!who || a.bearer === who))) return;
    const by = provider(want);
    if (by && (!states.has(want) || random() < 0.4)) {
      if (by.p.on) { stage({ p: by.p, hook: list(by.p.on)[0], terms: flatten([...list(by.p.on)[0].if ?? [], ...by.p.needs ?? []], pick) }, by.id); }
      else { play(by.p, by.id, who); }
    }
    if (who && !w.state.active.some(a => a.ref === want && a.bearer === who) && (states.has(want) || random() < 0.5))
      manual(who === "a" ? "b" : "a", { op: "apply", ref: want, targets: [who] });
  }
  /** Вещь, которую в игре даёт мастер: её нет ни у одного умения. */
  const present = (id, what) => u2(id)?.items.push({ ref: ref(what), id: id + "/gift/" + what.id, kind: "item", name: what.name, count: 1 });
  function achieve(c, ctx, not = false) {
    if (found) return;
    if (c.if === "not") return achieve(c.of, ctx, !not);
    const id = c.who?.kind === "role" ? ctx.who(c.who) : ctx.me, x = u2(id), other = c.of?.kind === "role" ? ctx.who(c.of) : undefined;
    if (not) {
      if (!x) return;
      if (c.if === "active") { const a = w.state.active.find(a => a.ref === ref(c.what) && a.bearer === id); if (a) manual(a.source, { op: "remove", key: a.key }); }
      if (c.if === "inside") x.position = at(12, 5);
      if (c.if === "within") x.position = at(u2(other)?.position.x + 8, 3);
      if (c.if === "sizeVs") x.size = "huge";
      if (c.if === "sees" && !w.state.active.some(a => a.ref === ref(kit.conditions.blinded) && a.bearer === id)) manual(id === "a" ? "b" : "a", { op: "apply", ref: ref(kit.conditions.blinded), targets: [id] });
      if (c.if === "willing") (x.flags ??= []).push("unwilling");
      if (c.if === "dead") Object.assign(x, { dead: false, hp: Math.max(1, x.hp) });
      if (c.if === "hp" && c.at === "zero") x.hp = Math.max(1, x.hp);
      return;
    }
    switch (c.if) {
      case "active": return give(ref(c.what), id);
      case "exists": case "placed": case "running": case "maintains": {
        const what = c.what ?? c.zone;
        if (what === "this") return;
        if (what.kind === "item") { if (!Object.values(w.state.actors).some(a => a.items.some(i => i.ref === ref(what)))) { present("a", what); u2("a").items.at(-1).maker = "a"; } return; }
        if (what.kind === "spell") { learn("a", what); return play(what.parts[0], "a"); }
        if (what.kind === "skill") return play(what.parts.find(p => !p.on && p.how !== kit.always && p.how !== kit.auto), "a");
        return give(ref(what));
      }
      case "under": return play(c.what.parts?.[0], "a", id);
      case "pool": return manual(id, { op: "resource", ref: ref(c.of), left: c.is === "empty" ? 0 : 1 });
      case "hp": if (x) x.hp = c.at === "full" ? x.maxHp : ["zero", "dying"].includes(c.at) ? 0 : c.at === "positive" ? Math.max(1, x.hp) : Math.min(3, x.maxHp); return;
      case "hpUpTo": if (x) x.hp = Math.min(x.hp, amountOf(w, id, c.n)); return;
      case "within": case "beside": case "touches": case "atDistance": case "inReach": {
        const near5 = c.if === "beside" ? ctx.who(c.to) : c.if === "touches" ? ctx.who(c.what) : other;
        const mover = c.if === "beside" ? Object.keys(w.state.actors).find(t => ![near5, ctx.by, ctx.to].includes(t)) ?? "c" : id;
        if (c.if === "beside" && c.who?.id === "ally" && u2(mover)) u2(mover).side = u2(ctx.me)?.side;
        if (c.if === "beside") for (const t of c.which ?? []) achieve(t, { ...ctx, who: r => r.id === "target" ? mover : ctx.who(r) });
        return near(mover, near5);
      }
      case "beyond": if (x && u2(other)) x.position = at(u2(other).position.x + Math.ceil((amountOf(w, id, c.feet) + 5) / 5), 0); return;
      case "inside": case "nearZone": {
        const z = c.zone === "this" ? ctx.live : (give(ref(c.zone)), liveOf(ref(c.zone)));
        const spot = z && center(new Run(w), z);
        if (spot && x && !inside(new Run(w), z, id)) x.position = { ...spot, x: spot.x + (Object.values(w.state.actors).some(a => a.id !== id && a.position.x === spot.x && a.position.y === spot.y) ? 1 : 0) };
        return;
      }
      case "isObject": if (x && !x.build && !x.species) x.object = true; return;
      case "airborne": if (x) x.position = { ...x.position, z: 10 }; return;
      case "mounted": case "riding": {
        if (!u2("c") || x?.position.z) return;
        u2("c").size = "large"; u2("c").side = x.side; near("c", id);
        const m = book.entries.find(e => e.act === kit.acts.mount || e.id === "mount");
        return m && play(m.parts[0], id, "c");
      }
      case "concentrating": {
        const s = pick(spellList.filter(s => s.concentration && s.use === "fight" && !s.material && s.parts[0]?.how === kit.action && (!c.is || matches(s, c.is, id))));
        if (!s || !x?.build) { if (x && !x.build && !x.species) mage(id, s); else return; }
        learn(id, s);
        return play(s.parts[0], id);
      }
      case "wears": case "carries": case "holds": case "attuned": {
        const what = list(c.what);
        for (const t of what) if (["item", "tool", "weapon"].includes(t?.kind)) {
          const own = Object.values(w.state.actors).flatMap(a => a.items.map(i => ({ a, i }))).find(({ i }) => i.ref === ref(t));
          if (own && own.a.id !== id) { own.a.items = own.a.items.filter(i => i !== own.i); x?.items.push(own.i); }
          if (own) { if (c.if === "wears") own.i.worn = true; if (c.if === "holds") own.i.held = true; }
          else { give(ref(t)); if (!found && !Object.values(w.state.actors).some(a => a.items.some(i => i.ref === ref(t))) && t.kind !== "weapon") present(id, t); }
          const mine = u2(id)?.items.find(i => i.ref === ref(t));
          if (mine && c.if !== "carries") { if (c.if === "wears") mine.worn = true; else if (c.if === "holds") mine.held = true; else mine.attuned = true; }
          if (mine && random() < 0.7) return;
        }
        return;
      }
      case "relies": (x.flags ??= []).push("uses:" + c.is); for (const t of Object.values(w.state.actors)) (t.flags ??= []).push("uses:" + c.is); return;
      case "side": if (x && c.is.id === "ally") x.side = u2(ctx.me).side; return;
      case "isOne": {
        const kin = pick(c.of);
        if (!x || id === "a" || kin?.kind !== "creature" || x.species === ref(kin)) return;
        if (book.creatures.get(ref(kin))?.card) w.state.actors[id] = Object.assign(mob(id, x.position, { mob: kin.id }), { side: x.side }),
          w.state.active = w.state.active.filter(v => v.bearer !== id && v.source !== id);
        else Object.assign(x, { species: ref(kin), object: false });
        return;
      }
      case "type": if (x && !x.species && !("kind" in c.of)) x.type = c.of[0].id; return;
      case "sizeVs": case "size": if (x && !x.species && c.if === "size") x.size = (c.max ?? c.min).id; return;
      case "numberFrom": if (c.n?.what === "damageThisTurn") manual(id, { op: "damage", n: c.min, damageType: "piercing" }); return;
      case "tookDamage": return manual(id, { op: "damage", n: 3, damageType: c.types?.[0]?.id ?? "piercing" });
      case "did": {
        const e = book.entries.find(e => e === c.what || e.act === c.what);
        return e?.parts && play(e.parts[0], id);
      }
      case "stacks": { for (let i = 0; i < 3; ++i) act(ordinary(w, ctx.me, ctx.me === "a" ? "b" : "a")); return; }
      case "knows": return;
      case "grapples": { const holder = ctx.who(c.with); if (u2(holder) && holder !== id) manual(id, { op: "apply", ref: ref(kit.conditions.grappled), targets: [holder] }); return; }
      case "arm": { const t = pick(c.has); if (t?.kind === "weapon" && !Object.values(w.state.actors).some(a => a.items.some(i => i.weapon?.tags.includes(t.id)))) give(ref(t)); return; }
      case "linked": { const o = ctx.who(c.with); if (o !== id) return; return; }
      case "summonedBy": return callUp();
      case "castBefore": { const s = pick(spellList.filter(s => s.use === "fight" && !s.material && s.parts[0]?.how === kit.action && spells.get(s.id)?.classes.some(k => x?.build?.classes[k]) && matches(s, c.is, id)))
        ?? pick(spellList.filter(s => s.use === "fight" && !s.material && s.parts[0]?.how === kit.action && matches(s, c.is, id))); if (s) { learn(id, s); play(s.parts[0], id); } return; }
      case "spentThisTurn": { const p = sources(new Run(w), x).flatMap(s => s.parts).find(p => p !== node && !p.on && (!c.how || p.how === c.how) && JSON.stringify(p.cost ?? []).includes('"id":"' + c.pool.id + '"')); return p && play(p, id); }
      case "duringRest": return;
      case "worn": case "wornBy": case "heldInHandBy": case "attunedBy": { const i = Object.values(w.state.actors).flatMap(a => a.items).find(i => i.id === ctx.live?.item || i.id === ctx.live?.bearer); if (i) { if (c.if === "heldInHandBy") i.held = true; else if (c.if !== "attunedBy") i.worn = true; i.attuned = true; } return; }
      case "score": if (x) x.scores[c.ability.id] = c.min !== undefined ? Math.max(c.min, x.scores[c.ability.id] ?? 10) : c.max !== undefined ? Math.min(c.max, x.scores[c.ability.id] ?? 10) : x.scores[c.ability.id]; return;
      case "dead": case "diedWithin": if (x) Object.assign(x, { hp: 0, dead: true, diedAt: 0 }); return;
      case "changedForm": { const p = sources(new Run(w), x).flatMap(s => s.parts).find(p => p.do?.some(d => d.do === "form")); return p && play(p, id); }
      case "speedZero": if (x) x.speed = { walk: 0 }; return;
      case "crUpTo": if (x && c.n < (x.cr ?? x.level)) { x.cr = c.n; } return;
      case "usingFocus": if (x) for (const i of x.items) i.held = i.ref === ref(c.what) || !!i.weapon && i.held && !i.handed; return;
      case "hidden": if (x) x.hiddenFrom = Object.keys(w.state.actors).filter(t => t !== id); return;
      case "surprised": case "wasSurprised": if (x) x.turn.surprised = true; return;
      case "terrain": w.map = { ...w.map, terrain: () => list(c.is) }; return;
      case "madeOfForce": case "magical": case "bodiless": (x.flags ??= []).push(c.if); return;
      case "light": return;
      case "samePlane": case "plane": return;
    }
  }
  /** Призвать того, о ком говорит часть: спутника, копию, питомца. */
  function callUp() {
    if (Object.values(w.state.actors).some(x => x.summonedBy)) return;
    const near = [...chain.flatMap(k => entryParts(rows.get(k).owner.ref)), ...sources(new Run(w), u2("a")).flatMap(s => s.parts)];
    const p = near.find(p => p !== node && !p.on && JSON.stringify(p.do ?? []).includes('"do":"summon"')) ?? near.find(p => p !== node && JSON.stringify(p.do ?? []).includes('"do":"summon"'));
    if (p) play(p, "a");
  }
  const entryParts = key => book.action(key)?.parts ?? [];
  function matches(s, filter, id) {
    try { return spellMatches({ ...seedFrame(new Run(w), id) }, s, filter, s.level); } catch { return false; }
  }
  function mage(id, s) {
    const cls = s && clsFor(s), old = u2(id);
    if (!cls) return;
    w.state.actors[id] = { ...adventurer(id, old.position, { cls }, s, { level: 12 }), side: old.side, hp: old.hp, maxHp: old.maxHp };
    materials(s, u2(id), u2(id));
  }

  // ── Применить часть или разыграть повод ──
  function cardFor(p, id, who, way) {
    const base = commandFor(w, p, id);
    if (!base) return;
    // Способ наложения (метамагия) приходит отдельной карточкой того же заклинания.
    const mine = cards(w, base.by ?? base.actor, base.outside).filter(({ command: k, reason }) => !reason && k.skill === base.skill &&
      (k.part ?? 0) === (base.part ?? 0) && k.active === base.active && (k.way ?? 0) === (base.way ?? 0));
    for (const c of shuffle(mine)) {
      {
        const command = target(w, c, dice);
        if (!command) continue;
        if (who && c.aim.targets?.includes(who) && command.targets) command.targets = [who, ...command.targets.filter(t => t !== who)].slice(0, Math.max(1, command.targets.length));
        if (who && command.point && u2(who)) command.point = u2(who).position;
        return command;
      }
    }
    return base;
  }
  function play(p, id = "a", who, wanted) {
    if (!p || !u2(id)) return;
    if (p.on) {
      const h = list(p.on)[0];
      if (h.at === "used" && [kit.action, kit.bonus].includes(p.how) || p.cost?.some(c => c.c === "attack")) {
        if (!turn(id, !u2(id).turn.action)) return;
        if (!p.cost?.some(c => c.c === "attack")) act(ordinary(w, id, id === "b" ? "a" : "b"));
      } else return;
    }
    // Заодно кладём в руки инструмент и снаряжение, без которых часть не применить.
    for (const c of flatten(p.needs, pick)) if (["holds", "carries", "wears"].includes(c.if)) achieve(c, { me: id, bearer: id, by: id, to: who ?? "b", who: () => id });
    fit(p, id, who);
    const spent = p.how === kit.action && !u2(id).turn.action || p.how === kit.bonus && !u2(id).turn.bonus;
    const being = w.state.active.find(a => a.kind === "being" && a.bearer === id);
    const command = cardFor(p, id, who);
    if (!command) return;
    if (!["next"].includes(command.type) && !command.outside && !turn(command.by ?? command.actor, spent)) return;
    if (found) return;
    if (being?.idle && !u2(id)?.turn.ordered && !p.do?.some(d => d.do === "order")) {
      const o = book.of("being", being.ref)?.parts?.find(p => p.do?.some(d => d.do === "order"));
      if (o) play(o, id);
    }
    const chosen = cardFor(p, id, who) ?? command;
    act(chosen, wanted);
    // Крупному существу или стене мало первой клетки: пробуем другие места вокруг.
    for (let i = 0; i < 6 && !found && chosen.point && last?.kind === "invalid" && /Место|Места|Нет пути|Точка вне/.test(last.reason); ++i) {
      const from = u2(id)?.position;
      if (!from) return;
      const point = { x: from.x + Math.floor(random() * 11) - 5, y: from.y + Math.floor(random() * 11) - 5 };
      act({ ...chosen, point, ...(chosen.direction && { direction: { x: point.x + 1, y: point.y } }) }, wanted);
    }
  }
  /** Адресат по прицелу: мёртвое тело, умирающий, замок, существо нужного рода. */
  function fit(p, id, who, depth = 0) {
    // Серия атак годится, когда годится каждый её удар.
    for (const d of p.do ?? []) if (d.do === "again") {
      const inner = pick(list(d.what)), known = inner?.kind === "skill" && book.action(ref(inner)) || inner;
      const q = known?.parts?.find(q => !q.on);
      if (q && depth < 2) { fit(q, id, who, depth + 1); for (const c of flatten(q.needs, pick)) achieve(c, { me: id, bearer: id, by: id, to: who ?? "b", who: r => ["target", "victim"].includes(r.id) ? who ?? "b" : id }); }
    }
    if (p.helpers !== undefined) for (const t of ["a", "c"]) if (t !== id) near(t, id);
    const aim = p.at?.a === "either" ? pick(p.at.of) : p.at;
    if (!aim) return;
    // Камешек, семя, сгусток: такую вещь кладут под руку заранее.
    if (aim.a === "object" && aim.what?.kind === "item" && !u2(id).items.some(i => i.ref === ref(aim.what))) { present(id, aim.what); const i = u2(id).items.at(-1); i.count = 5; i.held = true; }
    if (aim.a === "object" && aim.what === "armor" && !u2(id).items.some(i => i.armor && i.armor.cat !== "shield"))
      u2(id).items.push(...copy(gearOf([{ uid: id + "/gift/mail", baseId: "chain-mail", qty: 1, equipped: true }], id, u2(id).scores, [])));
    if (aim.a === "object" && aim.what === "weapon" && aim.if?.some(c => c.if === "magical")) for (const i of u2(id).items) if (i.weapon && i.held) i.magic = true;
    const t = who && who !== id ? who : ["b", "c"].find(t => u2(t)) ?? "b", x = u2(t);
    if (!x) return;
    const ctx = { me: id, bearer: id, by: id, to: t, who: r => ["target", "victim"].includes(r.id) ? t : id };
    if (aim.a === "object" && !x.species && random() < 0.8) {
      if (aim.what === "corpse") Object.assign(x, { hp: 0, dead: true, diedAt: 0 });
      else if (!["weapon", "ammo", "armor", "shield"].includes(aim.what)) Object.assign(x, { object: true, items: [], flags: [...new Set([...x.flags ?? [], aim.material, typeof aim.what === "string" && aim.what, ...["closed", "open", "empty", "burning"].filter(k => aim[k])].filter(Boolean))] });
      else if (aim.what === "weapon" && !u2(id).items.some(i => i.weapon)) return;
    }
    if (["friends", "ally"].includes(aim.who?.id)) x.side = u2(id).side;
    if (["foe"].includes(aim.who?.id)) x.side = "b";
    for (const c of flatten(aim.if, pick)) if (!["active"].includes(c.if) || random() < 0.7) achieve(c, ctx);
    if (aim.range === "touch" || typeof aim.range === "number" && aim.range <= 5 || aim.a === "around" && (aim.feet ?? 5) <= 5) near(t, id);
  }
  const attackTimes = new Set(["attack", "attackRolled", "targeted", "hit", "miss", "damageRolled", "struck", "attackNext", "hurtBy", "taken", "acted", "declare", "used", "hurt", "touched", "dropped", "died"]);
  function strike(by, to, terms) {
    if (!u2(by) || !u2(to) || by === to) return;
    const r = new Run(w), blow = terms.filter(c => c.if === "blow").flatMap(c => c.is.map(x => x.id)), arm = terms.filter(c => c.if === "arm").flatMap(c => c.has.map(x => x.id));
    if (!blow.includes("ranged") && !blow.includes("rangedWeapon") && w.map.distance(u2(by).position, u2(to).position) > 5) near(by, to);
    if (blow.includes("opportunity")) return () => {
      if (!turn(to) || found) return;
      const f = u2(by).position, t = u2(to).position;
      return act({ type: "move", actor: to, to: { x: t.x + 3 * (Math.sign(t.x - f.x) || 1), y: t.y } }, terms);
    };
    turn(by, !u2(by)?.turn.action && !u2(by)?.turn.attacks);
    if (found || !u2(by)) return;
    let options = cards(w, by).filter(c => !c.reason && c.aim.targets?.includes(to) && (c.category === "attack" || c.command.weapon));
    const weapon = c => c.command.weapon && u2(by).items.find(i => i.id === c.command.weapon || i.weapon?.id === c.command.weapon)?.weapon;
    const good = options.filter(c => {
      if (blow.includes("unarmed")) return c.command.weapon === kit.acts.unarmedStrike.id;
      const x = weapon(c);
      if (!blow.length && !arm.length) return true;
      if (!x) return false;
      const b = weaponBlow(x);
      return blow.every(t => b.tags.includes(t)) && (!arm.length || arm.some(t => b.props.includes(t) || b.tags.includes(t) || x.id === t));
    });
    options = good.length && random() < 0.8 ? good : options;
    const c = pick(options), mode = terms.find(c => c.if === "mode")?.is;
    const command = c ? { ...c.command, targets: [to] } : ordinary(w, by, to);
    if (!command) return;
    if (["advantage", "disadvantage"].includes(mode)) command.mode = mode;
    return () => act(command, terms);
  }
  function magic(by, to, terms, heals) {
    const filters = terms.filter(c => c.if === "spell"), damage = terms.filter(c => c.if === "damage").flatMap(c => c.is.map(x => x.id));
    const from = terms.filter(c => c.if === "from").flatMap(c => c.what).filter(x => x?.kind === "spell");
    const fits = s => s.use === "fight" && s.parts.some(p => !p.on && [kit.action, kit.bonus].includes(p.how) &&
      (!damage.length || JSON.stringify(p.do ?? []).includes('"kind":"damage"') && damage.some(t => yieldsDamage(p, t)))) &&
      filters.every(c => matches(s, c.is, by)) && (!heals || JSON.stringify(s.parts[0].do ?? []).includes('"do":"heal"'));
    if (!u2(by)?.build && !u2(by)?.species) { const s = from[0] ?? pick(spellList.filter(s => clsFor(s) && !s.material && fits(s))); if (s && u2(by)) mage(by, s); }
    const known = (u2(by)?.build?.learned ?? []).map(k => book.action(k)).filter(s => s?.kind === "spell" && s.level <= 6);
    let options = from.length ? from : known.filter(fits);
    if (!options.length || random() < 0.3 && !from.length) {
      const classes = Object.keys(u2(by)?.build?.classes ?? {});
      const extra = spellList.filter(s => !s.material && spells.get(s.id)?.classes.some(c => classes.includes(c)) && fits(s));
      options = extra.length ? extra : options.length ? options : spellList.filter(s => !s.material && fits(s));
    }
    const s = pick(options);
    if (!s) return;
    learn(by, s);
    return () => play(s.parts.find(p => !p.on && (!damage.length || damage.some(t => yieldsDamage(p, t)))) ?? s.parts[0], by, to, terms);
  }
  function yieldsDamage(p, type) {
    const text = JSON.stringify(p.do ?? []) + JSON.stringify(p.anyway ?? []) + JSON.stringify(p.orElse ?? []);
    return text.includes('"type":{"kind":"damage","id":"' + type + '"');
  }
  function shiftTo(id, to) { return () => { if (!turn(id) || found) return; return act({ type: "move", actor: id, to }); }; }

  /** Повод: готовим участников и возвращаем способ его вызвать. */
  function occasion(hook, ctx, terms) {
    const { by, to, me, bearer, live } = ctx, x = u2(by), t = u2(to);
    if (!x && hook.at !== "ended") return;
    const from = terms.filter(c => c.if === "from").flatMap(c => c.what).filter(v => v && typeof v === "object");
    const spelled = terms.some(c => c.if === "spell") || terms.some(c => c.if === "blow" && c.is.some(b => b.id === "spell"));
    const element = terms.find(c => c.if === "damage")?.is[0]?.id;
    const cause = from.length && pick(from);
    // Повод — действие другого умения: Шквал ударов, Изгнание нежити, рой.
    if (cause && cause.kind === "skill" || cause?.kind === "act" && !same(cause, kit.acts.attack)) {
      const e = book.entries.find(e => e === cause || e.act && same(e.act, cause)), hasIt = e?.parts?.find(p => p.how !== kit.always);
      const causer = terms.some(c => c.if === "causedBy") ? me : by;
      if (hasIt && random() < 0.85) return () => {
        if (!hasIt.on) for (const c of flatten(hasIt.needs, pick)) achieve(c, { me: causer, bearer: causer, by: causer, to: by, who: r => ["target", "victim"].includes(r.id) ? by : causer });
        if (hasIt.on && hasIt.how !== kit.bonus) return stage({ p: hasIt, hook: list(hasIt.on)[0], terms: flatten([...list(hasIt.on)[0].if ?? [], ...hasIt.needs ?? []], pick) }, causer);
        return play(hasIt, causer, causer === by ? to : by, terms);
      };
    }
    const causer = terms.some(c => c.if === "causedBy") || hook.at === "hurtBy" ? me : undefined;
    switch (hook.at) {
      case "initiative": return () => {
        const face = terms.find(c => c.if === "natural")?.from, ids = Object.keys(w.state.actors);
        const rolls = Object.fromEntries(ids.map(id => { const n = id === by && face ? face : 1 + Math.floor(random() * 20); return [id, { total: n + 2, bonus: 2, faces: [n], mode: "normal" }]; }));
        w.state.clock.order = ids; w.state.clock.current = ids[0];
        return act({ type: "start", actor: ids[0], ...(random() < 0.85 && { rolls }) }, terms);
      };
      case "turnStart": return () => { turn(by, true); if (!found) turn(by, true); };
      case "turnEnd": return () => { if (turn(by) && !found) act({ type: "next", actor: by }); };
      case "roundStart": return () => { for (let i = 0; i < 6 && !found; ++i) act({ type: "next", actor: w.state.clock.current }); };
      case "shortRest": case "longRest": case "dawn": return () => { for (const id of ["a", "b", "c"]) if (u2(id) && !u2(id).dead) u2(id).hp = Math.max(1, Math.min(u2(id).hp, u2(id).maxHp - 5)); return act({ type: "rest", actor: by, rest: hook.at.replace("Rest", "") }); };
      case "fell": case "landed": return () => manual(by, { op: "fall", feet: pick([10, 20, 30]) });
      case "healed": case "beforeHeal": if (x.hp >= x.maxHp) x.hp = 5; return () => random() < 0.5 ? manual(by, { op: "heal", n: 5 }) : magic(me, by, [], true)?.();
      case "healRolled": if (t && t.hp >= t.maxHp) t.hp = 5; return magic(by, to, terms, true);
      case "cast": case "casted": return magic(by, to === by ? by === "b" ? "a" : "b" : to, terms);
      case "summoned": { const s = from.find(e => e.kind === "spell"); return s ? magic(by, by, terms) : () => { const p = sources(new Run(w), u2(me)).flatMap(s => s.parts).find(p => p.do?.some(d => d.do === "summon")); return play(p, me); }; }
      case "check": case "checkRolled": case "checkFailed": {
        const test = terms.find(c => c.if === "test")?.of ?? [], what = pick(test), mode = terms.find(c => c.if === "mode")?.is;
        const proficient = terms.some(c => c.if === "test" && c.proficient) && Object.values(kit.skills).filter(s => x.trained?.includes(ref(s)) || x.trained?.includes(s.id));
        const skill = what?.kind === "skill" ? what : what?.kind === "ability" ? pick(Object.values(kit.skills).filter(s => same(s.ability, what))) :
          proficient?.length ? pick(proficient) : pick(Object.values(kit.skills));
        if (terms.some(c => c.if === "test" && c.proficient) && !proficient?.length) (x.trained ??= []).push(ref(skill ?? kit.skills.perception));
        if (mode === "disadvantage") manual(by, { op: "exhaustion", level: 1, targets: [by] });
        return () => manual(by, { op: "check", skill: (skill ?? kit.skills.perception).id, dc: pick([10, 15, 25]), targets: [by] });
      }
      case "save": case "saveRolled": case "saveMade": case "saveFailed": {
        const test = terms.find(c => c.if === "test"), won = hook.at === "saveMade", lost = hook.at === "saveFailed";
        const dice = [...terms, ...won ? [{ if: "success" }] : lost ? [{ if: "failure" }] : []];
        if (test?.concentration) { achieve({ if: "concentrating", who: { kind: "role", id: "actor" } }, { ...ctx, who: () => by }); return causer && causer !== by ? strike(causer, by, terms) : () => manual(by, { op: "damage", n: 3, damageType: "fire" }); }
        if (test?.death) { if (x) { x.hp = 0; x.dead = false; x.failed = x.success = 0; } return () => { turn(by, true); if (!found) manual(by, { op: "deathSave" }); }; }
        const against = test?.against?.find(v => v?.kind === "effect");
        if (against) { const s = pick(spellList.filter(s => s.use === "fight" && !s.material && s.parts[0]?.check?.check === "save" && yields(s.parts[0]).has(ref(against)))); if (s) { const c = by === "b" ? pick(["a", "c"]) : "b"; if (!u2(c)?.build) mage(c, s); learn(c, s); return () => play(s.parts[0], c, by, dice); } }
        if (terms.some(c => c.if === "mode" && c.is === "disadvantage")) manual(by, { op: "exhaustion", level: 3, targets: [by] });
        if (terms.some(c => c.if === "mode" && c.is === "advantage")) { const dodge = book.entries.find(e => e.act === kit.acts.dodge); if (dodge) play(dodge.parts[0], by); return () => act({ type: "manual", actor: by, change: { op: "check", save: "dex", dc: 14, targets: [by] } }, dice); }
        const ability = test?.of?.[0]?.id;
        if (causer || random() < 0.6) { const c = causer ?? (by === "b" ? "a" : "b"), done = magic(c, by, [...dice.filter(t => ["natural", "success", "failure"].includes(t.if)), { if: "spell", is: { save: true } }, ...terms.filter(t => t.if === "spell")]); if (done) return done; }
        return () => act({ type: "manual", actor: by, change: { op: "check", save: ability ?? pick(["dex", "con", "wis"]), dc: 14, targets: [by] } }, dice);
      }
      case "hurt": if (causer) break; return () => manual(by, { op: "damage", n: 3, damageType: element ?? pick(["slashing", "fire", "cold"]) });
      case "dropped": case "died": case "instantDeath": {
        if (x) { x.dead = false; x.hp = 1; if (x.failed) x.failed = 0; }
        if (to && to !== by && random() < 0.8) return strike(to, by, terms) ?? magic(to, by, terms);
        return () => manual(by, { op: "damage", n: hook.at === "dropped" ? 1 : (x?.maxHp ?? 10) * 2 + 5, damageType: element ?? "slashing" });
      }
      case "entersReach": case "near": case "leavesReach": case "leavesRadius": case "moved": case "moveStart": case "moveEnd": case "entered": case "left": case "crossed": {
        const z = live?.kind === "zone" ? center(new Run(w), live) : undefined, anchor = z ?? u2(to === by ? me === by ? "b" : me : to)?.position ?? at(0);
        const feet = typeof hook.feet === "number" ? hook.feet : z ? 30 : 5, out = Math.ceil(feet / 5), towards = ["entersReach", "near", "entered"].includes(hook.at) || hook.at === "moved" && random() < 0.5;
        const min = Math.ceil((typeof terms.find(c => c.if === "moved")?.min === "number" ? terms.find(c => c.if === "moved").min : 0) / 5), s = random() < 0.5 ? 1 : -1;
        const row = random() < 0.7 ? 0 : 1, spot = d => ({ x: anchor.x + s * d || 0, y: anchor.y + row || 0 });
        const teleport = terms.some(c => c.if === "movedBy" && c.way === "teleport");
        const far = out + 1 + Math.max(0, min - 1), close = z ? Math.floor(random() * out) : 1 + Math.floor(random() * Math.max(1, out));
        u2(by).position = { ...anchor, ...spot(towards ? far + (random() < 0.5 ? 1 : 0) : close) };
        const goal = spot(towards ? close : far + 1);
        if (teleport) return () => { const s = book.of("spell", "spell:misty-step"); if (!u2(by).build) mage(by, s); learn(by, s); if (!turn(by) || found) return; const c = commandFor(w, s.parts[0], by); return c && act({ ...c, point: goal }); };
        return shiftTo(by, goal);
      }
      case "touched": near(by, to); break;
      case "time": case "triggered": break;
      case "ended": case "ending": {
        if (terms.some(c => c.if === "fullTerm")) return () => { for (const m of [10, 60, 480, 1440]) if (!found) manual("a", { op: "time", minutes: m }); };
        const a = hook.what?.kind ? liveOf(ref(hook.what)) : live;
        return a && (() => manual(a.source, { op: "remove", key: a.key }));
      }
      case "applying": case "applied": {
        const what = list(hook.what)[0];
        if (what?.kind === "effect") return () => {
          const s = pick(spellList.filter(s => s.use === "fight" && !s.material && yields(s.parts[0] ?? {}).has(ref(what)))), c = by === to ? by === "b" ? "a" : "b" : by;
          if (s && random() < 0.6) { if (!u2(c)?.build) mage(c, s); learn(c, s); const res = play(s.parts[0], c, to ?? by, [{ if: "failure" }]); if (res) return res; }
          return manual(by, { op: "apply", ref: ref(what), targets: [to ?? by] });
        };
        break;
      }
      case "attackNext": case "used": case "acted": case "declare": case "spent": {
        const what = hook.what;
        if (what?.kind && !same(what, kit.acts.attack)) {
          const e = book.entries.find(e => e === what || e.act && same(e.act, what)), p = e?.parts?.find(p => p.how !== kit.always);
          if (p) return () => { const res = play(p, by, to === by ? undefined : to, terms); if (res && hook.at === "attackNext") return strike(by, by === "b" ? "a" : "b", terms)?.(); return res; };
        }
        if (what?.kind === "pool") return;
        break;
      }
    }
    if (cause?.kind === "spell" && u2(causer ?? by)) return magic(causer ?? by, causer ? by : to, terms);
    if (attackTimes.has(hook.at)) {
      const actor = hook.at === "hurt" ? causer : by, goal = hook.at === "hurt" ? by : to === by ? pick(["a", "b", "c"].filter(id => id !== by && u2(id))) : to;
      const wanted = [...terms, ...hook.at === "miss" ? [{ if: "failure" }] : ["hit", "damageRolled", "hurt", "hurtBy", "taken"].includes(hook.at) ? [{ if: "success" }] : []];
      return spelled || element && (hook.at !== "hit" || random() < 0.5) && actor === me && random() < 0.7 ? magic(actor, goal, wanted) : strike(actor, goal, wanted);
    }
    const command = provoke(w, hook, bearer, bearer === "a" ? "b" : "a", rows.get(job.plan).inputs[job.input]?.alternatives[job.alternative]?.terms ?? []);
    return command && (() => act(command, terms));
  }
  /** Часть с поводом: сначала требования, затем повод. */
  function stage({ p, hook, terms, key }, id = "a") {
    if (JSON.stringify([p.needs, p.at, list(p.on), p.by]).includes('"id":"summoned"')) callUp();
    // Ответ заклинанием по отбору: такое заклинание нужно знать.
    for (const d of p.do ?? []) if (d.do === "again") for (const what of list(d.what)) if (what && !what.kind && !what.stored && !what.id) {
      const s = pick(spellList.filter(s => s.use === "fight" && !s.material && s.level <= 3 && matches(s, what, id)));
      if (s) { if (!u2(id)?.build && !u2(id)?.species) mage(id, s); learn(id, s); }
    }
    const ctx = key ? cast(key, terms) : { ...cast(job.plan), me: id, bearer: id, live: undefined };
    if (!key) {
      const pickSide = s => !s ? undefined : ["me", "bearer", "source", "master"].includes(s.id) ? id : s.id === "ally" ? "c" : id === "b" ? "a" : "b";
      ctx.by = pickSide(hook.by); ctx.to = pickSide(hook.to) ?? ctx.by;
      ctx.who = r => r.id === "actor" ? ctx.by : ["victim", "target"].includes(r.id) ? ctx.to : id;
    }
    for (const c of shuffle(terms)) achieve(c, ctx);
    if (found) return;
    // Ответ в свой ход бьёт кого-то другого: того, чей ход идёт, на роль цели не поставить.
    if (p.at && ctx.to === id && ctx.by === id) fit(p, id);
    // Осматриваться предлагают, пока хоть один враг скрыт.
    if (p.do?.some(d => d.do === "again" && list(d.what).some(x => same(x, kit.acts.check)) && d.picks?.some(x => same(x, kit.skills.perception))))
      for (const t of ["b", "c"]) if (u2(t) && t !== id) Object.assign(u2(t), { side: "foe", hiddenFrom: [id] });
    // Обстановка могла измениться: роли читаем заново.
    const now = key ? { ...cast(key), by: ctx.by, to: ctx.to, who: ctx.who } : ctx;
    if (!u2(now.by) && hook.at !== "ended") return;
    return occasion(hook, now, terms)?.();
  }
  const termsOf = key => {
    const p = nodes.get(key), hook = key === job.plan ? hookOf(job) : list(p.on)[0];
    const alt = key === job.plan && row.inputs[job.input]?.alternatives[job.alternative], exact = alt && constraints.get(alt);
    const base = exact?.length ? [...exact.map(({ c, neg }) => neg ? { if: "not", of: c } : c), ...p.at?.if ?? []] : [...p.needs ?? [], ...hook?.if ?? [], ...p.at?.if ?? []];
    // Проверяем именно эту ветку «или»: предыдущие, если их можно снять, не должны опередить её.
    const mine = JSON.stringify(exact ?? []), before = key === job.plan && job.alternative ? row.inputs[job.input].alternatives.slice(0, job.alternative)
      .flatMap(a => constraints.get(a) ?? []).filter(x => !x.neg && !mine.includes(JSON.stringify(x.c))).map(x => ({ if: "not", of: x.c })) : [];
    return flatten([...before, ...base, ...(p.mods ?? (p.m ? [p] : [])).flatMap(m => m.if ?? [])], pick);
  };

  if (random() < 0.4) act({ type: "start", actor: w.state.clock.current });
  for (let n = 0; n < steps && !found; ++n) {
    for (const key of chain) {
      if (found) break;
      const p = nodes.get(key), record = rows.get(key), next = chain[chain.indexOf(key) + 1];
      const later = next && rows.get(next).container;
      if (later && w.state.active.some(a => a.ref === later)) continue;
      if (key !== job.plan && (p.kind === "effect" || p.how === kit.always)) {
        // Поправка меняет чужое умение: дальше идём через него.
        const base = p.mods?.find(m => m.m === "tune")?.what;
        if (base && !found) for (const t of list(base)) if (t?.kind === "effect" || t?.kind === "zone") give(ref(t), "a"); else if (t?.parts?.length) play(t.parts.find(q => !q.on) ?? t.parts[0], "a", pick(["b", undefined]));
        continue;
      }
      const terms = termsOf(key), hook = key === job.plan ? hookOf(job) : list(p.on)[0];
      if (record.container && !w.state.active.some(a => a.ref === record.container) && random() < 0.9) {
        if (key === job.plan || !chain.length) give(record.container);
      }
      const lent = !p.on && p.how === kit.reaction && p.do?.length === 1 && p.do[0].do === "again" && list(p.do[0].what).flatMap(s => s.parts ?? []).find(q => q.on);
      if (lent) {
        const h = pick(list(lent.on));
        stage({ p: lent, hook: h, terms: flatten([...h.if ?? [], ...lent.needs ?? []], pick) }, "a");
      } else if (hook && !([kit.action, kit.bonus].includes(p.how) && hook.at === "used")) stage({ p, hook, terms, key });
      else if (seen.always && key === job.plan) {
        const ctx = cast(key);
        for (const c of terms) achieve(c, ctx);
        const test = terms.find(c => c.if === "test"), me = ctx.bearer;
        for (const h of shuffle([{ at: test?.is === "save" ? "save" : "check", by: kit.me }, { at: "attack", by: kit.me, to: kit.anyone }, { at: "attack", by: kit.anyone, to: kit.me }, { at: "cast", by: kit.me }, { at: "save", by: kit.me }])) {
          if (found) break;
          const other = me === "b" ? "a" : "b", mine = h.by === kit.me;
          occasion(h, { ...ctx, by: mine ? me : other, to: h.to ? mine ? other : me : mine ? me : other }, terms)?.();
        }
        const probe = { trace: [] };
        if (!found && seen.mods(w, probe)) found = true;
      } else {
        if (JSON.stringify([p.needs, p.at, p.by, p.do]).includes('"id":"summoned"')) callUp();
        const ctx = cast(key);
        for (const c of shuffle(terms)) achieve(c, ctx);
        play(p, ctx.live && u2(ctx.bearer) && !same(p.by, kit.source) ? ctx.bearer : "a", pick([undefined, "b", "b", "c"]), terms);
      }
    }
    if (!found && random() < 0.5 && u2(w.state.clock.current)) act({ type: "next", actor: w.state.clock.current });
  }
  if (found) return { status: seen.always ? "passive" : "performed", facts: [...facts], questions: questions.map(q => q.kind), proofs };
  return { status: "missing", reason: last?.kind === "invalid" ? last.reason : "Повод не сложился" };
}
