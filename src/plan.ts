// План броска: ровно те кости, которые нужно взять, с источником каждой. Бросает их стол, игрок руками
// или игрок считает итог сам — исход один и тот же. Core костей не бросает, грани приходят снаружи.
// PHB RU, с. 7, 173, 194, 196. Границы одинаковы для экрана и сервера.
import { attackOutcome, type DamagePart } from "./combat.js";
import { add, attackFace, combineRollMode, criticalDice, flat, maximum, type DiceExpr, type Face, type RollMode } from "./dice.js";
import type { DamageType, Dice, PlanDie, PlanGroup, RollInput, RollKind, RollPart, RollPlan, RollResult } from "./mechanic.js";

type Range = [number, number];
/** Прибавка числом либо по слагаемым, тогда каждое видно в разборе. */
export type Bonus = number | readonly RollPart[];
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const flatOf = (bonus: Bonus = 0) => typeof bonus === "number" ? { flat: bonus }
  : { flat: sum(bonus.map(p => p.value)), parts: bonus.filter(p => p.value).map(p => ({ ...p })) };

export interface D20Request {
  kind: Exclude<RollKind, "damage">;
  label: string;
  bonus?: Bonus;
  /** Режим, который выбрал сам игрок. Гасится помехой и преимуществом правил. */
  mode?: RollMode;
  advantage?: boolean;
  disadvantage?: boolean;
  /** Кости с источником: «Благословение», «Порча», вдохновение. */
  dice?: readonly PlanDie[];
  /** «Надёжный талант» (PHB RU, с. 96): грань меньше min считается за min. */
  min?: number;
  /** «Везучий» (PHB RU, с. 28): эти грани к20 перебрасываются один раз. */
  reroll?: readonly number[];
  /** «Эльфийская точность» (XGE RU, с. 75): при преимуществе меньшая к20 перебрасывается один раз. */
  thrice?: boolean;
  critFrom?: number;
}

export function planD20(r: D20Request): RollPlan {
  const mode = combineRollMode(r.mode ?? "normal", r.advantage, r.disadvantage);
  const die = (): PlanDie => ({ d: 20, ...(r.min ? { min: r.min } : {}), ...(r.reroll?.length ? { reroll: [...r.reroll] } : {}) });
  return { kind: r.kind, label: r.label, mode, critFrom: r.critFrom ?? 20, ...(r.thrice ? { thrice: true as const } : {}),
    groups: [{ label: r.label, ...flatOf(r.bonus), dice: [die(), ...(mode === "normal" ? [] : [die()]), ...(r.dice ?? []).map(d => ({ ...d }))] }] };
}

export interface DamageRequest {
  /** Урон после удара: крит его не удваивает. */ apart?: true;
  label: string;
  type?: DamageType;
  dice: DiceExpr | Dice;
  /** Слагаемые прибавки, если их нужно показать. Иначе берётся прибавка из dice. */
  bonus?: Bonus;
  /** Кости, которые появляются только при крите и не удваиваются. */
  critical?: DiceExpr;
  /** «Сражение большим оружием» (PHB RU, с. 72): [1, 2]. */
  reroll?: readonly number[];
  min?: number;
  source?: string;
  by?: string;
}
/** Dice модели в выражение костей. Прибавка может быть и без костей: 0к1 + 5. */
export function diceExpr(dice: DiceExpr | Dice, critical = false, extra?: DiceExpr): DiceExpr {
  const base = "dice" in dice ? dice : { dice: dice.n ? [{ n: dice.n, d: dice.d }] : [], flat: dice.plus ?? 0 };
  const expr = criticalDice(base, critical);
  const own = "maximum" in dice && dice.maximum ? flat(maximum(expr)) : expr;
  return critical && extra ? add(own, extra) : own;
}

