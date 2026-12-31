import type { Cost } from "../skills/kit/index.js";
import { proficiencyBonus } from "../character.js";
import { heroLevelLimit, heroSpellLimit } from "../progression.js";
import { ABILITIES } from "../catalog.js";
import { type Book, ref } from "./book.js";
import { ownItems, gearOf, type GearInput, weaponDice } from "./gear.js";
import { entries } from "../skills/index.js";
import { alternateMagic, filePools, formerHealing, formerInventoryPools, itemCharges, partUses } from "../skills/heroes/grants.js";
import { growth, readGrowth, type Growth } from "./heroBuild.js";
import { readCreatedSlots } from "./heroSlots.js";
import { setHitDice } from "./heroDice.js";
export { heroHitDice } from "./heroDice.js";
import { health, physique } from "./heroHealth.js";
import { arena } from "./arena.js";
import { classes, features, subclasses, weaponData } from "./heroData.js";
import { predicted } from "./heroPredictions.js";
import type { Omen } from "../data/portent.js";
import { actor, own, type Actor, type Active, type Build, type MagicSource, type Point, type Scores } from "./world.js";

interface SpellNumber {
  check?: number; boosts?: {level:number;list:{id:string;on:string;plus?:number;type?:string;once?:true}[]}[];
  mod?: number; save?: { dc:number } | null;
  healing?: { level: number; plus: number; self?: number; highest?: true }[];
  id: string; level: number; classId: string; ability?: string; dc?: number; attack?: number | null;
  ritual?: boolean; ritualOnly?: boolean; resourceId?: string | null; fixedSlot?: number | null; card?: string;
}
interface Strike {
  id: string; toHit: number; damage: string; damageType?: string; ability?: string; name?: string;
  range?: { normal: number; long?: number }; reach?: number; base?: string; marks?: string[];
  magical?: boolean; offHand?: boolean; twoHanded?: boolean; unarmed?: boolean; spell?: boolean; during?: string; card?: string;
}
interface Supply { portents?: Omen[]; foretold?: true; id: string; used: number; max: number; reset: "short" | "long"; copy?: string; unlimited?: boolean }
export interface HeroNumbers {
  name: string; characterId: string; level: number; size?: string; speed: number; travel?: { walk: number; speeds?: Scores }; ac: number; bare?: number; initiative: number;
  hp: { current: number; max: number; temp: number }; deathSaves?: { ok: number; fail: number; stable?: boolean };
  slots: { max: number[]; used: number[] }; pact: { level: number; max: number; used: number } | null;
  spells: SpellNumber[]; concentration: { id: string; slot: number } | null;
  checks: Scores; skills: Scores; saves: Scores; deathSave?: number; mods?: Scores; trained?: string[]; darkvision?: number;
  attacksPerAction?: number; resources: Supply[]; attacks: Strike[]; abilities: { id: string; key?: string; cost?: unknown; made?: { level:number }; wild?: { level:number }; channel?:number }[]; inventory?: GearInput[];
}
export interface HeroContext { character?: unknown; position?: Point; side?: string; player?: string }

export function canJoin(p: Pick<HeroNumbers, "level" | "spells" | "slots" | "pact">): boolean {
  return p.level >= 1 && p.level <= heroLevelLimit && p.spells.every(s => s.level <= heroSpellLimit) &&
    p.slots.max.slice(heroSpellLimit).every(n => !n) && (p.pact?.level ?? 0) <= heroSpellLimit;
}

export { partUses };
const chargePrefix = "gear:charges:";
const ownUses = (costs?: readonly Cost[]): boolean => !!costs?.some(c => c.c === "uses" &&
  (c.renew === "long" || c.renew === "short") || c.c === "either" && c.of.some(ownUses));
