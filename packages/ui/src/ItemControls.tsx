import { Button } from "./Button.js";
import { CheckboxField } from "./Fields.js";
import { useLabels, type UiLabels } from "./labels.js";
import { ApplyButton, EffectsPreview, Facts, MechanicPrice, MechanicRow, type EffectPart } from "./Mechanics.js";

/** What the rules allow to do with the item now, already in words. */
export type EquipmentAction = {
  /** Caption of the mark: worn, held, carried. Nothing to mark without it. */
  checkbox?: string | null;
  /** The verb of the button. */
  command?: string | null;
  condition?: string | null;
  /** The change costs an action which the sheet does not track. */
  manualAction?: boolean;
};

export function hasItemControls(action: EquipmentAction, requiresAttunement?: boolean): boolean {
  return !!(action.checkbox || requiresAttunement);
}

const manual = (say: UiLabels) => ({ kind: "action", text: say.manualAction } as const);

// An automatic second attack with a light weapon does not change the saved grip.
export function WeaponGrip({ item, secondAttack, proficient }: {
  item: { equipped?: boolean; twoHanded?: boolean; offHand?: boolean }; secondAttack?: boolean; proficient: boolean;
}) {
  const say = useLabels();
  const grip = !item.equipped ? say.inBackpack : item.twoHanded ? say.inBothHands :
    item.offHand ? say.inOffHand : secondAttack ? say.offHandNow : say.inHand;
  return <Facts items={[
    {kind:"proficiency",text:proficient ? say.proficient : say.notProficient},
    {kind:"grip",text:grip},
  ]}/>;
}

type GripChoice = {
  selected: boolean; disabled?: boolean; reason?: string; onSelect: (selected:boolean) => void;
};

export function SecondHandChoice({ selected, disabled, reason, onSelect }: GripChoice) {
  const say = useLabels();
  // A saved selection can always be cleared, even after the other weapon is gone.
  return <CheckboxField label={say.keepInOffHand} disabled={disabled}
    checked={selected} onCheckedChange={onSelect} reason={!selected ? reason : undefined}
    help={reason ? (selected ? reason : undefined) :
      <Facts items={[say.afterFirstWeapon, {kind:"price", price:{kind:"bonus",text:say.offHandAttack}}]}/>}/>;
}

export function TwoHandChoice({ selected, disabled, reason, onSelect, effects }: GripChoice & { effects: readonly EffectPart[] }) {
  const say = useLabels();
  return <CheckboxField checked={selected && !reason} disabled={disabled} reason={reason} onCheckedChange={onSelect}
    label={<span>{say.holdInBothHands} <EffectsPreview parts={effects}/></span>}/>;
}

export type AmmunitionOption = { id: string; title: string; art: string; qty: number };
/** At zero, keep the drawing of the ammunition required by this weapon. */
export type AmmunitionView = { name: string; qty: number; art: string; selected?: string; options: readonly AmmunitionOption[] };

export function AmmunitionChoice({ ammo, disabled, onSelect }: {
  ammo: AmmunitionView; disabled?: boolean; onSelect: (id: string) => void;
}) {
  const say = useLabels();
  if (ammo.options.length < 2) return <MechanicRow kind="item" className="gear-ammo"
    art={ammo.art} size={32} title={`${ammo.name} ×${ammo.qty}`}
    reason={!ammo.qty ? say.refillAmmunition : undefined}/>;
  return <div className="gear-ammo" role="group" aria-label={say.ammunition}>
    <h3>{say.ammunition}</h3>
    {ammo.options.map(({id,title,art,qty})=>{
      const selected = id === ammo.selected;
      return <MechanicRow key={id} kind="choice" art={art} size={32}
        title={`${title} ×${qty}`} selected={selected} disabled={disabled}
        price={selected && {kind:"selected"}} onTap={()=>{if (!selected) onSelect(id);}}/>;
    })}
  </div>;
}
export function EquipmentCondition({action, readOnly}: {action: EquipmentAction; readOnly?: boolean}) {
  const say = useLabels();
  return <>
    {action.condition && <p>{action.condition}</p>}
    {action.manualAction && readOnly && <p><MechanicPrice value={manual(say)}/></p>}
  </>;
}

export function EquipmentButton({action, disabled, onClick}: {
  action: EquipmentAction; disabled?: boolean; onClick: () => void;
}) {
  const say = useLabels();
  if (!action.command) return null;
  return <ApplyButton disabled={disabled} onClick={onClick}
    className={action.manualAction ? "gear-manual-command" : undefined}
    price={action.manualAction ? manual(say) : undefined}>{action.command}</ApplyButton>;
}

type Props = {
  name: string;
  action: EquipmentAction;
  equipped: boolean;
  attuned?: boolean;
  requiresAttunement?: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onBond: () => void;
};

/** A row names the item for screen readers. The editor prints the same state beside its mark. */
export function EquipmentMark({ action, equipped, name, disabled, onToggle }: {
  action: EquipmentAction; equipped:boolean; name?:string; disabled?:boolean; onToggle:(next:boolean)=>void;
}) {
  if (!action.checkbox) return null;
  return <label className={name ? "gear-equipped" : "row"}>
    <CheckboxField checked={equipped} disabled={disabled} title={action.command ?? undefined}
      aria-label={name ? `${action.checkbox} · ${name}` : undefined} onCheckedChange={onToggle}/>
    {!name && action.checkbox}
  </label>;
}

export function ItemControls({ name, action, equipped, attuned = false, requiresAttunement, disabled, onToggle, onBond }: Props) {
  const say = useLabels();
  const bond = attuned ? say.attuned : say.attune;
  return <>
    {requiresAttunement && <Button type="button" className="gear-bond-button" pressed={attuned} disabled={disabled}
      aria-label={`${bond} · ${name}`} onClick={onBond}>{bond}</Button>}
    <EquipmentMark name={name} action={action} equipped={equipped} disabled={disabled} onToggle={onToggle}/>
  </>;
}
