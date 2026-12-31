import type { ReactNode } from "react";
import { Art } from "./Art.js";
import { Button, IconButton } from "./Button.js";
import { damageId } from "./damage.js";
import { damageLabel } from "./DamageType.js";
import { Modifier } from "./Dice.js";
import { Shape } from "./Shape.js";
import { Face } from "./Face.js";
import { useLabels } from "./labels.js";
import { MechanicRow } from "./Mechanics.js";
import type { StudyPart, StudyView, StudyWay } from "./play.js";
import { Screen } from "./Screen.js";
import { SystemSymbol } from "./SystemSymbol.js";

type Fresh = readonly StudyPart[] | undefined;
const marks = (part: StudyPart, known: boolean, fresh: Fresh) =>
  ({ "data-part": part, "data-known": known || undefined, "data-fresh": known && fresh?.includes(part) || undefined });

/** An unknown number is a question mark, never a dash or a zero. */
export function VitalsRow({ ac, hp, speed, fresh, none }: {
  ac?: number; hp?: { current: number; max: number }; speed?: number; fresh?: readonly StudyPart[]; /** Not drawn. */ none?: readonly StudyPart[];
}) {
  const say = useLabels();
  return <div className="ui-vitals">
    {!none?.includes("ac") && <span className="ui-vitals-ac" role="img" aria-label={ac === undefined ? say.armorUnknown : say.armorClass + " " + ac} {...marks("ac", ac !== undefined, fresh)}>
      <SystemSymbol id="system:shield" size={44} stroke={1.3}/><b>{ac ?? "?"}</b></span>}
    {!none?.includes("hp") && <span role="img" aria-label={hp ? say.hitsOf(hp.current, hp.max, 0) : say.hitsUnknown} {...marks("hp", !!hp, fresh)}>
      <SystemSymbol id="system:heart" size={18}/><b>{hp ? hp.current + "/" + hp.max : "?"}</b></span>}
    {speed !== undefined && <span role="img" aria-label={say.speed + " " + speed} data-part="speed" data-known=""><SystemSymbol id="system:walk" size={18}/><b>{speed}</b></span>}
  </div>;
}

const HOW = { immune: "0", resist: "½", weak: "×2" } as const;
export function DefenceBadges({ list }: { list: NonNullable<StudyView["defence"]> }) {
  const say = useLabels();
  return <div className="ui-guards">{list.map(({ type, how }) => <span key={type + " " + how} data-how={how} role="img" aria-label={damageLabel(type, say) + ", " + say.defenceHow[how]}>
    {damageId(type) ? <Art art={"damage:" + damageId(type)} size={27}/> : <small>{damageLabel(type, say)}</small>}<b>{HOW[how]}</b>
  </span>)}</div>;
}

export function AbilitySix({ stats }: { stats: NonNullable<StudyView["stats"]> }) {
  const say = useLabels();
  return <div className="ui-six">{stats.map(({ label, score, save }) => <span key={label}>
    <small>{label}</small><b>{score}</b><span className="mechanic-voice">{say.save}</span><Modifier className="ui-six-save" value={save}/>
  </span>)}</div>;
}

/** A closed part is a title with a lock: no number, no amount, no difficulty. */
function Part({ part, title, known, fresh, children }: { part: string; title: string; known: boolean; fresh?: boolean; children?: ReactNode }) {
  const say = useLabels();
  return <section className="ui-study-part" data-part={part} data-known={known || undefined} data-fresh={known && fresh || undefined}>
    <h3><span>{title}</span>{!known && <span className="ui-study-lock" role="img" aria-label={say.unknown}><SystemSymbol id="system:lock" size={16}/></span>}</h3>
    {known && children}
  </section>;
}

