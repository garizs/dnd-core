// Генератор отвечает на фактические вопросы. Никакой установки выпавших костей в состояние.
import { book, cards, load, copy, handAttack, kit, list, mods, Pause, ref, rollDice, Run, sources } from "./core.mjs";
import { play } from "./audit.mjs";
import { nodes, rows } from "./paths.mjs";

const { givenSpell } = await load("engine/use");
const { frame } = await load("engine/frame");
const { freeSpot } = await load("engine/bodies");
const { pointDistance } = await load("engine/sources");
function nearby(w, q, pick, spots) {
  const u = w.state.actors[q.who];
  if (!u) return;
  const legal = [], overlap = [], r = new Run(w, {}, true);
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) {
    if (!x && !y) continue;
    const p = { ...q.from, x:q.from.x+x, y:q.from.y+y };
    if (q.range !== undefined && w.map.distance(q.from,p) > q.range) continue;
    // Для призыва нужна полностью свободная клетка. При полёте большого
    // существа смещение его опорной клетки в прежних границах тела законно.
    if (spots?.some(t=>w.map.distance(t,p)<5)) continue;
    const intersects = pointDistance(r,u,p)<5;
    const path = w.map.path(q.from,p,u.id);
    if (path?.length && path.every(cell => freeSpot(r,cell,u))) (intersects ? overlap : legal).push(p);
  }
  if (legal.length) return legal[pick(legal.length)];
  if (overlap.length) return overlap[pick(overlap.length)];
}
export function respond(q, { variant = 0, target = "b", source, part, chain = [], option, random, world, spots } = {}) {
  const pick = n => random ? Math.floor(random() * n) : variant % n;
  if (q.kind === "roll") {
    const hard = ["attack", "check"].includes(q.purpose);
    const high = q.purpose === "save" ? variant === 1 : hard ? variant !== 1 : variant === 2;
    return rollDice(q).map(({ d, negative }) => {
      if (random) return 1 + pick(d);
      if (q.purpose === "save" || hard) return high !== !!negative ? d : 1;
      return high ? d : Math.ceil(d / 2);
    });
  }
  if (q.kind === "point") {
    const free = world && nearby(world, q, pick, spots);
    if (free) { spots?.push(free); return free; }
    const d = Math.min(2, Math.floor((q.range ?? 10) / 5));
    return { x: q.from.x, y: q.from.y + d };
  }
  if (q.kind === "number") return q.min + pick(q.max - q.min + 1);
  if (q.kind === "reaction" && !random) {
    const mine = p => q.source ? q.source === p.ref || q.title === p.name || q.options.some(x => x.name === p.name) : q.options.some(x => x.name === p.name);
    if (!chain.some(mine)) return [];
    const own = q.options.find(x => chain.some(p => x.name === p.name || x.name.startsWith(p.name + " · ")));
    if (own) return [own.id];
  }
  if (!random && q.kind==="target" && !q.min && variant!==2 && q.options.some(o=>o.id===target))
    return variant===1 ? q.options.filter(o=>o.id!==target).slice(0,1).map(o=>o.id) : [];
  const amount = random ? q.min + pick(q.max - q.min + 1) :
    q.kind === "target" && (!q.max || !q.options.some(o => o.id === target)) ? q.min : Math.max(q.min, 1);
  const selected = [];
  for (let i = 0; i < amount; i++) {
    const left = q.options.filter(o => q.repeat || !selected.includes(o.id));
    const match = !random && left.find(o => q.kind === "target" ? o.id === target : o.id === option || o.name === book.get(option)?.name || o.id === part?.form);
    selected.push((match || left[pick(left.length)]).id);
  }
  return selected;
}

