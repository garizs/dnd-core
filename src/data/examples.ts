// Общие примеры: кто, чем, по кому, какие грани и что вышло. Один набор играют Core (test/examples.test.js), лист (src/rules/examples.test.ts)
// и сервер стола (packages/server/test/examples.test.ts). M-… — раздел 8 спеки «Механики», C-… — docs/contracts.md, E-… — docs/future/incoming-effects.md,
// S-… — заклинания каталога. Новый пример дописывают строкой сюда: виды roll, damage, area, life, stat и cast проигрываются сами, во всех трёх местах.
// Вид scene — числа сцены на карте или в очереди ходов: её ставит тест, который читает пример через scene("M-9").
import type { Ability, Condition, DamageType } from "../mechanic.js";

/** Грани отдельно: к20 и все прочие кости, в том порядке, в котором они падают. */
export interface Faces { d20?: number[]; other?: number[] }
/** Что уже действует: заклинание каталога от кого-то или состояние. */
export interface Laid { spell?: string; state?: Condition; from?: string; slot?: number; chosen?: Record<string, string> }

export interface RollCase { kind: "roll"; roll: "attack" | "save" | "check" | "concentration"; ability: Ability; bonus: number; on?: Laid[]; faces: Faces; total: number; mode?: "advantage" | "disadvantage";
  /** Кости, которые игроку только предлагают: «Указание». */ offers?: string[];
  /** Источник ушёл, и тот же бросок повторили. */ then?: { without: string; faces: Faces; total: number };
  /** Игрок назвал такой итог, а он невозможен. */ refused?: { said: number; min: number; max: number };
  /** Против КД. */ ac?: number; critFrom?: number; hit?: "hit" | "miss" | "crit" }
export interface DamageCase { kind: "damage"; parts: { dice: string; type: DamageType }[]; crit?: true; faces: number[]; guard?: Partial<Record<DamageType, ("resist" | "immune" | "weak")[]>>; dealt: { type: DamageType; amount: number }[]; total: number }
/** Одна кость урона на всех, каждому свой спасбросок. */
export interface AreaCase { kind: "area"; dice: string; type: DamageType; ability: Ability; dc: number; faces: number[]; saves: { bonus: number; d20: number }[]; dealt: number[] }
export type LifeStep = { hurt: number; crit?: true } | { heal: number } | { death: number };
export interface LifeState { current: number; ok?: number; fail?: number; down?: true; prone?: true; dead?: true }
export interface LifeCase { kind: "life"; max: number; current: number; ok?: number; fail?: number; steps: (LifeStep & { after: LifeState })[] }
export interface StatCase { kind: "stat"; ac: number; speed: number; on: Laid[]; after: { ac?: number; speed?: number }; /** Остался только этот источник. */ then?: { without: string; after: { ac?: number; speed?: number } } }
/** Герой 5 уровня с характеристикой 18: бонус атаки 7, сложность 15, модификатор 4. */
export interface Hero { level?: number; hero: "bard" | "wizard" | "cleric" | "warlock" | "druid" | "sorcerer" | "ranger"; affinity?: DamageType; /** Умения, которые меняют заклинание: ключи data/boosts.ts. */ features?: string[]; subclass?: string }
export interface CastCase { kind: "cast"; by: Hero | { creature: string }; /** Номер заклинания или действия существа. */ act: string; slot?: number; chosen?: Record<string, string>;
  /** Номера защищённых целей и предел «Построения заклинаний» на этом круге. */ protect?: { ids: number[]; limit: number };
  /** Номера в to для каждого снаряда по порядку, с нуля. */
  shots?: number[];
  /** Сколько хитов из общего запаса достаётся каждой цели, по порядку. */ shares?: number[];
  /** По кому, в порядке выбора: существа SRD и герои. hp — сколько сейчас, max — не меньше. */ to: { creature?: string; hp: number; max?: number; ac?: number }[]; faces: Faces;
  after: { hp: number; states?: Condition[]; on?: string[] }[]; /** Заклинатель держит концентрацию. */ holds?: true;
  /** Конец хода первой цели: повторный спасбросок. */ turnEnd?: { faces: Faces; states: Condition[]; holds?: true } }
/** Числа сцены. Что они значат, сказано в title. */
export interface SceneCase { kind: "scene"; in: readonly Side[]; given: Readonly<Record<string, number>>; faces: readonly number[]; after: Readonly<Record<string, number | readonly number[]>> }
export type Side = "core" | "sheet" | "server";
export type Example = { id: string; title: string; page: string } & (RollCase | DamageCase | AreaCase | LifeCase | StatCase | CastCase | SceneCase);

const bless = (from: string): Laid => ({ spell: "bless", from }), bane = (from: string): Laid => ({ spell: "bane", from });
/** Карта и очередь ходов есть у Core и у стола. В листе их нет: там эти сцены проверить нечем. */
const field: readonly Side[] = ["core", "server"], everywhere: readonly Side[] = ["core", "sheet", "server"];

