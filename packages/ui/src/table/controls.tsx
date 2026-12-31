import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type SyntheticEvent } from "react";
import { Art } from "../Art.js";
import { Button, IconButton, type ButtonProps } from "../Button.js";
import { NumericField } from "../Fields.js";
import type { TurnCost } from "../model.js";
import { Sheet } from "../Sheet.js";
import type { Extra } from "./base.js";
import { useTableLabels } from "./labels.js";
import type { MarkView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const within = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export type ToolButtonProps = ButtonProps & {
  hint: string; hotkey?: string; sign?: SignId; signSize?: number;
  /** Name for a screen reader when the hint is not a name. */
  label?: string;
  /** Unavailable, but reachable by keyboard: the hint tells why. */
  blocked?: string | null;
};

/** A button with a hint. Without children it is a sign named by its label or hint. */
export function ToolButton({ hint, hotkey, sign, signSize = 20, label, blocked, reason, className, children, onClick, onLongPress, ...props }: ToolButtonProps) {
  // The library turns a button with a reason off. This one has to be read by keyboard.
  const why = blocked || reason, bare = children == null;
  const control: ButtonProps = {
    ...props, onLongPress: why ? undefined : onLongPress,
    className: classes("tb-tool", bare && "tb-tool-sign", className),
    "aria-disabled": why ? true : props["aria-disabled"],
    onClick: event => { if (why) event.preventDefault(); else onClick?.(event); },
  };
  const marks = { "data-hint": why ? hint + ". " + why : hotkey ? hint + " · " + hotkey : hint, "data-hold": onLongPress && !why ? "" : undefined };
  const picture = sign && <Sign id={sign} size={signSize}/>;
  if (bare) return <IconButton {...control} {...marks} aria-label={label ?? props["aria-label"] ?? hint}>{picture}</IconButton>;
  return <Button {...control} {...marks} aria-label={label ?? props["aria-label"]}>{picture}{children}</Button>;
}

/** The first press asks with a word on the button itself, the second does. A double click is one press. */
export function TwoStep({ ask, onConfirm, hint, answers, onBlur, onKeyDown, ...props }: Omit<ToolButtonProps, "onClick"> & { ask: string; /** The caption asks by itself, see data-sure. */ answers?: boolean; onConfirm(): void }) {
  const word = useTableLabels().base.sure;
  // The word is shorter than most captions: the button keeps its width under the pointer.
  const [armed, setArmed] = useState<number>();
  const since = useRef(0);
  const sure = armed !== undefined && !props.blocked && !props.reason && !props.disabled;
  useEffect(() => {
    if (armed === undefined) return;
    if (!sure) return setArmed(undefined);
    const timer = window.setTimeout(() => setArmed(undefined), 4000);
    return () => clearTimeout(timer);
  }, [armed, sure]);
  const marks = { "data-sure": sure ? "" : undefined, "data-esc": sure ? "" : undefined };
  return <ToolButton {...props} {...marks} {...(sure && { style: { ...props.style, minWidth: armed } })} hint={sure ? ask : hint} hotkey={sure ? undefined : props.hotkey}
    label={sure && !answers ? ask : props.label} sign={sure && !answers ? undefined : props.sign}
    onBlur={event => { setArmed(undefined); onBlur?.(event); }}
    onKeyDown={event => {
      // A key kept down repeats the press by itself, that is not an answer.
      if (event.repeat && event.key === "Enter") event.preventDefault();
      if (sure && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setArmed(undefined);
      }
      onKeyDown?.(event);
    }}
    onClick={event => {
      if (!sure) {
        since.current = performance.now();
        setArmed(event.currentTarget.offsetWidth);
      } else if (performance.now() - since.current >= 250) {
        setArmed(undefined);
        onConfirm();
      }
    }}>{sure && !answers ? <span className="tb-sure">{word}</span> : props.children}</ToolButton>;
}

/** Steps once per press and keeps stepping while it is held. onStep answers whether anything changed. */
function StepButton({ label, sign, end, disabled, onStep }: { label: string; sign: SignId; end: boolean; disabled?: boolean; onStep(): boolean }) {
  const latest = useRef(onStep);
  latest.current = onStep;
  const timer = useRef(0), repeated = useRef(false);
  const stop = useRef(() => {
    window.clearTimeout(timer.current);
    window.removeEventListener("blur", stop);
  }).current;
  useEffect(() => stop, [stop]);
  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    stop();
    repeated.current = false;
    const tick = () => {
      if (!latest.current()) return stop();
      repeated.current = true;
      timer.current = window.setTimeout(tick, 80);
    };
    timer.current = window.setTimeout(tick, 400);
    window.addEventListener("blur", stop);
  }
  // At the end of the range the button keeps focus, so the arrow keys go on working.
  return <IconButton className="tb-step-button" label={label} disabled={disabled} aria-disabled={end || undefined} data-hold=""
    onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={event => event.preventDefault()}
    onClick={event => {
      stop();
      if (!repeated.current || !event.detail) latest.current();
      repeated.current = false;
    }}><Sign id={sign} size={14} stroke={2.4}/></IconButton>;
}

