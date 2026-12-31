import { useState, type CSSProperties } from "react";
import { numeral } from "@garizs/dnd-core/slots";
import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { useLabels } from "../labels.js";
import { economyShape, Shape } from "../Shape.js";
import { SystemSymbol } from "../SystemSymbol.js";
import { useTableLabels, type TableLabels } from "./labels.js";
import type { ActView, DeathView, FaceView, Fate, Health, Stock, UnitView } from "./model.js";
import { Sign } from "./Sign.js";

// The only place where the screens of the table take a portrait, health, dots and an
// action button from. The telephone draws the same things: once its parts are accepted,
// this file becomes a wrapper around them and no screen notices.

/** What a screen may add to any part: a class and marks for the scenarios. */
export interface Extra { className?: string; [mark: `data-${string}`]: string | number | boolean | undefined }

type Words = TableLabels["base"];
const classes = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");
const within = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const wordOf = (fate: Fate | undefined, say: Words) => fate && fate !== "alive" ? say.fate[fate] : undefined;
const nameOf = ({ name, tag, fate }: FaceView, say: Words) => [tag ? name + " " + tag : name, wordOf(fate, say)].filter(Boolean).join(", ");

/** Share of the bar for each part. Exactly a half already counts as low. */
function measure(health: Health) {
  if (health.kind === "words") return;
  if (health.kind === "share") {
    const share = within(health.share, 0, 1);
    return { now: share, extra: 0, low: share <= .5 };
  }
  const current = Math.max(0, health.current), temp = Math.max(0, health.temp ?? 0);
  const whole = Math.max(health.max, current + temp, 1);
  return { now: current / whole, extra: temp / whole, low: current <= health.max / 2 };
}
function healthText(health: Health, label: string, say: Words) {
  if (health.kind === "words") return label + ": " + health.text;
  if (health.kind === "share") return say.hitsShare(label, health.share <= .5);
  return say.hitsExact(label, health.current, health.max, health.temp ?? 0);
}
const percent = (share: number) => Math.round(share * 1e4) / 100 + "%";

export function Face({ unit, size, named, className, ...props }: { unit: FaceView; size: number; /** Name for a screen reader, without it the portrait is decoration. */ named?: boolean } & Extra) {
  const say = useTableLabels().base;
  const [failed, setFailed] = useState("");
  const { name, color, art, image, tag, fate, side } = unit;
  return <span {...props} className={classes("tb-face", className)} data-fate={fate} data-side={side}
    style={{ "--c": color, "--tb-size": size + "px" } as CSSProperties}
    role={named ? "img" : undefined} aria-label={named ? nameOf(unit, say) : undefined} aria-hidden={named ? undefined : true}>
    {image && failed !== image ? <img className="tb-face-art" alt="" src={image} draggable={false} onError={() => setFailed(image)}/>
      : art ? <Art art={art} size={Math.max(0, size - 4)} className="tb-face-art"/>
      : <b className="tb-face-art">{[...name.trim()][0]?.toUpperCase()}</b>}
    {side && <Shape id={side} className="tb-face-side"/>}
    {tag && <span className="tb-face-tag">{tag}</span>}
    {fate === "stable" && <span className="tb-face-stable"><Shape id="yes"/></span>}
  </span>;
}

export function HpBar({ health, size = "panel", numbers, label, className, ...props }: { health?: Health; size?: "seat" | "panel" | "tv"; /** Show the numbers next to the bar. */ numbers?: boolean; label?: string } & Extra) {
  const say = useTableLabels().base;
  if (!health) return null;
  const root = { ...props, className: classes("tb-hp", className), "data-size": size };
  if (health.kind === "words") return <span {...root}><span className="tb-hp-words">{health.text}</span></span>;
  const { now, extra, low } = measure(health)!;
  return <span {...root} data-low={low || undefined} role="img" aria-label={healthText(health, label ?? say.hits, say)}>
    <span className="tb-hp-bar">
      <i className="tb-hp-now" style={{ width: percent(now) }}/>
      {extra > 0 && <i className="tb-hp-temp" style={{ width: percent(extra) }}/>}
    </span>
    {numbers && health.kind === "exact" && <span className="tb-hp-numbers">{health.current}/{health.max}{!!health.temp && <em>+{health.temp}</em>}</span>}
  </span>;
}

export function HpRing({ unit, size, className, ...props }: { unit: UnitView; size: number } & Extra) {
  const say = useTableLabels().base;
  const { health } = unit, part = health && measure(health);
  if (!health) return <Face {...props} className={className} unit={unit} size={size} named/>;
  // Temporary points have a ring of their own, so the main one shows the share of the maximum.
  const exact = health.kind === "exact" ? health : undefined, temp = Math.max(0, exact?.temp ?? 0), max = Math.max(1, exact?.max ?? 1);
  const turn = (share: number) => within(share, 0, 1) * 360 + "deg";
  const width = Math.max(3, Math.round(size * .08));
  return <span {...props} className={classes("tb-ring", className)} data-low={part?.low || undefined} role="img"
    aria-label={nameOf(unit, say) + ". " + healthText(health, say.hits, say)}
    style={{ "--tb-size": size + "px", "--tb-now": turn(exact ? exact.current / max : part?.now ?? 0), "--tb-temp": turn(temp / max) } as CSSProperties}>
    {part && <i className="tb-ring-now"/>}
    {temp > 0 && <i className="tb-ring-temp"/>}
    <Face unit={unit} size={part ? size - 2 * width - 4 : size}/>
    {exact ? <span className="tb-ring-number">{exact.current}{temp > 0 && <em>+{temp}</em>}</span>
      : health.kind === "words" && <span className="tb-ring-number">{health.text}</span>}
  </span>;
}

