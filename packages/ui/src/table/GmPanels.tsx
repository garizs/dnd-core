import { useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from "react";
import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { EffectsPreview } from "../EffectsPreview.js";
import { NumericField } from "../Fields.js";
import { useLabels } from "../labels.js";
import { Facts, MechanicPrice } from "../Mechanics.js";
import { visibleFacts, type EffectPart, type FactList, type Price } from "../model.js";
import { RolledDie } from "../RolledDice.js";
import { Face } from "./base.js";
import { Stepper, Switch, ToolButton, TwoStep } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { FaceView, UnitView } from "./model.js";
import { Sign } from "./Sign.js";

type Section = Omit<ComponentPropsWithRef<"section">, "children">;
const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const fullName = ({ name, tag }: FaceView) => tag ? name + " " + tag : name;

// ── Before the fight ──

export interface Recruit extends UnitView {
  state: "place" | "roll" | "ready";
  d20?: number;
  total?: number;
  /** A complete phrase: played by the game master, no connection. */
  seat?: string;
}

function TotalField({ label, total, onSave, onClose }: { label: string; total?: number; onSave(total: number): void; onClose(): void }) {
  const [draft, setDraft] = useState(String(total ?? ""));
  const done = useRef(false);
  function finish(save: boolean) {
    if (done.current) return;
    done.current = true;
    const typed = draft.trim().replace(/[−–]/, "-");
    if (save && /^[+-]?\d{1,2}$/.test(typed) && Number(typed) !== total) onSave(Number(typed));
    onClose();
  }
  return <NumericField className="tb-recruit-field" data-part="total" data-esc="" aria-label={label} autoFocus autoComplete="off" inputMode="text" maxLength={3} value={draft}
    onValueChange={setDraft} onFocus={event => event.currentTarget.select()} onBlur={() => finish(true)}
    onKeyDown={event => {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      finish(event.key === "Enter");
    }}/>;
}

function RecruitCard({ unit, placing, blocked, onPlace, onRoll, onTotal }: {
  unit: Recruit; placing: boolean; blocked?: string; onPlace(): void; onRoll(): void; onTotal(total: number): void;
}) {
  const say = useTableLabels().edit, name = fullName(unit);
  const [editing, setEditing] = useState(false);
  const { state, d20, total, seat } = unit, placed = state !== "place";
  const pencil = useRef<HTMLButtonElement>(null), back = useRef(false);
  useLayoutEffect(() => {
    if (!editing && back.current) pencil.current?.focus({ preventScroll: true });
    back.current = editing;
  }, [editing]);
  return <div className="tb-recruit" data-id={unit.id} data-state={state} role="group" aria-label={name}>
    <ToolButton className="tb-recruit-who" data-part="place" pressed={placing} label={say.place(name)} hint={placed ? name : say.placing(name)} blocked={blocked} onClick={onPlace}>
      <Face unit={unit} size={56}/>
      {state === "ready" && <span className="tb-edit-on" role="img" aria-label={say.ready}><Sign id="check" size={13} stroke={3.4}/></span>}
    </ToolButton>
    <div className="tb-recruit-line">
      <span className="tb-recruit-place" data-done={placed || undefined} role="img" aria-label={placed ? say.placed : say.notPlaced} data-hint={placed ? say.placed : say.notPlaced}><Sign id={placed ? "pin-done" : "pin"} size={21}/></span>
      {editing ? <TotalField label={say.writeFor(name)} total={total} onSave={onTotal} onClose={() => setEditing(false)}/>
        : total !== undefined ? <span className="tb-recruit-total" role="img" aria-label={say.initiative(total)}>{d20 !== undefined && <RolledDie face={{ d: 20, v: d20 }}/>}<b>{total}</b></span>
        : <ToolButton data-part="roll" sign="dice" signSize={22} hint={say.roll} label={say.rollFor(name)} blocked={blocked} onClick={onRoll}/>}
      {!editing && <ToolButton ref={pencil} data-part="write" sign="edit" signSize={16} hint={say.write} label={say.writeFor(name)} blocked={blocked} onClick={() => setEditing(true)}/>}
    </div>
    {seat && <small data-hint={seat}>{seat}</small>}
  </div>;
}

export function MusterPanel({ heroes, placing, onPlace, onRoll, onTotal, onCancel, onStart, blocked, className, ...props }: Section & {
  heroes: readonly Recruit[]; placing?: string; onPlace(id: string | null): void; onRoll(id: string): void; onTotal(id: string, total: number): void; onCancel(): void;
  /** force: do not wait for the others. */ onStart(force: boolean): void; blocked?: string;
}) {
  const say = useTableLabels().edit, late = heroes.filter(({ state }) => state !== "ready").length;
  return <section aria-label={say.muster} {...props} className={classes("tb-muster", className)}>
    <div className="tb-muster-row">
      {heroes.map(unit => <RecruitCard key={unit.id} unit={unit} placing={placing === unit.id} blocked={blocked}
        onPlace={() => onPlace(placing === unit.id ? null : unit.id)} onRoll={() => onRoll(unit.id)} onTotal={total => onTotal(unit.id, total)}/>)}
    </div>
    <TwoStep data-part="cancel" sign="close" hint={say.cancelMuster} ask={say.cancelAsk} blocked={blocked} onConfirm={onCancel}/>
    {/* Both captions are here, the style sheet leaves the one that answers the next press. */}
    {late ? <TwoStep key="wait" answers className="tb-muster-start" data-part="start" hint={say.waiting(late)} ask={say.forceAsk} blocked={blocked} onConfirm={() => onStart(true)}>
        <span className="tb-muster-wait"><Sign id="hourglass" size={20}/>{say.waiting(late)}</span><span className="tb-muster-force"><Sign id="play" size={20}/>{say.force}</span></TwoStep>
      : <ToolButton key="start" className="tb-muster-start" data-part="start" variant="primary" sign="play" hint={say.start} blocked={blocked} onClick={() => onStart(false)}>{say.start}</ToolButton>}
  </section>;
}

// ── A request for a check ──

export function AskCheck({ heroes, skills, onAsk, onClose, className, onKeyDown, ...props }: Section & {
  heroes: readonly FaceView[]; skills: readonly { id: string; name: string; group?: string }[];
  onAsk(ask: { heroes: string[]; skill: string; dc: number | null; secret: boolean }): void; onClose(): void;
}) {
  const say = useTableLabels().edit, { close, difficultyShort } = useLabels();
  // Those left out are remembered: a hero who joins later is asked like everyone else.
  const [out, setOut] = useState<readonly string[]>([]), [dc, setDc] = useState(0), [secret, setSecret] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const opener = document.activeElement, panel = title.current!.closest("section")!;
    title.current!.focus({ preventScroll: true });
    return () => {
      const free = document.activeElement === document.body || panel.contains(document.activeElement);
      if (free && opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const chosen = heroes.filter(({ id }) => !out.includes(id)).map(({ id }) => id);
  const groups = [...new Set(skills.map(({ group }) => group))];
  function difficulty(next: number) {
    // Nothing lies between "no difficulty" and 5. The first step up offers the middle one.
    setDc(next >= 5 ? next : next < dc ? 0 : next === 1 ? 10 : 5);
  }
  function key(event: KeyboardEvent<HTMLElement>) {
    onKeyDown?.(event);
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }
  return <section aria-label={say.ask} {...props} className={classes("tb-ask", className)} onKeyDown={key}>
    <header><h3 ref={title} tabIndex={-1}>{say.ask}</h3><ToolButton data-part="close" sign="close" hint={close} onClick={onClose}/></header>
    <div className="tb-ask-who" role="group" aria-label={say.askWhom}>
      {heroes.map(unit => {
        const on = chosen.includes(unit.id);
        return <ToolButton key={unit.id} className="tb-edit-who" data-id={unit.id} hint={fullName(unit)} label={fullName(unit)} pressed={on} onClick={() => setOut(on ? [...out, unit.id] : out.filter(id => id !== unit.id))}>
          <Face unit={unit} size={44}/>{on && <span className="tb-edit-on"><Sign id="check" size={11} stroke={3.4}/></span>}</ToolButton>;
      })}
    </div>
    <div className="tb-ask-how">
      <Stepper data-part="dc" label={say.dc} value={dc} min={0} max={30} show={dc ? difficultyShort + " " + dc : say.noDc} onChange={difficulty}/>
      <Switch data-part="secret" on={secret} onChange={setSecret}>{say.secret}</Switch>
    </div>
    <div className="tb-ask-skills">
      {groups.map((group, i) => <div key={group ?? i} role="group" aria-label={group}>
        {group && <small aria-hidden="true">{group}</small>}
        <div>{skills.filter(skill => skill.group === group).map(({ id, name }) => <ToolButton key={id} className="tb-skill" data-id={id} hint={name} blocked={chosen.length ? undefined : say.nobody}
          onClick={() => { onAsk({ heroes: chosen, skill: id, dc: dc || null, secret }); onClose(); }}>{name}</ToolButton>)}</div>
      </div>)}
    </div>
  </section>;
}

// ── What the game master decides ──

export interface Decision {
  id: string; who: FaceView; title: string; art?: string; price?: Price; effects?: readonly EffectPart[]; facts?: FactList; note?: string;
  /** Who has caused it: the face stands before the owner of the decision. */ by?: FaceView;
  /** unseen: a complete phrase, why the players do not see this one. */ targets: readonly (FaceView & { unseen?: string })[];
  /** A complete phrase: what the players do not learn. word stands beside the crossed eye when the sign alone is not enough. */ hidden?: { hint: string; word?: string };
  /** The table leaves it to the game master. */ manual?: boolean;
  /** Complete phrases of two or three words. */ warnings?: readonly string[];
  /** The second level: whole paragraphs under the title, opened and closed by one press. */ details?: readonly string[];
  /** The moment it appeared, on the same clock as now. */ since: number;
  /** price: what this answer takes, drawn on the button. */
  choices: readonly { id: string; name: string; tone?: "yes" | "no"; price?: Price; /** The players do not learn of this one, a complete phrase. */ hidden?: string }[];
}

export function DecisionQueue({ items, now, onChoose, onOpen, className, ...props }: Section & {
  items: readonly Decision[]; now?: number; onChoose(item: string, choice: string): void; onOpen?(item: string): void;
}) {
  const say = useTableLabels().edit;
  const [reading, setReading] = useState<string>(), [told, tell] = useState<string>();
  const list = [...items].sort((a, b) => a.since - b.since), open = list.find(({ id }) => id === reading) ?? list[0];
  // The one on top is being read as well: whatever comes later must not replace it.
  if (open?.id !== reading) setReading(open?.id);
  if (!open) return null;
  return <section aria-label={say.decisions} {...props} className={classes("tb-decisions", className)}>
    <header><h3>{say.decisions}</h3><b data-part="count" aria-live="polite">{list.length}</b></header>
    <ol>{list.map(item => {
      const { id, who, title, art, by, targets, price, effects, facts, note, hidden, manual, warnings = [], details = [], since, choices } = item;
      const waited = now !== undefined && <time>{say.waited(Math.max(0, Math.floor((now - since) / 1000)))}</time>;
      const faces = <>{by && <span className="tb-decision-by" role="img" aria-label={say.causedBy(fullName(by))} data-hint={say.causedBy(fullName(by))}><Face unit={by} size={28}/><Sign id="right" size={14} stroke={2.6}/></span>}
        <Face unit={who} size={34} named/>{art && <Art art={art} size={30}/>}</>;
      const words = <span className="tb-decision-title"><b>{title}</b><small>{fullName(who)}</small></span>, head = <>{faces}{words}</>;
      const read = details.length > 0, telling = read && told === id, toggle = () => tell(telling ? undefined : id);
      if (item !== open) return <li key={id} data-id={id}><Button className="tb-decision-row" expanded={false} onClick={() => setReading(id)}>{head}{waited}</Button></li>;
      return <li key={id} data-id={id} data-open="">
        <div className="tb-decision-head">{faces}{read ? <Button className="tb-decision-read" expanded={telling} onClick={toggle} onLongPress={toggle}>{words}</Button> : words}{waited}
          {(read || onOpen) && <ToolButton data-part="info" sign={telling ? "close" : "info"} signSize={18} hint={say.about(title)} expanded={read ? telling : undefined} onClick={read ? toggle : () => onOpen!(id)}/>}</div>
        {telling && <div className="tb-decision-about" data-part="details">{details.map(text => <p key={text}>{text}</p>)}</div>}
        {warnings.map(text => <span key={text} className="tb-warn" data-part="warning"><Sign id="alert" size={17}/>{text}</span>)}
        {(manual || hidden || price !== undefined || visibleFacts(facts).length > 0) && <div className="tb-decision-facts">
          {manual && <span className="tb-by-hand" data-part="manual"><Sign id="hand" size={17}/>{say.manual}</span>}<MechanicPrice value={price}/><Facts items={facts}/>
          {hidden && <span className="tb-unseen" data-part="hidden" role="img" aria-label={hidden.hint} data-hint={hidden.hint}><Sign id="eye-off" size={18}/>{hidden.word}</span>}</div>}
        {!!effects?.length && <EffectsPreview parts={effects} mode={effects.some(({ total }) => total !== undefined) ? "result" : "row"}/>}
        {targets.length > 0 && <div className="tb-decision-targets" role="group" aria-label={say.targets}><Sign id="target" size={18}/>
          {targets.map(({ unseen, ...unit }) => <span key={unit.id} data-hint={unseen ? fullName(unit) + ". " + unseen : fullName(unit)}><Face unit={unit} size={30} named/>
            {unseen && <span className="tb-unseen" data-part="unseen" role="img" aria-label={unseen}><Sign id="eye-off" size={13} stroke={2.6}/></span>}</span>)}</div>}
        {note && <p>{note}</p>}
        <div className="tb-decision-choices">{choices.map(choice => <Button key={choice.id} data-id={choice.id} data-tone={choice.tone} variant={choice.tone === "yes" ? "primary" : "secondary"}
          // The next decision takes this place: the second half of a double click is not an answer to it.
          onClick={event => { if (event.detail < 2) onChoose(id, choice.id); }}>{choice.tone && <Sign id={choice.tone === "yes" ? "check" : "close"} size={18}/>}{choice.name}{choice.hidden && <span className="tb-unseen" role="img" aria-label={choice.hidden} data-hint={choice.hidden}><Sign id="eye-off" size={16}/></span>}<MechanicPrice value={choice.price}/></Button>)}</div>
      </li>;
    })}</ol>
  </section>;
}
