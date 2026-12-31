import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { formatMod } from "@garizs/dnd-core/notation";
import { Art } from "../Art.js";
import { Modifier } from "../Dice.js";
import { Disclosure } from "../Disclosure.js";
import { MechanicRow } from "../Mechanics.js";
import { TextField } from "../Fields.js";
import type { EffectPart, FactList, Price } from "../model.js";
import { RulesText } from "../RulesText.js";
import { Face, HpBar, type Extra } from "./base.js";
import { TableWindow, ToolButton } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { FaceView, Health, MarkView } from "./model.js";
import { Sign } from "./Sign.js";

export type RevealPart = "name" | "portrait" | "ac" | "hp" | "wound" | "defence" | "stats" | "acts" | "traits" | "conditions";
export interface StatBlockView extends FaceView {
  /** Size, type and danger in one ready phrase. */
  about?: string;
  /** Nobody has told it: a hero without a sheet. */
  ac?: number;
  health: Health;
  speeds: readonly { name?: string; feet: number }[];
  scores: readonly { id: string; name: string; score?: number; save: number; own?: boolean }[];
  senses?: readonly string[];
  languages?: string;
  skills?: readonly { name: string; bonus: number; own?: boolean }[];
  /** Other numbers the game master has replaced, ready phrases. */
  numbers?: readonly string[];
  /** The hit points are the game master's own number. */
  ownHealth?: boolean;
  conditions?: readonly MarkView[];
  guards?: readonly { art: string; name: string; how: "immune" | "resist" | "weak" }[];
  /** What the badges cannot say: a condition of the defence, states. */
  guard?: string;
  acts: readonly {
    id: string; title: string; art: string; effects?: readonly EffectPart[]; facts?: FactList; price?: Price; own?: boolean; group?: "reaction" | "legendary" | "lair";
    /** The table does not play all of it: the sign of the book, and these words as its name. */ book?: string;
  }[];
  traits: readonly { name: string; text: string; book?: string }[];
  /** How many abilities the table does not play by itself. */
  manual?: number;
  /** Note of the game master. */
  note?: string;
  source?: { title: string; text: string };
}
/** Words of the game master among the states. onWords gets them trimmed, the field keeps them until they come back as the value. */
export interface WordsView { value: string; limit: number; onWords(text: string): void }
export interface RevealProps { reveal: Readonly<Partial<Record<RevealPart, boolean>>>; onReveal(part: RevealPart, on: boolean): void; words?: WordsView }

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
/** Short signs of a defence, the word is in the name. */
export const guardMark = { immune: "0", resist: "½", weak: "×2" } as const;
const groups = [undefined, "reaction", "legendary", "lair"] as const;

/** Without onReveal there is nothing to decide, so there is no eye. */
function Eye({ part, reveal, onReveal }: { part: RevealPart } & Partial<RevealProps>) {
  const say = useTableLabels().mob;
  if (!onReveal) return null;
  const on = !!reveal?.[part];
  return <ToolButton className="tb-stat-eye" data-part={"reveal-" + part} pressed={on} sign={on ? "eye" : "eye-off"} signSize={17} hint={part === "conditions" ? say.revealConditions(on) : say.reveal(say.part[part], on)} label={say.reveal(say.part[part], on)} onClick={() => onReveal(part, !on)}/>;
}

/** Whatever is left to the game master has the sign of the book. */
const ByBook = ({ why }: { why: string }) => <span className="tb-stat-book" data-part="book" role="img" aria-label={why} data-hint={why}><Sign id="book" size={16}/></span>;

function Part({ id, title, compact, eye, children }: { id: string; title: string; compact?: boolean; eye?: ReactNode; children: ReactNode }) {
  return <section className="tb-stat-part" data-part={id} aria-label={title}>
    {!compact && <h3><span>{title}</span>{eye}</h3>}
    {children}
  </section>;
}

