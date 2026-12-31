import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { Shape } from "../Shape.js";
import { NumericField } from "../Fields.js";
import { Face, HpBar } from "./base.js";
import { useTableLabels, type TableLabels } from "./labels.js";
import type { UnitView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

export interface SeatView extends UnitView {
  /** It is this one's turn. */
  now?: boolean;
  /** Chosen on the map. */
  picked?: boolean;
  initiative?: number | null;
  /** Off the field and still in the queue, in words: a spell has taken it away. */
  gone?: string;
  /** The lair acts on count 20. A turn of the game master has neither a name nor a drawing for the players. */
  kind?: "creature" | "lair" | "master";
}

export interface InitiativeTrackProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  view: "gm" | "phone" | "tv";
  phase: "place" | "fight";
  round?: number;
  /** What the row is when nobody fights: the group between the fights. */
  label?: string;
  seats: readonly SeatView[];
  onPick?(id: string, add: boolean): void;
  onOpen?(id: string): void;
  /** before: whom to stand in front of, null means the end. */
  onMove?(id: string, before: string | null): void;
  /** Before the fight the number stands under the portrait. In a fight the health is there, and the number comes up at the portrait under the pointer, chosen or focused. */
  onInitiative?(id: string, value: number): void;
  /** A complete reason to refuse the number, or null. */
  checkInitiative?(id: string, value: number): string | null;
}

type Words = TableLabels["queue"];
type View = InitiativeTrackProps["view"];

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const sizes: Record<View, { face: number; now: number }> = { gm: { face: 46, now: 58 }, phone: { face: 30, now: 38 }, tv: { face: 66, now: 96 } };
/** Of the television, for 1920 x 1080: the gap, the width of the words of a master's turn and of "+N". The style sheet keeps the same numbers. */
const tvGap = 26, tvWord = 220, tvMore = 100;
const lairCount = 20;

/** Which seats fit on the television: from the one who acts, around the circle. */
export function tvWindow<T extends { now?: boolean }>(seats: readonly T[], room: number): { shown: readonly T[]; more: number } {
  const size = Math.max(1, Math.floor(room));
  if (seats.length <= size) return { shown: seats, more: 0 };
  const from = Math.max(0, seats.findIndex(seat => seat.now));
  return { shown: [...seats.slice(from), ...seats.slice(0, from)].slice(0, size), more: seats.length - size };
}

function roomFor(seats: readonly SeatView[], width: number) {
  const { face, now } = sizes.tv, step = face + tvGap;
  const wide = seats.filter(seat => seat.kind === "master").length * (tvWord - face) + (seats.some(seat => seat.now) ? now - face : 0);
  const fit = (free: number) => Math.floor((free - wide + tvGap) / step);
  return fit(width) >= seats.length ? seats.length : fit(width - tvMore - tvGap);
}

const lower = (text: string) => text.slice(0, 1).toLowerCase() + text.slice(1);
const signed = (value: number) => value < 0 ? "−" + -value : String(value);
const callOf = (seat: SeatView, say: Words) => seat.kind === "master" ? say.master : seat.tag ? seat.name + " " + seat.tag : seat.name;

/** Everything that came, in words. What did not come is not mentioned. */
function nameOf(seat: SeatView, phase: "place" | "fight", say: Words, fate: TableLabels["base"]["fate"]) {
  const { health, ac, marks = [], concentration, initiative } = seat;
  if (seat.kind === "master") return [say.master, seat.now && say.now].filter(Boolean).join(", ");
  return [
    callOf(seat, say), seat.kind === "lair" && say.lairCount,
    seat.fate && seat.fate !== "alive" && lower(fate[seat.fate]), seat.gone,
    health?.kind === "exact" && say.hits(health.current, health.max, health.temp ?? 0), health?.kind === "words" && lower(health.text),
    ac !== undefined && say.armor(ac),
    phase === "place" && seat.kind !== "lair" && initiative !== undefined && say.initiative(initiative),
    seat.now && say.now, seat.reaction === "spent" && say.spent, seat.surprised && say.surprised,
    ...marks.map(mark => lower(mark.name)), concentration && say.concentration(concentration.name),
    seat.hidden && say.hidden, seat.waiting, seat.offline && lower(seat.offline),
  ].filter(Boolean).join(", ");
}

/** A whole number, or undefined for an empty field and anything else. */
function wholeIn(text: string) {
  const plain = text.trim().replace(/^[−–]/, "-");
  return /^[+-]?\d{1,4}$/.test(plain) ? Number(plain) : undefined;
}