/** Каждый тип урона — своя часть. Крит удваивает все кости, прибавки остаются (PHB RU, с. 196). */
export function planDamage(label: string, parts: readonly DamageRequest[], crit = false): RollPlan {
  return { kind: "damage", label, mode: "normal", critFrom: 20, ...(crit ? { crit: true as const } : {}),
    groups: parts.map((p): PlanGroup => {
      const expr = diceExpr(p.dice, crit && !p.apart, p.critical);
      return { label: p.label, ...(p.type ? { type: p.type } : {}), ...flatOf(p.bonus ?? expr.flat),
        dice: expr.dice.flatMap(({ n, d }) => Array.from({ length: Math.abs(n) }, (): PlanDie => ({ d,
          ...(n < 0 ? { negative: true as const } : {}), ...(p.min ? { min: p.min } : {}), ...(p.reroll?.length ? { reroll: [...p.reroll] } : {}),
          ...(p.source ? { source: p.source } : {}), ...(p.by ? { by: p.by } : {}) }))) };
    }) };
}

/** PHB RU, с. 173. Преимущество и помеха уже могли погасить друг друга.
 * Эту причину знает только стол, в план игрока она не входит. */
export function preparedD20(r: D20Request) {
  const plan = planD20(r);
  return { plan, ...(plan.mode === "normal" && (r.advantage || r.disadvantage) && { opposed: true as const }) };
}

/** TCE RU, с. 45. Учитываем все ответы вместе, без изменения плана вручную. */
export function withEdges(plan: RollPlan, edges: readonly string[], opposed = false): RollPlan {
  if (opposed || !edges.length) return plan;
  return withMode(plan, combineRollMode(plan.mode, edges.includes("advantage"), edges.includes("disadvantage")), false);
}

/** Игрок сменил режим броска: меняется только число к20 и отметка в журнале. */
export function withMode(plan: RollPlan, mode: RollMode, manual = true): RollPlan {
  if (plan.kind === "damage" || plan.mode === mode) return plan;
  const [first, ...rest] = plan.groups;
  const others = first!.dice.slice(plan.mode === "normal" ? 1 : 2);
  return { ...plan, mode, ...(manual && { byHand: true }),
    groups: [{ ...first!, dice: [first!.dice[0]!, ...(mode === "normal" ? [] : [{ ...first!.dice[0]! }]), ...others] }, ...rest] };
}

// ── Кости по порядку ──
// Сначала все кости части слева направо, затем перебросы в том же порядке, затем следующая часть.
interface Read { die: PlanDie; group: number; face: number; at: number; dropped?: true }
interface Walk { read: Read[]; dropped: number[]; next?: { die: PlanDie; group: number; again: boolean }; bad?: number }

const isPair = (plan: RollPlan, group: number) => group === 0 && plan.kind !== "damage" && plan.mode !== "normal";
/** Меньшую из двух к20 бросают ещё раз. Двадцатку уже не улучшить. */
const again = (plan: RollPlan, kept: number) => !!plan.thrice && plan.mode === "advantage" && kept < 20;
/** Сколько даёт грань в итог: минимальная грань поднимает её, отрицательная кость вычитается. */
const counted = (die: PlanDie, face: number) => (die.negative ? -1 : 1) * Math.max(face, die.min ?? 0);

function walk(plan: RollPlan, faces: readonly number[]): Walk {
  const read: Read[] = [], dropped: number[] = [];
  let i = 0;
  for (const [group, { dice }] of plan.groups.entries()) {
    const mine: Read[] = [];
    for (const die of dice) {
      if (i >= faces.length) return { read, dropped, next: { die, group, again: false } };
      const face = faces[i]!;
      if (!Number.isInteger(face) || face < 1 || face > die.d) return { read, dropped, bad: i };
      mine.push({ die, group, face, at: i++ });
      read.push(mine.at(-1)!);
    }
    // PHB RU, с. 173: при двух к20 перебросить можно только одну.
    let d20 = false;
    for (const r of mine) {
      if (!r.die.reroll?.includes(r.face) || (r.die.d === 20 && isPair(plan, group) && d20)) continue;
      if (r.die.d === 20) d20 = true;
      if (i >= faces.length) return { read, dropped, next: { die: r.die, group, again: true } };
      const face = faces[i]!;
      if (!Number.isInteger(face) || face < 1 || face > r.die.d) return { read, dropped, bad: i };
      dropped.push(r.at);
      r.face = face;
      r.at = i++;
    }
    if (isPair(plan, group)) {
      const [a, b] = mine as [Read, Read];
      const worse = () => (plan.mode === "advantage" ? counted(a.die, a.face) >= counted(b.die, b.face) : counted(a.die, a.face) <= counted(b.die, b.face)) ? b : a;
      let lost = worse();
      if (again(plan, lost === a ? b.face : a.face) && !d20) {
        if (i >= faces.length) return { read, dropped, next: { die: lost.die, group, again: true } };
        const face = faces[i]!;
        if (!Number.isInteger(face) || face < 1 || face > lost.die.d) return { read, dropped, bad: i };
        dropped.push(lost.at);
        lost.face = face;
        lost.at = i++;
        lost = worse();
      }
      lost.dropped = true;
      dropped.push(lost.at);
    }
  }
  return i < faces.length ? { read, dropped, bad: i } : { read, dropped };
}

