import { CornerActions, arcPlace } from "./Arc.js";
import { Art } from "./Art.js";
import { Button, IconButton } from "./Button.js";
import { Modifier } from "./Dice.js";
import { Face } from "./Face.js";
import { useLabels } from "./labels.js";
import { SystemMessage } from "./Notice.js";
import { TableButton } from "./Offline.js";
import type { ActionTile, EffectView, Fate, Hand, SkillView } from "./play.js";
import { Screen } from "./Screen.js";
import { Shape } from "./Shape.js";
import { SignLines } from "./Signs.js";
import { SystemSymbol } from "./SystemSymbol.js";

type Fallen = Exclude<Fate, "alive">;

/** Core resets the count of a stable hero, three failures are death whatever the count says. */
const shown = (fate: Fallen, ok: number, fail: number) => fate === "stable" ? [0, 0] : [ok, fate === "dead" ? 3 : fail];
const Scale = ({ kind, count }: { kind: "ok" | "fail"; count: number }) => <span className="ui-death-scale" data-kind={kind} aria-hidden="true">
  {[0, 1, 2].map(i => <i key={i} data-on={i < count || undefined}><Shape id={kind === "ok" ? "yes" : "no"}/></i>)}
</span>;

/** Three successes and three failures. The same for the phone, the GM and the shared screen. */
export function DeathMarks({ ok, fail, fate = "down", size = "phone", text }: {
  ok: number; fail: number; fate?: Fallen; size?: "panel" | "phone" | "tv"; text?: string;
}) {
  const say = useLabels(), [good, bad] = shown(fate, ok, fail);
  const label = fate === "stable" ? say.stableOut : fate === "dead" ? say.figure.dead : say.deathCount(good, bad);
  return <span className="ui-death" data-size={size} data-fate={fate} role="img" aria-label={text ? text + ", " + label : label}>
    <Scale kind="ok" count={good}/>{text && <b>{text}</b>}<Scale kind="fail" count={bad}/>
  </span>;
}

/** Zero hits: one decision and two scales, the map stays visible through the haze. */
export function DownPanel({ name, art, image, color, ok, fail, fate, waiting, onRoll, options = [], onOption, onHold, hand = "right" }: {
  name: string; art?: string; image?: string; color: string; ok: number; fail: number; fate: Fallen; waiting?: boolean; onRoll?(): void; hand?: Hand;
  /** What may still be done lying there. Without a save to throw the first of them takes its place. */
  options?: readonly ActionTile[]; onOption?(key: string): void; onHold?(key: string): void;
}) {
  const rolls = fate === "down" && !waiting && !!onRoll, [first, ...rest] = options;
  const say = useLabels(), [good, bad] = shown(fate, ok, fail);
  return <>
    <div className="play-down-haze"/>
    <SystemMessage role="status" className="play-plate play-down ui-death" data-hand={hand} data-part="down" data-size="phone" data-fate={fate}>
      <Scale kind="ok" count={good}/>
      <span className="play-down-who"><Face {...{ name, art, image, color, fate }} size={44}/><span className="mechanic-voice">{name}</span>
        <b>{fate === "dead" ? say.figure.dead : fate === "stable" ? say.stableOut : waiting ? say.awaitsTurn : say.figure.down}</b>
        {fate === "down" && <span className="mechanic-voice">{say.deathCount(good, bad)}</span>}
        {first && <span className="play-down-can">{options.map(option => option.name).join(", ")}</span>}</span>
      <Scale kind="fail" count={bad}/>
    </SystemMessage>
    {(rolls || first) && <CornerActions hand={hand} options={rolls ? options : rest} onOption={onOption} onHold={onHold}
      main={rolls ? { art: "die:D20", label: say.roll + ". " + say.save, onTap: onRoll } : { art: first.art, label: first.name, onTap: () => onOption?.(first.key) }}/>}
  </>;
}

/** The meaning is a sign as well as the colour of the frame. */
const ToneSign = ({ tone }: { tone: EffectView["tone"] }) => <i className="ui-effects-sign" aria-hidden="true">
  {tone === "own" ? <Art art="condition:concentration" size={14}/> : <SystemSymbol id={tone === "good" ? "system:increase" : "system:decrease"}/>}
</i>;

