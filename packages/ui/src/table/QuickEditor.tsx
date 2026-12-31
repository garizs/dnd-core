import { useState, type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent } from "react";
import { DAMAGE_TYPES } from "@garizs/dnd-core/damageTypes";
import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { damageColor } from "../damage.js";
import { Modifier } from "../Dice.js";
import { Shape } from "../Shape.js";
import { NumericField, SelectField } from "../Fields.js";
import { useLabels } from "../labels.js";
import { Face, HpBar, type Extra } from "./base.js";
import { Popover, Switch, ToolButton, TwoStep } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { MarkView, Side, UnitView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

export type Flag = boolean | "mixed";
export type Guard = "immune" | "resist" | "weak";
type Named = { id: string; name: string };

/** level belongs to exhaustion, 0…max. blocked is a complete reason why the figure resists it. */
export interface ConditionView extends MarkView {
  id: string;
  on: Flag;
  level?: { value: number; max: number };
  source?: string;
  term?: string;
  blocked?: string;
  /** A choice of its own instead of the common list of sources: whom or what size it drags. */
  choice?: { label: string; options: readonly Named[] };
}
/** A missing field stays as it was, null clears it. */
export interface ConditionChange { on: boolean; level?: number; source?: string | null; term?: string | null }
export interface ConditionPickerProps {
  conditions: readonly ConditionView[];
  /** Who could have caused it. */
  sources?: readonly Named[];
  /** Complete phrases of how long it lasts. */
  terms?: readonly Named[];
  columns?: number;
  onChange(id: string, change: ConditionChange): void;
}

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const sentence = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" · ");