const stepKeys: Readonly<Record<string, number>> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
function numberIn(text: string) {
  const plain = text.trim().replace(/[−–]/, "-").replace(",", ".");
  return /^[+-]?\d+(?:\.\d+)?$/.test(plain) ? Number(plain) : undefined;
}

/** A number is changed by a press, a key or typing, never by the wheel that scrolls the panel. */
export function Stepper({ label, value, onChange, min, max, by = 1, show, disabled, own, className, ...props }: {
  label: string; value: number; onChange(next: number): void; min: number; max: number; by?: number; show?: ReactNode; disabled?: boolean; own?: boolean;
} & Extra) {
  const say = useTableLabels().base;
  const [draft, setDraft] = useState<string>();
  const editing = draft !== undefined && !disabled;
  const field = useRef<HTMLInputElement>(null), number = useRef<HTMLButtonElement>(null), back = useRef(false);
  useLayoutEffect(() => {
    if (editing) field.current?.select();
    else if (back.current) number.current?.focus({ preventScroll: true });
    back.current = false;
  }, [editing]);

  function change(next: number) {
    const to = within(next, min, max);
    if (disabled || to === value) return false;
    onChange(to);
    return true;
  }
  function finish(save: boolean, focus: boolean) {
    // Removing the field can take its focus away and come here once more.
    if (!editing) return;
    const typed = numberIn(draft);
    back.current = focus;
    setDraft(undefined);
    if (save && typed !== undefined) change(Number.isInteger(by) ? Math.round(typed) : typed);
  }
  function key(event: KeyboardEvent) {
    const steps = Object.hasOwn(stepKeys, event.key) ? stepKeys[event.key] * by : 0;
    const done = editing && (event.key === "Enter" || event.key === "Escape");
    if (disabled || event.altKey || event.ctrlKey || event.metaKey || !steps && !done) return;
    event.preventDefault();
    event.stopPropagation();
    if (done) finish(event.key === "Enter", true);
    else if (editing) setDraft(String(within((numberIn(draft) ?? value) + steps, min, max)));
    else change(value + steps);
  }

  const shown = typeof show === "string" || typeof show === "number" ? String(show) : String(value);
  return <span {...props} className={classes("tb-step", className)} data-own={own || undefined} role="group" aria-label={label} onKeyDown={key}>
    <StepButton label={say.less(label)} sign="minus" end={value <= min} disabled={disabled} onStep={() => change(value - by)}/>
    {editing ? <NumericField ref={field} className="tb-step-field" aria-label={label} data-esc="" autoComplete="off" value={draft} autoFocus
        {...(min < 0 || !Number.isInteger(by) ? { inputMode: "text" as const } : {})} style={{ width: Math.max(3, draft.length + 1) + "ch" }}
        onValueChange={setDraft} onBlur={() => finish(true, false)}/>
      : <Button ref={number} data-part="number" className="tb-step-number" disabled={disabled} aria-label={say.enter(label, shown) + (own ? ", " + say.own : "")}
        onClick={() => setDraft(String(value))}><span aria-live="polite">{show ?? value}</span></Button>}
    <StepButton label={say.more(label)} sign="plus" end={value >= max} disabled={disabled} onStep={() => change(value + by)}/>
  </span>;
}