/** Грани, которые остались на костях: после переброса и не ниже наименьшей. По одной на каждую кость плана. */
export const keptFaces = (plan: RollPlan, faces: readonly number[]): number[] => walk(plan, faces).read.map(({ die, face }) => Math.max(face, die.min ?? 0));
/** Какую кость взять следующей. again — это переброс уже выпавшей грани. Пусто, если кости кончились. */
export const nextDie = (plan: RollPlan, faces: readonly number[] = []) => walk(plan, faces).next;

/** Грани плана от источника случайности: сервера, листа или теста. */
export function rollFaces(plan: RollPlan, face: Face): number[] {
  const faces: number[] = [];
  for (let next = nextDie(plan, faces); next; next = nextDie(plan, faces)) faces.push(face(next.die.d));
  return faces;
}

// ── Границы ──
const special = (plan: RollPlan) => plan.kind === "attack" ? plan.critFrom : 20;
/** Какие грани к20 игрок обязан назвать, если считает сам: 1 и всё, что даёт крит. */
export const markedFaces = (plan: RollPlan): number[] => plan.kind === "damage" ? []
  : [1, ...Array.from({ length: 21 - special(plan) }, (_, i) => special(plan) + i)];

/** Что вообще может выпасть: по частям и всего. natural сужает к20 до названной грани, 0 — «ни то ни другое».
 *  1к6 + 3 даёт 4–9, атака +6 даёт 7–26, она же с «Благословением» 8–30. */
export function rollBounds(plan: RollPlan, natural?: number): { groups: Range[]; total: Range } {
  const groups = plan.groups.map(({ dice, flat }, group): Range => {
    let lo = flat, hi = flat;
    for (const [i, die] of dice.entries()) {
      if (i === 1 && isPair(plan, group)) continue;
      const d20 = i === 0 && group === 0 && plan.kind !== "damage" && natural !== undefined;
      const from = !d20 ? 1 : natural || 2, to = !d20 ? die.d : natural || special(plan) - 1;
      const ends = [counted(die, from), counted(die, to)];
      lo += Math.min(...ends);
      hi += Math.max(...ends);
    }
    return [lo, hi];
  });
  return { groups, total: [sum(groups.map(g => g[0])), sum(groups.map(g => g[1]))] };
}

// ── Исход ──
export type RollRefusal =
  /** Не хватает костей: next говорит, какой. */
  | { ok: false; error: "count"; next?: ReturnType<typeof nextDie> }
  /** Такой грани на кости нет или граней больше, чем костей. */
  | { ok: false; error: "face"; at: number }
  /** Число вне границ этой части. */
  | { ok: false; error: "range"; group: number; min: number; max: number }
  /** «Отметьте грань»: без неё не узнать 1 и крит. */
  | { ok: false; error: "natural"; faces: number[] };
export type RollAnswer = { ok: true; result: RollResult } | RollRefusal;

const flatParts = (g: PlanGroup): RollPart[] => g.parts ?? (g.flat ? [{ label: "Прибавка", value: g.flat }] : []);

