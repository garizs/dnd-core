import { useState, type CSSProperties } from "react";
import { ActionButton, Pips, type Pull } from "./ActionButton.js";
import { Art } from "./Art.js";
import { Button } from "./Button.js";
import { damageColor, damageId } from "./damage.js";
import { EconomyMark } from "./Economy.js";
import { useLabels } from "./labels.js";
import type { TurnCost } from "./model.js";
import { SystemMessage } from "./Notice.js";
import { TableButton } from "./Offline.js";
import type { ActionPage, ActionTile, Hand } from "./play.js";
import { SystemSymbol } from "./SystemSymbol.js";

type Place = readonly [radius: number, degrees: number];
/** The middle of the arc is this far from both edges of the corner. */
const CENTRE = 58;
const BLOCK = 270;
const PLACES: readonly Place[] = [[98, 45], [98, 0], [98, 90], [163, 45], [163, 22.5], [163, 67.5], [163, 0], [163, 90]];
/** The second place of the arc belongs to the refusal, with or without it. */
export const OPTIONS: readonly Place[] = [[98, 45], [98, 90], [163, 45], [163, 67.5], [163, 22.5], [163, 90], [163, 0]];
const SIGNS: readonly (readonly [TurnCost, number])[] = [["reaction", 36], ["bonus", 45], ["action", 54]];

/** Degrees go up from the horizontal, the left hand mirrors the same places. */
export function arcPlace(radius: number, degrees: number, size: number, hand: Hand = "right"): CSSProperties {
  const angle = degrees * Math.PI / 180;
  return {
    [hand]: CENTRE + radius * Math.cos(angle) - size / 2, bottom: CENTRE + radius * Math.sin(angle) - size / 2,
    width: size, height: size,
  };
}

function Rings({ wide }: { wide?: boolean }) {
  const c = BLOCK - CENTRE;
  return <svg className="play-rings" viewBox={`0 0 ${BLOCK} ${BLOCK}`} aria-hidden="true">
    <circle cx={c} cy={c} r="48" opacity=".5"/>
    {wide && <><circle cx={c} cy={c} r="130" opacity=".3" strokeDasharray="1 5"/><circle cx={c} cy={c} r="203" opacity=".4"/></>}
  </svg>;
}

type TileEvents = { shake?: string | null; hand: Hand; onTap(key: string): void; onHold?(key: string): void; pull?(key: string): Pull };

/** Places never move. What does not fit is shown in portions, and the last place turns them. */
function Tiles({ tiles, places, page = "", shake, hand, onTap, onHold, pull }: TileEvents & { tiles: readonly ActionTile[]; places: readonly Place[]; page?: string }) {
  const say = useLabels();
  const [turned, turn] = useState({ page, part: 0 });
  if (turned.page !== page) turn({ page, part: 0 });
  const room = places.length - 1, many = tiles.length > places.length, parts = Math.ceil(tiles.length / room);
  // A portion may disappear together with its last action.
  const part = many && turned.page === page ? Math.min(turned.part, parts - 1) : 0;
  const shown = many ? tiles.slice(part * room, (part + 1) * room) : tiles, rest = tiles.length - (part + 1) * room;
  return <>
    {shown.map((tile, i) => <ActionButton key={tile.key} tile={tile} shake={shake === tile.key} style={arcPlace(...places[i], 54, hand)}
      onTap={() => onTap(tile.key)} onHold={onHold && (() => onHold(tile.key))} pull={pull?.(tile.key)}/>)}
    {many && <Button className="ui-act" data-part="act" data-more="" aria-label={say.moreActions} style={arcPlace(...places[room], 54, hand)}
      onClick={() => turn({ page, part: (part + 1) % parts })}><span className="ui-act-disc">{rest > 0 ? "+" + rest : "↺"}</span></Button>}
  </>;
}

export function ActionArc({ page, tiles, main, dismiss, spent, shake, hand = "right", onTap, onHold, pull }: {
  page: string; tiles: readonly ActionTile[]; main?: ActionTile;
  /** What is left is given up. word: it stands in the circle itself, as on the button that ends the turn. */
  dismiss?: { label: string; word?: string; disabled?: boolean; onTap(): void };
  /** Absent outside a fight: nobody counts actions there, so neither the signs of the turn nor the prices are drawn. */
  spent?: Readonly<Record<TurnCost, boolean>>;
  shake?: string | null; hand?: Hand; onTap(key: string): void; onHold?(key: string): void; pull?(key: string): Pull;
}) {
  return <div className="play-arc" data-hand={hand} data-free={!spent || undefined}>
    <Rings wide/>
    {spent && SIGNS.map(([kind, degrees]) => <span key={kind} className="play-sign" style={arcPlace(203, degrees, 26, hand)}><EconomyMark kind={kind} spent={spent[kind]}/></span>)}
    {dismiss && <TableButton className="ui-act" data-part="act" data-cancel="" aria-label={dismiss.label} disabled={dismiss.disabled}
      style={arcPlace(98, 0, 50, hand)} onClick={dismiss.onTap}><span className="ui-act-disc">{dismiss.word ?? <SystemSymbol id="system:close" size={19}/>}</span></TableButton>}
    <Tiles tiles={tiles} places={dismiss ? PLACES.filter(([r, angle]) => r !== 98 || angle !== 0) : PLACES} page={page} shake={shake} hand={hand} onTap={onTap} onHold={onHold} pull={pull}/>
    {main && <ActionButton key={"main " + main.key} main size={78} tile={main} shake={shake === main.key} style={arcPlace(0, 0, 78, hand)}
      onTap={() => onTap(main.key)} onHold={onHold && (() => onHold(main.key))} pull={pull?.(main.key)}/>}
  </div>;
}