function Choice({ label, part, value, options, disabled, onPick }: {
  label: string; part: string; value?: string; options: readonly Named[]; disabled: boolean; onPick(id: string | null): void;
}) {
  const say = useTableLabels().edit;
  // A source that has left the table is still shown by the words that came with it.
  const known = options.find(({ id, name }) => id === value || name === value);
  return <span className="tb-cond-choice" data-part={part}><span aria-hidden="true">{label}</span>
    <SelectField aria-label={label} disabled={disabled} value={known?.id ?? value ?? ""} onValueChange={id => onPick(id || null)}>
      <option value="">{say.notSet}</option>
      {value && !known && <option value={value}>{value}</option>}
      {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </SelectField></span>;
}

function Condition({ view, sources = [], terms = [], blocked, onChange }: Omit<ConditionPickerProps, "conditions" | "columns" | "onChange"> & {
  view: ConditionView; blocked?: string; onChange(change: ConditionChange): void;
}) {
  const say = useTableLabels().edit;
  const [open, setOpen] = useState(false);
  const { id, art, name, on, level, choice } = view;
  const from = choice?.options ?? sources, details = from.length > 0 || terms.length > 0, more = !!level || details;
  const title = level && on === true ? say.level(name, level.value) : name;
  const nameOf = (list: readonly Named[], value?: string) => list.find(item => item.id === value)?.name ?? value;
  const show = () => setOpen(!blocked && more);
  function key(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" || event.altKey || event.ctrlKey || event.metaKey || !more || blocked) return;
    event.preventDefault();
    event.stopPropagation();
    show();
  }
  function step(value: number) {
    onChange({ on: value > 0, level: value });
    if (!details) setOpen(false);
  }
  // Without a step nobody knows how strong it is, so there is nothing to attach a source to.
  const idle = !!level && on !== true;
  return <span className="tb-cond" data-id={id} data-on={on === true || undefined}>
    <ToolButton className="tb-cond-button" pressed={on} data-blocked={view.blocked ? "" : undefined} blocked={blocked} hint={sentence(title, view.blocked, nameOf(from, view.source), nameOf(terms, view.term))} label={title}
      aria-haspopup={more ? "dialog" : undefined} expanded={more ? open : undefined} aria-description={view.blocked}
      onLongPress={more ? show : undefined} onKeyDown={key}
      onClick={() => level ? setOpen(!open) : onChange({ on: on !== true })}>
      <Art art={art} size={28}/>
      {level && on === true && <b className="tb-cond-level">{level.value}</b>}
      {on === true && <span className="tb-edit-on"><Sign id="check" size={10} stroke={3.6}/></span>}
    </ToolButton>
    <Popover data-part="condition" open={open && !blocked} label={title} onClose={() => setOpen(false)}>
      <div className="tb-cond-more">
        <b>{name}</b>
        {level && <div className="tb-cond-levels" role="group" aria-label={say.levels}>
          {Array.from({ length: level.max + 1 }, (_, value) => <Button key={value} data-level={value} pressed={value ? on === true && level.value === value : on === false} onClick={() => step(value)}>{value || say.noLevel}</Button>)}
        </div>}
        {from.length > 0 && <Choice part="source" label={choice?.label ?? say.source} value={view.source} options={from} disabled={idle} onPick={source => onChange({ on: true, source })}/>}
        {terms.length > 0 && <Choice part="term" label={say.term} value={view.term} options={terms} disabled={idle} onPick={term => onChange({ on: true, term })}/>}
      </div>
    </Popover>
  </span>;
}

/** A press turns a condition on or off. A hold, the right button or the arrow down opens its source and term. */
export function ConditionPicker({ conditions, sources, terms, columns = 8, onChange, blocked, className, ...props }: ConditionPickerProps & { /** Why nothing can be changed now. */ blocked?: string } & Extra) {
  const say = useTableLabels().edit;
  return <div {...props} className={classes("tb-conds", className)} role="group" aria-label={say.conditions} style={{ "--tb-columns": columns } as CSSProperties}>
    {conditions.map(view => <Condition key={view.id} view={view} sources={sources} terms={terms} blocked={blocked} onChange={change => onChange(view.id, change)}/>)}
    {conditions.some(({ on }) => on === true) && <small className="tb-conds-on" data-part="conditions-on">{conditions.flatMap(({ name, on, level }) => on !== true ? [] : level ? say.level(name, level.value) : name).join(" · ")}</small>}
  </div>;
}

const guardMark: Readonly<Record<Guard, string>> = { immune: "", resist: "½", weak: "×2" };

export function DamageTypePicker({ value, onChange, guards = {}, none, size = "row", className, ...props }: {
  value: string | null; onChange(type: string | null): void; guards?: Readonly<Record<string, Guard>>;
  /** Offer damage without a type. */ none?: boolean; size?: "row" | "grid";
} & Extra) {
  const say = useTableLabels().edit, { damage } = useLabels(), art = size === "row" ? 22 : 30;
  return <div {...props} className={classes("tb-edit-types", className)} data-size={size} role="group" aria-label={say.types}>
    {Object.entries(DAMAGE_TYPES).map(([id]) => {
      const guard = Object.hasOwn(guards, id) ? guards[id] : undefined;
      return <TypeButton key={id} id={id} on={value === id} guard={guard} art={art} onPick={() => onChange(id)}/>;
    })}
    {none && <ToolButton className="tb-edit-type" data-id="none" hint={say.noType} label={say.noType} pressed={value === null} onClick={() => onChange(null)}><Sign id="area" size={art - 2}/></ToolButton>}
    {size === "row" && value && <b className="tb-edit-chosen" data-part="type-name">{damage(value)}</b>}
  </div>;
}
function TypeButton({ id, on, guard, art, onPick }: { id: string; on: boolean; guard?: Guard; art: number; onPick(): void }) {
  const say = useTableLabels().edit, { damage } = useLabels();
  const name = guard ? damage(id) + ", " + say.guards[guard] : damage(id);
  return <ToolButton className="tb-edit-type" data-id={id} data-guard={guard} hint={name} label={name} pressed={on} onClick={onPick}>
    <Art art={"damage:" + id} size={art}/>{guard && guardMark[guard] && <small aria-hidden="true">{guardMark[guard]}</small>}
  </ToolButton>;
}

export type FlagName = "visible" | "health" | "reaction" | "auto" | "inspired" | "defeated";
export type ExactHealth = { current: number; max: number; temp: number };

export interface QuickEditorProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  units: readonly UnitView[];
  /** Digits typed so far. The screen listens to the keyboard. */
  amount: string;
  onAmount(text: string): void;
  half: boolean;
  onHalf(half: boolean): void;
  /** Whether the damage is a critical hit. No key means that it does not matter: somebody chosen is still on his feet. */
  critical?: boolean;
  onCritical?(critical: boolean): void;
  type: string | null;
  onType(type: string | null): void;
  /** Common to all the chosen figures. */
  guards?: Readonly<Record<string, Guard>>;
  onFall?(feet: number): void;
  onApply(kind: "damage" | "heal" | "temp"): void;
  conditions: ConditionPickerProps;
  saves: readonly { id: string; name: string; value?: number }[];
  /** The save of a hero is a request to the player's phone. */
  savesAsk?: boolean;
  onSave(id: string): void;
  /** No key means no button. */
  flags: Partial<Record<FlagName, Flag>>;
  onFlag(name: FlagName, on: boolean): void;
  side?: Side | "mixed";
  onSide?(side: Side): void;
  onOpen?(): void;
  onBody?(): void;
  /** Takes the figure off the map, asks first. */
  onRemove?(): void;
  /** Exact numbers of a single figure, null stops counting its health. */
  onExact?(health: ExactHealth | null): void;
  /** Health of this figure is counted elsewhere and cannot be turned off here. */
  keepHealth?: boolean;
  blocked?: string;
}

