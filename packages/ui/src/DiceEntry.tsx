// The player's own dice: what fell on every die, or a ready total.
// Bounds, rerolls and sums come from Core through `rules`, here is only what has been entered.
import type { PlanDie, RollInput, RollPlan } from "@garizs/dnd-core/mechanic";
import { formatDice } from "@garizs/dnd-core/notation";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { Art } from "./Art.js";
import { Button, IconButton } from "./Button.js";
import { damageColor, damageId } from "./damage.js";
import { damageLabel } from "./DamageType.js";
import { useLabels } from "./labels.js";
import { SystemMessage } from "./Notice.js";
import { TableButton } from "./Offline.js";
import type { DiceMode, PastRoll } from "./play.js";
import { shapeFor } from "./RolledDice.js";
import { Screen } from "./Screen.js";
import type { SystemSymbolId } from "./symbols.js";
import { SystemSymbol } from "./SystemSymbol.js";

/** The rules come from the host: the package itself does not calculate. The host passes `import * as rules from "@garizs/dnd-core/plan"`. */
export type DiceRules = Pick<typeof import("@garizs/dnd-core/plan"), "nextDie" | "markedFaces" | "rollBounds" | "resolveRoll">;

interface EntryProps {
  plan: RollPlan; mode: "hand" | "self"; rules: DiceRules; art?: string;
  onSubmit(input: RollInput): void;
  /** "Let the table roll" */
  onTable(): void;
  /** Esc and Back hide the window. Nothing is answered and nothing is spent. */
  onClose(): void;
  /** The answer is on its way. */
  pending?: boolean;
  /** A refusal of the server, a ready phrase. */
  error?: string | null;
  /** Put away for a moment, the window remembers what has been entered. */
  open?: boolean;
  /** What has just been rolled. This window has come over it before it could be read. */
  past?: PastRoll;
}

/** over: a digit more than the longest possible number was pressed, so the number on the screen is not what was meant. */
type Part = { faces: (number | undefined)[]; text: string; bySum: boolean; over?: boolean };
/** at is the position of a die in its part, SUM is the field of a number. */
type Place = { part: number; at: number };
/** typing: the next digit continues the value of the place instead of replacing it. */
type Entered = { parts: Part[]; place: Place; typing: boolean; natural?: number };
type Cell = { die: PlanDie; at: number; again: boolean };
type Pile = { source?: string; again: boolean; cells: Cell[] };

const SUM = -1;
/** More dice than this in one part are entered as a sum at once. */
const MANY = 6;

const numberOf = (text: string) => /\d/.test(text) ? Number(text) || 0 : undefined;
const minus = (value: string | number) => String(value).replace("-", "−");

function diceText(dice: readonly PlanDie[], flat = 0) {
  const terms: { n: number; d: number }[] = [];
  for (const { d, negative } of dice) {
    const last = terms.at(-1), one = negative ? -1 : 1;
    if (last?.d === d && Math.sign(last.n) === one) last.n += one;
    else terms.push({ n: one, d });
  }
  return formatDice({ dice: terms, flat });
}

/** The dice of a part in the order of Core: first its own, then the rerolls, one at a time. */
function cellsOf(rules: DiceRules, alone: RollPlan, faces: Part["faces"]): Cell[] {
  const cells = alone.groups[0].dice.map((die, at): Cell => ({ die, at, again: false })), known: number[] = [];
  for (const { at } of cells) {
    const face = faces[at];
    if (face === undefined) return cells;
    known.push(face);
  }
  for (let next = rules.nextDie(alone, known); next; next = rules.nextDie(alone, known)) {
    const at = known.length, face = faces[at];
    cells.push({ die: next.die, at, again: true });
    if (face === undefined) break;
    known.push(face);
  }
  return cells;
}

/** Dice of one source stand together. A part of a flat bonus alone still has one pile, without dice. */
function pilesOf(cells: readonly Cell[]): Pile[] {
  const piles: Pile[] = [];
  for (const cell of cells) {
    const last = piles.at(-1), { source } = cell.die;
    const same = last?.source === source && last?.again === cell.again && (!cell.again || last.cells[0].die.d === cell.die.d);
    if (last && same) last.cells.push(cell);
    else piles.push({ source, again: cell.again, cells: [cell] });
  }
  return piles.length ? piles : [{ again: false, cells: [] }];
}

