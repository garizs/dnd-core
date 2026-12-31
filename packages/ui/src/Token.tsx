import type { CSSProperties, ReactNode } from "react";
import { Art } from "./Art.js";
import { Button } from "./Button.js";
import { useCell } from "./Field.js";
import { FieldEffect } from "./FieldEffect.js";
import { useLabels, type UiLabels } from "./labels.js";
import type { Health, TokenView } from "./play.js";
import { Shape } from "./Shape.js";
import { SystemSymbol } from "./SystemSymbol.js";

/** Free space around a token, and the token of one cell all the small signs are drawn for. */
const GAP = 3.4, USUAL = 46;
const STATUSES = 3;

const healthText = (health: Health, say: UiLabels) => health.kind === "words" ? health.text
  : health.kind === "share" ? say.hitsAbout(Math.round(health.share * 100)) : say.hitsOf(health.current, health.max, health.temp ?? 0);

function tokenName(token: TokenView, say: UiLabels) {
  const { fate, mark, odds, share } = token;
  return [
    token.name + (token.tag ? " " + token.tag : ""), say.side[token.side], token.health && healthText(token.health, say),
    fate && fate !== "alive" && say.figure[fate], token.prone && say.figure.prone, token.hidden && say.figure.hidden,
    ...(token.statuses ?? []).map(status => status.title), token.active && say.figure.active,
    mark === "locked" ? say.figure.target + ", " + say.chosen : mark && mark !== "possible" && say.figure[mark],
    odds && odds.percent + "%" + (odds.mode === "normal" ? "" : ", " + say.mode[odds.mode]), token.cover && say.coverIs(token.cover),
    share?.text, share?.mode && share.mode !== "normal" && say.mode[share.mode],
  ].filter(Boolean).join(", ");
}

/** Numbers stay in the accessible name. Words have no bar: it would tell more than they do. */
function Bar({ health }: { health: Exclude<Health, { kind: "words" }> }) {
  const exact = health.kind === "exact", temp = exact ? Math.max(0, health.temp ?? 0) : 0;
  const whole = exact ? Math.max(1, health.max, health.current + temp) : 1;
  const left = Math.max(0, Math.min(1, exact ? health.current / whole : health.share));
  const low = exact ? health.current * 2 < health.max : health.share < .5;
  return <span className="ui-token-bar" data-part="token-bar" data-low={low || undefined}>
    <i style={{ width: left * 100 + "%" }}/>{temp > 0 && <i data-temp="" style={{ width: temp / whole * 100 + "%" }}/>}
  </span>;
}

const Sight = () => <svg className="ui-token-aim" viewBox="-33 -33 66 66" aria-hidden="true">
  <path d="M0-29V-21M0 29V21M-29 0H-21M29 0H21"/><path d="M0-28V-22M0 28V22M-28 0H-22M28 0H22"/>
</svg>;

/** One creature on the map. The place and the signs come from its view, a hidden fact simply does not come.
 * Events and children lie above the token, so its fading does not touch them. */
export function Token({ token, onTap, onHold, children, "data-testid": testId }: {
  token: TokenView; onTap?(e: { shift: boolean }): void; onHold?(): void; children?: ReactNode; "data-testid"?: string;
}) {
  const say = useLabels(), cell = useCell();
  const { mark, fate = "alive", health, statuses = [], facing, odds, share } = token;
  const size = (token.span ?? 1) * cell - GAP * 2, scale = Math.max(.5, Math.min(1.8, size / USUAL));
  const name = tokenName(token, say), room = size - 8 * scale;
  const picture = token.image ? <img alt="" src={token.image} width={room} height={room} draggable={false}/> : token.art && <Art art={token.art} size={room}/>;
  const inside = <>
    <span className="ui-token-face" data-part="token-face">
      {picture ? <span className="ui-token-art" data-part="token-art" style={facing === undefined ? undefined : { rotate: facing + "deg" }}>{picture}</span>
        : <b style={{ fontSize: size * .43 }}>{Array.from(token.name.trim())[0]?.toUpperCase()}</b>}
    </span>
    {facing !== undefined && <span className="ui-token-nose" data-part="token-nose" style={{ rotate: facing + "deg" }}/>}
    {(mark === "target" && token.side !== "party" || mark === "locked") && <Sight/>}
    {fate !== "alive" && <span className="ui-token-fate">{fate === "down" ? "✚" : <Shape id={fate === "stable" ? "yes" : "no"}/>}</span>}
    {token.side && <Shape id={token.side} className="ui-token-side"/>}
    {token.prone && <span className="ui-token-prone"><svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-8-4 0 4 8-4"/></svg></span>}
    {health && health.kind !== "words" && <Bar health={health}/>}
    {token.tag && <span className="ui-token-tag">{token.tag}</span>}
    {mark === "spared" && <span className="ui-token-sign"><SystemSymbol id="system:shield" size={12 * scale} stroke={3}/></span>}
    {mark === "harmed" && <span className="ui-token-sign"><SystemSymbol id="system:alert-triangle" size={12 * scale} stroke={2.6}/></span>}
    {mark === "chaser" && <span className="ui-token-sign"><Shape id="reaction"/></span>}
    {token.cover && <span className="ui-token-cover"><SystemSymbol id="system:shield" size={11 * scale} stroke={3}/>+{token.cover}</span>}
    {statuses.length > 0 && <span className="ui-token-statuses" data-part="statuses">
      {statuses.slice(-STATUSES).map((status, i) => <Art key={i} art={status.art} size={14 * scale}/>)}
      {statuses.length > STATUSES && <span>+{statuses.length - STATUSES}</span>}
    </span>}
    {odds && <span className="ui-token-odds" data-mode={odds.mode} data-inside={odds.inside || undefined} data-beside={odds.beside || undefined}>{odds.percent}%
      {odds.mode !== "normal" && <SystemSymbol id={odds.mode === "advantage" ? "system:advantage" : "system:disadvantage"}/>}</span>}
    {share && !odds && <span className="ui-token-odds" data-share="" data-inside="" data-mode={share.mode ?? "normal"}>{share.text}
      {share.mode && share.mode !== "normal" && <SystemSymbol id={share.mode === "advantage" ? "system:advantage" : "system:disadvantage"}/>}</span>}
  </>;
  const ghost = token.ghost === "cell" ? mark === "target" && <Sight/>
    : token.ghost && <div className="ui-token-body" data-part="token-body" role="img" aria-label={name} data-testid={testId}><span className="ui-token-called">{token.name}</span></div>;
  return <div className="ui-token" data-token={token.id} data-at={token.at.x + ":" + token.at.y} data-ghost={token.ghost} data-side={token.side} data-mark={mark} data-fate={fate}
    data-mine={token.mine || undefined} data-active={token.active || undefined} data-selected={token.selected || undefined} data-hidden={token.hidden || undefined} data-dim={token.dim || undefined}
    style={{ left: token.at.x * cell + GAP, top: token.at.y * cell + GAP, width: size, height: size, "--c": token.color, "--ui-tok": scale } as CSSProperties}>
    {token.ghost ? ghost : onTap || onHold
      ? <Button className="ui-token-body" data-part="token-body" aria-label={name} pressed={token.selected} data-testid={testId}
          onClick={onTap && (e => onTap({ shift: e.shiftKey }))} onLongPress={onHold}>{inside}</Button>
      : <div className="ui-token-body" data-part="token-body" role="img" aria-label={name} data-testid={testId}>{inside}</div>}
    {!!token.fx?.length && <div className="ui-token-fx">{token.fx.map(fx => <FieldEffect key={fx.id} fx={fx}/>)}</div>}
    {children}
  </div>;
}
