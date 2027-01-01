import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type DragEvent, type ReactNode } from "react";
import { DAMAGE_TYPES } from "@garizs/dnd-core/damageTypes";
import { formatMod } from "@garizs/dnd-core/notation";
import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { damageColor } from "../damage.js";
import { Modifier } from "../Dice.js";
import { economyShape, Shape } from "../Shape.js";
import { FileField, SelectField, TextAreaField, TextField } from "../Fields.js";
import { useLabels } from "../labels.js";
import type { DieFace, TurnCost } from "../model.js";
import { DiceRow, prefersReducedMotion } from "../RolledDice.js";
import { ActButton, Face, type Extra } from "./base.js";
import { ArtPicker, Pick, Popover, Stepper, Swatches, ToolButton } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { ActView, FaceView, MarkView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";
import { guardMark } from "./StatBlock.js";

/** rule is the number by the rules. A different value was entered by the game master. */
export interface NumberView { value: number; min: number; max: number; by?: number; rule?: number }
type Guard = "immune" | "resist" | "weak";
type Distance = { id: string; name: string; number: NumberView | null };
/** quiet: by the rules and seen elsewhere, so it is offered by the plus. Without plain the number has a sign: +2. */
type Own = { id: string; name: string; number: NumberView; quiet?: boolean; plain?: boolean };
export interface BodyView {
  face: FaceView; note: string;
  type: string; types: readonly { id: string; name: string }[];
  size: string; sizes: readonly { id: string; name: string; short: string }[];
  ac: NumberView; dice: NumberView; /** Dice and their bonus in one ready phrase. */ hpText: string; hp: NumberView;
  /** The first speed is walking, it is always in sight. */
  speeds: readonly Distance[]; senses: readonly Distance[];
  /** null is not trained. twice is the doubled mastery. */
  skills?: readonly (Distance & { twice?: boolean })[];
  /** Numbers that follow from the rules and may be replaced. */
  numbers?: readonly Own[];
  languages?: string;
  /** Pictures of the game master, apart from the drawings. */ photos?: readonly { id: string; name: string; image: string }[];
  scores: readonly { id: string; name: string; score: NumberView; save: number; trained: boolean; /** The save by the rules, when save is the game master's own. */ saveRule?: number }[];
  guards: readonly { id: string; name: string; how: Guard | null }[];
  sturdy: readonly { id: string; name: string; art: string; on: boolean }[];
  traits: readonly { id: string; name: string; about: string; sign: SignId; on: boolean; number?: NumberView }[];
}
export type BodyChange =
  | { set: "name" | "note" | "type" | "size" | "color" | "art"; value: string }
  | { set: "image"; file: File | null } | { set: "photo" | "languages"; value: string }
  | { set: "skill"; id: string; level: 1 | 2 | null } | { set: "number"; id: string; value: number | null }
  /** null is the number by the rules. */
  | { set: "ac" | "dice" | "hp"; value: number | null }
  /** null takes the speed or the sense away. */
  | { set: "speed" | "sense"; id: string; value: number | null }
  | { set: "score"; id: string; value: number }
  | { set: "trained" | "sturdy" | "trait"; id: string; on: boolean }
  | { set: "traitNumber"; id: string; value: number }
  | { set: "guard"; id: string; how: Guard | null };

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const within = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** A step that knows the number by the rules and the way back to it. */
function NumberStep({ label, number: { value, min, max, by, rule }, show, onChange, onRule, ...props }: {
  label: string; number: NumberView; show?: (value: number) => string; onChange(value: number): void;
  /** Without it the number by the rules is sent as an ordinary one. */
  onRule?(): void;
} & Extra) {
  const say = useTableLabels().mob;
  const own = rule !== undefined && rule !== value, back = () => onRule ? onRule() : onChange(rule!);
  return <span {...props} className="tb-own" data-own={own || undefined}>
    <Stepper label={label} value={value} min={min} max={max} by={by} show={show?.(value)} own={own} onChange={next => next === rule ? back() : onChange(next)}/>
    {own && <ToolButton className="tb-own-back" data-part="back" sign="edit" signSize={14} hint={say.byRule(show ? show(rule) : String(rule))}
      label={say.about(label, say.byRule(show ? show(rule) : String(rule)))} onClick={back}><Sign id="undo" size={14}/></ToolButton>}
  </span>;
}

/** The column around may scroll: a panel opened at its end comes into sight. */
function Seen({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // Braces: newer browsers answer with a promise, an effect must not return it.
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, []);
  return <div ref={box} className="tb-seen">{children}</div>;
}
const Drop = ({ children, ...props }: ComponentProps<typeof Popover>) => <Popover {...props}><Seen>{children}</Seen></Popover>;

// ── Body ──

/** Where a new speed or sense starts. The game master changes it at once. */
const firstDistance = { speed: 30, sense: 60 };

/** Named numbers in a row, the missing ones by the plus. */
function Numbers<T extends Distance>({ part, title, add, sign, list, always = () => false, show, onChange, onRule, onAdd, onRemove, children }: {
  part: string; title: string; add: string; sign: SignId; list: readonly T[]; /** In sight without a number too. */ always?(i: number): boolean; show(value: number, item: T): string;
  onChange(id: string, value: number): void; onRule?(id: string): void; onAdd(item: T): void; onRemove?(id: string): void; children?(item: T): ReactNode;
}) {
  const say = useTableLabels().mob;
  const [open, setOpen] = useState(false);
  const hidden = list.filter((item, i) => !item.number && !always(i));
  if (!list.length) return null;
  return <div className="tb-body-distances" data-part={part} role="group" aria-label={title}>
    <span className="tb-body-sign" data-hint={title}><Sign id={sign} size={22}/></span>
    {list.map((item, i) => (item.number || always(i)) && <span key={item.id} className="tb-body-distance" data-id={item.id}>
      <small>{item.name}</small>
      <NumberStep label={item.name} number={item.number ?? { value: 0, min: 0, max: 999, by: 5 }} show={value => show(value, item)} onChange={value => onChange(item.id, value)} onRule={onRule && (() => onRule(item.id))}/>
      {children?.(item)}
      {onRemove && !always(i) && <ToolButton data-part="remove" sign="close" signSize={15} hint={say.remove(item.name)} onClick={() => onRemove(item.id)}/>}
    </span>)}
    {!!hidden.length && <span className="tb-anchor">
      <ToolButton data-part="add" className="tb-add" sign="plus" signSize={18} hint={add} expanded={open} onClick={() => setOpen(!open)}/>
      <Drop open={open} label={add} onClose={() => setOpen(false)}><div className="tb-menu">
        {hidden.map(item => <Button key={item.id} data-id={item.id} onClick={() => { setOpen(false); onAdd(item); }}>{item.name}</Button>)}
      </div></Drop>
    </span>}
  </div>;
}
function Distances({ set, title, add, sign, list, onChange }: {
  set: "speed" | "sense"; title: string; add: string; sign: SignId; list: readonly Distance[]; onChange(change: BodyChange): void;
}) {
  const say = useTableLabels().mob, put = (id: string, value: number | null) => onChange({ set, id, value });
  return <Numbers part={set} title={title} add={add} sign={sign} list={list} always={i => set === "speed" && i === 0} show={say.feet} onChange={put} onRemove={id => put(id, null)}
    onAdd={({ id }) => put(id, set === "speed" ? list[0].number?.value || firstDistance.speed : firstDistance.sense)}/>;
}

const nextGuard = (how: Guard | null): Guard | null => how === null ? "resist" : how === "resist" ? "immune" : how === "immune" ? "weak" : null;

export function BodyEditor({ body, colors, faces, onChange, autoFocus, className, ...props }: {
  body: BodyView; colors: readonly { value: string; name: string }[]; faces: readonly MarkView[]; onChange(change: BodyChange): void;
  /** A creature has just been made: its name is selected and ready to be typed over. */
  autoFocus?: boolean;
} & Extra) {
  const say = useTableLabels().mob;
  const [open, setOpen] = useState(false), [over, setOver] = useState(false);
  /** Asked for by the plus: they stay in sight on the number by the rules too, otherwise it could not be stepped over. */
  const [asked, ask] = useState<readonly string[]>([]);
  const name = useRef<HTMLInputElement>(null), first = useRef(autoFocus);
  useEffect(() => { if (first.current) name.current?.select(); }, []);
  const { face, type, types, skills = [], numbers = [], languages, photos = [] } = body;
  /** A picture can be thrown anywhere on the body. Whatever else is dragged goes its own way. */
  const carries = (event: DragEvent) => event.dataTransfer.types.includes("Files");
  return <section data-id={face.id} {...props} className={classes("tb-body", className)} aria-label={say.body} data-drop={over || undefined}
    onDragOver={event => { if (carries(event)) { event.preventDefault(); setOver(true); } }}
    onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
    onDrop={event => {
      if (!carries(event)) return;
      event.preventDefault();
      event.stopPropagation();
      setOver(false);
      const file = event.dataTransfer.files[0];
      if (file) onChange({ set: "image", file });
    }}>
    <div className="tb-body-who">
      <span className="tb-anchor">
        <Button className="tb-body-face" data-part="portrait" aria-label={say.portrait} data-hint={say.portrait} expanded={open} onClick={() => setOpen(!open)}><Face unit={face} size={80}/></Button>
        <Drop open={open} label={say.portrait} onClose={() => setOpen(false)}><div className="tb-body-picture">
          <FileField label={<><Sign id="photo" size={18}/>{say.picture}</>} labelClassName="tb-file" accept="image/png,image/jpeg,image/webp" data-part="image" onChange={event => {
            const field = event.currentTarget, file = field.files?.[0];
            if (file) { setOpen(false); onChange({ set: "image", file }); }
            // The same file can be chosen once more.
            field.value = "";
          }}/>
          {face.image && <ToolButton data-part="image-off" sign="trash" signSize={16} hint={say.dropPicture} onClick={() => onChange({ set: "image", file: null })}>{say.dropPicture}</ToolButton>}
          {!!photos.length && <><small>{say.photos}</small><div className="tb-body-photos" role="group" aria-label={say.photos}>{photos.map(({ id, name, image }) =>
            <Button key={id} data-part="photo" data-id={id} aria-label={name} data-hint={name} onClick={() => { setOpen(false); onChange({ set: "photo", value: id }); }}><Face unit={{ id, name, color: face.color, image }} size={40}/></Button>)}</div></>}
          <ArtPicker label={say.drawing} options={faces} value={face.image ? undefined : face.art} size={36} columns={6} onPick={value => { setOpen(false); onChange({ set: "art", value }); }}/>
        </div></Drop>
      </span>
      <div>
        <TextField ref={name} className="tb-name" data-part="name" aria-label={say.name} autoComplete="off" value={face.name} onValueChange={value => onChange({ set: "name", value })}/>
        <Swatches label={say.color} colors={colors} value={face.color} onChange={value => onChange({ set: "color", value })}/>
      </div>
    </div>

    <div className="tb-body-vitals">
      <span data-part="ac"><small><Sign id="shield" size={16}/>{say.ac}</small><NumberStep label={say.ac} number={body.ac} onChange={value => onChange({ set: "ac", value })} onRule={() => onChange({ set: "ac", value: null })}/></span>
      <span data-part="hp"><small><Sign id="heart" size={16}/>{say.hits}</small><NumberStep label={say.hits} number={body.hp} onChange={value => onChange({ set: "hp", value })} onRule={() => onChange({ set: "hp", value: null })}/></span>
      <span data-part="dice"><small><Sign id="dice" size={16}/>{say.dice}</small><NumberStep label={say.dice} number={body.dice} onChange={value => onChange({ set: "dice", value })} onRule={() => onChange({ set: "dice", value: null })}/>
        {body.hpText && <small className="tb-body-formula">{body.hpText}</small>}</span>
    </div>
    <div className="tb-body-kind">
      <span className="tb-body-sizes" data-part="size" role="group" aria-label={say.size}>{body.sizes.map(({ id, name, short }) =>
        <Pick key={id} data-id={id} on={body.size === id} hint={name} onClick={() => onChange({ set: "size", value: id })}>{short}</Pick>)}</span>
      <SelectField className="tb-choice" data-part="type" aria-label={say.type} data-hint={say.type} value={type} onValueChange={value => onChange({ set: "type", value })}>
        {/* Creatures of earlier versions have a type typed by hand. */}
        {!types.some(({ id }) => id === type) && <option value={type}>{type || "—"}</option>}
        {types.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </SelectField>
    </div>

    <div className="tb-body-scores" role="group" aria-label={say.part.stats}>{body.scores.map(({ id, name, score, save, trained, saveRule }) => <div key={id} data-id={id}>
      <small>{name}</small>
      <NumberStep label={name} number={score} onChange={value => onChange({ set: "score", id, value })}/>
      {saveRule !== undefined ? <Button className="tb-body-save" data-part="save" data-own aria-label={say.saves(name, trained) + " " + formatMod(save) + ". " + say.byRule(formatMod(saveRule))} data-hint={say.byRule(formatMod(saveRule))}
        onClick={() => onChange({ set: "number", id: "saves." + id, value: null })}><Sign id="edit" size={14}/><Modifier value={save}/></Button>
      : <Button className="tb-body-save" data-part="save" pressed={trained} aria-label={say.saves(name, trained) + " " + formatMod(save)} data-hint={say.saves(name, trained)} onClick={() => onChange({ set: "trained", id, on: !trained })}>
        <Sign id="shield" size={14}/><Modifier value={save}/></Button>}
    </div>)}</div>

    <Distances set="speed" title={say.speed} add={say.addSpeed} sign="run" list={body.speeds} onChange={onChange}/>
    <Distances set="sense" title={say.senses} add={say.addSense} sign="eye" list={body.senses} onChange={onChange}/>

    <Numbers part="skill" title={say.skills} add={say.addSkill} sign="star" list={skills} show={formatMod} onChange={(id, value) => onChange({ set: "number", id: "skills." + id, value })}
      onRule={id => onChange({ set: "number", id: "skills." + id, value: null })} onAdd={({ id }) => onChange({ set: "skill", id, level: 1 })} onRemove={id => onChange({ set: "skill", id, level: null })}>
      {({ id, name, twice = false }) => <Pick className="tb-body-twice" data-part="twice" on={twice} hint={say.about(name, say.twice)} onClick={() => onChange({ set: "skill", id, level: twice ? 1 : 2 })}>×2</Pick>}</Numbers>
    <Numbers part="number" title={say.numbers} add={say.addNumber} sign="edit" list={numbers.map(item => item.quiet && !asked.includes(item.id) ? { ...item, number: null } : item)} show={(value, { plain }) => plain ? String(value) : formatMod(value)}
      onChange={(id, value) => onChange({ set: "number", id, value })} onRule={id => onChange({ set: "number", id, value: null })} onAdd={({ id }) => ask([...asked, id])}/>

    {!!body.guards.length && <div className="tb-body-guards" data-part="guards" role="group" aria-label={say.guards}>{body.guards.map(({ id, name, how }) => {
      const label = how ? name + ", " + say.how[how] : name;
      return <Button key={id} className="tb-guard" data-id={id} data-how={how ?? undefined} aria-label={label} data-hint={label} onClick={() => onChange({ set: "guard", id, how: nextGuard(how) })}>
        <Art art={"damage:" + id} size={25}/>{how && <b>{guardMark[how]}</b>}</Button>;
    })}</div>}
    {!!body.sturdy.length && <div className="tb-body-guards" data-part="sturdy" role="group" aria-label={say.sturdy}>{body.sturdy.map(({ id, name, art, on }) =>
      <Button key={id} className="tb-guard" data-id={id} data-how={on ? "immune" : undefined} pressed={on} aria-label={name} data-hint={on ? name + ", " + say.how.immune : name} onClick={() => onChange({ set: "sturdy", id, on: !on })}>
        <Art art={art} size={24}/>{on && <b>{guardMark.immune}</b>}</Button>)}</div>}
    {!!body.traits.length && <div className="tb-body-traits" data-part="traits" role="group" aria-label={say.traits}>{body.traits.map(({ id, name, about, sign, on, number }) => <span key={id} data-id={id}>
      <Pick on={on} hint={about ? say.about(name, about) : name} onClick={() => onChange({ set: "trait", id, on: !on })}><Sign id={sign} size={19}/><span>{name}</span></Pick>
      {on && number && <NumberStep label={name} number={number} onChange={value => onChange({ set: "traitNumber", id, value })}/>}
    </span>)}</div>}
    {languages !== undefined && <TextField className="tb-note" labelClassName="tb-body-note" data-part="languages" label={say.languages} autoComplete="off" value={languages} onValueChange={value => onChange({ set: "languages", value })}/>}
    <TextAreaField className="tb-note" labelClassName="tb-body-note" data-part="note" label={say.note} rows={2} value={body.note} onValueChange={value => onChange({ set: "note", value })}/>
  </section>;
}

// ── Actions ──

/** As many as a recipe keeps. */
const trayLimit = 64;
/** A press goes round the usual numbers, the arrows go further. */
const strikeRound = 4, strikeLimit = 99;

export function ActTray({ acts, chosen, onPick, multi, onMulti, kits, onAdd, className, ...props }: {
  acts: readonly ActView[]; chosen: string | null; onPick(id: string): void;
  /** Strikes per action, 0 keeps the act out of the multiattack. */
  multi: Readonly<Record<string, number>>; onMulti(id: string, count: number): void;
  kits: readonly { id: string; name: string; art: string }[]; onAdd(kit: string): void;
} & Extra) {
  const say = useTableLabels().mob;
  const [open, setOpen] = useState(false);
  return <div {...props} className={classes("tb-tray", className)} role="group" aria-label={say.acts}>
    {acts.map(act => {
      const count = multi[act.id] ?? 0;
      return <div key={act.id} className="tb-tray-act" data-id={act.id}>
        <ActButton act={act} size={58} chosen={chosen === act.id} onPick={() => onPick(act.id)}/>
        {act.cost === "action" && <Button className="tb-tray-times" data-part="multi" data-none={!count || undefined} aria-label={say.strikes(act.name, count)} data-hint={say.multiattack}
          onClick={() => onMulti(act.id, count < strikeRound ? count + 1 : 0)}
          onKeyDown={event => {
            const step = event.key === "ArrowUp" || event.key === "ArrowRight" ? 1 : event.key === "ArrowDown" || event.key === "ArrowLeft" ? -1 : 0;
            if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            const next = within(count + step, 0, strikeLimit);
            if (next !== count) onMulti(act.id, next);
          }}>×{count}</Button>}
      </div>;
    })}
    <div className="tb-tray-act tb-anchor">
      <ToolButton className="tb-tray-add" data-part="add" sign="plus" signSize={24} hint={say.addAct} blocked={acts.length >= trayLimit ? say.fullTray(trayLimit) : null} expanded={open} onClick={() => setOpen(!open)}/>
      <Drop open={open} label={say.addAct} onClose={() => setOpen(false)}><div className="tb-menu">
        {kits.map(({ id, name, art }) => <Button key={id} data-id={id} onClick={() => { setOpen(false); onAdd(id); }}><Art art={art} size={36}/>{name}</Button>)}
      </div></Drop>
    </div>
  </div>;
}

export interface DamageDraft { id: string; n: number; d: number; plus: number; mod: boolean; type: string }
export interface ActDraft {
  id: string; name: string; art: string; cost: TurnCost | "free" | "legendary";
  /** How many legendary actions it takes. Without it the creature has none to spend. */
  price?: NumberView;
  /** count of a slot is its circle. */
  limit: { kind: "none" | "recharge" | "day" | "slot"; count: number };
  /** Of the spell itself: a slot starts from it. A cantrip, 0, and an act that is no spell are not offered one. */
  circle?: number;
  /** null: a shape the editor has no button for. It stays until another one is picked. */
  shape: "one" | "self" | "cone" | "line" | "sphere" | "cube" | "cylinder" | null; reach: NumberView; size: NumberView;
  /** Of a shot: past the usual distance the attack has disadvantage. 0 is none. */
  long?: NumberView; width?: NumberView; /** How many targets. */ count?: NumberView;
  check: { kind: "attack" | "save" | "auto"; mode?: "melee" | "ranged"; number: NumberView; /** Ability of the creature. */ own: string; /** Saving throw of the target. */ versus: string; half: boolean };
  parts: readonly DamageDraft[]; /** More parts of damage the record does not hold. */ mostParts?: number;
  status: { id: string; /** Saving throw against the condition. undefined: the act has one of its own already. */ resist?: string | null;
    dc?: number | NumberView; /** Ability of the creature behind that number. */ own?: string; /** undefined: it has no term to choose. */ term?: string } | null;
  /** Average damage, a ready phrase. */
  mean?: string;
  /** What the table will not do by itself. */
  manual?: string;
  /** What the act has besides, a line each. gm: the table leaves it to the game master. */
  rest?: readonly { id: string; text: string; gm?: boolean }[];
}
export type ActChange = Partial<Pick<ActDraft, "name" | "art" | "cost" | "limit" | "parts" | "status">> & { shape?: NonNullable<ActDraft["shape"]>;
  price?: number; reach?: number; long?: number; size?: number; width?: number; count?: number; /** A line of rest to take away. */ drop?: string; /** null returns the number of the condition by the rules. */ statusNumber?: number | null; check?: Partial<Omit<ActDraft["check"], "number">>; /** null returns the number by the rules. */ number?: number | null;
};

const costs = ["action", "bonus", "reaction", "free"] as const;
const limits = [["none", "infinity"], ["recharge", "dice"], ["day", "sun"], ["slot", "book"]] as const;
/** The count a limit starts with. A slot starts with the circle of the spell. */
const firstCount = { none: 0, recharge: 5, day: 1 };
const shapes = [["one", "target"], ["cone", "cone"], ["line", "minus"], ["sphere", "area"], ["cube", "cube"], ["cylinder", null], ["self", "user"]] as const;
const dice = [4, 6, 8, 10, 12, 20];
const damageArt = "damage:";

/** The set of signs has no cylinder. */
const Cylinder = () => <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" focusable="false">
  <ellipse cx={12} cy={6} rx={7} ry={3}/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/></svg>;

function Row({ part, sign, label, dim, children }: { part: string; sign: SignId; label: string; dim?: boolean; children: ReactNode }) {
  return <div className="tb-row" data-part={part} data-dim={dim || undefined} role="group" aria-label={label}>
    <span className="tb-row-node" data-hint={label}><Sign id={sign} size={19}/></span><div className="tb-row-body">{children}</div>
  </div>;
}

function Damage({ part, label, onChange, onRemove }: { part: DamageDraft; label: string; onChange(patch: Partial<DamageDraft>): void; onRemove(): void }) {
  const say = useTableLabels().mob, words = useLabels();
  const [open, setOpen] = useState(false);
  const types = Object.keys(DAMAGE_TYPES).map(id => ({ art: damageArt + id, name: words.damage(id) })), type = part.type ? words.damage(part.type) : say.anyDamage;
  return <span className="tb-damage" data-id={part.id} role="group" aria-label={label} style={{ "--c": damageColor(part.type) } as CSSProperties}>
    <Stepper data-part="n" label={say.diceCount} value={part.n} min={0} max={999} onChange={n => onChange({ n })}/>
    <Button className="tb-damage-die" data-part="die" aria-label={say.die(words.die(part.d))} data-hint={say.die(words.die(part.d))} onClick={() => onChange({ d: dice[(dice.indexOf(part.d) + 1) % dice.length] })}>{words.die(part.d)}</Button>
    <Stepper data-part="plus" label={say.plus} value={part.plus} min={-999} max={9999} show={formatMod(part.plus)} onChange={plus => onChange({ plus })}/>
    <Pick data-part="mod" on={part.mod} hint={say.addAbility} onClick={() => onChange({ mod: !part.mod })}><Sign id="link" size={16}/></Pick>
    <span className="tb-anchor">
      <Button className="tb-damage-type" data-part="type" aria-label={say.about(say.damageType, type)} data-hint={type} expanded={open} onClick={() => setOpen(!open)}>{part.type ? <Art art={damageArt + part.type} size={26}/> : <Sign id="ask" size={22}/>}</Button>
      <Drop open={open} label={say.damageType} onClose={() => setOpen(false)}>
        <ArtPicker label={say.damageType} options={types} value={damageArt + part.type} size={28} columns={7} onPick={art => { setOpen(false); onChange({ type: art.slice(damageArt.length) }); }}/>
      </Drop>
    </span>
    <ToolButton data-part="remove" sign="trash" signSize={16} hint={say.removeDamage} onClick={onRemove}/>
  </span>;
}

function Composer({ act, abilities, conditions, terms, arts, onChange, onCopy, onRemove }: Omit<ComposerProps, "act"> & { act: ActDraft }) {
  const say = useTableLabels().mob, { economy, bonusAction, difficultyShort } = useLabels();
  const [open, setOpen] = useState(false);
  const { cost, price, limit, shape, reach, size, check, parts, status } = act, circle = act.circle || 1, dc = status?.dc, legendary = cost === "legendary";
  const self = shape === "self", area = !!shape && !self && shape !== "one", attack = check.kind === "attack";
  const patch = (id: string, change: Partial<DamageDraft>) => onChange({ parts: parts.map(part => part.id === id ? { ...part, ...change } : part) });
  const ability = <>{abilities.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</>;
  function addDamage() {
    let n = parts.length + 1;
    while (parts.some(({ id }) => id === "part-" + n)) n++;
    onChange({ parts: [...parts, { id: "part-" + n, n: 1, d: 6, plus: 0, mod: !parts.length, type: parts.at(-1)?.type ?? "slashing" }] });
  }
  return <>
    <header className="tb-compose-head">
      <span className="tb-anchor">
        <Button className="tb-compose-art" data-part="art" aria-label={say.drawing} data-hint={say.drawing} expanded={open} onClick={() => setOpen(!open)}><Art art={act.art} size={46}/></Button>
        <Drop open={open} label={say.drawing} onClose={() => setOpen(false)}><ArtPicker label={say.drawing} options={arts} value={act.art} onPick={art => { setOpen(false); onChange({ art }); }}/></Drop>
      </span>
      <TextField className="tb-name" data-part="name" aria-label={say.actName} autoComplete="off" value={act.name} onValueChange={name => onChange({ name })}/>
      <ToolButton data-part="copy" sign="copy" signSize={18} hint={say.copyAct} onClick={onCopy}/>
      <ToolButton data-part="remove" sign="trash" signSize={18} hint={say.removeAct} blocked={onRemove ? null : say.lastAct} onClick={onRemove}/>
    </header>

    <Row part="price" sign="bolt" label={say.price}>
      <span className="tb-picks">{costs.map(id => <Pick key={id} data-id={id} on={cost === id} tone={id === "free" ? undefined : id} hint={id === "bonus" ? bonusAction : economy[id]} onClick={() => onChange({ cost: id })}><Shape id={economyShape[id]}/></Pick>)}
        {(price || legendary) && <Pick data-id="legendary" on={legendary} hint={say.legendary} onClick={() => { if (!legendary) onChange({ cost: "legendary" }); }}><Sign id="crown" size={21}/></Pick>}</span>
      {legendary && price && <NumberStep data-part="legendary" label={say.legendaryPrice} number={price} show={value => "×" + value} onChange={value => onChange({ price: value })}/>}
      <span className="tb-picks">{limits.map(([kind, sign]) => (kind !== "slot" || act.circle || limit.kind === kind) && <Pick key={kind} data-id={kind} on={limit.kind === kind} hint={say.limit[kind]}
        onClick={() => { if (kind !== limit.kind) onChange({ limit: { kind, count: kind === "slot" ? circle : firstCount[kind] } }); }}><Sign id={sign} size={21}/></Pick>)}</span>
      {limit.kind === "recharge" && <Stepper data-part="count" label={say.rechargeFrom} value={limit.count} min={2} max={6} show={limit.count < 6 ? limit.count + "–6" : "6"} onChange={count => onChange({ limit: { kind: "recharge", count } })}/>}
      {limit.kind === "day" && <Stepper data-part="count" label={say.perDay} value={limit.count} min={1} max={99} show={"×" + limit.count} onChange={count => onChange({ limit: { kind: "day", count } })}/>}
      {limit.kind === "slot" && <Stepper data-part="count" label={say.slot} value={limit.count} min={circle} max={9} show={say.circle(limit.count)} onChange={count => onChange({ limit: { kind: "slot", count } })}/>}
    </Row>

    <Row part="aim" sign="target" label={say.aim}>
      <span className="tb-picks">{shapes.map(([id, sign]) => <Pick key={id} data-id={id} on={shape === id} hint={say.shape[id]} onClick={() => { if (id !== shape) onChange({ shape: id }); }}>{sign ? <Sign id={sign} size={22}/> : <Cylinder/>}</Pick>)}</span>
      {/* A cone and a line start from the creature itself. */}
      {!self && !!shape && shape !== "cone" && shape !== "line" && <span className="tb-row-number"><small>{say.reach}</small><NumberStep data-part="reach" label={say.reach} number={reach} show={say.feet} onChange={value => onChange({ reach: value })}/></span>}
      {shape === "one" && attack && check.mode === "ranged" && act.long && <span className="tb-row-number"><small>{say.long}</small><NumberStep data-part="long" label={say.long} number={act.long} show={value => value ? say.feet(value) : "—"} onChange={value => onChange({ long: value })}/></span>}
      {area && <span className="tb-row-number"><small>{say.area}</small><NumberStep data-part="size" label={say.area} number={size} show={say.feet} onChange={value => onChange({ size: value })}/></span>}
      {shape === "line" && act.width && <span className="tb-row-number"><small>{say.width}</small><NumberStep data-part="width" label={say.width} number={act.width} show={say.feet} onChange={value => onChange({ width: value })}/></span>}
      {shape === "one" && act.count && <span className="tb-row-number"><small>{say.targets}</small><NumberStep data-part="targets" label={say.targets} number={act.count} show={value => "×" + value} onChange={value => onChange({ count: value })}/></span>}
    </Row>

    {!self && <Row part="check" sign="swords" label={say.check}>
      <span className="tb-picks">{(["attack", "save", "auto"] as const).map(kind => <Pick key={kind} data-id={kind} on={check.kind === kind} hint={say.checks[kind]} onClick={() => { if (kind !== check.kind) onChange({ check: { kind } }); }}>
        {kind === "attack" ? <Art art="die:D20" size={25}/> : <Sign id={kind === "save" ? "shield" : "check"} size={21}/>}</Pick>)}</span>
      {attack && check.mode && <span className="tb-picks" role="group" aria-label={say.attackMode}>{(["melee", "ranged"] as const).map(mode => <Pick key={mode} data-id={mode} on={check.mode === mode} hint={say.modes[mode]}
        onClick={() => { if (mode !== check.mode) onChange({ check: { mode } }); }}><Sign id={mode === "melee" ? "swords" : "target"} size={20}/></Pick>)}</span>}
      {check.kind !== "auto" && <>
        {!attack && <SelectField className="tb-choice" data-part="versus" data-main="" aria-label={say.versus} data-hint={say.versus} value={check.versus} onValueChange={versus => onChange({ check: { versus } })}>{ability}</SelectField>}
        <NumberStep data-part="number" label={attack ? say.attackBonus : say.difficulty} number={check.number} show={value => attack ? formatMod(value) : difficultyShort + " " + value}
          onChange={number => onChange({ number })} onRule={() => onChange({ number: null })}/>
        <SelectField className="tb-choice" data-part="own" aria-label={say.ownAbility} data-hint={say.ownAbility} value={check.own} onValueChange={own => onChange({ check: { own } })}>{ability}</SelectField>
        {!attack && !!parts.length && <Pick data-part="half" on={check.half} hint={say.half} onClick={() => onChange({ check: { half: !check.half } })}><b>½</b></Pick>}
      </>}
    </Row>}

    {!self && <Row part="damage" sign="dice" label={say.damage} dim={!parts.length}>
      {parts.map((part, i) => <Damage key={part.id} part={part} label={say.damagePart(i + 1)} onChange={change => patch(part.id, change)} onRemove={() => onChange({ parts: parts.filter(({ id }) => id !== part.id) })}/>)}
      <ToolButton className="tb-add" data-part="add" sign="plus" signSize={18} hint={say.addDamage} blocked={act.mostParts !== undefined && parts.length >= act.mostParts ? say.fullDamage(act.mostParts) : undefined} onClick={addDamage}/>
      {act.mean && <span className="tb-compose-mean" data-part="mean" data-hint={say.mean} role="img" aria-label={say.mean + " " + act.mean}>{act.mean}</span>}
    </Row>}

    <Row part="status" sign="sparkles" label={say.status} dim={!status}>
      <div className="tb-conditions">{conditions.map(({ id, name, art }) => <Button key={id} className="tb-condition" data-id={id} pressed={status?.id === id} aria-label={name} data-hint={name}
        onClick={() => onChange({ status: status?.id === id ? null : status ? { ...status, id } : { id, ...(check.kind === "save" ? {} : { resist: null }), term: terms[0]?.id ?? "" } })}><Art art={art} size={27}/></Button>)}</div>
      {status && <>
        {status.resist !== undefined && <SelectField className="tb-choice" data-part="resist" aria-label={say.resist} data-hint={say.resist} value={status.resist ?? ""} onValueChange={id => onChange({ status: { ...status, resist: id || null } })}>
          <option value="">{say.noResist}</option>{ability}</SelectField>}
        {status.resist && (typeof dc === "number" ? <b className="tb-compose-dc" data-part="dc">{difficultyShort} {dc}</b>
          : dc && <NumberStep data-part="dc" label={say.difficulty} number={dc} show={value => difficultyShort + " " + value} onChange={value => onChange({ statusNumber: value })} onRule={() => onChange({ statusNumber: null })}/>)}
        {status.resist && status.own && <SelectField className="tb-choice" data-part="own" aria-label={say.ownAbility} data-hint={say.ownAbility} value={status.own} onValueChange={own => onChange({ status: { ...status, own } })}>{ability}</SelectField>}
        {status.term !== undefined && <span className="tb-picks" role="group" aria-label={say.term}>{terms.map(({ id, name, sign }) => <Pick key={id} data-id={id} on={status.term === id} hint={name} onClick={() => onChange({ status: { ...status, term: id } })}><Sign id={sign} size={20}/></Pick>)}</span>}
      </>}
    </Row>
    {!!act.rest?.length && <Row part="rest" sign="book" label={say.rest} dim>
      <ul className="tb-compose-rest">{act.rest.map(({ id, text, gm }) => <li key={id} data-id={id} data-gm={gm || undefined}>
        {gm && <span className="tb-compose-gm" role="img" aria-label={say.byHand} data-hint={say.byHand}><Sign id="crown" size={16}/></span>}<p>{text}</p>
        <ToolButton data-part="drop" sign="close" signSize={16} hint={say.remove(text)} onClick={() => onChange({ drop: id })}/></li>)}</ul>
    </Row>}
    {act.manual && <Row part="manual" sign="book" label={say.manual} dim><p>{act.manual}</p></Row>}
  </>;
}

type ComposerProps = {
  act: ActDraft | null; abilities: readonly { id: string; name: string }[]; conditions: readonly { id: string; name: string; art: string }[];
  terms: readonly { id: string; name: string; sign: SignId }[]; arts: readonly MarkView[]; onChange(change: ActChange): void; onCopy(): void;
  /** Without it the act is the last one and stays. */
  onRemove?(): void;
};

/** It only tells what was pressed: consequences like "an area asks for a save" are up to the screen. */
export function ActComposer({ act, abilities, conditions, terms, arts, onChange, onCopy, onRemove, className, ...props }: ComposerProps & Extra) {
  const say = useTableLabels().mob;
  return <section data-id={act?.id} {...props} className={classes("tb-compose", className)} data-empty={!act || undefined} aria-label={act ? say.act(act.name) : say.acts}>
    {act ? <Composer key={act.id} {...{ act, abilities, conditions, terms, arts, onChange, onCopy, onRemove }}/> : <p>{say.noAct}</p>}
  </section>;
}

// ── Trial and danger ──

type Trial = { id: string; d20?: readonly DieFace[]; total?: number; dice: readonly (DieFace & { type?: string })[]; sums: readonly { amount: number; type?: string; kind?: "heal" | "temp" }[] };

/** Lives as long as one roll. DiceRow rolls again on every new array, so the faces are kept. */
function Rolled({ result, animate }: { result: Trial; animate: boolean }) {
  const say = useTableLabels().mob, words = useLabels();
  const [{ d20, dice }] = useState(() => ({ d20: [...result.d20 ?? []], dice: [...result.dice] }));
  const [rolling, setRolling] = useState(animate ? Number(d20.length > 0) + Number(dice.length > 0) : 0);
  const landed = animate ? () => setRolling(left => left - 1) : undefined;
  const face = d20.find(({ dropped }) => !dropped)?.v;
  return <div className="tb-trial-roll" data-id={result.id} data-state={rolling > 0 ? "rolling" : "landed"}>
    {!!d20.length && <span className="tb-trial-check"><DiceRow faces={d20} animate={animate} crit={face === 20} fumble={face === 1} onLanded={landed}/>
      {rolling <= 0 && result.total !== undefined && <b data-part="total">{result.total}</b>}</span>}
    {!!dice.length && <DiceRow faces={dice} animate={animate} tones={dice.map(({ type }) => type)} onLanded={landed}/>}
    <span className="tb-trial-sums" role="status">{rolling <= 0 && result.sums.map(({ amount, type, kind }, i) => { const word = kind ? kind === "heal" ? words.healing : words.temporary : type && words.damage(type);
      return <b key={i} role="img" aria-label={say.sum(amount, word)} data-hint={word} style={{ color: kind ? "var(--mobile-positive)" : type && damageColor(type) }}>{amount}{kind ? <Sign id={kind} size={19}/> : type && <Art art={damageArt + type} size={19}/>}</b>; })}</span>
  </div>;
}

export function TrialRoll({ result, onRoll, className, ...props }: { result?: Trial; onRoll(): void } & Extra) {
  const say = useTableLabels().mob;
  // A roll that was here before the panel has already been shown.
  const [old] = useState(result?.id);
  return <div {...props} className={classes("tb-trial", className)}>
    <ToolButton className="tb-trial-button" data-part="roll" sign="dice" signSize={26} hint={say.trial} onClick={onRoll}/>
    {result && <Rolled key={result.id} result={result} animate={result.id !== old && !prefersReducedMotion()}/>}
  </div>;
}

export function ChallengeMeter({ cr, own, defence, offence, about, children, className, ...props }: {
  cr: string; /** Set by the GM himself, not counted. */ own?: boolean; defence: { cr: string; share: number }; offence: { cr: string; share: number }; about: string;
  /** Where the number has come from. With it the meter is a button that opens the explanation. */ children?: ReactNode;
} & Extra) {
  const say = useTableLabels().mob, name = say.challengeOf(cr, defence.cr, offence.cr), hint = about ? say.about(name, about) : name;
  const [open, setOpen] = useState(false);
  const bar = (part: string, sign: SignId, share: number) => <span data-part={part}><Sign id={sign} size={15}/><i><i style={{ width: within(share, 0, 1) * 100 + "%" }}/></i></span>;
  const inside = <><b>{cr}{own && <Sign id="edit" size={14}/>}</b>{bar("defence", "shield", defence.share)}{bar("offence", "swords", offence.share)}</>;
  if (!children) return <div {...props} className={classes("tb-danger", className)} role="img" tabIndex={0} aria-label={name} data-own={own || undefined} data-hint={hint}>{inside}</div>;
  return <span className="tb-anchor">
    <Button {...props} data-own={own || undefined} className={classes("tb-danger", className)} aria-label={name} data-hint={hint} expanded={open} onClick={() => setOpen(!open)}>{inside}</Button>
    <Popover open={open} label={say.why} onClose={() => setOpen(false)}>{children}</Popover>
  </span>;
}