/** Writes the words down on Enter or when the field is left, Escape drops them. Words that were not taken stay in the field and say so. */
function WordsField({ value, limit, onWords }: WordsView) {
  const say = useTableLabels().mob;
  const [draft, setDraft] = useState<string>(), [writing, write] = useState(false), dropped = useRef(false);
  // The answer has come: from here on the field shows what is written down.
  if (draft !== undefined && !writing && draft.trim() === value) setDraft(undefined);
  return <div className="tb-stat-words">
    <TextField data-part="words" data-esc="" aria-label={say.words} placeholder={say.words} data-hint={writing ? undefined : say.wordsHint(value)} autoComplete="off" maxLength={limit} value={draft ?? value}
      onFocus={() => write(true)} onValueChange={text => setDraft(text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " "))}
      onKeyDown={event => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        dropped.current = event.key === "Escape";
        event.currentTarget.blur();
      }}
      onBlur={() => {
        const next = draft?.trim();
        write(false);
        if (dropped.current) setDraft(undefined);
        else if (next !== undefined && next !== value) onWords(next);
        dropped.current = false;
      }}/>
    {/* On the same line: a press on what is below must not miss because of it. */}
    {draft !== undefined && !writing && <small role="status">{say.wordsKept}</small>}
  </div>;
}

/** The window shows the name and the portrait by itself. */
function Block({ view, compact, bare, reveal, onReveal, words }: { view: StatBlockView; compact?: boolean; bare?: boolean } & Partial<RevealProps>) {
  const labels = useTableLabels(), say = labels.mob;
  const { scores, senses, languages, skills, numbers, conditions, guards, guard, acts, traits, manual, note, source } = view;
  const eye = (part: RevealPart) => !compact && <Eye part={part} reveal={reveal} onReveal={onReveal}/>;
  const details = [
    !!senses?.length && { id: "senses", title: say.senses, text: senses.join(", ") },
    !!skills?.length && { id: "skills", title: say.skills, text: skills.map(({ name, bonus, own }) => name + " " + formatMod(bonus) + (own ? " ✎" : "")).join(", ") },
    !!numbers?.length && { id: "numbers", title: say.numbers, text: numbers.join(", ") },
    !!languages && { id: "languages", title: say.languages, text: languages },
  ].filter(line => !!line);
  const shown = groups.map(group => ({ group, list: acts.filter(act => act.group === group) })).filter(({ list }) => list.length);
  return <>
    <header className="tb-stat-head">
      {!bare && <div className="tb-stat-who">
        <Face unit={view} size={56}/>
        <div><h2>{view.name}{view.tag && " " + view.tag}</h2>{view.about && <p>{view.about}</p>}</div>
        {!compact && onReveal && <span className="tb-stat-eyes">{eye("name")}{eye("portrait")}</span>}
      </div>}
      <div className="tb-stat-vitals">
        {view.ac !== undefined && <span data-part="ac"><span role="img" aria-label={say.ac + " " + view.ac} data-hint={say.ac}><Sign id="shield" size={20}/><b>{view.ac}</b></span>{eye("ac")}</span>}
        <span data-part="health"><Sign id="heart" size={19}/><HpBar health={view.health} numbers/>{view.ownHealth && <i className="tb-stat-own" role="img" aria-label={labels.base.own} data-hint={labels.base.own}><Sign id="edit" size={13}/></i>}{eye("hp")}{eye("wound")}</span>
        {!!view.speeds.length && <span data-part="speeds" data-hint={say.speed} role="group" aria-label={say.speed}><Sign id="run" size={19}/>
          {view.speeds.map(({ name, feet }, i) => <span key={i}>{name && name + " "}<b>{say.feet(feet)}</b></span>)}</span>}
      </div>
    </header>
    {!!scores.length && <Part id="stats" title={say.part.stats} compact={compact} eye={eye("stats")}>
      <div className="tb-stat-scores">{scores.map(({ id, name, score, save, own }) => <span key={id} data-id={id} data-own={own || undefined} role="img"
        aria-label={say.score(name, score?.toString(), formatMod(save)) + (own ? ", " + labels.base.own : "")}>
        <small>{name}</small>{score !== undefined && <b>{score}</b>}<Modifier value={save}/>{own && <i><Sign id="edit" size={12}/></i>}</span>)}</div>
    </Part>}
    {!!(conditions?.length || (words && !compact)) && <Part id="conditions" title={say.part.conditions} compact={compact} eye={eye("conditions")}>
      {!!conditions?.length && <ul className="tb-stat-marks">{conditions.map(({ art, name, detail }, i) => <li key={i}><Art art={art} size={26}/><span>{name}{detail && <small>{detail}</small>}</span></li>)}</ul>}
      {words && !compact && <WordsField key={view.id} {...words}/>}
    </Part>}
    {!!details.length && <Part id="details" title={say.details} compact={compact}>
      {details.map(({ id, title, text }) => <p key={id} data-part={id}><b>{title}.</b> {text}</p>)}
    </Part>}
    {!!(guards?.length || guard) && <Part id="defence" title={say.part.defence} compact={compact} eye={eye("defence")}>
      {!!guards?.length && <div className="tb-stat-guards">{guards.map(({ art, name, how }, i) => <span key={i} data-how={how} role="img" aria-label={name + ", " + say.how[how]} data-hint={name + " · " + say.how[how]}>
        <Art art={art} size={27}/><b>{guardMark[how]}</b></span>)}</div>}
      {guard && <p>{guard}</p>}
    </Part>}
    {!!shown.length && <Part id="acts" title={say.part.acts} compact={compact} eye={eye("acts")}>
      {shown.map(({ group, list }) => <div key={group ?? ""} className="tb-stat-acts" data-group={group}>
        {group && <h4>{say.groups[group]}</h4>}
        <div className="game-group">{list.map(({ id, title, art, effects, facts, price, own, book }) =>
          <MechanicRow key={id} kind="action" art={art} title={own ? title + " ✎" : title} effects={effects} detail={facts} price={price} control={!!book && <ByBook why={book}/>}/>)}</div>
      </div>)}
    </Part>}
    {!!traits.length && <Part id="traits" title={say.part.traits} compact={compact} eye={eye("traits")}>
      {traits.map(({ name, text, book }, i) => <p key={i}>{book && <ByBook why={book}/>}<b>{name}.</b> {text}</p>)}
    </Part>}
    {!!manual && <p className="tb-stat-manual" data-part="manual"><Sign id="book" size={16}/>{say.byBook(manual)}</p>}
    {note && <Part id="note" title={say.note} compact={compact}><p className="tb-stat-note"><Sign id="note" size={16}/><span>{note}</span></p></Part>}
    {source && <Disclosure className="tb-stat-source" data-part="source" summary={source.title}><RulesText paras={source.text}/></Disclosure>}
  </>;
}

