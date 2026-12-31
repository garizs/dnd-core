import { book, cards, continuation, kit, load, ref, Run, sources, list } from "./core.mjs";
import { entryOf, prepare } from "./arrange.mjs";
import { constraints, nodes, rows } from "./paths.mjs";
import { challengeFrom, commandFor, direct, hookOf, ordinary, passive, provoke } from "./drive.mjs";
import { inspect } from "./proof.mjs";
import { refusal } from "./audit.mjs";

const { center, inside } = await load("engine/sources");
const { freeSpot } = await load("engine/bodies");
const code = p => p?.do && typeof p.do === "string" ? p.do : p?.m ?? p?.check ?? p?.if;
function report(trace, questions) {
  const facts = new Set();
  for (const { kind, record } of trace) {
    const type = kind === "part" ? record.how?.id ?? "long" :
      kind === "event" ? record.at : kind === "lasts" ? record.t : kind === "cost" ? record.c : code(record);
    if (typeof type === "string") facts.add(kind + ":" + type);
  }
  return { facts: [...facts], questions: questions.map(q => q.kind) };
}
function member(w, job) {
  const u = w.state.actors.a;
  if (job.domain === "text") return book.ownedBy(u).includes(job.ref);
  if (job.domain === "sheet") return book.ownedBy(u).includes(job.ref);
  return false;
}
function activePart(result, part) {
  return result.trace.some(t => (t.kind === "part" || t.kind === "spellPart") && t.record === part);
}