/** Each part is asked about on its own, so that a mistake is shown where it was made. */
const apart = (plan: RollPlan) => plan.groups.map((group, i): RollPlan => ({ ...plan, kind: i ? "damage" : plan.kind, groups: [group] }));
/** The next place without a value, then the first of all. */
function emptyPlace(rules: DiceRules, alone: readonly RollPlan[], parts: readonly Part[], from: Place) {
  const empty = parts.flatMap((part, i): Place[] => part.bySum ? numberOf(part.text) === undefined ? [{ part: i, at: SUM }] : []
    : cellsOf(rules, alone[i], part.faces).filter(({ at }) => part.faces[at] === undefined).map(({ at }) => ({ part: i, at })));
  return empty.find(p => p.part > from.part || p.part === from.part && p.at > from.at) ?? empty[0];
}
function begin({ plan, mode, rules }: Pick<EntryProps, "plan" | "mode" | "rules">): Entered {
  const self = mode === "self", start = { part: 0, at: SUM };
  const parts = plan.groups.map(({ dice, flat }): Part => ({
    faces: [], text: self && !dice.length ? String(flat) : "", bySum: self || plan.kind === "damage" && dice.length > MANY,
  }));
  return { parts, place: emptyPlace(rules, apart(plan), parts, start) ?? start, typing: false };
}

/** Beside the button, where neither the places of the dice nor the keys are ever covered. */
function Past({ label, signs }: PastRoll) {
  const say = useLabels();
  return <section className="ui-dice-past" data-part="past-roll" aria-label={say.justNow + ". " + label} data-scroll="">
    <small>{say.justNow}</small>
    <strong>{label}</strong>
    {signs.map((sign, i) => {
      if (!("amount" in sign)) return <span key={i} data-ok={sign.good}>
        {sign.total !== undefined && <b>{minus(sign.total)}</b>}
        <span>{sign.text ?? (sign.outcome && say.outcome[sign.outcome])}</span>
      </span>;
      const { amount, tone } = sign, type = tone === "damage" ? damageId(sign.type ?? "") : undefined;
      const name = tone === "heal" ? say.healing : tone === "temp" ? say.temporary : type && say.damage(type);
      return <span key={i} data-tone={tone} role="img" aria-label={(name ? name + " " : "") + amount} style={type && { color: damageColor(type) }}>
        {type && <Art art={"damage:" + type} size={20}/>}<b>{tone !== "damage" ? "+" : amount ? "−" : ""}{amount}</b>
      </span>;
    })}
  </section>;
}