/** Everything the game master knows about a creature. An empty section leaves no heading. */
export function StatBlock({ view, compact, reveal, onReveal, words, className, ...props }: { view: StatBlockView; compact?: boolean } & Partial<RevealProps> & Extra) {
  const say = useTableLabels().mob;
  return <article data-id={view.id} {...props} className={classes("tb-stat", className)} data-compact={compact || undefined} aria-label={say.card(view.name)}>
    <Block view={view} compact={compact} reveal={reveal} onReveal={onReveal} words={words}/>
  </article>;
}

/** Examination by the game master. The children lie under the figure: slots, size, facing. */
export function ExamineWindow({ open, view, span = 1, onClose, onEdit, note, children, reveal, onReveal, words, className, ...props }: {
  open: boolean; view: StatBlockView; span?: number; onClose(): void; onEdit?(): void; children?: ReactNode;
  /** Whom the eyes of the card are about. */ note?: string;
} & Partial<RevealProps> & Extra) {
  const say = useTableLabels().mob;
  return <TableWindow data-id={view.id} {...props} open={open} wide className={classes("tb-examine", className)} title={view.tag ? view.name + " " + view.tag : view.name} subtitle={view.about} onClose={onClose}
    footer={onEdit && <ToolButton data-part="edit" sign="edit" hint={say.editMob} onClick={onEdit}>{say.editMob}</ToolButton>}>
    <div className="tb-examine-figure">
      <div className="tb-examine-stage" style={{ "--c": view.color } as CSSProperties}>
        <Face unit={view} size={230}/>
        {span > 1 && <small>{span} × {span}</small>}
      </div>
      {onReveal && <div className="tb-examine-eyes">{(["name", "portrait"] as const).map(part =>
        <span key={part}>{say.part[part]}<Eye part={part} reveal={reveal} onReveal={onReveal}/></span>)}</div>}
      {children && <div className="tb-examine-more">{children}</div>}
    </div>
    <div className="tb-examine-card tb-stat">{note && <p className="tb-examine-note">{note}</p>}<Block view={view} bare reveal={reveal} onReveal={onReveal} words={words}/></div>
  </TableWindow>;
}
