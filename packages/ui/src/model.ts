import type { Sign } from "@garizs/dnd-core/influence";
/** Values are calculated by the rules and arrive ready. Rendering never pays a
 * cost, chooses the most convenient source or resolves a conditional rider. */
import type { SlotRef } from "@garizs/dnd-core/slots";

export type MechanicKind = "weapon" | "spell" | "ability" | "item" | "effect" | "resource"
  | "choice" | "feature" | "action" | "stat" | "class" | "companion" | "roll"
  | "character" | "settings" | "reference";
export type CardMode = "read" | "apply" | "choose" | "result" | "edit" | "blocked";
/** The three parts of a turn. Free and passive cards have nothing to spend. */
export type TurnCost = "action" | "reaction" | "bonus";
export type EffectPart = {
  formula: string;
  type?: string | null;
  kind?: "damage" | "heal" | "temp" | "other";
  /** Repeated targets or rays. Never multiply a roll by inferring a number from its title. */
  times?: number;
  label?: string;
  note?: string;
  conditional?: boolean;
  /** An additional die or modifier attached to another action. false: a number of its own, for somebody else or instead of the usual one. */
  additive?: boolean;
  total?: number;
  dice?: readonly number[];
};
export type EffectMode = "row" | "card" | "result" | "history";
export type TextRanges = readonly (readonly [number,number])[];

/** A pool of uses with its owner already resolved. The drawing is required so that
 * a bare identifier cannot be shown as a price without asking the rules first. */
export type ResourceView = {
  id: string;
  /** Key of the drawings registry. Empty when the pool has none. */
  art: string;
  name?: string;
  /** Class, race, feat or item the pool belongs to. */
  owner?: string;
  /** Another pool of the hero has the same name, so the owner is read out too. */
  ambiguous?: boolean;
  unlimited?: boolean;
  /** What to do when the pool depends on a choice that has not been made. */
  missing?: string;
  /** The unit is drawn by the component instead of artwork. */
  mark?: "drop" | "crown";
  /** What stands next to the number: a continuous bar or groups of five. */
  scale?: "gauge" | "bands";
};
/** A bank of slots or one payment. Core tells its kind, name and key. */
export type SlotView = SlotRef & { left?: number; max?: number };

export type BalanceProps = (
  | { [K in keyof ResourceView]?: K extends "unlimited" ? boolean : never } & { compact?: false }
  | ResourceView & { compact?: boolean }
) & {
  left: number;
  max?: number;
  die?: string | number;
  /** Signed change in the remaining amount, not in "used". */
  delta?: number;
};

type Attack = { kind:"attack"; bonus:number; /** Thrown together with the d20: «1к4» of Bless. */ dice?:string };
type Die = { kind:"die"; die:number; text?:string };
export type Price = string | number | Attack | Die
  | ({ kind:"resource"; n?:number } & ResourceView)
  | { kind:"slot"; level:number; source?:"pact"|"ordinary"; created?:boolean; minimum?:boolean; compact?:boolean;
      payment?: SlotView }
  | { kind:"free"|"next"|"selected"|"choose"; text?:string }
  | ({ kind:"stock" } & BalanceProps)
  | { kind:TurnCost|"time"|"money"|"quantity"|"label"; text:string }
  | { kind:"all"; prices:readonly Price[] };
export type Fact = string | number | Attack | Die
  | { kind:"save"; ability:string; dc:number; full?:boolean; brief?:boolean }
  | { kind:"condition"; id:string; text:string }
  | { kind:"match"; text:string; matches:TextRanges }
  | { kind:"rarity"; rarity:string; text:string }
  | { kind:"uses"; text:string; art?:string }
  | { kind:"range"|"duration"|"concentration"|"target"|"source"|"note"|"reason"|"positive"|"time"|"armor"|"speed"|"check"|"warning"|"proficiency"|"grip"|"weight"; text:string }
  /** shape: the drawing before the number. */
  | { kind:"area"; text:string; shape?:"circle"|"square"|"cone"|"line" }
  | { kind:"damageType"; type:string; text?:string }
  | { kind:"effects"; parts:readonly EffectPart[] }
  /** What an effect does, by a drawing and a number: see Signs. */
  | { kind:"sign"; sign:Sign }
  | { kind:"price"; price:Price };
export type FactList = Fact | readonly (Fact | undefined | null | false)[] | null | undefined | false;

export function visibleFacts(items: FactList): Fact[] {
  const values: readonly (Fact | undefined | null | false)[] = Array.isArray(items) ? items : [items as Fact | undefined | null | false];
  return values.filter((v): v is Fact => v !== undefined && v !== null && v !== false && v !== "");
}

/** A total with the terms the rules supplied. */
export type Calculation = { value: number; parts: readonly { label: string; value: number }[] };
export type ProficiencyLevel = "none" | "half" | "prof" | "expert";
export type RollMode = "normal" | "advantage" | "disadvantage";

export type DieFace = {
  d: number;
  v: number;
  /** The lower or higher d20 that advantage or disadvantage discards. */
  dropped?: boolean;
  negative?: boolean;
};
/** The recorded roll as it is shown. A host keeps its own record with more fields. */
export type RollView = {
  label: string;
  /** Faces in words, for example "к20: 14". */
  dice: string;
  total: number;
  parts: readonly { label: string; value: number | string }[];
  faces?: DieFace[];
  /** Full damage expression, including different dice of a single damage type. */
  formula?: string;
  damageType?: string;
  effectKind?: "damage" | "heal" | "temp" | "other";
  groups?: readonly { label: string; type?: string; count: number; total: number; formula?: string }[];
  /** A total entered by hand does not determine the subtotal for either damage type. */
  declared?: readonly { formula: string; type?: string; label: string }[];
  crit?: boolean;
  fumble?: boolean;
  note?: string;
  art?: string;
  subtitle?: string;
  verdict?: string;
  contextKind?: "check" | "attack" | "save";
  forcedHit?: string;
  /** A d20 with modifiers rather than an amount. Attacks, saves and checks with a context need no mark. */
  check?: boolean;
  /** The player rolled real dice, so faces may be unknown. */
  physical?: boolean;
  /** An attack that offers its damage next. */
  followUp?: unknown;
};