function stockKey(id: string, s: Supply, book?: Book, actor?: Actor, old?: HeroNumbers["abilities"]) {
  // У копии без чисел персонажа прежняя кнопка могла называть свой
  // запас отдельно. Сопоставляем его с фактической ценой одной записи.
  for (const card of old ?? []) {
    const cost = card.cost;
    if (!cost || typeof cost !== "object" || !("res" in cost) || cost.res !== s.id || !card.key) continue;
    const mapped = Object.values(partUses).find(v => v.split("/")[0] === card.key);
    if (mapped) return "uses:" + id + "/skill:" + mapped;
  }
  // В v1 на каждое заклинание черты собственный счётчик. Связь с
  // конкретной частью восстанавливаем по её выбору и цене (TCE 79).
  if (s.id.startsWith("feat:")) {
    const [,owner,spellId] = s.id.split(":");
    const entry = entries.find(e => e.kind === "skill" && e.id === owner);
    for (const [i,p] of entry && "parts" in entry ? entry.parts.entries() : []) {
      const match = p.do?.some(step => step.do === "again" && step.what.some(to =>
        "kind" in to && (to.kind === "choice" ? actor?.build?.choices?.[ref(to)]?.includes("spell:" + spellId)
          : to.kind === "spell" && to.id === spellId)));
      if (!match) continue;
      if (ownUses(p.cost)) return "uses:" + id + "/skill:" + owner + "/" + i;
      for (const c of p.cost ?? []) if (c.c === "spend") return ref(c.from.sharedWith ?? c.from);
    }
  }
  if (s.id.startsWith(chargePrefix)) return s.id.slice(chargePrefix.length) + "/" + ref(itemCharges);
  const part = own(partUses, s.id);
  if (part) return "uses:" + id + "/skill:" + part;
  if (s.id.startsWith("act:")) {
    const [owner, index] = s.id.slice(4).replace(/^(feat|trait):/, "").split("#");
    return "uses:" + id + "/skill:" + owner + "/" + (index ?? "0");
  }
  const key = "uses:" + id + "/skill:" + s.id + "/0";
  const skill = book?.of("skill", "skill:" + s.id);
  if (actor?.stock[key] || skill && !("variants" in skill) && ownUses(skill.cost ?? skill.parts[0]?.cost)) return key;
  const pool = own(filePools, s.id);
  return (s.copy ? s.copy + "/" : "") + (pool ? ref(pool) : "pool:" + s.id);
}
function spellSources(book: Book, owner: string, stock: Supply[], spells: SpellNumber[], build: Build, character?: Growth) {
  const fixed = !character;
  const magic: Record<string, MagicSource[]> = {};
  const prepared = new Set<string>(), learned = new Set<string>();
  for (const s of spells) {
    const k = "spell:" + s.id, entry = book.of("spell", k);
    if (!entry || entry.level > heroSpellLimit || s.level !== entry.level || s.card) continue;
    const ability = s.ability ?? own(classes, s.classId)?.ability ?? build.subclasses?.map(id => own(subclasses, id)?.ability).find(Boolean);
    if (!ability) continue;
    const src: MagicSource = { id: s.classId, cls: s.classId, ability };
    if (s.resourceId) {
      const pool = stock.find(row => row.id === s.resourceId);
      const slot = s.fixedSlot ?? entry.level;
      if (!fixed || !pool || !Number.isInteger(slot) || slot < entry.level || slot > heroSpellLimit) continue;
      src.id += ":" + s.resourceId;
      src.stock = stockKey(owner, pool, book);
      src.fixedSlot = slot;
    }
    if (fixed) { src.mod = s.mod; src.dc = s.dc ?? s.save?.dc; src.hit = s.attack ?? undefined; }
    if (build.spellbook?.includes(k) && s.level > 0) { prepared.add(k); src.prepared = true; }
    else learned.add(k);
    const rite = s.ritual && entry.ritual && !s.resourceId && entry.level > 0;
    if (rite) (magic[k] ??= []).push({ ...src, id: src.id + ":ritual", prepared: true, free: true, ritual: true, fixedSlot: entry.level });
    if (s.ritualOnly) continue;
    (magic[k] ??= []).push(src);
    if (!character || s.resourceId || entry.level < 1) continue;
    for (const alt of alternateMagic) {
      const cls = character.classes.find(c=>c.classId===s.classId && c.subclassId===alt.sub.id);
      if (!cls || !build.selected?.includes(alt.grant.id)) continue;
      const gift = alt.grants.some((spell,i)=>{
        if (entry.level !== spell.level || cls.level < 2*entry.level-1) return false;
        const key = alt.source.id+"#"+i;
        const chosen = own(character.choices,key)?.[0];
        return chosen === entry.id && alt.schools.some(x=>x.id===entry.school.id) || spell.id===entry.id;
      });
      if (gift) magic[k]!.push({ ...src, id:src.id+":"+alt.grant.id, via:ref(alt.grant), fixedSlot:entry.level });
    }
  }
  // Без указанного источника берётся первый, и это обычное накладывание.
  for (const list of Object.values(magic)) list.sort((a, b) => Number(!!a.ritual) - Number(!!b.ritual));
  build.learned = [...learned]; build.prepared = [...prepared];
  return magic;
}
function formerAttacks(a: Actor, attacks: Strike[]) {
  for (const t of attacks) {
    if (t.card || t.spell || t.during) continue;
    const ranged = !!t.range && !t.reach;
    const ability = t.ability ?? (ranged ? "dex" : "str"), mod = Math.floor(((a.scores[ability] ?? 10) - 10) / 2);
    const { dice, flat } = weaponDice(t.damage.replace(/[кК]/g, "d").replaceAll("−", "-"));
    const name = t.name ?? t.id;
    const props = new Set([...(t.marks ?? []), ...(own(weaponData,t.base ?? "")?.props ?? [])]);
    // В карточках v1 без номера предмета есть только дальность. В таблице
    // PHB 149 всё дальнобойное оружие либо метательное, либо с боеприпасом.
    if (ranged && !t.base && !props.has("thrown")) props.add("ammunition");
    a.items.push({ kind: "weapon", id: t.id, owner: a.id, name, count: 1, held: true,
      ...(t.base ? { baseId:t.base, ref:"weapon:"+t.base } : {}), ...(t.magical && { magic:true }), weapon: {
      id: t.id, name, mode: ranged ? "ranged" : "melee", range: t.reach ?? t.range?.normal ?? 5,
      ...(t.range && (ranged ? {long: t.range.long} : {thrown:{normal:t.range.normal, long:t.range.long ?? null}})),
      proficient: false, ability, tags: [t.unarmed ? "unarmed" : "weapon", ranged ? "rangedWeapon" : "meleeWeapon",
        t.twoHanded ? "twoHanded" : "oneHanded", ...(t.base ? [t.base] : [])],
      props: [...props], dice, damage: t.damageType ?? "bludgeoning", flat: (flat ?? 0) - mod, hit: t.toHit - mod,
    } });
  }
}

