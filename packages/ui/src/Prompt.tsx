import { useEffect, useRef, useState } from "react";
import { AimPrice } from "./AimPrice.js";
import { CornerActions, OPTIONS } from "./Arc.js";
import { Art } from "./Art.js";
import { Button } from "./Button.js";
import { damageColor } from "./damage.js";
import { damageLabel } from "./DamageType.js";
import { AttackBonus, Die, Modifier, SaveDC } from "./Dice.js";
import { Face } from "./Face.js";
import { useLabels } from "./labels.js";
import { EffectsPreview } from "./Mechanics.js";
import { SystemMessage } from "./Notice.js";
import type { Hand, PromptAnswer, Question } from "./play.js";
import { Shape } from "./Shape.js";
import { Signs } from "./Signs.js";
import { SystemSymbol } from "./SystemSymbol.js";

const Against = () => <i aria-hidden="true"><Shape id="to"/></i>;

function Shield({ ac, better }: { ac: number; better?: number }) {
  const say = useLabels(), named = (value: number) => say.armorClass + " " + value;
  return <span className="play-versus-ac">
    <b role="img" aria-label={named(ac)}>{ac}</b>
    {better !== undefined && better !== ac && <><i aria-hidden="true"><SystemSymbol id="system:arrow-right"/></i><b className="play-versus-up" role="img" aria-label={named(better)}>{better}</b></>}
  </span>;
}

/** The amount is absent while the player knows only the type. */
function DamageSign({ type, amount }: { type?: string; amount?: number }) {
  const say = useLabels();
  return <span className="play-versus-damage" data-damage-type={type} style={type ? { color: damageColor(type) } : undefined}>
    {type && <Art art={"damage:" + type} size={28}/>}{amount !== undefined && <b>{amount}</b>}
    {type && <span className="mechanic-voice">{damageLabel(type, say)}</span>}
  </span>;
}

const topic = (question: string) => question.replace(/\?$/, "");
/** What the answer does. asked: the question has named it already. */
function Chosen({ answer: { label, does, signs = [] }, asked }: { answer: PromptAnswer; asked: boolean }) {
  if (asked && !does && !signs.length) return null;
  return <small>{!asked && label}{does && <> <b>{does}</b></>}{signs.length > 0 && <> <Signs items={signs}/></>}</small>;
}
/** Everything is counted by the server: nothing here is added up. */
function Facing({ question: q, answer }: { question: Question; answer?: PromptAnswer }) {
  const say = useLabels();
  switch (q.kind) {
    case "hit": return <>
      {q.total === undefined ? <b className="play-versus-crit">{say.outcome.crit}</b>
        : <span><Art art="die:D20" size={34}/><span className="mechanic-voice">{say.enemyRoll} </span><b>{q.total}</b></span>}
      {/* A better armour class does not save from a natural 20. */}
      <Against/><Shield ac={q.ac} better={q.total === undefined ? undefined : answer?.ac}/>
      {answer?.does && answer.ac === undefined && <span className="play-versus-text"><small>{answer.label} <b>{answer.does}</b></small></span>}
      {!answer?.does && !!answer?.signs?.length && answer.ac === undefined && <span className="play-versus-text"><small>{answer.label} <Signs items={answer.signs}/></small></span>}
      {answer?.ac !== undefined && (q.total === undefined || q.total >= answer.ac) && <small className="play-versus-vain">{say.hitsAnyway}</small>}
    </>;
    case "soften": return <>{q.damage.map((part, i) => <DamageSign key={i} {...part}/>)}</>;
    case "strike": return <><Art art={q.art} size={40}/><AttackBonus bonus={q.bonus}/><EffectsPreview parts={q.effects}/></>;
    case "path": return <>
      {q.hits.map((hit, i) => <span key={i} className="play-versus-foe">
        <Face name={hit.name} art={hit.art} image={hit.image} color={hit.color} tag={hit.tag} size={34} named/>
        {hit.bonus !== undefined && <AttackBonus bonus={hit.bonus}/>}
        {hit.effects?.length ? <EffectsPreview parts={hit.effects}/> : hit.type && <DamageSign type={hit.type}/>}
      </span>)}
      {q.hits.length > 0 && q.ac !== undefined && <><Against/><Shield ac={q.ac}/></>}
      {q.hazards?.map((hazard, i) => <span key={i} className="play-versus-hazard"><Art art={hazard.art} size={30}/>{say.cellsOf(hazard.name, hazard.count)}</span>)}
    </>;
    case "roll": return <>
      <Art art={q.art} size={40}/>
      <span className="play-versus-roll">{q.from && <small>{q.from}</small>}
        <span>{q.ability && <b>{q.ability}</b>}<AttackBonus bonus={q.bonus}/>
          {q.dice?.map(({ d, negative }, i) => <span key={i} className="play-versus-die">{negative ? "−" : "+"}<Die die={d} size={20}/></span>)}</span></span>
      {q.mode && q.mode !== "normal" && <span className="play-versus-mode" data-roll-mode={q.mode} role="img" aria-label={say.modeShort[q.mode]}>
        <SystemSymbol id={q.mode === "advantage" ? "system:advantage" : "system:disadvantage"} size={18}/></span>}
      {q.dc !== undefined && <SaveDC ability="" dc={q.dc}/>}
    </>;
    case "choice": return <>{q.by ? <Face {...q.by} size={44}/> : q.art && <Art art={q.art} size={40}/>}
      <span className="play-versus-text">{q.text}{q.more ? <small>{q.more}</small> : answer && <Chosen answer={answer} asked={topic(q.text) === answer.label || topic(q.text).endsWith(": " + answer.label)}/>}</span></>;
  }
}

