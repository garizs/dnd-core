import type { Sign } from "@garizs/dnd-core/influence";
import type { SystemSymbolId } from "./symbols.js";
import type { DieFace, EffectPart, FactList, Price, RollMode, TurnCost } from "./model.js";

/** A point of the map in cells. The middle of the first cell is 0.5, 0.5. */
export type Spot = { x: number; y: number };
export type Hand = "right" | "left";
export type Side = "party" | "enemy" | "neutral";
/** What the viewer may know: numbers, a part from 0 to 1 or words. Never pass more than that. */
export type Health =
  | { kind: "exact"; current: number; max: number; temp?: number }
  | { kind: "share"; share: number }
  | { kind: "words"; text: string };
export type Fate = "alive" | "down" | "stable" | "dead";
export type Mark = { art: string; title: string };
export type Pool = { left: number; max: number; look: "slot" | "drop" | "dot" };

export interface ActionTile {
  key: string; name: string; art: string; cost: TurnCost | "free";
  /** Why it is unavailable. The button still answers a tap, so that the reason can be shown. */
  reason?: string | null;
  /** A short sign in the corner: "↗" for a throw, a quantity, feet of an order. */
  mark?: string;
  /** Attacks left, uses per day, slots. */
  pool?: Pool;
  recharge?: { from: number; ready: boolean };
  pressed?: boolean;
  /** One of several things the same act can do. The plate after a hit names the act once and each of them by its own word. */
  way?: { of: string; name: string };
  /** The dice it adds. The plate after a hit is the only word about them before the tap. */
  adds?: readonly { formula: string; type?: string }[];
  testId?: string;
}
export interface ActionPage {
  key: string; name: string;
  /** Exactly one of the three is drawn: a level, a sign or a drawing. */
  level?: number; symbol?: SystemSymbolId; art?: string;
  pool?: Pool;
  /** Nothing on the page can be used now. */
  empty?: boolean;
  testId?: string;
}

/** One event over a token. An enemy's roll comes without face, total and need: the component has nothing to hide. */
export type FieldFx = { id: string; delay?: number } & (
  | { kind: "save"; ok: boolean; face?: number; total?: number; need?: number }
  /** total: with everything added to the faces, for a roll the viewer may know in full. */
  | { kind: "dice"; faces: readonly (DieFace & { type?: string })[]; total?: number }
  | { kind: "number"; amount: number; tone: "heal" | "temp" | "damage"; type?: string }
  | { kind: "icon"; art: string }
  | { kind: "stamp"; outcome?: "hit" | "crit" | "miss" | "ok" | "fail"; text?: string; good: boolean }
);
/** What the former roll has come to, told while the next one is being entered: its window lies over the map.
 * total: of the throw the word belongs to. good: absent when the word is neither good nor bad. */
export type PastSign = { total?: number; outcome?: "hit" | "crit" | "miss" | "ok" | "fail"; text?: string; good?: boolean }
  | { amount: number; tone: "heal" | "temp" | "damage"; type?: string };
export interface PastRoll { label: string; signs: readonly PastSign[] }
/** How a token is related to what the player has chosen. One at a time. */
/** harmed: one's own under a blow that is meant for others. */
export type TokenMark = "target" | "harmed" | "possible" | "far" | "spared" | "locked" | "chaser";
export interface TokenView {
  id: string; name: string; art?: string; tag?: string; color: string; side: Side;
  /** Address of the user's own picture, wins over art. */
  image?: string;
  at: Spot;
  /** Cells on a side, 0.5 for a tiny creature. */
  span?: number;
  facing?: number;
  health?: Health;
  fate?: Fate;
  prone?: boolean; hidden?: boolean; active?: boolean; mine?: boolean; selected?: boolean;
  /** Stands here only for comparison: another part of the scene is being arranged. */ dim?: boolean;
  statuses?: readonly Mark[];
  mark?: TokenMark;
  /** inside: another token stands right below, the number would be read as its own. beside: that one shares the cell, across from
   * this token, and the free corner is on the right. */
  odds?: { percent: number; mode: RollMode; inside?: boolean; beside?: boolean };
  cover?: 2 | 5;
  /** What falls to this one of what is being shared out: «×2» of the arrows, «15» of the healing. mode: how it will throw the save. */
  share?: { text?: string; mode?: RollMode };
  fx?: readonly FieldFx[];
  /** No figure stands here. cell: only the aim and the signs over a cell. touch: a friend who is felt and not seen, an outline with a name. */
  ghost?: "cell" | "touch";
}
/** The outline comes from areaPolygon of Core, a circle has a radius in cells. */
export type AreaShape = { circle: Spot; radius: number } | { polygon: readonly Spot[] };
/** secret: the words that say nobody else sees it. It is drawn dashed and signed with them. */
interface Placed { secret?: string; picked?: boolean }
export interface ThingView extends Placed {
  id: string; name: string; art: string; color: string; at: Spot; shared?: boolean; ghost?: boolean;
  /** Cells on a side, one by default. */
  width?: number;
}
export interface PatchView extends Placed {
  id: string; name: string; art: string; color?: string; cells: readonly Spot[];
  /** Nothing is seen through it. */
  heavy?: boolean;
  /** Heavy with darkness and not with fog: it is black. */
  dark?: boolean;
  /** The drawing lies here and not in the middle, see patchSpot. */
  spot?: Spot;
}
export interface RouteView {
  /** Middles of the token from the start to the end. */
  path: readonly Spot[];
  tone: "safe" | "danger";
  hits?: readonly { from: Spot; at: Spot }[];
  hazards?: readonly { at: Spot; art: string }[];
}

