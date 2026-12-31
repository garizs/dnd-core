// Малые обстановки строятся из источников выдачи, условий, прицела и экипировки.
import { readFileSync } from "node:fs";
import { actor, gearOf, ownItems, ammoType, arena, at, book, copy, kit, list, load, Run, loadout, monster, ref, widthOf } from "./core.mjs";
import { classes, spells, itemRules } from "./owners.mjs";
import { constraints, nodes, rows } from "./paths.mjs";
const { seed } = await load("engine/frame");
const { spellMatches } = await load("engine/conditions");

const equipment = JSON.parse(readFileSync(new URL("../../../dnd-sheet/src/data/gen/equipment.json", import.meta.url)));
const weapons = equipment.filter(e => e.weapon && /^\d+d\d+$/.test(e.weapon.dice));
const itemName = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const bare = v => v?.slice(v.indexOf(":") + 1);
const given = new Set(book.entries.flatMap(e => [...e.gives ?? [], ...e.variants?.flatMap(v => v.gives ?? []) ?? []]).map(g => ref(g.what)));
export const spellList = [...book.entries].filter(t => t.kind === "spell" && t.level <= 6);

const abilities = { str: 14, dex: 14, con: 13, int: 14, wis: 14, cha: 14 };
function gear(terms, mode, owner, trained) {
  const arms = terms.filter(t => t.if === "arm").flatMap(t => t.has).map(bare);
  const blows = terms.filter(t => t.if === "blow").flatMap(t => t.is).map(bare);
  const holds = terms.filter(t => t.if === "holds").flatMap(t => list(t.what));
  const worn = terms.filter(t => t.if === "wears").flatMap(t => list(t.what)).map(bare);
  const damage = terms.filter(t => t.if === "damage").flatMap(t => t.is).map(bare);
  const forbidden = terms.filter(t => t.not?.if === "arm").flatMap(t => t.not.has.map(bare));
  const group = blows.find(t => t === "martial" || t === "simple");
  const shield = worn.includes("shield") || holds.includes("armor:shield") || terms.some(t => t.if === "shield");
  if (blows.includes("ranged") || blows.includes("rangedWeapon")) mode = "ranged";
  const match = e => (!mode || e.weapon.range === mode) && (!shield || !e.weapon.props.includes("two-handed"));
  const allowed = weapons.filter(e => (!group || e.weapon.cat === group) &&
    !e.weapon.props.some(p => forbidden.includes(itemName(p))) && (!shield || !e.weapon.props.includes("two-handed")));
  const explicit = e => arms.includes(e.id) || holds.includes("weapon:" + e.id);
  const property = e => e.weapon.props.some(p => arms.includes(itemName(p)) || holds.includes("prop:" + itemName(p)));
  const preferred = allowed.find(explicit) ?? allowed.filter(match).find(property) ?? allowed.find(property) ??
    allowed.find(e => match(e) && damage.includes(e.weapon.type)) ??
    (group && allowed.find(match)) ?? undefined;
  const fallback = mode === "ranged" ? kit.weapons.shortbow : kit.weapons.dagger;
  const base = preferred ?? weapons.find(e => e.id === fallback.id);
  const equipped = (baseId, uid = baseId) => ({ uid: owner + "/" + uid, baseId, qty: 1, equipped: true });
  const pack = [{ ...equipped(base.id), stats: { magical: blows.includes("magical") } }];
  if (ammoType[base.id]) pack.push({ ...equipped(ammoType[base.id]), qty: 20, equipped: false });
  const armor = equipment.find(e => e.armor && e.armor.cat !== "shield" && (worn.includes("any") || worn.includes(e.armor.cat) || worn.includes(e.id)));
  if (armor) pack.push(equipped(armor.id));
  if (shield) pack.push(equipped(kit.armorKinds.shield.id));
  else if (arms.includes("light") && holds.includes("prop:light") || arms.includes("offhand") || blows.includes("offhand")) pack.push({ ...equipped(base.id, "other"), offHand: true });
  // Инструмент должен занять настоящую свободную руку. Вещи из
  // профиля проходят через тот же импорт, что и на листе героя.
  for (const t of terms) {
    if (!["holds","carries"].includes(t.if)) continue;
    const tool = list(t.what).find(k => k.startsWith("tool:"));
    if (!tool) continue;
    const present = pack.find(i => i.baseId === bare(tool));
    const inHand = t.if === "holds";
    if (present) present.equipped ||= inHand;
    else pack.unshift({ ...equipped(bare(tool)), equipped:inHand });
  }
  const items = gearOf(pack, owner, abilities, trained);
  // Вещь умения владелец получает сам. Здесь только то, что в игре даёт мастер.
  for (const term of terms) {
    if (!["holds", "carries", "wears"].includes(term.if)) continue;
    for (const key of list(term.what).filter(t => t.startsWith("item:"))) if (!given.has(key) && !items.some(i => i.ref === key)) {
      items.push({ ref: key, id: bare(key), kind: "item", name: book.get(key).name, count: 1,
        held: term.if === "holds", worn: term.if === "wears" });
    }
  }
  return items;
}
function chooseForGrowth(entry, terms, build, variant) {
  for (const pick of entry?.choose ?? []) {
    if (pick.kept !== "level") continue;
    const key = ref(pick);
    const preferred = terms.find(t => t.if === "picked" && t.choice === key)?.option?.[0];
    const f = pick.spells;
    let options = pick.from.map(ref);
    if (f) {
      const cls = f.cls?.kind === "choice" ? bare(build.choices[ref(f.cls)]?.[0]) : f.cls?.id;
      options = spellList.filter(s => (!cls || spells.get(s.id).classes.includes(cls)) &&
        (!f.cantrip || !s.level) && (!f.school || list(f.school).includes(s.school)) && (!f.ritual || s.ritual) &&
        (!(typeof f.minLevel === "number") || s.level >= f.minLevel) &&
        (!(typeof f.maxLevel === "number") || s.level <= f.maxLevel) &&
        (!f.attack || s.parts.some(p => p.check?.check === "attack"))).map(ref);
    }
    const denied = pick.except?.flatMap(c => build.choices[ref(c)] ?? []) ?? [];
    options = options.filter(x => !denied.includes(x));
    if (!options.length) continue;
    const start = preferred && options.includes(preferred) ? options.indexOf(preferred) : variant % options.length;
    const selected = [...options.slice(start), ...options.slice(0, start)].slice(0, typeof pick.count === "number" ? pick.count : 1);
    build.choices[key] = selected;
  }
}

