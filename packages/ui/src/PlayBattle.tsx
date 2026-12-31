import type { ComponentProps, ComponentPropsWithRef, ReactNode } from "react";
import { MovementMeter, type Pull } from "./ActionButton.js";
import { AimPanel, RollPlate } from "./Aim.js";
import { ActionArc, ActionPages, arcPlace, CornerActions, EndTurnButton, Toast } from "./Arc.js";
import { Button } from "./Button.js";
import { EconomyMark } from "./Economy.js";
import { HeroBadge } from "./Face.js";
import { useLabels } from "./labels.js";
import type { TurnCost } from "./model.js";
import { SystemMessage } from "./Notice.js";
import { OfflineRoot } from "./Offline.js";
import type { ActionPage, ActionTile, Hand } from "./play.js";
import { ReactionPrompt, WaitSign } from "./Prompt.js";
import { InitiativeTrack, type InitiativeTrackProps } from "./table/InitiativeTrack.js";
import { useTableLabels, type TableLabels } from "./table/labels.js";
import { TableRoot } from "./table/Root.js";

/** The big button in the corner while something is being chosen. */
export type Yes = { art: string; label: string; onTap(): void; disabled?: boolean; reaction?: boolean; testId?: string };

export type PlayMode =
  /** One's own turn. ready: the action and the bonus action are spent. onClose: outside a fight the same arc is only opened
   * for a while, it has no signs of the turn and is closed instead of ending the turn. */
  | { kind: "turn"; ready: boolean; onClose?(): void }
  | { kind: "aim"; aim: ComponentProps<typeof AimPanel>; yes: Yes; onCancel(): void }
  /** A question of the table. */
  | { kind: "ask"; ask: ComponentProps<typeof ReactionPrompt> }
  /** Somebody else's turn: only reactions are left. */
  | { kind: "watch"; reactions: readonly ActionTile[] }
  /** The table waits for somebody or there is no connection. */
  | { kind: "wait"; text?: string }
  /** The hero is down or takes a place before the fight: the host brings the content. asks: it is a question of the table. */
  | { kind: "custom"; content: ReactNode; asks?: true };

export interface PlayBattleProps {
  /** The map takes the whole screen, everything else lies over it. */
  field: ReactNode;
  hero: ComponentProps<typeof HeroBadge>;
  queue?: Pick<InitiativeTrackProps, "seats" | "round" | "phase" | "onPick">;
  mode: PlayMode;
  pages: readonly ActionPage[]; page: string; onPage(key: string): void;
  dismiss?: ComponentProps<typeof ActionArc>["dismiss"];
  tiles: readonly ActionTile[]; main?: ActionTile; spent: Readonly<Record<TurnCost, boolean>>;
  onTile(key: string): void; onHold?(key: string): void; pull?(key: string): Pull; shake?: string | null;
  move?: ComponentProps<typeof MovementMeter>;
  onEndTurn?(): void;
  /** The table has not answered yet: what cannot be taken back is locked. */
  busy?: boolean;
  /** There is no connection. Everything that needs the table is dimmed, looking and choosing go on.
   * A tap on something dimmed calls this, and the host says why. */
  offline?(): void;
  /** The last roll. It lies at the bottom: the field above shows whom it has hit. While the bottom is taken by a question
   * it moves under the queue, and the host gives only the roll the question is about, and it makes way for the choice of the next target. */
  roll?: ComponentProps<typeof RollPlate>;
  /** What may be added to the last hit, see OfferPlate. It lies under the queue and leaves the corner to the turn. */
  offer?: ReactNode;
  /** Signs of what acts on the hero. */
  effects?: ReactNode;
  /** Stays until the host takes it away: a refusal of the table, the first words about a lost connection. It lies on the figures. */
  notice?: string | null; shakeNotice?: boolean;
  toast?: string | null; /** A tap on the toast. Without it taps go through to the field. */ onToast?(): void; hand?: Hand;
  /** Words of the queue. Without them the ones of the nearest TableRoot are used. */
  labels?: TableLabels;
  /** The screen works on an upright phone too: there is no fight, or a question of the table waits. The host tells to turn the phone without it. */
  upright?: boolean;
  /** An open card. */
  children?: ReactNode;
}

type Shared = Pick<PlayBattleProps, "spent" | "onTile" | "onHold" | "pull" | "shake"> & { hand: Hand };

