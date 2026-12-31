import { action, buff, conditions, immuneDamage, weakTo, type Step, exhaustion, type Being, type Choice, type Effect, type Form, type Mod, type Part, type Pool, type Spell, type Skill_, type MobSkill, type Thing, type Zone } from "../skills/kit/index.js";
import { grants } from "../skills/heroes/grants.js";
import type { Actor, Body, Build, Id, Ref, Shapechange } from "./world.js";

export type Entry = Spell | Skill_ | MobSkill;
export type Action = Entry | Being | Effect | Form | Zone;
export const ref = (record: Pick<Thing, "kind" | "id">): Ref => record.kind + ":" + record.id;
export const same = (a?: Pick<Thing, "kind" | "id">, b?: Pick<Thing, "kind" | "id">) =>
  a !== undefined && b !== undefined && (a === b || (a.kind === b.kind && a.id === b.id));
export interface Template extends Body {
  card?: import("../skills/kit/index.js").MobCard;
  /** Книжное существо, с которого снята копия: нетронутые действия и особенности исполняются по его записям. */
  kin?: Ref;
  species: Ref; guards: readonly Mod[]; parts: readonly Part[]; slots?: Record<number, number>;
}
const none: ReadonlySet<unknown> = new Set();
export const tuneKey = (what: object) => "kind" in what && "id" in what ? what.kind + ":" + what.id : what;
type Node = Action | Choice | Pool;
/** Статический указатель. Ветки выбираются ссылками в записях. Номера служат только для переноса снимка. */
export class Book {
  private readonly index = new Map<Ref, Thing>();
  private readonly products = new WeakMap<object, Effect>();
  private readonly made = new Set<Ref>();
  product(step: Extract<Step, {do:"item"}>): Effect | undefined {
    return this.products.get(step) ?? this.base?.product(step);
  }
  /** Всё, что книга уже разобрала. Копия книжного существа ссылается на те же записи, второй раз их не обходим. */
  private readonly seen = new WeakSet<object>();
  private knows(value: object): boolean { return this.seen.has(value) || !!this.base?.knows(value); }
  isProduct(key: Ref): boolean { return this.made.has(key) || !!this.base?.isProduct(key); }
  readonly creatures = new Map<Ref, Template>();
  private readonly common: Ref[];
  readonly entries: readonly Entry[];
  /** Свои существа сцены дополняют готовую книгу, не меняя другие сцены. */
  extend(creatures: readonly Template[], nested: readonly Part[] = []): Book {
    return creatures.length || nested.length ? new Book(this.entries, creatures, this, nested) : this;
  }
  constructor(entries: readonly Entry[], creatures: readonly Template[] = [], private readonly base?: Book, nested: readonly Part[] = []) {
    this.entries = entries;
    this.common = base?.common ?? entries.filter(e => "from" in e && "everyone" in e.from).map(ref);
    const { seen } = this;
    const collect = (value: unknown, route = ""): void => {
      if (!value || typeof value !== "object" || seen.has(value) || base?.knows(value)) return;
      seen.add(value);
      if ("m" in value && value.m === "tune") {
        const { what, to } = value as Extract<Mod, { m: "tune" }>;
        for (const field of Object.keys(to)) this.fields.set(field, (this.fields.get(field) ?? new Set()).add(tuneKey(what)));
      }
      if ("kind" in value && "id" in value && "name" in value && typeof value.id === "string" && typeof value.kind === "string") {
        const key = ref({ kind: value.kind, id: value.id });
        route = key;
        if (!this.index.has(key) || "parts" in value || "variants" in value) this.index.set(key, value as Thing);
      }
      // При изготовлении предмета действия принадлежат именно тому
      // варианту, который выбрали (например, одному из шести эликсиров).
      if ("do" in value && value.do === "item") {
        const d = value as Extract<Step, {do:"item"}>;
        if (d.how === "make" && typeof d.what === "object" && (d.parts || d.also || d.body || d.lasts || d.ends)) {
          const product = buff({ id: "made/" + route, name: d.what.name, parts: d.parts, ends: d.ends, body: d.body,
            mods: [...d.also ?? [], ...d.body?.immune ? [immuneDamage(d.body.immune)] : [], ...d.body?.weak ? [weakTo(d.body.weak)] : []] });
          this.products.set(d, product);
          this.index.set(ref(product), product);
          this.made.add(ref(product));
        }
      }
      for (const [key,part] of Object.entries(value)) collect(part, route + "/" + key);
    };
    if (base) {
      for (const [id, t] of base.creatures) this.creatures.set(id, t);
    } else {
      collect(conditions);
      collect(exhaustion);
      collect(entries);
    }
    if (!base) for (const e of entries) if (!("variants" in e)) for (const m of e.parts.flatMap(p => p.mods ?? []))
      if (m.m === "tune" && m.to.parts && "kind" in m.what && m.what.kind === "effect") {
        const key = ref(m.what), list = this.extra.get(key) ?? [];
        list.push({ owner: ref(e), parts: m.to.parts });
        this.extra.set(key, list);
      }
    collect(nested);
    for (const card of creatures) {
      this.creatures.set(card.species, card);
      collect(card.parts);
      collect(card.guards);
      collect(card.card);
    }
  }
  get(key: Ref): Thing | undefined { return this.index.get(key) ?? this.base?.get(key); }
  of<K extends Node["kind"]>(kind: K, key: Ref): Extract<Node, { kind: K }> | undefined {
    const value = this.get(key);
    return value?.kind === kind ? value as Extract<Node, { kind: K }> : undefined;
  }
  private readonly fields = new Map<string, Set<unknown>>();
  /** Что вообще меняют настройкой этого поля. Обычное действие в неё не заглядывает. */
  tuned(field: string): ReadonlySet<unknown> { return this.fields.get(field) ?? this.base?.tuned(field) ?? none; }
  private readonly extra = new Map<Ref, { owner: Ref; parts: readonly Part[] }[]>();
  /** Действия, которыми другое умение дополняет этот эффект: модель доспеха, гости сосуда, защитная связь. */
  additions(key: Ref): readonly { owner: Ref; parts: readonly Part[] }[] {
    return this.extra.get(key) ?? this.base?.additions(key) ?? [];
  }
  action(key: Ref): Action | undefined {
    const value = this.get(key);
    return value && ("parts" in value || "variants" in value || value.kind === "being") ? value as Action : undefined;
  }
  private readonly byBuild = new Map<string, Ref[]>();
  owned(hero: Build): Ref[] {
    const signature = JSON.stringify(hero);
    const prev = this.byBuild.get(signature);
    if (prev) return prev.slice();
    const keys = new Set<Ref>();
    const selected = new Set(hero.selected ?? []), feats = new Set(hero.feats ?? []);
    const castable = new Set([...(hero.learned ?? []), ...(hero.prepared ?? [])]);
    for (const entry of this.entries) {
      if ("variants" in entry) continue;
      const key = ref(entry);
      if (hero.excluded?.includes(entry.id) || hero.excluded?.includes(key)) continue;
      if (entry.kind === "spell") {
        if (entry.level <= 6 && (castable.has(key) || castable.has(entry.id))) keys.add(key);
        continue;
      }
      const f = entry.from;
      if ("selected" in f && f.selected && !selected.has(key) && !selected.has(entry.id)) continue;
      if ("everyone" in f ||
          ("cls" in f && (hero.classes?.[f.cls.id] ?? 0) >= f.level) ||
          ("sub" in f && hero.subclasses?.includes(f.sub.id) && (hero.classes?.[f.sub.of.id] ?? 0) >= f.level) ||
          ("race" in f && f.race !== true && (hero.race === f.race.id || hero.ancestry?.includes(f.race.id))) ||
          ("feat" in f && (feats.has(f.feat === true ? entry.id : f.feat) || selected.has(key) || selected.has(entry.id))) ||
          ("race" in f && f.race === true && (selected.has(key) || selected.has(entry.id)))) keys.add(key);
    }
    for (const g of grants) {
      const id = ref(g.grant);
      if ((hero.classes?.[g.cls.id] ?? 0) >= g.level && selected.has(g.oldId) && this.action(id) && !hero.excluded?.includes(g.oldId)) keys.add(id);
    }
    const all = Array.from(keys);
    if (this.byBuild.size >= 256) this.byBuild.clear();
    this.byBuild.set(signature, all);
    return all.slice();
  }
  ownedBy(unit: Actor): Ref[] {
    return unit.build ? Array.from(new Set([...unit.known, ...this.owned(unit.build)])) : Array.from(new Set([...unit.known, ...this.common]));
  }
  mobForm(shape?: Shapechange) {
    const base = shape?.before.species;
    return base ? this.creatures.get(base)?.card?.forms?.find(form => ref(form) === shape?.ref) : undefined;
  }
  partsFor(def: Action, species?: Id, shape?: Shapechange): readonly Part[] {
    if ("use" in def && def.use === "card" && !def.parts.length) {
      return [def.kind === "spell" ? { name: def.name, how: def.cast } :
        { name: def.name, how: def.how ?? action, cost: def.cost }];
    }
    const form = this.mobForm(shape);
    if (def === form && form.multiattack) return [...form.parts, ...form.multiattack];
    if (!("variants" in def)) return def.parts ?? [];
    if (form && shape && shape.before.species !== species) {
      // Сохранённые удары имеют числа своего исходного вида, даже если
      // выбранное тело умеет выполнять одноимённый удар.
      const original = this.creatures.get(shape.before.species!)?.card;
      const retained = form.actions.includes(def) || form.keepFeatures?.includes(def) ||
        form.ifAvailable?.includes(def) || form.keeps?.includes("features") &&
        (original?.traits.includes(def) || original?.reactions.includes(def));
      if (retained) species = shape.before.species;
    }
    const kin = species && this.creatures.get(species)?.kin;
    return def.variants.flatMap(v => v.of.some(c => ref(c) === species || ref(c) === kin) ? v.parts : []);
  }
}
