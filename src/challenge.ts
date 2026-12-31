// Опасность существа по его числам: DMG RU, с. 274–281, таблица и правила 10.1–10.10 спеки.
// Здесь только расчёт: у нетронутого существа книги опасность напечатана, и её никто не пересчитывает (crOf в mob.ts).
import { healsAtStart, hitsOf } from "./creature.js";
import { damageTypes, type DamageType } from "./items.js";
import type { Amount, Cost, Creature, Effect, Mechanic, Outcome, Ward } from "./mechanic.js";

/** Строка таблицы с. 274, опыт — с. 275. Хиты и урон — верхние границы: нижняя на единицу больше прошлой строки. */
export interface ChallengeRow { cr: string; value: number; mastery: number; ac: number; hp: number; attack: number; damage: number; dc: number; xp: number }
const row = (cr: string, mastery: number, ac: number, hp: number, attack: number, damage: number, dc: number, xp: number): ChallengeRow => {
  const [n, of = 1] = cr.split("/").map(Number);
  return { cr, value: n! / of, mastery, ac, hp, attack, damage, dc, xp };
};
export const challenges: readonly ChallengeRow[] = [
  row("0", 2, 13, 6, 3, 1, 13, 10), row("1/8", 2, 13, 35, 3, 3, 13, 25), row("1/4", 2, 13, 49, 3, 5, 13, 50), row("1/2", 2, 13, 70, 3, 8, 13, 100),
  row("1", 2, 13, 85, 3, 14, 13, 200), row("2", 2, 13, 100, 3, 20, 13, 450), row("3", 2, 13, 115, 4, 26, 13, 700), row("4", 2, 14, 130, 5, 32, 14, 1100),
  row("5", 3, 15, 145, 6, 38, 15, 1800), row("6", 3, 15, 160, 6, 44, 15, 2300), row("7", 3, 15, 175, 6, 50, 15, 2900), row("8", 3, 16, 190, 7, 56, 16, 3900),
  row("9", 4, 16, 205, 7, 62, 16, 5000), row("10", 4, 17, 220, 7, 68, 16, 5900), row("11", 4, 17, 235, 8, 74, 17, 7200), row("12", 4, 17, 250, 8, 80, 17, 8400),
  row("13", 5, 18, 265, 8, 86, 18, 10000), row("14", 5, 18, 280, 8, 92, 18, 11500), row("15", 5, 18, 295, 8, 98, 18, 13000), row("16", 5, 18, 310, 9, 104, 18, 15000),
  row("17", 6, 19, 325, 10, 110, 19, 18000), row("18", 6, 19, 340, 10, 116, 19, 20000), row("19", 6, 19, 355, 10, 122, 19, 22000), row("20", 6, 19, 400, 10, 140, 19, 25000),
  row("21", 7, 19, 445, 11, 158, 20, 33000), row("22", 7, 19, 490, 11, 176, 20, 41000), row("23", 7, 19, 535, 11, 194, 20, 50000), row("24", 7, 19, 580, 12, 212, 21, 62000),
  row("25", 8, 19, 625, 12, 230, 21, 75000), row("26", 8, 19, 670, 12, 248, 21, 90000), row("27", 8, 19, 715, 13, 266, 22, 105000), row("28", 8, 19, 760, 13, 284, 22, 120000),
  row("29", 9, 19, 805, 13, 302, 22, 135000), row("30", 9, 19, 850, 14, 320, 23, 155000),
];
export const challenge = (cr: string): ChallengeRow | undefined => challenges.find(r => r.cr === cr);
const last = challenges.length - 1, clamp = (i: number) => Math.max(0, Math.min(last, i));
/** Ближайшая строка, посередине — верхняя: 1,5 → 2, как обычное округление, а между дробями ближайшая дробь. */
export const challengeNear = (value: number): ChallengeRow => challenges.reduce((best, r) => Math.abs(r.value - value) <= Math.abs(best.value - value) ? r : best);
/** Выше последней строки таблицы нет: остаётся 30. */
const upTo = (key: "hp" | "damage", n: number) => { const i = challenges.findIndex(r => n <= r[key]); return i < 0 ? last : i; };
/** Строка сдвигается на одну за каждые 2 разницы, 10.1. */
const shift = (i: number, key: "ac" | "attack" | "dc", n: number) => clamp(i + Math.trunc((n - challenges[i]![key]) / 2));

