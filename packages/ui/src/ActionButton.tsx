import { useEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Art } from "./Art.js";
import { Button } from "./Button.js";
import { ResourceMarker, SlotSquare } from "./Cost.js";
import { EconomyMark } from "./Economy.js";
import { economyShape, Shape } from "./Shape.js";
import { useLabels } from "./labels.js";
import type { TurnCost } from "./model.js";
import { TableButton, useOffline } from "./Offline.js";
import type { ActionTile, Pool } from "./play.js";
import { SystemSymbol, type SystemSymbolId } from "./SystemSymbol.js";

/** Pulling an action onto the map, in coordinates of the window. start answers whether the pull begins.
 * The button may leave the page after that: the last pull it was given hears the rest of the gesture. */
export type Pull = { start(): boolean; move(x: number, y: number): void; end(x: number, y: number): void; cancel(): void };

const slop = 10;

/** One press is one event: a tap, a hold or a pull. The hold itself belongs to Button. */
function usePull(pull?: Pull) {
  const latest = useRef(pull);
  latest.current = pull;
  const press = useRef<{ pulling: boolean; stop: () => void } | null>(null);
  const quiet = useRef(false);
  useEffect(() => () => { if (!press.current?.pulling) press.current?.stop(); }, []);

  function onPointerDown(e: ReactPointerEvent<HTMLElement>) {
    if (press.current) return;
    // A second finger may rest on another button while the first one is busy.
    quiet.current = e.isTrusted && !e.isPrimary;
    if (!e.isPrimary || e.button !== 0) return;
    const node = e.currentTarget, id = e.pointerId, x = e.clientX, y = e.clientY, real = e.isTrusted;
    const now = {
      pulling: false,
      stop() {
        press.current = null;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        window.removeEventListener("blur", drop);
      },
    };
    function move(e: PointerEvent) {
      if (e.pointerId !== id) return;
      if (!now.pulling) {
        if (Math.hypot(e.clientX - x, e.clientY - y) <= slop) return;
        quiet.current = true;
        if (!latest.current?.start()) return now.stop();
        now.pulling = true;
        if (real && node.isConnected) node.setPointerCapture(id);
      }
      latest.current?.move(e.clientX, e.clientY);
    }
    function up(e: PointerEvent) {
      if (e.pointerId !== id) return;
      now.stop();
      if (now.pulling) latest.current?.end(e.clientX, e.clientY);
    }
    function drop() {
      now.stop();
      if (now.pulling) latest.current?.cancel();
    }
    function cancel(e: PointerEvent) { if (e.pointerId === id) drop(); }
    press.current = now;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", drop);
  }
  return {
    onPointerDown,
    /** A held button does not become a pulled one. */
    held() { if (!press.current?.pulling) press.current?.stop(); },
    /** The click that ends a pull is not a tap. The keyboard has no detail. */
    silent: (e: MouseEvent) => quiet.current && e.detail !== 0,
  };
}

/** Up to five units are figures, more are a number. */
export function Pips({ pool: { left, max, look }, label }: { pool: Pool; label?: string }) {
  const say = useLabels();
  if (max <= 0) return null;
  const rest = Math.min(max, Math.max(0, left));
  return <span className="ui-pips" data-look={look} role={label ? "img" : undefined}
    aria-label={label ? label + ", " + say.usesLeft(rest, max) : undefined} aria-hidden={label ? undefined : true}>
    {max > 5 ? <b>{rest}/{max}</b> : Array.from({ length: max }, (_, i) => look === "slot" ? <SlotSquare key={i} empty={i >= rest}/>
      : look === "drop" ? <ResourceMarker key={i} art="" mark="drop" filled={i < rest}/>
      : <i key={i} data-empty={i >= rest || undefined}/>)}
  </span>;
}

const ART = { 78: 62, 60: 46, 58: 44, 54: 42, 42: 30 } as const;

/** An unavailable action still answers: the screen shows the reason after a tap and the card after a hold.
 * Without connection every action is unavailable for one and the same reason. */
