import { useLayoutEffect, useRef, type ComponentPropsWithRef, type CSSProperties, type ReactNode, type WheelEvent } from "react";
import { numeral, slotKey, slotSource } from "@garizs/dnd-core/slots";
import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { SlotPrice } from "../Cost.js";
import { Die } from "../Dice.js";
import { EconomyMark } from "../Economy.js";
import { EffectsPreview } from "../EffectsPreview.js";
import { useLabels } from "../labels.js";
import { Facts, MechanicPrice } from "../Mechanics.js";
import type { EffectPart, FactList, Price, SlotView, TurnCost } from "../model.js";
import { RolledDie, RollSum } from "../RolledDice.js";
import { ActButton, DeathMarks, HpRing, Pips, type Extra } from "./base.js";
import { ToolButton, TwoStep } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { ActView, DeathView, MarkView, Stock, UnitView } from "./model.js";
import { Sign } from "./Sign.js";

export interface MoveView {
  left: number;
  max: number;
  /** How the creature moves when it does not walk. */
  mode?: string;
  prone?: boolean;
  /** A complete price of standing up. */
  standCost?: string;
  /** A complete phrase: why it cannot stand up. */
  standReason?: string;
}
interface PanelBase extends Omit<ComponentPropsWithRef<"section">, "children"> {
  unit: UnitView;
  economy: Readonly<Record<TurnCost, "ready" | "spent">>;
  move: MoveView;
  onOpen(): void;
  /** One of the three signs is pressed. The screen decides whether to spend or to give back. */
  onEconomy?(kind: TurnCost): void;
  onMove?(): void;
  onStand?(): void;
  secret: boolean;
  onSecret(): void;
  /** The server is answering. The panel looks the same. */
  busy?: boolean;
  /** A complete phrase: why nobody can act now. The panel stays readable, every button of the turn is dimmed and tells why. */
  blocked?: string;
}
export interface TurnPanelProps extends PanelBase {
  acts: readonly ActView[];
  basics: readonly ActView[];
  chosen?: string;
  onAct(id: string): void;
  onHint?(id: string | null): void;
  onInfo?(id: string): void;
  /** The game master acts for the player. */
  asPlayer?: { /** Instead of the usual words. */ note?: string; /** Absent: the turn is not the player's to have back. */ onReturn?(): void };
  next: { ready: boolean; blocked?: string };
  onNext(): void;
}
export interface HeroPanelProps extends PanelBase {
  slots?: readonly SlotView[];
  pools?: readonly { id: string; name: string; stock: Stock; shape?: "dot" | "drop" }[];
  death?: DeathView;
  /** Only while the table waits for the save: the game master throws it for the player. */
  onDeathSave?(): void;
  /** The face of the save thrown on this turn. */
  deathRoll?: number;
  /** The same save with everything added to it. */
  deathTotal?: number;
  /** A complete phrase about the player's telephone. */
  status?: string;
  offline?: boolean;
  onTakeOver?(): void;
  onSkip(): void;
}

const classes = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");
const costs: readonly TurnCost[] = ["action", "bonus", "reaction"];

function Economy({ economy, onEconomy, busy, blocked }: Pick<PanelBase, "economy" | "onEconomy" | "busy" | "blocked">) {
  const say = useTableLabels().turn, words = useLabels();
  return <span className="tb-eco" role="group" aria-label={say.economy}>{costs.map(kind => {
    const spent = economy[kind] === "spent", mark = <EconomyMark kind={kind} spent={spent}/>;
    if (!onEconomy) return <span key={kind} className="tb-eco-one">{mark}</span>;
    const name = kind === "bonus" ? words.bonusAction : words.economy[kind];
    const hint = spent ? say.giveBack(name, kind === "reaction") : say.spend(name);
    return <ToolButton key={kind} className="tb-eco-one" data-id={kind} hint={hint} label={hint} blocked={blocked} disabled={busy} onClick={() => onEconomy(kind)}>{mark}</ToolButton>;
  })}</span>;
}