// ── Урон ──
/** Среднее, как в карточках. Урон, который считается от чужого числа, заранее не известен. */
const average = (dice: Amount): number => "fixed" in dice ? dice.fixed : "n" in dice ? Math.max(0, dice.n * (dice.d + 1) / 2 + (dice.plus ?? 0)) : 0;
/** Спасброски считаются проваленными, 10.4. */
const harm = (list: readonly Effect[] = []): number => list.reduce((sum, e) => sum + (e.kind === "damage" && e.to !== "actor" ? e.parts.reduce((n, p) => n + average(p.dice), 0)
  : e.kind === "check" ? worst(e.outcome) : 0), 0);
const worst = ({ always, hit, fail }: Outcome): number => harm(always) + Math.max(harm(hit), harm(fail));
/** Область и то, что выбирает несколько целей, — по двум, 10.4. */
export const damageOf = ({ outcome, target }: Pick<Mechanic, "outcome" | "target">): number =>
  worst(outcome) * (target.kind === "area" || target.kind === "creature" && target.count > 1 ? 2 : 1);

const paid = <K extends string>(cost: readonly Cost[], key: K) => cost.find((c): c is Extract<Cost, Record<K, unknown>> => key in c);
/** Чем за действие платят в свой ход. free — ничем: такое бьёт сверх действия и бонусного. undefined — в три раунда не входит. */
function spends({ when, cost, manual }: Mechanic): "action" | "bonus" | "free" | undefined {
  if (when.kind !== "turn" || manual || paid(cost, "legendary")) return undefined;
  const { economy = "free" } = paid(cost, "economy") ?? {};
  return economy === "attack" ? "action" : economy === "action" || economy === "bonus" || economy === "free" ? economy : undefined;
}
const rounds = 3;
/** Сколько раз за бой в три раунда и чей это запас. undefined — сколько угодно. */
function stockOf({ id, cost }: Mechanic, slots: readonly number[]): { of: string; times: number } | undefined {
  const day = paid(cost, "perDay"), slot = paid(cost, "slot");
  // «Дыхание: огонь» и «Дыхание: холод» делят одну перезарядку.
  if (paid(cost, "recharge")) return { of: "recharge:" + id.split(":")[0], times: 1 };
  if (day) return { of: "day:" + id, times: day.perDay };
  return slot && { of: "slot:" + slot.slot, times: slots[slot.slot - 1] ?? 1 };
}
/** Один раунд: чем бьёт и сколько раз. */
interface Way { strikes: { act: Mechanic; n: number }[]; damage: number; stock?: { of: string; times: number } }
/** Лучшие три раунда подряд. Пустого раунда в списке нет. */
function best(ways: readonly Way[]): Way[] {
  const left = new Map(ways.flatMap(({ stock }) => stock ? [[stock.of, stock.times] as const] : [])), taken: Way[] = [];
  for (const way of [...ways].sort((a, b) => b.damage - a.damage)) {
    for (let n = way.stock ? left.get(way.stock.of)! : rounds; n > 0 && way.damage > 0 && taken.length < rounds; n--) {
      taken.push(way);
      if (way.stock) left.set(way.stock.of, n - 1);
    }
  }
  return taken;
}
/** Свободные действия друг другу не мешают: каждое раз в раунд, пока есть запас. Что уже потрачено с тем же запасом, второй раз не считается. */
function withFree(taken: readonly Way[], free: readonly Way[]): Way[] {
  const all = [...taken];
  for (const way of [...free].sort((a, b) => b.damage - a.damage)) {
    const left = way.stock ? way.stock.times - all.filter(({ stock }) => stock?.of === way.stock!.of).length : rounds;
    for (let n = Math.min(rounds, left); n > 0; n--) all.push(way);
  }
  return all;
}