function Entry({ plan, mode, rules, art, onSubmit, onTable, onClose, pending, error, past, entered, enter }: EntryProps & {
  entered: Entered; enter(next: Entered): void;
}) {
  const say = useLabels(), self = mode === "self", alone = useMemo(() => apart(plan), [plan]);
  // With other dice beside the d20 the total does not show its face. Core says when it has to be named.
  const asksFace = useMemo(() => {
    if (!self) return false;
    const answer = rules.resolveRoll(plan, { by: "self", totals: rules.rollBounds(plan).groups.map(([from]) => from) });
    return !answer.ok && answer.error === "natural";
  }, [plan, self, rules]);

  const { parts, place, typing, natural } = entered, nextEmpty = (all: readonly Part[], from: Place) => emptyPlace(rules, alone, all, from);
  /** What can be entered as a number: with bonuses for a ready total, without them for a sum of dice. */
  function limits(i: number) {
    const [from, to] = rules.rollBounds(plan, self ? natural : undefined).groups[i], { flat } = plan.groups[i];
    return self ? [from, to] as const : [from - flat, to - flat] as const;
  }
  const longest = (i: number) => Math.max(...limits(i).map(n => String(Math.abs(n)).length));
  function read(part: Part, i: number) {
    const cells = cellsOf(rules, alone[i], part.bySum ? [] : part.faces), faces = cells.map(({ at }) => part.faces[at]), amount = numberOf(part.text);
    const input: RollInput | undefined = !part.bySum ? faces.includes(undefined) ? undefined : { by: "hand", faces: faces as number[] }
      : amount === undefined ? undefined : self ? { by: "self", totals: [amount], natural } : { by: "hand", sums: [amount] };
    const answer = input && rules.resolveRoll(alone[i], input), refusal = answer && !answer.ok ? answer.error : undefined;
    return {
      cells, faces: faces as number[], result: answer?.ok && !part.over ? answer.result : undefined,
      wrong: !!part.over || refusal === "range", wantsFace: refusal === "natural",
      // The first digit of a longer number is not a mistake yet.
      early: !part.over && typing && i === place.part && amount !== undefined && amount < limits(i)[0] && part.text.length < longest(i),
    };
  }

  const views = parts.map(read), results = views.map(v => v.result!), whole = views.every(v => v.result);
  const input: RollInput | undefined = !whole ? undefined
    : self ? { by: "self", totals: results.map(r => r.total), ...(natural === undefined ? {} : { natural }) }
    : parts.some(p => p.bySum) ? { by: "hand", sums: results.map((r, i) => r.groups[0] - plan.groups[i].flat) }
    : { by: "hand", faces: views.flatMap(v => v.faces) };
  const answer = input && rules.resolveRoll(plan, input), total = answer?.ok ? answer.result.total : undefined;

  const now = parts[place.part], die = now.bySum ? undefined : views[place.part].cells.find(c => c.at === place.at)?.die;
  const wrong = views[place.part].wrong ? place.part : views.findIndex(v => v.wrong);
  const hint = wrong < 0 ? error : self ? say.rangeOwn(...limits(wrong)) : say.rangeOnDice(diceText(plan.groups[wrong].dice), ...limits(wrong));

  // A finger or a mouse leaves the focus on the place itself, so Enter means "done" and Tab goes on from there.
  // A key pressed from the keyboard or by a screen reader keeps it, unless the key is gone with the previous die.
  const root = useRef<HTMLDivElement>(null), current = useRef<HTMLButtonElement>(null), follow = useRef(true);
  useEffect(() => {
    if (follow.current || !root.current?.contains(document.activeElement)) current.current?.focus();
  }, [entered, pending]);
  const byPointer = (e: MouseEvent) => { follow.current = e.detail > 0; };

  function go(to: Place) {
    if (pending || to.part === place.part && to.at === place.at) return;
    follow.current = true;
    enter({ ...entered, place: to, typing: false });
  }
  const goEmpty = () => go(nextEmpty(parts, place) ?? place);
  /** Writes the current part. Unless the value may go on, the cursor moves to the next empty place. */
  function write(values: Partial<Part>, goesOn: boolean) {
    const next = parts.map((part, i) => i === place.part ? { ...part, ...values } : part);
    const to = goesOn ? undefined : nextEmpty(next, place);
    // A finished number at the last place still remembers its digits: one more is a mistake, not a new number.
    enter({ ...entered, parts: next, place: to ?? place, typing: goesOn || !to && now.bySum });
  }
  function setFace(face: number | undefined, goesOn: boolean) {
    // Another face of a die of the part itself asks for the rerolls anew.
    const own = plan.groups[place.part].dice.length, faces = place.at < own && now.faces[place.at] !== face ? now.faces.slice(0, own) : [...now.faces];
    faces[place.at] = face;
    write({ faces }, goesOn);
  }
  function digit(key: string) {
    if (die) {
      const face = Number((typing ? now.faces[place.at] ?? "" : "") + key);
      if (face >= 1 && face <= die.d) setFace(face, face * 10 <= die.d);
    } else if (now.bySum) {
      const text = ((typing ? now.text : "") + key).replace(/^(-?)0+(?=\d)/, "$1"), length = text.replace("-", "").length;
      if (length > longest(place.part)) write({ over: true }, true);
      else write({ text, over: false }, length < longest(place.part) || !read({ ...now, text, over: false }, place.part).result);
    }
  }
  function erase() {
    if (now.bySum) write(now.over ? { over: false } : { text: now.text.slice(0, -1) }, true);
    else if (now.faces[place.at] !== undefined) setFace(undefined, true);
    else {
      const places = views.flatMap((v, i) => parts[i].bySum ? [{ part: i, at: SUM }] : v.cells.map(({ at }) => ({ part: i, at })));
      go(places[places.findIndex(p => p.part === place.part && p.at === place.at) - 1] ?? place);
    }
  }
  const sign = () => write({ text: now.text.startsWith("-") ? now.text.slice(1) : "-" + now.text }, true);
  function change(i: number) {
    const next = parts.map((part, k) => k === i ? { ...part, bySum: !part.bySum } : part), first = { part: i, at: next[i].bySum ? SUM : 0 };
    const to = next[i].bySum ? undefined : nextEmpty(next, { part: i, at: SUM });
    follow.current = true;
    enter({ ...entered, parts: next, place: to?.part === i ? to : first, typing: false });
  }
  function submit() { if (!pending && input && total !== undefined) onSubmit(input); }

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Every other button answers Enter itself.
    const ours = !(e.target instanceof Element) || !e.target.closest("button:not([data-slot])");
    if (/^\d$/.test(e.key)) { if (pending) return; follow.current = true; digit(e.key); }
    else if (e.key === "Backspace") { if (pending) return; follow.current = true; erase(); }
    else if (e.key === "Enter" && ours) { if (e.repeat) return; if (total === undefined) goEmpty(); else submit(); }
    else return;
    e.preventDefault();
  }

  const key = (name: string, press: () => void) => ({ "data-digit": name, className: "ui-dice-key", disabled: pending,
    onClick: (e: MouseEvent) => { byPointer(e); press(); } });
  // Up to twenty faces have a key each. A larger die is typed.
  const faceKeys = die && die.d <= 20 ? die.d : 0;
  return <div ref={root} className="ui-dice" tabIndex={-1} data-dice-entry={mode} onKeyDown={onKeyDown}>
    <header className="ui-dice-head">
      {art && <Art art={art} size={38}/>}
      <h2>{plan.label}</h2>
      {plan.kind !== "damage" && plan.mode !== "normal" && <b data-mode={plan.mode}>{plan.mode === "advantage" ? say.pairBest : say.pairWorst}</b>}
      {plan.crit && <b data-mode="crit">{say.critDice}</b>}
      <Button className="ui-dice-table" data-by-table="" data-line="" disabled={pending} onClick={onTable}><SystemSymbol id="system:dice-5" size={20}/>{say.byTable}</Button>
      <IconButton className="ghost" label={say.close} onClick={onClose}><SystemSymbol id="system:x" size={22}/></IconButton>
    </header>

    <div className="ui-dice-heaps" data-scroll="">
      {plan.groups.map(({ type, label, flat, dice }, i) => {
        const part = parts[i], { cells, result, wrong, early } = views[i], here = i === place.part;
        const captions = pilesOf(cells), dropped = result?.dropped ?? [];
        return <div key={i} className="ui-dice-heap" data-heap={i} data-now={here || undefined} role="group"
          aria-label={(type ? damageLabel(type, say) : label) + ". " + diceText(dice)}
          style={type && { "--ui-dice-ink": damageColor(type) } as CSSProperties}>
          <div className="ui-dice-piles">
            {captions.map(({ source, again, cells: own }, k) => <div key={k} className="ui-dice-pile">
              <div className="ui-dice-need">
                {!k && type && <Art art={"damage:" + type} size={24}/>}
                {again ? <small data-again="">{say.rerollDie(own[0].die.d)}</small> : <>
                  {source && <small>{source}</small>}
                  <strong data-line="">{diceText(own.map(c => c.die), k || self ? 0 : flat)}</strong>
                </>}
                {!k && !self && plan.kind === "damage" && dice.length > 0 && <IconButton className="ui-dice-way" data-by-sum=""
                  label={part.bySum ? say.enterFaces : say.enterSum} pressed={part.bySum} disabled={pending} onClick={() => change(i)}>
                  <SystemSymbol id="system:sum" size={20}/></IconButton>}
              </div>
              {!part.bySum && own.length > 0 && <div className="ui-dice-cells">{own.map(({ die: { d, negative }, at }) => {
                const face = part.faces[at], text = (negative ? "−" : "") + face, chosen = here && at === place.at, off = dropped.includes(at);
                return <Button key={at} ref={chosen ? current : undefined} className="ui-dice-cell" data-slot={at} data-set={face !== undefined || undefined}
                  data-off={off || undefined} aria-current={chosen || undefined} aria-description={off ? say.dropped : undefined}
                  aria-label={face === undefined ? say.dieEmpty(d) : say.face(d, text)} onFocus={() => go({ part: i, at })} onClick={() => go({ part: i, at })}>
                  <svg viewBox="0 0 100 100" aria-hidden="true"><path d={shapeFor(d).outline}/></svg><b>{face === undefined ? "?" : text}</b>
                </Button>;
              })}</div>}
            </div>)}
            {!part.bySum && result && cells.length > (flat ? 0 : 1) && <em data-sum="" data-line="">= {minus(result.total)}</em>}
          </div>
          {part.bySum && <div className="ui-dice-cells">
            <Button ref={here ? current : undefined} className="ui-dice-field" data-slot="sum" data-set={!!part.text || undefined} data-wrong={wrong || undefined}
              data-early={early || undefined} aria-current={here || undefined} aria-label={(self ? say.ownTotal : say.sumOfDice) + ": " + (minus(part.text) || "?")}
              onFocus={() => go({ part: i, at: SUM })} onClick={() => go({ part: i, at: SUM })}>{minus(part.text) || "?"}</Button>
            {!self && result && flat !== 0 ? <em data-sum="" data-line="">= {minus(result.total)}</em> : <small>{self ? say.ownTotal : say.sumOfDice}</small>}
          </div>}
        </div>;
      })}
    </div>

    <div className="ui-dice-keys">
      {faceKeys > 0 && <div className="ui-dice-faces" data-sides={faceKeys} role="group" aria-label={say.faceOn(faceKeys)}>
        {Array.from({ length: faceKeys }, (_, i) => i + 1).map(face => <Button key={face} className="ui-dice-key" data-face-key={face}
          pressed={now.faces[place.at] === face} disabled={pending} onClick={e => { byPointer(e); setFace(face, false); }}>{face}</Button>)}
      </div>}
      {!faceKeys && (die || now.bySum) && <div className="ui-dice-digits" role="group" aria-label={die ? say.faceOn(die.d) : self ? say.ownTotal : say.sumOfDice}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map(n => <Button key={n} {...key(n, () => digit(n))}>{n}</Button>)}
        {now.bySum && limits(place.part)[0] < 0 && <Button {...key("-", sign)}>−</Button>}
        <Button {...key("erase", erase)} aria-label={say.erase}><SystemSymbol id="system:backspace" size={22}/></Button>
      </div>}
      {asksFace && <div className="ui-dice-naturals" role="group" aria-label={say.faceOn(20)} data-wanted={views[0].wantsFace || undefined}>
        {[...rules.markedFaces(plan), 0].map(face => <Button key={face} className="ui-dice-key" data-natural={face} pressed={natural === face} disabled={pending}
          onClick={e => { byPointer(e); enter({ ...entered, natural: face }); }}>{face ? say.naturalWas(face) : say.naturalOther}</Button>)}
      </div>}
    </div>

    <div className="ui-dice-side">
      {past && <Past {...past}/>}
      {hint && <SystemMessage role="alert" className="ui-dice-hint" data-early={wrong >= 0 && views[wrong].early || undefined}>{hint}</SystemMessage>}
      <Button className="ui-dice-done" data-done="" pending={pending} disabled={total === undefined}
        aria-label={total === undefined ? say.enterAll : say.doneWith(total)} onClick={submit}>
        <b>{total === undefined ? "…" : minus(total)}</b><span>{say.done}</span>
      </Button>
    </div>
  </div>;
}