// Заклинания с одной атакой. Грани и итог взяты отдельно от расчёта, крит по PHB RU, с. 196.
function attackCases(prefix: string, name: string, page: string, by: Hero, act: string, slot: number,
  hit: [number[], number], crit: [number[], number], chosen?: Record<string, string>): Example[] {
  const sample = (key: string, text: string, face: number, [other, hp]: [number[], number]): Example => ({
    id: prefix + key, title: "3.20. " + name + ", " + text, page, kind: "cast", by, act, slot, chosen,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [face], other }, after: [{ hp }],
  });
  return [sample("1", "промах", 1, [[], 60]), sample("2", "попадание", 15, hit), sample("3", "крит", 20, crit)];
}

/** Две цели или два отдельных наложения. Различаем спасбросок на половину и спасбросок на ноль. */
function saveCases(prefix: string, name: string, page: string, act: string, slot: number, other: number[], hurt: number, saved: number, by: Hero = { hero: "wizard" }, chosen?: Record<string, string>): Example[] {
  const sample = (key: string, text: string, roll: number, hp: number): Example => ({
    id: prefix + key, title: "5.15, 7.24. " + name + ", " + text, page, kind: "cast", by, act, slot, chosen,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [roll], other }, after: [{ hp }],
  });
  if (saved === 60) return [{ id: prefix, title: "5.15, 7.24. " + name + ", сосед провалил, второй спасся", page, kind: "cast", by, act, slot, chosen,
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], faces: { d20: [1, 20], other }, after: [{ hp: hurt }, { hp: saved }] }];
  return [sample("1", "провал", 1, hurt), sample("2", "успех", 20, saved)];
}