// ── Защита ──
const physical: readonly DamageType[] = ["bludgeoning", "piercing", "slashing"];
type Guards = Pick<Creature, "mods" | "wards">;
/** Условие, о котором стол спрашивает мастера, в расчёт не идёт. */
const weighed = ({ from, ask }: Ward) => from === "nonmagical" && !ask;
/** Как существо держит такой урон. Защита только от немагического тоже считается: с. 277. */
function guardOf({ mods, wards = [] }: Guards, type: DamageType): "immune" | "resist" | undefined {
  const all = [...mods.flatMap(m => "damage" in m ? [m] : []), ...wards.filter(weighed)].filter(g => g.damage === "all" || g.damage.includes(type)).map(g => g.how);
  return all.includes("immune") ? "immune" : all.includes("resist") ? "resist" : undefined;
}
/** Множитель хитов, с. 277. Таблица книги начинается с опасности 1: ниже берётся та же первая ступень. */
const factors = { resist: [2, 1.5, 1.25, 1], immune: [2, 2, 1.5, 1.25] } as const;
const tier = (cr: number) => cr <= 4 ? 0 : cr <= 10 ? 1 : cr <= 16 ? 2 : 3;
/** Ответ реакцией, который прибавляет КД против одного удара: парирование. */
const parries = ({ when, cost, outcome }: Mechanic) => when.kind === "event" && when.trigger === "attackKnown" && when.by !== "other" && cost.some(c => "economy" in c && c.economy === "reaction")
  && !!outcome.always?.some(e => e.kind === "apply" && e.effect.mods.some(m => "stat" in m && m.stat === "ac" && (m.flat ?? 0) > 0));

export type Uncounted = { kind: "act" | "trait" | "status" | "guard" | "weak"; name: string } | { kind: "legendary" }
  /** Защита от урона, у которой важно, чем бьют. */ | { kind: "ward"; name: Ward["from"] };
export interface Danger {
  cr: string; mastery: number;
  /** hp и ac — уже с поправками, остальное говорит, с какими. */
  defence: { cr: string; share: number; hp: number; ac: number; factor: number; regeneration: number; armor: { magic?: number; saves?: number; flight?: number; parry?: number } };
  /** damage — за раунд, вниз. number — бонус атаки или сложность, по которой поправка. */
  offence: { cr: string; share: number; damage: number; by: "attack" | "save" | "none"; number?: number; pack?: number };
  uncounted: Uncounted[];
}

type Rated = Omit<Danger, "mastery" | "uncounted">;
function rated(c: Creature, step: number): Rated {
  // Защита: хиты дают строку, КД её сдвигает.
  const guards = physical.map(type => guardOf(c, type)), kind = guards.every(g => g === "immune") ? "immune" : guards.every(Boolean) ? "resist" : undefined;
  const factor = kind ? factors[kind][step]! : 1, heals = c.acts.flatMap(m => healsAtStart(m) ? [healed(m)] : []), regeneration = Math.max(0, ...heals);
  const hp = Math.floor(hitsOf(c) * factor) + rounds * regeneration, saves = Object.keys(c.saves).length;
  const flies = !!c.speeds.fly && step <= 1 && c.acts.some(m => m.check?.kind === "attack" && m.check.mode === "ranged" && damageOf(m) > 0);
  const armor = { ...(c.traits?.some(t => t.saves === "magic") && { magic: 2 }), ...(saves > 2 && { saves: saves > 4 ? 4 : 2 }), ...(flies && { flight: 2 }), ...(c.acts.some(parries) && { parry: 1 }) };
  const ac = Object.values(armor).reduce((sum, n) => sum + n, c.ac), def = shift(upTo("hp", hp), "ac", ac);

  // Атака: урон дают лучшие три раунда, поправку — то, чем бьют чаще, 10.5.
  const byId = new Map(c.acts.map(m => [m.id, m]));
  const single = (m: Mechanic): Way => ({ strikes: [{ act: m, n: 1 }], damage: damageOf(m), stock: stockOf(m, c.slots ?? []) });
  const paidBy = (what: "action" | "bonus" | "free") => c.acts.filter(m => spends(m) === what).map(single);
  const sets = (c.multi ?? []).map((set): Way => {
    const strikes = set.flatMap(({ id, n }) => { const act = byId.get(id); return act ? [{ act, n }] : []; });
    return { strikes, damage: strikes.reduce((sum, { act, n }) => sum + n * damageOf(act), 0), stock: strikes.map(({ act }) => stockOf(act, c.slots ?? [])).find(Boolean) };
  });
  const fight = withFree([...best([...sets, ...paidBy("action")]), ...best(paidBy("bonus"))], paidBy("free"));
  const damage = Math.floor(fight.reduce((sum, way) => sum + way.damage, 0) / rounds), counts = { attack: 0, save: 0, none: 0 }, main: Partial<Record<keyof typeof counts, { number: number; worth: number }>> = {};
  for (const { act: { check, ...act }, n } of fight.flatMap(way => way.strikes)) {
    const worth = damageOf(act), number = check?.kind === "attack" ? check.bonus : check?.kind === "save" ? check.dc : undefined, by = number && "fixed" in number ? check!.kind as "attack" | "save" : "none";
    if (!worth) continue;
    counts[by] += n;
    if (worth > (main[by]?.worth ?? 0)) main[by] = { number: number && "fixed" in number ? number.fixed : 0, worth };
  }
  const by = (["attack", "save", "none"] as const).reduce((a, b) => counts[b] > counts[a] ? b : a), row = upTo("damage", damage), pack = by === "attack" && c.mods.some(m => "to" in m && m.when?.pack) ? 1 : 0;
  const number = by === "none" || !main[by] ? undefined : main[by].number + pack, off = number === undefined ? row : shift(row, by === "attack" ? "attack" : "dc", number);
  return {
    cr: challengeNear((challenges[def]!.value + challenges[off]!.value) / 2).cr,
    defence: { cr: challenges[def]!.cr, share: def / last, hp, ac, factor, regeneration, armor },
    offence: { cr: challenges[off]!.cr, share: off / last, damage, by: number === undefined ? "none" : by, ...(number !== undefined && { number }), ...(pack && { pack }) },
  };
}
/** Сколько хитов возвращает себе. */
const healed = ({ outcome }: Mechanic) => (outcome.always ?? []).reduce((sum, e) => sum + (e.kind === "heal" ? average(e.dice) : 0), 0);

