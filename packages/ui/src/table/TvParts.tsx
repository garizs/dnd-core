import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from "react";
import { Art } from "../Art.js";
import { damageColor } from "../damage.js";
import { useLabels } from "../labels.js";
import type { DieFace } from "../model.js";
import { DiceRow, prefersReducedMotion } from "../RolledDice.js";
import { Shape, type ShapeId } from "../Shape.js";
import { DeathMarks, Face } from "./base.js";
import { useTableLabels } from "./labels.js";
import type { DeathView, FaceView, UnitView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

// Parts of the shared screen. Nobody presses anything here. Sizes are given for 1920 x 1080
// and multiplied by --tb-tv in tv.css. What the players may not know has never come here.

const classes = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");

/** Room of the name of the place and its largest and least size, for 1920 x 1080. tv.css keeps the same numbers. */
const place = { width: 1700, name: 42, least: 32, letter: .62 };
/** The size at which the whole name stands in one line. */
const placeSize = (name: string) => Math.max(place.least, Math.min(place.name, Math.floor(place.width / (Math.max(1, [...name].length) * place.letter))));

/** A frame of 1920 x 1080 that takes all the room of its parent. One scale for words, drawings and gaps. */
export function TvFrame({ map, title, top, bottom, banner, end, className, ...props }: Omit<ComponentPropsWithRef<"div">, "children" | "title"> & {
  map: ReactNode; /** The name of the place. It has a strip of its own above the map, so it covers neither a cell nor the queue. */ title?: string; top?: ReactNode; bottom?: ReactNode; banner?: string; /** A word over the whole screen, sent by the game master. */ end?: string;
}) {
  const inside = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>();
  useLayoutEffect(() => {
    const node = inside.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    function measure() {
      const next = Math.min(node!.clientWidth / 1920, node!.clientHeight / 1080);
      // A hidden frame has no size: keep the last one.
      if (next > 0) setScale(next);
    }
    const watch = new ResizeObserver(measure);
    measure();
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return <div {...props} className={classes("tb-tv", className)} data-titled={title ? "" : undefined}>
    <div ref={inside} className="tb-tv-inside" style={scale ? { "--tb-tv": scale } as CSSProperties : undefined}>
      <div className="tb-tv-map" data-part="map">{map}</div>
      <div className="tb-tv-shade" data-top={top ? "" : undefined} data-bottom={!end && bottom ? "" : undefined}/>
      {title && <header className="tb-tv-title-strip" data-part="title"><h1 style={{ "--tb-name": placeSize(title) + "px" } as CSSProperties}>{title}</h1></header>}
      {top && <div className="tb-tv-top" data-part="top">{top}</div>}
      {!end && bottom && <div className="tb-tv-bottom" data-part="bottom">{bottom}</div>}
      {!end && banner && <div key={banner} className="tb-tv-banner" data-part="banner" role="status"><b>{banner}</b></div>}
      {end && <div className="tb-tv-end" data-part="end" role="status"><b>{end}</b></div>}
    </div>
  </div>;
}

export type TvOutcome = "hit" | "crit" | "miss" | "ok" | "fail";
export interface TvEvent {
  id: string;
  who?: FaceView;
  title: string;
  art?: string;
  /** One target is a portrait, several are a number. */
  target?: FaceView;
  targets?: number;
  /** Heroes only: faces of an enemy never come. */
  d20?: readonly DieFace[];
  dice?: readonly (DieFace & { type?: string })[];
  total?: number;
  outcome?: TvOutcome;
  /** Instead of the usual word of the outcome: a creature in a web «Вырвался», not «Устоял». */
  word?: string;
  /** What the save is for, before its dice: «Концентрация». */
  reason?: string;
  damage?: readonly { amount: number; type?: string }[];
  heal?: number;
  temp?: number;
  undone?: boolean;
  waiting?: boolean;
}

const most = 8;
const outcomeSign: Record<TvOutcome, ShapeId> = { hit: "yes", ok: "yes", crit: "free", miss: "no", fail: "no" };

/** Dice are thrown once: new fields of the same event leave them where they lie. */
function Throw({ faces, crit, fumble, rolling, onLanded }: {
  faces: readonly (DieFace & { type?: string })[]; crit?: boolean; fumble?: boolean; rolling: boolean; onLanded(): void;
}) {
  const say = useTableLabels().tv;
  const content = JSON.stringify(faces);
  const shown = useMemo(() => faces.slice(0, most), [content]);
  return <>
    <DiceRow faces={shown} tones={shown.map(face => face.type)} animate={rolling} crit={crit} fumble={fumble} onLanded={onLanded}/>
    {faces.length > most && <span className="tb-tv-more" data-part="more">{say.more(faces.length - most)}</span>}
  </>;
}

function Amount({ kind, amount, type, label }: { kind: "damage" | "heal" | "temp"; amount: number; type?: string; label: string }) {
  const say = useTableLabels().tv, sign: SignId = kind === "temp" ? "temp" : "heal";
  return <b className="tb-tv-sum" data-part={kind} data-kind={kind} role="img" aria-label={label} style={type ? { color: damageColor(type) } : undefined}>
    <span className="tb-tv-number">{kind !== "damage" && "+"}{amount}</span>
    {kind !== "damage" ? <Sign id={sign}/> : type ? <Art art={"damage:" + type}/> : <small>{say.hurt}</small>}
  </b>;
}

function Action({ event, onLanded }: { event: TvEvent; onLanded?(): void }) {
  const say = useTableLabels().tv, ui = useLabels();
  const { who, title, art, target, targets, d20, dice, total, outcome, damage, heal, temp, undone, waiting, reason } = event;
  const [calm] = useState(prefersReducedMotion), [checked, landCheck] = useState(false), [dealt, landEffect] = useState(false);
  // The dice themselves say when they have stopped: a busy host lets them fly longer than any clock expects.
  const still = undone || calm, checking = !!d20?.length && !still && !checked, dealing = !!dice?.length && !still && !dealt;
  useEffect(() => { if (!checking && !dealing) onLanded?.(); });
  const several = targets !== undefined && targets > 1;
  const kept = d20?.find(face => !face.dropped);
  const word = undone ? undefined : waiting ? "waiting" : outcome;
  const check = !!d20?.length || total !== undefined || undone || !!word;
  const effect = !!dice?.length || !!damage?.length || heal !== undefined || temp !== undefined;
  return <div className="tb-tv-action" data-id={event.id} data-undone={undone || undefined}>
    <div className="tb-tv-line">
      {who && <Face unit={who} size={92} named className="tb-tv-face" data-part="who"/>}
      {art && <span className="tb-tv-art"><Art art={art}/></span>}
      <h2 className="tb-tv-title">{title}</h2>
      {(several || target && target.id !== who?.id) && <i className="tb-tv-to" aria-hidden="true"><Shape id="to"/></i>}
      {several ? <b className="tb-tv-targets" data-part="targets" role="img" aria-label={say.targets(targets)}><Sign id="target"/>{targets}</b>
        : target && target.id !== who?.id && <Face unit={target} size={92} named className="tb-tv-face" data-part="target"/>}
    </div>
    {(check || effect) && <div className="tb-tv-line tb-tv-result">
      {check && <div className="tb-tv-group" data-part="check" data-rolling={checking || undefined}>
        {reason && <span className="tb-tv-reason" data-part="reason">{reason}</span>}
        {!!d20?.length && <Throw faces={d20} rolling={checking} onLanded={() => landCheck(true)} crit={outcome === "crit"} fumble={outcome === "miss" && kept?.v === 1}/>}
        {total !== undefined && <b className="tb-tv-sum" data-part="total" role="img" aria-label={say.total(total)}><span className="tb-tv-number">{total}</span></b>}
        {word === "waiting" ? <strong className="tb-tv-word" data-part="waiting" role="img" aria-label={say.waiting}>…</strong>
          : word && <strong className="tb-tv-word" data-part="outcome" data-outcome={word}><i aria-hidden="true"><Shape id={outcomeSign[word]}/></i>{event.word ?? say.outcome[word]}</strong>}
        {undone && <strong className="tb-tv-word" data-part="undone"><Sign id="undo"/>{say.undone}</strong>}
      </div>}
      {effect && <div className="tb-tv-group" data-part="effect" data-rolling={dealing || undefined}>
        {!!dice?.length && <Throw faces={dice} rolling={dealing} onLanded={() => landEffect(true)}/>}
        {damage?.map(({ amount, type }, i) => <Amount key={i} kind="damage" amount={amount} type={type} label={say.damage(amount, type ? ui.damage(type) : "")}/>)}
        {heal !== undefined && <Amount kind="heal" amount={heal} label={say.heal(heal)}/>}
        {temp !== undefined && <Amount kind="temp" amount={temp} label={say.temp(temp)}/>}
      </div>}
    </div>}
  </div>;
}

/** The last open action: who, with what, at whom, then the dice and what came of them. A new id starts again.
 * onLanded is called, more than once, while no die of this event is in the air: what the dice decide may be shown elsewhere too. */
export function TvNow({ event, onLanded }: { event: TvEvent; onLanded?(): void }) {
  return <section className="tb-tv-now" aria-live="polite" data-part="now"><Action key={event.id} event={event} onLanded={onLanded}/></section>;
}

/** title is complete: a name, or whose turn it is when the name may not be known. */
export function TvTurn({ unit, death, title }: { unit: UnitView; death?: DeathView; title: string }) {
  const { fate, name, art, image } = unit;
  return <section className="tb-tv-turn" aria-live="polite" data-part="turn">
    {(name || art || image) && <Face unit={unit} size={92} className="tb-tv-face"/>}
    <h1 className="tb-tv-name">{title}</h1>
    {death && fate && fate !== "alive" && <DeathMarks death={death} fate={fate} size="tv"/>}
  </section>;
}

type PlaceHero = FaceView & { state: "place" | "roll" | "ready"; total?: number };
/** Room of the row and the largest size of a name, for 1920 x 1080. tv.css keeps the same numbers. */
const row = { width: 1828, gap: 24, cell: 300, widest: 420, name: 38, least: 32, letter: .62 };

/** Heroes in a row: how many stand in one, how wide each of them is and the size of all the names. One size for the whole row,
 * and the longest word fits. A name goes to the next line after a space or a hyphen. */
export function tvRow(names: readonly string[]): { count: number; cell: number; name: number } {
  const count = Math.min(most, Math.max(1, names.length)), room = Math.floor((row.width - row.gap * (count - 1)) / count);
  const longest = row.letter * Math.max(1, ...names.flatMap(name => name.split(/\s+|(?<=-)/)).map(word => [...word].length));
  const cell = Math.min(room, row.widest, Math.max(row.cell, Math.ceil(longest * row.name)));
  return { count, cell, name: Math.max(row.least, Math.min(row.name, Math.floor(cell / longest))) };
}

/** Before the fight: what each hero is busy with. */
export function TvPlace({ heroes }: { heroes: readonly PlaceHero[] }) {
  const say = useTableLabels().tv, { count, cell, name: size } = tvRow(heroes.map(({ name }) => name));
  return <section className="tb-tv-place" data-part="place">
    <ul role="list" aria-live="polite" style={{ "--tb-heroes": count, "--tb-cell": cell + "px", "--tb-name": size + "px" } as CSSProperties}>
      {heroes.map(hero => {
        const { id, name, state, total } = hero, number = state === "ready" ? total : undefined;
        return <li key={id} data-id={id} data-state={state}>
          <Face unit={hero} size={116} className="tb-tv-face"/>
          <b className="tb-tv-hero">{name}</b>
          {number === undefined ? <small>{say.state[state]}</small>
            : <span className="tb-tv-initiative" role="img" aria-label={say.initiative(number)}>{number}</span>}
        </li>;
      })}
    </ul>
  </section>;
}