const flagNames: readonly FlagName[] = ["visible", "health", "reaction", "auto", "inspired", "defeated"];
const sides: readonly Side[] = ["party", "enemy", "neutral"];
// The same three forms as on the portrait.

function flagView(name: FlagName, on: Flag) {
  if (name === "reaction") return <span className="tb-quick-flag-reaction"><Shape id="reaction"/></span>;
  if (name === "health") return <i className="tb-quick-flag-bar"/>;
  const signs: Readonly<Record<Exclude<FlagName, "reaction" | "health">, SignId>> = { visible: on === false ? "eye-off" : "eye", auto: "forward", inspired: "star", defeated: "prone" };
  return <Sign id={signs[name]} size={18}/>;
}

/** An empty field of the current health means the maximum, as at the table before. */
function exactOf(draft: Readonly<Record<keyof ExactHealth, string>>): ExactHealth | undefined {
  const read = (text: string) => /^\d{1,4}$/.test(text) ? Number(text) : undefined;
  const max = read(draft.max), current = draft.current ? read(draft.current) : max, temp = draft.temp ? read(draft.temp) : 0;
  if (!max || current === undefined || temp === undefined || current > max) return;
  return { max, current, temp };
}
function ExactForm({ unit, keep, onSave }: { unit: UnitView; keep?: boolean; onSave(health: ExactHealth | null): void }) {
  const say = useTableLabels().edit, now = unit.health?.kind === "exact" ? unit.health : undefined;
  const [draft, setDraft] = useState({ max: String(now?.max ?? ""), current: String(now?.current ?? ""), temp: String(now?.temp ?? 0) });
  const ready = exactOf(draft);
  return <form className="tb-exact" onSubmit={event => { event.preventDefault(); if (ready) onSave(ready); }}>
    {(["current", "max", "temp"] as const).map((name, i) => <NumericField key={name} label={say.exact[name]} data-part={"exact-" + name} autoFocus={!i} autoComplete="off" maxLength={4} min={0}
      placeholder={name === "current" ? draft.max : undefined} aria-invalid={name === "current" && !!draft.max && !ready || undefined}
      value={draft[name]} onValueChange={text => { if (/^\d*$/.test(text)) setDraft({ ...draft, [name]: text }); }}/>)}
    <Button type="submit" variant="primary" disabled={!ready} data-part="exact-save">{say.exact.save}</Button>
    {now && !keep && <TwoStep type="button" className="tb-exact-clear" data-part="exact-clear" hint={say.exact.clear} ask={say.exact.clearAsk} onConfirm={() => onSave(null)}>{say.exact.clear}</TwoStep>}
  </form>;
}