function Movement({ move, onMove, onStand, busy, blocked }: Pick<PanelBase, "move" | "onMove" | "onStand" | "busy" | "blocked">) {
  const say = useTableLabels().turn;
  const { max, mode, prone, standCost, standReason } = move, left = Math.max(0, move.left);
  const label = say.move(left, max, mode), share = max > 0 ? Math.min(1, left / max) : 0;
  const view = <>
    <span className="tb-feet-bar"><i style={{ width: share * 100 + "%" }}/></span><b>{left}</b>{mode && <small>{mode}</small>}
  </>;
  return <>
    {onMove ? <ToolButton className="tb-feet" data-part="move" hint={say.fixMove} label={label + ". " + say.fixMove} blocked={blocked} disabled={busy} onClick={onMove}>{view}</ToolButton>
      : <span className="tb-feet" data-part="move" role="img" aria-label={label} data-hint={label}>{view}</span>}
    {prone && (onStand ? <ToolButton className="tb-stand" data-part="stand" blocked={standReason ?? blocked} disabled={busy} onClick={onStand}
        hint={standCost ? say.stand + " · " + standCost : say.stand} label={[standCost ? say.stand + " · " + standCost : say.stand, standReason].filter(Boolean).join(". ")}>
        <span>{say.stand}</span>{standCost && <small>{standCost}</small>}</ToolButton>
      : <span className="tb-stand" data-part="prone" role="img" aria-label={say.prone} data-hint={say.prone}><Sign id="prone" size={20}/></span>)}
  </>;
}

/** What both panels share: the portrait and the turn on the left, the secret rolls near the right end. */
function Panel({ unit, economy, move, onOpen, onEconomy, onMove, onStand, secret, onSecret, busy, blocked, className, children, tail, ...props }: PanelBase & { children: ReactNode; tail: ReactNode }) {
  const say = useTableLabels().turn;
  return <section aria-label={say.panel(unit.name)} {...props} className={classes("tb-turn", className)} data-busy={busy || undefined}>
    <ToolButton className="tb-turn-who" data-part="open" hint={say.openCard} onClick={onOpen}><HpRing unit={unit} size={66}/></ToolButton>
    <div className="tb-turn-rest" data-prone={move.prone || undefined}>
      <Economy {...{ economy, onEconomy, busy, blocked }}/><Movement {...{ move, onMove, onStand, busy, blocked }}/>
    </div>
    {children}
    <ToolButton className="tb-turn-secret" data-part="secret" sign={secret ? "eye-off" : "eye"} label={say.secret} hint={secret ? say.secretOn : say.secretOff} pressed={secret} onClick={onSecret}><small>{say.secretWord(secret)}</small></ToolButton>
    {tail}
  </section>;
}

/** A row that scrolls by itself. An ordinary wheel has no other way to move it sideways. */
function Strip({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  /** An edge fades and gets an arrow where the row goes on: it may end exactly between two buttons. */
  function edges() {
    const node = ref.current!, end = node.scrollWidth - node.clientWidth;
    node.toggleAttribute("data-before", node.scrollLeft > 1);
    node.toggleAttribute("data-after", node.scrollLeft < end - 1);
  }
  useLayoutEffect(edges);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(edges);
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);
  function wheel(event: WheelEvent<HTMLDivElement>) {
    const node = event.currentTarget;
    if (event.deltaX || event.ctrlKey || node.scrollWidth <= node.clientWidth) return;
    // The map under the panel must not zoom at the same time.
    event.stopPropagation();
    node.scrollLeft += event.deltaY;
  }
  /** For the mouse only. The keyboard goes over the buttons themselves, and the row follows. */
  const more = (side: "before" | "after") => <span className="tb-strip-more" data-side={side} aria-hidden="true" onClick={() => {
    const node = ref.current!;
    node.scrollBy({ left: (side === "after" ? .7 : -.7) * node.clientWidth });
  }}><Sign id="right" size={22} stroke={2.6}/></span>;
  return <div className="tb-strip-box">
    <div ref={ref} className="tb-strip" data-part="acts" role="group" aria-label={label} onWheel={wheel} onScroll={edges}>{children}</div>
    {more("before")}{more("after")}
  </div>;
}