/** Что в расчёт не вошло. Навыки, чувства и иммунитет к состояниям на опасность не влияют (10.9), о них молчим. */
function uncountedOf(c: Creature): Uncounted[] {
  const told = new Set(c.traits?.flatMap(t => t.acts ?? [])), list: Uncounted[] = [], once = (one: Uncounted) => { if (!list.some(v => v.kind === one.kind && (v.kind === "legendary" || "name" in one && v.name === one.name))) list.push(one); };
  const states = (outcome: Outcome) => { for (const e of Object.values(outcome).flat()) { if (e.kind === "if") states({ always: [...e.then, ...e.else ?? []] }); if (e.kind === "apply" && e.to !== "actor" && !e.effect.hide) once({ kind: "status", name: e.effect.name }); else if (e.kind === "exhaust") once({ kind: "status", name: "Истощение" }); else if (e.kind === "check") states(e.outcome); } };
  for (const m of c.acts) {
    if (told.has(m.id) || parries(m) || healsAtStart(m)) continue;
    if (m.cost.some(v => "legendary" in v)) once({ kind: "legendary" });
    else if (!spends(m) || !damageOf(m) && !Object.values(m.outcome).flat().some(e => e.kind === "apply" || e.kind === "check" || e.kind === "if")) once({ kind: "act", name: m.name });
    else states(m.outcome);
  }
  for (const t of c.traits ?? []) if (!t.counted && !t.keen && t.saves !== "magic" && !t.acts?.some(id => c.acts.some(m => m.id === id && healsAtStart(m)))) once({ kind: "trait", name: t.name });
  for (const w of c.wards ?? []) if (w.how !== "weak" && !weighed(w)) once({ kind: "ward", name: w.from });
  const whole = physical.every(type => guardOf(c, type));
  for (const type of damageTypes) {
    if (guardOf(c, type) && !(whole && physical.includes(type))) once({ kind: "guard", name: type });
    if ([...c.mods, ...c.wards ?? []].some(m => "damage" in m && "how" in m && m.how === "weak" && (m.damage === "all" || m.damage.includes(type)))) once({ kind: "weak", name: type });
  }
  return list;
}

/** Поднимается, пока ответ растёт. Пошёл вниз — качается вокруг границы: берётся меньшее. */
function settle(now: number, next: (n: number) => number): number {
  for (let to = next(now); to !== now; to = next(now)) {
    if (to < now) return to;
    now = to;
  }
  return now;
}
/** make — существо с таким мастерством: атаки и сложности своего моба зависят от него, а оно от опасности. fixed — мастерство уже назначено. */
export function dangerOf(make: (mastery: number) => Creature, fixed?: number): Danger {
  const rate = (mastery: number): Rated => { const c = make(mastery); return rated(c, settle(0, n => tier(challenge(rated(c, n).cr)!.value))); };
  const mastery = fixed ?? settle(challenges[0]!.mastery, m => challenge(rate(m).cr)!.mastery);
  return { ...rate(mastery), mastery, uncounted: uncountedOf(make(mastery)) };
}