/** What happened, beside the answer. */
export function VersusPlate({ question, answer, onUpcast, hand = "right" }: { question: Question; answer?: PromptAnswer; onUpcast?(): void; hand?: Hand }) {
  return <SystemMessage role="status" className="play-plate play-versus" data-hand={hand} data-question={question.kind} data-answer={answer?.key}>
    <Facing question={question} answer={answer}/>
    {!!answer?.softens?.length && <span className="play-versus-up">−<EffectsPreview parts={answer.softens}/></span>}
    {answer?.price !== undefined && <AimPrice value={answer.price} onUpcast={onUpcast}/>}
  </SystemMessage>;
}

/** One question gets one answer: a second tap may come before the host marks the first one as pending. */
function useOnce(pending: boolean | undefined, subject: string) {
  const sent = useRef(false);
  useEffect(() => { if (!pending) sent.current = false; }, [pending, subject]);
  return (send: () => void) => {
    if (pending || sent.current) return;
    sent.current = true;
    send();
  };
}

/** One answer paid for in different ways is one button: its price is the switch, as it is while aiming. */
function kinds(answers: readonly PromptAnswer[]): PromptAnswer[][] {
  const all: PromptAnswer[][] = [], paid = (a: PromptAnswer) => JSON.stringify(a.price);
  for (const one of answers) {
    const same = all.find(([a]) => a!.label === one.label && a!.art === one.art && !a!.reaction === !one.reaction);
    if (same?.every(a => paid(a) !== paid(one))) same.push(one); else all.push([one]);
  }
  return all;
}
/** What tells apart the answers drawn alike: «14» and «3» of the same portent, or the word itself when it is short: «Вверх» and «Вниз», «Один» of «Один, опасность до 2». */
const signOf = (one: PromptAnswer, answers: readonly PromptAnswer[]) => {
  if (one.mark || !answers.some(a => a !== one && a.art === one.art)) return one.mark ? { mark: one.mark } : {};
  const first = (a: PromptAnswer) => a.label.split(/[ ,:]/)[0]!, short = one.label.length <= 10 ? one.label : answers.some(a => a !== one && first(a) === first(one)) ? "" : first(one);
  const mark = one.does ?? (short.length <= 10 ? short : undefined);
  return mark ? { mark } : {};
};
const named = ({ label, does }: PromptAnswer) => does ? label + " " + does : label;

