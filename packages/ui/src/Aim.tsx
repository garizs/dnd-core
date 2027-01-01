import { useState, type ReactNode } from "react";
import { Art } from "./Art.js";
import { Button, type ButtonProps } from "./Button.js";
import { useLabels } from "./labels.js";
import { AimPrice } from "./AimPrice.js";
import { EconomyMark } from "./Economy.js";
import { EffectsPreview, Facts, MechanicPrice } from "./Mechanics.js";
import type { EffectPart, FactList, Price, RollMode, RollView } from "./model.js";
import { SystemMessage } from "./Notice.js";
import { RollOutcome } from "./Outcomes.js";
import type { ActionTile, Hand, Mark } from "./play.js";
import { SystemSymbol } from "./SystemSymbol.js";
import { Stepper } from "./table/controls.js";

/** What the d20 is thrown with. value: the choice of the player. mode: what comes out of it and of all that helps or hinders. */
export interface AimRoll {
  value: RollMode | "secret"; mode: RollMode;
  /** Why it comes out so, a sign and two words each. */
  why?: readonly { mode: "advantage" | "disadvantage"; text: string }[];
  /** A throw without a d20 is only open or secret, and an initiative is never secret. */
  ways?: readonly (RollMode | "secret")[]; byHand?: boolean; onPick(next: RollMode | "secret"): void;
  /** The table counts the mode itself: the die shows it, and only who sees the roll is chosen. */
  counted?: true;
}
const everyWay = ["normal", "advantage", "disadvantage", "secret"] as const;

function Die({ mode, secret, size }: { mode: RollMode; secret?: boolean; size: number }) {
  return <><Art art="die:D20" size={size}/>
    {mode !== "normal" && <SystemSymbol id={mode === "advantage" ? "system:advantage" : "system:disadvantage"} size={15}/>}
    {secret && <span className="play-aim-secret"><SystemSymbol id="system:eye" size={20}/></span>}</>;
}

/** Something to be chosen before the answer: a type of damage, metamagic, what comes off. One row of buttons with words,
 * and beside the word what it spends: two ways may differ in nothing else. */
export interface AimChoice { key: string; label: string; items: readonly ActionTile[]; onPick(key: string): void;
  /** The target is chosen, so the map matters more now: only the picked one stays, a tap opens the row again. */ folded?: boolean }

const spends = ({ cost }: ActionTile) => cost !== "free" && <EconomyMark kind={cost}/>;