/** A window over the fight or over the sheet. On the screen are exactly the dice to be taken. */
export function DiceEntry(props: EntryProps) {
  const say = useLabels(), { plan, mode, open = true } = props;
  // Another plan is another roll and starts from nothing. The same plan drawn again keeps what was entered, also while
  // the window is closed: a closed Screen has no content, so everything entered lives here.
  const [known, know] = useState(() => ({ plan, mode, roll: 0, entered: begin(props) }));
  if (known.plan !== plan || known.mode !== mode) know({ plan, mode, roll: known.roll + 1, entered: begin(props) });
  return <Screen open={open} label={say.ownDice(plan.label)} className="ui-dice-screen" onClose={props.onClose}>
    <Entry key={known.roll} {...props} entered={known.entered} enter={entered => know({ ...known, entered })}/>
  </Screen>;
}

const WAYS: readonly [DiceMode, SystemSymbolId][] = [["table", "system:dice-5"], ["hand", "system:hand-stop"], ["self", "system:math"]];
/** Who rolls and who counts: a personal setting. */
export function DiceModeChoice({ mode, onChange, testIds }: {
  mode: DiceMode; onChange(mode: DiceMode): void; testIds?: Partial<Record<DiceMode, string>>;
}) {
  const say = useLabels();
  return <div className="ui-dice-modes" role="group" aria-label={say.diceModes}>
    {WAYS.map(([way, symbol]) => <TableButton key={way} data-dice-mode={way} data-testid={testIds?.[way]} pressed={way === mode}
      onClick={() => { if (way !== mode) onChange(way); }}>
      <SystemSymbol id={symbol} size={26} stroke={1.6}/><b>{say.diceMode[way]}</b><small>{say.diceModeAbout[way]}</small>
    </TableButton>)}
  </div>;
}