/** One decision: the big button is always "yes". Options stand on the arc around it. */
export function CornerActions({ main, cancel, options = [], onOption, onHold, hand = "right" }: {
  main: { art: string; label: string; onTap(): void; disabled?: boolean; reaction?: boolean; testId?: string };
  cancel?: { label: string; onTap(): void; testId?: string; /** "No" is an answer too: the table has to hear it. */ answer?: boolean };
  options?: readonly ActionTile[]; onOption?(key: string): void; onHold?(key: string): void; hand?: Hand;
}) {
  const No = cancel?.answer ? TableButton : Button;
  return <div className="play-arc" data-hand={hand}>
    <Rings/>
    <Tiles tiles={options} places={OPTIONS} hand={hand} onTap={key => onOption?.(key)} onHold={onHold}/>
    {cancel && <No className="ui-act" data-part="act" data-cancel="" data-testid={cancel.testId} aria-label={cancel.label}
      style={arcPlace(98, 0, 50, hand)} onClick={cancel.onTap}><span className="ui-act-disc"><SystemSymbol id="system:close" size={19}/></span></No>}
    <TableButton className="ui-act" data-part="act" data-main="" data-yes={main.reaction ? "reaction" : "action"} data-testid={main.testId} aria-label={main.label}
      style={arcPlace(0, 0, 78, hand)} disabled={main.disabled} onClick={main.onTap}>
      <span className="ui-act-disc"><Art art={main.art} size={58}/></span><span className="ui-act-cost"><SystemSymbol id="system:fixed"/></span>
    </TableButton>
  </div>;
}

/** What may still be added to a hit. It stops nothing: the turn goes on beside it until the player takes it or puts it away. */
export function OfferPlate({ options, onOption, onHold, onClose }: {
  options: readonly ActionTile[]; onOption(key: string): void; onHold?(key: string): void; onClose(): void;
}) {
  const say = useLabels(), single = options.length === 1, of = options[0]?.way?.of, same = of !== undefined && options.every(tile => tile.way?.of === of);
  // One answer at the price of any slot is named once: the tiles differ by the circle and by the dice.
  const named = (tile: ActionTile) => tile.way?.name ?? tile.name, one = !single && options.every(tile => named(tile) === named(options[0]!)) ? named(options[0]!) : undefined;
  const title = same ? of : one, when = <small className="play-offer-when">{say.afterHit}{title && <b>{title}</b>}</small>;
  return <section className="play-offer" data-part="offer" data-single={single || undefined} data-named={one && ""} aria-label={say.afterHit}>
    {!single && when}
    <div className="play-offer-tiles">{options.map(tile => <div key={tile.key}>
      <ActionButton tile={tile} size={single ? 54 : 42} onTap={() => onOption(tile.key)} onHold={onHold && (() => onHold(tile.key))}/>
      <div aria-hidden="true">{single && when}{!one && <span className="play-offer-name">{named(tile)}</span>}
        {tile.adds?.map((part, i) => <b key={i} className="play-offer-adds" style={{ color: damageColor(damageId(part.type) ?? "") }}>+{part.formula}</b>)}</div>
    </div>)}</div>
    <Button className="play-offer-close" data-part="offer-close" aria-label={say.close} onClick={onClose}><SystemSymbol id="system:close" size={18}/></Button>
  </section>;
}

export function ActionPages({ pages, current, onPick, hand = "right" }: { pages: readonly ActionPage[]; current: string; onPick(key: string): void; hand?: Hand }) {
  const say = useLabels();
  return <nav className="play-pages" data-hand={hand} aria-label={say.actionPages}>
    {pages.map(({ key, name, level, symbol, art, pool, empty, testId }) => <Button key={key} className="play-page" data-key={key} data-testid={testId}
      data-empty={empty || undefined} pressed={key === current} aria-label={name}
      aria-description={pool && pool.max > 0 ? say.usesLeft(pool.left, pool.max) : undefined} onClick={() => onPick(key)}>
      {level !== undefined ? <strong>{say.slot({ source: "spell", level }, true)}</strong>
        : symbol ? <SystemSymbol id={symbol} size={22}/> : art && <Art art={art} size={24}/>}
      {pool && <Pips pool={pool}/>}
    </Button>)}
  </nav>;
}

export function EndTurnButton({ ready, disabled, onTap, hand = "right", "data-testid": testId }: {
  ready: boolean; disabled?: boolean; onTap(): void; hand?: Hand; "data-testid"?: string;
}) {
  const say = useLabels();
  return <TableButton className="play-end" data-hand={hand} data-ready={ready || undefined} data-testid={testId} disabled={disabled} onClick={onTap}>{say.endTurn}</TableButton>;
}

/** onTap: the words lead somewhere. */
export function Toast({ text, onTap }: { text: string | null; onTap?(): void }) {
  return text ? <SystemMessage className="play-toast" data-part="toast" role="status">{onTap ? <Button onClick={onTap}>{text}</Button> : text}</SystemMessage> : null;
}
