// Готовые места мастера и предметы заклинаний, которых нет в SRD. Это данные: условий по имени места в коде нет.
// Место мастера бьёт за каждую клетку пути и в начале хода — решение владельца, правило 14.1 спеки.
import type { Ability, Check, DamageType, Dice, Edge, Effect, Hazard, Imposed, Placed, Reach, Until } from "../mechanic.js";

/** page нет — в книге такого места нет, число взял стол. secret — его прячут от игроков, пока мастер не решит иначе. */
export interface Preset { id: string; what: Placed; page?: { book: string; /** Нет — книга сетевая, назван раздел. */ page?: number }; note?: string; secret?: true }

const d10 = (n: number): Dice => ({ n, d: 10 });
const damage = (dice: Dice, type: DamageType): Effect => ({ kind: "damage", parts: [{ dice, type }] });
const save = (ability: Ability, dc: number): Check => ({ kind: "save", ability, dc: { fixed: dc } });
const apply = (effect: Imposed): Effect => ({ kind: "apply", effect });
const manual: Until[] = [{ manual: true }], ownStart: Edge = { of: "target", at: "turnStart" }, ownEnd: Edge = { of: "target", at: "turnEnd" };

const zone = (name: string, art: string, inside: Reach, cells: { size?: number; height?: number } = {}): Placed =>
  ({ kind: "zone", name, art, cells: { shape: "cube", size: 5, ...cells }, occupies: false, until: manual, inside });
/** Шагом и в начале хода одинаково. */
const always = (hazard: Hazard): Reach => ({ step: hazard, turnStart: hazard });
const burns = (dice: Dice, type: DamageType): Reach => always({ outcome: { always: [damage(dice, type)] } });

/** DMG RU, с. 248: урон там — рекомендация. */
const improvised = { book: "DMG RU", page: 248 };
/** DMG RU, с. 105: опасности подземелий. */
const dungeon = { book: "DMG RU", page: 105 };

const list: Preset[] = [
  { id: "lava", page: improvised, what: zone("Лава", "damage:fire", burns(d10(10), "fire"), { height: 0 }) },
  { id: "lava-deep", page: improvised, what: zone("Глубокая лава", "damage:fire", burns(d10(18), "fire")), note: "Для того, кто погрузился целиком" },
  { id: "campfire", page: improvised, what: zone("Костёр", "damage:fire", burns(d10(2), "fire"), { height: 5 }) },
  { id: "acid-vat", page: improvised, what: zone("Чан с кислотой", "damage:acid", burns(d10(4), "acid")) },
  { id: "current", page: improvised, what: zone("Ток", "damage:lightning", burns(d10(2), "lightning"), { height: 5 }) },
  { id: "gas", note: "Сложность задаёт мастер", what: zone("Ядовитый газ", "condition:poisoned", always({ check: save("con", 12), outcome: { fail: [apply({
    key: "gas", name: "Отравлен газом", art: "condition:poisoned", mods: [], conditions: ["poisoned"], until: [{ leave: true }],
  })] } }), { height: 10 }) },
  // Дым книга не называет. Обзор как в густом тумане, PHB RU, с. 183: местность сильно заслонена.
  { id: "smoke", page: { book: "PHB RU", page: 183 }, what: zone("Дым", "spell:fog-cloud", { sight: "blocked" }, { height: 20 }) },
  // В начале хода жжёт не место, а сама слизь на существе, поэтому turnStart у зоны нет.
  { id: "green-slime", page: dungeon, note: "От спасброска уходит тот, кто о слизи знает. Не знает — мастер засчитывает провал",
    what: zone("Зелёная слизь", "damage:acid", { step: { check: save("dex", 10), outcome: { fail: [damage(d10(1), "acid"), apply({
      key: "green-slime", name: "В слизи", art: "damage:acid", mods: [], conditions: [], until: manual,
      tick: { at: ownStart, outcome: [damage(d10(1), "acid")] },
    })] } } }, { height: 0 }) },
  { id: "yellow-mold", page: dungeon,
    what: zone("Жёлтая плесень", "condition:poisoned", { step: { check: save("con", 15), outcome: { fail: [damage(d10(2), "poison"), apply({
      key: "yellow-mold", name: "Споры жёлтой плесени", art: "condition:poisoned", mods: [], conditions: ["poisoned"], until: [{ minutes: 1 }],
      tick: { at: ownStart, outcome: [damage(d10(1), "poison")] }, retry: { at: ownEnd, check: save("con", 15) },
    })] } } }, { size: 10 }) },
  // В книге «впервые за ход». Решение владельца для мест мастера — каждая клетка.
  { id: "webs", page: dungeon,
    what: zone("Паутина подземелья", "spell:web", { terrain: "difficult", ...always({ check: save("dex", 12), outcome: { fail: [apply({
      key: "webs", name: "Опутан паутиной", art: "condition:restrained", mods: [], conditions: ["restrained"], until: [{ leave: true }],
      escape: { cost: [{ economy: "action" }], check: { kind: "ability", ability: "str", skill: ["athletics", "acrobatics"], dc: { fixed: 12 } } },
    })] } }) }) },
  // Опасная ловушка для 1–4 уровней: Сл 12–15, урон 2к10. Срабатывает на шаге, поэтому turnStart нет.
  { id: "trap", page: { book: "SRD 5.1, «Ловушки»" }, secret: true,
    note: "Сл 12–15 и 2к10 — опасная ловушка для 1–4 уровней. На 5–10 уровнях 4к10, на 11–16 — 10к10, на 17–20 — 18к10. Другой урон или другая характеристика — «Своё место» с переключателем «Ловушка: бьёт только на шаге». Вид урона книга не задаёт, его выбирает стол",
    what: zone("Ловушка", "damage:piercing", { step: { check: save("dex", 12), outcome: { fail: [damage(d10(2), "piercing")] } } }, { height: 0 }) },
];
export const places: Readonly<Record<string, Preset>> = Object.fromEntries(list.map(p => [p.id, p]));

/** «Страж веры», PHB RU, с. 280, правило 7.10: занимает место 2 × 2 и исчезает, нанеся 60 урона. */
export const guardianOfFaith: Placed = {
  kind: "thing", name: "Страж веры", art: "spell:guardian-of-faith", cells: { size: "large" }, occupies: true, who: "enemy", budget: 60, until: [{ minutes: 480 }],
  near: { feet: 10, enter: { within: true, check: { kind: "save", ability: "dex", dc: { rule: "spellDc" }, half: true },
    outcome: { fail: [{ kind: "damage", parts: [{ dice: { fixed: 20 }, type: "radiant" }] }] } } },
};