export function exercise(job, variant = 0, options = {}) {
  const w = prepare(job, variant);
  if (!job.plan) return member(w, job) ? { status: "granted" } : { status: "missing", reason: "owner" };
  const record = rows.get(job.plan), node = nodes.get(job.plan);
  const reject = (reason, extra) => ({ status: "missing", reason, ...extra });
  const evidence = [], questions = [], proofs = [];
  const summary = () => ({ ...report(evidence, questions), proofs });
  let witness;
  const accept = result => {
    if (matches(result)) witness = result;
    if (options.proof !== false) proofs.push(inspect(w, result, entryOf(job)));
    evidence.push(...result.trace);
    questions.push(...result.path);
  };
  const attempt = command => {
    const result = direct(w, command, variant, job, options);
    options.log?.(result);
    if (result.kind === "done") accept(result);
    return result;
  };
  const chosen = hookOf(job);
  const alts = record.inputs[job.input]?.alternatives;
  const branch = alts?.length > 1 ? constraints.get(alts[job.alternative]) : undefined;
  const reached = trace => !branch || branch.every(({c,neg}) => trace.some(t =>
    t.record === c && t.kind === (neg ? "failed" : "passed")));
  const matches = result => activePart(result, node) && (list(node.on).length <= 1 ||
    result.trace.some(t => t.kind === "event" && t.record === chosen));
  const seen = () => !!witness;
  const finish = () => {
    const data = summary();
    if (!reached(witness.trace)) return reject("otherAlternative", data);
    const steps = [...node.do ?? [], ...node.orElse ?? [], ...node.anyway ?? []];
    // Прямая выдача у существа раскрывает единственный again до начала
    // действия. Проверяем, что за объявлением стоит именно это заклинание.
    const cast = job.owner.mob && steps.length===1 && steps[0].do==="again" && steps[0].what.length===1 &&
      steps[0].what[0].kind==="spell" && witness.notices.some(n=>n.kind==="use" && n.actor==="a" && n.source===ref(steps[0].what[0]));
    if (steps.length && !cast && !witness.trace.some(t => t.kind === "step" && steps.includes(t.record)))
      return reject("noStep", data);
    return { status: "performed", ...data };
  };
  if (job.domain === "card" && !job.via && record.how !== "always") {
    const source = entryOf(job);
    const card = cards(w, "a", true).find(t => t.command.skill === ref(source) && (record.kind === "card" || source.parts[t.command.part ?? 0] === node));
    if (!card) return reject("cardNotGranted");
    if (card.reason) return reject("card:" + card.reason);
    refusal(w, card.command);
    const r = attempt(card.command);
    if (r.kind !== "done") return reject("card:" + r.reason);
    if (!r.notices.some(n => n.kind === "use" && n.source === ref(source))) return reject("cardNotPlayed");
    if (source.concentration && !w.state.active.some(t => t.ref === ref(source) && t.focus === w.state.actors.a.focus))
      throw Error("Карточка не установила концентрацию");
    return { status: "card", ...summary() };
  }
  function advanceTo(id, fresh = false) {
    for (let i = 0; i <= w.state.clock.order.length; ++i) {
      if (!fresh && w.state.clock.current === id) return true;
      fresh = false;
      const result = attempt({ type: "next", actor: w.state.clock.current });
      if (result.kind !== "done" || !w.state.actors[id]) return false;
      if (seen()) return true;
    }
    return false;
  }
  if (record.kind === "state" || record.owner.state) {
    const r = attempt({ type: "manual", actor: "a", change: { op: "apply", ref: record.owner.state } });
    if (r.kind !== "done") return reject(r.reason);
    if (record.kind === "state") return w.state.active.some(a => a.ref === record.owner.state)
      ? { status: "applied", ...summary() } : reject("stateEnded");
  }
  const u = w.state.actors.a;
  const intent = record.inputs[job.input]?.alternatives[job.alternative]?.terms ?? [];
  const setupTerms = [...(job.via??[]).flatMap(k=>rows.get(k).inputs[0]?.alternatives[0]?.terms??[]),...intent];
  for (const t of setupTerms) {
    const target = ["role:target", "role:victim", "role:actor"].includes(t.who) ? "b" : "a";
    if (t.if === "grapples") {
      const held = t.with === "role:me" ? "a" : "b";
      if (target !== held && !w.state.active.some(a=>a.source===target && a.bearer===held && a.ref===ref(kit.conditions.grappled))) {
        const grip=attempt({type:"manual",actor:target,change:{op:"apply",ref:ref(kit.conditions.grappled),targets:[held]}});
        if (grip.kind !== "done") return reject("grapple:"+grip.reason);
      }
    }
    if (t.if === "pool" && ["empty","notFull"].includes(t.is) && book.of("pool",t.of)) {
      const spent=attempt({type:"manual",actor:target,change:{op:"resource",ref:t.of,left:0}});
      if (spent.kind !== "done") return reject("stock:"+spent.reason);
    }
    if (!intent.includes(t)) continue;
    if (t.if === "active" && t.what?.startsWith("effect:") &&
        book.of("effect", t.what)?.sort === "state" && !w.state.active.some(e => e.ref === t.what && e.bearer === target)) {
      const actor = t.mine ? "a" : target === "a" ? "b" : "a";
      const r = attempt({ type: "manual", actor, change: { op: "apply", ref: t.what, targets: [target] } });
      if (r.kind !== "done") return reject("condition:" + r.reason);
    }
    if (t.if==="active" && t.what?.startsWith("effect:") && !w.state.active.some(a=>a.ref===t.what)) {
      // Вторая атака по уже удерживаемому существу. Первый захват должен
      // получиться в бою той же фигурой, с расходом действия и ходом цели.
      if (t.mine && t.who === "role:target" && !job.via && !node.on && node.check?.check === "attack") {
        const opener = commandFor(w,node);
        if (opener && advanceTo(opener.actor)) {
          const r = attempt({...opener,targets:[target]});
          if (r.kind === "done" && w.state.active.some(a => a.ref === t.what && a.source === opener.actor && a.bearer === target)) {
            // Первым ударом доказан лишь вход без захвата.
            witness = undefined;
            if (!advanceTo(opener.actor,true)) return reject("holdTurn");
          }
        }
      }
      // Когда требование — собственная способность владельца (например,
      // ярость), предварительно применяем её за реальную цену.
      const r=new Run(w);
      const part=sources(r,r.actor("a")).flatMap(s=>s.parts).find(p=>p!==node && p.how!==kit.always && !p.on &&
        (!p.at || p.at.a==="creature") && p.do?.some(d=>d.do==="apply" && ref(d.what)===t.what));
      if (part) {
        const command=commandFor(w,part);
        if (command && advanceTo(command.by??command.actor)) {
          if(part.at?.a==="creature") command.targets=[target];
          attempt(command);
        }
        if (seen()) return finish();
      }
    }
    if (["placed", "active"].includes(t.if) && !job.via) {
      const key = t.zone ?? t.what;
      const setup = entryOf(job)?.parts?.find(p => p !== node && !p.on &&
        p.do?.some(d => ["place", "apply"].includes(d.do) && d.what?.kind && ref(d.what) === key));
      if (!setup || w.state.active.some(e => e.ref === key)) continue;
      const cmd = commandFor(w, setup);
      if (!cmd || !advanceTo(cmd.actor)) return reject("prerequisite");
      const r = attempt(cmd);
      if (r.kind !== "done") return reject("prerequisite:" + r.reason);
    }
  }
  const requiredForm = job.owner.form ?? record.owner.form;
  if (u.species && (requiredForm || node.needs?.some(c => c.if === "changedForm"))) {
    const card = book.creatures.get(u.species)?.card;
    const r = new Run(w);
    const change = sources(r, r.actor(u.id)).flatMap(s => s.parts).find(t => t.do?.some(d => d.do === "form" && d.what === "offered"));
    const command = change && commandFor(w, change);
    if (!command) return reject("noForm");
    if (requiredForm) {
      const shape = card.forms?.find(s => s.id === requiredForm);
      if (!shape) return reject("noSuchForm");
      command.form = ref(shape);
    }
    const shifted = attempt(command);
    if (shifted.kind !== "done") return reject("form:" + shifted.reason);
    if (!advanceTo(u.id, true)) return reject("formTurn");
  }
  const movement = record.inputs[job.input]?.alternatives[job.alternative]?.terms?.find(t => t.if === "moved");
  if (typeof movement?.min === "number" && movement.min > 0) {
    if (!advanceTo(u.id)) return reject("movementTurn");
    const m = attempt({type:"move", actor:u.id, to:{ x:Math.ceil(movement.min / 5), y:0 }});
    if (m.kind !== "done") return reject("movement:" + m.reason);
    if (seen()) return finish();
  }
  function onBoundary(live, chosen) {
    let command;
    // Граница берётся у созданной зоны, а не на глаз по радиусу.
    // Постановка сначала ставит фигуру мастером, затем нужен настоящий шаг.
    if (live?.kind === "zone" && ["entered","left","turnStart","turnEnd"].includes(chosen.at)) {
      const id=live.source==="a"?"b":"a";
      const r=new Run(w), at=center(r,live), actor=r.actor(id);
      const entering=chosen.at==="entered", edge=entering||chosen.at==="left";
      const insideNow=inside(r,live,id);
      const spans=[1,0,-1];
      search: for(let i=0; i<=Math.min(40,(live.area.size??180)/5+2); ++i) {
        for(const dx of spans)for(const dy of spans){
          const to={...at,x:at.x+i*dx,y:at.y+i*dy};
          if (!freeSpot(r,to,actor)||!inside(r,live,id,to)) continue;
          const from={...to,x:to.x+dx,y:to.y+dy};
          if (edge && (!freeSpot(r,from,actor)||inside(r,live,id,from))) continue;
          if (!insideNow || edge) {
            const moved=attempt({type:"manual",actor:id,change:{op:"position",at:entering?from:to}});
            if (moved.kind!=="done") return reject("zone:"+moved.reason);
          }
          if (edge) command={type:"move",actor:id,to:entering?to:from};
          break search;
        }
      }
    }
    return command;
  }
  const lead = job.via ?? [];
  for (const [i, parent] of lead.entries()) {
    const p = nodes.get(parent), then = nodes.get(lead[i + 1] ?? job.plan);
    // Само заклинание уже и есть действие карточки существа. Дважды не накладываем.
    const cast = p.do?.length === 1 && p.do[0].do === "again" && p.do[0].free && !p.do[0].at && !p.do[0].who && p.do[0].what.length === 1 && p.do[0].what[0];
    if (cast?.kind === "spell" && !then.on && cast.parts?.includes(then)) continue;
    if (activePart({ trace: evidence }, p)) continue;
    if (seen()) return finish();
    if (p.kind === "effect" || p.how === kit.always) continue;
    const previous = rows.get(parent);
    const hook = list(p.on)[0];
    const live = w.state.active.find(a => a.ref === previous.container);
    const who = live?.bearer ?? "a", foe = who === "a" ? "b" : "a";
    const atEdge = hook && onBoundary(live,hook);
    if (atEdge?.status) return atEdge;
    const setup = previous.inputs[0]?.alternatives[0]?.terms ?? [];
    let command = atEdge ?? (hook ? provoke(w, hook, who, foe, setup) : commandFor(w, p));
    if (hook && continuation(p)) {
      if (!p.cost?.some(c => c.c === "attack") && command) attempt(command);
      command = commandFor(w, p);
    }
    if (!command) return reject("noSetup");
    if (["attack","move","use"].includes(command.type)) {
      const by = command.by ?? command.actor;
      const fresh = p.how === kit.action && !w.state.actors[by].turn.action;
      if (!advanceTo(by, fresh)) return reject("setupTurn");
    }
    const result = attempt(command);
    if (result.kind !== "done") return reject("setup:" + result.reason);
    if (record.kind === "card" && result.notices.some(n => n.kind === "use" && n.source === record.owner.ref))
      return { status:"card", ...summary() };
    if (command.type === "next" && !activePart(result, p)) {
      for (let i = 0; i < w.state.clock.order.length && !activePart({trace:evidence}, p); ++i) {
        const x = attempt({type:"next", actor:w.state.clock.current});
        if (x.kind !== "done") return reject("setup:" + x.reason);
      }
    }
    if (seen()) return finish();
    if (!activePart({trace:evidence}, p)) return reject("setupNotApplied");
  }
  if (record.how === "always" || record.kind === "guard") {
    const trace = [], found = passive(w, node, trace);
    if (found.length) return reached(trace) ? { status: "passive", ...summary(), facts: found.map(m => "mod:" + m.m) }
      : reject("otherAlternative");
    const tests = (node.mods ?? [node]).flatMap(m=>m.if ?? []).filter(c=>c.if==="test");
    const rolls = tests.map(c=>provoke(w,{at:c.is,by:kit.me},"a","b",[{...c,of:c.of?.map(ref)}]));
    rolls.push(challengeFrom(w,"b","a"),ordinary(w,"a","b"),ordinary(w,"b","a"));
    for (const roll of rolls) if (roll && advanceTo(roll.actor,!w.state.actors[roll.actor].turn.action)) {
      const r = attempt(roll);
      if (r.kind === "done" && reached(r.trace) && r.trace.some(t => t.kind === "mod" && (node.mods ?? [node]).includes(t.record)))
        return { status: "passive", ...summary() };
    }
    return reject("noInfluence");
  }
  let command;
  const source = entryOf(job);
  if (chosen && continuation(node)) {
    if (!node.cost?.some(c => c.c === 'attack')) {
      const trigger = provoke(w, chosen, 'a', 'b');
      if (!trigger || attempt(trigger).kind !== 'done') return reject('firstUse');
    }
    command = commandFor(w, node);
  } else if (chosen) {
    const r = new Run(w);
    const live = (record.container && w.state.active.find(t => t.ref === record.container)) ??
      r.actors().flatMap(a=>sources(r,a)).find(s=>s.live && s.parts.includes(node))?.live;
    const self = live?.bearer ?? "a", other = self === "a" ? "b" : "a";
    const placement = onBoundary(live,chosen);
    if (placement?.status) return placement;
    command = placement;
    if (chosen.at === "turnEnd" || chosen.at === "turnStart") {
      if (chosen.at === "turnStart" && !job.via && !w.state.clock.marks.length) {
        const first = attempt({type:"start",actor:self});
        if (first.kind === "done" && seen()) return finish();
      }
      for (let i = 0; i <= w.state.clock.order.length; ++i) {
        const result = attempt({type:"next", actor:w.state.clock.current});
        if (result.kind !== "done") return reject(result.reason);
        if (seen()) return finish();
      }
      return reject("edge:" + chosen.at, summary());
    }
    const below = intent.find(t=>t.not?.if==="stacks" && t.not.of==="this")?.not.min;
    if (live && chosen.at === "targeted" && below) {
      let current=live;
      while (current?.stacks >= below) {
        if (!advanceTo(other,!w.state.actors[other].turn.action)) return reject("stacksTurn");
        const attack=ordinary(w,other,self);
        if (!attack || attempt(attack).kind!=="done") return reject("stacksAttack");
        const previous=current.stacks;
        current=w.state.active.find(t=>t.key===live.key);
        if (current?.stacks>=previous) return reject("stacksUnchanged");
      }
      if (!current || !advanceTo(other,true)) return reject("stacksEnded");
    }
    if (chosen.at==="saveFailed" && variant===2 && !intent.some(t=>["test","spell","from"].includes(t.if)))
      command={type:"manual",actor:self,change:{op:"check",save:"dex",dc:20,targets:[self]}};
    if (live && (chosen.at === "ending" || chosen.at === "ended") && !chosen.what)
      command = {type:"manual",actor:live.source,change:{op:"remove",key:live.key}};
    command ??= provoke(w, chosen, self, other, intent);
    if (!command) return reject("trigger:" + chosen.at);
  } else command = commandFor(w, node);
  if (!command) return reject("notGranted", { source: source && ref(source) });
  if (["use","attack","move"].includes(command.type)) {
    const who = command.by ?? command.actor, u = w.state.actors[who];
    // Сначала настоящий приказ хозяина. Иначе призванный тратит свой ход
    // на действие по умолчанию и его собственные варианты недоступны.
    const live = w.state.active.find(a => a.kind === "being" && a.bearer === who);
    if (live?.idle && !u.turn.ordered) {
      const orders = book.of("being",live.ref)?.parts?.find(p => p.do?.some(d => d.do === "order"));
      const order = orders && commandFor(w,orders,who,live.key);
      if (!order || !advanceTo(order.by ?? order.actor)) return reject("noOrder");
      const ordered = attempt(order);
      if (ordered.kind !== "done") return reject("order:" + ordered.reason);
      if (!w.state.actors[who]?.turn.ordered) return reject("notOrdered");
      if (seen()) return finish();
    }
    // Когда подготовительная способность уже заняла бонус, поддерживаем
    // требующие атаки эффекты до начала следующего хода обычным ударом.
    if(command.type==="use" && node.how===kit.bonus && !u.turn.bonus && u.turn.action &&
        w.state.clock.current===who && intent.some(t=>t.if==="active" && w.state.active.some(a=>a.ref===t.what &&
          book.of("effect",t.what)?.parts.some(p=>p.needs?.some(n=>n.if==="not" && n.of?.if==="attacked"))))) {
      const strike=ordinary(w,who,who==="a"?"b":"a");
      if(strike) attempt(strike);
      if(seen()) return finish();
    }
    const reset = command.type === "use" && (node.how === kit.action && !u.turn.action || node.how === kit.bonus && !u.turn.bonus);
    if (!advanceTo(who, reset)) return reject("noTurn");
    if (seen()) return finish();
  }
  if (options.refusal !== false) refusal(w, command);
  const result = attempt(command);
  if (result.kind !== "done") return reject(result.reason);
  return seen() ? finish() : reject("noPart", summary());
}
