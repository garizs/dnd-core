// What the screens of the game master, the preparation and the television receive. The
// server has already decided what may be shown: a missing field leaves no trace on screen.
import type { SlotView, TurnCost } from "../model.js";

export type Side = "party" | "enemy" | "neutral";
export type Fate = "alive" | "down" | "stable" | "dead";
export type Stock = { left: number; max: number };
export type DeathView = { ok: number; fail: number };

/** Exact points, a share of the bar or a word. No field means no bar. */
export type Health =
  | { kind: "exact"; current: number; max: number; temp?: number }
  | { kind: "share"; /** 0…1 */ share: number }
  | { kind: "words"; text: string };

export interface FaceView {
  id: string;
  name: string;
  color: string;
  /** Key of the drawings registry. */
  art?: string;
  /** Address of the user's own picture, wins over art. */
  image?: string;
  /** Number of a copy. */
  tag?: string;
  fate?: Fate;
  side?: Side;
}

export interface MarkView { art: string; name: string; detail?: string }

export interface UnitView extends FaceView {
  health?: Health;
  ac?: number;
  marks?: readonly MarkView[];
  concentration?: MarkView;
  reaction?: "ready" | "spent";
  hidden?: boolean;
  surprised?: boolean;
  /** What the table waits for from the player, a complete phrase. */
  waiting?: string;
  /** The phone of the player is silent, a complete phrase. */
  offline?: string;
}

/** An action shown as a drawing. */
export interface ActView {
  id: string;
  name: string;
  art: string;
  cost: TurnCost | "free";
  /** A complete phrase: why the action is not available. */
  reason?: string;
  /** Strikes of a multiattack. */
  hits?: Stock;
  recharge?: { from: number; ready: boolean };
  day?: Stock;
  slot?: SlotView;
  /** Price in legendary actions. */
  legendary?: number;
  /** A short complete caption instead of dots: the range of a step, "×2". */
  mark?: string;
  /** The number was entered by the game master. */
  own?: boolean;
}