export function Pips({ stock: { left, max }, label, shape = "dot", className, ...props }: { stock: Stock; label: string; shape?: "dot" | "slot" | "drop" } & Extra) {
  const say = useTableLabels().base;
  return <span {...props} className={classes("tb-pips", className)} data-shape={shape} role="img" aria-label={say.stock(label, left, max)}>
    {max > 5 ? left + "/" + max : Array.from({ length: Math.max(0, max) }, (_, i) => <i key={i} data-empty={i >= left || undefined}/>)}
  </span>;
}

export function DeathMarks({ death, fate, size = "panel", className, ...props }: { death: DeathView; fate: Fate; size?: "panel" | "tv" } & Extra) {
  const say = useTableLabels().base;
  const row = (count: number, kind: "ok" | "fail") => <span className="tb-death-row" data-kind={kind} aria-hidden="true">
    {[0, 1, 2].map(i => <i key={i} data-on={i < count || undefined}><Shape id={kind === "ok" ? "yes" : "no"}/></i>)}
  </span>;
  return <span {...props} className={classes("tb-death", className)} data-size={size} data-fate={fate} role="group" aria-label={say.deathMarks(death.ok, death.fail)}>
    {row(death.ok, "ok")}<b>{wordOf(fate, say)}</b>{row(death.fail, "fail")}
  </span>;
}

/** The one mark above the button and the words for it. */
function markOf(act: ActView, say: Words) {
  const { hits, recharge, day, slot, legendary, mark } = act;
  const pips = (stock: Stock, label: string) => ({ kind: "pips", text: say.stock(label, stock.left, stock.max), view: <Pips stock={stock} label={label}/> });
  if (hits) return pips(hits, say.strikes);
  if (recharge) {
    const range = recharge.from >= 6 ? "6" : recharge.from + "–6";
    return { kind: "recharge", gone: !recharge.ready, text: say.recharge(range, recharge.ready), view: range };
  }
  if (day) return pips(day, say.perDay);
  if (slot) {
    const level = numeral(slot.level), stock = slot.left !== undefined && slot.max !== undefined && { left: slot.left, max: slot.max };
    const label = say.slots + " " + level;
    return { kind: "slot", text: stock ? say.stock(label, stock.left, stock.max) : label, view: <><b>{level}</b>{stock && <Pips stock={stock} label={label} shape="slot"/>}</> };
  }
  if (legendary !== undefined) return { kind: "legendary", text: say.legendary(legendary), view: <>{legendary}<Sign id="crown" size={12} stroke={2.2}/></> };
  if (mark) return { kind: "mark", text: mark, view: mark };
  // The words for it are said apart, see own below.
  if (act.own) return { kind: "own", text: "", view: <SystemSymbol id="system:edit"/> };
}

/** With a reason the button stays readable by keyboard and touch, it only does not act. */
export function ActButton({ act, size = 60, chosen, disabled, onPick, onInfo, onHover, className, ...props }: {
  act: ActView; size?: 60 | 58 | 42; chosen?: boolean; disabled?: boolean; onPick(): void; onInfo?(): void; onHover?(over: boolean): void;
} & Extra) {
  const say = useTableLabels().base, { economy, bonusAction } = useLabels();
  const { name, art, cost, reason, own } = act;
  const mark = markOf(act, say), title = reason ? name + ". " + reason : name;
  // Whoever listens to the pointer shows the whole act itself, the reason too: a second hint would lie over it.
  return <Button data-id={act.id} {...props} className={classes("tb-act", className)} data-cost={cost} data-size={size}
    data-hint={onHover ? undefined : title} data-hold={onInfo && ""} aria-label={title}
    aria-description={[cost === "bonus" ? bonusAction : economy[cost], mark?.text, own && say.own].filter(Boolean).join(", ")}
    aria-disabled={reason ? true : undefined} pressed={chosen} disabled={disabled}
    style={{ "--tb-size": size + "px" } as CSSProperties}
    onClick={() => { if (!reason) onPick(); }} onLongPress={onInfo}
    onPointerEnter={event => { if (event.pointerType !== "touch") onHover?.(true); }} onPointerLeave={event => { if (event.pointerType !== "touch") onHover?.(false); }}
    onFocus={() => onHover?.(true)} onBlur={() => onHover?.(false)}>
    <Art art={art} size={size === 42 ? 30 : size - 14}/>
    {mark && <span className="tb-act-mark" data-kind={mark.kind} data-gone={"gone" in mark && mark.gone || undefined} data-own={own || undefined}>{mark.view}</span>}
    {(size !== 42 || cost === "bonus") && <span className="tb-act-cost"><Shape id={economyShape[cost]}/></span>}
  </Button>;
}