export function TurnPanel({ acts, basics, chosen, onAct, onHint, onInfo, asPlayer, next, onNext, className, ...base }: TurnPanelProps) {
  const say = useTableLabels().turn, { busy, blocked } = base, wait = blocked ?? next.blocked;
  const button = (size: 60 | 42) => (act: ActView) => <ActButton key={act.id} act={blocked && !act.reason ? { ...act, reason: blocked } : act} size={size} chosen={act.id === chosen} disabled={busy}
    onPick={() => onAct(act.id)} onInfo={onInfo && (() => onInfo(act.id))} onHover={onHint && (over => onHint(over ? act.id : null))}/>;
  return <Panel {...base} className={classes(asPlayer && "tb-turn-player", className)} tail={
    <ToolButton className="tb-turn-next" data-part="next" data-ready={next.ready && !wait && !busy || undefined} sign="next" signSize={28}
      hint={say.next} hotkey={say.nextKey} blocked={wait} disabled={busy} onClick={onNext}/>}>
    {!!acts.length && <Strip label={say.acts}>{acts.map(button(60))}</Strip>}
    {!!basics.length && <div className="tb-turn-basics" data-part="basics" role="group" aria-label={say.basics}
      style={{ "--tb-columns": Math.max(3, Math.ceil(basics.length / 2)) } as CSSProperties}>{basics.map(button(42))}</div>}
    {asPlayer && <>
      <span className="tb-turn-note" data-part="as-player">{asPlayer.note ?? say.asPlayer}</span>
      {asPlayer.onReturn && <ToolButton className="tb-turn-word" data-part="return" hint={say.giveTurnBack} blocked={blocked} disabled={busy} onClick={asPlayer.onReturn}><span>{say.giveTurnBack}</span></ToolButton>}
    </>}
  </Panel>;
}

function Bank({ slot }: { slot: SlotView }) {
  const words = useLabels(), { level, left, max } = slot;
  // Slots of another kind are paid separately and must not look like ordinary ones.
  if (slotSource(slot) !== "ordinary") return <span className="tb-bank" data-id={slotKey(slot)}><SlotPrice slot={slot} mode="stock" compact/></span>;
  return <span className="tb-bank" data-id={slotKey(slot)}>
    <b aria-hidden="true">{numeral(level)}</b>
    {left !== undefined && max !== undefined && <Pips stock={{ left, max }} label={words.slot(slot)} shape="slot"/>}
  </span>;
}

/** The player acts from a telephone. The game master sees what is left and steps in with two presses. */
export function HeroPanel({ slots, pools, death, onDeathSave, deathRoll, deathTotal, status, offline, onTakeOver, onSkip, ...base }: HeroPanelProps) {
  const say = useTableLabels().turn, { unit, busy, blocked } = base, { concentration, fate } = unit;
  const word = status ?? (offline ? say.offline : undefined);
  const stocks = !death && !!(slots?.length || pools?.length);
  return <Panel {...base} tail={<>
    {onTakeOver && <TwoStep className="tb-turn-word" data-part="take-over" sign="hand" hint={say.takeOverHint} ask={say.again} blocked={blocked} disabled={busy} onConfirm={onTakeOver}><span>{say.takeOver}</span></TwoStep>}
    <TwoStep className="tb-turn-skip" data-part="skip" sign="next" signSize={19} label={say.skip} hint={say.skipHint} ask={say.again} blocked={blocked} disabled={busy} onConfirm={onSkip}><span>{say.skipWord}</span></TwoStep>
  </>}>
    <span className="tb-turn-remote" data-part="status" data-offline={offline || undefined} data-hint={say.remote}>
      <Sign id="phone" size={28}/>{word ? <small>{word}</small> : <span className="mechanic-voice">{say.remote}</span>}
    </span>
    {death && <DeathMarks death={death} fate={fate && fate !== "alive" ? fate : "down"}/>}
    {deathRoll !== undefined && <span className="tb-turn-roll" data-part="death-roll" role="status"><RolledDie face={{ d: 20, v: deathRoll }}/><RollSum face={deathRoll} total={deathTotal}/></span>}
    {onDeathSave && <ToolButton className="tb-turn-word tb-turn-save" data-part="death-save" hint={say.deathSaveHint} label={say.deathSaveHint} blocked={blocked} disabled={busy} onClick={onDeathSave}>
      <Die die={20} size={30} text=""/><span>{say.deathSave}</span></ToolButton>}
    {stocks && <div className="tb-turn-stocks" data-part="stocks" role="group" aria-label={say.stocks}>
      {slots?.map(slot => <Bank key={slotKey(slot)} slot={slot}/>)}
      {pools?.map(({ id, name, stock, shape }) => <span key={id} className="tb-bank" data-id={id} data-hint={name}><small aria-hidden="true">{name}</small><Pips stock={stock} label={name} shape={shape}/></span>)}
    </div>}
    {concentration && <Mark mark={concentration} size={34} bare/>}
  </Panel>;
}

/** Available actions between fights, without a turn, movement or a pass button. */
export function ActionStrip({ unit, acts, chosen, busy, onAct, onHint, onInfo, className, ...props }: Pick<TurnPanelProps, "unit" | "acts" | "chosen" | "busy" | "onAct" | "onHint" | "onInfo"> & Extra) {
  const say = useTableLabels().turn;
  return <section {...props} className={classes("tb-legendary", className)} aria-label={unit.name}>
    <HpRing unit={unit} size={54}/>
    <Strip label={say.acts}>{acts.map(act => <ActButton key={act.id} act={act} size={58} chosen={act.id === chosen} disabled={busy}
      onPick={() => onAct(act.id)} onInfo={onInfo && (() => onInfo(act.id))} onHover={onHint && (over => onHint(over ? act.id : null))}/>)}</Strip>
  </section>;
}

