import { slotKey, slotSource } from "@garizs/dnd-core/slots";
import { fileForArt } from "./drawings.js";
import { Art } from "./Art.js";
import { Button } from "./Button.js";
import { russian, useLabels, type UiLabels } from "./labels.js";
import type { BalanceProps, ResourceView, SlotView } from "./model.js";
import { SystemSymbol } from "./SystemSymbol.js";
import { Sign } from "./table/Sign.js";

/** The drop measures a unit. A reference card can still use the original illustration. */
export function ResourceMarker({ art, mark, filled = true, emblem = false }: {
  art: string; mark?: ResourceView["mark"]; filled?: boolean; emblem?: boolean;
}) {
  const drop = mark === "drop" && !emblem;
  if (mark === "crown") return <Sign id="crown" size={17}/>;
  if (!drop && (!art || !fileForArt(art))) return null;
  if (emblem) return <Art art={art} size={17}/>;
  return <span className={"res-marker" + (filled ? "" : " res-spent")} aria-hidden="true">
    {drop ? <svg width="15" height="19" viewBox="0 0 16 20" focusable="false">
      <path fill={filled ? "currentColor" : "none"} fillRule="evenodd" stroke="currentColor" strokeWidth="1.2"
        d="M8 1C6 5 1 9 1 13a7 6.25 0 0 0 14 0C15 9 10 5 8 1Z"/>
      {filled && <path fill="var(--mobile-canvas)" d="M8 9C7 11 5.3 12 5.3 14a2.7 2.7 0 0 0 5.4 0C10.7 12 9 11 8 9Z"/>}
    </svg> : <Art art={art} size={18}/>}
  </span>;
}

const amountOf = (pool: ResourceView, n: number, say: UiLabels) => pool.unlimited ? say.unlimited : n;
/** The same words are used as an accessible name and inside a sentence about the payment. */
export function resourceText(pool: ResourceView, n = 1, say: UiLabels = russian): string {
  return [amountOf(pool,n,say), pool.name, pool.ambiguous ? pool.owner : undefined].filter(x => x !== undefined).join(" · ");
}

export function ResourcePrice({ n = 1, ...pool }: ResourceView & { n?: number }) {
  const say = useLabels();
  const { id, art, mark, owner, missing } = pool;
  const description = resourceText(pool,n,say);
  const unavailable = !mark && !fileForArt(art);
  return <span className="res-price" data-resource={id} data-owner={owner} data-mark={mark}
    role={unavailable ? undefined : "img"} aria-label={unavailable ? undefined : description}>
    {unavailable ? missing || description : <>{amountOf(pool,n,say)}<ResourceMarker art={art} mark={mark}/></>}
  </span>;
}

export function ResourceGauge({ left, max }: { left: number; max: number }) {
  const filled = max > 0 && Number.isFinite(left) ? Math.min(100, Math.max(0, left / max * 100)) : 0;
  return <span className="res-continuous" aria-hidden="true"><i style={{width: filled + "%"}}/></span>;
}

export function ResourceBands({ left, max, full = false }: { left: number; max: number; full?: boolean }) {
  if (!Number.isInteger(max) || max < 1 || max > 100) return null;
  return <span className={"res-bands" + (full ? " res-all" : "")} aria-hidden="true">
    {Array.from({length:Math.ceil(max / 5)}, (_, group) =>
      <span className="res-band" key={group}>{Array.from({length:Math.min(5, max - group * 5)}, (_, i) =>
        <i key={i} className={group * 5 + i < left ? "res-available" : undefined}/>)}</span>)}
  </span>;
}

/** Compact balances share the sign already shown by the price or row.
 * They still identify the exact pool, including during a level preview. */
export function Balance({ left, max, unlimited, delta, die, compact, ...pool }: BalanceProps) {
  const say = useLabels();
  const { id, art, mark, owner, scale } = pool as Partial<ResourceView>;
  const marked = !compact && id !== undefined;
  const cap = max === undefined || !Number.isFinite(max) ? undefined : Math.max(0, max);
  const format = (n: number) => {
    if (!Number.isFinite(n)) return "—";
    const value = Math.min(cap ?? Infinity, Math.max(0, n));
    return cap === undefined ? String(value) : value + "/" + cap;
  };
  return <span className="res-balance" data-resource={id} data-owner={owner} data-mark={mark}
    data-compact={compact || undefined} data-empty={!unlimited && left <= 0 || undefined}>
    {marked && <ResourceMarker art={art ?? ""} mark={mark}/>}
    {marked && scale === "gauge" && !unlimited && cap !== undefined && <ResourceGauge left={left} max={cap}/>}
    {marked && scale === "bands" && !unlimited && cap !== undefined && <ResourceBands left={left} max={cap}/>}
    {die && <span className="res-die">{typeof die === "number" ? say.die(die) : die}</span>}
    {unlimited ? say.unlimited : <>{format(left)}{delta !== undefined && <> → {format(left + delta)}</>}</>}
  </span>;
}