/** Личный файл даёт постоянные решения. Свежие остатки, хиты и опись принадлежат профилю стола. */
// У v1 без полного персонажа были номера карточек, в том числе
// отдельные номера роста кости. В новой книге тот же ряд описан одной
// записью. Только однозначная замена того же класса и того же ряда.
function legacyKnown(book:Book, p:HeroNumbers, build:Build) {
  const known = new Set<string>(), levels:Scores = {};
  const family = (id:string) => id.replace(/-d[1-9][0-9]*$/, "");
  for (const card of p.abilities) {
    const id = (card.key ?? card.id).split("#")[0]!.replace(/^(skill|trait|feat):/, "");
    const old = own(features,id);
    let entry = book.of("skill", "skill:" + id);
    if (!entry && old && family(id) !== id && old.level <= p.level) {
      const related = Object.values(features).filter(v=>v.class===old.class && v.level <= old.level &&
        family(v.id)===family(id) && v.id!==family(v.id)).flatMap(v=>book.of("skill","skill:"+v.id)??[]);
      if (related.length===1) entry=related[0];
    }
    if (!entry || !("from" in entry) || "item" in entry.from) continue;
    known.add(ref(entry));
    const source=entry.from;
    if (!("cls" in source || "sub" in source)) continue;
    const cls="cls" in source ? source.cls.id : source.sub.of.id;
    if (old && old.class !== cls) continue;
    const atLeast=old?.level ?? source.level;
    const stated=card.made?.level ?? card.channel ?? card.wild?.level;
    const level=stated !== undefined && stated>=atLeast && stated<=p.level ? stated : atLeast;
    if(level<=p.level)levels[cls]=Math.max(level,levels[cls]??0);
  }
  // Достаточно для расчёта кубика уже выданной карточки. Дополнительные
  // умения при таком переносе не выдаём, даже когда известен уровень.
  if (Object.keys(levels).length) build.classFloor=levels;
  return [...known];
}
export function heroActor(book: Book, id: string, p: HeroNumbers, context: HeroContext = {}): Actor {
  const c = readGrowth(context.character, p.characterId, p.level), g = c && growth(book, c);
  const build: Build = g?.build ?? {};
  const scores = g?.scores ?? Object.fromEntries(ABILITIES.map(k => [k, 10 + 2 * (p.mods?.[k] ?? p.checks[k] ?? 0)]));
  const trained = g?.trained ?? [...(p.trained ?? [])];
  const known = g?.known ?? legacyKnown(book,p,build);
  if (!g) for (const { field, plusLevel, grant } of formerHealing) {
    const key = ref(grant);
    if (!known.includes(key) && p.spells.some(s => s.healing?.some(row =>
      row.level > 0 && row[field] === row.level + plusLevel))) known.push(key);
  }
  const magic = spellSources(book, id, p.resources, p.spells, build, c);
  const a = actor(id, { name: p.name, level: p.level, size: p.size ?? "medium", side: context.side ?? id, player: context.player,
    position: { ...(context.position ?? { x: 0, y: 0 }) }, hp: p.hp.current, maxHp: p.hp.max, temp: p.hp.temp,
    success: p.deathSaves?.ok ?? 0, failed: p.deathSaves?.fail ?? 0, stable: p.deathSaves?.stable, dead: p.deathSaves?.fail === 3,
    build, known, scores, trained, traits: { ...physique(build),
      ...(!g && { fixedArmor:1, ...(p.bare === undefined ? {} : { bare:p.bare }) }),
      ...(!g && p.attacksPerAction && { attacksPerAction: p.attacksPerAction }) }, exhaustion: c?.exhaustion, hpOverride: c?.hp.maxOverride ?? undefined, expertise: g?.expertise ?? [], languages: g?.languages, initiative: p.initiative,
    saves: g ? {} : { ...p.saves, ...(p.deathSave !== undefined && { death:p.deathSave }) }, skills: g ? {} : { ...p.skills }, ac: g ? undefined : p.ac,
    // Скорость листа уже урезана истощением и захватом. Базой служит та, что до них.
    speed: { ...(!g && p.travel?.speeds), walk: g?.speed ?? p.travel?.walk ?? p.speed }, senses: p.darkvision ? { darkvision: p.darkvision } : {},
    items: gearOf(p.inventory ?? [], id, scores, trained, c && { book, c }), inventoryKnown: !!p.inventory,
    hitDie: c && own(classes, c.classes[0]!.classId)?.die,
    diceLeft: p.level - Object.values(c?.hitDiceUsed ?? {}).reduce((n, v) => n + v, 0),
    magic, casting: Object.values(magic)[0]?.[0]?.ability,
  });
  // Профиль без книги роста мог хранить готовую проверку наложения и
  // прибавки по кругам. У уже выданных умений своя общая механика.
  if (!g) for (const s of p.spells) {
    if (s.check === undefined && !s.boosts?.length) continue;
    const key = "cast:"+s.id+":"+s.classId;
    if (s.check !== undefined) a.skills[key] = s.check;
    for (const step of s.boosts ?? []) {
      for (const x of step.list) {
        if (!x.plus || known.includes("skill:"+x.id) || x.on !== "check" && x.on !== "damage") continue;
        const suffix = x.on === "damage" ? ":damage:"+(x.type ?? "")+(x.once ? ":once" : "") : "";
        const at = key+":"+step.level+suffix;
        a.skills[at] = (a.skills[at] ?? 0) + x.plus;
      }
    }
  }
  ownItems(a, book);
  if (c) {
    const hp = health(arena(book, [a]), a, c);
    a.maxHp = hp.base;
    setHitDice(a, hp.hitDice);
  }
  if (!g && !a.items.some(i => i.weapon)) formerAttacks(a, p.attacks);
  p.slots.max.forEach((max, i) => { a.slotMax[i+1] = max; a.slots[i+1] = max - (p.slots.used[i] ?? 0); });
  readCreatedSlots(a, context.character);
  if (p.pact) a.pact = { level: p.pact.level, left: p.pact.max - p.pact.used, max: p.pact.max };
  for (const s of p.resources) {
    const key = stockKey(id, s, book, a, g ? undefined : p.abilities), pool = book.of("pool", key), previous = a.stock[key];
    const charge = s.id.startsWith(chargePrefix);
    a.stock[key] = { max: Math.max(previous?.max ?? 0, s.max), used: Math.max(previous?.used ?? 0, s.used),
      renew: charge ? itemCharges.renew : pool?.renew ?? s.reset };
  }
  // Файл v1 содержал предметы, а не счётчик. У каждого экземпляра
  // сохраняется собственный uid. Предел не растёт от лишней стопки.
  if (p.inventory) for (const { owner, pool } of formerInventoryPools) {
    if (!book.ownedBy(a).includes(ref(owner))) continue;
    const max = proficiencyBonus(a.level);
    const count = p.inventory.reduce((n,i)=>n+(i.uid.startsWith(owner.id+":") ? i.qty : 0),0);
    a.stock[ref(pool)] = {max, used:Math.max(0,max-count), renew:pool.renew};
  }
  // Обратимый снимок содержит только поля, переживающие сохранение JSON.
  return JSON.parse(JSON.stringify(a)) as Actor;
}