export const examples: readonly Example[] = [
  { id: "F-1", title: "«Облако кинжалов» третьего круга: при появлении тихо, в начале хода 6к4", page: "PHB RU, с. 244", kind: "scene", in: field, given: { hp: 60, slot: 3 }, faces: [1, 2, 3, 4, 1, 2], after: { damage: 13 } },
  { id: "F-2", title: "«Нашествие насекомых» шестого круга: общий бросок 5к10, ТЕЛ Сл 15 каждому", page: "PHB RU, с. 242 и 196", kind: "scene", in: field, given: { hp: 60, slot: 6 }, faces: [1, 2, 3, 4, 5, 1, 20], after: { damage: 15, saved: 7 } },
  // ── Раздел 8 «Механик» ──
  { id: "Н-32", title: "«Огонь фей»: Сл 15, гоблин светится, разбойник спасся", page: "PHB RU, с. 249", kind: "cast", by: { hero: "cleric", subclass: "light" }, act: "faerie-fire", slot: 1,
    to: [{ creature: "goblin", hp: 7 }, { creature: "bandit", hp: 11 }], faces: { d20: [3, 19] }, after: [{ hp: 7, on: ["faerie-fire"] }, { hp: 11, states: [] }], holds: true },
  { id: "M-1", title: "Кинжал 1к4 + 3 колющего и 3к6 психического, цель сопротивляется психическому", page: "PHB RU, с. 196 и 197", kind: "damage", parts: [{ dice: "1d4+3", type: "piercing" }, { dice: "3d6", type: "psychic" }], faces: [2, 4, 4, 4],
    guard: { psychic: ["resist"] }, dealt: [{ type: "piercing", amount: 5 }, { type: "psychic", amount: 6 }], total: 11 },
  { id: "M-2", title: "То же, крит: удваиваются только кости", page: "PHB RU, с. 196", kind: "damage", parts: [{ dice: "1d4+3", type: "piercing" }, { dice: "3d6", type: "psychic" }], crit: true, faces: [2, 3, 4, 4, 4, 4, 4, 4],
    guard: { psychic: ["resist"] }, dealt: [{ type: "piercing", amount: 8 }, { type: "psychic", amount: 12 }], total: 20 },
  { id: "M-3", title: "Атака +6 с «Благословением» и отравлением", page: "PHB RU, с. 212 и 291", kind: "roll", roll: "attack", ability: "dex", bonus: 6, on: [bless("Норин"), { state: "poisoned" }], faces: { d20: [19, 2], other: [4] }, mode: "disadvantage", total: 12 },
  { id: "M-4", title: "«Благословение» от двух жрецов: одна кость, после снятия первого — от второго", page: "PHB RU, с. 205", kind: "roll", roll: "save", ability: "wis", bonus: 2, on: [bless("Норин"), bless("Тесса")], faces: { d20: [10], other: [3] }, total: 15,
    then: { without: "Норин", faces: { d20: [8], other: [4] }, total: 14 } },
  { id: "M-5", title: "Дыхание 6к6, ЛОВ Сл 12, половина при успехе, три цели", page: "PHB RU, с. 7 и 197", kind: "area", dice: "6d6", type: "fire", ability: "dex", dc: 12, faces: [4, 4, 4, 3, 3, 3], saves: [{ bonus: 2, d20: 12 }, { bonus: 2, d20: 3 }, { bonus: 2, d20: 10 }], dealt: [10, 21, 10] },
  { id: "M-6", title: "Укус волка +4 против КД 13, 2к4 + 2, затем СИЛ Сл 11", page: "SRD 5.1, с. 393", kind: "cast", by: { creature: "wolf" }, act: "bite", to: [{ creature: "goblin", hp: 30, ac: 13 }], faces: { d20: [15, 11], other: [2, 3] }, after: [{ hp: 23, states: ["prone"] }] },
  { id: "M-7", title: "«Удержание личности»: провал, в конце хода цель освободилась, концентрация закончена", page: "PHB RU, с. 284", kind: "cast", by: { hero: "wizard" }, act: "hold-person", slot: 2, to: [{ creature: "goblin", hp: 7 }], faces: { d20: [5] },
    after: [{ hp: 7, states: ["paralyzed"] }], holds: true, turnEnd: { faces: { d20: [17] }, states: [] } },
  { id: "M-8", title: "«Божественное оружие»: наложить, в следующий ход передвинуть на 20 футов и ударить. Одна ячейка, два бонусных действия", page: "PHB RU, с. 212", kind: "scene", in: ["core"], given: { feet: 20 }, faces: [], after: { slots: 1, bonus: 2 } },
  { id: "M-9", title: "Лава 10к10. Моб с 200 хитами прошёл три её клетки и вышел на чистую", page: "DMG RU, с. 249", kind: "scene", in: field, given: { hp: 200, cells: 3 }, faces: [50, 40, 60], after: { hurts: [50, 40, 60], hp: 50 } },
  { id: "M-10", title: "«Паутина» Сл 13, провал при входе, затем проверка СИЛ действием", page: "PHB RU, с. 255", kind: "scene", in: field, given: { dc: 13 }, faces: [14], after: { free: 1 } },
  { id: "M-11", title: "Герой 3 из 27 получает 10, затем лечение 5", page: "PHB RU, с. 197 и 292", kind: "life", max: 27, current: 3, steps: [{ hurt: 10, after: { current: 0, down: true, prone: true } }, { heal: 5, after: { current: 5, prone: true } }] },
  { id: "M-12", title: "Герой на нуле с одним успехом, крит вплотную: два провала, успех сохранён", page: "PHB RU, с. 197 и 290", kind: "life", max: 27, current: 0, ok: 1, steps: [{ hurt: 6, crit: true, after: { current: 0, ok: 1, fail: 2, down: true } }] },
  { id: "M-13", title: "Игрок ввёл итог 27 для атаки +6", page: "PHB RU, с. 173", kind: "roll", roll: "attack", ability: "dex", bonus: 6, faces: { d20: [14] }, total: 20, refused: { said: 27, min: 7, max: 26 } },
  { id: "M-14", title: "Концентрация, урон 23: Сл 11, итог 10 — снято всё, что она держала", page: "PHB RU, с. 203", kind: "scene", in: everywhere, given: { damage: 23, total: 10 }, faces: [10], after: { dc: 11, kept: 0 } },
  { id: "M-15", title: "Урон 13 огнём, у цели сопротивление и уязвимость к огню", page: "PHB RU, с. 197", kind: "damage", parts: [{ dice: "2d8", type: "fire" }], faces: [6, 7], guard: { fire: ["resist", "weak"] }, dealt: [{ type: "fire", amount: 12 }], total: 12 },
  { id: "M-16", title: "Отравлен из двух источников, 1 раунд и 1 минута: первый кончился, отравлен до конца второго", page: "PHB RU, с. 290", kind: "scene", in: everywhere, given: { rounds: 1, minutes: 1 }, faces: [], after: { left: 1 } },
  { id: "M-17", title: "«Щит» против атаки 16 при КД 13, затем атака 17 в том же раунде", page: "PHB RU, с. 288", kind: "scene", in: everywhere, given: { ac: 13, first: 16, second: 17 }, faces: [], after: { ac: 18, hits: 0 } },
  { id: "M-18", title: "Огненный шар накрыл героя на нуле, максимум 40: один провал смерти", page: "PHB RU, с. 197", kind: "life", max: 40, current: 0, steps: [{ hurt: 28, after: { current: 0, ok: 0, fail: 1, down: true } }] },
  { id: "M-18a", title: "То же при максимуме 27: мгновенная смерть", page: "PHB RU, с. 197", kind: "life", max: 27, current: 0, steps: [{ hurt: 28, after: { current: 0, dead: true } }] },
  { id: "M-19", title: "Герой на спасброске от смерти выбросил 20", page: "PHB RU, с. 197", kind: "life", max: 27, current: 0, ok: 1, fail: 2, steps: [{ death: 20, after: { current: 1, prone: true } }] },
  { id: "M-20", title: "«Ошеломляющий удар» в ход монаха: итог 5 против Сл 15, цель пропускает свой ход и свободна в конце следующего хода монаха", page: "PHB RU, с. 78", kind: "scene", in: field, given: { dc: 15, total: 5 }, faces: [5], after: { skipped: 1 } },
  { id: "M-21", title: "«Контрзаклинание» ячейкой 3 против заклинания 5 круга: Сл 15, итог 14 — не прервано. Ячейкой 5 — без броска", page: "PHB RU, с. 233", kind: "scene", in: everywhere, given: { slot: 3, against: 5, total: 14 }, faces: [14], after: { dc: 15, stopped: 0 } },
  { id: "M-22", title: "Тролль на нуле, прошлый ход получил урон огнём: умер в начале хода. Без огня — 10 хитов", page: "SRD 5.1, с. 351", kind: "scene", in: field, given: { hp: 0 }, faces: [], after: { burnt: 0, healed: 10 } },
  { id: "M-23", title: "Моба с 200 хитами толкнули на две клетки лавы. Он остался на второй и в свой ход прошёл ещё одну", page: "DMG RU, с. 249", kind: "scene", in: field, given: { hp: 200, pushed: 2 }, faces: [50, 40, 60, 30], after: { hurts: [50, 40, 60, 30], hp: 20 } },
  { id: "M-24", title: "Герой, 30 хитов, идёт по трём клеткам лавы: упал на первой, остаток меньше максимума", page: "PHB RU, с. 197", kind: "scene", in: field, given: { hp: 30, cells: 3 }, faces: [50], after: { hurts: [50], hp: 0, cells: 1 } },
  { id: "M-25", title: "«Духовные стражи», враг прошёл в ауре и начал в ней следующий ход: 14, затем половина", page: "PHB RU, с. 224", kind: "scene", in: field, given: { hp: 60, rolled: 14 }, faces: [5, 18], after: { hurts: [14, 7] } },
  { id: "M-26", title: "«Шипы», герой прошёл три клетки: 2к4 за каждую, клетка стоит 10 футов", page: "PHB RU, с. 288", kind: "scene", in: field, given: { cells: 3 }, faces: [5, 4, 6], after: { hurts: [5, 4, 6], total: 15 } },
  { id: "M-27", title: "Облако газа, ТЕЛ Сл 12: успех, провал, за третью клетку не спрашивают. Вышел — отравление снято", page: "Пример спеки", kind: "scene", in: field, given: { dc: 12, cells: 3 }, faces: [14, 9], after: { asked: 2 } },

  // ── Договор docs/contracts.md ──
  { id: "C-1", title: "Попадание без крита: 18 и итог 20 против КД 20", page: "PHB RU, с. 194", kind: "roll", roll: "attack", ability: "dex", bonus: 2, faces: { d20: [18] }, total: 20, ac: 20, hit: "hit" },
  { id: "C-2", title: "Расширенный крит: 19 и итог 20 против КД 25, порог 19", page: "PHB RU, с. 75", kind: "roll", roll: "attack", ability: "dex", bonus: 1, faces: { d20: [19] }, total: 20, ac: 25, critFrom: 19, hit: "crit" },
  { id: "C-3", title: "Составной урон: 1к6 + 3 и 3к6, все грани 4, сопротивление второму виду", page: "PHB RU, с. 197", kind: "damage", parts: [{ dice: "1d6+3", type: "piercing" }, { dice: "3d6", type: "psychic" }], faces: [4, 4, 4, 4], guard: { psychic: ["resist"] },
    dealt: [{ type: "piercing", amount: 7 }, { type: "psychic", amount: 6 }], total: 13 },
  { id: "C-4", title: "Округление: два слагаемых огня 3 и 5 за одно попадание, сопротивление огню", page: "PHB RU, с. 7 и 197", kind: "damage", parts: [{ dice: "1d6", type: "fire" }, { dice: "1d8", type: "fire" }], faces: [3, 5], guard: { fire: ["resist"] }, dealt: [{ type: "fire", amount: 4 }], total: 4 },

  { id: "C-5", title: "Последнее применение ресурса и отказ без новой траты", page: "Договор Core, docs/contracts.md, «Последний ресурс»", kind: "scene", in: everywhere,
    given: { max: 2, used: 1, cost: 1 }, faces: [], after: { used: 2 } },

  // ── Входящие эффекты ──
  { id: "E-1", title: "«Благословение» на атаку: 12 + 6 + 3", page: "PHB RU, с. 212", kind: "roll", roll: "attack", ability: "dex", bonus: 6, on: [bless("Норин")], faces: { d20: [12], other: [3] }, total: 21 },
  { id: "E-1a", title: "«Благословение» проверкам не помогает", page: "PHB RU, с. 212", kind: "roll", roll: "check", ability: "dex", bonus: 6, on: [bless("Норин")], faces: { d20: [12] }, total: 18 },
  { id: "E-2", title: "Чужое «Благословение» помогает удержать свою концентрацию", page: "PHB RU, с. 203 и 212", kind: "roll", roll: "concentration", ability: "con", bonus: 1, on: [bless("Норин")], faces: { d20: [7], other: [2] }, total: 10 },
  { id: "E-3", title: "«Благословение» и «Порча» на одну атаку: 12 + 6 + 3 − 1", page: "PHB RU, с. 212 и 262", kind: "roll", roll: "attack", ability: "dex", bonus: 6, on: [bless("Норин"), bane("Ведьма")], faces: { d20: [12], other: [3, 1] }, total: 20 },
  { id: "E-5", title: "«Указание» только предлагают, и только проверке", page: "PHB RU, с. 285", kind: "roll", roll: "check", ability: "wis", bonus: 4, on: [{ spell: "guidance", from: "Норин" }], faces: { d20: [10] }, total: 14, offers: ["Указание"] },
  { id: "E-5a", title: "Атаке «Указание» не предлагают", page: "PHB RU, с. 285", kind: "roll", roll: "attack", ability: "dex", bonus: 4, on: [{ spell: "guidance", from: "Норин" }], faces: { d20: [10] }, total: 14, offers: [] },
  { id: "E-6", title: "«Щит веры»: +2 к КД, пока действует", page: "PHB RU, с. 288", kind: "stat", ac: 13, speed: 30, on: [{ spell: "shield-of-faith", from: "Норин" }], after: { ac: 15, speed: 30 }, then: { without: "Норин", after: { ac: 13, speed: 30 } } },
  { id: "E-7", title: "«Ускорение»: скорость вдвое, +2 к КД", page: "PHB RU, с. 285", kind: "stat", ac: 13, speed: 30, on: [{ spell: "haste", from: "Мира" }], after: { ac: 15, speed: 60 } },
  { id: "E-7a", title: "«Ускорение»: преимущество спасброскам ЛОВ", page: "PHB RU, с. 285", kind: "roll", roll: "save", ability: "dex", bonus: 3, on: [{ spell: "haste", from: "Мира" }], faces: { d20: [4, 15] }, mode: "advantage", total: 18 },
  { id: "E-8", title: "«Порча»: −1к4 спасброску", page: "PHB RU, с. 262", kind: "roll", roll: "save", ability: "wis", bonus: 2, on: [bane("Ведьма")], faces: { d20: [12], other: [4] }, total: 10 },
  { id: "E-9", title: "«Сглаз» на СИЛ: помеха проверкам Силы", page: "PHB RU, с. 275", kind: "roll", roll: "check", ability: "str", bonus: 1, on: [{ spell: "hex", from: "Ведьма", chosen: { ability: "str" } }], faces: { d20: [18, 5] }, mode: "disadvantage", total: 6 },
  { id: "E-9a", title: "«Сглаз» на СИЛ спасброскам не мешает", page: "PHB RU, с. 275", kind: "roll", roll: "save", ability: "str", bonus: 1, on: [{ spell: "hex", from: "Ведьма", chosen: { ability: "str" } }], faces: { d20: [18] }, total: 19 },
  { id: "E-10", title: "Отравлен без источника: помеха проверкам", page: "PHB RU, с. 291", kind: "roll", roll: "check", ability: "dex", bonus: 3, on: [{ state: "poisoned" }], faces: { d20: [16, 9] }, mode: "disadvantage", total: 12 },
  { id: "E-10a", title: "Отравлен без источника: спасброскам не мешает", page: "PHB RU, с. 291", kind: "roll", roll: "save", ability: "con", bonus: 1, on: [{ state: "poisoned" }], faces: { d20: [16] }, total: 17 },

  // ── Каталог: заклинание целиком, от ячейки до хитов ──
  { id: "S-1", title: "«Огненный шар» 4 круга: 9к6, успех — половина", page: "PHB RU, с. 248", kind: "cast", by: { hero: "wizard" }, act: "fireball", slot: 4, to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], faces: { d20: [5, 18], other: [6, 6, 5, 4, 4, 3, 2, 1, 1] }, after: [{ hp: 28 }, { hp: 44 }] },
  { id: "S-2", title: "«Мистический заряд» 5 уровня с «Мучительным взрывом»: к каждому лучу Харизма", page: "PHB RU, с. 111 и 239", kind: "cast", by: { hero: "warlock", features: ["eldritch-invocation-agonizing-blast"] }, act: "eldritch-blast",
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], faces: { d20: [12, 10], other: [7, 3] }, after: [{ hp: 49 }, { hp: 53 }] },
  { id: "S-3", title: "«Лечение ран» 2 круга жрецом жизни: 2к8 + 4 и ещё 2 + круг", page: "PHB RU, с. 60 и 235", kind: "cast", by: { hero: "cleric", subclass: "life", features: ["disciple-of-life"] }, act: "cure-wounds", slot: 2, to: [{ creature: "goblin", hp: 5, max: 60 }], faces: { other: [3, 6] }, after: [{ hp: 22 }] },
  { id: "S-4", title: "«Благословение» на трёх союзников, хозяин держит концентрацию", page: "PHB RU, с. 212", kind: "cast", by: { hero: "cleric" }, act: "bless", slot: 1, to: [{ creature: "goblin", hp: 7 }, { creature: "wolf", hp: 11 }, { creature: "bandit", hp: 11 }], faces: {},
    after: [{ hp: 7, on: ["bless"] }, { hp: 11, on: ["bless"] }, { hp: 11, on: ["bless"] }], holds: true },
  { id: "S-5", title: "«Лечащее слово» 2 круга: 2к4 + 4, больше максимума не вылечить", page: "PHB RU, с. 235", kind: "cast", by: { hero: "cleric" }, act: "healing-word", slot: 2, to: [{ creature: "goblin", hp: 1, max: 7 }], faces: { other: [1, 3] }, after: [{ hp: 7 }] },
  { id: "S-6", title: "«Нанесение ран» с критом: удваиваются все кости", page: "PHB RU, с. 196 и 242", kind: "cast", by: { hero: "cleric" }, act: "inflict-wounds", slot: 1, to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20], other: [5, 5, 5, 5, 5, 5] }, after: [{ hp: 30 }] },
  { id: "S-7", title: "«Удержание личности» 3 круга: двое, один спасся", page: "PHB RU, с. 284", kind: "cast", by: { hero: "wizard" }, act: "hold-person", slot: 3, to: [{ creature: "goblin", hp: 7 }, { creature: "bandit", hp: 11 }], faces: { d20: [3, 19] }, after: [{ hp: 7, states: ["paralyzed"] }, { hp: 11, states: [] }], holds: true },
  { id: "S-04y1", title: "3.20. Луч болезни, промах без спасброска, II круг", page: "PHB RU, с. 196 и 236", kind: "cast", by: { hero: "wizard" }, act: "ray-of-sickness", slot: 2,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1] }, after: [{ hp: 60, states: [] }] },
  { id: "S-04y2", title: "3.20. Луч болезни, попадание и успех Телосложения, II круг", page: "PHB RU, с. 196 и 236", kind: "cast", by: { hero: "wizard" }, act: "ray-of-sickness", slot: 2,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [14, 20], other: [2, 3, 5] }, after: [{ hp: 50, states: [] }] },
  { id: "S-04y3", title: "3.20. Луч болезни, крит и отравление, II круг", page: "PHB RU, с. 196 и 236", kind: "cast", by: { hero: "wizard" }, act: "ray-of-sickness", slot: 2,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20, 1], other: [1, 2, 3, 4, 5, 6] }, after: [{ hp: 39, states: ["poisoned"] }] },
  { id: "S-04z1", title: "3.20. Ледяной кинжал, промах и взрыв, II круг", page: "XGE RU, с. 154 и PHB RU, с. 196", kind: "cast", by: { hero: "wizard" }, act: "ice-knife", slot: 2,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1, 1], other: [1, 4, 6] }, after: [{ hp: 49 }] },
  { id: "S-04z2", title: "3.20. Ледяной кинжал, попадание и успех Ловкости, II круг", page: "XGE RU, с. 154 и PHB RU, с. 196", kind: "cast", by: { hero: "wizard" }, act: "ice-knife", slot: 2,
    shots: [0], to: [{ creature: "goblin", hp: 60 }, { creature: "goblin", hp: 60 }], faces: { d20: [14, 20, 1], other: [8, 3, 3, 5] }, after: [{ hp: 52 }, { hp: 49 }] },
  { id: "S-04z3", title: "3.20. Ледяной кинжал, крит удваивает только к10, II круг", page: "XGE RU, с. 154 и PHB RU, с. 196", kind: "cast", by: { hero: "wizard" }, act: "ice-knife", slot: 2,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20, 1], other: [9, 10, 2, 3, 5] }, after: [{ hp: 31 }] },
  { id: "S-04aa", title: "3.20. Злая насмешка мешает первой атаке", page: "PHB RU, с. 228", kind: "cast", by: { hero: "bard" }, act: "vicious-mockery",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1], other: [4, 3] }, after: [{ hp: 53, on: ["vicious-mockery"] }] },
  { id: "S-04ab", title: "3.20. Обморожение мешает первой атаке оружием", page: "XGE RU, с. 157", kind: "cast", by: { hero: "wizard" }, act: "frostbite",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1], other: [6, 5] }, after: [{ hp: 49, on: ["frostbite"] }] },
  { id: "S-04ac", title: "3.20. Руки Хадара, общий урон, реакцию теряет один", page: "PHB RU, с. 274", kind: "cast", by: { hero: "warlock" }, act: "arms-of-hadar", slot: 1,
    to: [{ creature: "goblin", hp: 60 }, { creature: "goblin", hp: 60 }], faces: { d20: [1, 20], other: [4, 5] }, after: [{ hp: 51, on: ["arms-of-hadar"] }, { hp: 56, on: [] }] },
  { id: "S-04ad", title: "3.20. Электрошок по стражнику в кольчужной рубахе с преимуществом", page: "PHB RU, с. 289 и SRD 5.1, с. 399", kind: "cast", by: { hero: "wizard" }, act: "shocking-grasp",
    to: [{ creature: "guard", hp: 60 }], faces: { d20: [1, 17], other: [6, 7] }, after: [{ hp: 47, on: ["shocking-grasp"] }] },
  { id: "S-04ae", title: "3.20. Погребальный звон, хиты полные", page: "XGE RU, с. 159", kind: "cast", by: { hero: "wizard" }, act: "toll-the-dead",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1], other: [8, 6] }, after: [{ hp: 46 }] },
  { id: "S-04af", title: "3.20. Погребальный звон, ранен, с 11-го уровня 3к12", page: "XGE RU, с. 159", kind: "cast", by: { hero: "wizard", level: 11 }, act: "toll-the-dead",
    to: [{ creature: "goblin", hp: 59, max: 60 }], faces: { d20: [1], other: [12, 11, 10] }, after: [{ hp: 26 }] },
  { id: "S-04ag", title: "3.20. Злая насмешка, успех Мудрости", page: "PHB RU, с. 228", kind: "cast", by: { hero: "bard" }, act: "vicious-mockery",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20] }, after: [{ hp: 60, on: [] }] },
  { id: "S-04ah", title: "3.20. Обморожение, успех Телосложения", page: "XGE RU, с. 157", kind: "cast", by: { hero: "wizard" }, act: "frostbite",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20] }, after: [{ hp: 60, on: [] }] },
  { id: "S-04ai", title: "3.20. Руки Хадара, ячейка III", page: "PHB RU, с. 274", kind: "cast", by: { hero: "warlock" }, act: "arms-of-hadar", slot: 3,
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1], other: [4, 5, 6, 6] }, after: [{ hp: 39, on: ["arms-of-hadar"] }] },
  { id: "S-04aj", title: "3.20. Электрошок по гоблину в коже, промах", page: "PHB RU, с. 289 и SRD 5.1, с. 315", kind: "cast", by: { hero: "wizard" }, act: "shocking-grasp",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [1] }, after: [{ hp: 60, on: [] }] },
  { id: "S-04ak", title: "3.20. Погребальный звон, успех Мудрости", page: "XGE RU, с. 159", kind: "cast", by: { hero: "wizard" }, act: "toll-the-dead",
    to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20] }, after: [{ hp: 60, on: [] }] },
  ...saveCases("S-04u", "Призыв заграждения, колющие боеприпасы, ячейка IV", "PHB RU, с. 265", "conjure-barrage", 4, [1, 4, 8], 47, 54, { hero: "ranger", level: 13 }, { type: "piercing" }),
  ...saveCases("S-04v", "Призыв залпа, дробящие боеприпасы", "PHB RU, с. 265", "conjure-volley", 5, [1, 2, 3, 4, 5, 6, 7, 8], 24, 42, { hero: "ranger", level: 17 }, { type: "bludgeoning" }),
  ...saveCases("S-04w", "Небесный огонь, VI круг, прибавка излучению", "PHB RU, с. 242", "flame-strike", 6, [1, 2, 3, 5, 6, 5, 4, 2, 4], 28, 45, { hero: "cleric", level: 11 }, { extra: "radiant" }),
  { id: "S-04x", title: "5.15, 7.24. Пляшущая молния, VII круг. Один бросок на три цели, ИНТ один раз", page: "PHB RU, с. 115, 196 и 256", kind: "cast",
    by: { hero: "wizard", level: 13, subclass: "evocation", features: ["sculpt-spells", "empowered-evocation"] }, act: "chain-lightning", slot: 7,
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }, { creature: "goblin", hp: 60 }],
    faces: { d20: [1, 20, 3], other: [1, 2, 3, 4, 5, 6, 7, 8, 4, 5] }, after: [{ hp: 11 }, { hp: 36 }, { hp: 11 }] },
  { id: "S-04a", title: "7.4. Четыре стрелы одновременно, три в одну цель и одна в другую", page: "PHB RU, с. 196 и 216", kind: "cast", by: { hero: "wizard" }, act: "magic-missile", slot: 2,
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], shots: [0, 0, 1, 0], faces: { other: [3] }, after: [{ hp: 48 }, { hp: 56 }] },
  { id: "S-04b", title: "3.20. Палящий луч третьим кругом, крит, промах и два попадания", page: "PHB RU, с. 196 и 255", kind: "cast", by: { hero: "wizard" }, act: "scorching-ray", slot: 3,
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], shots: [1, 0, 1, 0], faces: { d20: [20, 1, 14, 17], other: [1, 2, 3, 4, 5, 6, 3, 4] }, after: [{ hp: 53 }, { hp: 39 }] },
  { id: "S-04c", title: "3.20. Мистический заряд дважды в одну цель, крит удваивает кости, но не Харизму", page: "PHB RU, с. 111, 196 и 239", kind: "cast", by: { hero: "warlock", features: ["eldritch-invocation-agonizing-blast"] }, act: "eldritch-blast",
    to: [{ creature: "goblin", hp: 60 }], shots: [0, 0], faces: { d20: [20, 16], other: [7, 2, 4] }, after: [{ hp: 39 }] },
  { id: "S-04d", title: "3.20. Усиленное воплощение после промаха, к первому попаданию, при крите ИНТ один раз", page: "PHB RU, с. 115, 196 и 255", kind: "cast", by: { hero: "wizard", level: 10, subclass: "evocation", features: ["empowered-evocation"] }, act: "scorching-ray", slot: 2,
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], shots: [1, 0, 1], faces: { d20: [1, 20, 18], other: [1, 2, 3, 4, 5, 6] }, after: [{ hp: 46 }, { hp: 49 }] },
  ...attackCases("S-04e", "Первобытная дикость на 5 уровне", "XGE RU, с. 158", { hero: "druid" }, "primal-savagery", 0, [[5, 10], 45], [[4, 8, 9, 10], 29]),
  ...attackCases("S-04f", "Огненный снаряд на 5 уровне", "PHB RU, с. 248", { hero: "wizard" }, "fire-bolt", 0, [[10, 6], 44], [[10, 7, 2, 3], 38]),
  ...attackCases("S-04g", "Нанесение ран вторым кругом", "PHB RU, с. 242", { hero: "cleric" }, "inflict-wounds", 2, [[1, 10, 2, 7], 40], [[1, 2, 3, 4, 5, 6, 7, 10], 22]),
  ...attackCases("S-04h", "Цветной шарик вторым кругом с выбором холода", "PHB RU, с. 287", { hero: "wizard" }, "chromatic-orb", 2, [[1, 8, 3, 4], 44], [[1, 2, 3, 4, 5, 6, 7, 8], 24], { type: "cold" }),
  { id: "S-04h4", title: "3.20. Цветной шарик, огонь предка и крит, ХАР один раз", page: "PHB RU, с. 102, 196 и 287", kind: "cast",
    by: { hero: "sorcerer", level: 6, subclass: "draconic", features: ["elemental-affinity"], affinity: "fire" }, act: "chromatic-orb", slot: 1,
    chosen: { type: "fire" }, to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20], other: [1, 2, 3, 4, 5, 6] }, after: [{ hp: 35 }] },
  { id: "S-04h5", title: "3.20. Цветной шарик, холод вместо огня предка, ХАР не прибавляется", page: "PHB RU, с. 102, 196 и 287", kind: "cast",
    by: { hero: "sorcerer", level: 6, subclass: "draconic", features: ["elemental-affinity"], affinity: "fire" }, act: "chromatic-orb", slot: 1,
    chosen: { type: "cold" }, to: [{ creature: "goblin", hp: 60 }], faces: { d20: [20], other: [1, 2, 3, 4, 5, 6] }, after: [{ hp: 39 }] },
  ...saveCases("S-04i", "Снежный шквал Сниллока третьим кругом", "XGE RU, с. 165", "snilloccs-snowball-swarm", 3, [2, 3, 4, 6], 45, 53),
  ...saveCases("S-04j", "Пекло Аганаззара третьим кругом", "XGE RU, с. 158", "aganazzars-scorcher", 3, [3, 4, 6, 8], 39, 50),
  ...saveCases("S-04k", "Раскат грома на 5 уровне", "XGE RU, с. 163", "thunderclap", 0, [3, 6], 51, 60),
  ...saveCases("S-04l", "Вспышка мечей на 5 уровне", "SCAG RU, с. 143", "sword-burst", 0, [6, 5], 49, 60),
  { id: "S-04o", title: "Лечащее слово жреца жизни, II круг", page: "PHB RU, с. 60 и 235", kind: "cast",
    by: { hero: "cleric", subclass: "life", features: ["disciple-of-life"] }, act: "healing-word", slot: 2,
    to: [{ creature: "goblin", hp: 1, max: 30 }], faces: { other: [2, 4] }, after: [{ hp: 15 }] },
  { id: "S-04p", title: "Множественное лечащее слово IV круга, своя кость у каждой цели", page: "PHB RU, с. 240", kind: "cast",
    by: { hero: "cleric", level: 7 }, act: "mass-healing-word", slot: 4,
    to: [{ creature: "goblin", hp: 1, max: 30 }, { creature: "wolf", hp: 3, max: 22 }], faces: { other: [1, 2, 4, 4] }, after: [{ hp: 8 }, { hp: 15 }] },
  { id: "S-04q", title: "Множественное лечение ран VI круга, только выбранные в сфере", page: "PHB RU, с. 240", kind: "cast",
    by: { hero: "cleric", level: 11 }, act: "mass-cure-wounds", slot: 6,
    to: [{ creature: "goblin", hp: 4, max: 50 }, { creature: "wolf", hp: 3, max: 22 }], faces: { other: [5, 4, 7, 6, 1, 2, 3, 4] }, after: [{ hp: 30 }, { hp: 17 }] },
  { id: "S-04r", title: "Полное исцеление VII круга, без броска", page: "PHB RU, с. 261", kind: "cast",
    by: { hero: "cleric", level: 13 }, act: "heal", slot: 7, to: [{ creature: "goblin", hp: 3, max: 100 }], faces: {}, after: [{ hp: 83 }] },
  { id: "S-04s", title: "Молебен лечения III круга, у второго существа максимум", page: "PHB RU, с. 240", kind: "cast",
    by: { hero: "cleric" }, act: "prayer-of-healing", slot: 3,
    to: [{ creature: "goblin", hp: 1, max: 50 }, { creature: "wolf", hp: 3, max: 20 }], faces: { other: [1, 2, 3, 4, 5, 6] }, after: [{ hp: 11 }, { hp: 20 }] },
  { id: "S-04t", title: "Множественное полное исцеление, 280 и 420 хитов", page: "PHB RU, с. 240", kind: "cast",
    by: { hero: "cleric", level: 17 }, act: "mass-heal", slot: 9, shares: [280, 420],
    to: [{ creature: "goblin", hp: 3, max: 400 }, { creature: "wolf", hp: 2, max: 500 }], faces: {}, after: [{ hp: 283 }, { hp: 422 }] },
  { id: "S-04m", title: "7.19, 5.15. Построение, Огненный шар 4 круга. Волк не бросает и не получает половины", page: "PHB RU, с. 115 и 248", kind: "cast",
    by: { hero: "wizard", level: 7, subclass: "evocation", features: ["sculpt-spells"] }, act: "fireball", slot: 4, protect: { ids: [1], limit: 5 },
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], faces: { d20: [5], other: [6, 6, 5, 4, 4, 3, 2, 1, 1] }, after: [{ hp: 28 }, { hp: 60 }] },
  { id: "S-04n", title: "7.19, 5.15. Построение заговора, одна защищённая цель", page: "PHB RU, с. 115 и XGE RU, с. 163", kind: "cast",
    by: { hero: "wizard", subclass: "evocation", features: ["sculpt-spells"] }, act: "thunderclap", protect: { ids: [0], limit: 1 },
    to: [{ creature: "goblin", hp: 60 }, { creature: "wolf", hp: 60 }], faces: { d20: [1], other: [3, 6] }, after: [{ hp: 60 }, { hp: 51 }] },
];
const byId = new Map(examples.map(one => [one.id, one]));
/** Пример сцены для теста, который ставит её сам. */
export function scene(id: string): Example & SceneCase {
  const one = byId.get(id);
  if (one?.kind !== "scene") throw new Error("Нет такой сцены: " + id);
  return one;
}