/** The number that gives the place in the queue. A refused one stays in the field together with the reason. */
function InitiativeNumber({ seat, note, refused, onSave, check, onRefuse }: {
  seat: SeatView; note: string; refused: boolean; onSave(value: number): void; check?(value: number): string | null; onRefuse(text?: string): void;
}) {
  const say = useTableLabels().queue;
  const [draft, setDraft] = useState<string>();
  const field = useRef<HTMLInputElement>(null), button = useRef<HTMLButtonElement>(null), back = useRef(false);
  const editing = draft !== undefined, value = seat.initiative ?? null, name = callOf(seat, say);
  const clear = useRef(onRefuse);
  clear.current = onRefuse;
  useEffect(() => () => clear.current(), []);
  useLayoutEffect(() => {
    if (editing) field.current?.select();
    else if (back.current) button.current?.focus({ preventScroll: true });
    back.current = false;
  }, [editing]);

  function close(focus: boolean) {
    back.current = focus;
    onRefuse();
    setDraft(undefined);
  }
  function save(byKey: boolean) {
    if (!editing) return;
    const typed = wholeIn(draft);
    // Leaving the field with nothing to write brings the old number back.
    if (typed === undefined) return byKey ? onRefuse(say.whole) : close(false);
    const reason = typed === value ? null : check?.(typed);
    if (reason) return onRefuse(reason);
    close(byKey);
    if (typed !== value) onSave(typed);
  }
  function key(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    if (event.key === "Enter") save(true);
    else close(true);
  }
  if (editing) return <NumericField ref={field} className="tb-seat-field" data-part="initiative" data-esc="" inputMode="text" autoComplete="off" autoFocus
    aria-label={say.enter(name, value)} aria-invalid={refused || undefined} aria-describedby={refused ? note : undefined} value={draft}
    onValueChange={text => { setDraft(text); if (refused) onRefuse(); }} onKeyDown={key} onBlur={() => save(false)}/>;
  return <Button ref={button} className="tb-seat-number tb-seat-edit" data-part="initiative" aria-label={say.enter(name, value)}
    onClick={() => setDraft(value === null ? "" : String(value))}>{value === null ? "—" : signed(value)}</Button>;
}

/** The portrait with everything pinned to it. */
function Portrait({ seat, view, scale }: { seat: SeatView; view: View; scale: number }) {
  const say = useTableLabels().queue;
  const size = sizes[view][seat.now ? "now" : "face"] * scale;
  const { kind, concentration, waiting, offline } = seat, small = view === "phone" ? 14 : 18;
  const sign: SignId | undefined = kind === "lair" ? "lair" : kind === "master" ? "hourglass" : undefined;
  return <span className="tb-seat-portrait">
    {sign ? <span className="tb-seat-medal" style={{ "--tb-size": size + "px" } as CSSProperties}><Sign id={sign} size={Math.round(size * .56)}/></span>
      : <Face unit={seat} size={size}/>}
    {view !== "tv" && kind !== "master" && <>
      <span className="tb-seat-side" data-side="start">
        {seat.reaction === "spent" && <span className="tb-seat-sign" data-sign-of="reaction" data-hint={say.spent}><Shape id="reaction"/></span>}
        {seat.surprised && <span className="tb-seat-sign" data-sign-of="surprised" data-hint={say.surprised}>!</span>}
      </span>
      <span className="tb-seat-side" data-side="end">
        {concentration && <span className="tb-seat-sign" data-sign-of="concentration" data-hint={[say.concentration(concentration.name), concentration.detail].filter(Boolean).join(" · ")}>
          <Art art={concentration.art} size={small}/></span>}
        {seat.hidden && <span className="tb-seat-sign" data-sign-of="hidden" data-hint={say.hidden}><Sign id="eye-off" size={small - 5}/></span>}
      </span>
      {waiting && <span className="tb-seat-sign tb-seat-call" data-sign-of="waiting" data-hint={waiting}><Sign id="phone" size={small - 4}/></span>}
    </>}
    {/* Everybody should know whose phone is silent, so the television shows it too. */}
    {offline && kind !== "master" && <span className="tb-seat-sign" data-sign-of="offline" data-hint={offline}>
      <Sign id="offline" size={view === "tv" ? Math.round(24 * scale) : small - 5}/></span>}
  </span>;
}