/** A question with its answers. null means "no". Silence is not an answer: there is no timer and no key that answers. */
export function ReactionPrompt({ question, answers, decline, onAnswer, onHold, looked, onLook, pending, hand = "right" }: {
  question: Question; answers: readonly PromptAnswer[]; decline?: { label: string; testId?: string };
  onAnswer(key: string | null): void; onHold?(key: string): void; pending?: boolean; hand?: Hand;
  /** The answer looked at now, when the map picks it as well. */ looked?: string; onLook?(key: string): void;
}) {
  const say = useLabels(), subject = JSON.stringify([question, answers.map(a => a.key)]);
  const [picked, pick] = useState<{ subject: string; key?: string }>({ subject });
  // The next question starts from its own first answer.
  if (picked.subject !== subject) pick({ subject });
  const now = onLook ? looked : picked.key;
  const once = useOnce(pending, subject);
  const all = kinds(answers), group = all.find(same => same.some(a => a.key === now)) ?? all[0] ?? [];
  const answer = group.find(a => a.key === now) ?? group[0], take = (key: string) => { if (!pending) (onLook ?? (key => pick({ subject, key })))(key); };
  // «Призыв животных» offers eighty of them: names in a list instead of a dozen turns of the arc.
  const listed = all.length > OPTIONS.length + 1;
  return <div className="play-ask" data-part="ask" aria-busy={pending || undefined}>
    {listed && <div className="play-answers" data-part="answers" data-hand={hand}>{all.map(([first]) => first!).sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })).map(a =>
      <Button key={a.key} data-key={a.key} data-testid={a.testId} pressed={group.includes(a)} disabled={pending} onClick={() => take(a.key)}>{named(a)}</Button>)}</div>}
    <VersusPlate question={question} answer={answer} hand={hand}
      onUpcast={group.length > 1 ? () => take(group[(group.indexOf(answer!) + 1) % group.length]!.key) : undefined}/>
    <CornerActions hand={hand}
      main={{ art: answer?.art ?? "die:D20", label: answer ? named(answer) : say.choose, reaction: answer?.reaction, testId: answer?.testId,
        disabled: !answer || pending, onTap: () => { if (answer) once(() => onAnswer(answer.key)); } }}
      cancel={decline && { ...decline, answer: true, onTap: () => once(() => onAnswer(null)) }}
      options={listed ? [] : all.filter(same => same !== group).map(([first]) => first!).map(a => ({ key: a.key, name: named(a), art: a.art, cost: a.reaction ? "reaction" : "free", testId: a.testId, ...signOf(a, answers) }))}
      onOption={take} onHold={onHold}/>
  </div>;
}

/** The difficulty is never shown to a player, so there is no field for it. */
export function CheckRequest({ name, bonus, onRoll, onLater, pending, hand = "right" }: {
  name: string; bonus: number; onRoll(): void;
  /** The fight does not wait for this roll, so it may be put away. It answers nothing. */
  onLater?(): void; pending?: boolean; hand?: Hand;
}) {
  const say = useLabels(), once = useOnce(pending, name);
  return <div className="play-ask" data-part="ask" aria-busy={pending || undefined}>
    <SystemMessage role="status" className="play-plate play-check" data-hand={hand}><Art art="die:D20" size={34}/><span><small>{say.gmAsks}</small><h2>{name}</h2></span><Modifier value={bonus}/></SystemMessage>
    <CornerActions hand={hand} main={{ art: "die:D20", label: say.roll + ". " + name, disabled: pending, onTap: () => once(onRoll) }}
      cancel={onLater && { label: say.later, onTap: onLater }}/>
  </div>;
}

/** The table waits for somebody else. The corner has nothing to offer then, and the bottom stays free for the last roll. */
export function WaitSign({ text, hand = "right" }: { text: string; hand?: Hand }) {
  return <SystemMessage role="status" className="play-wait" data-part="wait" data-hand={hand}><SystemSymbol id="system:hourglass" size={24}/><b>{text}</b></SystemMessage>;
}

export function PlaceHint({ text }: { text: string }) {
  return <SystemMessage role="status" className="play-plate play-hint"><h2>{text}</h2></SystemMessage>;
}