export function adventurer(id, pos, route, entry, { level, variant = 0, terms = [], mode, spellsKnown = [] } = {}) {
  const wantsSpell = route.feat && (terms.some(t => t.if === "spell") || JSON.stringify(entry?.parts ?? []).includes('"c":"slot"'));
  const cls = route.cls ?? (wantsSpell ? kit.wizard.id : kit.fighter.id), data = classes.get(cls);
  level ??= Math.max(route.min ?? 1, route.feat ? 4 : 1);
  const selected = [...route.path ?? []];
  if (route.selected && entry) selected.push(typeof route.selected === "string" ? route.selected : entry.id);
  const build = { classes: { [cls]: level }, subclasses: route.sub ? [route.sub] : [],
    selected, choices: {}, feats: route.feat ? [route.feat] : [], race: route.race,
    ancestry: route.subrace ? [route.subrace] : [], learned: [...spellsKnown] };
  for (const requirement of route.requirements ?? []) {
    if (requirement.spell) build.learned.push(requirement.spell);
    if (requirement.feature) build.selected.push(requirement.feature);
  }
  if (entry?.kind === "spell") {
    build.learned.push(ref(entry));
    if (route.choice) build.choices[route.choice] = [ref(entry)];
  }
  chooseForGrowth(entry, terms, build, variant);
  const slotCounts = data.levels[level - 1].spell?.slots ?? [];
  const slots = Object.fromEntries(slotCounts.flatMap((n, i) => n ? [[i + 1, n]] : []));
  const trained = [...data.profs, ...data.saves.map(x => "save:" + x)];
  const pactLevel = cls === kit.warlock.id && Number(Object.keys(slots)[0]);
  const pact = pactLevel && { level: pactLevel, max: slots[pactLevel], left: slots[pactLevel] };
  // Характеристики и текущие хиты здесь входные данные арены.
  const unit = actor(id, { level, build, hitDie:data.hitDie, side: id, position: pos, casting: data.casting?.ability,
    scores: { ...abilities }, trained, hp: 28, maxHp: 60, slots: pact ? {} : slots, ...(pact ? { pact } : {}),
    items: gear(terms, mode, id, trained), inventoryKnown: true });
  ownItems(unit, book);
  return unit;
}

