import { useRef, type ComponentPropsWithRef, type PointerEvent } from "react";
import { Button, Segmented } from "../Button.js";
import { SearchField } from "../Fields.js";
import { Face, type Extra } from "./base.js";
import { Stepper, ToolButton, TwoStep } from "./controls.js";
import { quiet, walkRow } from "./EditorPanels.js";
import { useTableLabels } from "./labels.js";
import type { FaceView } from "./model.js";
import { Sign } from "./Sign.js";

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

export interface WaveView { id: string; /** Its own for good: the others may have gone. */ number: number; /** null: by a button. */ round: number | null; count: number }
/** A fight begins with the first round, so a wave cannot come before the second. */
const firstRound = 2, lastRound = 20, usualRound = 3;

export function WaveTabs({ now, waves, value, onChange, onAdd, onRound, onRemove, className, ...props }: {
  now: number; waves: readonly WaveView[]; value: string | null; onChange(id: string | null): void; onAdd(): void; onRound(id: string, round: number | null): void; onRemove(id: string): void;
} & Extra) {
  const say = useTableLabels().prep, open = waves.find(({ id }) => id === value);
  const tabs = [{ id: null, name: say.now, text: say.now, count: now }, ...waves.map(({ id, number, count }) => ({ id, name: say.wave(number), text: String(number), count }))];
  return <div {...props} className={classes("tb-waves", className)}>
    <div className="tb-waves-row">
      <div className="tb-waves-tabs" role="tablist" aria-label={say.when} onKeyDown={walkRow}>
        {tabs.map(({ id, name, text, count }) => {
          const on = id === (open?.id ?? null);
          return <Button key={id ?? ""} data-id={id ?? "now"} role="tab" aria-selected={on} tabIndex={on ? 0 : -1} aria-label={say.waveTab(name, count)} data-hint={name} onClick={() => { if (!on) onChange(id); }}>
            {id !== null && <Sign id="wave" size={16}/>}{text}<b>{count}</b>
          </Button>;
        })}
      </div>
      <ToolButton data-part="add" sign="plus" hint={say.addWave} onClick={onAdd}/>
    </div>
    {open && <div className="tb-waves-when">
      <Segmented className="tb-two" layout="separate" data-part="when" label={say.when} value={open.round === null ? "button" : "round"}
        options={[{ value: "button", label: say.byButton }, { value: "round", label: say.onRound }]} onChange={to => onRound(open.id, to === "round" ? usualRound : null)}/>
      {open.round !== null && <Stepper data-part="round" label={say.round} value={open.round} min={firstRound} max={lastRound} onChange={round => onRound(open.id, round)}/>}
      {/* Nobody is lost with an empty one. */}
      {open.count ? <TwoStep key={open.id} data-part="remove" sign="trash" signSize={18} hint={say.removeWave} ask={say.removeWaveSure} onConfirm={() => onRemove(open.id)}/>
        : <ToolButton data-part="remove" sign="trash" signSize={18} hint={say.removeWave} onClick={() => onRemove(open.id)}/>}
    </div>}
  </div>;
}

export interface PaletteMob extends FaceView { /** "3", "≈ 2" */ cr: string; own: boolean }
const farEnough = 5;

/** A press takes the brush. Pulling further than five points gives the creature to the map. */
function MobRow({ mob, on, onBrush, onGrab, onInfo }: { mob: PaletteMob; on: boolean; onBrush(id: string | null): void; onGrab?(id: string, e: PointerEvent): void; onInfo(id: string): void }) {
  const say = useTableLabels().prep, from = useRef<{ x: number; y: number }>(null), grabbed = useRef(false);
  const stop = () => { from.current = null; };
  function pull(event: PointerEvent) {
    const start = from.current;
    if (!start || !onGrab) return;
    const x = Math.abs(event.clientX - start.x), y = Math.abs(event.clientY - start.y);
    // A finger moving up or down scrolls the list, only a sideways pull takes the creature.
    if (Math.hypot(x, y) <= farEnough || event.pointerType === "touch" && x <= y) return;
    stop();
    grabbed.current = true;
    // A finger stays bound to the row. Released, it reports to whatever lies under it.
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    onGrab(mob.id, event);
  }
  return <li className="tb-mob" data-id={mob.id}>
    <Button className="tb-mob-take" data-part="take" pressed={on} aria-label={say.place(mob.name, mob.cr, mob.own)} data-hint={mob.name}
      onPointerDown={event => { grabbed.current = false; if (event.isPrimary && event.button === 0) from.current = { x: event.clientX, y: event.clientY }; }}
      onPointerMove={pull} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={event => { pull(event); stop(); }} onDragStart={event => event.preventDefault()}
      onClick={event => {
        // The end of a pull over the same row is not a press. A press of a key always is.
        const pulled = grabbed.current && event.detail > 0;
        grabbed.current = false;
        if (!pulled) onBrush(on ? null : mob.id);
      }}>
      <Face unit={mob} size={40}/><span>{mob.name}</span>{mob.own && <Sign id="user" size={14}/>}<b>{mob.cr}</b>
    </Button>
    <ToolButton data-part="info" sign="info" signSize={18} hint={say.look} label={say.lookAt(mob.name)} onClick={() => onInfo(mob.id)}/>
  </li>;
}