export function QuickEditor({
  units, amount, onAmount, half, onHalf, critical = false, onCritical, type, onType, guards, onApply, onFall, conditions, saves, savesAsk, onSave, flags, onFlag, side, onSide,
  onOpen, onBody, onRemove, onExact, keepHealth, blocked, className, style, ...props
}: QuickEditorProps) {
  const say = useTableLabels().edit;
  const [panel, setPanel] = useState<"keypad" | "exact">();
  const one = units.length === 1 ? units[0] : undefined, number = Number(amount);
  const close = () => setPanel(undefined);
  const why = blocked ?? (number ? undefined : say.noAmount);
  function digit(value: number) {
    const next = (amount + value).replace(/^0+(?=\d)/, "");
    if (next.length <= 3) onAmount(next);
  }
  return <section aria-label={say.quick} {...props} className={classes("tb-quick", className)} style={{ ...style, "--tb-ink": type ? damageColor(type) : "var(--mobile-ink)" } as CSSProperties}>
    <header>
      {one ? <><b className="tb-quick-name" data-hint={one.tag ? one.name + " " + one.tag : one.name}>{one.name}{one.tag && " " + one.tag}</b>
          {one.ac !== undefined && <span className="tb-quick-ac" data-part="ac"><Sign id="shield" size={16}/>{one.ac}</span>}</>
        : <span className="tb-quick-faces">{units.slice(0, 7).map(unit => <Face key={unit.id} unit={unit} size={30} named/>)}<b data-part="count">{units.length}</b></span>}
      <span className="tb-quick-tools">
        {onOpen && <ToolButton data-part="open" sign="info" signSize={18} hint={say.open} onClick={onOpen}/>}
        {onBody && <ToolButton data-part="body" sign="grave" signSize={18} hint={say.body} blocked={blocked} onClick={onBody}/>}
        {onRemove && <TwoStep data-part="remove" sign="trash" signSize={18} hint={say.remove} ask={say.removeAsk} blocked={blocked} onConfirm={onRemove}/>}
      </span>
    </header>

    {one && onExact && <div className="tb-quick-health">
      <HpBar health={one.health} numbers/>
      <ToolButton data-part="exact" sign="edit" signSize={17} hint={say.exact.open} blocked={blocked} expanded={panel === "exact"} onClick={() => setPanel(panel === "exact" ? undefined : "exact")}/>
      <Popover open={panel === "exact" && !blocked} label={say.exact.open} onClose={close}>
        <ExactForm key={one.id} unit={one} keep={keepHealth} onSave={health => { close(); onExact(health); }}/>
      </Popover>
    </div>}

    {(flagNames.some(name => flags[name] !== undefined) || side && onSide) && <div className="tb-quick-flags">
      <span role="group" aria-label={say.flags}>
        {flagNames.map(name => {
          const on = flags[name];
          return on !== undefined && <ToolButton key={name} className="tb-quick-flag" data-id={name} hint={say.flag[name](on === true)} label={say.flag[name](on === true)} pressed={on} blocked={blocked}
            {...(name === "visible" ? { hotkey: say.keys.visible, "aria-keyshortcuts": "H" } : {})} onClick={() => onFlag(name, on !== true)}>{flagView(name, on)}</ToolButton>;
        })}
      </span>
      {side && onSide && <span role="group" aria-label={say.side}>
        {sides.map(id => <ToolButton key={id} className="tb-quick-side" data-id={id} hint={say.sides[id]} label={say.sides[id]} pressed={side === id} blocked={blocked} onClick={() => { if (side !== id) onSide(id); }}>
          <Shape id={id}/></ToolButton>)}
      </span>}
    </div>}

    <div className="tb-quick-amount">
      <output aria-label={say.amount} data-part="amount" data-empty={!amount || undefined}>{amount || "0"}</output>
      <span className="tb-quick-keys">
        <ToolButton data-part="keypad" sign="grid" hint={say.keypad} expanded={panel === "keypad"} onClick={() => setPanel(panel === "keypad" ? undefined : "keypad")}/>
        <Popover open={panel === "keypad"} label={say.keypad} onClose={close}>
          <div className="tb-keypad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(value => <Button key={value} data-digit={value} onClick={() => digit(value)}>{value}</Button>)}
            <Button data-part="erase" aria-label={say.erase} disabled={!amount} onClick={() => onAmount(amount.slice(0, -1))}>⌫</Button>
          </div>
        </Popover>
      </span>
      <ToolButton className="tb-quick-damage" data-part="damage" hint={say.damage} label={say.damage} hotkey={say.keys.damage} aria-keyshortcuts="Enter" blocked={why} onClick={() => onApply("damage")}><Sign id="swords" size={18}/><small>{say.damage}</small></ToolButton>
      <ToolButton className="tb-quick-half" data-part="half" hint={say.half} label={say.half} pressed={half} onClick={() => onHalf(!half)}>½</ToolButton>
      <ToolButton className="tb-quick-heal" data-part="heal" hint={say.heal} label={say.heal} hotkey={say.keys.heal} aria-keyshortcuts="Shift+Enter" blocked={why} onClick={() => onApply("heal")}><Sign id="heal" size={18}/><small>{say.heal}</small></ToolButton>
      {/* Zero takes temporary points away. */}
      <ToolButton className="tb-quick-temp" data-part="temp" hint={say.temp} label={say.temp} blocked={blocked ?? (amount ? undefined : say.noAmount)} onClick={() => onApply("temp")}><Sign id="temp" size={18}/><small>{say.tempWord}</small></ToolButton>
    </div>

    {onCritical && <Switch className="tb-quick-crit" data-part="critical" on={critical} disabled={!!blocked} onChange={onCritical}>{say.crit}</Switch>}
    {onFall && number > 0 && <Button data-part="fall" disabled={!!why} title={why} onClick={() => onFall(number)}>{say.fall(number)}</Button>}
    <DamageTypePicker none value={type} onChange={onType} guards={guards}/>
    <ConditionPicker {...conditions} blocked={blocked}/>
    <div className="tb-quick-saves" role="group" aria-label={say.saves}>
      {saves.map(({ id, name, value }) => <ToolButton key={id} data-id={id} label={say.save(name)} hint={savesAsk ? say.save(name) + ". " + say.askPlayer : say.save(name)} blocked={blocked} onClick={() => onSave(id)}>
        <small>{name}</small>{one && value !== undefined ? <Modifier value={value}/> : <Art art="die:D20" size={18}/>}{savesAsk && <Sign id="phone" size={12}/>}
      </ToolButton>)}
    </div>
  </section>;
}