export function commandFor(w, p, preferred = "a", active) {
  const r = new Run(w);
  for (const u of [r.actor(preferred), ...r.actors().filter(u => u.id !== preferred)]) {
    for (const s of sources(r, u)) {
      if (active && s.live?.key !== active) continue;
      let i = s.parts.indexOf(p), way;
      // Второе действие заклинания, выданного существу карточкой.
      if (i < 0) for (const [n, given] of s.parts.entries()) {
        const spell = !s.entry && !given.on && givenSpell(frame(r,s,given,n)).spell;
        if (spell?.parts?.includes(p)) { i = n; way = spell.parts.indexOf(p); break; }
      }
      if (i < 0) continue;
      if (p.helpers !== undefined || p.by === kit.helper) {
        // Соседу доступна только выданная карточка помощи.
        for (const h of r.actors()) {
          if (h.id===u.id || h.object || h.dead) continue;
          const copy = cards(w,h.id).find(c=>c.help && c.command.actor===u.id && c.command.active===s.live?.key &&
            c.command.part===i && c.command.skill===(s.entry ? ref(s.entry) : s.key));
          if (copy) return {...copy.command};
        }
      }
      const command = { type: "use", actor: u.id, skill: s.entry ? ref(s.entry) : s.key, part: i, ...(way && { way }) };
      const effective = givenSpell(frame(r,s,s.parts[i],i,undefined,way ? { way } : {}));
      const by = effective.by;
      if (by !== u.id) command.by = by;
      if (effective.entry?.use === "card" || effective.part.how.kind === "long" || effective.part.outside) command.outside = true;
      if (s.item) command.item = s.item;
      if (s.live) command.active = s.live.key;
      if (handAttack(p)) command.weapon = u.items.find(t => t.held && t.weapon?.mode === p.check.mode && (!p.on || t.weapon.tags.includes("offhand")))?.id;
      return command;
    }
  }
}

export function passive(w, p, trace = []) {
  const list = p.mods ?? [p];
  const wanted = list.flatMap(m => m.m === "aura" ? m.mods : [m]);
  const answers = {};
  for (let i = 0; i < 48; ++i) {
    trace.length = 0;
    const run = new Run({ ...w, trace(kind,record,actor) { trace.push({kind,record,actor}); } }, answers), found = [];
    try {
      for (const u of run.actors()) {
        for (const m of mods(run, u.id, wanted.map(m => m.m))) {
          if (wanted.includes(m.mod) && (p.m || m.f.part === p)) found.push(m.mod);
        }
      }
      return [...new Set(found)];
    } catch (e) {
      if (!(e instanceof Pause)) throw e;
      for (const q of e.questions) answers[q.key] = respond(q);
    }
  }
  throw Error("Не завершился запрос пассивного умения");
}