export function MobPalette({ query, onQuery, groups, brush, onBrush, onGrab, onInfo, placed, onPlaced, more, className, ...props }: {
  query: string; onQuery(text: string): void; groups: readonly { name: string; mobs: readonly PaletteMob[] }[]; brush: string | null; onBrush(id: string | null): void;
  /** The creature is being pulled to the map. */ onGrab?(id: string, e: PointerEvent): void;
  onInfo(id: string): void; placed: readonly (FaceView & { count: number })[]; onPlaced(id: string): void; more?: number;
} & Extra) {
  const say = useTableLabels().prep, found = groups.filter(({ mobs }) => mobs.length);
  return <div {...quiet} {...props} className={classes("tb-palette", className)}>
    {placed.length > 0 && <div className="tb-placed" role="group" aria-label={say.placed} data-part="placed">
      {placed.map(({ count, ...foe }) => <Button key={foe.id} data-id={foe.id} aria-label={say.placedOf(foe.name, count)} data-hint={foe.name} onClick={() => onPlaced(foe.id)}><Face unit={{ ...foe, tag: String(count) }} size={42}/></Button>)}
    </div>}
    <div className="tb-find"><Sign id="search" size={17}/><SearchField data-part="find" aria-label={say.find} placeholder={say.findHint} autoComplete="off" value={query} onValueChange={onQuery}/></div>
    {found.map(({ name, mobs }) => <section key={name} aria-label={name}><h3>{name}</h3>
      <ul>{mobs.map(mob => <MobRow key={mob.id} mob={mob} on={mob.id === brush} onBrush={onBrush} onGrab={onGrab} onInfo={onInfo}/>)}</ul>
    </section>)}
    {!found.length && <p className="tb-tip" role="status" data-part="empty">{say.nobody}</p>}
    {!!more && <p className="tb-tip" data-part="more">{say.moreMobs(more)}</p>}
  </div>;
}

/** A row of quick changes next to the chosen figure. The screen puts it in its place. */
export function FigureBar({ name, hidden, onHidden, onCopy, wave, tuning, onTune, onInfo, onRemove, className, ...props }: Omit<ComponentPropsWithRef<"div">, "children"> & {
  name: string; hidden: boolean; onHidden(hidden: boolean): void; onCopy?(): void; wave?: { name: string; onNext(): void };
  /** Its size, side, wounds and the rest, in a panel of their own. */ onTune?(): void; tuning?: boolean; onInfo(): void; onRemove(): void;
}) {
  const say = useTableLabels().prep;
  return <div role="toolbar" aria-label={name} {...quiet} {...props} className={classes("tb-figure", className)}>
    <b data-hint={name}>{name}</b>
    <span className="tb-figure-row" onKeyDown={walkRow}>
      <ToolButton data-part="hidden" sign={hidden ? "eye-off" : "eye"} hint={hidden ? say.showFigure : say.hideFigure} hotkey="H" onClick={() => onHidden(!hidden)}/>
      {onCopy && <ToolButton data-part="copy" sign="copy" signSize={18} hint={say.copyFigure} onClick={onCopy}/>}
      {wave && <ToolButton data-part="wave" className="tb-figure-wave" sign="wave" signSize={18} hint={say.waveOf(wave.name)} label={say.waveOf(wave.name)} onClick={wave.onNext}>{wave.name}</ToolButton>}
      {onTune && <ToolButton data-part="tune" sign="edit" signSize={18} hint={say.tuneFigure} pressed={!!tuning} onClick={onTune}/>}
      <ToolButton data-part="info" sign="info" hint={say.look} onClick={onInfo}/>
      <ToolButton data-part="remove" sign="trash" signSize={18} hint={say.removeFigure} hotkey="Del" onClick={onRemove}/>
    </span>
  </div>;
}