/** Не меняет снимок. Одинаковые экземпляры сверяются по uid, а не названию или положению в списке. */
export function heroAfter<P extends HeroNumbers>(p: P, a: Actor, active: readonly Active[]): P {
  const focus = a.focus && active.find(e => e.focus === a.focus && e.source === a.id && e.origin.startsWith("spell:"));
  const inventory = p.inventory?.flatMap(i => {
    const row = a.items.find(v => v.id === i.uid);
    return !row?.count ? [] : [{ ...i, qty: row.count, equipped: row.active ?? i.equipped, attuned: row.attuned ?? i.attuned }];
  });
  if (inventory) for (const row of a.items) {
    if (row.count > 0 && row.owner === a.id && (row.baseId || row.magicId) && !p.inventory?.some(i => i.uid === row.id))
      inventory.push({ uid: row.id, baseId: row.baseId ?? null, magicId: row.magicId ?? null, custom: null,
        qty: row.count, equipped: row.active ?? false, attuned: row.attuned ?? false });
  }
  if (inventory) for (const { owner, pool } of formerInventoryPools) {
    const stock = a.stock[ref(pool)];
    if (!stock) continue;
    const prefix = owner.id+":";
    const held = inventory.filter(i=>i.uid.startsWith(prefix));
    let diff = stock.max-stock.used-Math.min(stock.max,held.reduce((n,i)=>n+i.qty,0));
    for (const row of held) {
      if (diff >= 0) break;
      const n = Math.min(row.qty,-diff);
      diff += n;
      row.qty -= n;
      if (!row.qty) inventory.splice(inventory.indexOf(row),1);
    }
    if (diff > 0) {
      let no = 1;
      while (inventory.some(i=>i.uid===prefix+no)) no++;
      inventory.push({uid:prefix+no,qty:diff,baseId:null,magicId:null,custom:{name:owner.name},equipped:false,attuned:false});
    }
  }
  const max = Array.from({ length:Math.max(p.slots.max.length, ...Object.keys(a.slotMax).map(Number)) }, (_,i)=>a.slotMax[i+1] ?? 0);
  return { ...p, ...(inventory && { inventory }),
    slots: { max, used: max.map((n, i) => Math.max(0, n - (a.slots[i+1] ?? 0))) },
    pact: a.pact ? { level: a.pact.level, max: a.pact.max, used: a.pact.max - a.pact.left } : null,
    resources: p.resources.map(s => predicted(s,a,active) ?? ({ ...s, used: Math.min(s.max, a.stock[stockKey(a.id, s, undefined, a, a.build?.classes ? undefined : p.abilities)]?.used ?? s.used) })),
    concentration: focus ? { id: focus.origin.slice(6), slot: focus.slot } : null };
}
