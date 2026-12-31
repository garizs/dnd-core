import { extraGrants } from "../skills/heroes/grants.js";
import { entries } from "../skills/index.js";
import { roster } from "../skills/mobs/roster.js";
import type { MobCard, Num, Thing } from "../skills/kit/index.js";
import { Book, ref, type Template } from "./book.js";
import { giveItems } from "./gear.js";
import { actor, freshTurn, type Actor, type Body, type Item, type Id, type Point } from "./world.js";

const byKey = (pairs: readonly (readonly [Thing, number])[]) => Object.fromEntries(pairs.map(([key, n]) => [key.id, n]));
export function template(card: MobCard): Template {
  const s = card.stats, magic = card.spells?.[0];
  const slots = Object.fromEntries((magic?.slots ?? []).flatMap((pool, i) => typeof pool.max === "number" ? [[i + 1, pool.max]] : []));
  const known = new Set([...card.traits, ...card.actions, ...card.reactions].map(ref));
  if (card.legendaryResistance) known.add(ref(card.legendaryResistance.skill));
  return { species: ref(card.creature), name: card.creature.name, type: s.type.id, kinds: s.kinds?.map(k => k.id) ?? [], size: s.size.id,
    cr: s.cr, level: magic?.level ?? 0, prof: s.mastery, scores: byKey(s.scores), saves: byKey(s.saves), skills: byKey(s.skills), trained: [], expertise: [],
    ac: s.ac, maxHp: s.hp, senses: { ...s.senses }, speed: { ...s.speeds }, known: [...known],
    ...(magic ? { casting: magic.ability.id, ...(magic.hit !== undefined && { spellAttack: magic.hit }),
      ...(magic.dc !== undefined && { spellDc: magic.dc }) } : {}), slots,
    guards: card.guards, parts: [...card.multiattack ?? [], ...card.changeForm ?? [],
      ...(card.spells?.flatMap(s => s.parts) ?? []), ...card.legendary?.parts ?? []], card };
}
/** Для малой арены можно передать подмножество тех же объектов. */
export function library() { return new Book([...entries, ...extraGrants], roster.map(template)); }
export function body(t: Template): Body {
  const { card, guards, parts, slots, kin, ...stats } = t;
  return stats;
}
function hitDice(n?: Num): number {
  if (!n || typeof n === "number") return 0;
  if (n.n === "dice" && typeof n.count === "number") return n.count;
  return n.n === "sum" ? n.of.reduce<number>((sum, x) => sum + hitDice(x), 0) : 0;
}
export function loadout(card: MobCard, owner: Id, set = 0): Item[] {
  return (card.loadouts?.[set] ?? []).map(({item, count, hands, use}, i) => {
    const melee = use?.variants.some(v => v.of.includes(card.creature) && v.parts.some(p => p.check?.check === "attack" && p.check.mode === "melee"));
    return { id: owner + "/gear/" + set + "/" + i, ref: ref(item), kind: item.kind, name: item.name, held: true,
      count: count ?? 1, handed: hands, ...(use ? { skill: ref(use) } : {}),
      ...(item.kind === "armor" ? { armor: item.armor && { ...item.armor }, worn: true } :
        { tags: [melee ? "meleeWeapon" : "rangedWeapon", hands === 2 ? "twoHanded" : "oneHanded", "weapon", "armed"] }) };
  });
}
export function monster(t: Template, id: Id, side: string, position: Point): Actor {
  const s = t.card?.stats;
  const unit = actor(id, { ...body(t), npc: true, side, position, items: t.card ? loadout(t.card,id) : [], diceLeft: hitDice(s?.hitDice), slots: { ...t.slots },
    turn: freshTurn({ legendary: t.card?.legendary?.max ?? 0 }), flags: s?.inorganic ? ["inorganic"] : [],
    ...(s?.languages ? { languages: s.languages.split(",").map(x => x.trim()) } : {}) });
  if (t.card) giveItems(unit, [...t.card.traits, ...t.card.actions, ...t.card.reactions], undefined, t.kin ?? t.species);
  return unit;
}