function fromFaces(plan: RollPlan, faces: readonly number[], by: RollResult["by"]): RollAnswer {
  const { read, dropped, next, bad } = walk(plan, faces);
  if (bad !== undefined) return { ok: false, error: "face", at: bad };
  if (next) return { ok: false, error: "count", next };
  const parts: RollPart[] = [];
  const groups = plan.groups.map((g, group) => {
    const mine = read.filter(r => r.group === group && !r.dropped), own = mine.filter(r => !r.die.source && !(plan.kind !== "damage" && r.die.d === 20));
    for (const r of mine) if (!own.includes(r)) parts.push({ label: r.die.source ?? "к20", ...(r.die.source ? { source: r.die.source } : {}), value: counted(r.die, r.face) });
    if (own.length) parts.push({ label: g.label, value: sum(own.map(r => counted(r.die, r.face))) });
    parts.push(...flatParts(g));
    return sum(mine.map(r => counted(r.die, r.face))) + g.flat;
  });
  const d20 = plan.kind === "damage" ? undefined : read.find(r => !r.dropped)!.face;
  return { ok: true, result: { total: sum(groups), groups, faces: [...faces], parts, by,
    ...(d20 === undefined ? {} : { natural: d20 }), ...(dropped.length ? { dropped: dropped.sort((a, b) => a - b) } : {}), ...(plan.byHand ? { modeByHand: true as const } : {}) } };
}

function outside(ranges: readonly Range[], values: readonly number[]): RollRefusal | undefined {
  if (values.length !== ranges.length) return { ok: false, error: "count" };
  const group = values.findIndex((v, i) => !Number.isInteger(v) || v < ranges[i]![0] || v > ranges[i]![1]);
  if (group >= 0) return { ok: false, error: "range", group, min: ranges[group]![0], max: ranges[group]![1] };
}

/** Один расчёт на три способа ввода. Отказ ничего не тратит: приложение получает причину и границы. */
export function resolveRoll(plan: RollPlan, input: RollInput): RollAnswer {
  if ("faces" in input) return fromFaces(plan, input.faces, input.by);
  const check = plan.kind !== "damage";
  // У к20 с костью баффа одной суммы мало: в ней не видно ни 1, ни 20.
  const onlyDie = check && plan.groups[0]!.dice.every((_, i) => i === 0 || (i === 1 && isPair(plan, 0)));
  const done = (groups: number[], natural: number | undefined, parts: RollPart[]): RollAnswer => ({ ok: true, result: { total: sum(groups), groups, parts, by: input.by,
    ...(natural ? { natural } : {}), ...(plan.byHand ? { modeByHand: true as const } : {}) } });

  if ("sums" in input) {
    if (check && !onlyDie) return { ok: false, error: "natural", faces: markedFaces(plan) };
    const natural = check ? input.sums[0] : undefined;
    // У одиночной кости игрок называет грань до прибавок и до применения min.
    const die = check ? plan.groups[0]!.dice[0]! : undefined;
    const ranges = die ? [[1, die.d] as Range] : rollBounds(plan).groups.map(([lo, hi], i): Range => [lo - plan.groups[i]!.flat, hi - plan.groups[i]!.flat]);
    const bad = outside(ranges, input.sums);
    if (bad) return bad;
    const values = die ? [counted(die, natural!)] : input.sums;
    return done(values.map((v, i) => v + plan.groups[i]!.flat), natural,
      plan.groups.flatMap((g, i) => [...(g.dice.length ? [{ label: die?.d === 20 ? "к20" : g.label, value: values[i]! }] : []), ...flatParts(g)]));
  }

  const parts = plan.groups.map((g, i) => ({ label: g.label, value: input.totals[i]! }));
  if (!check) return outside(rollBounds(plan).groups, input.totals) ?? done([...input.totals], undefined, parts);
  const marked = markedFaces(plan), { natural } = input;
  if (natural !== undefined && (!Number.isInteger(natural) || natural < 0 || natural > 20)) return { ok: false, error: "natural", faces: marked };
  // Сначала границы целиком: «от 7 до 26» понятнее, чем просьба назвать грань.
  const wide = outside(rollBounds(plan).groups, input.totals);
  if (wide) return wide;
  if (!onlyDie) {
    if (natural === undefined) return { ok: false, error: "natural", faces: marked };
    return outside(rollBounds(plan, natural).groups, input.totals) ?? done([...input.totals], natural, parts);
  }
  const { min = 0 } = plan.groups[0]!.dice[0]!, implied = input.totals[0]! - plan.groups[0]!.flat;
  // Поднятая до min грань в итоге не видна. Для проверки она ничего не решает.
  if (implied === min && min > 1) return done([...input.totals], natural, parts);
  if (natural === undefined || natural === implied || (natural === 0 && !marked.includes(implied))) return done([...input.totals], implied, parts);
  return { ok: false, error: "natural", faces: marked };
}