export function mob(id, position, route) {
  const template = book.creatures.get("creature:" + route.mob);
  const u = monster(template, id, id, position);
  if (route.loadouts?.length) u.items = loadout(template.card, id, route.loadouts[0]);
  return u;
}
export function entryOf(job) {
  return book.action(rows.get(job.plan)?.owner.ref ?? job.ref);
}
export function materials(spell, a, b) {
  if (!spell?.material) return;
  function add(m, unit) {
    const key = list(m.what)[0];
    if (key?.kind === "blow") return;
    const id = unit.id + "/material/" + unit.items.length;
    unit.items.push({ id, ref: key && ref(key), kind: "item", name: key?.name ?? "Компонент", gold: m.gold,
      materials: [ref(spell)], count: typeof m.count === "number" ? m.count : 1, worn: !!m.worn });
  }
  for (const m of [spell.material, ...spell.material.also ?? []]) {
    if (m.worn) m.worn.forEach(r => add(m, r === kit.me ? a : b)); else add(m, a);
  }
}
// Носитель повода. Если нужен спасбросок или чужое заклинание, подбираем
// из списков класса реальное доступное заклинание с разрешённым прицелом.
const challenges = spellList.flatMap(s => s.use === "fight" && s.level <= 1 && !s.material ?
  s.parts.flatMap((p, part) => !p.on && p.how === kit.action && p.at?.a === "creature"
    && p.at.range !== "touch" && !p.at.if?.length && p.check?.check === "save" ? [{ s, part, p }] : []) : []);
export const clsFor = s => spells.get(s.id).classes.find(cls => classes.get(cls)?.levels.some(l => l.spell?.slots[0]));
export function challenge(p, terms = []) {
  const tests = [...terms, ...(p?.mods ?? []).flatMap(m => m.if ?? [])];
  const save = tests.find(c => c.if === "test" && c.is === "save");
  const damage = tests.find(c => c.if === "damage");
  const filtered = challenges.filter(({s, p}) => clsFor(s) &&
    (!save?.of?.length || save.of.some(t => bare(typeof t === "string" ? t : ref(t)) === p.check.ability.id)) &&
    (!damage || p.do?.some(d => d.do === "damage" && damage.is.includes("damage:" + d.type.id))));
  return filtered[0] ?? challenges.find(({s}) => clsFor(s));
}
const simple = (id, pos) => actor(id, { position: pos, hp: 18, maxHp: 60, items: gear([], 'melee', id, ['simple-weapons']) });

