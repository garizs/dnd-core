// Dice arithmetic, trusted sheet expressions and bounded table rolls.
export interface DiceTerm {
  n: number;
  d: number;
}

export interface DiceExpr {
  dice: DiceTerm[];
  flat: number;
}

export type Rng = () => number; // [0, 1)

export const EMPTY: DiceExpr = { dice: [], flat: 0 };

/** Merge equal dice, drop zeros, sort big dice first. */
export function normalize(expr: DiceExpr): DiceExpr {
  const byD = new Map<number, number>();
  for (const t of expr.dice) byD.set(t.d, (byD.get(t.d) ?? 0) + t.n);
  const dice = [...byD.entries()].filter(([, n]) => n !== 0).map(([d, n]) => ({ n, d })).sort((a, b) => b.d - a.d);
  return { dice, flat: expr.flat };
}

export function add(...exprs: DiceExpr[]): DiceExpr {
  return normalize({ dice: exprs.flatMap((e) => e.dice), flat: exprs.reduce((s, e) => s + e.flat, 0) });
}

export function scale(expr: DiceExpr, k: number): DiceExpr {
  return { dice: expr.dice.map((t) => ({ n: t.n * k, d: t.d })), flat: expr.flat * k };
}

export function dice(n: number, d: number): DiceExpr {
  return { dice: n ? [{ n, d }] : [], flat: 0 };
}

export function flat(v: number): DiceExpr {
  return { dice: [], flat: v };
}

export function average(expr: DiceExpr): number {
  return expr.dice.reduce((s, t) => s + (t.n * (t.d + 1)) / 2, 0) + expr.flat;
}

export function minimum(expr: DiceExpr): number {
  return expr.dice.reduce((s, t) => s + (t.n > 0 ? t.n : t.n * t.d), 0) + expr.flat;
}

export function maximum(expr: DiceExpr): number {
  return expr.dice.reduce((s, t) => s + (t.n > 0 ? t.n * t.d : t.n), 0) + expr.flat;
}

export function rollDie(d: number, rng: Rng): number {
  return 1 + Math.floor(rng() * d);
}

export interface RolledTerm {
  d: number;
  sign: 1 | -1;
  rolls: number[];
}

export interface ExprRoll {
  terms: RolledTerm[];
  flat: number;
  total: number;
}

/** SRD 5.1 pp. 96–97. Critical hits double dice only. */
export function rollExpr(expr: DiceExpr, opts: { crit?: boolean; rng: Rng; maxDice?: boolean }): ExprRoll {
  const rng = opts.rng;
  const terms: RolledTerm[] = criticalDice(expr, opts.crit).dice.map((t) => {
    const count = Math.abs(t.n);
    const rolls = Array.from({ length: count }, () => (opts.maxDice ? t.d : rollDie(t.d, rng)));
    return { d: t.d, sign: t.n < 0 ? -1 : 1, rolls };
  });
  const total = terms.reduce((s, t) => s + t.sign * t.rolls.reduce((a, b) => a + b, 0), 0) + expr.flat;
  return { terms, flat: expr.flat, total };
}

export type RollMode = "normal" | "advantage" | "disadvantage";

/** Any advantage cancels any disadvantage, regardless of their number (PHB 2014). */
export function combineRollMode(manual: RollMode, advantage = false, disadvantage = false): RollMode {
  const adv = advantage || manual === "advantage";
  const dis = disadvantage || manual === "disadvantage";
  return adv === dis ? "normal" : adv ? "advantage" : "disadvantage";
}

export interface D20Roll {
  rolls: number[]; // 1 or 2 d20 results
  kept: number;
  bonus: number;
  total: number;
  mode: RollMode;
  crit: boolean; // natural roll within crit range
  fumble: boolean; // natural 1
}

/** PHB RU pp. 75, 194. A natural 1 always misses. A critical hit is a hit whatever the AC,
 * at a widened threshold too: the Champion's attack "scores a critical hit" on that face. */
export function attackFace(natural: number, total: number, ac: number, critFrom = 20) {
  const critical = natural !== 1 && natural >= critFrom;
  return { hit: critical || natural !== 1 && total >= ac, critical };
}

/** Probability that a d20 + bonus meets or beats `target`. An attack also follows the faces above. */
export function hitChance(bonus: number, target: number, mode: RollMode = "normal", attack = true, critFrom = 20): number {
  let p = 0;
  for (let r = 1; r <= 20; r++) {
    if (attack ? attackFace(r, r + bonus, target, critFrom).hit : r + bonus >= target) p++;
  }
  const single = p / 20;
  if (mode === "advantage") return 1 - (1 - single) ** 2;
  if (mode === "disadvantage") return single ** 2;
  return single;
}

// PHB 2014 pp. 6–7, 173, 196. Keep the signed terms in input order for
// replay. A sheet expression can additionally contain named numeric values.
export type Face = (sides: number) => number;
export const formulaLimit = 64;
const maxDice = 50;
type Term = { sign: number; count: number; sides?: number };