export function EffectPile({ effects, onTap, "data-testid": testId }: { effects: readonly EffectView[]; onTap(): void; "data-testid"?: string }) {
  const say = useLabels();
  if (!effects.length) return null;
  return <Button className="ui-effects-pile" data-testid={testId} aria-label={say.effectsNamed(effects.map(e => e.name).join(", "))} onClick={onTap}>
    {effects.slice(0, 3).map(effect => <span key={effect.key} data-tone={effect.tone}><Art art={effect.art} size={28}/><ToneSign tone={effect.tone}/></span>)}
    {effects.length > 3 && <b>+{effects.length - 3}</b>}
  </Button>;
}

/** Stands inside a card of its host, over the fight and in the personal sheet. */
export function EffectList({ effects, onEnd }: { effects: readonly EffectView[]; onEnd?(key: string): void }) {
  const say = useLabels();
  if (!effects.length) return <p className="ui-effects-none">{say.noEffects}</p>;
  return <ul className="ui-effects">{effects.map(({ key, art, name, what, signs, way, end, from, left, tone }) => <li key={key} data-effect-key={key} data-tone={tone}>
    <span className="ui-effects-art"><Art art={art} size={44}/><ToneSign tone={tone}/></span>
    <div>
      <b>{name}</b>{left && <em>{left}</em>}<div className="ui-effects-what">{what && <p>{what}</p>}{signs && <SignLines items={signs}/>}</div>{way && <p data-part="way">{way}</p>}{from && <small>{say.fromWhom(from)}</small>}
      {(end || tone === "own") && onEnd && <TableButton variant="secondary" data-part="end" onClick={() => onEnd(key)}>{end ?? say.endConcentration}</TableButton>}
    </div>
  </li>)}</ul>;
}

/** Outside a fight there is no queue and no price. A button without its handler is not there. The last one is the big one. */
export function FreePad({ onSheet, onItems, onActs, onHide, onCheck, hand = "right" }: {
  onSheet(): void; onItems?(): void; /** Healing, spells and abilities on the arc. */ onActs?(): void;
  /** Only where there is something to hide behind. */ onHide?(): void; onCheck?(): void; hand?: Hand;
}) {
  const say = useLabels();
  return <div className="play-free" data-hand={hand}>
    <Button data-part="sheet" aria-label={say.openHeroSheet} onClick={onSheet}><SystemSymbol id="system:user" size={24} stroke={1.6}/>{say.heroSheet}</Button>
    {onItems && <Button data-part="items" onClick={onItems}><SystemSymbol id="system:backpack" size={24} stroke={1.6}/>{say.things}</Button>}
    {onActs && <Button data-part="acts" data-main={onCheck ? undefined : ""} onClick={onActs}>
      <SystemSymbol id="system:sparkles" size={onCheck ? 24 : 36} stroke={onCheck ? 1.6 : 1.5}/>{say.studyPart.acts}</Button>}
    {onHide && <Button data-part="hide" onClick={onHide}><Art art="feature:base:hide" size={26}/>{say.sneak}</Button>}
    {onCheck && <Button data-part="check" data-main="" onClick={onCheck}><SystemSymbol id="system:dice-5" size={36} stroke={1.5}/>{say.check}</Button>}
  </div>;
}

export function SkillGrid({ skills, onPick, onClose }: { skills: readonly SkillView[]; onPick(id: string): void; onClose(): void }) {
  const say = useLabels();
  return <Screen open label={say.pickSkill} className="play-skills" onClose={onClose}>
    <header><h2>{say.pickSkill}</h2><IconButton label={say.close} onClick={onClose}><SystemSymbol id="system:x" size={21}/></IconButton></header>
    <div className="play-skills-grid" data-scroll="">{skills.map(({ id, name, bonus, proficient }) => <Button key={id} data-skill={id} data-proficient={proficient || undefined}
      aria-description={proficient ? say.proficiency.prof : undefined} onClick={() => onPick(id)}><span>{name}</span><Modifier value={bonus}/></Button>)}</div>
  </Screen>;
}

/** The hero has rolled. text: whom the table waits for, the others when it is left out. */
export function InitiativeWait({ hand = "right", text }: { hand?: Hand; text?: string }) {
  const say = useLabels();
  return <div className="play-arc" data-hand={hand}>
    <SystemMessage role="status" className="play-dice-wait" style={arcPlace(0, 0, 78, hand)}><Art art="die:D20" size={52}/><span className="mechanic-voice">{text ?? say.waitOthers}</span></SystemMessage>
  </div>;
}