/** What stands under the portrait. */
function Under({ seat, view, phase, editable }: { seat: SeatView; view: View; phase: "place" | "fight"; editable: boolean }) {
  const say = useTableLabels().queue;
  const { kind, health, initiative } = seat;
  if (kind === "master") return <b className="tb-seat-word">{say.master}</b>;
  if (kind === "lair") return <b className="tb-seat-number">{lairCount}</b>;
  return <>
    {phase === "place" ? !editable && (initiative !== undefined || view === "gm") && <b className="tb-seat-number">{initiative == null ? "—" : signed(initiative)}</b>
      : health && seat.fate !== "dead" && <>
        {view === "gm" && health.kind === "exact" && <b className="tb-seat-number">{health.current}{!!health.temp && <em>+{health.temp}</em>}</b>}
        <HpBar className="tb-seat-hp" health={health} size="seat"/>
      </>}
  </>;
}

function Marks({ marks = [], view }: { marks?: SeatView["marks"]; view: View }) {
  const most = view === "phone" ? 2 : 3;
  if (view === "tv" || !marks.length) return null;
  return <span className="tb-seat-marks">
    {marks.slice(0, most).map((mark, i) => <span key={i} data-hint={mark.detail ? mark.name + " · " + mark.detail : mark.name}><Art art={mark.art} size={view === "phone" ? 13 : 15}/></span>)}
    {marks.length > most && <span className="tb-seat-more" data-hint={marks.slice(most).map(mark => mark.name).join(", ")}>+{marks.length - most}</span>}
  </span>;
}

interface Drag { id: string; node: HTMLElement; pointer: number; fromX: number; fromY: number; x: number; y: number; scroll: number; lifted: boolean }
const middle = (box: DOMRect) => box.left + box.width / 2;
const cellsOf = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>(":scope > [data-id]")];