export type Question =
  /** total is absent on a natural 20: together with the die it would reveal the bonus. */
  | { kind: "hit"; total?: number; ac: number }
  | { kind: "soften"; damage: readonly { amount: number; type?: string }[] }
  | { kind: "strike"; art: string; bonus: number; effects: readonly EffectPart[] }
  | { kind: "path"; hits: readonly { name: string; tag?: string; color: string; art?: string; image?: string; type?: string; bonus?: number; effects?: readonly EffectPart[] }[];
      hazards?: readonly { art: string; name: string; count: number }[]; ac?: number }
  /** dice: what is thrown together with the d20, "Bless" gives a d4. */
  | { kind: "roll"; art: string; /** What the roll is against, in the words of the table: «Огненный шар». */ from?: string; ability?: string; bonus: number; dice?: readonly { d: number; negative?: boolean }[]; dc?: number; mode?: RollMode }
  /** Any other choice in ready words: knock out or kill, keep the old temporary hits or take the new ones. */
  | { kind: "choice"; text: string; art?: string;
      /** What the player may do about it, a smaller line under text. Without it the picked answer names itself there. */ more?: string;
      /** Whose move has raised the question: his face stands first. */ by?: { name: string; tag?: string; color: string; art?: string; image?: string } };
export interface PromptAnswer {
  key: string; label: string; art: string; reaction?: boolean; price?: Price;
  /** What it gives, short and in numbers: «−1к8», «+2», «1 хит». */
  does?: string;
  /** The same by drawings. */
  signs?: readonly Sign[];
  /** The word on its button when several answers are drawn alike: whom it strikes. */
  mark?: string;
  /** Armour class with this answer. */
  ac?: number;
  /** What this answer takes off the damage. */
  softens?: readonly EffectPart[];
  testId?: string;
}

export type DiceMode = "table" | "hand" | "self";

export type StudyPart = "ac" | "hp" | "wound" | "defence" | "stats" | "acts" | "traits" | "mood";
/** An absent part is unknown to the player. An empty list is known to be empty. */
export interface StudyView {
  name: string; art?: string; color: string; kind?: string;
  /** Address of the user's own picture, wins over art. */
  image?: string;
  wound?: string; mood?: string; ac?: number; hp?: { current: number; max: number }; speed?: number;
  /** What the game master has put into words has no drawing: its art is empty. */
  conditions?: readonly Mark[];
  defence?: readonly { type: string; how: "immune" | "resist" | "weak" }[];
  /** What the badges of defence cannot say: «от немагических атак». */
  guard?: string;
  stats?: readonly { label: string; score: number; save: number }[];
  acts?: readonly { key: string; title: string; art: string; effects?: readonly EffectPart[]; detail?: FactList; price?: Price }[];
  traits?: readonly { name: string; text?: string }[];
  /** What nobody knows, the table neither. Such a part is not drawn at all, a lock would promise something behind it. */
  none?: readonly StudyPart[];
}
export interface StudyWay { key: string; name: string; symbol: SystemSymbolId; bonus: number; testId?: string }

export interface EffectView {
  key: string; art: string; name: string; what: string; from?: string; left?: string;
  /** The same as what, a drawing beside every phrase. */ signs?: readonly Sign[];
  /** What the bearer can do to be rid of it. */ way?: string;
  /** What he has begun himself he may stop: the words on the button. */ end?: string;
  tone: "good" | "bad" | "own";
}
export interface SkillView { id: string; name: string; bonus: number; proficient?: boolean }
export interface SpellSetView {
  key: string; name: string; goal?: string; on?: boolean; limit: number;
  /** always: prepared without the set and takes no place, so it is not counted. */
  spells: readonly { art: string; name: string; state: "ready" | "always" | "over" | "missing" }[];
}