export function prepare(job, variant = 0) {
  const owner = job.owner, p = rows.get(job.plan), entry = entryOf(job);
  const input = p?.inputs[job.input], alt = input?.alternatives[job.alternative];
  const route = [...job.via ?? [], job.plan].map(k => rows.get(k)).filter(Boolean);
  const path = route.filter(t => t.owner.ref === p.owner.ref);
  const root = path[0] ?? route[0];
  // У чудовища выбор действия уже раскрывает конкретное заклинание.
  // Подбираем окружение по его прицелу, а не по пустой внешней обёртке.
  const outer = nodes.get(root?.key);
  const cast = owner.mob && outer?.do?.length === 1 && outer.do[0].do === "again" &&
    outer.do[0].free && outer.do[0].what.length === 1 && outer.do[0].what[0].kind === "spell" && outer.do[0].what[0];
  const base = cast?.parts?.[0] ?? outer;
  const top = root?.inputs[0]?.alternatives[0];
  const terms = [...route.slice(0,-1).flatMap(t => t.inputs[0]?.alternatives[0]?.terms ?? []), ...alt?.terms ?? []];
  const desired = nodes.get(job.plan);
  if (cast && base.at?.if) for (const c of base.at.if) {
    if (c.if==="hp" || c.if==="hpUpTo" || c.if==="dead") terms.push({...c,who:"role:target"});
  }
  // У пассивного влияния фильтр часто стоит у самой поправки.
  const mods = desired?.mods ?? (desired?.m ? [desired] : []);
  for (const m of mods) for (const c of m.if ?? []) {
    if (c.if==="arm") terms.push({if:c.if,has:c.has.map(ref)});
    if (c.if==="blow") terms.push({if:c.if,is:c.is.map(ref)});
    if (c.if==="wears") terms.push({if:c.if,what:c.what.map(ref)});
    if (c.if==="holds") terms.push({if:c.if,what:c.what.map(ref)});
  }
  const blows = terms.filter(t => t.if === "blow").flatMap(t => t.is).map(bare);
  const explicitArms = terms.filter(t => t.if === "arm").flatMap(t => t.has.map(bare));
  const bow = weapons.some(e => explicitArms.includes(e.id) && e.weapon.range === "ranged");
  const mode = base?.check?.mode ?? (blows.includes("ranged") || blows.includes("rangedWeapon") || bow ||
    terms.some(t => t.if === "uses" && t.ability === "ability:dex") || variant === 2 && !blows.includes("melee") ? "ranged" : "melee");
  const level = Math.min(12, Math.max(job.minLevel ?? owner.min ?? 1, owner.feat ? 4 : 1, variant ? 12 : 1));
  const a = owner.mob ? mob("a", at(0), owner) : adventurer("a", at(0), owner, entry, { variant, level, terms, mode });
  if (owner.item) {
    const i = itemRules[owner.item];
    const baseId = i.base?.id ?? (i.weapon || i.place === "hand" && entry.parts.some(p => p.on || p.do?.some(s => s.do === "apply"))
      ? kit.weapons.longsword.id : i.ac ? kit.armors.leatherArmor.id : undefined);
    const pack = [{ uid: "a/special", baseId, magicId: i.id, qty: 1, equipped: true, attuned: i.attune }];
    a.items = gearOf(pack, a.id, a.scores, a.trained);
  }
  const who = root?.target?.who ?? (base?.at?.who && ref(base.at.who));
  const x = widthOf(a.size);
  const aim = base?.at?.a === "either" ? base.at.of[(p === root ? input?.aim : 0) ?? 0] ?? base.at.of[0] : base?.at;
  const near = aim?.range === "touch" || aim?.range === 5 || aim?.a === "around" || mode === "melee";
  const travel = terms.find(t => t.if === "moved")?.min;
  const eventFrom = list(nodes.get(job.plan)?.on)[input?.trigger];
  const offset = typeof travel === "number" ? Math.ceil(travel / 5) : ["entersReach","near"].includes(eventFrom?.at) ? 1 : near ? 0 : 2;
  const pos = at(x + offset);
  const sample = alt?.sample?.target ?? alt?.sample?.victim ?? alt?.sample?.actor ?? top?.sample?.target;
  const species = sample?.first[variant % sample?.first.length];
  let b = species ? mob("b", pos, { mob: species }) : simple("b", pos);
  const requested = nodes.get(job.plan);
  const event = list(requested?.on)[input?.trigger];
  const guardTerms = requested?.if ?? [];
  const magical = guardTerms.some(t => t.if === "spell") || event && ["save","saveMade","saveFailed","saveRolled","cast","casted"].includes(event.at) ||
    requested?.mods?.some(m => m.if?.some(c => c.if === "test" && c.is === "save"));
  if (requested?.m === "guard") {
    const attack = guardTerms.filter(c => c.if === "blow").map(c => ({ if: "blow", is: c.is.map(ref) }));
    b.items = gear(attack, mode, b.id, ["simple-weapons"]);
    if (guardTerms.some(c => c.if === "isGood")) b.alignment = "good";
  }
  if (magical && !species) {
    const ch = challenge(requested, terms);
    if (ch) b = adventurer("b", pos, {cls: clsFor(ch.s)}, ch.s, {level: 3});
  }
  const fromSpell=terms.filter(t=>t.if==="from").flatMap(t=>t.what).map(k=>book.of("spell",k))
    .find(s=>s && s.use!=="text" && s.level<=6 && spells.has(s.id) && clsFor(s));
  if (fromSpell && event?.by===kit.me && a.build && spells.get(fromSpell.id).classes.some(cls=>a.build.classes[cls]) &&
      !a.build.learned.includes(ref(fromSpell))) {
    a.build.learned.unshift(ref(fromSpell));
    materials(fromSpell,a,b);
  }
  if(fromSpell && !species && event && ![kit.me,kit.bearer,kit.source].includes(event.by)) {
    b=adventurer("b",pos,{cls:clsFor(fromSpell)},fromSpell,{level:12});
    materials(fromSpell,b,a);
  }
  const pathTerms = constraints.get(alt) ?? [];
  for (const { c, neg } of pathTerms) if (!neg && c.if === "picked" && a.build && c.choice.kept === "level") {
    const options = c.option.filter(o => c.choice.from.includes(o));
    if (options.length) a.build.choices[ref(c.choice)] = [ref(options[variant%options.length])];
  }
  const filters = pathTerms.filter(t => t.c.if === "spell");
  const needed = terms.find(t => t.if === "damage")?.is;
  const spellEvent = (filters.length || needed || blows.includes("spell")) && event?.by === kit.me;
  const casting = [event, ...list(base?.on)].find(t => ["cast","casted","healRolled","spellAttack"].includes(t?.at))
    ?? (spellEvent ? event : undefined);
  if (casting?.by === kit.me && a.build) {
    const f = seed(new Run(arena(book,[a]),{},true),a.id);
    const candidates = spellList.filter(s => s.use === "fight" && !s.material && s.parts.length &&
      s.parts[0].how === kit.action && (s.level === 0 || a.slots[s.level] || a.pact?.level >= s.level) &&
      spells.get(s.id)?.classes.some(cls => a.build.classes[cls]) && filters.every(t => spellMatches(f,s,t.c.is,s.level) !== t.neg) &&
      (!needed || s.parts.some(p => p.do?.some(d=>d.do==="damage" && typeof d.type!=="string" && needed.includes(ref(d.type))))) &&
      (!(casting.at === "damageRolled" && !needed) || spellMatches(f,s,{damage:"any"},s.level)) &&
      (casting.at !== "healRolled" || s.parts.some(p => p.do?.some(d => d.do === "heal"))));
    const choice = candidates.find(s => s.level && s.parts[0].at?.a === "creature") ?? candidates[0];
    if (choice) a.build.learned.unshift(ref(choice));
  }
  // Для ответа по удару подбираем оружие нападающего.
  const attackEvent = ["attack","attackRolled","targeted","hit","miss","damageRolled","struck"].includes(event?.at);
  if (attackEvent && event.by !== kit.me && !b.species && !b.object) {
    b.items = gear(terms,mode,b.id,b.trained);
    if (b.items.some(i=>i.weapon?.mode==="melee")) b.position=at(x);
  }
  const ally = simple("c", at(x - 1, -1));
  ally.side = a.side;
  if (who === "side:ally" || who === "side:friends" || terms.some(t => t.if === "side" && t.is === "side:ally")) b.side = a.side;
  if (terms.some(t => t.if === "mode" && t.is === "advantage")) {
    if (event?.by === kit.me || !event) a.hiddenFrom = ["b"];
    else b.hiddenFrom = ["a"];
  }
  if (aim?.a === "object" && ["weapon","shield","armor","ammo","focus"].includes(aim.what)) {
    // Доспех или клинок из описи, без второго участника с тем же номером.
    if (aim.what==="shield" || aim.what==="armor") {
      const e = equipment.find(e=>e.armor && (e.armor.cat==="shield")===(aim.what==="shield"));
      if (e && !a.items.some(i=>i.baseId===e.id))
        a.items.push(...gearOf([{uid:"a/protection",baseId:e.id,qty:1,equipped:true}],a.id,a.scores,a.trained));
    }
  } else if (aim?.a === "object") {
    if (aim.what === "corpse") { b.dead = true; b.hp = 0; b.diedAt = 0; }
    else {
      b.object = true;
      b.items = [];
      b.size = "tiny";
      b.weight = typeof aim.minWeight === "number" ? aim.minWeight : 1;
      b.flags = [aim.material, typeof aim.what === "string" && aim.what, ...["closed", "open", "empty", "burning"].filter(k => aim[k])].filter(Boolean);
      // Один номер у вещи в описи и у её представления на поле. Учитываем
      // цену, профиль оружия и наличие в руке заклинателя до выбора цели.
      const kind = typeof aim.what === "string" ? aim.what : aim.what?.kind;
      if (aim.minGold || ["gem","crystal","armor","shield","weapon"].includes(kind)) {
        let item = kind === "weapon" ? a.items.find(i => i.weapon) : undefined;
        if (kind === "armor" || kind === "shield") {
          const e = equipment.find(e => e.armor && (kind === "shield") === (e.armor.cat === "shield"));
          if (e) item = gearOf([{uid:b.id,baseId:e.id,qty:1,equipped:true}],a.id,a.scores,a.trained)[0];
        }
        item ??= { count:1, name:aim.what?.name ?? kind ?? "Компонент", kind:kind ?? "item",
          ref:typeof aim.what === "object" ? ref(aim.what) : undefined };
        item.id = b.id;
        if (item.weapon) item.weapon.id = b.id;
        if (aim.minGold) item.gold = aim.minGold;
        if (!a.items.includes(item)) a.items.push(item);
      }
    }
  }
  if (!species && !b.object && !b.build && job.via?.length) {
    // У мага должна быть возможность дожить до повторного спасброска.
    b.hp = b.maxHp;
    if (eventFrom && nodes.get(job.plan)?.check?.check === "save" && !nodes.get(job.plan).do?.length)
      Object.assign(b.scores, { str:18, dex:18, con:18, int:16, wis:18, cha:18 });
  }
  if (event?.at==="dropped" && event.by===kit.me) a.hp = 1;
  if (event?.by === kit.anyone && event.to === kit.other && !species) b.position = at(x, -1);
  const ground = new Set(["ground", "outdoors", "horizontal"]);
  for (const t of terms) {
    const actor = !t.who || t.who === "role:me" || t.who === "role:source" ? a : b;
    if (t.if === "hpUpTo" && typeof t.n==="number") actor.hp=Math.min(actor.hp,t.n);
    if (t.not?.if === "hasReaction") actor.turn.reaction=0;
    if (t.if === "underwater") ground.add("water");
    if (t.if === "nearGround") ground.add(t.is);
    if (t.if === "speedZero" && !actor.species) actor.speed = { walk: 0 };
    if (t.if === "hidden") actor.hiddenFrom = [actor === a ? "b" : "a"];
    if (t.if === "surprised" || t.if==="wasSurprised") actor.turn.surprised = true;
    if (t.if === "airborne") actor.position.z = 10;
    if (t.if === "inWater") ground.add("water");
    if (t.if === "isTree") ground.add("tree");
    if (t.if === "plane" && t.is !== "native") actor.plane = t.is;
    if (["isWeapon","isArmor","isShield"].includes(t.if)) (actor.flags ??= []).push(t.if.slice(2).toLowerCase());
    if (["falling","flammable","underwater","inorganic","suppressed","encumbered","buried","approaching","madeOfForce","againstWind","anchored","coveredObject","violentlyKilled"].includes(t.if))
      (actor.flags ??= []).push(t.if);
    if (t.if === "hasLanguage" || t.if === "understands") {
      a.languages ??= ["Общий"];
      b.languages = [...a.languages];
    }
    if (t.if === "hp") actor.hp = t.at === "full" ? actor.maxHp : ["zero","dying"].includes(t.at) ? 0 : Math.min(3, actor.maxHp);
    if (t.if === "dead" || t.if === "diedWithin") Object.assign(actor, { hp: 0, dead: true, diedAt: 0 });
    if (["terrain","insideGround","nearGround","sameGround"].includes(t.if)) for (const item of list(t.of ?? t.is)) ground.add(item);
    if (t.if === "isObject") actor.object = true;
  }
  if (a.build && !a.languages) a.languages = ["Общий"];
  if (!b.species && !b.object && !b.languages) b.languages = a.languages?.slice(0,1) ?? ["Общий"];
  const conditions = [];
  function add(c) {
    if (c.if === "all") c.of.forEach(add);
    else if (c.if === "any") add(c.of[variant % c.of.length]);
    else conditions.push(c);
  }
  for (const m of requested?.mods ?? (requested?.m ? [requested] : [])) (m.if ?? []).forEach(add);
  for (const c of conditions) {
    if (c.if === "relies") (a.flags ??= []).push("uses:" + c.is);
    if (c.if === "terrain" || c.if === "insideGround") for (const t of list(c.of ?? c.is)) ground.add(t);
    if (c.if === "picked" && a.build && c.choice.kept === "level") a.build.choices[ref(c.choice)] = [ref(c.option[0])];
  }
  const light = [...terms, ...conditions].find(t => t.if === "light")?.is?.[0];
  materials(cast || entry, a, b);
  if (entry?.kind === "spell" && a.build && base?.do?.some(d => d.do === "when" &&
      d.then.some(t => t.do === "spell" && t.store) || d.do === "spell" && d.store)) {
    const held = spellList.find(s => s.level === 1 && !s.material && s.use === "fight" &&
      s.cast === kit.action && spells.get(s.id)?.classes.some(cls => a.build.classes[cls]) &&
      s.parts.some(p => p.at?.a === "creature" && p.at.who === kit.anyone && !p.at.count && !p.needs?.length));
    if (held) a.build.learned.push(ref(held));
  }
  const turn = event;
  const current = !job.via && !turn && magical ? "b" : !job.via && turn && (turn.by === kit.other || turn.by === kit.foe || turn.to === kit.me && turn.by !== kit.me) ? "b" : "a";
  const w = arena(book, copy([a, b, ally]), { terrain: () => [...ground], lighting: () => light ?? (variant === 1 ? "dim" : "bright") });
  w.state.clock.current = current;
  if (terms.some(t => t.if === "atNight")) w.state.clock.night = true;
  return w;
}
