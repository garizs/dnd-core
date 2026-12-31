import type { Catalog } from "../catalog.js";
import type { CharacterBuild } from "../model.js";
import type { Calc, Part } from "../derive.js";
import { extraGrants } from "../skills/heroes/grants.js";
import { entries } from "../skills/index.js";
import { num, passive, skill, stats, type Stat } from "../skills/kit/index.js";
import { personalWorld, type Previous } from "./heroPrevious.js";
import { Book, ref } from "./book.js";
import { gearOf, ownItems } from "./gear.js";
import { growth, readGrowth } from "./heroBuild.js";
import { health, physique } from "./heroHealth.js";

import { selected as choiceOf } from "./frame.js";
import { mods, skips } from "./sources.js";
import { armorSlows, value, FixedRead } from "./value.js";
import { actor, type Scores } from "./world.js";

let library: Book | undefined;

/** Статистика вне боя. Книжные ссылки не сериализуются в героя, готовых итогов в теле нет. */
export function reading(c: CharacterBuild, catalog: Catalog, scores: Scores, profs: Set<string>, expertise: Set<string>,
  additionalAc: () => Part[], old?: Previous) {
  const id = "self";
  const book = library ??= new Book([...entries, ...extraGrants]);
  const level = c.classes.reduce((sum, row) => sum + row.level, 0);
  const selected = readGrowth({ ...c, id }, id, level);
  const g = selected && growth(book, selected);
  const trained = new Set(g?.trained ?? []);
  for (const key of profs) trained.add(key.replace(/^skill-/, "").replace(/^saving-throw-/, "save:"));
  catalog.classes[c.classes[0]?.classId ?? ""]?.saves?.forEach(a => trained.add("save:" + a));
  const castingAbility = c.classes.map(row => catalog.classes[row.classId]?.casting?.ability).find(a => a != null);
  const hero = actor(id, { level, casting:castingAbility, build: g?.build, known: g?.known ?? [], trained: [...trained], expertise: [...expertise],
    traits: g && physique(g.build), scores, hp: (c.hp as { current?: number }).current ?? 1, hpOverride: c.hp.maxOverride ?? undefined,
    speed: { walk: g?.speed ?? catalog.subraces?.[c.subraceId ?? ""]?.speed ?? catalog.races[c.raceId]?.speed ?? 30 },
    items: gearOf(c.inventory, id, scores, [...trained], selected && { book, c: selected }), exhaustion: c.exhaustion });
  // Личные каталоги могут содержать собственный класс без книжной записи.
  const extra = g ? [] : additionalAc().map(({ label, value: count }, i) =>
    skill({ id: "custom-armor-" + i, name: label, from: { feat: true } }, [passive(label, [num(stats.ac, count)])]));
  hero.known.push(...extra.map(ref));
  ownItems(hero,book);
  const world = new FixedRead(personalWorld(extra.length ? new Book(extra) : book, hero, old));
  const u = world.actor(id);
  /** split раскладывает основу числа на слагаемые. Не сошлось — основа остаётся одной строкой. */
  const read = (what: Stat, split?: Part[] | ((first: number) => Part[])): Calc & { half?: true } => {
    const result = value(world, what, id);
    if (result.value === null) throw new Error("Не определено число героя " + what.name);
    const first = result.terms[0]?.n ?? 0;
    const all = typeof split === "function" ? split(first) : split;
    const parts = typeof split === "function" ? all?.filter((p, i) => p.value || !i) : all;
    const rows = result.terms.flatMap((term, i) => {
      if (i === 0 && parts && parts.reduce((sum, p) => sum + p.value, 0) === term.n) return parts;
      return [{ label: term.name, value: term.delta ?? term.n }];
    });
    return { value: result.value, parts: rows, ...(result.terms.some(term => term.halfProf) && { half: true }) };
  };
  const hp = health(world, u, c, catalog.classes);
  u.maxHp = hp.base;
  const hpMax = read(stats.maxHp, c.hp.maxOverride == null ? hp.parts : [{ label: "Задано вручную", value: c.hp.maxOverride }]);
  const rested = u.exhaustion ? { ...world, state: { ...world.state, actors: { ...world.state.actors, [id]: { ...u, exhaustion: 0 } } } } : undefined;
  const hpBeforeExhaustion = rested ? value(rested, stats.maxHp, id).value! : hpMax.value;
  const beforeFatigue = (what: Stat, current: number) => rested ? value(rested, what, id).value! : current;
  const casting = (what: Stat, ability: string) => {
    const previous = u.casting;
    u.casting = ability;
    try { return read(what); } finally { u.casting = previous; }
  };
  const fromItems = (what: Stat) => value(world, what, id).terms.reduce((n, t) => n + (t.item ? t.delta ?? 0 : 0), 0);
  const resistance = mods(world,id,"guard").flatMap(({mod,f}) => {
    if (mod.how !== "resist" || mod.to === "all") return [];
    if (!("kind" in mod.to)) return mod.to.map(t=>t.id);
    const type = choiceOf(f,mod.to);
    return type ? [type.id] : [];
  });
  return { world, u, resistance, read, fromItems, casting, beforeFatigue, hpMax, hpBeforeExhaustion, hitDice: hp.hitDice,
    slower: armorSlows(world, u), quiet: skips(world, id, "armorStealth") };
}