/** Whole steps along a line: danger, transparency, the width of a brush. */
export function Slider({ label, value, min, max, by = 1, show, onChange, disabled, className, ...props }: {
  label: string; value: number; min: number; max: number; by?: number; show: string; onChange(value: number): void; disabled?: boolean;
} & Extra) {
  return <span {...props} className={classes("tb-slider", className)}>
    <input type="range" aria-label={label} aria-valuetext={show} min={min} max={max} step={by} value={value} disabled={disabled}
      onChange={event => onChange(Number(event.currentTarget.value))}/>
    <b aria-hidden="true">{show}</b>
  </span>;
}

export function Pick({ on, hint, onClick, children, tone, disabled, className, ...props }: {
  on: boolean | "mixed"; hint: string; onClick(): void; children: ReactNode; tone?: TurnCost; disabled?: boolean;
} & Extra) {
  return <Button {...props} className={classes("tb-pick", className)} data-tone={tone} data-hint={hint} aria-label={hint} pressed={on} disabled={disabled} onClick={onClick}>{children}</Button>;
}

export function Switch({ on, onChange, children, disabled, className, ...props }: { on: boolean; onChange(on: boolean): void; children: ReactNode; disabled?: boolean } & Extra) {
  return <Button {...props} className={classes("tb-switch", className)} role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}>
    <i aria-hidden="true"/><span>{children}</span>
  </Button>;
}

/** Open panels from the bottom to the top: Escape closes one at a time. */
const panels: HTMLElement[] = [];

function Panel({ onClose, label, children, side = "below", className, ...props }: { onClose(): void; label: string; children: ReactNode; side?: "below" | "above" | "right" } & Extra) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Before the panel or a field inside it takes the focus.
  const [opener] = useState(() => typeof document !== "undefined" && document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null);

  useLayoutEffect(() => {
    const node = ref.current!, host = node.offsetParent ?? document.body, dialog = node.closest("dialog");
    function place() {
      const scroll = node.scrollTop, gap = 8, frame = dialog?.getBoundingClientRect();
      const edge = {
        left: Math.max(0, frame?.left ?? 0) + gap, right: Math.min(document.documentElement.clientWidth, frame?.right ?? Infinity) - gap,
        top: Math.max(0, frame?.top ?? 0) + gap, bottom: Math.min(innerHeight, frame?.bottom ?? Infinity) - gap,
      };
      // A column that scrolls cuts the panel at its top, and beyond its sides the panel would drag the whole column along.
      for (let up: Element | null = host; up && up !== dialog && up !== document.body; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) {
        const { left, right, top } = up.getBoundingClientRect();
        edge.top = Math.max(edge.top, top + gap);
        edge.left = Math.max(edge.left, left + gap);
        edge.right = Math.min(edge.right, right - gap);
      }
      node.removeAttribute("data-tall");
      Object.assign(node.style, { translate: "", maxHeight: "", maxWidth: Math.max(0, edge.right - edge.left) + "px" });
      const near = host.getBoundingClientRect(), { width, height } = node.getBoundingClientRect();
      const under = edge.bottom - near.bottom - gap, over = near.top - gap - edge.top;
      let to = side === "right" && near.right + gap + width > edge.right ? "below" : side;
      if (to === "below" && height > under && over > under) to = "above";
      else if (to === "above" && height > over && under > over) to = "below";
      const room = to === "right" ? edge.bottom - edge.top : to === "above" ? over : under;
      node.dataset.side = to;
      if (height > room) {
        node.dataset.tall = "";
        node.style.maxHeight = Math.max(80, room) + "px";
      }
      const at = node.getBoundingClientRect();
      const x = Math.max(edge.left - at.left, Math.min(0, edge.right - at.right));
      const y = to === "right" ? Math.max(edge.top - at.top, Math.min(0, edge.bottom - at.bottom)) : 0;
      node.style.translate = x + "px " + y + "px";
      node.scrollTop = scroll;
    }
    // Another window over the panel lives its own life, although it may be opened from here.
    const same = (target: EventTarget | null) => target instanceof Element && target.closest("dialog") === dialog;
    function outside(event: globalThis.PointerEvent) {
      const target = event.target as Node;
      // The opener closes the panel by its own press.
      if (same(target) && !node.contains(target) && !opener?.contains(target)) close.current();
    }
    function leave(event: FocusEvent) {
      const to = event.relatedTarget;
      if (to instanceof Node && same(to) && !node.contains(to) && !opener?.contains(to)) close.current();
    }
    function key(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || panels.at(-1) !== node) return;
      const target = event.target instanceof Element ? event.target : null;
      // A number being typed or a question being asked takes Escape first.
      if (target?.closest("[data-esc]") || target !== document.body && !same(target)) return;
      event.preventDefault();
      event.stopPropagation();
      close.current();
    }
    panels.push(node);
    place();
    if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    const watch = new ResizeObserver(place);
    watch.observe(node);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key, true);
    node.addEventListener("focusout", leave);
    return () => {
      panels.splice(panels.indexOf(node), 1);
      watch.disconnect();
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key, true);
      node.removeEventListener("focusout", leave);
      if (node.contains(document.activeElement) && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [side, opener]);

  return <div {...props} ref={ref} className={classes("tb-popover", className)} data-side={side} role="dialog" aria-label={label} tabIndex={-1}>{children}</div>;
}