/** What is known about a creature. An absent field is unknown, an empty list is known to be empty. */
export function StudyPanel({ study, ways, blocked, onBlocked, fresh, onRoll, onClose, outcome }: {
  study: StudyView; ways: readonly StudyWay[];
  /** Why a roll is impossible now, for all ways at once. Looking is always allowed. */
  blocked?: string | null;
  /** The reason leads somewhere: a roll that has been put away is taken up again. */
  onBlocked?(): void;
  /** Parts opened by the last roll: they appear with a glow. */
  fresh?: readonly StudyPart[];
  onRoll(key: string): void; onClose(): void;
  /** The plate of the roll, inside the window: a window above hides everything behind it. */
  outcome?: ReactNode;
}) {
  const say = useLabels(), { name, art, image, color, kind, wound, mood, ac, hp, speed, conditions, defence, guard, stats, acts, traits, none } = study;
  const isFresh = (part: StudyPart) => fresh?.includes(part), drawn = (part: StudyPart) => !none?.includes(part);
  return <Screen open label={say.studyOf(name)} className="ui-study" onClose={onClose}>
    <div className="ui-study-grid">
      <div className="ui-study-who" data-scroll="">
        <Face name={name} art={art} image={image} color={color} size={112}/>
        <h2>{name}</h2>{kind && <p>{kind}</p>}
        {wound !== undefined && <b className="ui-study-wound" {...marks("wound", true, fresh)}>{wound}</b>}
        {mood !== undefined && <span className="ui-study-mood" {...marks("mood", true, fresh)}><SystemSymbol id="system:mood-search" size={18}/>{mood}</span>}
      </div>
      <div className="ui-study-body" data-scroll="">
        <VitalsRow ac={ac} hp={hp} speed={speed} fresh={fresh} none={none}/>
        {/* Conditions are seen by everybody, so an empty list needs no line of its own. */}
        {conditions?.length !== 0 && <Part part="conditions" title={say.studyPart.conditions} known={!!conditions}>
          <div className="ui-study-lines">{conditions?.map((mark, i) => <span key={i}>{mark.art && <Art art={mark.art} size={24}/>}{mark.title}</span>)}</div></Part>}
        {drawn("defence") && <Part part="defence" title={say.studyPart.defence} known={!!defence} fresh={isFresh("defence")}>
          {defence?.length ? <DefenceBadges list={defence}/> : !guard && <p>{say.noDefence}</p>}{guard && <p>{guard}</p>}</Part>}
        {drawn("stats") && <Part part="stats" title={say.studyPart.stats} known={!!stats} fresh={isFresh("stats")}>{stats && <AbilitySix stats={stats}/>}</Part>}
        {drawn("acts") && <Part part="acts" title={say.studyPart.acts} known={!!acts} fresh={isFresh("acts")}>
          {acts?.length ? <div className="game-group">{acts.map(({ key, ...act }) => <MechanicRow key={key} kind="action" {...act}/>)}</div> : <p>{say.noActs}</p>}</Part>}
        {drawn("traits") && <Part part="traits" title={say.studyPart.traits} known={!!traits} fresh={isFresh("traits")}>
          {traits?.length ? traits.map((trait, i) => <p key={i} className="ui-study-trait"><b>{trait.name}{trait.text && "."}</b> {trait.text}</p>) : <p>{say.noTraits}</p>}</Part>}
      </div>
      <div className="ui-study-ways" role="group" aria-label={say.learnBy}>
        {blocked && ways.length > 0 && (onBlocked
          ? <Button className="ui-study-wait" data-part="blocked" onClick={onBlocked}><SystemSymbol id="system:dice-5" size={22}/><span>{blocked}</span></Button>
          : <small>{blocked}</small>)}
        {ways.map(way => {
          const label = way.name + ", " + (way.bonus < 0 ? "−" : "+") + Math.abs(way.bonus);
          return <Button key={way.key} className="ui-study-way" data-way={way.key} data-testid={way.testId} disabled={!!blocked}
            aria-label={blocked ? say.blockedBy(label, blocked) : label} aria-description={say.economy.action} onClick={() => onRoll(way.key)}>
            <SystemSymbol id={way.symbol} size={24} stroke={1.6}/><span data-line="">{way.name}</span><Modifier value={way.bonus}/><i aria-hidden="true"><Shape id="action"/></i>
          </Button>;
        })}
      </div>
    </div>
    {outcome}
    <IconButton className="ui-study-close" label={say.close} onClick={onClose}><SystemSymbol id="system:x" size={22}/></IconButton>
  </Screen>;
}