/** Кость, которую игрок решил потратить после броска: «Указание», вдохновение барда. Остальные грани не меняются. */
export function withDie(plan: RollPlan, faces: readonly number[], die: PlanDie, face: number): { plan: RollPlan; faces: number[] } {
  const [first, ...rest] = plan.groups, at = first!.dice.length;
  return { plan: { ...plan, groups: [{ ...first!, dice: [...first!.dice, { ...die }] }, ...rest] }, faces: [...faces.slice(0, at), face, ...faces.slice(at)] };
}

/** Попадание и крит. Если игрок ответил «ни 1, ни 20», грань неизвестна, но и не важна. */
export const attackRollOutcome = (plan: RollPlan, result: RollResult, ac: number, criticalOnHit = false) =>
  attackOutcome(result.natural ?? 2, result.total, ac, plan.critFrom, criticalOnHit);

/** Грани кости с долей каждой. Переброшенная грань раздаёт свою долю всем поровну: перебрасывают один раз. */
function shares({ d, reroll }: PlanDie): number[] {
  const again = Array.from({ length: d }, (_, i) => i + 1).filter(f => reroll?.includes(f)).length;
  return Array.from({ length: d }, (_, i) => ((reroll?.includes(i + 1) ? 0 : 1) + again / d) / d);
}
/** То же для двух к20: доля грани, которая остаётся. Перебросить можно только одну из них (PHB RU, с. 173). */
function pairShares(plan: RollPlan): number[] {
  const [a, b] = plan.groups[0]!.dice as [PlanDie, PlanDie], { mode } = plan;
  const kept = Array<number>(20).fill(0), faces = kept.map((_, i) => i + 1);
  const put = (x: number, y: number, share: number) => {
    const first = mode === "advantage" ? counted(a, x) >= counted(b, y) : counted(a, x) <= counted(b, y);
    const best = first ? x : y;
    if (!again(plan, best)) kept[best - 1]! += share;
    else for (const z of faces) kept[Math.max(best, z) - 1]! += share / 20;
  };
  for (const x of faces) for (const y of faces) {
    if (a.reroll?.includes(x)) for (const z of faces) put(z, y, 1 / 8000);
    else if (b.reroll?.includes(y)) for (const z of faces) put(x, z, 1 / 8000);
    else put(x, y, 1 / 400);
  }
  return kept;
}

/** Какая доля исходов удачна: атака попала в КД need, у остальных итог не меньше need. Точно, со всеми костями
 *  и перебросами, поэтому совпадает с тем, что будет брошено. У плана урона нет ни КД, ни сложности. */
export function planChance(plan: RollPlan, need: number): number {
  const [first, ...rest] = plan.groups, pair = isPair(plan, 0), d20 = first!.dice[0]!;
  const others = [...first!.dice.slice(pair ? 2 : 1), ...rest.flatMap(g => g.dice)], flat = sum(plan.groups.map(g => g.flat));
  let totals = new Map([[flat, 1]]);
  for (const die of others) {
    const next = new Map<number, number>();
    for (const [i, share] of shares(die).entries()) for (const [total, p] of totals) {
      const value = total + counted(die, i + 1);
      next.set(value, (next.get(value) ?? 0) + p * share);
    }
    totals = next;
  }
  let chance = 0;
  for (const [i, share] of (pair ? pairShares(plan) : shares(d20)).entries()) for (const [more, p] of totals) {
    const total = counted(d20, i + 1) + more;
    if (plan.kind === "attack" ? attackFace(i + 1, total, need, plan.critFrom).hit : total >= need) chance += share * p;
  }
  return chance;
}

/** Части урона для общей защиты по типам. Меньше нуля урон не бывает (SRD 5.1, Damage Rolls). */
export const damageParts = (plan: RollPlan, result: RollResult): DamagePart[] =>
  plan.groups.map((g, i) => ({ type: g.type ?? "", roll: { kind: "fixed", total: Math.max(0, result.groups[i]!) } }));