export function InitiativeTrack({ view, phase, round, label, seats, onPick, onOpen, onMove, onInitiative, checkInitiative, className, ...props }: InitiativeTrackProps) {
  const words = useTableLabels(), say = words.queue;
  const note = useId();
  const row = useRef<HTMLOListElement>(null);
  const [frame, setFrame] = useState<{ width: number; scale: number }>();
  const [refused, setRefused] = useState<{ id: string; text: string }>();
  const [said, setSaid] = useState("");
  const [drop, setDrop] = useState<{ id: string; before?: string | null }>();
  const drag = useRef<Drag>(undefined), loop = useRef(0), dragged = useRef(false);
  const moved = useRef<{ id: string; from: number; focus: boolean }>(undefined);

  const tv = view === "tv", movable = view === "gm" && !!onMove;
  const scale = tv ? frame?.scale ?? 1 : 1;
  const { shown, more } = tvWindow(seats, tv && frame ? roomFor(seats, frame.width / scale) : seats.length);
  const active = phase === "fight" ? seats.find(seat => seat.now)?.id : undefined;
  const refusal = refused && seats.some(seat => seat.id === refused.id) ? refused : undefined;

  /** Which edges hide something, and where the refusal stands. */
  function edges() {
    const node = row.current;
    if (!node || tv) return;
    const rest = node.scrollWidth - node.clientWidth;
    node.toggleAttribute("data-long", rest > 1);
    node.toggleAttribute("data-before", rest > 1 && node.scrollLeft > 1);
    node.toggleAttribute("data-after", rest > 1 && node.scrollLeft < rest - 1);
    const root = node.parentElement!, text = root.querySelector<HTMLElement>(":scope > .tb-queue-refusal");
    const cell = text && cellsOf(node).find(item => item.dataset.id === text.dataset.for);
    if (!cell) return;
    const at = root.getBoundingClientRect(), half = text.offsetWidth / 2;
    text.style.left = Math.max(half, Math.min(Math.max(half, at.width - half), middle(cell.getBoundingClientRect()) - at.left)) + "px";
  }
  /** Moves the row only: scrollIntoView would move the page under it. */
  function reveal(id: string | undefined) {
    const node = row.current, cell = node && cellsOf(node).find(item => item.dataset.id === id);
    if (!cell || drag.current?.lifted) return;
    const box = cell.getBoundingClientRect(), around = node.getBoundingClientRect(), fade = 32;
    if (box.left < around.left + fade || box.right > around.right - fade) node.scrollLeft += middle(box) - middle(around);
  }
  const resized = useRef(() => {});
  resized.current = () => { reveal(active); edges(); };

  useLayoutEffect(() => {
    const node = row.current!, root = node.parentElement!;
    if (typeof ResizeObserver === "undefined") return;
    function measure() {
      if (!tv) return resized.current();
      const count = root.querySelector<HTMLElement>(":scope > .tb-queue-round"), style = getComputedStyle(root);
      const next = { width: root.clientWidth - (count ? count.offsetWidth + (parseFloat(style.columnGap) || 0) : 0), scale: parseFloat(style.getPropertyValue("--tb-tv")) || 1 };
      setFrame(before => before?.width === next.width && before.scale === next.scale ? before : next);
    }
    const watch = new ResizeObserver(measure);
    measure();
    // The height of the root follows --tb-tv, so a new scale is noticed as well as a new width.
    watch.observe(root);
    watch.observe(node);
    return () => watch.disconnect();
  }, [tv, round === undefined, phase]);
  useLayoutEffect(() => { if (!tv) reveal(active); }, [active, tv]);
  useLayoutEffect(edges);

  // React hears the wheel passively, and the map under the row would still zoom.
  useEffect(() => {
    const node = row.current!;
    if (tv) return;
    function wheel(event: WheelEvent) {
      event.stopPropagation();
      event.preventDefault();
      const by = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      node.scrollLeft += event.deltaMode === 1 ? by * 32 : event.deltaMode === 2 ? by * node.clientWidth : by;
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [tv]);

  // The new place is announced when the seat has really moved: the server may refuse.
  useLayoutEffect(() => {
    const wait = moved.current, to = wait ? seats.findIndex(seat => seat.id === wait.id) : -1;
    if (!wait || to === wait.from) return;
    moved.current = undefined;
    if (to < 0) return;
    setSaid(say.place(callOf(seats[to], say), to + 1, seats.length));
    // Moving a node in the document takes its focus away.
    if (wait.focus && row.current) {
      cellsOf(row.current).find(item => item.dataset.id === wait.id)?.querySelector<HTMLElement>(".tb-seat-face")?.focus({ preventScroll: true });
      reveal(wait.id);
    }
  }, [seats]);

  function move(id: string, before: string | null, focus: boolean) {
    moved.current = { id, from: seats.findIndex(seat => seat.id === id), focus };
    onMove?.(id, before);
  }

  /** Puts the lifted seat under the pointer and answers in front of whom it would stand. */
  function aim(): string | null | undefined {
    const at = drag.current, node = row.current;
    if (!at || !node) return;
    const cell = at.node.closest<HTMLElement>("[data-id]"), index = seats.findIndex(seat => seat.id === at.id);
    if (!cell || index < 0) { stop(); return; }
    cell.style.translate = at.x - at.fromX + node.scrollLeft - at.scroll + "px -4px";
    const box = node.getBoundingClientRect(), away = 48;
    let before: string | null | undefined;
    if (at.y > box.top - away && at.y < box.bottom + away) {
      before = cellsOf(node).find(item => item !== cell && middle(item.getBoundingClientRect()) > at.x)?.dataset.id ?? null;
      if (before === (seats[index + 1]?.id ?? null)) before = undefined;
    }
    setDrop(was => was?.id === at.id && was.before === before ? was : { id: at.id, before });
    return before;
  }
  const latest = useRef(aim);
  latest.current = aim;
  /** While a seat is held at an edge, the row moves under it. */
  function follow() {
    const at = drag.current, node = row.current;
    if (!at?.lifted || !node) return;
    const box = node.getBoundingClientRect(), edge = 40;
    const over = at.x < box.left + edge ? at.x - box.left - edge : at.x > box.right - edge ? at.x - box.right + edge : 0;
    if (over) node.scrollLeft += Math.max(-14, Math.min(14, over / 3));
    latest.current();
    loop.current = requestAnimationFrame(follow);
  }
  function stop() {
    const at = drag.current;
    drag.current = undefined;
    cancelAnimationFrame(loop.current);
    at?.node.closest<HTMLElement>("[data-id]")?.style.removeProperty("translate");
    if (at?.node.hasPointerCapture(at.pointer)) at.node.releasePointerCapture(at.pointer);
    setDrop(undefined);
  }
  useEffect(() => () => cancelAnimationFrame(loop.current), []);

  const hands = (id: string) => ({
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      dragged.current = false;
      const { currentTarget: node, clientX: x, clientY: y, pointerId: pointer } = event;
      drag.current = { id, node, pointer, fromX: x, fromY: y, x, y, scroll: row.current!.scrollLeft, lifted: false };
      // A fast mouse leaves the portrait before it has moved ten points. A synthetic pointer cannot be captured.
      if (event.pointerType === "mouse" && event.isTrusted) node.setPointerCapture(pointer);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const at = drag.current;
      if (at?.pointer !== event.pointerId) return;
      at.x = event.clientX;
      at.y = event.clientY;
      if (at.lifted) return;
      const dx = at.x - at.fromX, dy = at.y - at.fromY;
      // A long row is scrolled by a finger along it, so there a seat is pulled out of the row first.
      if ((event.pointerType === "touch" ? Math.hypot(dx, dy) : Math.abs(dx)) <= 10) return;
      at.lifted = dragged.current = true;
      if (event.isTrusted) at.node.setPointerCapture(at.pointer);
      at.node.focus({ preventScroll: true });
      follow();
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const at = drag.current;
      if (at?.pointer !== event.pointerId) return;
      at.x = event.clientX;
      at.y = event.clientY;
      const before = at.lifted ? aim() : undefined;
      stop();
      if (before !== undefined) move(id, before, false);
    },
    onPointerCancel: stop,
    // A finger is captured by the drawing first: its loss comes here when the seat takes the finger over.
    onLostPointerCapture(event: PointerEvent<HTMLElement>) { if (drag.current && event.target === event.currentTarget) stop(); },
  });

  function key(event: KeyboardEvent, index: number) {
    if (event.key === "Escape" && drag.current?.lifted) {
      event.preventDefault();
      event.stopPropagation();
      return stop();
    }
    const by = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!movable || !by || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Otherwise the browser goes back a page.
    event.preventDefault();
    event.stopPropagation();
    if (drag.current?.lifted || !seats[index + by]) return;
    move(seats[index].id, (by < 0 ? seats[index - 1] : seats[index + 2])?.id ?? null, true);
  }

  return <div {...props} className={classes("tb-queue", className)} data-view={view} data-phase={phase} data-movable={movable || undefined}>
    {phase === "fight" && round !== undefined && <span className="tb-queue-round" data-part="round" role="img" aria-label={say.round(round)} data-hint={say.round(round)}>{round}</span>}
    <ol ref={row} className="tb-queue-row" role="list" aria-label={label ?? say.queue} onScroll={edges}>
      {shown.map((seat, index) => {
        const { id, kind } = seat, person = kind !== "master";
        const editable = view === "gm" && !!onInitiative && (kind ?? "creature") === "creature";
        const last = index === shown.length - 1, now = phase === "fight" && !!seat.now, it = now === !!seat.now ? seat : { ...seat, now };
        // Under a number that can be edited: it stays in line with its neighbours.
        const marks = person && <Marks marks={seat.marks} view={view}/>;
        const root = {
          className: "tb-seat-face", "aria-label": nameOf(it, phase, say, words.base.fate), "aria-current": now ? "step" as const : undefined,
          children: <><Portrait seat={it} view={view} scale={scale}/><Under seat={it} view={view} phase={phase} editable={editable}/>{(!editable || phase === "fight") && marks}</>,
        };
        return <li key={id} className="tb-seat" data-id={id} data-kind={kind} data-now={now || undefined} data-picked={seat.picked || undefined} data-hidden={seat.hidden || undefined} data-gone={seat.gone ? "" : undefined}
          data-lifted={drop?.id === id || undefined} data-drop={drop && drop.before !== undefined && (drop.before === id ? "before" : drop.before === null && last ? "after" : undefined) || undefined}
          onKeyDown={event => key(event, index)}>
          {!tv && person && (onPick || onOpen || movable) ? <Button {...root} {...(movable ? hands(id) : {})} data-part="seat"
              data-hint={callOf(seat, say)} data-hold={onOpen && ""} data-esc={drop?.id === id ? "" : undefined} pressed={onPick && !!seat.picked}
              onClick={(event: MouseEvent) => {
                // The second press of a double one opens the card and must not take the choice back.
                if (event.detail && dragged.current || event.detail > 1) return;
                onPick?.(id, event.shiftKey || event.ctrlKey || event.metaKey);
              }}
              onDoubleClick={() => onOpen?.(id)}
              onLongPress={onOpen && (() => { if (drag.current?.lifted) return; stop(); onOpen(id); })}/>
            : <span {...root} role="img"/>}
          {editable && <InitiativeNumber seat={seat} note={note} refused={refusal?.id === id} onSave={value => onInitiative(id, value)}
            check={checkInitiative && (value => checkInitiative(id, value))}
            onRefuse={text => setRefused(was => text ? { id, text } : was?.id === id ? undefined : was)}/>}
          {editable && phase === "place" && marks}
        </li>;
      })}
      {more > 0 && <li className="tb-queue-more" data-part="more"><span role="img" aria-label={say.more(more)}>+{more}</span></li>}
      {!seats.length && view === "gm" && <li className="tb-queue-empty">{label ? say.nobody : say.empty}</li>}
    </ol>
    {refusal && <span id={note} className="tb-queue-refusal" data-part="refusal" data-for={refusal.id} role="alert">{refusal.text}</span>}
    {movable && <span className="tb-queue-said" aria-live="polite">{said}</span>}
  </div>;
}