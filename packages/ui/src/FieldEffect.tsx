import { useEffect, useState, type CSSProperties } from "react";
import { Art } from "./Art.js";
import { damageColor, damageId } from "./damage.js";
import { useLabels } from "./labels.js";
import type { FieldFx } from "./play.js";
import { DiceRow, prefersReducedMotion, RolledDie, RollSum } from "./RolledDice.js";
import { SystemSymbol } from "./SystemSymbol.js";

const ROLL_MS = 700;
const REMEMBERED = 500;

/** Events already shown on this page. A token drawn again must not roll the same dice again. */
const shown = new Set<string>();
function remember(id: string) {
  shown.delete(id);
  shown.add(id);
  if (shown.size > REMEMBERED) for (const oldest of shown) { shown.delete(oldest); break; }
}

type Kind<K extends FieldFx["kind"]> = Extract<FieldFx, { kind: K }>;

/** One event over a token. */
export function FieldEffect({ fx }: { fx: FieldFx }) {
  return <Event key={fx.id} fx={fx}/>;
}

function Event({ fx }: { fx: FieldFx }) {
  const [fresh] = useState(() => !shown.has(fx.id) && !prefersReducedMotion());
  // Not while rendering: in development React renders twice, and the second pass would find the event shown.
  useEffect(() => remember(fx.id), [fx.id]);
  // What has faded away gives its room back, otherwise the die beside it stands away from its figure.
  const [gone, leave] = useState(false), fade = { ...flight(fx, fresh), onAnimationEnd: () => leave(true) };
  if (gone) return null;
  switch (fx.kind) {
    case "save": return <SaveDie fx={fx} fresh={fresh}/>;
    case "dice": return <DamageDice fx={fx} fresh={fresh}/>;
    case "number": return <Amount fx={fx} fade={fade}/>;
    case "icon": return <span className="ui-fx" data-fx="icon" {...fade}><Art art={fx.art} size={54}/></span>;
    case "stamp": return <Stamp fx={fx} fade={fade}/>;
  }
}

const typeOf = (fx: FieldFx) => fx.kind === "number" && fx.tone === "damage" ? damageId(fx.type ?? "") : undefined;
const flight = (fx: FieldFx, fresh: boolean) => {
  const type = typeOf(fx);
  return { "data-fresh": fresh || undefined, style: { "--ui-fx-delay": (fx.delay ?? 0) + "ms", ...(type && { color: damageColor(type) }) } as CSSProperties };
};
type Fade = ReturnType<typeof flight> & { onAnimationEnd(): void };

/** True until the time passes, at once false for an event that is not animated. */
function useWait(on: boolean, ms: number) {
  const [waiting, wait] = useState(on);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => wait(false), ms);
    return () => window.clearTimeout(timer);
  }, [waiting, ms]);
  return waiting;
}

const Verdict = ({ good }: { good: boolean }) => <SystemSymbol id={good ? "system:fixed" : "system:close"}/>;

function SaveDie({ fx, fresh }: { fx: Kind<"save">; fresh: boolean }) {
  const say = useLabels(), rolling = useWait(fresh, ROLL_MS + (fx.delay ?? 0));
  const { face, total, need, ok } = fx, summed = face !== undefined && total !== undefined;
  return <span className="ui-fx" data-fx="save" data-ok={rolling ? undefined : ok}>
    {face === undefined ? <EnemyDie rolling={rolling}/> : <RolledDie face={{ d: 20, v: face }} rolling={rolling}/>}
    {!rolling && <i className="ui-fx-verdict" role="img" aria-label={say.outcome[ok ? "ok" : "fail"]}><Verdict good={ok}/></i>}
    {/* The room of the total is kept while the die turns, so the die lands where it was thrown. */}
    {summed && <small data-hidden={rolling || undefined}>{need === undefined ? total : total + (total >= need ? " ≥ " : " < ") + need}</small>}
  </span>;
}

/** The roll of an enemy is unknown here. The faces that flicker are not the roll, and the die lands blank. */
function EnemyDie({ rolling }: { rolling: boolean }) {
  const say = useLabels(), [face, turn] = useState(20);
  useEffect(() => {
    if (!rolling) return;
    const timer = window.setInterval(() => turn(1 + Math.floor(Math.random() * 20)), 55);
    return () => window.clearInterval(timer);
  }, [rolling]);
  return <div className={"die " + (rolling ? "rolling" : "landed")} role="img" aria-label={say.enemyRoll}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 2 L93 26 V74 L50 98 L7 74 V26 Z" className="die-body"/>
      {rolling && <text x="50" y="56" className="die-num" fontSize={face >= 10 ? 30 : 36}>{face}</text>}
    </svg>
  </div>;
}

function DamageDice({ fx, fresh }: { fx: Kind<"dice">; fresh: boolean }) {
  // The row rolls again for every new array, and a host may build one on each render.
  const [faces] = useState(() => [...fx.faces]), waiting = useWait(fresh && !!fx.delay, fx.delay ?? 0), [rolling, roll] = useState(fresh);
  const sum = faces.reduce((all, { v, dropped, negative }) => dropped ? all : negative ? all - v : all + v, 0);
  return waiting ? null : <span className="ui-fx" data-fx="dice">
    <DiceRow faces={faces} animate={fresh} tones={faces.map(face => face.type)} onLanded={() => roll(false)}/><RollSum face={sum} total={fx.total} rolling={rolling}/>
  </span>;
}

function Amount({ fx, fade }: { fx: Kind<"number">; fade: Fade }) {
  const say = useLabels(), { tone, amount } = fx, type = typeOf(fx);
  const name = tone === "heal" ? say.healing : tone === "temp" ? say.temporary : type && say.damage(type);
  return <span className="ui-fx" data-fx="number" data-tone={tone} role="img" aria-label={(name ? name + " " : "") + amount} {...fade}>
    {type && <Art art={"damage:" + type} size={20}/>}{tone === "damage" ? amount : "+" + amount}
  </span>;
}

function Stamp({ fx, fade }: { fx: Kind<"stamp">; fade: Fade }) {
  const say = useLabels();
  return <span className="ui-fx" data-fx="stamp" data-ok={fx.good} data-outcome={fx.outcome} {...fade}>
    <Verdict good={fx.good}/>{fx.text ?? (fx.outcome && say.outcome[fx.outcome])}
  </span>;
}