export function ActionButton({ tile, size = 54, main, shake, style, onTap, onHold, pull }: {
  tile: ActionTile; size?: 78 | 60 | 58 | 54 | 42; main?: boolean; shake?: boolean; style?: CSSProperties;
  onTap(): void; onHold?(): void; pull?: Pull;
}) {
  const say = useLabels(), lost = useOffline();
  const gesture = usePull(pull && lost ? { ...pull, start() { lost(); return false; } } : pull);
  const { cost, pool, recharge, mark, reason } = tile;
  const charge = recharge && (recharge.from >= 6 ? "6" : recharge.from + "–6");
  // The finger needs more room than the smallest circle has.
  const box = Math.max(44, size);
  return <TableButton className="ui-act" data-part="act" data-key={tile.key} data-testid={tile.testId} data-cost={cost} data-main={main || undefined}
    data-off={!!reason || undefined} data-shake={shake || undefined} style={{ ...style, "--size": size + "px", width: box, height: box } as CSSProperties}
    pressed={tile.pressed} aria-disabled={reason ? true : undefined} aria-label={reason ? say.blockedBy(tile.name, reason) : tile.name}
    aria-description={[cost === "bonus" ? say.bonusAction : say.economy[cost], mark, charge, pool && pool.max > 0 && say.usesLeft(pool.left, pool.max)].filter(Boolean).join(", ")}
    onPointerDown={gesture.onPointerDown} onContextMenu={onHold ? undefined : e => e.preventDefault()}
    onLongPress={onHold && (() => { gesture.held(); onHold(); })}
    onClick={e => { if (!gesture.silent(e)) onTap(); }}>
    <span className="ui-act-disc"><Art art={tile.art} size={ART[size]}/></span>
    {mark && <span className="ui-act-mark">{mark}</span>}
    {(charge || pool && pool.max > 0) && <span className="ui-act-top">
      {charge && <b data-spent={!recharge!.ready || undefined}>{charge}</b>}{pool && <Pips pool={pool}/>}
    </span>}
    <span className="ui-act-cost"><Shape id={economyShape[cost]}/></span>
  </TableButton>;
}

export function EconomyBar({ spent, layout = "row" }: { spent: Readonly<Record<TurnCost, boolean>>; layout?: "row" | "column" }) {
  return <span className="ui-eco" data-layout={layout}>
    {(["action", "bonus", "reaction"] as const).map(kind => <EconomyMark key={kind} kind={kind} spent={spent[kind]}/>)}
  </span>;
}

/** The phone look takes the free place at the bottom between the pages and the arc. */
export function MovementMeter({ left, max, look = "phone", note, way, stand }: {
  left: number; max: number; look?: "phone" | "panel"; /** Why every foot costs more: "Crawling". */ note?: string;
  way?: { symbol: SystemSymbolId; name: string; onTap(): void }; stand?: { feet: number; /** Why one cannot stand up now. The button still answers. */ reason?: string; onTap(): void };
}) {
  const say = useLabels(), feet = Math.max(0, left);
  return <div className="ui-move" data-look={look}>
    {way && <Button className="ui-move-key" aria-label={way.name} onClick={way.onTap}><SystemSymbol id={way.symbol} size={22}/></Button>}
    <span className="ui-move-feet" role="img" aria-label={say.feetLeft(feet)}>
      <span className="ui-move-line"><i style={{ width: (max > 0 ? Math.min(100, feet / max * 100) : 0) + "%" }}/></span><b>{feet}</b>
    </span>
    {note && <small className="ui-move-note">{note}</small>}
    {stand && <TableButton className="ui-move-key" data-part="stand" data-off={!!stand.reason || undefined} aria-disabled={stand.reason ? true : undefined}
      aria-label={say.figure.prone + ", " + (stand.reason ?? "−" + stand.feet)} onClick={stand.onTap}>
      <SystemSymbol id="system:chevron-up" size={20}/>{!stand.reason && <b>−{stand.feet}</b>}
    </TableButton>}
  </div>;
}