export function direct(w, command, variant, job, { replay = true, badInput = true, faces } = {}) {
  const row = job && rows.get(job.plan);
  const part = row && nodes.get(job.plan);
  const source = row?.container ?? row?.owner.ref;
  if (row && hookOf(job)?.at === "miss" && command.type === "attack") variant = 1;
  if (row && hookOf(job)?.at === "saveMade" && command.type === "use") variant = 1;
  const chain = job ? [...job.via ?? [], job.plan].map(k => ({ name:nodes.get(k).name, ref:rows.get(k).container ?? rows.get(k).owner.ref })) : [];
  const last = row && job.via?.length && (command.type === "next" || command.active ||
    command.type === "manual" && ["damage","fall"].includes(command.change.op));
  if (last && part.check?.check === "save" && !part.do?.length && part.orElse?.length) variant = 1;
  if (part?.check?.check === "save" && !part.do?.length && part.orElse?.length && !job.via?.length) variant=1;
  const opts = { variant, chain, world:w, spots:[], target: command.actor === "b" ? "a" : "b", source, part, option: row?.owner.ref };
  if (row?.container && row.container.startsWith("zone:") && command.type === "move")
    opts.option = row.container;
  if (job && command.type === "use") {
    const origin = book.action(command.skill);
    const r = new Run(w), i = command.part ?? 0;
    const src = !origin && sources(r,r.actor(command.actor)).find(s=>s.key===command.skill);
    const base = src && src.parts[i] ? givenSpell(frame(r,src,src.parts[i],i)).part :
      (origin && book.partsFor(origin, w.state.actors[command.actor].species)[i]) ?? nodes.get(job.plan);
    if (base?.at?.a === "either" && row.inputs[job.input]?.aim !== undefined)
      opts.option = String(row.inputs[job.input].aim);
    const aim = base?.at;
    if (aim?.a === "point" && base?.do?.some(d => d.do === "place") && !aim.free) command.point=w.state.actors.b.position;
    if (aim?.a === "point" && base?.do?.some(d => d.do === "summon")) {
      const foe = w.state.actors.b;
      command.point = { x:foe.position.x, y:foe.position.y + 1 };
    }
    if (aim?.a === "area") {
      command.direction = { x: w.state.actors.b.position.x + 1, y: 0 };
      if (aim.from !== "self" && !aim.from?.kind) command.point = w.state.actors.b.position;
    }
  }
  // Выбор при наложении должен вести к исследуемой ветви на следующем ходу.
  const terms = row?.inputs[job.input]?.alternatives[job.alternative]?.terms ?? [];
  const required = terms.filter(t => t.if==="picked").flatMap(t => t.option);
  const alternatives = job ? [...job.via ?? [], job.plan].map(k => rows.get(k).origin) : [];
  const tables=[];
  for (const id of [...job?.via??[],job?.plan].filter(Boolean)) {
    const path=rows.get(id).origin;
    for(const goal of alternatives) if (goal.startsWith(path+".")) {
      let parent=nodes.get(id);
      const steps=goal.slice(path.length+1).split(".");
      for(const [i,key] of steps.entries()) {
        if (key==="rows" && parent?.do==="table" && parent.die?.n==="dice") {
          const row=parent.rows[Number(steps[i+1])];
          if (row && !row.repeat && !tables.some(t=>t.table===parent))tables.push({table:parent,row});
        }
        parent=parent?.[key];
      }
    }
  }
  const mode=terms.find(t=>t.if==="mode")?.is;
  if (["advantage","disadvantage"].includes(mode) && ["use","attack"].includes(command.type)) command.mode=mode;
  if (terms.some(t=>t.if==="blow" && t.is.includes("blow:opportunity"))) {
    const op=book.entries.find(e=>e.act===kit.acts.opportunity);
    if(op)chain.push({name:op.parts[0].name,ref:ref(op)});
  }
  const result = play(w, copy(command), q => {
    const fixed = faces?.(q);
    if (fixed) return fixed;
    if(q.kind==="roll" && q.purpose==="other") {
      const t=tables.find(t=>t.table.die.sides===q.sides && q.count===1 && t.row.to<=q.sides);
      if (t) { tables.splice(tables.indexOf(t),1); return rollDice(q).map((_, i) => i === 0 ? t.row.to : 1); }
    }
    if (q.kind === "roll" && q.purpose === "other" && part?.check?.check === "roll" && part.check.max !== undefined && !part.check.min)
      return rollDice(q).map(() => 1);
    if (q.kind === "roll" && q.purpose === "damage" && job?.via?.length && !variant) return rollDice(q).map(() => 1);
    if (q.kind === "roll" && q.purpose === "check" && part?.check?.check === "contest")
      return respond(q,{...opts,variant:(q.who === command.actor) !== (variant===1) ? 0 : 1});
    if (q.kind === "roll" && job && hookOf(job)?.at === "targeted" && part?.check?.check === "roll" && q.sides===20)
      return rollDice(q).map(({ d }) => variant === 1 ? 1 : d);
    if (q.kind === "choose") {
      const choice = q.options.find(o=>required.includes(o.id)) ??
        q.options.find(o=>o.name===part?.name && q.options.some(t=>t.name!==o.name));
      if (choice) return respond(q,{...opts,option:choice.id});
    }
    if (q.kind === "choose" || q.kind === "reaction") {
      for (const id of [...job?.via ?? [], job?.plan].filter(Boolean)) {
        const path = rows.get(id).origin;
        for (const other of alternatives) {
          if (!other.startsWith(path + ".")) continue;
          const parts = other.slice(path.length + 1).split(".");
          let parent = nodes.get(id);
          for (const key of parts) {
            if (Array.isArray(parent) && parent[key]?.option) {
              const option = ref(parent[key].option);
              if (q.options.some(o => o.id === option)) return respond(q, { ...opts, option });
            }
            parent = parent?.[key];
          }
        }
      }
    }
    return respond(q, opts);
  }, { replay, badInput });
  if (result.kind === "done") w.state = result.after;
  return result;
}

