import type { FormMode, FormView } from "@garizs/dnd-core/data/forms";
import { useState } from "react";
import { Art } from "./Art.js";
import { Button, IconButton } from "./Button.js";
import { EconomyMark } from "./Economy.js";
import { EffectsPreview } from "./EffectsPreview.js";
import { useLabels } from "./labels.js";
import { AttackBonus, MechanicPrice } from "./Mechanics.js";
import type { Price, TurnCost } from "./model.js";
import { Screen } from "./Screen.js";
import { SystemSymbol } from "./SystemSymbol.js";

/** One body for one price of the turn. price: only what differs from the neighbours. */
export interface FormChoice { key: string; form: FormView; cost: TurnCost | "free"; reason?: string | null; price?: Price }
export interface FormPickerProps { title: string; forms: readonly FormChoice[]; /** Whose row stands above, while such a movement is looked for. */ order(a: FormView, b: FormView, mode?: FormMode): number;
  disabled?: boolean; onPick(key: string): void; onClose(): void }

const formModes: readonly FormMode[] = ["fly", "swim", "climb"];
const costs = ["bonus", "action", "reaction", "free"] as const;

/** A beast is chosen by its picture and numbers: the recent ones first, then the strongest. */
export function FormPicker({ title, forms, order, disabled, onPick, onClose }: FormPickerProps) {
  const say = useLabels();
  const ways = costs.filter(cost => forms.some(one => one.cost === cost)), open = (cost: string) => forms.some(one => one.cost === cost && !one.reason);
  const [chosen, pay] = useState<string>(), [danger, limit] = useState<string>(), [mode, move] = useState<FormMode>();
  const cost = chosen !== undefined && open(chosen) ? chosen : ways.find(open) ?? ways[0];
  const mine = forms.filter(one => one.cost === cost);
  // A filter stands only while something answers it, so an empty list cannot come out of two presses.
  const has = (level = danger, way = mode) => mine.filter(({ form }) => (level === undefined || form.danger === level) && (way === undefined || form.moves.some(m => m.mode === way)));
  const levels = [...new Map(mine.map(({ form }) => [form.danger, form.cr]))].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  const list = has().sort((a, b) => Number(!!a.reason) - Number(!!b.reason) || order(a.form, b.form, mode)), recent = list.filter(({ form }) => form.recent), rest = list.filter(({ form }) => !form.recent);
  const row = ({ key, form, reason, price }: FormChoice) => <Button key={key} className="ui-form" data-form={form.id} data-key={key} disabled={disabled} aria-disabled={!!reason || undefined}
    onClick={() => { if (!reason) onPick(key); }}>
    <Art art={form.art} size={46}/>
    <span className="ui-form-copy">
      <b className="ui-form-name">{form.name}{form.count && <span data-fact="count"> ×{form.count}</span>}</b>
      <span className="ui-form-line">
        <span className="ui-form-fact" data-fact="health"><SystemSymbol id="system:heart" size={15}/><span className="mechanic-voice">{say.hitPoints} </span>{form.hp}</span>
        <span className="ui-form-fact" data-fact="armor"><SystemSymbol id="system:shield" size={15}/><span className="mechanic-voice">{say.armorClass} </span>{form.ac}</span>
        <span className="ui-form-fact" data-fact="speed"><SystemSymbol id="system:walk" size={15}/><span className="mechanic-voice">{say.speed} </span>{form.walk ?? 0}</span>
        {form.moves.map(({ mode, feet }) => <span key={mode} className="ui-form-fact" data-fact={mode}>{say.formMoves[mode]} {feet}</span>)}
      </span>
      {form.blow && <span className="ui-form-line" data-fact="blow"><AttackBonus bonus={form.blow.bonus}/>
        <EffectsPreview parts={form.blow.damage.map(part => ({ ...part, kind: "damage" as const }))}/></span>}
    </span>
    {(reason || price) && <span className="ui-form-end">{reason ? <small>{reason}</small> : <MechanicPrice value={price}/>}</span>}
  </Button>;
  return <div className="ui-forms" data-part="forms" role="group" aria-label={title}>
    <header><h2>{title}</h2>
      {ways.length > 1 && <span className="ui-form-ways" role="group" aria-label={say.turnPrice}>{ways.map(one => <Button key={one} data-cost={one} pressed={one === cost} disabled={!open(one)} onClick={() => pay(one)}>
        {one !== "free" && <EconomyMark kind={one} spent={!open(one)}/>}</Button>)}</span>}
      <IconButton label={say.close} onClick={onClose}><SystemSymbol id="system:x" size={21}/></IconButton></header>
    <div className="ui-form-filters">
      <span data-part="danger" role="group" aria-label={say.danger}><small>{say.danger}</small>{levels.map(level => <Button key={level} data-danger={level} pressed={level === danger} disabled={level !== danger && !has(level).length}
        onClick={() => limit(level === danger ? undefined : level)}>{level}</Button>)}</span>
      <span role="group" aria-label={say.speed}>{formModes.filter(one => mine.some(({ form }) => form.moves.some(m => m.mode === one))).map(one => <Button key={one} data-mode={one} pressed={one === mode}
        disabled={one !== mode && !has(danger, one).length} onClick={() => move(one === mode ? undefined : one)}>{say.formMoves[one]}</Button>)}</span>
    </div>
    <div className="ui-form-list" data-scroll="" key={[cost, danger, mode].join()}>
      {recent.length > 0 && <><h3>{say.recentForms}</h3>{recent.map(row)}{rest.length > 0 && <h3>{say.otherForms}</h3>}</>}
      {rest.map(row)}
    </div>
  </div>;
}

/** The same over the fight of a phone. */
export function FormScreen(props: FormPickerProps) {
  return <Screen open label={props.title} className="play-forms" onClose={props.onClose}><FormPicker {...props}/></Screen>;
}