/** What is being aimed. The answer itself belongs to CornerActions beside the plate. */
export function AimPanel({ title, onTitle, price, effects, facts, ask, breaks, warns, count, choices, onUpcast, amount, roll, extra, head, top, note, about, hand = "right" }: {
  title: string; /** Opens the card with the whole text. */ onTitle?(): void; price?: Price; effects?: readonly EffectPart[]; facts?: FactList;
  /** A control supplied by the table, kept in the same plate when the player aims. */
  extra?: ReactNode;
  /** Beside the title: what kind of action this is going to be. */
  head?: ReactNode;
  /** A row of its own under the title, the price goes up to the title then. */
  top?: ReactNode;
  /** What is only worth knowing, quietly: "The GM decides". */
  note?: string;
  /** What is missing: "Where to?", "Nobody in reach". */
  ask?: string | null;
  /** Whom it is about. The map shows them already, so it is only read out. */
  about?: string;
  /** Two or three words before a loss: "Hits Brand". */
  warns?: readonly string[];
  /** How many are chosen, of how many. spared: whom it leaves alone, by the drawing of what allows it. */
  count?: { n: number; of?: number; label: string; art?: string; spared?: boolean };
  choices?: readonly AimChoice[];
  /** Concentration that this action would end. */
  breaks?: Mark;
  /** A tap on the price takes the next slot. */
  onUpcast?(): void;
  /** How much of the pool goes, when the player says it himself: Lay on Hands. */
  amount?: { label: string; value: number; min: number; max: number; by?: number; onChange(next: number): void };
  roll?: AimRoll;
  hand?: Hand;
}) {
  const say = useLabels(), [rolling, openRoll] = useState(false), [told, tell] = useState<string>(), [unfolded, unfold] = useState<string>(), secret = roll?.value === "secret";
  // Without a d20 there is only one thing to decide: who sees the dice.
  const seen = !!roll?.ways && !roll.counted && !roll.ways.includes("advantage");
  const sign = (mode: RollMode, hidden: boolean, size: number) => seen ? <SystemSymbol id={hidden ? "system:eye-off" : "system:eye"} size={size}/> : <Die mode={mode} secret={hidden} size={size}/>;
  const name = <h2>{onTitle ? <Button className="play-aim-title" data-part="aim-title" onClick={onTitle}>{title}<SystemSymbol id="system:info-circle" size={16}/></Button> : title}</h2>, paid = price !== undefined && <AimPrice value={price} onUpcast={onUpcast}/>;
  return <section className="play-plate play-aim" data-part="aim" data-hand={hand} aria-label={title}>
    {head ? <div className="play-aim-head">{name}{top && paid}{head}</div> : name}
    {top}
    {choices?.filter(row => !row.folded || row.key === unfolded).map(({ key, label, items, onPick }) => <div key={key} role="group" className="play-picks" aria-label={label} data-part={"aim-" + key}>
      {items.map(one => <Pick key={one.key} data-key={one.key} pressed={!!one.pressed} data-off={!!one.reason || undefined} aria-description={one.reason ?? undefined} word={one.name}
        picture={<><Art art={one.art} size={26}/>{spends(one)}{one.mark && <small>{one.mark}</small>}</>} onClick={() => { unfold(undefined); onPick(one.key); }}/>)}
    </div>)}
    <div className="play-line">
      {!top && paid}
      {choices?.map(({ key, label, items, folded }) => { const now = folded && items.find(one => one.pressed); return now && <Button key={key} className="play-key play-aim-way" data-part={"aim-" + key + "-now"}
        aria-expanded={key === unfolded} aria-label={[label + ": " + now.name, now.cost !== "free" && (now.cost === "bonus" ? say.bonusAction : say.economy[now.cost])].filter(Boolean).join(", ")} onClick={() => unfold(key === unfolded ? undefined : key)}><span>{now.name}</span>{spends(now)}{now.mark && <b>{now.mark}</b>}<SystemSymbol id="system:chevron-down" size={16}/></Button>; })}
      {!!effects?.length && <EffectsPreview parts={effects}/>}
      <Facts items={facts} onTell={text => tell(told === text ? undefined : text)}/>
      {amount && <Stepper {...amount}/>}
      {count && <span className="play-aim-count" data-part="aim-count" data-spared={count.spared || undefined} role="img" aria-label={count.label + ": " + say.chosenOf(count.n, count.of)}>
        {count.art && <Art art={count.art} size={24}/>}<SystemSymbol id={count.spared ? "system:shield" : "system:focus-2"} size={19}/><b>{say.chosenOf(count.n, count.of)}</b></span>}
      {roll && <Button className="play-key" data-roll-mode={roll.mode} data-secret={secret || undefined} aria-expanded={rolling} aria-label={say.rollModeNext}
        aria-description={[say.mode[roll.mode], secret && say.secretRoll, ...(roll.why ?? []).map(one => one.text), roll.byHand && say.byPlayer].filter(Boolean).join(", ")} onClick={() => openRoll(!rolling)}>
        {sign(roll.mode, secret, seen ? 22 : 28)}
        {roll.byHand && <small>{say.byPlayer}</small>}
      </Button>}
      {extra}
      {breaks && <span className="play-aim-warn" data-part="aim-breaks"><Art art={breaks.art} size={24}/>{say.breaksConcentration(breaks.title)}</span>}
      {warns?.map(text => <SystemMessage as="span" liveOnly key={text} className="play-aim-warn" data-part="aim-warn"><SystemSymbol id="system:alert-triangle" size={18}/>{text}</SystemMessage>)}
      {ask && <SystemMessage as="span" liveOnly className="play-aim-ask">{ask}</SystemMessage>}
      {note && <span className="play-aim-note">{note}</span>}
      {about && <SystemMessage as="span" liveOnly className="mechanic-voice">{about}</SystemMessage>}
    </div>
    {told && <SystemMessage as="p" liveOnly className="play-aim-note" data-part="aim-told">{told}</SystemMessage>}
    {roll && rolling && <div className="play-picks" role="group" aria-label={say.rollModeNext} data-part="aim-roll">
      {(roll.ways ?? everyWay).map(one => <Pick key={one} data-key={one} pressed={roll.value === one} word={say.rollWord[one]}
        picture={sign(one === "secret" ? "normal" : one, one === "secret", 24)} onClick={() => { openRoll(false); roll.onPick(one); }}/>)}
      {!!roll.why?.length && <span className="play-aim-why">{roll.why.map(({ mode, text }) => <span key={text} data-roll-mode={mode}>
        <SystemSymbol id={mode === "advantage" ? "system:advantage" : "system:disadvantage"} size={13}/>{text}</span>)}</span>}
    </div>}
  </section>;
}

/** One of a closed set: a picture with its word under it. A picture alone has to be learned by heart. */
export function Pick({ picture, word, className, ...props }: Omit<ButtonProps, "children"> & { picture: ReactNode; word: string }) {
  return <Button {...props} className={"play-pick" + (className ? " " + className : "")}><span className="play-pick-picture">{picture}</span><span className="play-pick-word">{word}</span></Button>;
}

/** The recorded roll as it is. Its host decides whether the dice still have to fall. */
export function RollPlate({ roll, animate, landed, land, chosen, corner, hand = "right" }: {
  roll: RollView; animate: boolean; landed: boolean; land(): void; 
  /** What has been thrown for. art: when it is not the usual strike, but lava or a web. */
  chosen?: { label: string; art?: string; price?: Price; detail?: FactList };
  /** In a corner of the study window. */
  corner?: boolean; hand?: Hand;
}) {
  return <section className="play-plate play-roll" data-hand={hand} data-corner={corner || undefined} aria-label={roll.label}>
    <RollOutcome roll={roll} animate={animate} landed={landed} land={land}/>
    {chosen && <div className="play-line play-roll-chosen">
      {chosen.art && <Art art={chosen.art} size={24}/>}<span>{chosen.label}</span>{chosen.price !== undefined && <MechanicPrice value={chosen.price}/>}<Facts items={chosen.detail}/>
    </div>}
  </section>;
}