/** A panel next to its button, inside an element with position: relative. */
export function Popover({ open, ...props }: { open: boolean; onClose(): void; label: string; children: ReactNode; side?: "below" | "above" | "right" } & Extra) {
  return open ? <Panel {...props}/> : null;
}

export function Swatches({ label, colors, value, onChange, className, ...props }: {
  label: string; colors: readonly { value: string; name: string }[]; value: string; onChange(value: string): void;
} & Extra) {
  return <span {...props} className={classes("tb-swatches", className)} role="group" aria-label={label}>
    {colors.map(color => <IconButton key={color.value} className="tb-swatch" label={color.name} data-hint={color.name} pressed={color.value === value}
      style={{ "--c": color.value } as CSSProperties} onClick={() => onChange(color.value)}><i/></IconButton>)}
  </span>;
}

/** A grid of drawings with one stop of Tab. Arrow keys follow the rows that are really on screen. */
export function ArtPicker({ label, options, value, size = 40, columns = 8, onPick, className, ...props }: {
  label: string; options: readonly MarkView[]; value?: string; size?: number; columns?: number; onPick(art: string): void;
} & Extra) {
  const [at, setAt] = useState<number>();
  const chosen = options.findIndex(({ art }) => art === value);
  const stop = Math.min(at ?? Math.max(0, chosen), options.length - 1);
  function key(event: KeyboardEvent<HTMLElement>) {
    const cells = [...event.currentTarget.querySelectorAll<HTMLElement>("button")], from = cells.indexOf(event.target as HTMLElement);
    if (from < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const row = cells.filter(cell => cell.offsetTop === cells[0].offsetTop).length;
    const moves: Readonly<Record<string, number>> = { ArrowLeft: from - 1, ArrowRight: from + 1, ArrowUp: from - row, ArrowDown: from + row, Home: 0, End: cells.length - 1 };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    cells[moves[event.key]]?.focus();
  }
  return <div {...props} className={classes("tb-arts", className)} role="group" aria-label={label} onKeyDown={key}
    style={{ "--tb-size": size + "px", "--tb-columns": columns } as CSSProperties}>
    {options.map(({ art, name, detail }, i) => <IconButton key={art} className="tb-arts-cell" label={name} data-hint={detail ? name + " · " + detail : name} data-id={art}
      pressed={i === chosen} tabIndex={i === stop ? 0 : -1} onFocus={() => setAt(i)} onClick={() => onPick(art)}>
      <Art art={art} size={size}/>{i === chosen && <span className="tb-arts-on"><Sign id="check" size={12} stroke={3.4}/></span>}
    </IconButton>)}
  </div>;
}

const halt = (event: SyntheticEvent) => event.stopPropagation();

/** A window over the map. React events climb through the portal, so the map under it must not hear them. */
export function TableWindow({ open, title, subtitle, art, wide, footer, onClose, children, className, ...props }: {
  open: boolean; title: string; subtitle?: ReactNode; art?: string; wide?: boolean; footer?: ReactNode; onClose(): void; children: ReactNode;
} & Extra) {
  if (!open) return null;
  return <div className="tb-shield" onPointerDown={halt} onPointerMove={halt} onPointerUp={halt} onWheel={halt} onDoubleClick={halt} onContextMenu={halt} onKeyDown={halt}>
    <Sheet open title={title} subtitle={subtitle} art={art} footer={footer} onClose={onClose} className={classes("tb-window", wide && "tb-window-wide", className)}>
      <div {...props} className="tb-window-body" data-ui="" data-table="gm">{children}</div>
    </Sheet>
  </div>;
}
