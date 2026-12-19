import { formatDice } from "./notation.js";
import { usesResourceId } from "./resources.js";
export { usesResourceId } from "./resources.js";
// "What it costs and what it does" for every active feature, racial trait, feat and basic action.
//
// The book text stays as it is (shown under «Текст книги»). On top of it every active thing gets a
// small hand-written definition (src/data/acts/*.ts): economy (action / bonus / reaction…), the
// resource it spends, range, trigger, up to three big numbers and one or two plain sentences.
// Numbers are templates — "{8 + prof + mod.wis}" — computed for the character, so the card says
// "Сл 13", not "8 + your proficiency bonus + your Wisdom modifier".
//
// The UI knows nothing about classes: it only draws ActCards built here.

import type { CharacterBuild as Character } from "./model.js";
import type { Sheet } from "./derive.js";
import { evalExpr, type Expr } from "./effects.js";
import { parseDice, type DiceExpr } from "./dice.js";
import type { Ability } from "./catalog.js";

import { requiresManual } from "./manualActs.js";

export type Economy = "action" | "bonus" | "reaction" | "free" | "none" | "passive";

export const ECONOMY_RU: Record<Economy, string> = {
  action: "Действие",
  bonus: "Бонусное",
  reaction: "Реакция",
  free: "Свободно",
  none: "Без действия",
  passive: "Пассивное",
};

/** When an ability is offered right in the roll after a successful attack */
/** "hit-pool-unarmed": an unarmed strike granted by a used ability (Flurry of Blows) */
export type OnHit = "hit" | "hit-melee" | "hit-weapon" | "hit-melee-weapon" | "hit-unarmed" | "hit-ranged-weapon" | "hit-pool-unarmed";

export interface ActDef {
  /** card title if it differs from the feature's name (or a feature has several cards) */
  name?: string;
  economy: Economy;
  /** a resource the use spends: an id from the sheet's resources ("ki", "rage", "channel-divinity",
   *  "bardic-inspiration", "sorcery-points", "lay-on-hands", an "act:<owner>" made by `uses`, or a
   *  book resource id); `n` may be an expression; `slot` = a spell slot of at least that level */
  cost?: { res: string; n?: Expr; label?: string } | { slot: number; label?: string };
  /** own limited uses ("once per short rest") — becomes a counter named after the card */
  uses?: { max: Expr; reset: "short" | "long" };
  /** at most this many times per turn (Sneak Attack: 1) */
  perTurn?: number;
  range?: string;
  area?: string;
  duration?: string;
  /** trigger or condition, one short line: "после действия Атака", "по вам попала дальнобойная атака" */
  when?: string;
  /** offered in the damage roll after this kind of hit */
  on?: OnHit;
  /** up to three big numbers: { label: "урон", value: "{cs.rogue.sneak_attack.dice_count}к6" } */
  stats?: { label: string; value: string }[];
  /** what "Использовать" rolls */
  dice?: { expr: string; kind: "damage" | "heal" | "temp" | "reduce" | "check"; type?: string; label?: string };
  save?: { ability: Ability; dc: Expr; effect?: string };
  /** one or two plain sentences, own words, nothing that isn't in the rules text; {expr} templates */
  summary: string;
  /** "Использовать" grants this many attacks, rolled from the attack list (Flurry of Blows: 2) */
  attacks?: number;
  /** "Использовать" gives one more action this turn (Action Surge) */
  addsAction?: boolean;
  /** card applies from / up to this class level (owner class; character level for race / feat) */
  min?: number;
  max?: number;
}

export type ActMap = Record<string, ActDef | ActDef[]>;

/** keys: "<feature id>", "trait:<trait id>", "feat:<feat id>", "base:<id>" */
export const actKey = {
  feature: (id: string) => id,
  trait: (id: string) => `trait:${id}`,
  feat: (id: string) => `feat:${id}`,
  base: (id: string) => `base:${id}`,
};

export interface ActCard {
  id: string;
  key: string;
  name: string;
  /** "Монах 2", "Раса", "Черта", "Базовое действие" */
  source: string;
  economy: Economy;
  cost?: { res: string; n: number; label: string; left: number; max: number; unlimited?: boolean } | { slot: number; label: string };
  perTurn?: number;
  range?: string;
  area?: string;
  duration?: string;
  when?: string;
  on?: OnHit;
  stats: { label: string; value: string }[];
  dice?: { expr: DiceExpr; text: string; kind: NonNullable<ActDef["dice"]>["kind"]; type?: string; label: string };
  save?: { ability: Ability; dc: number; effect?: string };
  summary: string;
  attacks?: number;
  addsAction?: boolean;
  /** book text */
  desc: string[];
  page?: string | null;
  /** order inside a section */
  level: number;
}

// ---------------- templates ----------------

