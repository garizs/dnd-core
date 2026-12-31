import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithRef } from "react";
import { Art } from "../Art.js";
import { Button, Segmented } from "../Button.js";
import { damageColor } from "../damage.js";
import { Shape, type ShapeId } from "../Shape.js";
import { useLabels, type UiLabels } from "../labels.js";
import type { DieFace } from "../model.js";
import { RolledDie } from "../RolledDice.js";
import { Face } from "./base.js";
import { ToolButton } from "./controls.js";
import { useTableLabels, type TableLabels } from "./labels.js";
import type { FaceView, MarkView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

export type LogMark = "hit" | "crit" | "miss" | "ok" | "fail";

export interface LogTarget {
  unit: FaceView;
  d20?: readonly DieFace[];
  total?: number;
  /** Armor class or the difficulty of a save. */
  need?: number;
  mark?: LogMark;
  /** What has stopped the strike. */
  blocked?: MarkView;
  parts?: readonly { amount: number; type?: string }[];
  heal?: boolean;
  temp?: boolean;
  /** A condition that came with the hit. */
  status?: MarkView;
  /** Taken by temporary points. */
  absorbed?: number;
  /** What is left for the game master to decide. */
  pending?: string;
  /** Several answers to one question stand in one entry, and each is undone by itself. */
  own?: { id: string; locked?: string; undone?: boolean };
}

export interface LogView {
  id: string;
  kind: "fight" | "field" | "show" | "party" | "scene";
  /** Bookkeeping around the fight: it stays out of the way until all entries are asked for. */
  service?: boolean;
  /** A step made by the rules after something else: the folded journal goes on telling what has led to it. */
  follows?: boolean;
  round?: number;
  title: string;
  art?: string;
  sign?: SignId;
  who?: FaceView;
  /** A complete note about who pressed the button. */
  by?: string;
  /** An opportunity attack. */
  chase?: boolean;
  secret?: boolean;
  dice?: readonly (DieFace & { type?: string })[];
  targets?: readonly LogTarget[];
  note?: string;
  pending?: string;
  waiting?: boolean;
  answers?: readonly string[];
  undone?: boolean;
  /** A complete reason why the entry cannot be undone. */
  locked?: string;
  /** What the undoing has not returned. */
  kept?: readonly string[];
}

type Words = TableLabels["queue"];
const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const kindSign: Record<LogView["kind"], SignId> = { fight: "swords", field: "map", show: "tv", party: "users", scene: "pin" };
const markSign: Record<LogMark, ShapeId> = { hit: "yes", ok: "yes", crit: "free", miss: "no", fail: "no" };
const callOf = ({ name, tag }: FaceView) => tag ? name + " " + tag : name;

function amountWords({ heal, temp }: LogTarget, amount: number, type: string | undefined, say: Words, ui: UiLabels) {
  return temp ? say.temp(amount) : heal ? say.heal(amount) : say.damage(amount, type ? ui.damage(type) : "");
}

/** The whole row in words: its signs are too short to be read out. */
function rowWords(target: LogTarget, say: Words, ui: UiLabels) {
  const { unit, d20 = [], total, need, mark, blocked, parts = [], status, absorbed, pending } = target;
  const told = [
    ...d20.map(face => ui.face(face.d, String(face.v)) + (face.dropped ? " (" + ui.dropped.toLowerCase() + ")" : "")),
    total !== undefined && say.total(total, need ?? null), total === undefined && need !== undefined && say.need(need),
    mark && say.mark[mark], blocked && say.blocked(blocked.name),
    ...parts.map(({ amount, type }) => amountWords(target, amount, type, say, ui)),
    !!absorbed && say.absorbed(absorbed), status?.name, pending && say.pending(pending),
  ].filter(Boolean).join(", ");
  return callOf(unit) + (told && ": " + told);
}

function Amounts({ target }: { target: LogTarget }) {
  const say = useTableLabels().queue, ui = useLabels(), { parts, heal, temp } = target;
  return parts?.map(({ amount, type }, i) => <b key={i} className="tb-hit-amount" data-kind={temp ? "temp" : heal ? "heal" : undefined} data-hint={amountWords(target, amount, type, say, ui)}
    style={!heal && !temp && type ? { color: damageColor(type) } : undefined}>
    {(heal || temp) && "+"}{amount}{temp ? <Sign id="temp" size={14}/> : !heal && type && <Art art={"damage:" + type} size={15}/>}
  </b>);
}

function TargetRow({ target, onPress, onUndo }: { target: LogTarget; onPress?(): void; onUndo?(id: string): void }) {
  const say = useTableLabels().queue, ui = useLabels();
  const { unit, d20, total, need, mark, blocked, status, absorbed, pending, own } = target;
  // Nothing to tell but who it is: such portraits stand side by side.
  const told = rowWords(target, say, ui), words = own?.undone ? told + ", " + say.undone : told, bare = words === callOf(unit);
  const root = { className: "tb-hit", "data-part": "target", "data-id": unit.id, "data-mark": mark, "data-bare": bare || undefined, "data-undone": own?.undone || undefined, "data-hint": bare ? words : undefined };
  const row = <>
    <Face unit={unit} size={24}/>
    {!!d20?.length && <span className="tb-hit-dice">{d20.map((face, i) => <RolledDie key={i} face={face} tone={mark === "crit" && !face.dropped ? "crit" : undefined}/>)}</span>}
    {(total !== undefined || need !== undefined) && <b className="tb-hit-total">{total}{need !== undefined && <small>/{need}</small>}</b>}
    {mark && <i className="tb-hit-mark" data-hint={say.mark[mark]}><Shape id={markSign[mark]}/></i>}
    {blocked && <span className="tb-hit-art" data-part="blocked" data-hint={[say.blocked(blocked.name), blocked.detail].filter(Boolean).join(" · ")}><Art art={blocked.art} size={20}/></span>}
    <span className="tb-hit-end">
      <Amounts target={target}/>
      {!!absorbed && <b className="tb-hit-amount" data-kind="temp" data-part="absorbed" data-hint={say.absorbed(absorbed)}>−{absorbed}<Sign id="temp" size={14}/></b>}
      {status && <span className="tb-hit-art" data-part="status" data-hint={status.detail ? status.name + " · " + status.detail : status.name}><Art art={status.art} size={20}/></span>}
    </span>
    {own && !own.undone && (onUndo || own.locked) && <ToolButton className="tb-entry-undo" data-part="undo" sign="undo" signSize={17} hint={say.undo} label={say.undoOf(callOf(unit))}
      blocked={own.locked} onClick={() => onUndo?.(own.id)}/>}
    {pending && <span className="tb-hit-pending" aria-label={say.pending(pending)}><Sign id="hand" size={14}/>{pending}</span>}
  </>;
  if (onPress) return <Button {...root} aria-label={say.fix(words)} onClick={onPress}>{row}</Button>;
  return <div {...root} role="group" aria-label={words}>{row}</div>;
}

/** A strike is recognised by its drawing, anything else has to be read. */
const isWritten = ({ kind, art }: LogView) => kind !== "fight" || !art;

export function LogEntry({ entry, onUndo, onTarget }: { entry: LogView; onUndo?(id: string): void; onTarget?(entry: string, unit: string): void }) {
  const say = useTableLabels().queue;
  const { id, kind, title, art, sign, who, by, chase, secret, dice, targets, note, pending, waiting, answers, undone, locked, kept } = entry;
  const written = isWritten(entry);
  return <article className="tb-entry" data-part="entry" data-id={id} data-kind={kind} data-undone={undone || undefined} aria-label={undone ? title + ", " + say.undone : title}>
    <header className="tb-entry-head">
      {who && <Face unit={who} size={28} named data-hint={callOf(who)}/>}
      <span className="tb-entry-art" data-hint={written ? undefined : title}>{art ? <Art art={art} size={26}/> : <Sign id={sign ?? kindSign[kind]} size={20}/>}</span>
      {chase && <em className="tb-entry-chase" role="img" aria-label={say.chase} data-hint={say.chase}><Shape id="reaction"/></em>}
      {secret && <span className="tb-entry-secret" data-part="secret" role="img" aria-label={say.secret} data-hint={say.secret}><Sign id="eye-off" size={15}/></span>}
      {written && <span className="tb-entry-title">{title}</span>}
      {by && <small className="tb-entry-by">{by}</small>}
      {!undone && !targets?.some(({ own }) => own) && (onUndo || locked) && <ToolButton className="tb-entry-undo" data-part="undo" sign="undo" signSize={17} hint={say.undo} label={say.undoOf(title)}
        blocked={locked} onClick={() => onUndo?.(id)}/>}
    </header>
    {!!dice?.length && <div className="tb-entry-dice" data-part="dice" role="group" aria-label={say.dice}>
      {dice.map(({ type, ...face }, i) => <RolledDie key={i} face={face} color={type && damageColor(type)}/>)}
    </div>}
    {targets?.map((target, i) => <TargetRow key={i} target={target} onUndo={onUndo} onPress={onTarget && !undone ? () => onTarget(id, target.unit.id) : undefined}/>)}
    {note && <p className="tb-entry-note">{note}</p>}
    {answers?.map((answer, i) => <p key={i} className="tb-entry-note">{answer}</p>)}
    {!undone && pending && <p className="tb-entry-note" data-kind="pending" aria-label={say.pending(pending)}><Sign id="hand" size={14}/>{pending}</p>}
    {!undone && waiting && <p className="tb-entry-note" data-kind="waiting"><Sign id="hourglass" size={14}/>{say.waiting}</p>}
    {!!kept?.length && <p className="tb-entry-note" data-kind="kept">{say.kept(kept.join(", "))}</p>}
  </article>;
}
const Entry = memo(LogEntry);

/** The last entry in one press: who, with what and what came of it. The rest is in the open journal. */
function LastEntry({ entry }: { entry: LogView | undefined }) {
  const say = useTableLabels().queue;
  if (!entry) return <span className="tb-last-text"><span className="tb-last-title">{say.nothing}</span></span>;
  const { kind, title, art, sign, who, targets = [], undone } = entry, [first] = targets;
  return <>
    {who && <Face unit={who} size={24}/>}
    <span className="tb-entry-art">{art ? <Art art={art} size={24}/> : <Sign id={sign ?? kindSign[kind]} size={18}/>}</span>
    <span className="tb-last-text">
      {(isWritten(entry) || !first) && <span className="tb-last-title">{title}</span>}
      {first && <span className="tb-hit" data-mark={first.mark}>
        <Face unit={first.unit} size={22}/>
        {first.total !== undefined && <b className="tb-hit-total">{first.total}</b>}
        {first.mark && <i className="tb-hit-mark"><Shape id={markSign[first.mark]}/></i>}
        <Amounts target={first}/>
        {first.status && <span className="tb-hit-art"><Art art={first.status.art} size={18}/></span>}
        {targets.length > 1 && <small className="tb-last-more">+{targets.length - 1}</small>}
      </span>}
    </span>
    {!undone && isOpenQuestion(entry) && <span className="tb-last-wait" data-part="waiting"><Sign id="hourglass" size={15}/></span>}
  </>;
}
const isOpenQuestion = ({ waiting, pending, targets }: LogView) => !!(waiting || pending || targets?.some(target => target.pending));

function lastWords({ title, targets = [], undone, waiting, pending }: LogView, say: Words, ui: UiLabels) {
  return [title, undone && say.undone, ...targets.map(target => rowWords(target, say, ui)), !undone && pending && say.pending(pending), !undone && waiting && say.waiting].filter(Boolean).join(", ");
}

const near = 24;

interface FeedProps {
  filter: "all" | "fight"; onUndo?(id: string): void; onTarget?(entry: string, unit: string): void; /** There are older entries. */ onOlder?(): void; loading?: boolean;
}

export function LogFeed({ entries, filter, onFilter, onUndo, onTarget, onOlder, loading, open = true, onOpen, className, ...props }: Omit<ComponentPropsWithRef<"section">, "children"> & FeedProps & {
  entries: readonly LogView[]; onFilter(filter: "all" | "fight"): void;
  /** Folded, the journal is its last entry. It folds only when there is someone to remember that. */ open?: boolean; onOpen?(open: boolean): void;
}) {
  const say = useTableLabels().queue, ui = useLabels();
  const shown = useMemo(() => filter === "fight" ? entries.filter(entry => entry.kind === "fight" && !entry.service) : entries, [entries, filter]);
  const full = open || !onOpen, last = shown.findLast(entry => !entry.follows) ?? shown.at(-1);
  return <section aria-label={say.journal} {...props} className={classes("tb-feed", className)} data-open={full}>
    {full && <>
      <Segmented className="tb-feed-filter" data-part="filter" label={say.filter} value={filter} onChange={onFilter}
        options={[{ value: "all", label: say.all }, { value: "fight", label: say.fight }]}/>
      <FeedList shown={shown} filter={filter} onUndo={onUndo} onTarget={onTarget} onOlder={onOlder} loading={loading}/>
    </>}
    {/* One button in one place: the second press takes back the first. */}
    {onOpen && <Button className="tb-feed-last" data-part="last" expanded={full} data-undone={!full && last?.undone || undefined} data-hint={full ? undefined : say.unfold}
      aria-label={full ? say.fold : say.unfold + ". " + (last ? lastWords(last, say, ui) : say.nothing)} onClick={() => onOpen(!full)}>
      {full ? <span className="tb-last-text">{say.fold}</span> : <LastEntry entry={last}/>}
      <Sign id={full ? "down" : "up"} size={16}/>
    </Button>}
  </section>;
}

/** Lives only while the journal is open, so it always opens at the last entry. */
function FeedList({ shown, filter, onUndo, onTarget, onOlder, loading }: FeedProps & { shown: readonly LogView[] }) {
  const say = useTableLabels().queue;
  const last = shown.at(-1)?.id;
  const box = useRef<HTMLDivElement>(null);
  /** The reader is at the end, so the feed follows new entries. */
  const low = useRef(true), kept = useRef<{ id: string; top: number }>(undefined), before = useRef(filter);
  const [seen, setSeen] = useState(last);
  const at = shown.findIndex(entry => entry.id === seen), fresh = at < 0 ? 0 : shown.length - 1 - at;

  const parts = () => [...box.current!.querySelectorAll<HTMLElement>('[data-part="entry"]')];
  /** The first visible entry has to stay where it is when something appears above it. */
  function remember() {
    const top = box.current!.getBoundingClientRect().top;
    for (const node of parts()) {
      const place = node.getBoundingClientRect();
      if (place.bottom > top) { kept.current = { id: node.dataset.id!, top: place.top - top }; return; }
    }
    kept.current = undefined;
  }
  /** The style sheet turns the anchoring of the browser off: two corrections would add up. */
  function restore() {
    const node = box.current!, was = kept.current, now = was && parts().find(part => part.dataset.id === was.id);
    if (!now) return;
    const by = now.getBoundingClientRect().top - node.getBoundingClientRect().top - was.top;
    if (Math.abs(by) >= 1) node.scrollTop += by;
  }
  function toEnd() {
    const node = box.current!;
    low.current = true;
    node.scrollTop = node.scrollHeight;
    setSeen(last);
  }
  function scrolled() {
    const node = box.current!;
    low.current = node.scrollHeight - node.scrollTop - node.clientHeight <= near;
    if (low.current) setSeen(last);
    remember();
  }
  useLayoutEffect(() => {
    const same = before.current === filter;
    before.current = filter;
    if (low.current || !same) toEnd();
    else restore();
    remember();
  }, [shown, filter]);
  // An entry gets its real height only on screen, and the panel can change its own.
  useEffect(() => {
    const node = box.current!;
    const watch = new ResizeObserver(() => {
      // The feed leaves the page a moment before this effect is taken down.
      if (!box.current) return;
      if (low.current) node.scrollTop = node.scrollHeight;
      else restore();
      remember();
    });
    watch.observe(node);
    watch.observe(node.firstElementChild!);
    return () => watch.disconnect();
  }, []);

  let round: number | undefined;
  return <div className="tb-feed-body">
    <div ref={box} className="tb-feed-scroll" data-part="scroll" role="group" aria-label={say.journal} tabIndex={0} onScroll={scrolled}>
      <div className="tb-feed-list">
        {onOlder && <Button className="tb-feed-older" data-part="older" pending={loading} onClick={onOlder}>{say.older}</Button>}
        {!shown.length && <p className="tb-feed-empty">{loading ? say.loading : say.nothing}</p>}
        {shown.map(entry => {
          const next = entry.round !== undefined && entry.round !== round ? entry.round : undefined;
          round = entry.round ?? round;
          return [next !== undefined && <div key={"round " + entry.id} className="tb-feed-round" data-part="round" role="separator" aria-label={say.round(next)}><span>{say.round(next)}</span></div>,
            <Entry key={entry.id} entry={entry} onUndo={onUndo} onTarget={onTarget}/>];
        })}
      </div>
    </div>
    {fresh > 0 && <Button className="tb-feed-fresh" data-part="fresh" onClick={() => { toEnd(); box.current!.focus({ preventScroll: true }); }}><Sign id="down" size={16}/>{say.fresh(fresh)}</Button>}
  </div>;
}
