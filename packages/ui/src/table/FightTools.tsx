import { useEffect, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "../Button.js";
import { SystemMessage } from "../Notice.js";
import { Face, type Extra } from "./base.js";
import { Popover, ToolButton } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { FaceView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

const classes = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");

export interface RailTool {
  id: string;
  sign: SignId;
  name: string;
  hotkey?: string;
  /** A complete phrase: why the tool is not available. */
  blocked?: string;
  /** A short number under the sign. */
  badge?: string;
  /** Opened by a long press, the right button or an arrow key. */
  settings?: ReactNode;
}

function Tool({ tool, on, stop, side, open, onOpen, onPick, onStop }: {
  tool: RailTool; on: boolean; stop: boolean; side: "right" | "left"; open: boolean; onOpen(open: boolean): void; onPick(): void; onStop(): void;
}) {
  const say = useTableLabels().turn;
  const { id, sign, name, hotkey, blocked, badge, settings } = tool;
  const button = useRef<HTMLButtonElement>(null);
  const more = settings != null && !blocked;
  function show() {
    // The panel gives the focus back to the element that had it.
    button.current?.focus({ preventScroll: true });
    onOpen(!open);
  }
  return <span className="tb-rail-item">
    <ToolButton ref={button} className="tb-tool-sign tb-rail-tool" data-id={id} sign={sign} signSize={21} hint={name} hotkey={hotkey} blocked={blocked}
      label={[badge ? name + ", " + badge : name, blocked].filter(Boolean).join(". ")} pressed={on} tabIndex={stop ? 0 : -1}
      aria-haspopup={more ? "dialog" : undefined} expanded={more ? open : undefined} onFocus={onStop} onLongPress={more ? show : undefined}
      onKeyDown={event => {
        if (!more || event.key !== (side === "right" ? "ArrowRight" : "ArrowLeft") || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        event.stopPropagation();
        if (!open) show();
      }}
      onClick={() => { onOpen(false); onPick(); }}>
      {badge && <b>{badge}</b>}{more && <i aria-hidden="true"/>}
    </ToolButton>
    {more && <Popover data-part="settings" open={open} side="right" label={say.settings(name)} onClose={() => onOpen(false)}>{settings}</Popover>}
  </span>;
}

/** Tools of a screen with one stop of Tab. Side is where the settings open. */
export function ToolRail({ label, tools, value, onChange, side = "right", className, onKeyDown, ...props }:
  Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> & { label: string; tools: readonly (RailTool | "gap")[]; value: string | null; onChange(id: string): void; side?: "right" | "left" }) {
  const [at, setAt] = useState<string>(), [open, setOpen] = useState<string>();
  const ids = tools.flatMap(tool => tool === "gap" ? [] : tool.id);
  const stop = [at, value].find(id => id != null && ids.includes(id)) ?? ids[0];
  function key(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    // Fields of the open settings have arrow keys of their own.
    const cells = [...event.currentTarget.querySelectorAll<HTMLElement>(".tb-rail-tool")], from = cells.indexOf(event.target as HTMLElement);
    if (from < 0 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const last = cells.length - 1;
    const moves: Readonly<Record<string, number>> = { ArrowUp: from ? from - 1 : last, ArrowDown: from < last ? from + 1 : 0, Home: 0, End: last };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    cells[moves[event.key]].focus();
  }
  return <div {...props} className={classes("tb-rail", className)} data-side={side} role="toolbar" aria-orientation="vertical" aria-label={label} onKeyDown={key}>
    {tools.map((tool, i) => tool === "gap" ? <span key={"gap " + i} className="tb-rail-gap" role="separator"/>
      : <Tool key={tool.id} tool={tool} side={side} on={tool.id === value} stop={tool.id === stop} open={tool.id === open}
        onOpen={show => setOpen(now => show ? tool.id : now === tool.id ? undefined : now)} onPick={() => onChange(tool.id)} onStop={() => setAt(tool.id)}/>)}
  </div>;
}

const facesShown = 4;
/** Longer than any double click. */
const callPause = 600;
type WaveCall = { id: string; name: string; round?: number; faces: readonly FaceView[] };
/** One wave is called by one press. Several stand behind one button, so that they take no more of the map than one. */
export function WaveCalls({ waves, onCall, className, ...props }: { waves: readonly WaveCall[]; onCall(id: string): void } & Extra) {
  const { turn: say, prep } = useTableLabels();
  const [open, setOpen] = useState(false);
  // The call that has just been made, and the waves as they were. Until the pause is over everything stays where it was:
  // the second press of a double click meets the same button, not the next wave and not the map.
  const [made, setMade] = useState<{ id: string; waves: readonly WaveCall[] }>(), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function call(id: string) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setMade(undefined); setOpen(false); }, callPause);
    if (made) return;
    setMade({ id, waves });
    onCall(id);
  }
  const shown = made?.waves ?? waves;
  // The others have come by themselves: the list must not open again with the next one.
  if (open && shown.length < 2) setOpen(false);
  if (!shown.length) return null;
  const buttons = shown.map(({ id, name, round, faces }) => <ToolButton key={id} className="tb-wave" data-id={id} data-called={id === made?.id || undefined} sign="wave" signSize={19} label={say.wave(name, round)}
      hint={name + ". " + (round === undefined ? say.callWave : say.waveSelf(round))} onClick={() => call(id)}>
      {!!faces.length && <span className="tb-wave-faces">{faces.slice(0, facesShown).map(face => <Face key={face.id} unit={face} size={28}/>)}
        {faces.length > facesShown && <b>{say.rest(faces.length - facesShown)}</b>}</span>}
      <span className="tb-wave-name">{name}</span>
      {round !== undefined && <b className="tb-wave-round">{say.round(round)}</b>}
    </ToolButton>);
  const count = prep.waveCount(shown.length);
  return <div {...props} className={classes("tb-waves", className)} role="group" aria-label={say.waves} data-made={made ? "" : undefined}>
    {shown.length === 1 ? buttons : <>
      <ToolButton className="tb-wave" data-part="waves" sign="wave" signSize={19} hint={say.waves} label={say.waves + ". " + count} aria-haspopup="dialog" expanded={open}
        onClick={event => { if (event.detail < 2) setOpen(!open); }}><span className="tb-wave-name">{count}</span></ToolButton>
      <Popover open={open} className="tb-wave-list" data-part="wave-list" label={say.waves} onClose={() => setOpen(false)}>{buttons}</Popover>
    </>}
  </div>;
}

/** Only opens the window with the outcomes: the window is the confirmation, so the flag does not ask twice. */
export function EndFight({ onEnd, blocked, className, ...props }: { onEnd(): void; blocked?: string } & Extra) {
  const say = useTableLabels().turn;
  return <ToolButton {...props} className={classes("tb-end", className)} sign="flag" hint={say.end} blocked={blocked} onClick={() => onEnd()}/>;
}

/** Nobody is left on one of the sides. The message is read out, the focus stays where it was. */
export function FightOver({ fallen = "foes", onEnd, onStay, className, ...props }: {
  fallen?: "foes" | "party"; onEnd?(): void; onStay(): void;
} & Extra) {
  const say = useTableLabels().turn;
  return <div {...props} className={classes("tb-over", className)} data-fallen={fallen}>
    <SystemMessage as="strong" role="status">{fallen === "party" ? say.partyOver : say.over}</SystemMessage>
    <div>
      {onEnd && <Button variant="primary" data-part="end" onClick={onEnd}><Sign id="flag" size={20}/>{say.end}</Button>}
      <Button variant="secondary" data-part="stay" onClick={onStay}>{say.stay}</Button>
    </div>
  </div>;
}