export type ResourceScaleProps = ResourceView & {
  left: number; max: number; die?: string; full?: boolean;
  /** The pool appears only after its owner is created, so an empty scale would lie. */
  uncast?: boolean;
};
export function ResourceScale({ id, art, mark, scale, unlimited, left, max, die, full = false, uncast = false }: ResourceScaleProps) {
  const say = useLabels();
  const units = !scale && max > 0 && max <= 6;
  return <span className="res-scale" data-resource={id} data-mark={mark} data-scale={scale}>
    {uncast || unlimited ? <span className="res-count"><ResourceMarker art={art} mark={mark}/>
      {uncast ? say.notCreated : <Balance left={left} unlimited/>}</span> : <>
    {die && <b className="res-die">{die}</b>}
    {units ? <span className="res-marks" aria-hidden="true">{Array.from({ length: max }, (_, i) =>
      <ResourceMarker key={i} art={art} mark={mark} filled={i < left}/>)}</span> :
      <span className="res-marks"><ResourceMarker art={art} mark={mark}/></span>}
    {scale === "gauge" && <ResourceGauge left={left} max={max}/>}
    {scale !== "gauge" && !units && <ResourceBands left={left} max={max} full={full}/>}
    <b className="res-count"><Balance left={left} max={max}/></b>
    </>}
  </span>;
}

type SlotProps = {
  slot: SlotView;
  mode: "cost" | "choice" | "stock" | "preview";
  compact?: boolean;
  minimum?: boolean;
};

/** A single cell inside a labelled level control, for per-slot recovery. */
export function SlotSquare({ empty, pact = false }: { empty: boolean; pact?: boolean }) {
  return <i aria-hidden="true" className="slot-square" data-empty={empty || undefined} data-pact={pact || undefined}/>;
}

/** Pick a point in the original bank. Selection never restores it by itself. */
export function RecoveryCell({ slot, index, full, selected, reason, onSelect }: {
  slot: SlotView; index: number; full: boolean; selected: boolean; reason?: string; onSelect: () => void;
}) {
  const say = useLabels();
  const checked = !full && selected;
  return <Button type="button" className="slot-recovery" data-mechanic="slot-recovery"
    aria-label={say.slotCell(say.slot(slot,true),index + 1)}
    title={full ? say.slotFull : reason}
    data-full={full} pressed={checked} disabled={full || !!reason} onClick={onSelect}>
    <SlotSquare pact={slotSource(slot)==="pact"} empty={!full && !checked}/>
    {checked && <SystemSymbol id="system:check" size={17} stroke={2.5}/>}
  </Button>;
}

/** One payment selector for spells, class abilities, expenditure and exchange.
 * A depleted choice stays legible. A resource and its label always come from
 * the same object, including for created slots and individual spell gifts. */
export function SlotChoice({ slot, selected, onSelect, compact, preview, disabled, announce }: {
  slot: SlotView; selected: boolean; onSelect: () => void; compact?: boolean; preview?: boolean;
  disabled?: boolean; announce?: "capacity" | "count";
}) {
  const say = useLabels();
  const amount = slot.left !== undefined && Number.isFinite(slot.left);
  const label = announce === "capacity" ? say.slot(slot) + (amount && slot.max ? " " + slot.left + "/" + slot.max : "")
    : announce === "count" && amount ? say.slot(slot) + " · " + slot.left : undefined;
  return <Button type="button" className="slot-choice" data-mechanic="slot-choice"
    aria-label={label} pressed={selected} disabled={disabled || (slot.left ?? 1) <= 0} onClick={onSelect}>
    <SlotPrice slot={slot} mode={preview ? "preview" : "choice"} compact={compact}/>
  </Button>;
}

const slotArt = (slot: SlotView) => {
  const source = slotSource(slot);
  return source === "pact" ? "resource:pact-magic" : source === "mastery" ? "feature:spell-mastery"
    : source === "signature" ? "resource:" + slotKey(slot) : "resource:spell-slot";
};

/** A selected payment and its source travel together. Never infer one pool from a shared level. */
export function SlotPrice({ slot, mode, compact = false, minimum = false }: SlotProps) {
  const say = useLabels();
  const { level, left, max } = slot;
  const source = slotSource(slot);
  const pact = source === "pact";
  const personal = source === "mastery" || source === "signature";
  // An unusually large bank (e.g. spell slots made from sorcery points) stays countable without dozens of icons.
  const bank = mode === "stock" && !personal && max !== undefined && max <= 20 && left !== undefined;
  const price = say.slot(slot, bank || compact) + (minimum ? "+" : "");
  const quantity = left !== undefined && Number.isFinite(left) && mode !== "cost" && (!bank || pact);
  const label = bank && !pact ? say.slotBank(price, source === "ordinary", Math.max(0, left), max) : undefined;
  return <span className="slot-price" data-level={level} data-source={source} data-resource={slotKey(slot)} data-mode={mode}
    data-compact={compact || undefined} role={label ? "img" : undefined} aria-label={label}>
    {(!bank || pact) && <Art art={slotArt(slot)} size={bank ? 21 : 18}/>}
    <span>{price}</span>
    {bank && <span className="slot-squares" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => <SlotSquare key={i} empty={i >= left} pact={pact}/>)}
    </span>}
    {quantity && <>{" "}{!bank && <span aria-hidden="true">·</span>}<Balance left={left} max={max} delta={mode === "preview" && left > 0 ? -1 : undefined}/></>}
  </span>;
}