/** Offered after a turn of someone else. The fight goes on when nothing is chosen. */
export function LegendaryStrip({ unit, caption, points, acts, chosen, busy, onAct, onHint, onInfo, onSkip, className, ...props }: { unit: UnitView; caption?: string; points: Stock; acts: readonly ActView[]; chosen?: string; /** The server is answering. */ busy?: boolean;
  onAct(id: string): void; /** Without it the button tells its name itself. */ onHint?(id: string | null): void; onInfo?(id: string): void; onSkip(): void } & Extra) {
  const say = useTableLabels().turn;
  return <section {...props} className={classes("tb-legendary", className)} aria-label={say.legendaryOf(unit.name)} onKeyDown={event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    onSkip();
  }}>
    <HpRing unit={unit} size={54}/>
    {caption && <strong className="tb-legendary-caption" title={caption}>{caption}</strong>}
    <span className="tb-legendary-points"><Sign id="crown" size={20}/><Pips stock={points} label={say.legendary}/></span>
    {!!acts.length && <Strip label={say.acts}>{acts.map(act => <ActButton key={act.id} act={act} size={58} chosen={chosen === undefined ? undefined : act.id === chosen} disabled={busy} onPick={() => onAct(act.id)} onInfo={onInfo && (() => onInfo(act.id))} onHover={onHint && (over => onHint(over ? act.id : null))}/>)}</Strip>}
    <ToolButton className="tb-turn-word" data-part="skip" hint={say.passHint} onClick={onSkip}>{say.pass}<Sign id="right" size={18}/></ToolButton>
  </section>;
}

function Mark({ mark: { art, name, detail }, size = 22, bare }: { mark: MarkView; size?: number; bare?: boolean }) {
  const text = detail ? name + " · " + detail : name;
  if (bare) return <span className="tb-mark" data-part="concentration" role="img" aria-label={text} data-hint={text}><Art art={art} size={size}/></span>;
  return <span className="tb-mark"><Art art={art} size={size}/><span>{name}</span>{detail && <small>{detail}</small>}</span>;
}

/** What a press would do. The rest is one level deeper: the name opens it, and the name or the cross closes it. */
export function ActHint({ name, price, effects, facts, status, then, manual, warnings = [], details = [], open, onInfo, className, ...props }: {
  name: string; price?: Price; effects?: readonly EffectPart[]; facts?: FactList; status?: MarkView; /** What a hit leads to. */ then?: { facts?: FactList; status: MarkView };
  /** The game master settles it by hand. */ manual?: boolean; /** Complete phrases of two or three words: what is lost, who of the own side is caught. */ warnings?: readonly string[];
  /** Everything a player or a master may want to read once: whole paragraphs. */ details?: readonly string[]; open?: boolean; onInfo?(): void;
} & Extra) {
  const say = useTableLabels().turn, more = details.length > 0 && onInfo, reading = !!more && !!open;
  return <div {...props} className={classes("tb-sight", className)} data-open={reading || undefined}>
    {more ? <Button className="tb-sight-name" data-part="about" expanded={reading} aria-label={say.about(name)} onClick={onInfo}>{name}<Sign id={reading ? "close" : "info"} size={17}/></Button>
      : <b className="tb-sight-name">{name}</b>}
    {warnings.map(text => <span key={text} className="tb-warn" data-part="warning"><Sign id="alert" size={17}/>{text}</span>)}
    <div className="tb-sight-line">
      {manual && <span className="tb-by-hand" data-part="manual"><Sign id="hand" size={17}/>{say.manual}</span>}
      <MechanicPrice value={price}/>{!!effects?.length && <EffectsPreview parts={effects}/>}<Facts items={facts}/>
      {/* «Благословение» gives «Благословение»: once is enough. */ status && status.name !== name && <Mark mark={status}/>}
      {then && <span className="tb-sight-then" data-part="then" role="group" aria-label={say.onHit}><Sign id="right" size={16}/><Facts items={then.facts}/><Mark mark={then.status}/></span>}
    </div>
    {reading && <div className="tb-sight-about" data-part="details">{details.map(text => <p key={text}>{text}</p>)}</div>}
  </div>;
}
