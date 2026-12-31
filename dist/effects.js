// Machine-readable effects of features, traits, feats and backgrounds from the
// rulebooks. Hosts supply an owner and numeric character variables.
//   prof, level (character level), clevel (level in the owner's class),
//   mod.str..mod.cha, score.str..score.cha, slot (spell slot level, spells only)
// with + - * /, comparisons (>= > <= < return 1 or 0) and max/min/floor/ceil.
// Anything an effect can't express stays as rules text — the app never guesses.
/** choice storage key in Character.choices */
export const choiceKey = (ownerId, index) => `${ownerId}#${index}`;
export const CHOICE_KINDS = new Set(["skillChoice", "expertiseChoice", "toolChoice", "languageChoice", "abilityChoice", "featChoice", "featureChoice", "spellChoice"]);
/** What a player may name for a "spellChoice". */
export const fitsSpellChoice = (e, spell) => spell.level === e.level && (!e.schools || e.schools.includes(spell.school)) && (!e.list || spell.classes.includes(e.list));
/** Resolve a count that may depend on class level: 3 or {"3": 3, "7": 5} */
export function countAt(n, clevel) {
    if (n == null)
        return 0;
    if (typeof n === "number")
        return n;
    const keys = Object.keys(n).map(Number).filter((k) => k <= clevel).sort((a, b) => b - a);
    return keys.length ? n[String(keys[0])] : 0;
}
function tokenize(s) {
    const out = [];
    const re = /\s*(?:(\d+(?:\.\d+)?)|([a-z_][a-z_.]*)|(>=|<=|[-+*/(),<>]))/gy;
    let pos = 0;
    while (pos < s.length) {
        re.lastIndex = pos;
        const m = re.exec(s);
        if (!m) {
            if (/^\s*$/.test(s.slice(pos)))
                break;
            throw new Error(`Bad expression "${s}" at ${pos}`);
        }
        if (m[1])
            out.push({ t: "num", v: Number(m[1]) });
        else if (m[2])
            out.push({ t: "id", v: m[2] });
        else if (m[3])
            out.push({ t: "op", v: m[3] });
        pos = re.lastIndex;
    }
    return out;
}
const FUNCS = {
    max: Math.max, min: Math.min, floor: Math.floor, ceil: Math.ceil,
};
export function evalExpr(e, vars) {
    if (typeof e === "number")
        return e;
    const toks = tokenize(e);
    let i = 0;
    const peek = () => toks[i];
    const take = (v) => {
        const t = toks[i++];
        if (!t || (v && t.v !== v))
            throw new Error(`Bad expression "${e}"`);
        return t;
    };
    const primary = () => {
        const t = take();
        if (t.t === "num")
            return t.v;
        if (t.t === "op" && t.v === "(") {
            const v = cmp();
            take(")");
            return v;
        }
        if (t.t === "op" && t.v === "-")
            return -primary();
        if (t.t === "id") {
            if (Object.hasOwn(FUNCS, t.v) && peek()?.v === "(") {
                take("(");
                const args = [cmp()];
                while (peek()?.v === ",") {
                    take(",");
                    args.push(cmp());
                }
                take(")");
                return FUNCS[t.v](...args);
            }
            if (!Object.hasOwn(vars, t.v))
                throw new Error(`Unknown variable "${t.v}" in "${e}"`);
            return vars[t.v];
        }
        throw new Error(`Bad expression "${e}"`);
    };
    const term = () => {
        let v = primary();
        while (peek()?.v === "*" || peek()?.v === "/")
            v = take().v === "*" ? v * primary() : v / primary();
        return v;
    };
    const sum = () => {
        let v = term();
        while (peek()?.v === "+" || peek()?.v === "-")
            v = take().v === "+" ? v + term() : v - term();
        return v;
    };
    const cmp = () => {
        const a = sum();
        const op = peek()?.v;
        if (op === ">=" || op === "<=" || op === ">" || op === "<") {
            take();
            const b = sum();
            return Number(op === ">=" ? a >= b : op === "<=" ? a <= b : op === ">" ? a > b : a < b);
        }
        return a;
    };
    const v = cmp();
    if (i !== toks.length)
        throw new Error(`Bad expression "${e}"`);
    return v;
}
/** Validate an expression without a character (used by tests / data checks) */
export function checkExpr(e) {
    const vars = { prof: 2, level: 1, clevel: 1, slot: 1 };
    for (const a of ["str", "dex", "con", "int", "wis", "cha"]) {
        vars[`mod.${a}`] = 0;
        vars[`score.${a}`] = 10;
    }
    try {
        evalExpr(e, vars);
        return null;
    }
    catch (err) {
        return err.message;
    }
}
/** Die that changes with class level: {"3":"d8","10":"d10"} -> "d10" at 12 */
export function dieAt(die, clevel) {
    if (!die || typeof die === "string")
        return die;
    const keys = Object.keys(die).map(Number).filter((k) => k <= clevel).sort((a, b) => b - a);
    return keys.length ? die[String(keys[0])] : undefined;
}
/** Keep each original index: persisted choices are keyed by owner and index. */
export function enabledRules(owners, toggles) {
    const groups = new Map();
    for (const o of owners)
        o.effects.forEach((e, i) => {
            if (e.when && !toggles[e.when])
                return;
            const rows = groups.get(e.k) ?? [];
            rows.push({ o, e, i });
            groups.set(e.k, rows);
        });
    return (kind) => (groups.get(kind) ?? []);
}