function OwnTurn({ ready, pages, page, onPage, tiles, main, dismiss, spent, onTile, onHold, pull, shake, move, onEndTurn, onClose, busy, hand }:
  Shared & Pick<PlayBattleProps, "pages" | "page" | "onPage" | "tiles" | "main" | "dismiss" | "move" | "onEndTurn" | "busy"> & { ready: boolean; onClose?(): void }) {
  const say = useLabels();
  return <>
    <ActionPages pages={pages} current={page} onPick={onPage} hand={hand}/>
    <ActionArc page={page} tiles={tiles} main={main} dismiss={dismiss} spent={onClose ? undefined : spent} shake={shake} hand={hand} onTap={onTile} onHold={onHold} pull={pull}/>
    {move && <MovementMeter {...move}/>}
    {onClose ? <Button className="play-end" data-hand={hand} onClick={onClose}>{say.close}</Button>
      : onEndTurn && <EndTurnButton ready={ready} disabled={busy} hand={hand} onTap={onEndTurn}/>}
  </>;
}

/** The action and the bonus action wait for one's own turn, so their signs are out. */
function Watching({ reactions, spent, onTile, onHold, pull, shake, hand }: Shared & { reactions: readonly ActionTile[] }) {
  return <>
    <ActionArc page="" tiles={reactions} spent={{ action: true, bonus: true, reaction: spent.reaction }} shake={shake} hand={hand}
      onTap={onTile} onHold={onHold} pull={pull}/>
    <div className="play-arc" data-hand={hand}>
      <span className="play-battle-reaction" style={arcPlace(0, 0, 78, hand)}><EconomyMark kind="reaction" spent={spent.reaction}/></span>
    </div>
  </>;
}

/** The combat screen of a phone. It shows the model it was given: nothing is counted or remembered here. */
export function PlayBattle({
  field, hero, queue, mode, pages, page, onPage, tiles, main, dismiss, spent, onTile, onHold, pull, shake, move, onEndTurn, busy, offline, roll, offer, effects, notice, shakeNotice, toast, onToast,
  hand = "right", labels, upright, children, className, ...props
}: PlayBattleProps & Omit<ComponentPropsWithRef<"main">, keyof PlayBattleProps>) {
  const say = useLabels(), outer = useTableLabels();
  const shared: Shared = { spent, onTile, onHold, pull, shake, hand };
  // A question takes the bottom. In the middle the plate would lie on the creature the question is about: the corner is free then.
  const corner = mode.kind === "ask", asked = mode.kind === "custom" && !!mode.asks;
  // Without its caption the total of an enemy, which has no dice, is a number about nothing.
  const plate = roll && mode.kind !== "aim" && !(corner && !roll.roll.faces?.length) && <RollPlate {...roll} {...(corner && { corner, chosen: undefined })} hand={hand}/>;
  return <TableRoot screen="phone" labels={labels ?? outer}><OfflineRoot value={offline}>
    <main {...props} className={"play-battle" + (className ? " " + className : "")} data-mode={mode.kind} data-hand={hand} data-upright={upright || undefined} aria-busy={busy || undefined} data-offline={!!offline || undefined}>
      <div className="play-battle-field" data-part="field">{field}</div>
      <HeroBadge {...hero}/>
      {(effects || queue) && <div className="play-battle-top">
        {effects && <div className="play-battle-effects" data-part="effects">{effects}</div>}
        {queue && <InitiativeTrack view="phone" data-part="queue" {...queue}/>}
      </div>}

      {mode.kind === "turn" && <OwnTurn {...shared} ready={mode.ready} dismiss={dismiss} pages={pages} page={page} onPage={onPage} tiles={tiles} main={main}
        move={move} onEndTurn={onEndTurn} onClose={mode.onClose} busy={busy}/>}
      {mode.kind === "aim" && <>
        <AimPanel {...mode.aim} hand={hand}/>
        <CornerActions main={{ ...mode.yes, disabled: mode.yes.disabled || busy }} cancel={{ label: say.cancel, onTap: mode.onCancel }} hand={hand}/>
      </>}
      {mode.kind === "ask" && <ReactionPrompt {...mode.ask} pending={mode.ask.pending || busy} hand={hand}/>}
      {mode.kind === "watch" && <Watching {...shared} reactions={mode.reactions}/>}
      {mode.kind === "wait" && <WaitSign text={mode.text ?? say.waitOthers} hand={hand}/>}
      {mode.kind === "custom" && mode.content}

      {!asked && plate}
      {(notice || offer || asked && plate || toast) && <div className="play-battle-news">
        {notice && <SystemMessage className="play-battle-notice" data-part="notice" data-shake={shakeNotice || undefined}>{notice}</SystemMessage>}
        {offer}
        {asked && plate}
        <Toast text={toast ?? null} onTap={onToast}/>
      </div>}
      {children}
    </main>
  </OfflineRoot></TableRoot>;
}
