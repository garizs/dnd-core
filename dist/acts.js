import { formatDice } from "./notation.js";
import { usesResourceId } from "./resources.js";
export { usesResourceId } from "./resources.js";
import { evalExpr } from "./effects.js";
import { parseDice } from "./dice.js";
import { requiresManual } from "./manualActs.js";
export const ECONOMY_RU = {
    action: "Действие",
    bonus: "Бонусное",
    reaction: "Реакция",
    free: "Свободно",
    none: "Без действия",
    passive: "Пассивное",
};
/** keys: "<feature id>", "trait:<trait id>", "feat:<feat id>", "base:<id>" */
export const actKey = {
    feature: (id) => id,
    trait: (id) => `trait:${id}`,
    feat: (id) => `feat:${id}`,
    base: (id) => `base:${id}`,
};
// ---------------- templates ----------------
/** "{8 + prof + mod.wis}" → "13"; a bad expression shows "?" instead of crashing the sheet */
export function fill(tpl, vars) {
    return tpl.replace(/\{([^{}]+)\}/g, (_, e) => {
        try {
            const v = evalExpr(e.trim(), vars);
            return String(Math.floor(v));
        }
        catch {
            return "?";
        }
    })
        .replace(/\+\s*-\s*(\d)/g, "− $1")
        .replace(/\+\s*0(?!\d)(\s*(фт|к|×))?/g, (m, _s, unit) => (unit ? m : ""))
        .replace(/\s{2,}/g, " ")
        .trim();
}
/** dice template → clean dice text: "1к6 + 4", "2к8", "1к10 + 9" */
export function fillDice(tpl, vars) {
    const s = fill(tpl, vars);
    try {
        const expr = parseDice(s);
        return { expr, text: formatDice(expr) };
    }
    catch {
        return null;
    }
}
/** a stat value: dice get cleaned up, anything else is filled as text */
function fillStat(tpl, vars) {
    const s = fill(tpl, vars);
    if (/^[\dк+\s−-]+$/.test(s) && /к/.test(s)) {
        try {
            return formatDice(parseDice(s));
        }
        catch {
            return s;
        }
    }
    return s;
}
/** vars for one owner: the sheet's vars with clevel = the owner's class level */
export function ownerVars(sheet, c, classId) {
    const clevel = classId ? c.classes.find((e) => e.classId === classId)?.level ?? 0 : sheet.actVars.level ?? 0;
    return { ...sheet.actVars, clevel };
}
export const defsFor = (map, key) => {
    const d = map[key];
    return d ? (Array.isArray(d) ? d : [d]) : [];
};
export function resolveAct(def, i, owner, sheet, c) {
    const vars = ownerVars(sheet, c, owner.classId);
    if (def.min != null && (vars.clevel ?? 0) < def.min)
        return null;
    if (def.max != null && (vars.clevel ?? 0) > def.max)
        return null;
    let cost;
    if (def.cost && "slot" in def.cost)
        cost = { slot: def.cost.slot, label: def.cost.label ?? `ячейка ${def.cost.slot}+` };
    else if (def.cost || def.uses) {
        const resId = def.cost && "res" in def.cost ? def.cost.res : usesResourceId(owner.key, i);
        const r = sheet.resources.find((x) => x.id === resId);
        let n = 1;
        if (def.cost && "res" in def.cost && def.cost.n != null) {
            try {
                n = Math.max(0, Math.floor(evalExpr(def.cost.n, vars)));
            }
            catch {
                n = 1;
            }
        }
        const label = def.cost && "res" in def.cost && def.cost.label ? fill(def.cost.label, vars) : r ? costLabel(r.name, n, resId) : resId;
        cost = { res: resId, n, label, left: r ? r.max - r.used : 0, max: r?.max ?? 0, unlimited: r?.unlimited };
    }
    const dice = def.dice ? fillDice(def.dice.expr, vars) : null;
    let save;
    if (def.save) {
        let dc = 0;
        try {
            dc = Math.floor(evalExpr(def.save.dc, vars));
        }
        catch {
            dc = 0;
        }
        save = { ability: def.save.ability, dc, effect: def.save.effect ? fill(def.save.effect, vars) : undefined };
    }
    const id = `${owner.key}#${i}`;
    return {
        id,
        key: owner.key,
        name: def.name ?? owner.name,
        source: owner.source,
        economy: def.economy,
        cost,
        perTurn: def.perTurn,
        range: def.range ? fill(def.range, vars) : undefined,
        area: def.area ? fill(def.area, vars) : undefined,
        duration: def.duration ? fill(def.duration, vars) : undefined,
        when: def.when ? fill(def.when, vars) : undefined,
        // An imprecise hit filter would offer and roll this effect as part of
        // ordinary weapon damage. The complete condition stays on the card.
        on: requiresManual(id) ? undefined : def.on,
        stats: (def.stats ?? []).slice(0, 3).map((s) => ({ label: fill(s.label, vars), value: fillStat(s.value, vars) })),
        dice: dice && def.dice ? { ...dice, kind: def.dice.kind, type: def.dice.type, label: def.dice.label ? fill(def.dice.label, vars) : def.name ?? owner.name } : undefined,
        save,
        summary: fill(def.summary, vars),
        attacks: def.attacks,
        addsAction: def.addsAction,
        desc: owner.desc,
        page: owner.page,
        level: owner.level,
    };
}
/** "1 ци", "2 ци", "1 заряд: Ярость" */
function costLabel(name, n, id) {
    if (id === "ki")
        return `${n} ци`;
    if (id === "sorcery-points")
        return `${n} ед. чародейства`;
    if (id === "lay-on-hands")
        return `${n} хитов из запаса`;
    if (id.startsWith("act:"))
        return n === 1 ? "1 использование" : `${n} использования`;
    return n === 1 ? name : `${n} × ${name}`;
}
export function spellEconomy(cast) {
    const s = cast.toLowerCase();
    if (s.startsWith("1 бонусное"))
        return { economy: "bonus" };
    if (s.startsWith("1 реакция")) {
        const m = /реакция,?\s*(?:которую вы совершаете|совершаемая)?\s*(.*)$/i.exec(cast);
        const when = m?.[1]?.replace(/^[\s,]+/, "").trim();
        return { economy: "reaction", when: when ? when.charAt(0).toLowerCase() + when.slice(1) : undefined };
    }
    if (s.startsWith("1 действие"))
        return { economy: "action" };
    return { economy: "passive" };
}
/** an "on hit" card fits this attack: unarmed strikes are melee weapon attacks, but not weapons (Sneak Attack) */
export function hitMatches(on, a, fromPool = false) {
    const unarmed = a.uid === "unarmed";
    switch (on) {
        case "hit": return true;
        case "hit-melee": return a.melee;
        case "hit-melee-weapon": return a.melee;
        case "hit-weapon": return !unarmed;
        case "hit-unarmed": return unarmed;
        case "hit-pool-unarmed": return unarmed && fromPool;
        case "hit-ranged-weapon": return !a.melee && !unarmed;
    }
}