/** "{8 + prof + mod.wis}" → "13"; a bad expression shows "?" instead of crashing the sheet */
export function fill(tpl: string, vars: Record<string, number>): string {
  return tpl.replace(/\{([^{}]+)\}/g, (_, e: string) => {
    try {
      const v = evalExpr(e.trim(), vars);
      return String(Math.floor(v));
    } catch {
      return "?";
    }
  })
    .replace(/\+\s*-\s*(\d)/g, "− $1")
    .replace(/\+\s*0(?!\d)(\s*(фт|к|×))?/g, (m, _s, unit) => (unit ? m : ""))
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** dice template → clean dice text: "1к6 + 4", "2к8", "1к10 + 9" */
export function fillDice(tpl: string, vars: Record<string, number>): { expr: DiceExpr; text: string } | null {
  const s = fill(tpl, vars);
  try {
    const expr = parseDice(s);
    return { expr, text: formatDice(expr) };
  } catch {
    return null;
  }
}

/** a stat value: dice get cleaned up, anything else is filled as text */
function fillStat(tpl: string, vars: Record<string, number>): string {
  const s = fill(tpl, vars);
  if (/^[\dк+\s−-]+$/.test(s) && /к/.test(s)) {
    try {
      return formatDice(parseDice(s));
    } catch {
      return s;
    }
  }
  return s;
}

// ---------------- building cards ----------------

export interface ActOwner {
  key: string;
  name: string;
  source: string;
  /** class whose level is `clevel` */
  classId?: string;
  desc: string[];
  page?: string | null;
  level: number;
}

/** vars for one owner: the sheet's vars with clevel = the owner's class level */
export function ownerVars(sheet: Sheet, c: Character, classId?: string): Record<string, number> {
  const clevel = classId ? c.classes.find((e) => e.classId === classId)?.level ?? 0 : sheet.actVars.level ?? 0;
  return { ...sheet.actVars, clevel };
}

export const defsFor = (map: ActMap, key: string): ActDef[] => {
  const d = map[key];
  return d ? (Array.isArray(d) ? d : [d]) : [];
};

export function resolveAct(def: ActDef, i: number, owner: ActOwner, sheet: Sheet, c: Character): ActCard | null {
  const vars = ownerVars(sheet, c, owner.classId);
  if (def.min != null && (vars.clevel ?? 0) < def.min) return null;
  if (def.max != null && (vars.clevel ?? 0) > def.max) return null;
  let cost: ActCard["cost"];
  if (def.cost && "slot" in def.cost) cost = { slot: def.cost.slot, label: def.cost.label ?? `ячейка ${def.cost.slot}+` };
  else if (def.cost || def.uses) {
    const resId = def.cost && "res" in def.cost ? def.cost.res : usesResourceId(owner.key, i);
    const r = sheet.resources.find((x) => x.id === resId);
    let n = 1;
    if (def.cost && "res" in def.cost && def.cost.n != null) {
      try {
        n = Math.max(0, Math.floor(evalExpr(def.cost.n, vars)));
      } catch {
        n = 1;
      }
    }
    const label = def.cost && "res" in def.cost && def.cost.label ? fill(def.cost.label, vars) : r ? costLabel(r.name, n, resId) : resId;
    cost = { res: resId, n, label, left: r ? r.max - r.used : 0, max: r?.max ?? 0, unlimited: r?.unlimited };
  }
  const dice = def.dice ? fillDice(def.dice.expr, vars) : null;
  let save: ActCard["save"];
  if (def.save) {
    let dc = 0;
    try {
      dc = Math.floor(evalExpr(def.save.dc, vars));
    } catch {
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
function costLabel(name: string, n: number, id: string): string {
  if (id === "ki") return `${n} ци`;
  if (id === "sorcery-points") return `${n} ед. чародейства`;
  if (id === "lay-on-hands") return `${n} хитов из запаса`;
  if (id.startsWith("act:")) return n === 1 ? "1 использование" : `${n} использования`;
  return n === 1 ? name : `${n} × ${name}`;
}


export function spellEconomy(cast: string): { economy: Economy; when?: string } {
  const s = cast.toLowerCase();
  if (s.startsWith("1 бонусное")) return { economy: "bonus" };
  if (s.startsWith("1 реакция")) {
    const m = /реакция,?\s*(?:которую вы совершаете|совершаемая)?\s*(.*)$/i.exec(cast);
    const when = m?.[1]?.replace(/^[\s,]+/, "").trim();
    return { economy: "reaction", when: when ? when.charAt(0).toLowerCase() + when.slice(1) : undefined };
  }
  if (s.startsWith("1 действие")) return { economy: "action" };
  return { economy: "passive" };
}

/** an "on hit" card fits this attack: unarmed strikes are melee weapon attacks, but not weapons (Sneak Attack) */
export function hitMatches(on: OnHit, a: { uid: string; melee: boolean }, fromPool = false): boolean {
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