export function ordinary(w, actor, target) {
  const u = w.state.actors[actor];
  const item = u.items.find(i => i.held && i.weapon);
  if (item) {
    if (item.weapon.thrown && item.weapon.mode==="melee" && w.map.distance(u.position,w.state.actors[target].position)>item.weapon.range) {
      const ranged=cards(w,actor).find(c=>c.command.weapon===item.weapon.id && c.aim.targets?.includes(target) && !c.reason);
      if (ranged) return {...ranged.command,targets:[target]};
    }
    return { type:"attack",actor,weapon:item.weapon.id,targets:[target] };
  }
  const s = sources(new Run(w), u).find(t => t.entry?.variants && t.parts.some(p => !p.on && p.check?.check === "attack"));
  if (s) return { type: "use", actor, skill: ref(s.entry), part: s.parts.findIndex(p => !p.on && p.check?.check === "attack"), targets: [target] };
}

export function challengeFrom(w, actor, target) {
  const spell = w.state.actors[actor]?.build?.learned?.map(k => book.action(k)).find(s =>
    s?.parts.some(p => p.check?.check === "save" && p.at?.a === "creature"));
  if (spell) return { type:"use", actor, skill:ref(spell),
    part:spell.parts.findIndex(p => p.check?.check === "save" && p.at?.a === "creature"), targets:[target] };
}
export function provoke(w, hook, owner, other, terms=[]) {
  const self = [kit.me, kit.source, kit.bearer, kit.master];
  const by = self.includes(hook.by) || hook.by===kit.anyone && terms.some(t=>t.if==="withThis")
    ? owner : hook.by === kit.ally ? "c" : other;
  const target = (hook.to === kit.ally || hook.to === kit.other && by !== owner) && by !== "c" ? "c" :
    self.includes(hook.to) || by !== owner ? owner : other;
  const u = w.state.actors[by];
  if (!u) return;
  if (terms.some(t=>t.if==="blow" && t.is.includes("blow:opportunity"))) {
    const foe=w.state.actors[target];
    return {type:"move",actor:target,to:{x:foe.position.x+(target==="b"?1:-1),y:foe.position.y}};
  }
  const test = terms.find(t=>t.if==="test");
  const damage = terms.find(t=>t.if==="damage")?.is?.[0]?.split(":").at(-1);
  const fall = actor => ({type:"manual",actor,change:{op:"fall",feet:20}});
  const from=terms.filter(t=>t.if==="from").flatMap(t=>t.what);
  for (const k of from) {
    if (k === ref(kit.acts.attack)) return ordinary(w, by, target);
    const r=new Run(w);
    if (k.startsWith("spell:")) {
      const spell=book.of("spell",k);
      const provider=r.actors().find(a=>a.id!==target && book.ownedBy(a).includes(k));
      if (provider && spell?.parts[0]) {
        const cast=commandFor(w,spell.parts[0],provider.id);
        if (cast) return {...cast,targets:[target]};
      }
    }
    const source=sources(r,r.actor(by)).find(s=>s.entry && (ref(s.entry)===k || s.entry.act && ref(s.entry.act)===k));
    const choice=source?.parts.find(p=>!p.on && p.how!==kit.always);
    if (choice) {
      const command=commandFor(w,choice,by);
      if (command) return command;
    }
  }
  switch (hook.at) {
    case "triggered": {
      const live = w.state.active.find(a => book.action(a.ref)?.parts?.some(p => list(p.on).includes(hook)));
      if (live) return {type:"manual",actor:live.kind === "zone" ? by : live.bearer,change:{op:"trigger",key:live.key}};
      return;
    }
    case "fell": case "landed": return fall(by);
    case "save": case "saveMade": case "saveRolled": case "saveFailed": return challengeFrom(w, by === owner ? other : owner, by) ??
      {type:"manual",actor:by,change:{op:"check",save:test?.of?.[0]?.split(":").at(-1)??"dex",dc:14,targets:[by]}};
    case "cast": case "casted": case "healRolled": {
      const s = u.build?.learned.map(k => book.action(k)).find(t => t?.kind === "spell" && t.parts?.[0]?.how === kit.action);
      if (s) return commandFor(w, s.parts[0], by);
      return;
    }
    case "check": case "checkRolled": case "checkFailed": {
      const skill = test?.of?.find(k => k.startsWith("skill:"));
      const ability = test?.of?.find(k => k.startsWith("ability:"));
      const which = skill?.slice(6) ?? Object.values(kit.skills).find(s => ref(s.ability) === ability)?.id;
      if (which) return {type:"manual",actor:by,change:{op:"check",skill:which,dc:15,targets:[by]}};
      return {type:"manual",actor:by,change:{op:"check",skill:kit.skills.perception.id,dc:15,targets:[by]}};
    }
    case "time": {
      const after = hook.after;
      const factor = { rounds:0.1, minutes:1, hours:60, days:1440 }[after?.t];
      if (factor && typeof after.n === "number") return {type:"manual",actor:by,change:{op:"time",minutes:factor*after.n}};
      return;
    }
    case "touched": {
      const aim = w.state.actors[target]?.object ? "object" : "creature";
      const p = book.entries.find(e => e.from?.everyone && e.parts?.some(p => p.at?.a===aim && p.cost?.includes(kit.interaction)))
        ?.parts.find(p => p.at?.a===aim && p.cost?.includes(kit.interaction));
      const c = p && commandFor(w,p,by);
      return c && {...c,targets:[target]};
    }
    case "initiative": return { type: "start", actor: by };
    case "turnStart": case "turnEnd": return { type: "next", actor: w.state.clock.current };
    case "longRest": case "shortRest": case "dawn":
      return { type: "rest", actor: by, rest: hook.at.replace("Rest", "") };
    case "hurt": case "dropped": case "died": case "instantDeath":
      return { type: "manual", actor: by, change: { op: "damage", damageType: damage ?? kit.slashing.id,
        n: hook.at === "hurt" ? 3 : hook.at === "dropped" ? u.hp : u.hp + u.maxHp } };
    case "healed": return { type: "manual", actor: by, change: { op: "heal", n: 4 } };
    case "applying": case "applied":
      if (hook.what?.kind === "effect") return { type: "manual", actor: by, change: { op: "apply", ref: ref(hook.what) } };
      return;
    case "ended": case "ending":
      const active = w.state.active.find(a => (!hook.what || a.ref === ref(hook.what)) && (a.bearer === by || a.source === by));
      if (active) return { type: "manual", actor: active.source, change: { op: "remove", key: active.key } };
      return;
    case "entersReach": case "near":
      return { type: "move", actor: by, to: { x: u.position.x + (by === "a" ? 1 : -1), y: u.position.y } };
    case "moved": case "leavesRadius": case "leavesReach": case "moveStart": case "moveEnd": case "entered": case "left":
      return { type: "move", actor: by, to: { x: u.position.x + (by === "a" ? -1 : 1), y: u.position.y } };
    case "declare": case "acted": case "used": case "spent":
      if (hook.what && hook.what !== kit.acts.attack) {
        const entry = book.entries.find(e => e === hook.what || e.act === hook.what);
        if (entry?.parts?.length) return commandFor(w, entry.parts[0], by);
      }
      return ordinary(w, by, target);
    case "attackNext": case "attack": case "hit": case "miss": case "struck":
    case "damageRolled": case "attackRolled": case "targeted": case "hurtBy": case "taken": {
      if (terms.some(t=>t.if==="falling")) return fall(target);
      if (terms.some(t=>t.if==="blow" && t.is.includes("blow:unarmed")) && !u.npc)
        return {type:"attack",actor:by,weapon:kit.acts.unarmedStrike.id,targets:[target]};
      if (terms.some(t=>t.if==="spell" || t.if==="blow" && t.is.includes("blow:spell")) || damage && by===owner) {
        const s = u.build?.learned.map(k => book.action(k)).find(t => t?.kind==="spell" && t.parts?.[0]?.how===kit.action);
        if (s) return commandFor(w,s.parts[0],by);
      }
      if (["damageRolled","taken"].includes(hook.at) && damage && !terms.some(t=>t.if==="spell" || t.if==="blow"))
        return {type:"manual",actor:target,change:{op:"damage",n:3,damageType:damage}};
      return ordinary(w, by, target);
    }
  }
}

export function hookOf(job) {
  const p = nodes.get(job.plan);
  return list(p?.on)[rows.get(job.plan)?.inputs[job.input]?.trigger];
}