function tokenize(input: string, vars?: Record<string, number>): Term[] | undefined {
  const text = (vars ? input.replace(/\s+/g, "") : input.trim().toLowerCase()).replace(/[кК]/g, "d").replaceAll("−", "-");
  const term = /([+-]?) *(?:(\d*)d(\d+)|(\d+)|([A-Za-z_]+)) */y;
  const terms: Term[] = [];
  let dice = 0;
  while (term.lastIndex < text.length) {
    const match = term.exec(text);
    if (!match || (terms.length && !match[1] && !vars)) return;
    const sign = match[1] === "-" ? -1 : 1;
    if (match[3]) {
      const count = Number(match[2] || 1), sides = Number(match[3]);
      dice += count;
      if (!vars && (!count || dice > maxDice || sides < 2 || sides > 1000)) return;
      terms.push({ sign, count, sides });
    } else if (match[5]) {
      if (!vars || !Object.hasOwn(vars, match[5])) return;
      terms.push({ sign, count: vars[match[5]]! });
    } else {
      const count = Number(match[4]);
      if (!vars && count > 9999) return;
      terms.push({ sign, count });
    }
  }
  return terms;
}

/** Trusted sheet expressions, including constants and variables. */
export function parseDice(input: string, vars: Record<string, number> = {}): DiceExpr {
  const terms = tokenize(input, vars);
  if (!terms) throw new Error(`Не понимаю выражение кубов: "${input}"`);
  const result: DiceExpr = { dice: [], flat: 0 };
  for (const { sign, count, sides } of terms) {
    if (sides !== undefined) result.dice.push({ n: sign * count, d: sides });
    else result.flat += sign * count;
  }
  return normalize(result);
}

/** Bounded untrusted formula. No variables, implicit operators or constants-only rolls. */
export function parseFormula(input: string, mode: RollMode = "normal") {
  if (input.length > formulaLimit) return;
  const terms = tokenize(input);
  if (!terms?.some(t => t.sides)) return;
  const d20s = terms.filter(t => t.sides === 20);
  const singleD20 = d20s.length === 1 && d20s[0]!.count === 1 && d20s[0]!.sign === 1;
  if (mode !== "normal" && !singleD20) return;
  const formula = terms.map(({sign, count, sides}, i) =>
    (sign < 0 ? "-" : i ? "+" : "") + count + (sides ? "d" + sides : "")).join("");
  return { formula, terms, singleD20 };
}

export type DigitalRequest = { kind: "digital"; formula: string; mode: RollMode };
type Group = { sign: number; values: number[]; dropped?: number };
export type DigitalResult = DigitalRequest & { total: number; groups: Group[]; natural?: number };
// PHB 2014 p. 173 / SRD 5.1 p. 76, Advantage and Disadvantage.
// Only the d20 is rolled twice. Keep both faces and mark which one was discarded.
export function rollDice(request: DigitalRequest, face: (sides: number) => number): DigitalResult | undefined {
  const parsed = parseFormula(request.formula, request.mode);
  if (!parsed) return;
  let total = 0;
  let natural: number | undefined;
  const groups = parsed.terms.map(({ sign, count, sides }) => {
    const values = sides ? Array.from({ length: count }, () => face(sides)) : [count];
    let dropped: number | undefined;
    if (sides === 20 && parsed.singleD20) {
      if (request.mode !== 'normal') {
        values.push(face(sides));
        const keepFirst = request.mode === 'advantage' ? values[0]! >= values[1]! : values[0]! <= values[1]!;
        dropped = keepFirst ? 1 : 0;
      }
      natural = values[dropped === 0 ? 1 : 0];
    }
    values.forEach((value, index) => { if (index !== dropped) total += sign * value; });
    return { sign, values, dropped };
  });
  return { kind: 'digital', formula: parsed.formula, mode: request.mode, total, groups, natural };
}

export function rollD20(bonus: number, mode: RollMode, opts: { rng: Rng; critFrom?: number }): D20Roll {
  const rolled = rollDice({ kind: "digital", formula: "1d20", mode }, sides => rollDie(sides, opts.rng))!;
  const kept = rolled.natural!;
  return { rolls: rolled.groups[0]!.values, kept, bonus, total: kept + bonus, mode,
    crit: attackFace(kept, kept, Infinity, opts.critFrom).critical, fumble: kept === 1 };
}

// SRD 5.1 pp. 96–97. Extra dice granted only on a critical hit are added last.
const criticalCount = (n: number) => 2 * n;
export function criticalDice(expr: DiceExpr, critical = false, extra?: DiceExpr): DiceExpr {
  if (!critical) return expr;
  const doubled = { dice: expr.dice.map(t => ({ ...t, n: criticalCount(t.n) })), flat: expr.flat };
  return extra ? add(doubled, extra) : doubled;
}

export function effectRoll(formula: string, face: Face, critical = false) {
  if (/^[-−]?\d{1,4}$/.test(formula)) return { kind: "fixed" as const, total: Number(formula.replace("−", "-")) };
  const parsed = parseFormula(formula);
  if (!parsed) return;
  const text = critical ? parsed.formula.replace(/(\d+)d/g, (_, n) => criticalCount(Number(n)) + "d") : parsed.formula;
  return rollDice({ kind: "digital", formula: text, mode: "normal" }, face);
}
